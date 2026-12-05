"""Record My Play Star's voice with ElevenLabs (replaces the Piper voice).

Usage (run by .github/workflows/voice.yml):  python3 voice/eleven.py <voice_id> <model_id>
Needs ELEVENLABS_API_KEY. Optional MAX_CHARS caps one run's spend (default 125000).

- Only phrases not yet recorded with this voice + model are sent, so later runs cost only the new lines.
- Order matters if credits run out: game lines first, then lone names (so any child can hear their own name),
  then whole name sentences for the most popular names.
- Stops early, keeping RESERVE credits spare, rather than running the account to zero.
- Progress is committed every few hundred clips, so a failure never wastes credits already spent.
- A sentence is never joined from two different voices: lone names still in the old voice are left out
  of the manifest (the app says "superstar" until the name is recorded).
"""
import json, os, re, subprocess, sys, threading, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor

VOICE, MODEL = sys.argv[1], sys.argv[2]
KEY = os.environ['ELEVENLABS_API_KEY']
MAX_CHARS = int(os.environ.get('MAX_CHARS') or 125000)
RESERVE = 1500          # credits left untouched at the end
THREADS = 4             # Creator allows 5 requests at once
COMMIT_EVERY = 400
MARK = f'elevenlabs/{VOICE}/{MODEL}'
DONE_FILE = 'voice/eleven-done.json'
# Trim silence at both ends, then fade the last 30 ms (and first 6 ms) so a clip never ends with a click.
TRIM = ('silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.006,areverse,'
        'silenceremove=start_periods=1:start_threshold=-45dB,afade=t=in:d=0.03,areverse,apad=pad_dur=0.08')

phrases = json.load(open('voice/phrases.json'))
say_as = json.load(open('voice/say-as.json')) if os.path.exists('voice/say-as.json') else {}
done_all = json.load(open(DONE_FILE)) if os.path.exists(DONE_FILE) else {}
done = set(done_all.get(MARK, []))

# Lone names (names.js + family requests + "superstar") - kept apart so they never mix voices.
names_src = open('voice/names.js').read()
lone = set(re.findall(r"'([^']+)'", names_src.split('module.exports')[1]))
lone |= {l.strip() for l in open('voice/names-requested.txt') if l.strip()} | {'superstar'}
lone_keys = {p['key'] for p in phrases if p['text'] in lone}
order_names = re.findall(r"'([^']+)'", names_src.split('module.exports')[1])
rank = {n: i for i, n in enumerate(order_names)}
whole_re = re.compile(r'\b(' + '|'.join(re.escape(n) for n in sorted(lone - {'superstar'}, key=len, reverse=True)) + r')\b')

def priority(p):
    if p['text'] in lone:
        return (1, rank.get(p['text'], 0))
    m = whole_re.search(p['text'])
    if m and p['text'] != m.group(1):   # a whole sentence with a popular name in it
        return (2, rank.get(m.group(1), 0))
    return (0, 0)

todo = sorted((p for p in phrases if p['key'] not in done), key=priority)

def spoken(text):
    for k, v in say_as.items():
        text = re.sub(r'\b' + re.escape(k) + r'\b', v, text)
    return text

def remaining():
    try:
        req = urllib.request.Request('https://api.elevenlabs.io/v1/user/subscription', headers={'xi-api-key': KEY})
        with urllib.request.urlopen(req, timeout=30) as r:
            s = json.load(r)
        return s['character_limit'] - s['character_count']
    except Exception as e:  # a key without "user" permission can't see this; MAX_CHARS still caps the run
        print('could not read remaining credits:', e)
        return None

def tts(text):
    body = json.dumps({'text': text, 'model_id': MODEL}).encode()
    for attempt in range(5):
        req = urllib.request.Request(
            f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128', data=body, method='POST',
            headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            msg = e.read()[:300]
            # 429 = too many at once, 5xx = their side: wait and try again (neither is charged). Anything else is final.
            if e.code == 429 or e.code >= 500:
                time.sleep(4 * (attempt + 1)); continue
            raise RuntimeError(f'{e.code} {msg}')
        except (urllib.error.URLError, TimeoutError) as e:
            time.sleep(4 * (attempt + 1)); last = e
    raise RuntimeError('gave up after retries')

def save_state():
    done_all[MARK] = sorted(done)
    json.dump(done_all, open(DONE_FILE, 'w'))
    open('voice/clips/VOICE.txt', 'w').write(MARK)
    have = {f[:-4] for f in os.listdir('voice/clips') if f.endswith('.mp3')}
    # Old-voice lone names are left out so a sentence is never half one voice, half another.
    keys = {k for k in have if k in done or k not in lone_keys}
    json.dump(sorted(keys), open('voice/manifest.json', 'w'))

def commit(msg):
    if os.environ.get('GITHUB_ACTIONS') != 'true':
        return
    subprocess.run(['git', 'add', 'voice'], check=False)
    if subprocess.run(['git', 'commit', '-qm', msg]).returncode == 0:
        for _ in range(3):
            if subprocess.run('git pull --rebase -q && git push -q', shell=True).returncode == 0:
                break
            time.sleep(5)

left = remaining()
budget = min(MAX_CHARS, (left - RESERVE) if left is not None else MAX_CHARS)
need = sum(len(spoken(p['text'])) for p in todo)
print(f'voice {MARK}; {len(todo)} to record (~{need} characters); credits left {left}; this run may use {budget}')

lock = threading.Lock()
spent, failed, stopped = 0, [], False

def record(p):
    global spent, stopped
    text = spoken(p['text'])
    with lock:
        if stopped or spent + len(text) > budget:
            stopped = True
            return
        spent += len(text)
    try:
        audio = tts(text)
    except Exception as e:
        with lock:
            failed.append(p['text'])
        print('FAILED', p['text'], e)
        if 'quota' in str(e).lower():
            with lock:
                stopped = True
        return
    raw = f"/tmp/raw-{p['key']}.mp3"
    open(raw, 'wb').write(audio)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-af', TRIM, '-ac', '1', '-b:a', '64k',
                    f"voice/clips/{p['key']}.mp3"], check=True)
    os.remove(raw)
    with lock:
        done.add(p['key'])

for start in range(0, len(todo), COMMIT_EVERY):
    batch = todo[start:start + COMMIT_EVERY]
    with ThreadPoolExecutor(THREADS) as pool:
        list(pool.map(record, batch))
    with lock:
        save_state()
    print(f'progress: {len(done)} recorded with this voice, ~{spent} characters this run, {len(failed)} failed')
    commit(f'Voice: ElevenLabs clips ({len(done)} recorded)')
    if stopped:
        break

save_state()
print(f'finished: {len(done)} of {len(phrases)} phrases in the new voice; ~{spent} characters this run; '
      f'{len(failed)} failed; stopped early: {stopped}')
for t in failed:
    print('  failed:', t)
