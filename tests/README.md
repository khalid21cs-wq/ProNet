# Browser tests (Playwright, Python)

Run the dev server first (`npm run dev`), then:

```bash
pip install playwright && playwright install chromium
python3 tests/flows.py    # sign-up rules, OTP, under-18, username, password, uni verify, apply, cooldown, vouch rule, post, status move, admin approve, audit
python3 tests/flows2.py   # banned words, messaging, slots, report, scam job hidden, view-once rule, Bloom share, poll, notification link, invite, states, RTL
python3 tests/flows3.py   # poll posts, block + also report, language, data export, host tools, offline banner, recruiter home
python3 tests/sweep.py    # screenshot every screen from the prototype panel and list console errors
```

The scripts point at `/usr/bin/google-chrome`; change `executable_path` (or remove it) for your machine.
