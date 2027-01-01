"""Regenerate the single seekable dialogue track with Python 3 and FFmpeg.
Uses only our existing voices and a quiet wind made from filtered noise.
Run from the repository root after changing any recording or its start time.
"""
import json
import subprocess
from pathlib import Path

film = json.loads(Path("src/film/manna.json").read_text())
duration = film["duration"]
args = ["ffmpeg", "-v", "error", "-y"]
# One continuous track keeps the phone's media clock in charge even on slow GPUs.
filters = [f"anoisesrc=color=pink:sample_rate=24000:duration={duration}:seed=16,highpass=f=140,lowpass=f=1000,tremolo=f=0.15:d=0.55,volume=0.085,afade=t=in:d=2,afade=t=out:st={duration-3}:d=3[wind]"]
inputs = "[wind]"
for i, (start, name) in enumerate(film["dialogue"]):
    args.extend(["-i", f"public/audio/manna/{name}.mp3"])
    filters.append(f"[{i}:a]aresample=24000,adelay={round(start*1000)}:all=1[v{i}]")
    inputs += f"[v{i}]"
filters.append(f"{inputs}amix=inputs={len(filters)}:duration=first:normalize=0,alimiter=limit=0.93:level=false:latency=true[out]")
subprocess.run(args + ["-filter_complex", ";".join(filters), "-map", "[out]", "-ac", "1",
                       "-b:a", "48k", "public/audio/manna-film.mp3"], check=True)
