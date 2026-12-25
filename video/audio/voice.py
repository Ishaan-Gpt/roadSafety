"""Voice: one file and one word-timing list per line of film.json, cached until that line's text or voice changes.

Behind a proxy it uses HTTPS_PROXY. Your own voice or ElevenLabs: put vo/<k>.mp3 beside vo/<k>.json holding {"own": true, "words": [[start, length, "word"], ...]}.
"""
import asyncio, hashlib, json, os, sys
import edge_tts

J = json.load(open('film.json', encoding='utf8'))
os.makedirs('vo', exist_ok=True)


async def one(l, sem):
    f = f"vo/{l['k']}"
    tag = hashlib.sha1(f"{J['voice']}|{J['rate']}|{J.get('pitch', '+0Hz')}|{l.get('say', l['text'])}".encode()).hexdigest()[:12]
    if os.path.exists(f + '.json') and os.path.exists(f + '.mp3'):
        old = json.load(open(f + '.json', encoding='utf8'))
        if old.get('own') or old.get('tag') == tag:
            return True
    err = 'no audio came back'
    async with sem:
        for _ in range(5):
            try:
                audio, words = b'', []
                async for m in edge_tts.Communicate(l.get('say', l['text']), J['voice'], rate=l.get('rate', J['rate']), pitch=J.get('pitch', '+0Hz'),
                                                       boundary='WordBoundary', proxy=os.environ.get('HTTPS_PROXY')).stream():
                    if m['type'] == 'audio':
                        audio += m['data']
                    elif m['type'] == 'WordBoundary':
                        words.append([m['offset'] / 1e7, m['duration'] / 1e7, m['text']])
                if len(audio) > 3000 and words:
                    open(f + '.mp3', 'wb').write(audio)
                    json.dump(dict(tag=tag, words=words), open(f + '.json', 'w', encoding='utf8'))
                    return True
            except Exception as e:
                err = str(e)[:120]
            await asyncio.sleep(1.2)
    print('FAIL', l['k'], err)
    return False


async def main():
    sem = asyncio.Semaphore(2)
    ok = await asyncio.gather(*[one(l, sem) for l in J['lines']])
    print(f'{sum(ok)} of {len(ok)} lines voiced')
    sys.exit(0 if all(ok) else 1)


asyncio.run(main())
