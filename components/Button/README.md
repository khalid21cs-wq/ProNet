# Button

Buttons start an action; use one filled **primary** (teal) button per screen, for the main thing the screen is for.

- **Primary** — teal fill, white text: Apply with DOCV, Send code, Post your first job.
- **Secondary** — navy outline: the second choice (Ask, Apply anyway, Preview).
- **Quiet** — teal text only: low-priority actions (Maybe later, See all).
- **Danger** — red outline: Report, Block, Delete account. The final confirm of a delete may be a filled red button.
- **Disabled** — grey, used while a form isn't complete (for example until the code is entered).

Rules: minimum height 44px, `radius-md`, label starts with a verb, sentence case, never two primary buttons side by side. Full-width (`pn-btn-block`) on forms and sign-up screens.

Classes: `pn-btn` + `pn-btn-primary | pn-btn-secondary | pn-btn-quiet | pn-btn-danger`, optional `pn-btn-block`.
