# Text field

Text fields collect typed input in sign-up, profile editing, job posting and search.

- Label above the field (13px semibold), never only a placeholder.
- Field: 44px tall, `radius-md`, 1px `ink-disabled` border (3:1), white background.
- Helper text below in `ink-muted`; error text in `danger`, with the border turning red (1.5px). Say what went wrong and how to fix it ("ProNet is for people aged 18 and over").
- Focus: 2px teal ring.

Rules: show the right keyboard (numbers for phone and codes, email for email). In Arabic the label and text align right; phone numbers stay left-to-right.

Classes: wrapper `pn-field`, input `pn-input` (+ `pn-input-error`), helper `pn-help` (+ `pn-help-error`).
