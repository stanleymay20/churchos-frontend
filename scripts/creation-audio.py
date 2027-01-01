"""Rebuild Genesis 1 narration and time cues from the generated WEB chapter.
Run node scripts/reading-index.js first. Requires FFmpeg with Flite (SLT).
"""
import hashlib, json, pathlib, subprocess, tempfile
root = pathlib.Path(__file__).resolve().parents[1]
verses = json.loads((root / 'public/chapters/GEN.json').read_text())['chapters'][0]['verses']
assert len(verses) == 31 and all(verses)
rate = 16000
pcm = bytearray()
starts = []
with tempfile.TemporaryDirectory() as temp:
    for verse in verses:
        starts.append(round(len(pcm) / (rate * 2), 3))
        text = verse.translate(str.maketrans({'“':'"', '”':'"', '’':"'"}))
        pathlib.Path(temp, 'line.txt').write_text(text, encoding='utf8')
        clip = subprocess.check_output(['ffmpeg','-loglevel','error','-f','lavfi','-i','flite=textfile=line.txt:voice=slt',
            '-af','atempo=0.93,alimiter=limit=0.88','-ar',str(rate),'-ac','1','-f','s16le','-'],cwd=temp)
        assert len(clip) > rate
        pcm.extend(bytes(5600))
        pcm.extend(clip)
        pcm.extend(bytes(22400))
audio = root/'public/audio/creation-web.mp3'
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(rate),'-ac','1','-i','-',
    '-codec:a','libmp3lame','-b:a','48k',str(audio)],input=pcm,check=True)
cues = dict(starts=starts, duration=round(len(pcm)/(rate*2),3),
    source=hashlib.sha256('\n'.join(verses).encode()).hexdigest(),
    audio=hashlib.sha256(audio.read_bytes()).hexdigest())
(root/'src/creation/cues.json').write_text(json.dumps(cues,indent=2)+'\n')
print('31 verses,',cues['duration'],'seconds')
