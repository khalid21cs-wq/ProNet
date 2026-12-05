"""Shared settings for the ProNet browser tests.

Every value has a sensible default and can be overridden with an environment
variable, so the same scripts run on Windows, macOS and Linux. See tests/README.md.

  PRONET_BASE_URL   dev server address            default http://localhost:5173
  PRONET_FRAME      ?frame= value ('' for none)   default phone
  PRONET_VIEWPORT   browser size, WIDTHxHEIGHT    default 1100x900
  PRONET_CHROME     path to a Chrome/Edge exe     default: Playwright's own Chromium
  PRONET_HEADLESS   0 to watch the browser        default 1
  PRONET_OUT        folder for screenshots        default tests/output

The viewport can also be given on the command line: --viewport 390x844
"""
import os
import sys
from pathlib import Path

# Windows consoles default to a legacy code page; test output contains Arabic.
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')


def _take_cli_option(name):
    """Read and remove `--name value` / `--name=value` from sys.argv, so scripts
    that use positional arguments (sweep.py) are not disturbed."""
    for i, arg in enumerate(sys.argv[1:], start=1):
        if arg == name and i + 1 < len(sys.argv):
            value = sys.argv[i + 1]
            del sys.argv[i:i + 2]
            return value
        if arg.startswith(name + '='):
            del sys.argv[i]
            return arg.split('=', 1)[1]
    return None


def _parse_viewport(raw):
    try:
        w, h = raw.lower().replace(' ', '').split('x')
        return {'width': int(w), 'height': int(h)}
    except ValueError:
        sys.exit(f'Viewport must look like 1100x900, got {raw!r}')


TESTS_DIR = Path(__file__).resolve().parent
BASE_URL = os.environ.get('PRONET_BASE_URL', 'http://localhost:5173').rstrip('/')
FRAME = os.environ.get('PRONET_FRAME', 'phone')
# The app uses hash routing, so screens are addressed as B + '/home'.
B = f"{BASE_URL}/{'?frame=' + FRAME if FRAME else ''}#"
CHROME = os.environ.get('PRONET_CHROME') or None
HEADLESS = os.environ.get('PRONET_HEADLESS', '1') != '0'
OUT_DIR = Path(os.environ.get('PRONET_OUT') or TESTS_DIR / 'output')
VIEWPORT = _parse_viewport(_take_cli_option('--viewport') or os.environ.get('PRONET_VIEWPORT', '1100x900'))

# The prototype panel (used by every script to switch persona, language and
# data state) is hidden by the phone frame below 761px wide.
if VIEWPORT['width'] < 761:
    print(f"WARNING: viewport {VIEWPORT['width']}px is narrower than 761px; "
          'the prototype panel is hidden there, so steps that use it will fail.')


async def launch(p):
    # --no-sandbox is only needed when Chrome runs as root in Linux containers.
    args = ['--no-sandbox'] if sys.platform.startswith('linux') else []
    return await p.chromium.launch(executable_path=CHROME, headless=HEADLESS, args=args)


async def new_page(browser):
    ctx = await browser.new_context(viewport=VIEWPORT)
    return await ctx.new_page()


def out_path(*parts):
    """Path inside the output folder, creating folders as needed."""
    path = OUT_DIR.joinpath(*parts)
    path.parent.mkdir(parents=True, exist_ok=True)
    return str(path)
