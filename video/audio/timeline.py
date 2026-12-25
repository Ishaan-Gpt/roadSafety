"""Lay the voiced lines on the beat, write build/timeline.js (every word's time) and build/voice.wav."""
import json, os, subprocess

J = json.load(open('film.json', encoding='utf8'))
os.makedirs('build', exist_ok=True)
t, out = J.get('lead', 1.2), []
for l in J['lines']:
    w = json.load(open(f"vo/{l['k']}.json", encoding='utf8'))['words']
    t = round(t * 4) / 4  # 120 bpm: a line starts on an eighth note
    d = w[-1][0] + w[-1][1]
    out.append(dict(k=l['k'], t=t, d=round(d, 3), chapter=l.get('chapter', l['k']), mood=l.get('mood', 'drive'), text=l['text'],
                    w=[[round(t + a, 3), round(b, 3), x] for a, b, x in w]))
    t += d + l.get('gap', 0.6)
T = dict(total=round(t, 2), title=J['title'], lines=out)
json.dump(T, open('build/timeline.json', 'w', encoding='utf8'), indent=1)
open('build/timeline.js', 'w', encoding='utf8').write('export default ' + json.dumps(T) + ';\n')
inp, fl = [], []
for i, o in enumerate(out):
    inp += ['-i', f"vo/{o['k']}.mp3"]
    ms = int(o['t'] * 1000)
    fl.append(f'[{i}]aresample=48000,adelay={ms}|{ms}[a{i}]')
fc = ';'.join(fl) + ';' + ''.join(f'[a{i}]' for i in range(len(out))) + f'amix=inputs={len(out)}:normalize=0,apad=whole_dur={t:.2f}[o]'
subprocess.check_call(['ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', fc, '-map', '[o]', '-ac', '2', '-ar', '48000', 'build/voice.wav'])
print(f"total {T['total']} s;", ' '.join(f"{o['k']} {o['t']}" for o in out))
