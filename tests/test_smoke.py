"""Planetfall smoke test. Usage: python3 tests/test_smoke.py [URL]
Starts every mode and story chapter headless, ticks the game, and checks key systems."""
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8000/index.html'
MODES = ['slayer', 'ball', 'm1', 'm2', 'm3', 's1', 's2', 's3', 's4', 's5']
TICK = "for(let i=0;i<{n};i++){{if(__pf.state!=='cine'&&__pf.state!=='end')__pf.state='play';__pf.update(1/30);__pf.cineUpdate(1/30);__pf.P.hp=100;__pf.P.prot=1}}"
async def main():
    fails = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME') or None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(7000); ev = pg.evaluate
        for m in MODES:
            await ev(f"__pf.toMenu();__pf.opt.mode='{m}';__pf.openLoad('start');__pf.deploy();__pf.cineEnd&&__pf.cineEnd()")
            st = await ev("(()=>{" + TICK.format(n=60) + "return __pf.state})()")
            ok = st in ('play', 'end'); print(f"{'PASS' if ok else 'FAIL'} mode {m}: state={st}")
            if not ok: fails.append(m)
        for mp in ['mesa','city','frost','jungle','acres','gorge','docks','neon','ironworks','outpost','relic','tidal','dropzone']:
            await ev(f"__pf.toMenu();__pf.opt.mode='slayer';__pf.opt.map='{mp}';__pf.openLoad('start');__pf.deploy()")
            st = await ev("(()=>{" + TICK.format(n=60) + "return __pf.state})()")
            ok = st in ('play', 'end'); print(f"{'PASS' if ok else 'FAIL'} map {mp}: state={st}")
            if not ok: fails.append(mp)
        for mp in ['acres','tidal','neon']:
            await ev(f"__pf.toMenu();__pf.opt.mode='br';__pf.opt.map='{mp}';__pf.openLoad('start');__pf.deploy()")
            r = await ev("(()=>{for(let i=0;i<900;i++){__pf.state='play';__pf.update(1/30)}return __pf.MAPID+':'+__pf.units.filter(u=>u.alive&&!u.drop).length+'/'+__pf.units.filter(u=>u.alive).length})()")
            mp2, cnt = r.split(':'); landed, alive = map(int, cnt.split('/'))
            ok = mp2 == mp and landed == alive and alive > 1; print(f"{'PASS' if ok else 'FAIL'} sky drop on {mp}: {landed}/{alive} landed")
            if not ok: fails.append('br-'+mp)
        await ev("__pf.toMenu();__pf.opt.mode='slayer';__pf.opt.map='mesa';__pf.openLoad('start');__pf.deploy()")
        r = await ev("(()=>{const P=__pf.P;P.x=-20;P.z=0;P.y=__pf.H(-20,0);P.alive=true;__pf.turPlace();const T=__pf.TURS[0];T.kills=10;" + TICK.format(n=3) + "return __pf.TURS.length})()")
        print(('PASS' if r == 0 else 'FAIL') + ' sentry expires at 10 kills')
        if r: fails.append('sentry')
        d = await ev("(()=>{const P=__pf.P;P.onGround=true;P.diveCd=0;P.launch=null;const x=P.x,z=P.z;__pf.tryDive();" + TICK.format(n=36) + "return Math.hypot(P.x-x,P.z-z)})()")
        print(('PASS' if d > 3 else 'FAIL') + f' combat dive moved {d:.1f} m')
        if d <= 3: fails.append('dive')
        if errs: fails.append('errors'); print('FAIL page errors:', errs[:5])
        await b.close()
    print('ALL PASS' if not fails else f'FAILED: {fails}'); sys.exit(1 if fails else 0)
asyncio.run(main())
