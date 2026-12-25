"""Voice on top, music ducked under it, the world between. Straight gain and a limiter to about -14 LUFS (loudnorm would flatten the hits and fill the silence)."""
import re, subprocess


def ff(*a):
    r = subprocess.run(['ffmpeg', '-y', '-hide_banner', *a], capture_output=True, text=True, encoding='utf8', errors='replace')
    if r.returncode:
        raise SystemExit(r.stderr[-800:])
    return r.stderr


graph = ('[0]highpass=f=75,acompressor=threshold=0.09:ratio=2.5:attack=8:release=140:makeup=1.6,loudnorm=I=-17:TP=-3:LRA=7,'
         'aresample=48000,asplit=2[v][k];[1]volume=0.80[m];'
         '[m][k]sidechaincompress=threshold=0.04:ratio=3:attack=12:release=300[md];[2]volume=2.3[f];'
         '[v][md][f]amix=inputs=3:normalize=0[p]')
ff('-i', 'build/voice.wav', '-i', 'build/music.wav', '-i', 'build/fx.wav', '-filter_complex', graph, '-map', '[p]', '-ar', '48000',
   '-c:a', 'pcm_f32le', 'build/pre.wav')
lufs = lambda s: float(re.findall(r'I:\s+(-?[\d.]+) LUFS', s)[-1])
gain = -13.5 - lufs(ff('-i', 'build/pre.wav', '-af', 'ebur128', '-f', 'null', '-'))
ff('-i', 'build/pre.wav', '-af', f'volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.72:attack=2:release=60:level=false,aresample=48000',
   '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', 'build/mix.m4a')
end = ff('-i', 'build/mix.m4a', '-af', 'ebur128=peak=true', '-f', 'null', '-')
print('mix', lufs(end), 'LUFS, peak', re.findall(r'Peak:\s+(-?[\d.]+)', end)[-1], 'dBFS')
