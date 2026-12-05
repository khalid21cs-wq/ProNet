# Status pill

Status pills show where an application stands; students and recruiters see the same names and colours.

| Status | Look |
| --- | --- |
| Applied | navy on navy-tint |
| In review | warning on warning-soft |
| Shortlisted | teal on teal-tint |
| Interview | white on navy |
| Accepted | success on success-soft |
| Hired | white on success |
| Not selected | danger on danger-soft |

Rules: always the word plus colour (never colour alone). Use these exact words everywhere: tracker, applicants list, candidate review, notifications. Don't invent new statuses in the design without updating the developer instructions.

Classes: `pn-pill` + `pn-pill-applied | -review | -shortlisted | -interview | -accepted | -hired | -not`.
