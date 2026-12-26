"""build/timeline.json: when every line and every word is said. The gap is the pause before a line."""
import json, os
os.makedirs('build', exist_ok=True)
J, t, out = json.load(open('film.json', encoding='utf8')), 0.0, []
for l in J['lines']:
    w = json.load(open(f"vo/{l['k']}.json", encoding='utf8'))['words']
    t += l['gap']
    a, end = w[0][0], w[-1][0] + w[-1][1]
    out.append(dict(k=l['k'], text=l['text'], t=round(t, 3), d=round(end - a, 3), cut=round(a, 3), w=[[round(t + x[0] - a, 3), round(x[1], 3), x[2]] for x in w]))
    t += end - a
total = round(t + J.get('tail', 4.0), 2)
json.dump(dict(total=total, lines=out), open('build/timeline.json', 'w'), indent=1, ensure_ascii=False)
for l in out:
    print(f"{l['t']:7.2f} {l['d']:6.2f}  {l['k']}")
print('total', total)
