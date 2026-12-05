"""Phonics voice test: can LEO's voice say pure letter sounds (s as "sss", not "ess")?
Each sound is tried two ways: A = a respelling read as text, B = the sound fed straight in as phonemes.
Writes voice/phonics-test/<id>-A.mp3 / -B.mp3 and voice/phonics-test/index.json."""
import json, os, subprocess, sys, wave, array

model, speaker = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else '')
from piper import PiperVoice
voice = PiperVoice.load(model)
cfg = json.load(open(model + '.json'))
sid = (cfg.get('speaker_id_map') or {}).get(speaker) if speaker else None
rate = cfg['audio']['sample_rate']
OUT = 'voice/phonics-test'
os.makedirs(OUT, exist_ok=True)

# id, grapheme, example word, respelling (A), phonemes (B)
SOUNDS = [
    ('s', 's', 'sun', 'sss', 'sːː'), ('a', 'a', 'apple', 'a.', 'æ'), ('t', 't', 'tap', 't', 't'), ('p', 'p', 'pig', 'p', 'p'),
    ('i', 'i', 'insect', 'ih', 'ɪ'), ('n', 'n', 'net', 'nnn', 'nːː'), ('m', 'm', 'mum', 'mmm', 'mːː'), ('d', 'd', 'dog', 'd', 'd'),
    ('g', 'g', 'goat', 'g', 'ɡ'), ('o', 'o', 'orange', 'o.', 'ɒ'), ('c', 'c / k', 'cat', 'k', 'k'), ('e', 'e', 'egg', 'eh', 'ɛ'),
    ('u', 'u', 'umbrella', 'uh', 'ʌ'), ('r', 'r', 'rabbit', 'rrr', 'ɹːː'), ('h', 'h', 'hat', 'h', 'h'), ('b', 'b', 'bat', 'b', 'b'),
    ('f', 'f', 'fish', 'fff', 'fːː'), ('l', 'l', 'leg', 'lll', 'lːː'), ('j', 'j', 'jam', 'j', 'dʒ'), ('v', 'v', 'van', 'vvv', 'vːː'),
    ('w', 'w', 'web', 'w', 'w'), ('x', 'x', 'box', 'ks', 'ks'), ('y', 'y', 'yo-yo', 'y', 'j'), ('z', 'z', 'zip', 'zzz', 'zːː'),
    ('qu', 'qu', 'queen', 'kw', 'kw'), ('ch', 'ch', 'chair', 'ch', 'tʃ'), ('sh', 'sh', 'ship', 'shh', 'ʃːː'), ('th', 'th', 'thumb', 'thth', 'θːː'),
    ('ng', 'ng', 'ring', 'ng', 'ŋːː'), ('ai', 'ai', 'rain', 'ay', 'eɪ'), ('ee', 'ee', 'tree', 'ee', 'iː'), ('igh', 'igh', 'night', 'eye', 'aɪ'),
    ('oa', 'oa', 'boat', 'oh', 'əʊ'), ('oo', 'oo', 'moon', 'oo', 'uː'), ('oo2', 'oo', 'book', 'u', 'ʊ'), ('ar', 'ar', 'star', 'ah', 'ɑː'),
    ('or', 'or', 'fork', 'or', 'ɔː'), ('ur', 'ur', 'turn', 'er', 'ɜː'), ('ow', 'ow', 'cow', 'ow', 'aʊ'), ('oi', 'oi', 'coin', 'oy', 'ɔɪ'),
    ('ear', 'ear', 'ear', 'ear', 'ɪə'), ('air', 'air', 'hair', 'air', 'eə'),
]
# Robot blending: the sounds one by one, then the whole word
BLENDS = [('cat', ['k', 'æ', 't'], 'cat'), ('sun', ['sːː', 'ʌ', 'nːː'], 'sun'), ('ship', ['ʃːː', 'ɪ', 'p'], 'ship'), ('pig', ['p', 'ɪ', 'ɡ'], 'pig')]

def audio_from_phonemes(ph):
    ids = voice.phonemes_to_ids(list(ph))
    kw = {'length_scale': 1.08}
    if sid is not None: kw['speaker_id'] = sid
    return voice.synthesize_ids_to_raw(ids, **kw)  # 16-bit mono PCM bytes

def audio_from_text(text):
    with wave.open('/tmp/t.wav', 'wb') as w:
        kw = {'length_scale': 1.08}
        if sid is not None: kw['speaker_id'] = sid
        voice.synthesize(text, w, **kw)
    with wave.open('/tmp/t.wav', 'rb') as r: return r.readframes(r.getnframes())

def save(pcm, path):
    with wave.open('/tmp/o.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/o.wav', '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
                    '-ac', '1', '-b:a', '48k', path], check=True)

silence = lambda sec: b'\x00\x00' * int(rate * sec)
index = {'sounds': [], 'blends': []}
for sid_, g, word, resp, ph in SOUNDS:
    row = {'id': sid_, 'grapheme': g, 'word': word}
    for tag, fn, arg in (('A', audio_from_text, resp), ('B', audio_from_phonemes, ph)):
        try: save(fn(arg), f'{OUT}/{sid_}-{tag}.mp3'); row[tag] = f'{sid_}-{tag}.mp3'
        except Exception as e: print('failed', sid_, tag, e)
    print('phonemes', resp, '->', voice.phonemize(resp))
    index['sounds'].append(row)
for word, parts, whole in BLENDS:
    try:
        pcm = b''.join(audio_from_phonemes(p) + silence(0.45) for p in parts) + silence(0.3) + audio_from_text(whole + '!')
        save(pcm, f'{OUT}/blend-{word}.mp3'); index['blends'].append({'word': word, 'file': f'blend-{word}.mp3'})
    except Exception as e: print('failed blend', word, e)
json.dump(index, open(f'{OUT}/index.json', 'w'), indent=1)
print('done', len(index['sounds']), 'sounds', len(index['blends']), 'blends')
