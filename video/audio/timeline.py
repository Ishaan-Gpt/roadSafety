"""Lay the voiced lines on the beat, write build/timeline.js (every word's time) and build/voice.wav.
A pause between two sentences of one line is closed up to PAUSE seconds: the cut falls in the middle of the silence, never on a word."""
import json, os, subprocess

PAUSE = .52
J = json.load(open('film.json', encoding='utf8'))
os.makedirs('build', exist_ok=True)
t, out, inp, fl, n = J.get('lead', 1.2), [], [], [], 0
for l in J['lines']:
    w = json.load(open(f"vo/{l['k']}.json", encoding='utf8'))['words']
    t = round(t * 4) / 4  # 120 bpm: a line starts on an eighth note
    keep, a, off, ww = [], 0.0, 0.0, []
    for i, (s, d, x) in enumerate(w):
        if i:
            e = w[i - 1][0] + w[i - 1][1]
            cut = s - e - PAUSE
            if cut > .12:
                m = (s + e) / 2
                keep.append((a, m - cut / 2, off))
                a, off = m + cut / 2, off + cut
        ww.append([round(t + s - off, 3), round(d, 3), x])
    keep.append((a, 99.0, off))
    d = w[-1][0] + w[-1][1] - off
    out.append(dict(k=l['k'], t=t, d=round(d, 3), chapter=l.get('chapter', l['k']), mood=l.get('mood', 'drive'), text=l['text'], w=ww))
    for a, b, o in keep:
        inp += ['-i', f"vo/{l['k']}.mp3"]
        ms = round((t + a - o) * 1000)
        ends = (f'atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,' + ('afade=t=in:d=0.02,' if a else '') + (f'afade=t=out:st={b - a - .03:.3f}:d=0.03,' if b < 90 else ''))
        fl.append(f'[{n}]{ends}aresample=48000,adelay={ms}|{ms}[a{n}]')
        n += 1
    t += d + l.get('gap', 0.6)
T = dict(total=round(t, 2), title=J['title'], take=J.get('take', 'app'), lines=out)
json.dump(T, open('build/timeline.json', 'w', encoding='utf8'), indent=1)
open('build/timeline.js', 'w', encoding='utf8').write('export default ' + json.dumps(T) + ';\n')
fc = ';'.join(fl) + ';' + ''.join(f'[a{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,apad=whole_dur={t:.2f}[o]'
subprocess.check_call(['ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', fc, '-map', '[o]', '-ac', '2', '-ar', '48000', 'build/voice.wav'])
print(f"total {T['total']} s;", ' '.join(f"{o['k']} {o['t']}" for o in out))
