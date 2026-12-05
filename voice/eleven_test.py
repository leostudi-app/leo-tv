"""Voice test (voice-test branch only): re-record a handful of clips with an ElevenLabs voice,
so one game of Number Balloons can be heard exactly as the app plays it. Uses as few credits as possible:
only the lines in voice/eleven-test.txt, each recorded once."""
import json, os, subprocess, sys, urllib.request, urllib.error

VOICE = sys.argv[1]               # ElevenLabs voice id (Elizabeth)
KEY = os.environ['ELEVENLABS_API_KEY']
MODELS = ['eleven_v3', 'eleven_multilingual_v2']   # best first; fall back if the API doesn't offer it
phrases = {p['text']: p for p in json.load(open('voice/phrases.json'))}
lines = [l.strip() for l in open('voice/eleven-test.txt') if l.strip()]

def tts(text, model):
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128',
        data=json.dumps({'text': text, 'model_id': model}).encode(), method='POST',
        headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    with urllib.request.urlopen(req, timeout=60) as r: return r.read()

model = None; used = 0
for text in lines:
    p = phrases.get(text)
    if not p: print('NOT A PHRASE', text); continue
    audio = None
    for m in ([model] if model else MODELS):
        try: audio = tts(p.get('say') or text, m); model = m; break
        except urllib.error.HTTPError as e: print('model', m, 'refused:', e.code, e.read()[:200])
    if audio is None: print('FAILED', text); continue
    open('/tmp/raw.mp3', 'wb').write(audio)
    # Same shape as the other clips: mono, trimmed of silence at both ends (the app joins name pieces back to back).
    trim = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.08'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/raw.mp3', '-af', trim, '-ac', '1', '-b:a', '64k', f"voice/clips/{p['key']}.mp3"], check=True)
    used += len(text)
    print('recorded', text)
# Make the app join "Hello" + "Leo" + "!" the way it does for every bought copy, instead of using old whole-sentence clips.
m = json.load(open('voice/manifest.json'))
whole = {phrases[t]['key'] for t in ['Hello Leo!', 'Well done, Leo!', "You're a superstar, Leo!", 'You finished the game, Leo!'] if t in phrases}
json.dump(sorted(k for k in m if k not in whole), open('voice/manifest.json', 'w'))
print(f'model {model}; about {used} characters')
