import asyncio
from playwright.async_api import async_playwright
B='http://localhost:5173/#'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        page = await (await b.new_context(viewport={'width':1100,'height':900})).new_page()
        errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
        ok = lambda n, c: print(('PASS ' if c else 'FAIL ')+n)
        await page.goto(B+'/'); await page.evaluate("localStorage.clear()"); await page.goto(B+'/home'); await page.wait_for_timeout(400)
        await page.click('.devpanel .opts >> nth=1 >> button >> nth=0'); await page.wait_for_timeout(300)
        dev = page.locator('.device')
        # messaging + banned word filter
        await page.goto(B+'/chat/c_aisha'); await page.wait_for_timeout(600)
        await dev.locator('input[placeholder="Message…"]').fill('join my crypto group now'); await page.keyboard.press('Enter'); await page.wait_for_timeout(200)
        ok('banned words blocked in messages', await dev.locator('text=aren’t allowed').count() > 0)
        await dev.locator('input[placeholder="Message…"]').fill('Thank you Doctor!'); await page.keyboard.press('Enter'); await page.wait_for_timeout(200)
        ok('message sent', await dev.locator('text=Thank you Doctor!').count() > 0)
        # interview slot pick
        await page.goto(B+'/chat/c_muna'); await page.wait_for_timeout(600)
        await dev.locator('.slot').nth(1).click(); await page.wait_for_timeout(300)
        ok('slot booked + reminder', await dev.locator('text=Booked').count() > 0)
        # non-connection cannot message
        await page.goto(B+'/u/zaid.data'); await page.wait_for_timeout(700)
        ok('message disabled for non-connection', await dev.locator('[aria-disabled=true]:has-text("Message")').count() > 0)
        # report flow
        await page.goto(B+'/post/p_hani'); await page.wait_for_timeout(700)
        await dev.locator('header button[aria-label="More options"]').click(); await page.wait_for_timeout(200)
        await dev.locator('text=Report post').click(); await page.wait_for_timeout(200)
        await dev.locator('text=Spam').click(); await dev.locator('text=Send report').click(); await page.wait_for_timeout(200)
        ok('report thanks', await dev.locator('text=Thanks, we’ll review it').count() > 0)
        # scam job hidden immediately
        await page.goto(B+'/job/j_falaj_photo'); await page.wait_for_timeout(700)
        await dev.locator('header button[aria-label="More options"]').click(); await dev.locator('text=Report job').click()
        await dev.locator('text=Scam or fake job').click(); await dev.locator('text=Send report').click(); await page.wait_for_timeout(200)
        await page.goto(B+'/opportunities'); await page.wait_for_timeout(700)
        await dev.locator('button:has-text("Gigs")').click(); await page.wait_for_timeout(700)
        ok('scam-reported job hidden', await dev.locator('text=Event photographer').count() == 0)
        # bloom: view-once only for connections
        await page.goto(B+'/bloom/new'); await page.wait_for_timeout(400)
        await dev.locator('select[aria-label="Audience"]').select_option('everyone'); await page.wait_for_timeout(100)
        ok('view-once disabled unless Connections', await dev.locator('button[role=switch][aria-label="View once"]').is_disabled())
        await dev.locator('textarea').fill('Shipped the library map!'); await dev.locator('text=Share to my Bloom').click(); await page.wait_for_timeout(500)
        ok('bloom shared', '/home' in page.url)
        # poll vote shows %
        await page.goto(B+'/bloom/u_salim'); await page.wait_for_timeout(500)
        await dev.locator('.poll-opt').first.click(); await page.wait_for_timeout(200)
        ok('poll results after vote', await dev.locator('.poll-opt >> text=%').count() > 0)
        # notification tap -> exact screen
        await page.goto(B+'/notifications'); await page.wait_for_timeout(700)
        await dev.locator('button:has-text("Respond")').first.click(); await page.wait_for_timeout(500)
        ok('notification opens invitation preview', 'invite=inv_bayan' in page.url)
        await dev.locator('text=Accept & open chat').click(); await page.wait_for_timeout(500)
        ok('accept invite opens chat', '/chat/' in page.url)
        # data states
        for st, txt in [(2, 'yet'), (3, 'Something went wrong'), (4, 'You’re offline')]:
            await page.click(f'.devpanel .opts >> nth=2 >> button >> nth={st}'); await page.goto(B+'/explore'); await page.wait_for_timeout(700)
            ok(f'state {txt}', await dev.locator(f'text={txt}').count() > 0)
        await page.click('.devpanel .opts >> nth=2 >> button >> nth=1'); await page.goto(B+'/network'); await page.wait_for_timeout(600)
        ok('loading skeleton', await dev.locator('[aria-busy=true]').count() > 0)
        await page.click('.devpanel .opts >> nth=2 >> button >> nth=0')
        # arabic dir
        await page.click('.devpanel .opts >> nth=0 >> button >> nth=1'); await page.wait_for_timeout(200)
        ok('rtl', await page.evaluate("document.documentElement.dir") == 'rtl')
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
