# LinkedIn Inside: final verification (read-only)

**Date:** 2026-11-28. **Target:** https://linked-in-inside.vercel.app/

**Deployed commit:** reported as `84074e05a4804012b56a8698e6cf9c39b700958e`. Confirmed: the SHA-1 of the served `index.html` is `f454c7b12abc983d329612425bb0755cac121b4e`, which equals the blob in `84074e0`. It was checked both in the in-app browser and in headless Chrome.

**Changes made:** none to the application. No commit, push or deploy. This report, `targets.mjs`, `targets-results.txt` and `screenshots/` are new and uncommitted.

**The prototype header notice is still removed (QA-14).** Nothing in this pass touched it.

## How each check was run

| Label | Method | Used for |
|---|---|---|
| **LIVE-BROWSER** | The Claude in-app browser on the live URL. Real clicks (element refs) and real key presses at an emulated 1366×768 viewport. | Section 1 |
| **LIVE-HEADLESS** | `qa_final/targets.mjs`: headless Chrome driven over DevTools on the **live URL** (not a downloaded copy). Phone and tablet viewports with touch emulation on. Output in `targets-results.txt`, screenshots in `screenshots/`. | Sections 2 and 3 |
| **SOURCE** | Reading or grepping the repo `index.html`, which is byte-identical to the deployed file. | Section 4, and to confirm causes |

No check in this pass ran against a downloaded HTML file or a local server.

---

## 1. Live functional checks (LIVE-BROWSER)

All of these passed. Test content was `[QA TEST] … please ignore`. It lives only in that browser tab's memory, because the app has no backend.

| Area | What was done | Result |
|---|---|---|
| Navigation | Clicked Home, Network, Jobs, Messaging, Notifications, Inside and the logo; opened the Me menu | Each one routes and sets the title. Messaging page overflow is 0. The logo goes to `#home`. The Me menu has 7 rows and Escape closes it. |
| Expertise search | Searched "payments", "sao paulo" and "user research", then clicked × | Ana Ribeiro shows as "Skills: Payments" (2 posts). The accent-insensitive search matches São Paulo. Grace Lim shows as "Skills: User Research", with a "No posts match" empty state. × clears the search and keeps focus in the field. |
| Directory → profile → return | Directory, "design", Tom Beckley, Escape, Escape | The profile opens on top of the directory (z 122 over 121). The first Escape returns to Tom's row with the query kept. The second returns to the Directory link. |
| LinkedIn messaging | Clicked Message on Ana's profile and sent a test line with Enter | The chat window opens on Ana with focus in the input. The "messages aren't delivered" note shows, the line appears, and the input clears. |
| Google Chat: success | Ana | "Opening…", then "Hand-off simulated… nothing was opened". Focus lands on Done. |
| Google Chat: failure and retry | Lars | The error text appears, with a LinkedIn fallback link and focus on Try again. Try again succeeds. |
| Google Chat: unavailable | Fatima | The profile explains there is no linked account. The hand-off shows "Google Chat · not linked". "Message on LinkedIn" closes the dialogs and opens the chat with Fatima. *See bug B1 for the accessible-name issue.* |
| Posting and audience | Composer, switch audience to My Office, Enter on Post | The help text updates ("Only people in the Los Angeles… office"). The post is published at the top, labelled "Internal · My Office (Los Angeles) · Project update". Focus returns to the composer button. |
| Polls (keyboard only) | Select Poll, enter "Yes" and "yes " | Rejected with "Poll options must be different." and focus on option 2. "Yes"/"No" publishes. Voting shows "Yes ✓ 100%" and keeps focus in the post. |
| Notifications | Badge, "Mark as read" from the keyboard menu, open a notification | The badge goes 5 → 4. Opening an unread notification routes correctly and the badge goes to 3. |
| Keyboard navigation | Fresh load, then Tab | "Skip to feed" is visible first and jumps to the feed. Tab reaches the post "…" menu: Enter opens it, Arrow keys move, Escape returns focus to "…". |

---

## 2. LinkedIn visual consistency (LIVE-HEADLESS screenshots)

**Limitation.** No signed-in LinkedIn reference was legitimately available. I did not use the account owner's LinkedIn session. The comparison below is against LinkedIn's public look and common LinkedIn conventions. **No pixel match is claimed.**

### What is consistent

Measured design tokens:
- Typography: the system font stack at 14 px base.
- Page background: `#f4f2ee`.
- Header: white, 52 px tall, with icon-over-label nav items.
- Cards: white, 8 px radius, 1 px hairline shadow.
- Pills: 600 weight, grey outline when idle, green fill when selected.
- Post layout: 48 px avatar, name with degree/department, meta line, 4-action bar.

Screenshots: `d1366-home.png`, `d1366-inside-top.png`, `d1366-notifications.png`, `d1366-profile.png`, `d1366-composer.png`.

### Visible inconsistencies, ranked by impact

| # | Issue | Where | Evidence |
|---|---|---|---|
| V1 | **No global search below 861 px.** `.gsearch{display:none}` at ≤860 px, with no search icon to replace it. On Inside, the feed's own search box still works. On Home, Network, Jobs and Notifications, phone and tablet users have no search at all. | Header, ≤860 px | `t390-feed.png`, `t768-feed.png` |
| V2 | **"…more" stranded on its own line.** When the 3-line cut falls on a paragraph break, the visible text looks complete and "…more" sits alone, right-aligned, on the next line. When the cut falls mid-sentence, "…more" is inline. The two placements read inconsistently. | Feed, all widths | `d1366-home.png` (Diego Salazar); `t768-feed.png` (Priya Nair, Hannah Okoye); `t390-feed.png` (Tom Beckley) |
| V3 | **Small tap targets at tablet widths (769–1024 px).** The QA-38 extensions apply only at ≤480 px. See section 3. | Pills, post "…", Sort, search × | `t768-feed.png` |
| V4 | **Phone meta line breaks awkwardly.** It wraps as "2d · Internal ·" / "Entire Organization · …", leaving a dangling separator at the end of a line. | Post header, ≤480 px | `t390-feed.png` |
| V5 | **Only "Inside" keeps a text label in the phone header.** The other items are icon-only. The current page (e.g. Notifications) has only an underline, with no label. This looks deliberate, to emphasise Inside, but it is inconsistent. | Header, ≤860 px | `t320-notifications-menu.png` |
| V6 | **Header search placeholder differs by page:** "I'm looking for…" on Inside, "Search" elsewhere. Probably intentional. Low impact. | Header, desktop | `d1366-inside-top.png` vs `d1366-home.png` |

---

## 3. Touch targets (LIVE-HEADLESS, touch emulation on)

"Hit" is the effective clickable area, measured by probing outward from each control's centre, so pseudo-element extensions count. The **design target** is 44×44. It is used here as a design preference, not as a claim about accessibility compliance. Full data is in `targets-results.txt`.

| Control | 320×568 | 390×844 | 768×1024 | 1024×768 | Notes |
|---|---|---|---|---|---|
| Header nav items | 36×52 | 40×52 | 52×52 | 68×52 | **0 px gap** at phone widths. Items touch, so there are no dead zones, but a tap near an edge can hit the neighbour. Accessible names are intact when labels are visually hidden ("Home", "5 Notifications" …). |
| Logo | 30×30 | 34×34 | 34×34 | 34×34 | Below target at all widths |
| Feed filter pills | 36 → **44** tall | 36 → **44** | **32** | **32** | 8 px gaps. Tablet has no extension. |
| Composer type pills | 36 → 44 | 36 → 44 | **32** | **32** | Same as above |
| Notification pills | 36 → 44 | 36 → 44 | **32** | **32** | Same as above |
| Sort by | 98×44 | 98×44 | **90×20** | **90×20** | |
| Search clear × | 44×43 | 44×43 | **24×24** | **24×24** | The "16 % covered" in the raw data is the round button's corners resolving to the input underneath. It is not a real overlap. |
| Post "…" | 44×44 | 44×44 | **32×32** | **32×32** | |
| Post "…more" | 70×44 | 70×44 | **70×20** | **70×20** | |
| Post "Show N comment(s)" | **62×16** | **62×16** | **62×16** | **62×16** | No extension at any width. Smallest target found. |
| Post author name | 74×20 | 74×20 | 74×20 | 74×20 | The 48 px avatar next to it opens the same profile, so impact is low. |
| Post actions | 70×52 | 84×52 | 178×40 | 98×40 | OK |
| Poll options | full width × **36** | × 36 | × 36 | × 36 | Width is ample, height is under 44. |
| Notification "…" | 40×44 | 40×44 | **36×36** | **36×36** | Phone widths are left-limited by design, so they don't overlap the row. |
| Notification menu rows | 220×40 | 220×40 | 220×40 | 220×40 | |
| Me menu: "View Profile" | **272×28** | **288×28** | **288×28** | **288×28** | The other 6 rows are 40 tall. |
| Composer Close / Post | 40×40 / n.m. | 40×40 / **66×32** | 40×40 / 66×32 | 40×40 / 66×32 | At 320×568 the Post button was below the fold, so it was not measured (n.m.). |

**Overlap:** no real overlaps were found between neighbouring controls at any width. At 390 px, the Sort extension and the first post's "…" were checked against each other last pass, and still do not overlap.

---

## 4. Optional capabilities against the requirements (SOURCE plus the brief)

**There is no PRD in the repository.** The only requirements source is the original concept brief given at the start of the project (2026-11-22). It has a problem statement, intended capabilities and scenarios. There is also a later owner instruction: *"Keep recognition/patent categories, structured event registration and other optional features out of this pass."* Every classification below cites the brief and invents no further requirements.

| Capability | Still absent? | Brief says | Classification |
|---|---|---|---|
| **Recognition** post category | Yes. Composer types are Project update, Question, Event, Idea, Learning opportunity, Employee community and Poll. | Capabilities: "Posts for project questions, updates, **recognition**, events, learning opportunities, and polls." Scenario: "sharing professional recognition with an appropriate employee audience." | **Explicitly promised but missing.** The owner deferred it, and the scenario can be done today with another post type plus the audience selector. |
| **Accomplishment** and **Patent** categories | Yes. No matches in the source. | Problem statement only: "employee accomplishments, published patents … can remain within small groups." Not in the capabilities list. | **Optional enhancement** |
| Structured **event** details and **RSVP** | Partly. There is an Event post type, an Events filter and an upcoming-events rail. There are no date/time/location fields, no RSVP, and the rail rows can't be clicked. | Events appear only as a post kind and in the scenario "discovering an internal event". RSVP and registration are not mentioned. | Event discovery: **Already supported through another flow.** Structured fields and RSVP: **Optional enhancement.** |
| **Ideas**, **Community** and **Polls** filters | Yes. The filters are All Company, My Department, My Office, Projects, Questions, Events and Learning. | "Search and filters for finding relevant posts and coworkers". No specific filter list. | **Optional enhancement.** Partly covered: feed search matches post category text, and the posts appear under All Company. |
| **Editing own posts** | Yes | Not mentioned | **Optional enhancement** |
| **Changing a poll vote** | Yes. Vote buttons are replaced by results after voting. | Only "polls" | **Optional enhancement** |
| **Poll duration and closed state** | Yes | Only "polls" | **Optional enhancement.** *But see B2:* seeded content implies a duration exists. |

---

## Results

### Confirmed remaining bugs

**B1. Google Chat button's accessible name doesn't contain its visible label when Google Chat is unavailable.** Low severity, accessibility. LIVE-BROWSER.
- **Reproduce:**
  1. Go to Inside → Company directory → Fatima Zahra.
  2. Inspect the "Message on Google Chat" button.
- **Evidence:** the visible text is "Message on Google Chat", but `aria-label` is "Google Chat is not available for Fatima Zahra".
- **Effect:** voice-control users saying "click Message on Google Chat" may not hit it, and screen-reader users hear a different name from the one shown. The explanatory note itself is fine.
- **Expected:** the accessible name starts with the visible text, e.g. "Message on Google Chat, not available for Fatima Zahra". Alternatively, keep the visible text as the name and put the reason in `aria-describedby`.

**B2. A seeded notification promises a poll deadline that doesn't exist.** Low severity, content. LIVE-BROWSER plus SOURCE `index.html:2675`.
- **Reproduce:**
  1. Open Notifications.
  2. Read "Kofi Mensah's poll ends in 2 days. You haven't voted yet."
- **Evidence:** polls have no duration, countdown or closed state anywhere in the app.
- **Expected:** reword the notification (e.g. "Kofi Mensah asked a poll question. You haven't voted yet."), or implement poll duration.

**Observations, not classed as bugs:**
- The composer audience resets to Entire Organization after each post.
- The publish toast says "Published to Google. Not visible outside the company." whatever the audience. It is accurate, but doesn't name a narrower audience.
- In the Lars failure state, the hand-off chip still reads "Direct message · Google Chat". That is acceptable, because the error text is explicit.

### Visual improvements, ranked by impact

1. **V1:** add a search entry point (e.g. a search icon) to the header at ≤860 px.
2. **V3 and section 3:** extend touch hit-areas to tablet widths. Specifically:
   - Key the existing ≤480 px extensions on `(pointer:coarse)` instead of width.
   - Add extensions for "Show N comments", the Me "View Profile" row, poll options and composer Post.
3. **V2:** keep "…more" inline at the end of the last visible line, or force the clamp to end mid-line.
4. **V4:** keep "Internal · <audience>" together on phone (no break after "Internal ·").
5. **V5:** consider a label, or a stronger active state, for the current header item on phone.
6. **V6:** use the same header placeholder on every page (optional).

### Explicitly required capabilities still missing

- **A Recognition post category.** The brief names it; the owner deferred it.

### Optional enhancements

These are not bugs:
- Accomplishment and Patent categories
- Structured event details and RSVP
- Clickable event rail rows
- Ideas, Community and Polls filters
- Editing your own posts
- Changing a poll vote
- Poll duration and closed state

### Not verified

- Real phones and tablets (iOS Safari, Android Chrome). Touch was emulated in headless Chrome only.
- Screen readers (VoiceOver, NVDA, TalkBack) and voice control. Accessible names came from Chrome's accessibility tree; no assistive technology was run.
- Firefox and Safari.
- Pixel-level comparison with signed-in LinkedIn (no legitimate reference available).
- Phone and tablet layouts in the in-app browser: its pane was hidden, so those widths were covered by LIVE-HEADLESS only.
- Hover states, which were checked only via computed styles.
- Composer Post button at 320×568, which was below the fold.

### Minimal recommended change list

Not implemented.

1. **B1:** change the unavailable Google Chat button so its accessible name begins with "Message on Google Chat" (one string in `index.html`).
2. **B2:** reword the seeded "poll ends in 2 days" notification (one string, `index.html:2675`).
3. **Touch targets:**
   - Change the QA-38 block from `@media (max-width:480px)` to `@media (pointer:coarse)`.
   - Add `::after` extensions to `.cmct`, the Me "View Profile" button (`.mvp`), `.jvote` and `#pub`.
4. **V1:** add a header search icon at ≤860 px that focuses the page's search (on Inside, `#fs`).
5. *(Owner decision)* Add a Recognition post type to `#types`. It is the only capability the brief names explicitly that is still absent.

---

## Files

- `qa_final/FINAL_VERIFICATION.md`: this report
- `qa_final/targets.mjs`: the read-only probe. Run it with `QA_PROFILE=<empty dir> node targets.mjs <url> <outdir>`.
- `qa_final/targets-results.txt`: raw measurements and accessible names from the live site
- `qa_final/screenshots/`:
  - `d1366-*` (10 desktop views)
  - `t320-*`, `t390-*`, `t768-*`, `t1024-*` (feed, Me menu and notification menu at each width)
