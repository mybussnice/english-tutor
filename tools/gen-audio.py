# يولّد المقاطع الصوتية الناقصة من tools/audio-list.json باستخدام edge-tts
import asyncio, json, os, sys
import edge_tts

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio')
items = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio-list.json'), encoding='utf-8'))
force = '--force' in sys.argv
sem = asyncio.Semaphore(6)
fails = []

async def gen(it):
    dest = os.path.join(ROOT, it['file'])
    if os.path.exists(dest) and os.path.getsize(dest) > 500 and not force:
        return
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(it['text'], it['voice'], rate=it['rate']).save(dest)
                return
            except Exception as e:
                err = e
                await asyncio.sleep(1.5)
        fails.append((it['file'], str(err)))

async def main():
    await asyncio.gather(*(gen(i) for i in items))
    print('done', len(items), 'fails', len(fails))
    for f in fails: print(f)

asyncio.run(main())
