# New in the updated wireframes: poll posts, block + also report, language screen, download data, host tools, offline banner, recruiter home.
import asyncio
from playwright.async_api import async_playwright
B = 'http://localhost:5173/#'
res = []
def ok(n, c): res.append((n, bool(c))); print(('PASS ' if c else 'FAIL ') + n)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        page = await (await b.new_context(viewport={'width': 1100, 'height': 900})).new_page()
        errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(B + '/'); await page.evaluate('localStorage.clear()'); await page.reload(); await page.wait_for_timeout(400)
        dev = page.locator('.device')
        await page.click('.devpanel .opts >> nth=1 >> button >> nth=0'); await page.wait_for_timeout(200)
        # poll post
        await page.goto(B + '/compose'); await page.wait_for_timeout(400)
        await dev.locator('textarea').first.fill('Which stack for my capstone?')
        await dev.locator('button:has-text("Poll")').click()
        await dev.locator('.poll-input').nth(0).fill('React'); await dev.locator('.poll-input').nth(1).fill('Flutter')
        await dev.locator('header button:has-text("Post")').click(); await page.wait_for_timeout(900)
        ok('poll post in feed', await dev.locator('.poll-opt:has-text("Flutter")').count() > 0)
        await dev.locator('.poll-opt:has-text("Flutter")').first.click(); await page.wait_for_timeout(200)
        ok('poll shows % after vote', await dev.locator('.poll-opt.done.mine').count() > 0)
        # block + also report
        await page.goto(B + '/u/zaid.data'); await page.wait_for_timeout(700)
        await dev.locator('button[aria-label="More options"]').first.click(); await page.wait_for_timeout(200)
        await dev.locator('text=Block').last.click(); await page.wait_for_timeout(200)
        ok('block explains effects', await dev.locator('text=They won’t be told you blocked them').count() > 0)
        await dev.locator('[role=checkbox]:has-text("Also report")').click()
        await dev.locator('.modal button:has-text("Block")').click(); await page.wait_for_timeout(300)
        ok('also report opens report sheet', await dev.locator('text=Report this person').count() > 0)
        await dev.locator('text=Harassment').first.click(); await dev.locator('text=Send report').click(); await page.wait_for_timeout(300)
        await page.goto(B + '/settings/blocked'); await page.wait_for_timeout(500)
        ok('blocked list has date', await dev.locator('text=Zaid').count() > 0 and await dev.locator('text=Blocked ').count() >= 3)
        # language screen
        await page.goto(B + '/settings/language'); await page.wait_for_timeout(300)
        await dev.locator('button[role=radio]:has-text("العربية")').click(); await page.wait_for_timeout(300)
        ok('language switch to rtl', await page.evaluate("document.documentElement.dir") == 'rtl')
        await dev.locator('button[role=radio]:has-text("English")').click(); await page.wait_for_timeout(300)
        # download data
        await page.goto(B + '/settings/data'); await page.wait_for_timeout(300)
        await dev.locator('button:has-text("Request my data")').click(); await page.wait_for_timeout(300)
        await page.goto(B + '/settings/data'); await page.wait_for_timeout(300)
        ok('data request stored', await dev.locator('button:has-text("Requested")').is_disabled())
        # host tools
        await page.goto(B + '/live/e_ai?host=1'); await page.wait_for_timeout(500)
        await dev.locator('text=Which booth').click(); await page.wait_for_timeout(200)
        await dev.locator('text=Remove question').click(); await page.wait_for_timeout(200)
        ok('host removes question', await dev.locator('text=Which booth').count() == 0)
        # offline banner
        await page.click('.devpanel .opts >> nth=2 >> button >> nth=4'); await page.goto(B + '/messages'); await page.wait_for_timeout(800)
        ok('offline banner + saved chats', await dev.locator('.offline-bar').count() == 1 and await dev.locator('.chat-row').count() > 0)
        await page.click('.devpanel .opts >> nth=2 >> button >> nth=0')
        # recruiter opens on workspace; Home tab = workspace
        await page.goto(B + '/signin'); await page.wait_for_timeout(300)
        await page.evaluate("localStorage.clear()"); await page.reload(); await page.wait_for_timeout(300)
        await page.goto(B + '/signin'); await page.wait_for_timeout(300)
        await dev.locator('input').nth(0).fill('noor.kindi'); await dev.locator('input[type=password]').fill('Pronet2026')
        await dev.locator('button:has-text("Sign in")').last.click(); await page.wait_for_timeout(800)
        ok('recruiter lands on workspace', '/workspace' in page.url)
        await dev.locator('button:has-text("Feed")').click(); await page.wait_for_timeout(500)
        ok('feed one tap away', '/home' in page.url and await dev.locator('.tabbar a.active:has-text("Home")').count() == 1)
        await b.close()
        print('errors', errs); print(sum(1 for _, c in res if c), '/', len(res))
asyncio.run(main())
