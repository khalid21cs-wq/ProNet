# Browser tests (Playwright, Python)

End-to-end checks that click through the prototype in a real browser. They need the
dev server running and work the same on Windows, macOS and Linux.

| Script | What it checks |
|---|---|
| `flows.py` | Sign-up rules, OTP, under-18, username, password, university check, apply, cooldown, vouch rule, post, status move, admin approve, audit log |
| `flows2.py` | Banned words, messaging, slots, report, scam job hidden, view-once rule, Bloom share, poll, notification link, invite, data states, RTL |
| `flows3.py` | Poll posts, block + also report, language, data export, host tools, offline banner, recruiter home |
| `sweep.py` | Opens every screen from the prototype panel, saves a screenshot of each and lists console errors |
| `demo_journey.py` | **Real backend.** The demo journey (DEMO_SCRIPT.md): sign-in, jobs, apply, recruiter review + status move, the student's tracker. Needs the Docker DB, `npm run dev:api`, `npm run dev`, and `PRONET_DEMO_PASSWORD` (set with `npm run demo:passwords`). Run `npm run demo:reset` before and after. Example: `PRONET_FRAME= python tests/demo_journey.py --viewport 390x844 --lang ar` |

Each check prints `PASS name` or `FAIL name`.

## One-time setup on Windows

Run these in PowerShell from the project folder (`ProNet`):

```powershell
npm install
python -m pip install playwright
python -m playwright install chromium
```

If `python` isn't found, install Python 3.10+ from python.org and tick "Add python.exe to PATH".

## Running the tests

1. Start the dev server in one terminal and leave it running:

   ```powershell
   npm run dev
   ```

2. In a second terminal, run a script:

   ```powershell
   python tests\flows.py
   python tests\flows2.py
   python tests\flows3.py
   python tests\sweep.py                 # all screens, screenshots in tests\output\sweep
   python tests\sweep.py "^HM-"          # only screen codes matching a pattern
   python tests\sweep.py "" D:\shots     # all screens, custom output folder
   ```

Each script starts from empty storage, so the order doesn't matter.

## Settings

All settings are optional. Set them as environment variables in PowerShell before running a script.
They stay set for that terminal window only.

| Variable | Default | Purpose |
|---|---|---|
| `PRONET_BASE_URL` | `http://localhost:5173` | Where the app is running |
| `PRONET_FRAME` | `phone` | Adds `?frame=phone`, which opens the app in the prototype phone frame with the prototype panel. Set to an empty value to test the plain app. |
| `PRONET_VIEWPORT` | `1100x900` | Browser window size, `WIDTHxHEIGHT` |
| `PRONET_CHROME` | Playwright's own Chromium | Path to an installed Chrome or Edge |
| `PRONET_HEADLESS` | `1` | `0` shows the browser window while the test runs |
| `PRONET_OUT` | `tests\output` | Where screenshots are saved (this folder is git-ignored) |

Examples:

```powershell
$env:PRONET_HEADLESS = "0"
$env:PRONET_CHROME = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$env:PRONET_VIEWPORT = "1280x800"
python tests\flows.py

# The viewport can also be passed on the command line:
python tests\flows2.py --viewport 1440x900

# Clear a setting again:
Remove-Item Env:PRONET_VIEWPORT
```

On macOS or Linux use `PRONET_VIEWPORT=1280x800 python3 tests/flows.py`.

## Things to know

- **Viewport width:** every script uses the prototype panel to switch persona, language and data state.
  The phone frame hides that panel below 761px wide, so keep the viewport at 761px or wider for now.
  The scripts print a warning if you go narrower.
- **`?frame=phone`:** the app ignores this for now. From the responsive shell step onwards, it keeps
  the phone frame and prototype panel in dev builds. These tests rely on that.
- **Text-based checks:** many checks look for English text on screen, so a copy change can make a
  check fail even though the feature works. Check the screenshot before assuming a bug.
- **Shared settings** live in `tests\_pronet.py`.
