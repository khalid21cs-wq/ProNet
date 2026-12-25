"""The demo journey on the real backend (docs/DEMO_SCRIPT.md).

Needs: local Docker database (seeded), `npm run dev:api`, `npm run dev`, and the demo
password set with `npm run demo:passwords`. Pass it in PRONET_DEMO_PASSWORD.

  PRONET_FRAME= PRONET_DEMO_PASSWORD=... python tests/demo_journey.py --viewport 390x844 [--lang ar] [--part signin]
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

from _pronet import B, VIEWPORT, launch, new_page, out_path, _take_cli_option

PASSWORD = os.environ.get('PRONET_DEMO_PASSWORD', '')
LANG = _take_cli_option('--lang') or 'en'
PART = _take_cli_option('--part') or 'all'
TAG = f"{VIEWPORT['width']}-{LANG}"
results = []


def ok(name, cond, extra=''):
    results.append(bool(cond))
    print(('PASS ' if cond else 'FAIL ') + name + (f'  ({extra})' if extra and not cond else ''))


async def fresh(page):
    await page.goto(B + '/')
    await page.evaluate(f"""() => {{ localStorage.clear(); localStorage.setItem('pronet.v1.state', JSON.stringify({{}})); }}""")
    await page.context.clear_cookies()


async def set_lang(page):
    # The language lives in the store; set it before the app starts.
    await page.evaluate(f"""() => {{
        const raw = localStorage.getItem('pronet.v1.state'); const s = raw ? JSON.parse(raw) : {{}};
        if (s.version) {{ s.lang = '{LANG}'; s.langChosen = true; localStorage.setItem('pronet.v1.state', JSON.stringify(s)); }}
    }}""")


async def sign_in(page, user):
    await page.goto(B + '/signin')
    await page.wait_for_selector('input[autocomplete="username"]')
    await page.fill('input[autocomplete="username"]', user)
    await page.fill('input[autocomplete="current-password"]', PASSWORD)
    await page.click('button.btn.primary.block')
    # The app saves its state after sign-in; switch the language then (the session survives the reload).
    await page.wait_for_function("() => !location.hash.includes('/signin')", timeout=8000)
    await page.wait_for_timeout(500)
    await set_lang(page)
    await page.reload()
    await page.wait_for_timeout(1500)
    lang = await page.evaluate("document.documentElement.lang")
    if lang != LANG:
        ok(f'app language is {LANG}', False, lang)


async def signin_part(page):
    await fresh(page)
    # Wrong password: one generic message, still on the sign-in screen
    await page.goto(B + '/signin'); await page.wait_for_timeout(400)
    await page.fill('input[autocomplete="username"]', 'khalsa.said')
    await page.fill('input[autocomplete="current-password"]', 'Wrong9password')
    await page.click('button.btn.primary.block')
    await page.wait_for_timeout(1500)
    ok('wrong password stays on sign-in', '/signin' in page.url, page.url)
    ok('no demo password hint on the live sign-in', await page.locator('text=Pronet2026').count() == 0)

    await sign_in(page, 'khalsa.said')
    await page.wait_for_url('**/home', timeout=8000)
    ok('student lands on home', '/home' in page.url, page.url)
    cookies = await page.context.cookies()
    sess = [c for c in cookies if c['name'] == 'pn_session']
    ok('session cookie is httpOnly', sess and sess[0]['httpOnly'], str(sess))

    # Reload: the server's session keeps her signed in
    await page.reload(); await page.wait_for_timeout(2500)
    ok('still signed in after reload', '/home' in page.url, page.url)
    me = await page.evaluate("fetch('/api/trpc/auth.me').then(r => r.json())")
    ok('auth.me is khalsa', 'khalsa.said' in str(me), str(me)[:200])

    # Sign out from Settings, then protected pages send you to welcome
    await page.goto(B + '/settings'); await page.wait_for_timeout(800)
    await page.locator('button.settings-row', has_text='Sign out' if LANG == 'en' else 'تسجيل الخروج').first.click()
    await page.wait_for_timeout(1200)
    me = await page.evaluate("fetch('/api/trpc/auth.me').then(r => r.json())")
    ok('signed out on the server', '"json":null' in str(me).replace("'", '"').replace(' ', '') or 'None' in str(me), str(me)[:200])
    await page.goto(B + '/home'); await page.wait_for_timeout(1500)
    ok('home needs sign-in again', '/welcome' in page.url, page.url)

    await sign_in(page, 'noor.kindi')
    await page.wait_for_url('**/workspace', timeout=8000)
    ok('recruiter lands on the workspace', '/workspace' in page.url, page.url)
    await page.screenshot(path=out_path('demo', f'signin-recruiter-{TAG}.png'))


DEMO_JOB = 'Junior Front-end Developer'


async def jobs_part(page, user='khalsa.said', apply=False):
    """Student: Opportunities -> the demo job -> (apply) -> tracker."""
    await fresh(page)
    await sign_in(page, user)
    await page.wait_for_url('**/home', timeout=8000)
    await page.goto(B + '/opportunities'); await page.wait_for_timeout(2500)
    card = page.locator('.card', has_text=DEMO_JOB).first
    ok('demo job is listed', await card.count() == 1)
    ok('no match % on live cards', await page.locator('.match-ring').count() == 0)
    await page.screenshot(path=out_path('demo', f'opportunities-{TAG}.png'))
    await card.locator('button.btn.outline').click()
    await page.wait_for_timeout(2000)
    ok('job detail opens on a real id', '/job/' in page.url and len(page.url.split('/job/')[1]) >= 36, page.url)
    ok('job detail shows the title', await page.locator('h1', has_text=DEMO_JOB).count() == 1)
    await page.screenshot(path=out_path('demo', f'job-{TAG}.png'))
    if not apply:
        return
    await page.locator('.footer button.btn.primary, footer button.btn.primary').first.click()
    await page.wait_for_timeout(800)
    sheet = page.locator('[role="dialog"]').last
    submit = sheet.locator('button.btn.primary.block').last
    ok('submit is disabled until the required answer', await submit.is_disabled())
    await sheet.locator('textarea').first.fill('Northstar ships real products for real users, and I want to learn that way.')
    await page.screenshot(path=out_path('demo', f'apply-{TAG}.png'))
    await submit.click()
    await page.wait_for_url('**/applications**', timeout=8000)
    await page.wait_for_timeout(1500)
    ok('tracker shows the new application', await page.locator('.card', has_text=DEMO_JOB).count() >= 1)
    await page.screenshot(path=out_path('demo', f'tracker-{TAG}.png'))


async def recruiter_part(page, applicant='Shatha', move=True):
    """Recruiter: Manage jobs -> the demo job's applicants -> the candidate -> move to In review."""
    await fresh(page)
    await sign_in(page, 'noor.kindi')
    await page.wait_for_url('**/workspace', timeout=8000)
    await page.goto(B + '/workspace/jobs'); await page.wait_for_timeout(2500)
    job = page.locator('.card', has_text=DEMO_JOB).first
    ok('workspace lists the demo job', await job.count() == 1)
    await page.screenshot(path=out_path('demo', f'ws-jobs-{TAG}.png'))
    await job.locator('button.btn').first.click()
    await page.wait_for_timeout(2500)
    card = page.locator('button.card', has_text=applicant).first
    ok(f'{applicant} is in the applicants list', await card.count() == 1)
    ok('no match % for the recruiter', await page.locator('.match-ring').count() == 0)
    await page.screenshot(path=out_path('demo', f'applicants-{TAG}.png'))
    await card.click()
    await page.wait_for_timeout(2500)
    ok('candidate shows the answer', await page.locator('text=Northstar ships real products').count() >= 1)
    await page.screenshot(path=out_path('demo', f'candidate-{TAG}.png'))
    if not move:
        return
    await page.locator('.action-grid button', has_text='In review' if LANG == 'en' else 'قيد المراجعة').click()
    await page.wait_for_timeout(2500)
    ok('status moved to In review', await page.locator('.status-pill.st-in_review').count() >= 1)
    await page.screenshot(path=out_path('demo', f'candidate-moved-{TAG}.png'))


async def student_sees(page, status_cls, user='khalsa.said'):
    await fresh(page)
    await sign_in(page, user)
    await page.wait_for_url('**/home', timeout=8000)
    await page.goto(B + '/applications'); await page.wait_for_timeout(2500)
    card = page.locator('.card', has_text=DEMO_JOB).first
    ok(f'student tracker shows {status_cls}', await card.locator(f'.status-pill.st-{status_cls}').count() == 1)
    await page.screenshot(path=out_path('demo', f'tracker-after-{TAG}.png'))


async def journey_part(page):
    """The whole demo (docs/DEMO_SCRIPT.md) as Khalsa and Noor. Run `npm run demo:reset` first and after."""
    await jobs_part(page, 'khalsa.said', apply=True)
    await recruiter_part(page, applicant='Khalsa', move=True)
    await student_sees(page, 'in_review')


async def main():
    if not PASSWORD:
        sys.exit('Set PRONET_DEMO_PASSWORD.')
    async with async_playwright() as p:
        browser = await launch(p)
        page = await new_page(browser)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        if PART in ('all', 'signin'):
            await signin_part(page)
        if PART == 'jobs':
            await jobs_part(page)
        if PART == 'apply':
            await jobs_part(page, os.environ.get('PRONET_APPLY_AS', 'shatha.balushi'), apply=True)
        if PART == 'recruiter':
            await recruiter_part(page)
        if PART in ('all', 'journey') and 'journey_part' in globals():
            await globals()['journey_part'](page)
        ok('no page errors', not errors, '; '.join(errors)[:300])
        await browser.close()
    print(f"{sum(results)}/{len(results)} passed")
    sys.exit(0 if all(results) else 1)


asyncio.run(main())
