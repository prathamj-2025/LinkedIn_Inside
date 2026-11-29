# LinkedIn Inside: improvement pass and updated QA report

**Date:** 2026-11-28.

**Starting point:** the deployed site, https://linked-in-inside.vercel.app/. It serves commit `84074e0`: the SHA-1 of the served file equals the commit's blob.

**State of the work:**
- The changes are in the working tree only (`index.html`, +144/−34 lines).
- **Nothing is committed, pushed or deployed.** The live site still serves `84074e0`.

**Inputs:** the findings in `QA_REPORT_LIVE.md` (L01, U01–U03) and `FINAL_VERIFICATION.md` (B1, B2, V1–V6 and the touch-target table).

## Where each result comes from

| Label | What was tested | How |
|---|---|---|
| **LIVE** (before) | The deployed site | Headless Chrome driven over DevTools: real mouse clicks, key presses and typing. Results in `before/`. |
| **LOCAL** (after) | The changed `index.html`, opened from disk | The same scripts, same input method and same viewports. Results in `after/`. |

- The deployed site was **not** re-tested after the changes, because they are not deployed.
- No comparison with a signed-in LinkedIn account was made, and no pixel match is claimed.

**Viewports:**
- 320×568, 390×844, 768×1024 and 1024×768 with touch emulation on.
- 1366×768 and 1440×900 with a mouse.

**Scripts:**
- `probe.mjs` reproduces each finding.
- `targets2.mjs` covers touch targets, overlap and the keyboard flow of the search entry point.

---

## Finding by finding

Every item was reproduced on LIVE before any change.

### 1. Saved-search empty state (L01). Reproduced; fixed.

**Before (LIVE):**
- Save a post, open Saved, search "QA-nomatch-zz".
- The page shows "Nothing here yet · Save a post from the feed…" while the saved count shows 1.
- Home's Saved view had the same problem.

**Change:**
- When saved posts exist but none match the search, Inside and Home now show:
  - "No saved posts match "…""
  - "You have N saved post(s). Clear the search to see it/them."
  - A **Clear search** button.
- With nothing saved, the original "Nothing here yet" wording is kept.
- Clear search empties the query and stays in Saved. Focus goes back to the search box. On Home at narrow widths, where the box is closed, focus goes to the search button instead.
- Home's ordinary no-match heading now names the query too.

**After (LOCAL):**
- Inside: "No saved posts match "QA-nomatch-zz" | You have 1 saved post. Clear the search to see it. | Clear search". The count stays 1.
- Clicking Clear search: the query is empty, the saved post is back, and focus is in `#fs`.
- Home: the same wording, count 1. Clear search brings the post back and focuses `#gs`.

**Screenshots:**
- `before/` and `after/screenshots/1-inside-saved-nomatch.png`
- `…/1-home-saved-nomatch.png`

### 2. Google Chat button accessible name (B1). Reproduced; fixed.

**Before (LIVE):** the accessible name was "Google Chat is not available for Fatima Zahra", while the visible text is "Message on Google Chat".

**Related issue, also fixed:** for available people, the name was "Message Ana Ribeiro on Google Chat". That does not contain the visible label either.

**Change:**
- The button's accessible name is now its visible text in both states.
- `aria-describedby` points at the explanatory note under the buttons.
- `aria-disabled="true"` and the click behaviour are unchanged.

**After (LOCAL), from Chrome's accessibility tree:**
- Fatima: name "Message on Google Chat". Description: "Fatima doesn't have a Google Chat account linked yet. Use Message to reach Fatima on LinkedIn."
- Ana: name "Message on Google Chat". Description: the existing note about Google Chat.
- Fatima's fallback still works:
  - The hand-off shows the "not linked" state, with focus on "Message on LinkedIn".
  - Choosing it closes the dialogs and opens the chat with Fatima.

### 3. Poll notification wording (B2). Reproduced; fixed.

**Before (LIVE):** "Kofi Mensah's poll ends in 2 days. You haven't voted yet." Polls have no duration.

**Change:** the text is now "Kofi Mensah posted a poll. You haven't voted yet." No duration system was added.

**After (LOCAL):** the notification shows the new text, and "ends in" appears nowhere on the page.

### 4. Search at narrow widths (V1). Reproduced; fixed.

**Before (LIVE):** at 860 px and below, the header search box is hidden and nothing replaces it. Measured at 320, 390 and 768.

**Change:**
- At 860 px and below, a **Search** button (magnifier) is the first item in the header nav.
  - Its accessible name is "Search", like the other nav labels.
  - It has `aria-expanded` and `aria-controls="gs"`.
- It opens the **same** `#gs` input over the header, with a 44×44 **Close search** button. Search behaves exactly as before:
  - On Inside it drives the feed and people search.
  - Elsewhere it searches Home posts.
- On Inside, opening it scrolls the filters and results into view.
- **Escape** or **Close** closes it and returns focus to the magnifier. The query and results are kept.
- At 360 px and below, the "in" logo is hidden to make room for eight 38 px buttons. The logo duplicates Home, and the Home button stays.

**After (LOCAL), at 320, 390 and 768:**
- The magnifier opens a full-width box with focus in it and `aria-expanded="true"`. The nav underneath is hidden.
- Typing "payments" on Inside gives "People across Google · 1" and "2 posts match "payments"".
- Escape sets `aria-expanded="false"`, moves focus to the magnifier and keeps the query.
- Enter on the magnifier reopens the box.
- Close returns focus to the magnifier.
- From Network, typing "dashboard" routes to Home and shows "Posts matching "dashboard"", with focus still in the box.
- At 1024 px and above, the magnifier is hidden and the desktop search box is unchanged.

**Screenshots:**
- `before/screenshots/hdr-390-home.png`
- `after/screenshots/w390-search-open.png`, `w390-search-home.png`, `w320-search-open.png`, `w768-search-open.png`

### 5. Touch targets (U03 and the touch-target table). Reproduced; improved.

**Rule choice:**
- The hit-area rules used to apply only at `max-width:480px`. Tablets and touch laptops were left out.
- They now apply under **`(max-width:480px), (any-pointer:coarse)`**: narrow windows as before, plus any device that has a touch screen, at any width.
- Desktop with a mouse is unchanged: 1366 and 1440 measure the same as before.
- Invisible pseudo-elements enlarge the clickable area. Visible sizes grow only where a neighbour's gap can't absorb the extension.

**Effective hit areas**, in px (wide controls: hit height):

| Control | LIVE 390 | LOCAL 390 | LIVE 768 | LOCAL 768 | LIVE 1024 | LOCAL 1024 |
|---|---|---|---|---|---|---|
| Profile Message / Google Chat / Follow | ×32 | ×44 (40 visible) | ×32 | ×44 | ×32 | ×44 |
| Feed, composer and notification pills | ×44 | ×44 | ×32 | **×44** (36 visible) | ×32 | **×44** |
| Sort | 98×44 | 98×44 | 90×20 | **98×44** | 90×20 | **98×44** |
| Search clear × | 44×43 | 44×43 | 24×24 | **44×43** | 24×24 | **44×43** |
| Post "…" | 44×44 | 44×44 | 32×32 | **44×44** | 32×32 | **44×44** |
| "…more" | 70×44 | 70×44 | 70×20 | **70×44** | 70×20 | **70×44** |
| "Show N comments" | 62×16 | **74×44** | 62×16 | **74×44** | 62×16 | **74×44** |
| Poll options | ×36 | **×44** | ×36 | **×44** | ×36 | **×44** |
| Notification "…" | 40×44 | **44×44** | 36×36 | **44×44** | 36×36 | **44×44** |
| Notification menu rows | ×40 | **×44** | ×40 | **×44** | ×40 | **×44** |
| Me menu: View Profile / other rows | ×28 / ×40 | **×44 / ×44** | ×28 / ×40 | **×44 / ×44** | same as 768 | **×44 / ×44** |
| Composer Close / audience / Post | 40 / 40 / 66×32 | **44 / 44 / 66×44** | same as 390 | **44 / 44 / 66×44** | same | same as 768 |
| Profile Close | 40×40 | **44×44** | **40×26** | **44×44** | **40×26** | **44×44** |
| Logo | 34×34 | **44×44** | 34×34 | **44×44** | 34×34 | **44×44** |
| Header nav items | 40×52 | 40×52 | 52×52 | 52×52 | 68×52 | 68×52 |

**Not changed:**
- Header nav items at 320 are 38×52; they were 36×52 before. They touch, with no gap, so there are no dead zones.
- At 1366 and 1440 with a mouse, every measurement is identical to LIVE.

**Overlap:**
- Every measured control's own visible box resolves to itself at every width, so no extension covers a neighbour.
- The one exception is the search ×'s round corners at mouse widths. They resolve to the input underneath, as on LIVE. That is not an overlap between two controls.
- Pill, poll, profile-button and menu gaps were re-measured at 8 px or more.
- The "…more" extension now grows upward only, so it can't reach the comment count below it.

**Pre-existing bug found and fixed while measuring:**
- At 768 px and above, on LIVE, the bottom 12 px of the profile × were covered by the profile header block (`.ptop`, z-index 2), so taps there did nothing (hit 40×26).
- It now has `z-index:3` and measures 40×40 with a mouse, 44×44 on touch.

**Screenshots:**
- `before/` and `after/screenshots/w390-poll.png`, `w390-profile-ana.png`, `w390-me-menu.png`, `w768-feed.png`, `w768-notification-menu.png`, `w1024-composer.png`

### 6. Search and filter scope (U01). Reproduced; clarified.

**Before (LIVE):** search "Engineering" and choose My Office. The posts narrow to Los Angeles, but "People · 5" lists Bengaluru, Berlin and Los Angeles, with no explanation.

**Change (labels only, no new filter system):**
- The people heading is now "People across Google · N".
- When a filter is on, the subtitle adds 'The "My Office" filter applies to posts only.'
- The count line reads "3 posts match "Engineering" in My Office".
- The pill group's accessible name changed from "Feed filters" to "Post filters".

**After (LOCAL):** all three labels appear as described. The filtering results are identical to LIVE.

**Screenshots:** `…/6-office-scope.png`, before and after.

### 7. Home Video / Photo / Write article (U02). Reproduced; clarified.

**Before (LIVE):** all three open "Create a post" with no indication that media and articles aren't supported.

**Change:**
- The composer opens with a short note naming the shortcut, for example "Article writing isn't available in this prototype. You can share a text post."
- The note is linked to the text box with `aria-describedby`.
- "Start a post" shows no note.
- No media or article tools were built.

**After (LOCAL):**
- Each shortcut shows its own note.
- Escape returns focus to the shortcut that opened the composer.
- No note appears for "Start a post".

**Screenshots:** `…/7-write-article.png` and `after/screenshots/w390-home-video.png`.

### 8. "…more" placement (V2). Reproduced; fixed.

**Before (LIVE):** the check is "'…more' has no text on its line". It failed on:

| Width | Inside posts | Home posts |
|---|---|---|
| 1366 | 23 of 32 | 5 of 6 |
| 768 | 24 of 32 | 5 of 6 |
| 390 | 6 of 32 | 1 of 6 |

The cause: when line 3 of the preview is a paragraph break, "…more" sits alone under text that looks complete.

**Change:**
- When the preview's last line is blank, the preview now ends one line earlier, so "…more" sits on a line of text.
- The preview is recomputed when the window width changes.
- Expanding still works: it removes the clamp and the inline height, and moves focus to the text.

**After (LOCAL):**
- 0 failures at all six widths, for both feeds (32 Inside and 6 Home previews checked each time).
- After expanding: max-height is `none` and focus is on the post text.

**Screenshots:** `…/8-768-inside-feed.png`, `…/8-1366-home-feed.png`, `…/8-390-inside-feed.png`.

### 9. Post metadata wrapping (V4). Reproduced; fixed.

**Before (LIVE):** a "·" was left at the end of a line in 31 of 34 internal posts at 390, 35 at 320, and 18 at 1024.

**Change:**
- Internal post details are now separate items that wrap only between items.
- Each item draws its own leading separator. The separator of an item that starts a line is clipped, so no line starts or ends with "·".
- The text is unchanged. Tests that read it (age, "My Office (Los Angeles)", "Group: …") still pass.

**After (LOCAL), at all six widths:**
- 0 dangling text separators.
- The separator check (136 segments) finds no visible leading separators, none missing mid-line, and no clipping on the right.

**Screenshots:** `…/w320-feed.png`, `…/w390-feed.png`.

### 10. Active page in the icon-only header (V5). Reproduced; improved.

**Before (LIVE):** at 860 px and below, the current page was shown only by a darker colour and a 2 px underline. The always-visible "Inside" label could read as the current page.

**Change:**
- At 860 px and below, the current item now has a bolder icon (stroke 2.3, up from 1.6) and a 3 px underline.
- `aria-current="page"` is unchanged.
- The Inside label is kept, as a deliberate emphasis.

**After (LOCAL):** measured `border 3px` and `iconStroke 2.3px` on the selected item at 320, 390 and 768. Desktop is unchanged: 2 px and 1.6 px.

**Screenshots:** `…/hdr-320-notifications.png`, `…/hdr-390-notifications.png`.

### 11. Search placeholder (V6). Reproduced; standardised.

**Before (LIVE):** the placeholder was "I'm looking for…" on Inside and "Search" elsewhere. No reason for the difference is recorded in the code, the report or the brief.

**Change:**
- The placeholder is "Search" on every page.
- The accessible name still says what is searched: "Search inside Google" on Inside, "Search posts" elsewhere.

**After (LOCAL):** "Search" on every page, at all six widths.

---

## Tests run

All runs are LOCAL, on the changed file.

| Suite | Checks | Result |
|---|---|---|
| `qa_tests/run.sh` (main journeys, QA-01 to QA-14 fixes) | 69 | 69 pass |
| `qa_tests/find.sh` (search, saved, accessibility) | 24 | 24 pass |
| `qa_tests/find.sh` with chat tool "Teams" / none | 6 + 6 | all pass |
| `qa_tests/lay.sh` (layout, 17 widths) | 17 | 17 pass\* |
| `qa_tests/resp.sh` (responsive, 6 sizes) | 99 | 99 pass |
| `qa_tests/keys.mjs`, normal / reduced motion (real key events) | 8 / 10 | all pass |
| `probe.mjs`: 11 findings × 6 viewports | n/a | every finding behaves as described above |
| `targets2.mjs`: touch targets, overlap, search keyboard flow, focus restoration from menus and dialogs, 6 viewports | n/a | as in the table above |

\*The first run of `lay.sh` caught a regression: the new magnifier was visible at 861 px, overflowing by 6 px, because a later `.gitem` rule overrode its `display:none`. It was fixed with a more specific selector, and all 17 now pass.

`targets2.mjs` also caught a regression: the new metadata markup reused the class `.mlist`, which is already the Messaging list's class, so the items stacked vertically. The class was renamed `pmlist` and re-checked.

**Preserved behaviour:** covered by the suites above and re-checked by the probes.
- Separate public and internal drafts (run, find)
- Expertise search and returning to the directory (find, run)
- Audience and employee-group selection (run)
- LinkedIn messaging; Google Chat success, unavailable and retry (run, probe)
- Comment drafts, reactions, saves, polls and notification counts (run, find)
- Keyboard and dialog focus (keys, probe)
- Reduced motion (keys reduced)
- The prototype header notice stays removed; nothing touched it.

## Unresolved, or not done

- **Not deployed.** The live site still shows every "before" behaviour until these changes are committed and deployed. Nothing after the change was verified on the deployed site.
- **Header nav items on phones are 38–40 px wide.** They touch each other, so there are no dead zones, but they are narrower than 44. Widening them would need fewer header items.
- **At 360 px and below, the "in" logo is hidden** to fit the search button. It is a duplicate of Home, but it is a visible branding change on the smallest phones.
- **Post author names stay 20 px tall.** The 48 px avatar next to each name opens the same profile.
- **Search clear × measures 44×43**, one pixel short, as before.
- **Not verified:**
  - Real phones and tablets: touch was emulated in Chrome.
  - Safari and Firefox.
  - Screen readers and voice control. Accessible names and descriptions were read from Chrome's accessibility tree only.
  - A signed-in LinkedIn comparison.
- **Out of scope, untouched:** Recognition, Accomplishment and Patent categories; structured events and RSVP; extra category filters; editing posts; changing votes; poll deadlines; a backend; real integrations.

## Updated QA status

These are the open items from the two input reports.

| ID | Item | Status after this pass (local) |
|---|---|---|
| L01 / D03 | Saved-search empty state | Fixed |
| B1 | Google Chat button accessible name | Fixed (both states) |
| B2 | Poll "ends in 2 days" notification | Fixed |
| V1 | No search below 861 px | Fixed (search button and overlay) |
| U03 / V3 | Touch targets on phones and tablets | Improved to about 44 px on every listed control; the header nav is still 38–40 px wide |
| — | Profile × partly covered at 768 px and above | Fixed (new, pre-existing on LIVE) |
| U01 | Office filter scope unclear | Fixed (labels) |
| U02 | Media shortcuts open a text composer silently | Fixed (contextual note) |
| V2 | "…more" stranded | Fixed |
| V4 | Dangling metadata separators | Fixed |
| V5 | Weak active state in the icon-only header | Improved |
| V6 | Inconsistent placeholder | Fixed |
| Recognition category | Named in the brief | Still absent: owner-deferred and out of scope here |
