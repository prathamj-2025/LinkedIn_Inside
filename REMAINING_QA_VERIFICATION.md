# Remaining QA findings: verification pass

Sections 1 to 4 record the verification of `a828d01`, which made no code changes. Section 5 records the follow-up fix pass, which fixed all 8 confirmed issues in the working tree. **Those fixes are not committed, pushed or deployed**; the live site still serves `a828d01`.

## 1. Version under test

| Item | Value |
|---|---|
| Current commit | `a828d01` ("Fix remaining QA findings, refine post cards, update QA report"). Local `HEAD` and `origin/main` are the same. |
| Uncommitted application changes | **None.** `git status` is clean apart from the new, untracked `qa_verification/` folder (the test script, results and screenshots from this pass) and this report. |
| Local vs live | **Identical.** On 2026-11-28 at 18:48 PST, `https://linked-in-inside.vercel.app/` (fetched with a cache-busting query) was byte-identical to `index.html` at `a828d01`. Both have SHA-1 `13a07111567684a204f3035d81b8a4a36891a6ed`. |
| Which version each result applies to | Every result here applies to `a828d01`. |
| How the results were produced | **Main evidence:** `qa_verification/remaining.mjs` drives headless Chrome over the DevTools Protocol against the local `a828d01` file. It uses real mouse clicks and key presses at exact viewports (1366×768, 1440×900, 1024×768, 768×1024, 390×844 and 320×568), and phone sizes use mobile and touch emulation. **Live spot checks:** QA-32, 33, 35 and 39 (logo and Messaging overflow) were repeated on the live URL in the in-app browser at 1024×768, with the same results. |
| Raw output | `qa_verification/remaining-results.txt` |
| Screenshots | `qa_verification/screenshots/*.png` (20 files) |
| Test content | Posts, comments and messages created during the run start with `[QA TEST]` and exist only in memory. A reload clears them. No existing content was changed. |

Findings QA-01 to QA-13, QA-17, QA-18, QA-20 to QA-31 and QA-34 are already reported fixed in `QA_REPORT.md`. They are not treated as current failures here.

## 2. Summary

| ID | Current status | Type | Severity |
|---|---|---|---|
| QA-32 | **Confirmed, still open** | Usability improvement | Low |
| QA-33 | **Confirmed, still open** | Bug (misleading copy) | Low |
| QA-35 | **Confirmed, still open** | Bug | Low |
| QA-36 | **Confirmed, still open** | Usability improvement (keyboard access) | Low |
| QA-38 | **Partly fixed.** Post actions are 52 px tall. Pills, "…", Sort and "…more" are still small, though nothing overlaps. | Usability improvement | Low |
| QA-39 (logo) | **Confirmed, still open** | Usability improvement | Low |
| QA-39 (Messaging scroll) | **Confirmed, still open.** The page overflows by 66 px of padding; the conversation itself does not need to scroll. | Bug (layout) | Low |
| QA-39 (wording, "…more") | **Resolved** | n/a | n/a |
| QA-15 | Absent | Optional feature | n/a |
| QA-16 | Absent | Optional feature | n/a |
| QA-19 | Absent | Optional feature | n/a |
| QA-37 | Edit, changing a vote and poll duration are absent. Duplicate options are accepted. Delete plus Undo works. | Optional features, plus one small validation bug | Low |
| QA-14 | Header note stays removed. The disclosures that remain are truthful. | Deliberate design decision (owner) | n/a |

## 3. Item details

### QA-32: Directory context and comment authors

- **Status:** Confirmed, still open.
- **Type:** Usability improvement.

**Steps executed** (1366×768, real clicks)
1. Clicked **Company directory**.
2. Typed `design`, which returned 4 people: Aiko Mori, Tom Beckley, Hannah Okoye and Priya Nair.
3. Clicked the second result, Tom Beckley.
4. Pressed Escape.
5. Reopened the directory.
6. Opened the comments on a post and clicked a comment author's name, then their avatar.
7. Clicked a post author's name.

**Expected**
- The profile opens on top of the directory.
- Closing the profile returns to the same directory list, with the query and position kept.
- A comment author's name or avatar opens their profile, like a post author's does.

**Observed**

| Check | Result |
|---|---|
| Profile opened for the right person | Yes: Tom Beckley → Tom Beckley |
| Directory still open under the profile | **No.** It closes as the profile opens. |
| After Escape | Both closed; focus returned to the **Company directory** button. |
| Reopened directory | Query empty, list reset to everyone. The `design` search has to be typed again. |
| The directory list | Does not scroll at 1366×768, so there was no scroll position to keep. |
| Comment author, e.g. Yuki Tanaka | A plain `DIV` with no button, link or tabindex, and an `auto` cursor. Clicking the name or the avatar opens nothing. |
| Post author name (Priya Nair) | Opens Priya Nair's profile (correct). |

Confirmed again on the live site: profile open, directory closed, and no interactive comment authors.

- **Evidence:** `qa32-profile-from-directory-1366.png`, `qa32-after-closing-profile-1366.png`, `qa32-comment-authors-1366.png`
- **Code:**
  - `index.html:2195-2197`: the `.opro` click handler calls `closeM("listModal")` before `openProfile()`.
  - `index.html:1967-1972`: `openDir()` rebuilds the list with an empty query.
  - `index.html:1797-1799`: the comment markup (`.cmt .n` is a `div`).

**Smallest correction**
- **Directory:** remove the `closeM("listModal")` call from the `.opro` handler, so the profile stacks on the directory. The modal stack already handles two layers, as the profile → Google Chat flow does. Escape would then return to the directory row with the query intact. The profile's **Message** and hand-off **Done** and **Message on LinkedIn** paths would need `closeAllM()` instead of closing only the profile, so the conversation window isn't left under the directory.
- **Comment authors:** wrap the comment avatar and name in `<button class="opro" data-per="…">`. The existing handler then opens the right profile.

### QA-33: Fatima's unavailable workplace-chat flow

- **Status:** Confirmed, still open.
- **Type:** Bug (misleading copy).

**Steps executed** (1366×768)
1. Opened Fatima Zahra's profile, which shows Message, Message on Google Chat and Follow.
2. Clicked **Message on Google Chat**.
3. For comparison, did the same for Ana Ribeiro, who has a linked account.

**Expected:** in the unavailable state, nothing should suggest that a direct Google Chat route exists.

**Observed**

| | Fatima (unavailable) | Ana (available) |
|---|---|---|
| Channel chip | "Direct message · Google Chat", green Chat icon, colour `rgba(0,0,0,0.75)`, opacity 1 | Same text, colour and icon |
| Warning | "Google Chat isn't available for Fatima. Fatima doesn't have a Google Chat account linked…" | none |
| Footer | Back to profile · **Message on LinkedIn** | Cancel · Open Google Chat |

The chip is the same in both states, so the recipient card still advertises a direct Google Chat channel right above the warning that says there isn't one. The warning, the footer and the profile's own note are correct. Confirmed again on the live site.

- **Evidence:** `qa33-fatima-unavailable-1366.png`, `qa33-ana-available-1366.png`
- **Code:** `index.html:2102-2106`. `renderHand()` always renders `.hchan` "Direct message · {tool}"; the unavailable branch is at `index.html:2124`.
- **Smallest correction:** in `renderHand()`, when `state` is unavailable, render the chip as "Google Chat · not linked" with a muted colour and no Chat icon, or leave it out.

### QA-35: Notification badge

- **Status:** Confirmed, still open.
- **Type:** Bug.

**Steps executed** (1366×768)
1. Loaded the page.
2. Opened Notifications.
3. Used each row's "…" menu to mark n1, then n2 and n3, as read.
4. Marked n1 to n3 unread again.
5. Returned to Inside.

**Expected:** the badge shows the current number of unread notifications and comes back when items are marked unread.

**Observed**

| Step | Unread rows | Badge |
|---|---|---|
| Load | 5 (in data) | "5" |
| Open Notifications | 5 | **hidden** |
| n1 marked read | 4 | hidden |
| n1 to n3 marked read | 2 | hidden |
| n1 to n3 marked unread | 5 | **hidden** |
| Back on Inside | 5 | **hidden** |

- The badge is a static "5" in the HTML.
- Visiting the page hides it permanently. It never shows the actual count again.
- The Messaging badge, by contrast, is computed (`msgBadge()`).
- Confirmed again on the live site: after reading and then un-reading, it stays hidden with 5 unread.
- **Evidence:** `qa35-badge-after-marking-unread-1366.png`
- **Code:**
  - `index.html:735`: static `<span class="gdot" id="notifDot">5</span>`.
  - `index.html:2786`: `route()` sets `hidden=true` on visit.
  - `index.html:2850-2858`: open, mark read/unread and delete never update the badge.

**Smallest correction:** add a `notifBadge()` that sets the badge text to `NOTIFS.filter(n=>n.un).length` and hides it at 0. Call it at startup, after mark read/unread, after delete and after opening a notification. Keep or drop the hide-on-visit as a product choice: LinkedIn clears "new" on visit, but the badge should then reappear when something is marked unread.

### QA-36: Composer focus and skip link

- **Status:** Confirmed, still open.
- **Type:** Usability improvement (keyboard access).

**Steps executed** (1366×768, real Tab and Enter key events)
1. Loaded the page and pressed Tab from the top until focus reached the first post.
2. Focused **Share with Google employees** and pressed Enter.
3. Tabbed to the text box.
4. Pressed Escape.

**Expected:** opening the composer puts focus in the text box, and a "Skip to feed" link is available.

**Observed**

| Check | Result |
|---|---|
| Skip link | None (no element with "skip" in its text or class). |
| Tab presses from page start to the first post control | **27** |
| Initial focus when the composer opens | **Close (×) button** |
| Tab presses from there to the text box | **8** (Close, then 7 post-type pills) |
| Focus after Escape | Returns to **Share with Google employees** (correct) |

- **Evidence:** `qa36-composer-initial-focus-1366.png`
- **Code:**
  - `index.html:1885-1888`: `openM()` focuses the first `button,textarea,input,select`, which is Close.
  - `index.html:2451-2463`: `openComposer()`.
  - `index.html:707`: the header, which comes first in the body.

**Smallest correction**
- **Composer:** add `$("#ptext").focus()` at the end of `openComposer()`.
- **Skip link:** add a visually hidden "Skip to feed" **button**, not an `href="#feed"` link, because the app uses the URL hash for routing. Make it the first child of `<body>`, shown on focus, and have it focus the feed search box or first post on Inside.

### QA-38: Mobile target sizes

- **Status:** Partly fixed.
- **Type:** Usability improvement. No overlaps or mis-taps were found.

**Steps executed:** at 390×844 and 320×568, with mobile and touch emulation, I measured the rendered size of each control. For each control in view, `elementFromPoint` at its centre was checked to confirm a tap there reaches that control. I opened the post "…" menu, the Me menu, the composer and Notifications.

**Expected:** important controls are easy to tap and don't crowd neighbours. For reference: WCAG 2.2 AA 2.5.8 sets 24×24 px or equivalent spacing; the common comfort target is 44 px.

**Observed (390×844; 320×568 is the same unless noted)**

| Control | Size (w×h px) | Spacing / overlap | ≥ 24 | ≥ 44 |
|---|---|---|---|---|
| Feed filter pills (7) | 71–131 × **32** | 8 px gaps; wrap to 3 rows (no sideways scroll); 0 overlaps; centre hit-test OK | ✓ | ✗ |
| "Sort by: Top" | 89 × **20** | Stands alone: 16 px below the search box, and the nearest control below is the first post's author link. The 24 px spacing rule is met. | ✓ by spacing | ✗ |
| Feed search box | 326 × 36 (272 × 36 at 320) | n/a | ✓ | ✗ |
| Clear search "×" | **24 × 24** | Inside the search box, right edge | ✓ (minimum) | ✗ |
| Post "…" | **32 × 32** | Top-right of the card, nothing adjacent | ✓ | ✗ |
| Post actions: Like, Comment, Save, Send | 84 × **52** (70 × 52 at 320) | 2 px gaps | ✓ | **✓ (fixed)** |
| "…more" | 68 × **20** | Overlays the last text line, about 14 px above the counts row | ✓ by spacing | ✗ |
| Header nav icons | 40 × 52 (36 × 52 at 320) | Adjacent, no gaps | ✓ | ✗ in width |
| Post "…" menu items | 261 × 56 | Menu stays inside the viewport at both sizes | ✓ | ✓ |
| Me menu items | 302 × 40 ("View Profile" 270 × 28) | n/a | ✓ | ✗ |
| Composer type pills (7) | 51–171 × **32** | 8 px gaps, wrap, 0 overlaps | ✓ | ✗ |
| Composer Close / audience select / Post | 40×40 / 326×40 / 66×32 | **Post** is reachable by scrolling the dialog at 320×568. The 174×24 "Entire Organization" chip is a label, not a control. | ✓ | ✗ |
| Notification filter pills | 43–88 × **32** | 8 px gaps | ✓ | ✗ |
| Notification "…" | 36 × 36 | n/a | ✓ | ✗ |

- Nothing overlaps, and every hit-test landed on the intended control.
- Every control meets the WCAG 2.2 AA minimum, either by size or by spacing.
- The remaining issue is comfort. Pills (32 px), "…" (32 px), Sort (20 px) and "…more" (20 px) are below the 44 px touch target that the original finding asked for. (The "Entire Organization" chip in the composer is a label, not a control; an earlier draft listed it by mistake.)

- **Evidence:** `qa38-pills-sort-390x844.png`, `qa38-pills-sort-320x568.png`, `qa38-post-menu-390x844.png`, `qa38-post-menu-320x568.png`, `qa38-composer-390x844.png`, `qa38-composer-320x568.png`
- **Code:** `index.html:142` (`.pill` height 32), `:159` (`.sortbtn` padding 2 px), `:181` (`.pmore` 32×32), `:199` (`.seemore`), `:153` (`.fclear` 24×24). The phone breakpoint is at `:203`.

**Smallest correction:** inside the existing `@media (max-width:480px)` block:
- `.pill{height:40px}` (or 44)
- `.pmore{width:44px;height:44px}`
- `.sortbtn{padding:12px 0}`
- `.seemore{padding-top:12px;padding-bottom:12px}`

All of these are CSS-only.

### QA-39: Polish items

- **Status:** The logo and the Messaging overflow are confirmed open. The reaction wording and "…more" are resolved.
- **Type:** The logo is a usability improvement, and the Messaging overflow is a layout bug.

**Steps executed**
1. Inspected the logo element, went to Messaging and clicked the logo for real.
2. Measured the Messaging page at six sizes, with and without a thread open, and scrolled it to the bottom.
3. Created a `[QA TEST]` post, liked it once and added one comment.
4. Clicked "…more" on a long post.

**Logo**
- **Expected:** the "in" logo goes to Home, as on LinkedIn.
- **Observed:** it is a `DIV` with no role, no tabindex and an `auto` cursor. Clicking it on Messaging leaves the hash at `#messaging`, so nothing happens, and keyboard users can't reach it. Confirmed again on the live site.

**Messaging page overflow at 1366×768**
- **Expected:** the Messaging card fills the viewport, and only the conversation list or thread scrolls, and only when its content is longer than the space.

**Observed**

| Viewport | Page overflow | Messaging card | List scrolls inside | Thread scrolls inside |
|---|---|---|---|---|
| 1366×768 | **66 px** | 76–744 (fits) | no | no (466 / 466) |
| 1440×900 | **66 px** | 76–876 (fits) | no | no |
| 1024×768 | **66 px** | 76–744 (fits) | no | no |
| 768×1024 | 0 | 68–1008 | no | no |
| 390×844 | 0 | 52–844 | no | no |
| 320×568 | 0 | 52–568 | no | **yes (366 / 314): legitimate** |

- The card always fits the viewport above 860 px.
- The extra 66 px is the page's general `padding-bottom:90px`, which leaves only empty background below the card.
- That padding is unnecessary page overflow, not conversation scrolling. The only legitimate internal scroll found is the thread body at 320×568.
- Scrolling the page by those 66 px tucks the thread header under the sticky top bar (see the screenshot).
- **Evidence:** `qa39-messaging-1366x768-scrolled-to-bottom.png`

**Reaction wording:** resolved.
- After one Like, the Like button's label reads "Like. 1 reaction", and the counts row shows the number with the reaction icons, as LinkedIn does.
- After one comment, the counts row reads "1 comment" and its button label reads "Show 1 comment".
- Across the feed, no "1 reactions" or "1 comments" appears.
- **Evidence:** `qa39-singular-wording-1366.png`

**"…more":** resolved.
- 32 long posts are clamped, each with a "…more" button.
- Clicking it expanded the post from 72 px to 160 px, removed the clamp, and moved focus to the post text.
- A cosmetic observation, not a defect: a post whose first paragraph is short (for example Tom Beckley's) shows a blank line and then "…more" on its own line, because the clamp includes the empty paragraph line. Visible in `qa38-pills-sort-390x844.png`.

**Code**
- `index.html:709`: `<div class="logo" aria-label="LinkedIn">in</div>`.
- `index.html:80`: `.page{…padding:24px 0 90px}`.
- `index.html:597`: `.msg{height:calc(100vh - 52px - 48px)}`.
- `index.html:1779-1788` and `:1789-1792`: the "…more" code and `socHTML`, now correct.

**Smallest correction**
- **Logo:** make it `<button class="logo" data-nav="Home" aria-label="LinkedIn Home">in</button>`. The existing `[data-nav]` handler routes it.
- **Messaging overflow:** add `.page.mpage{padding-bottom:24px}` for widths above 860 px, so 744 + 24 = 768 with no overflow.

### QA-37: Edit, poll changes, duplicates, duration, Delete/Undo

- **Status:** Edit, changing a vote and poll duration are absent. Duplicate options are accepted. Delete plus Undo works.
- **Type:** Optional features, plus one small validation bug (duplicates).

**Steps executed** (1366×768)
1. Published a `[QA TEST]` post and opened its "…" menu.
2. Voted on a seeded poll.
3. Opened the composer, chose **Poll**, and entered two identical options, both `[QA TEST] Same`.
4. Published it.
5. Deleted the own post, then clicked Undo.

**Observed**

| Check | Result |
|---|---|
| Own post "…" menu | Save · Delete post. **No Edit.** |
| After voting | All vote buttons are replaced by results (✓ on the chosen option). Nothing lets you change or remove the vote. |
| Poll composer fields | 4 option inputs. **No duration** (no select, date or number field). |
| Duplicate options | **Accepted.** The poll published with two identical options, "[QA TEST] Same" and "[QA TEST] Same". |
| Delete | Takes effect immediately, with no confirmation dialog. A "Post deleted. Your post was removed from the feed." card appears, with focus on **Undo**. |
| Undo | Restores the post. |

Delete plus Undo is a sound pattern, so the lack of a confirmation is not a defect.

- **Evidence:** `qa37-poll-after-vote-1366.png`, `qa37-duplicate-options-composer-1366.png`, `qa37-delete-undo-card-1366.png`
- **Code:**
  - `index.html:2746-2751`: `postMenu()`, with no Edit item.
  - `index.html:2238-2246`: voting only when `voted===null`.
  - `index.html:2328-2330`: poll validation, which only checks for at least two options.
  - `index.html:1112-1118`: the poll fields.

**Smallest correction**
- **Duplicates** (the only part that is a bug): in the publish handler, reject the poll when the trimmed, lower-cased options contain a repeat, with the toast "Poll options must be different."
- **Edit, vote change and duration:** optional features. Leave them unless the owner wants them.

### QA-15: Recognition, Accomplishment and Patent categories

- **Status:** Absent.
- **Type:** Optional feature.

**Observed**
- The composer offers Project update, Question, Event, Idea, Learning opportunity, Employee community and Poll.
- The words "recognition", "accomplishment" and "patent" don't appear anywhere in the app.

- **Code:** `index.html:1099-1106`, the `#types` pills.
- **Smallest correction (if wanted):** add three `data-t` pills and seed one post of each, or record them as out of scope.

### QA-16: Event date, time, location and RSVP

- **Status:** Absent.
- **Type:** Optional feature.

**Observed**
- **Events filter:** shows 2 event posts. Each has the "Event" label only, with no structured date, time or place, and no RSVP, Interested, Going or Register button.
- **"Upcoming company events" rail:** 4 rows, for example "DEC 12 Tokyo winter open house · Tokyo office · 4:00 PM JST". They are plain `DIV`s; clicking one does nothing (no route, dialog or toast).
- **Composer:** choosing the Event type adds no date, time or place fields.

- **Evidence:** `qa16-events-filter-1366.png`
- **Code:** `index.html:1058-1059` (rail container), `:1868` (rail rendering) and `:1099-1106` (types).
- **Smallest correction (if wanted):** add an "Interested" toggle on event posts and rail rows. Make the rail rows buttons that filter to the matching event post.

### QA-19: Filters for Ideas, Employee community and Polls

- **Status:** Absent.
- **Type:** Optional feature.

**Observed**
- The feed pills are All Company, My Department, My Office, Projects, Questions, Events and Learning.
- The All view contains 5 Idea, 6 Employee community and 2 Poll posts. They are reachable only through All, search or topics.

- **Code:** `index.html:1018-1026` (pills), plus the filter logic in `list()`.
- **Smallest correction (if wanted):** add Ideas, Community and Polls pills, or a single "More" pill. On phones this adds a fourth row of pills, so pair it with sideways scrolling.

### QA-14: Disclosures (owner decision)

- **Status:** The header note stays removed, as the owner instructed. The disclosures that remain are truthful.
- **Type:** Deliberate design decision.

**Steps executed:** I checked the Inside header, footer, hand-off (confirm, then done), Fatima's unavailable state, the LinkedIn message window, the Messaging page, Send/share, and Jobs.

**Observed**

| Place | Text | Truthful? |
|---|---|---|
| Inside header | No prototype note (as decided). The header copy describes the concept: "Verified Google employees only · Offices worldwide" and "Access depends on verified current employment…" | Product copy; not a claim about this demo's sign-in |
| Footer (Inside; visible at 1366, 390 and 320) | "Concept prototype · USC MOR 530" | ✓ |
| Hand-off, confirm | "Prototype simulation" tag; "Nothing from LinkedIn Inside is copied over…" | ✓ |
| Hand-off, done | "Hand-off simulated. In the real product, Google Chat would now open… In this prototype nothing was opened and no message was sent." | ✓ |
| Hand-off, Fatima | "Prototype simulation" tag and an accurate "not linked" warning. The chip is misleading, which is QA-33. | ✓ (apart from QA-33) |
| Message window and Messaging thread | "Prototype · messages aren't delivered" is shown under the message box | ✓ |
| Send/share | Toast: "Prototype: nothing was sent. In the real product, 1 colleague would get this post inside Google." | ✓ |
| Reports and applications | "Reports aren't sent in this prototype." and "Applications aren't sent… Nothing was submitted." | ✓ |

- No disclosure claims something that doesn't happen.
- The one gap is unchanged: nothing says a reload clears what you posted. That follows from the owner's decision, and this pass does not count it as a defect.
- The earlier note that the footer is hidden below 860 px no longer applies on Inside: one footer copy is visible at 390×844 and 320×568.
- **Evidence:** `qa14-message-window-note-1366.png`, `qa33-fatima-unavailable-1366.png`
- **Code:** `index.html:1073` (footer), `:905` and `:1227` (message notes), `:2107` and `:2117` (hand-off), `:2278` (share toast), `:991` and `:996` (header copy).
- **Correction:** none. Keep as is, per the owner.

## 4. Final lists

### 1. Confirmed issues to fix

In suggested order, smallest effort first:

1. **QA-39, Messaging page overflow:** a 66 px page scroll at widths above 860 px. Fix with one CSS rule: `.page.mpage{padding-bottom:24px}`.
2. **QA-33, Fatima chip:** "Direct message · Google Chat" shows in the unavailable state. Change one condition in `renderHand()`.
3. **QA-35, Notification badge:** static and hidden for good after the first visit. Compute it from unread items.
4. **QA-36, Composer focus and skip link:** focus lands on Close, 8 Tabs from the text box, and there is no skip link. Fix with one focus call plus a skip button.
5. **QA-39, Logo:** inert and not focusable. Make it a Home button.
6. **QA-37, Duplicate poll options:** accepted. Add one validation check.
7. **QA-32, Directory context and comment authors:** the directory closes when a profile opens, and comment authors can't be clicked. Fix by stacking the profile on the directory and making authors buttons.
8. **QA-38, Mobile comfort:** pills, "…", Sort and "…more" are under 44 px. CSS only, phones only. They already meet the WCAG 2.2 AA minimum, so this is an improvement rather than a compliance failure.

### 2. Optional capabilities still absent

- QA-15: Recognition, Accomplishment and Patent post types.
- QA-16: Structured event date, time and place, an RSVP or Interested action, and clickable event-rail rows.
- QA-19: Filter pills for Ideas, Employee community and Polls.
- QA-37: Edit your own post, change or remove a vote, and poll duration.

### 3. Already resolved items

- **QA-39:** Singular wording ("Like. 1 reaction", "1 comment") and "…more" clamping with expand. Both verified in this pass.
- **QA-38 (part):** Post action buttons are 52 px tall on phones (verified). Post "…" menu items are 56 px tall and stay inside the viewport.
- **QA-37 (part):** Delete plus Undo works, and focus moves to Undo. A confirmation dialog is not required.
- **QA-14:** The remaining disclosures are truthful, and the header note stays removed as decided.
- **Reported fixed in `QA_REPORT.md` (not re-tested here):** QA-01 to QA-13, QA-17, QA-18, QA-20 to QA-31 and QA-34.

### 4. Could not verify

- **Real touch devices:** phone sizes used Chrome's mobile and touch emulation, not a physical iPhone or Android device. Tap comfort is inferred from measured sizes.
- **Screen readers:** focus order and labels were checked through the DOM and real key presses, but nothing was heard through VoiceOver or NVDA.
- **Other browsers:** only Chrome (headless, plus the in-app browser). Safari and Firefox were not tested.
- **Visual match with LinkedIn:** no current signed-in LinkedIn reference was compared, so no pixel-level claim is made.
- **A real Google Chat hand-off or message delivery:** simulated by design; nothing to verify.

## 5. Fix pass: all 8 confirmed issues

**Build:** working tree on top of `a828d01`. `index.html` changed (about 60 lines), and nothing was committed, pushed or deployed. The before evidence is in `qa_verification/screenshots/` and `qa_verification/remaining-results.txt` (on `a828d01`). The after evidence is in `qa_verification/after/`, produced by the same script (`qa_verification/remaining.mjs`), extended to measure effective hit areas and use the skip link.

| ID | Change (in `index.html`) | Before (`a828d01`) | After (working tree) |
|---|---|---|---|
| QA-39 Messaging | `.page.mpage{padding-bottom:24px}` | Page overflow 66 px at 1366×768, 1440×900 and 1024×768 | **0 px at all six sizes.** The thread body still scrolls inside itself at 320×568, which is legitimate. |
| QA-33 | `renderHand()`: in the unavailable state the chip is "Google Chat · not linked", grey, with no icon | "Direct message · Google Chat", as for Ana | **"Google Chat · not linked"**. Ana's chip is unchanged. |
| QA-35 | New `notifBadge()` counts unread items. It is called on start, on render, and when a notification is opened; the badge no longer hides on visit. | "5" → hidden for good | **5 → 4 → 2 → 5** as items are marked read and unread. Still 5 on Notifications and back on Inside. |
| QA-36 | `openComposer()` focuses `#ptext`. New `#skipMain` button, first in `<body>`, visible on focus, labelled per page. | Focus on Close, 8 Tabs to the text box. No skip link; 27 Tabs to the first post. | **Focus in the text box.** The first Tab reaches "Skip to feed"; Enter, then Tab, lands on the first post's author (2 key presses after the skip). |
| QA-39 logo | `<button class="logo" data-nav="Home" aria-label="LinkedIn Home">` | `DIV`, does nothing | **Goes Home** by click or Enter. |
| QA-37 duplicates | Publish checks options, ignoring case and spaces | Two "[QA TEST] Same" options published | **Rejected:** toast "Poll options must be different.", focus on the repeated option, composer stays open. |
| QA-32 | `.opro` no longer closes the directory. `openM()` stacks the newest dialog on top (z-index). Message and hand-off "Message on LinkedIn" use `closeAllM()`. Comment avatar and name are `.opro` buttons. | Directory closed when the profile opened; comment authors inert | **The profile stacks on the directory.** Escape returns to the clicked row with the search kept, and a second Escape closes the directory. The comment author (Yuki Tanaka), by name or avatar, opens Yuki's profile, and focus returns to the name. |
| QA-38 | Phones only (≤480 px): pills 36 px with a 44 px hit area through `::after`. Hit-area extensions on "…", Sort, "…more", clear × and notification "…". | Pills 32, "…" 32, Sort 20, "…more" 20, × 24, notification "…" 36 | **Effective hit areas**, measured by hit-testing outward from each centre: pills 44 tall; post "…" 44×44; Sort 98×44; "…more" 70×44; × 44×43; notification "…" 40×44. 0 overlaps: pill rows are 8 px apart and each extends 4 px, and Sort's area stops short of the first post's "…". |

**Extra checks for the stacking change in QA-32** (scripted, 1366×768, all pass):
- The profile opens over the directory.
- Message from that profile closes every dialog, and the chat window opens and works (not inert, page scroll unlocked).
- Fatima's hand-off stacks three deep.
- "Message on LinkedIn" closes all three and opens the chat window.
- Ana's hand-off "Done" returns to the directory.
- A route change closes everything.

**Regression suites on the fixed working tree** (all pass; same totals as `a828d01`):

| Suite | Result |
|---|---|
| Regression (`qa_tests/run.sh`) | 69 / 69 |
| Findings probe (`find.sh`) | 24 / 24 |
| Unknown chat tool ("Teams") and missing chat tool | 6 / 6 and 6 / 6 |
| 17-width sweep (`lay.sh`) | 17 / 17 |
| Six sizes (`resp.sh`) | 99 / 99 |
| Real keys (`keys.mjs`, normal and reduced motion) | 8 / 8 and 10 / 10 |

**Not changed, by design:**
- The header nav icons (40×52, or 36×52 at 320 px) and the Me menu rows (40 px) were not in the finding's list and are unchanged.
- The optional capabilities in section 4.2 (QA-15, QA-16, QA-19, and QA-37's edit, vote change and duration) were not built.

**Still unverified:** the same limits as section 4.4 (no real phones, screen reader, Safari or Firefox). The fixes have not been checked on the live site, because they are not deployed.
