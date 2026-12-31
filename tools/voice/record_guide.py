"""Records the guide's fixed, written lines and works out his mouth shapes.
Voice: Kokoro-82M v1.0 (Apache-2.0), preset bm_george. Lip-sync: Rhubarb 1.14 (MIT).
Nothing here runs in the app: visitors only play the finished files."""
import json, re, subprocess, sys, pathlib, numpy as np, sherpa_onnx, soundfile as sf
root = pathlib.Path(__file__).resolve().parents[2]
model, rhubarb = pathlib.Path(sys.argv[1]), sys.argv[2]
script = sys.argv[3] if len(sys.argv) > 3 else 'guide'   # 'guide' for the Tabernacle, 'morning' for Episode One
SCRIPTS = {'guide': ('src/data/guide.tabernacle.json', 'src/data/guide.cues.json'), 'morning': ('src/data/story.morning.json', 'src/data/story.cues.json'), 'manna': ('src/data/story.manna.json', 'src/data/story.manna.cues.json')}
source, cue_file = (root/p for p in SCRIPTS[script])
LINES = [{'id': l['id'], 'reply': l.get('reply') or l['text'], 'who': l.get('who', 'guide')} for l in json.loads(source.read_text())]
VOICES = {'guide': (26, 0.9), 'weaver': (21, 0.88), 'smith': (27, 0.95), 'herald': (24, 0.86), 'elder': (22, 0.84), 'noa': (20, 0.9), 'elon': (25, 0.92), 'gran': (23, 0.82)}  # bm_george, bf_emma, bm_lewis, bm_daniel, bf_isabella
EXTRA = {'bezalel': 'b ˈ ɛ z ə l ɛ l', 'oholiab': 'ə h ˈ Q l i æ b', 'brooches': 'b ɹ ˈ Q ʧ ɪ z',
         'measurements': 'm ˈ ɛ ʒ ə m ə n t s', 'altars': 'ˈ ɔː l t ə z',
         'christians': 'k ɹ ˈ ɪ s ʧ ᵊ n z', 'craftsmen': 'k ɹ ˈ ɑ ː f t s m ə n', 'curtains': 'k ˈ ɜ ː t ᵊ n z', "goats'": 'ɡ ˈ Q t s', 'lasts': 'l ˈ ɑ ː s t s',
         'lived': 'l ˈ ɪ v d', 'live': 'l ˈ ɪ v', 'makes': 'm ˈ A k s', 'paul': 'p ˈ ɔ ː l', 'fibres': 'f ˈ I b ə z', "priests'": 'p ɹ ˈ i ː s t s', 'asked': 'ˈ ɑ ː s k t', 'baskets': 'b ˈ ɑ ː s k ɪ t s', 'garments': 'ɡ ˈ ɑ ː m ə n t s', "morning's": 'm ˈ ɔ ː n ɪ ŋ z', 'passed': 'p ˈ ɑ ː s t', 'announced': 'ə n ˈ W n s t', 'adah': 'ˈ A d ə', 'hanan': 'h ˈ A n ə n', 'elim': 'ˈ i ː l ɪ m', 'ones': 'w ˈ ʌ n z', 'shemer': 'ʃ ˈ i ː m ə', 'carries': 'k ˈ a ɹ ɪ z', 'collecting': 'k ə l ˈ ɛ k t ɪ ŋ'}
known = (model/'lexicon-gb-en.txt').read_text()
altar = next(l.split(' ', 1)[1] for l in known.splitlines() if l.startswith('altar '))
EXTRA['altars'] = altar + ' z'
lexicon = pathlib.Path('/tmp/lexicon.txt')
lexicon.write_text('\n'.join(l for l in known.splitlines() if l.split(' ', 1)[0] not in EXTRA) + '\n' + ''.join(f'{w} {p}\n' for w, p in EXTRA.items()))
words = {l.split(' ', 1)[0] for l in lexicon.read_text().splitlines() if l}
missing = {w for line in LINES
           for w in re.findall(r"[a-z']+", line['reply'].lower()) if w not in words}
# The engine drops unknown words silently, so stop here rather than ship a line with a hole in it.
if missing: sys.exit(f'No pronunciation for: {sorted(missing)}')
tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
    kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=str(model/'model.onnx'), voices=str(model/'voices.bin'),
        tokens=str(model/'tokens.txt'), data_dir=str(model/'espeak-ng-data'), lexicon=str(lexicon), lang='en-gb'), num_threads=2)))
out, cues = root/'public/audio'/script, {}
out.mkdir(parents=True, exist_ok=True)
said = root/'tools/voice'/f'spoken.{script}.json'; before = json.loads(said.read_text()) if said.exists() else {}
old_cues = json.loads(cue_file.read_text()) if cue_file.exists() else {}
for line in LINES:
    if before.get(line['id']) == line['reply'] and line['id'] in old_cues: cues[line['id']] = old_cues[line['id']]; continue  # made earlier
    text = line['reply']
    audio = tts.generate(text, sid=VOICES[line['who']][0], speed=VOICES[line['who']][1])
    x = np.array(audio.samples); x = x / np.abs(x).max() * 0.85
    wav = f"/tmp/{line['id']}.wav"; sf.write(wav, x, audio.sample_rate, subtype='PCM_16')
    pathlib.Path('/tmp/dialog.txt').write_text(line['reply'])
    r = json.loads(subprocess.run([rhubarb, '-f', 'json', '-d', '/tmp/dialog.txt', '--extendedShapes', 'GHX', '-q', wav], capture_output=True, text=True, check=True).stdout)
    cues[line['id']] = {'seconds': round(len(x)/audio.sample_rate, 2), 'cues': [[c['start'], c['value']] for c in r['mouthCues']]}
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '56k', str(out/f"{line['id']}.mp3")], check=True)
    print(line['id'], cues[line['id']]['seconds'], 's', len(cues[line['id']]['cues']), 'mouth shapes')
cue_file.write_text(json.dumps(cues, separators=(',', ':')))

said.write_text(json.dumps({l['id']: l['reply'] for l in LINES}, indent=0))
for f in out.glob('*.mp3'):
    if f.stem not in cues: f.unlink()
