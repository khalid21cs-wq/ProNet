# Click every screen code in the prototype panel, screenshot the phone, collect console errors.
import asyncio, json, sys, re
from playwright.async_api import async_playwright
BASE = 'http://localhost:5173/#'
ONLY = sys.argv[1] if len(sys.argv) > 1 else ''
OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/qa/v3'
async def main():
    import os; os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1100, 'height': 900})
        page = await ctx.new_page()
        errors = []
        page.on('console', lambda m: errors.append((page.url, m.type, m.text[:300])) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: errors.append((page.url, 'pageerror', str(e)[:300])))
        await page.goto(BASE + '/'); await page.evaluate("localStorage.clear()"); await page.reload(); await page.wait_for_timeout(500)
        codes = await page.eval_on_selector_all('.devpanel .dev-link code', 'els => els.map(e => e.textContent)')
        for i, code in enumerate(codes):
            if ONLY and not re.search(ONLY, code): continue
            await page.locator('.devpanel .dev-link', has=page.locator(f'code:text-is("{code}")')).first.click()
            await page.wait_for_timeout(1100)
            el = await page.query_selector('.device')
            fn = re.sub(r'[^A-Za-z0-9-]+', '_', code)
            await (el or page).screenshot(path=f'{OUT}/{i:03d}_{fn}.png')
            # reset language to English after Arabic screens
            if 'AR-' in code:
                await page.click('.devpanel .opts button >> nth=0'); await page.wait_for_timeout(200)
        await b.close()
        uniq = []
        for e in errors:
            if e not in uniq: uniq.append(e)
        print(len(codes), 'codes'); print(json.dumps(uniq[:40], indent=1, ensure_ascii=False))
asyncio.run(main())
