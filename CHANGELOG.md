# Changelog

## 22 Nov 2026 — updated to Wireframes v2 of 21 Nov (108 screens + 10 Phase 2)

Approved instructions still win where the two differ — see `docs/DECISIONS.md` (top section).

**New screens**
- ON-02F carousel slide 6 (national digital ID · coming soon)
- PR-14 Language · PR-15 Download my data
- PAY-01 Student premium · PAY-02 Recruiter plans + billing — hidden at launch (admin switch "payments")
- RC-02B Certificate unreadable · RC-06R Review not approved (reason + how to fix)
- 10 designed empty states: EMPTY-HM, EMPTY-NT, EMPTY-OP, EMPTY-EX, EMPTY-SR, EMPTY-NW, EMPTY-MS, EMPTY-PR, EMPTY-RW, EMPTY-AP

**Changed**
- "Thiqa" no longer named anywhere in the app → "National digital ID verification · coming soon"
- All companies in mock data are fictional
- Sign-up: phone hint + "email is optional"; under-18 shown inline on the name step
- Congratulations: buttons by user type; university verification rebuilt (code + success on one screen)
- Terms: "Age & community rules" section
- Composer: Document and Poll on ProNodes; Event for verified recruiters
- Notifications: "A recruiter at … viewed your DOCV"
- Live viewer: host tools (pin / remove / mute) + Raise hand
- Explore: long-press a tile to report; "Aerospace" topic
- Connect sheet: new title, template chips above the note
- Chat: Mute
- DOCV: "Skills · vouched by others" (CATs removed), verify-university card, next-level card, "Add your first …" cards
- Settings regrouped (Verification · Privacy & safety · Language · Notification throttles · Recruiter · Account); blocked accounts show the date
- Recruiters open on the workspace; Home tab = workspace, "Feed ›" opens the feed
- Job form: On-site / Hybrid / Remote, Requirements, Auto-match switch
- Candidate review: Not selected · In review · Shortlist · Invite to interview · Accept · Mark as hired (forward only)
- Badge explainer opens from any badge and shows the person's level; Verified company badge = navy rounded square
- Report: note optional (required for Other), toast confirmation; Block: "Also report" option
- Error state adds "Go back"; offline is a dark banner under the top bar with saved content still readable
- Prototype panel renumbered to the new row-position codes and sets persona / state / language per screen

**Checks**: TypeScript strict clean · 1,704 English = 1,704 Arabic keys · 108 screens swept with no console errors · end-to-end flows 51/51 passing.

## 20 Nov 2026 — first build from Wireframes v2 (86 screens) + approved instructions
