"""Prepare Magnific contact originals for responsive in-game playback."""
import argparse
from pathlib import Path
import re
import subprocess
p=argparse.ArgumentParser();p.add_argument('--ffmpeg',default='ffmpeg');args=p.parse_args()
root=Path(__file__).resolve().parents[1]/'public/audio/magnific-v2'
for name in ['contact-hit-a','contact-hit-b','edge-scrape']:
    impact=name!='edge-scrape'
    filters='highpass=f=65,lowpass=f=3600'
    if impact:filters='silenceremove=start_periods=1:start_duration=0.002:start_threshold=-46dB,'+filters+',atrim=duration=0.65,afade=t=out:st=0.53:d=0.12'
    command=[args.ffmpeg,'-nostdin','-hide_banner','-i',str(root/(name+'.mp3')),'-af',filters+',volumedetect','-f','null','-']
    result=subprocess.run(command,capture_output=True,text=True,check=True)
    mean=float(re.search(r'mean_volume: ([-\d.]+)',result.stderr)[1]);peak=float(re.search(r'max_volume: ([-\d.]+)',result.stderr)[1])
    gain=min(6,(-18 if impact else -24)-mean,-3-peak)
    subprocess.run([args.ffmpeg,'-nostdin','-hide_banner','-loglevel','error','-y','-i',str(root/(name+'.mp3')),'-af',filters+f',volume={gain}dB','-ar','44100','-ac','1','-c:a','pcm_s16le',str(root/(name+'.wav'))],check=True)
    print(f'{name}: mean {mean:+.1f} dBFS, peak {peak:+.1f} dBFS, gain {gain:+.1f} dB',flush=True)
