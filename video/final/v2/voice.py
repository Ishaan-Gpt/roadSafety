"""Voice for the final film: like video/audio/voice.py, with a time limit on each try, because the service sometimes hangs. Files are cached until the text changes."""
import asyncio, hashlib, json, os
import edge_tts
J = json.load(open('film.json', encoding='utf8')); os.makedirs('vo', exist_ok=True)

async def once(l, f, tag):
    audio, words = b'', []
    async for m in edge_tts.Communicate(l['text'], J['voice'], rate=J['rate'], pitch=J['pitch'], boundary='WordBoundary', proxy=os.environ.get('HTTPS_PROXY')).stream():
        if m['type'] == 'audio': audio += m['data']
        elif m['type'] == 'WordBoundary': words.append([m['offset'] / 1e7, m['duration'] / 1e7, m['text']])
    if len(audio) < 3000 or not words: raise RuntimeError('empty')
    open(f + '.mp3', 'wb').write(audio); json.dump(dict(tag=tag, words=words), open(f + '.json', 'w', encoding='utf8'))

async def one(l, sem):
    f = f"vo/{l['k']}"; tag = hashlib.sha1(f"{J['voice']}|{J['rate']}|{J['pitch']}|{l['text']}".encode()).hexdigest()[:12]
    if os.path.exists(f + '.json') and json.load(open(f + '.json', encoding='utf8')).get('tag') == tag: return True
    async with sem:
        for _ in range(30):
            try: await asyncio.wait_for(once(l, f, tag), 14); print('ok', l['k'], flush=True); return True
            except Exception as e: err = repr(e)[:90]
            await asyncio.sleep(.5)
    print('FAIL', l['k'], err); return False

async def main():
    sem = asyncio.Semaphore(4); ok = await asyncio.gather(*[one(l, sem) for l in J['lines']]); print(f'{sum(ok)} of {len(ok)} lines voiced')
asyncio.run(main())
