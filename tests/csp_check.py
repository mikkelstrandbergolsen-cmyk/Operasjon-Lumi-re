import os, asyncio, sys
from playwright.async_api import async_playwright
ARGS = [] if sys.platform in ("darwin","win32") else ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"]
CSP = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' https://cdnjs.cloudflare.com; style-src 'unsafe-inline'; img-src data:; connect-src 'none'"
async def main():
    f = sys.argv[1] if len(sys.argv) > 1 else 'test.html'
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); pg = await b.new_page(viewport={'width': 900, 'height': 600})
        errs = []; pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type in ('error', 'warning') and 'GL Driver' not in m.text else None); pg.on('pageerror', lambda e: errs.append('PAGEERR: ' + str(e)[:200]))
        html = open(f, encoding='utf-8').read()
        async def handle(route): await route.fulfill(status=200, content_type='text/html', body=html, headers={'Content-Security-Policy': CSP})
        await pg.route('https://test.local/', handle)
        await pg.goto('https://test.local/')
        for i in range(120):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate("!!document.getElementById('loader').hidden"): break
        print('AV.ready =', await pg.evaluate("AV.ready"))
        print('\n'.join(errs[:12])); await b.close()
asyncio.run(main())
