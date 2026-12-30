"""Records the guide's fixed, written lines and works out his mouth shapes.
Voice: Kokoro-82M v1.0 (Apache-2.0), preset bm_george. Lip-sync: Rhubarb 1.14 (MIT).
Nothing here runs in the app: visitors only play the finished files."""
import json, re, subprocess, sys, pathlib, numpy as np, sherpa_onnx, soundfile as sf
root = pathlib.Path(__file__).resolve().parents[2]
model, rhubarb = pathlib.Path(sys.argv[1]), sys.argv[2]
EXTRA = {'bezalel': 'b ˈ ɛ z ə l ɛ l', 'oholiab': 'ə h ˈ Q l i æ b', 'brooches': 'b ɹ ˈ Q ʧ ɪ z',
         'measurements': 'm ˈ ɛ ʒ ə m ə n t s', 'altars': 'ˈ ɔː l t ə z'}
known = (model/'lexicon-gb-en.txt').read_text()
altar = next(l.split(' ', 1)[1] for l in known.splitlines() if l.startswith('altar '))
EXTRA['altars'] = altar + ' z'
lexicon = pathlib.Path('/tmp/lexicon.txt')
lexicon.write_text(known.rstrip('\n') + '\n' + ''.join(f'{w} {p}\n' for w, p in EXTRA.items()))
words = {l.split(' ', 1)[0] for l in lexicon.read_text().splitlines() if l}
missing = {w for line in json.loads((root/'src/data/guide.tabernacle.json').read_text())
           for w in re.findall(r"[a-z']+", line['reply'].lower()) if w not in words}
# The engine drops unknown words silently, so stop here rather than ship a line with a hole in it.
if missing: sys.exit(f'No pronunciation for: {sorted(missing)}')
tts = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
    kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=str(model/'model.onnx'), voices=str(model/'voices.bin'),
        tokens=str(model/'tokens.txt'), data_dir=str(model/'espeak-ng-data'), lexicon=str(lexicon), lang='en-gb'), num_threads=2)))
out, cues = root/'public/audio/guide', {}
for line in json.loads((root/'src/data/guide.tabernacle.json').read_text()):
    text = line['reply']
    audio = tts.generate(text, sid=26, speed=0.9)
    x = np.array(audio.samples); x = x / np.abs(x).max() * 0.85
    wav = f"/tmp/{line['id']}.wav"; sf.write(wav, x, audio.sample_rate, subtype='PCM_16')
    pathlib.Path('/tmp/dialog.txt').write_text(line['reply'])
    r = json.loads(subprocess.run([rhubarb, '-f', 'json', '-d', '/tmp/dialog.txt', '--extendedShapes', 'GHX', '-q', wav], capture_output=True, text=True, check=True).stdout)
    cues[line['id']] = {'seconds': round(len(x)/audio.sample_rate, 2), 'cues': [[c['start'], c['value']] for c in r['mouthCues']]}
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-ac', '1', '-b:a', '56k', str(out/f"{line['id']}.mp3")], check=True)
    print(line['id'], cues[line['id']]['seconds'], 's', len(cues[line['id']]['cues']), 'mouth shapes')
(root/'src/data/guide.cues.json').write_text(json.dumps(cues, separators=(',', ':')))
