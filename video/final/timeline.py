"""Lay the voiced lines one after another, a touch faster than spoken, and write every word's time. build/timeline.json, build/voice.wav"""
import json, subprocess
SPEED, PAUSE = 1.055, .34
J = json.load(open('film.json', encoding='utf8')); t, out, inp, fl, n = J['lead'], [], [], [], 0
for l in J['lines']:
    w = json.load(open(f"vo/{l['k']}.json"))['words']; keep, a, off, ww = [], 0., 0., []
    for i, (s, d, x) in enumerate(w):
        if i:
            e = w[i-1][0] + w[i-1][1]; cut = s - e - PAUSE
            if cut > .08: m = (s + e) / 2; keep.append((a, m - cut / 2, off)); a, off = m + cut / 2, off + cut
        ww.append([round(t + (s - off) / SPEED, 3), round(d / SPEED, 3), x])
    keep.append((a, w[-1][0] + w[-1][1] + .25, off)); d = (w[-1][0] + w[-1][1] - off) / SPEED
    out.append(dict(k=l['k'], t=round(t, 3), d=round(d, 3), text=l['text'], mood=l['mood'], w=ww))
    for a, b, o in keep:
        ms = round((t + (a - o) / SPEED) * 1000); inp += ['-i', f"vo/{l['k']}.mp3"]
        fl.append(f"[{n}]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={max(0,b-a-.03):.3f}:d=0.03,atempo={SPEED},aresample=48000,adelay={ms}|{ms}[a{n}]"); n += 1
    t += d + l['gap']
T = dict(total=round(t, 2), lines=out); json.dump(T, open('build/timeline.json', 'w'), indent=1)
open('build/timeline.js', 'w').write('window.TL=' + json.dumps(T))
subprocess.check_call(['ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', ';'.join(fl) + ';' + ''.join(f'[a{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,apad=whole_dur={t:.2f}[o]', '-map', '[o]', '-ac', '2', '-ar', '48000', 'build/voice.wav'])
print(T['total'], ' '.join(f"{o['k']} {o['t']:.1f}+{o['d']:.1f}" for o in out))
