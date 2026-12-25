"""The voice's clock: at('rule', 'five', 2) is the second the word is said, so when the voice changes the whole world follows."""
import json, os
TL = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build', 'timeline.json'), encoding='utf8'))
LN = {l['k']: l for l in TL['lines']}


def at(k, word, n=1):
    for t, _, w in LN[k]['w']:
        if w.lower().startswith(word.lower()):
            n -= 1
            if n == 0:
                return t
    raise SystemExit(f'no word "{word}" in line "{k}"')
