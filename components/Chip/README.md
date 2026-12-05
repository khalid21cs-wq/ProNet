# Chip

Chips filter a list or pick from a few options (feed filters, job types, circles, onboarding goals).

- **Unselected** — white with a `line` border, ink text.
- **Selected** — teal fill, white text.
- Height 36px (the tap area is padded to 44px), `radius-pill`, `small` text.

Rules: chips in a row scroll sideways, never wrap onto three lines. Single-choice rows (like All · Jobs · Internships · Gig) have exactly one selected. In Arabic, the row starts on the right.

Classes: `pn-chip`, add `pn-chip-on` when selected.
