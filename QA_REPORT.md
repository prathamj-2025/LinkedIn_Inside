# LinkedIn Inside: QA report

| | |
|---|---|
| Commit tested | `ac680a69a1492b157b05af4eaae0cc3e96fc642f` (main, "Open LinkedIn Inside by default instead of Home") |
| Live site | https://linked-in-inside.vercel.app/ serves a byte-identical `index.html` (checked with `cmp`), so local and live results apply to both |
| Date | 2026-11-28 |
| Method | Three parallel QA agents, each with its own test copy, folder and Chrome profile. I reproduced the key findings myself (marked ✔ below). |
| Product code changed | Not during testing. The top five fixes were made afterwards, in commit `215f44e`. See **Fix status** below. |

Line numbers refer to `index.html` at the commit above.

## Fix status (updated 2026-11-28)

All seven items in section 5 are fixed and live: items 1-5 in commit `215f44e`, item 6 (QA-07, 08, 09) plus QA-10 in `f7b672b`, and item 7 (QA-04, 05, 06) in the layout commit after that. A headless functional test passes all 63 checks. A separate layout probe finds no sideways scroll and every rail link reachable at 17 widths from 500 to 1280 px; the same probe fails on the build before the layout fix. It covers each fix and re-checks the earlier flows: Inside opens by default, the hand-off for Ana, Lars and Fatima, no workplace-tool button for people outside Google, and posting publicly from Home.

| ID | Status | What changed |
|---|---|---|
| QA-01 | **Fixed** | The Inside and public composers keep separate drafts. Internal text can no longer prefill a public post. A draft comes back when you reopen the same composer and is cleared once posted. |
| QA-02 | **Fixed** | Search also matches skills, About and experience. It matches word starts and ignores case and accents. A "People · N" card above the posts shows why each person matched (e.g. "Skills: Kubernetes"). The company directory has its own search box. "Kubernetes" now finds Diego, and "Pricing" finds Ana. |
| QA-03 | **Fixed** | Topics are tags on real posts, and counts are computed from them (1/2/3/3/2/2). Clicking a topic shows exactly those posts under a "Topic: X" bar with "Clear topic", and resets the filter pills to All Company. |
| QA-11 | **Fixed** | The Send toast now reads "Prototype: nothing was sent. In the real product, N colleagues would get this post inside Google." |
| QA-12 | **Fixed** (simulated viewer) | "My Office" and "My Department" posts only reach that office or department. Khush (LA) no longer sees the Tokyo, Berlin, Dublin and Bengaluru office posts, so the feed shows 34 posts. Labels name the scope, e.g. "My Office (Los Angeles)". The Send list only offers people who can already see the post. |
| QA-13 | **Fixed** | "Selected Employee Groups" shows a picker for the 4 groups, plus help text. It won't post until a group is picked, and the label shows the group. |
| QA-14 | **Open (owner's decision)** | A prototype note was added under the Inside header, then removed at the owner's request. Sign-in and verification are still simulated, and a reload still resets everything; the only disclosure is the "Concept prototype" footer. |
| QA-07 | **Fixed** | The feed order is fixed until you change the sort, filter, search or topic. Liking no longer moves posts, so a second click unlikes the same post. Focus stays on the button you pressed. |
| QA-08 | **Fixed** | Each post remembers whether its comment box is open and any unsent text. Liking, saving or filtering elsewhere no longer closes the box or loses the draft. |
| QA-09 | **Fixed** | After you post a comment, the thread stays open with the new comment visible, and the input is cleared and focused. Enter posts the comment. This works on Inside and Home. |
| QA-10 | **Fixed** | "Recent" sorts by post age, newest first. |
| QA-04 | **Fixed** | At 1000 px and below, the left rail becomes a row of shortcut chips above the page: Saved, Groups and Directory on Inside; Saved, Groups, Events and Newsletters on Home; Preferences and My jobs on Jobs; notification settings. At 860 px and below, the right rail (People to know, topics, events) sits below the feed instead of disappearing, and Inside adds a "Topics & events" chip that jumps to it. |
| QA-05 | **Fixed** | At narrow widths the nav labels are hidden visually only, so Home, Network, Jobs, Messaging, Notifications and Me keep their accessible names. |
| QA-06 | **Fixed** | The top-bar search box shrinks instead of pushing the nav off-screen, and nav items are slightly narrower at 1176 px and below. There's no sideways scroll at 1024 px or any other tested width. |

All other findings are still open, including QA-23 and the minor findings in section 2.2. The fixed rows below still describe the original behavior, for the record.

---

## 1. Verdict

**Ready for a classroom demo on a laptop, if one bug is fixed first.**

What works well:
- Both messaging routes are solid. They were tested with 8 coworkers and every edge case, with no wrong or stale recipient.
- Every page works and there are no JS errors. Of 613 visible buttons clicked across every page, none produced an error.
- The prototype is honest about what is simulated in the messaging flows.

Two things would undercut the pitch if an audience member tried them:

1. **Privacy leak (QA-01).** Text typed in the Inside composer carries over to the public "Create a post · Anyone" composer. One click publishes it to the public feed. This contradicts the core promise that internal content stays separate.
2. **The main value is only partly demonstrable (QA-02).** You can't find a coworker by skill or expertise. Search only matches post text, and only 5 of 20 expertise searches found the right person. Two of the six topic links return nothing, and every topic count is wrong (QA-03).

Present on a screen at least 1100 px wide. Phones, tablets and 1024 px screens have layout and navigation problems (QA-04, QA-05, QA-06).

---

## 2. Prioritized findings

**Classes:**
- **A:** reproducible bug
- **B:** missing agreed MVP behavior
- **C:** expected or disclosed prototype limitation
- **D:** optional usability improvement

**Source IDs:** P- = posting agent, S- = search/messaging agent, N- = navigation/accessibility agent.

**Evidence folders** (temporary, under this session's scratchpad `qa/`):
- `a1/` (P-), `a2/` (S-), `a3/` (N-)
- `me/` holds my own reproductions.

### 2.1 Fix before the presentation

| ID | Sev | Class | Feature | Steps | Expected | Actual | Evidence | Code | Suggested fix |
|---|---|---|---|---|---|---|---|---|---|
| **QA-01** ✔ · Fixed | High | A | Internal vs public separation | 1. Inside → "Share with Google employees". 2. Type text, pick "My Office". 3. Close (×, Esc or backdrop). 4. Home → "Start a post". 5. Click Post. | The public composer opens empty. Internal text can never reach a public flow. | The public composer ("Create a post · Anyone") is pre-filled with the internal draft and Post is enabled. One click publishes it to the public Home feed ("Post shared to your LinkedIn feed."). The reverse leak also happens. | `me/p01.html` output: `text=[QA TEST] ME-01 internal roadmap … homeFirst=[QA TEST] ME-01 internal roadmap`; `a1/s2.png`; `a3/shots/N_leak_public_composer.png` (P-01, N-01) | Shared `#ptext` (l.1043). `openComposer` (l.2186-2198) never clears or swaps it. Public publish (l.2060-2064). | Keep a separate draft per mode, or clear `#ptext` when the mode changes. At minimum, never prefill the public composer. |
| **QA-02** ✔ · Fixed | High | B | Finding coworkers by expertise (main journey) | Search Inside for a skill on someone's profile, e.g. "Kubernetes" (Diego), "Pricing" (Ana), "Onboarding" (Yuki, Fatima). Open the company directory. | People with that expertise can be found, from search results or a searchable directory. | Search filters **posts only**. It matches post text, category and author name/title/dept/office; never skills, About or comments, and returns no people. "Kubernetes" → 0. "Pricing" → only Sam's post, not Ana. "Onboarding" → only Grace. 15 of 20 expertise terms missed the person who has the skill. The directory is a fixed list of 16 with no search or filter. | `me/s.html` output; `a2/t10.js`, `a2/t3.js` (S-01) | `passQ` l.1583-1585; `openDir` l.1757-1766 | Add a "People" results group that matches name, title, dept, office, skills and About. Show it above posts when the query matches people. Add a search box to the directory. |
| **QA-03** ✔ · Fixed | Medium | A | "Active internal topics" rail | Click each of the 6 topics. | The result count matches the label, and every topic returns posts. | Labels say 24/18/15/12/11/9 posts; clicks return 1/0/1/0/1/1. "Data definitions" and "Incident review process" show "Nothing here yet", even though posts q1, l4 and i1 discuss them. A topic click also keeps the active pill, so with "Events" selected every topic returns 0. | `me/s.html` output; `a2/shots/topic_data.png` (S-02) | `TOPICS` l.1469-1470; `.jtop` handler l.1969-1971 | Tag posts with topics and filter on the tag. Compute counts from the data. Reset the pill to "All Company" on topic click. |
| **QA-04** ✔ · Fixed | High | A | Phone and tablet reach | View Inside at 768 or 375 px. | Saved posts, company directory, employee groups, People to know, topics and events stay reachable. | Below 1000 px the left rail is hidden. Below 860 px the right rail is hidden too. Nothing replaces them, so **the company directory can't be reached at all** on tablets or phones. Home's Saved/Groups/Events/Newsletters, Jobs "Preferences" and notification settings are also unreachable. | `me/n.html` @768: `dirReachable=false savedReachable=false`; `a3/t4.out`, `a3/shots/N_375_inside.png` (N-07) | CSS l.439, l.446; markup l.880-914, l.977-1008 | At narrow widths, add a compact row of entry points under the Inside header (Saved · Directory · Groups · Topics), or put them in the Me menu. |
| **QA-05** ✔ · Fixed | High | A | Accessibility: nav names | At ≤860 px, inspect the nav buttons' accessible names. | Every nav button has a name. | Labels are hidden with `display:none`, which also removes the name. Home, Network, Jobs and Me have no name; Messaging reads "1" and Notifications reads "5". | `me/n.html` @768: `navNames=(none),(none),(none),1,5,Inside,(none)…`; `a3/t3.out` (N-04) | CSS l.449; buttons l.657-686 | Add `aria-label` to each nav button, or hide labels visually only (screen readers still read them). |
| **QA-06** ✔ · Fixed | Medium | A | Layout at 1001-1096 px (iPad landscape) and 861-909 px | Open any page at 1024 px. | No sideways scroll. | The page is 1097 px wide. "Advertise" is cut off and the whole page scrolls sideways. Confirmed on the live site. | `me/n.html` @1024: `scrollW=1097`; `a3/shots/N_1024_nav_overflow.png` (N-03) | CSS l.59, l.66-67, l.435-451 | At ≤1100 px, shrink the search box or hide the "For Business"/"Advertise" labels. |
| **QA-07** ✔ · Fixed | Medium | A | Like with "Top" sort | Sort Top. Like Lars's post p2, then click the same spot again. | The post stays in place; a second click unlikes it. | The feed re-sorts on every like. p2 moves from position 21 to 20 and Aiko's post i3 slides under the cursor, so the second click likes i3 (42→43). | `me/n.html`: `p2 pos 21->20; now at old pos: i3`; `a3/shots/N_like_reorder.png` (N-02) | Sort on each render, l.1591; like handler l.1990 | Fix the order when sort or filter changes, or update the like button in place without re-rendering. |
| **QA-08** ✔ · Fixed | Medium | A | Comment drafts | Open comments on a post, type text, then like or save any other post (or change a filter, or act on Home). | The draft and open comment box stay. | The whole feed is rebuilt. The comment box closes and the typed text is lost. | `me/p02.html`: `afterLikeOther: hidden=true val=""`; `a1/t4` (P-03, N-09) | `render()` l.1667-1676; `.cwrap hidden` l.1660 | Re-render only the changed post, or keep open/draft state per post. |
| **QA-09** · Fixed | Medium | A | Posting a comment | Open comments, type, click Post. Also try pressing Enter. | The new comment shows in the still-open thread. Enter submits. | The comment is added (count +1, toast) but the thread collapses, so you can't see it. Enter does nothing. | `a1/t4` `cm_after_post.cwrapHidden=true`; `a3/t2.out` (P-12, P-18, N-08) | l.2010-2015; no Enter handler l.1661 | Keep that post's thread open after posting. Handle Enter, e.g. by wrapping the input in a `<form>`. |
| **QA-10** ✔ · Fixed | Medium | A | "Recent" sort | Sort → Recent and read the timestamps. | Newest first. | The order is the seed array, grouped by type: 2h, 6h, 1d, 2d, 3d, **5d, 5h**, 9h… | `me/p02.html`: `recentTimes=2h,6h,1d,2d,3d,5d,5h,9h…` (P-02) | `list()` sorts only for Top, l.1591 | Give posts a numeric timestamp and sort by it for Recent. |
| **QA-11** · Fixed | Medium | A | Inside "Send" post | Send arrow on a post → tick 2 colleagues → Send. | A prototype disclosure, as in every other simulated flow. | The toast says "Sent to 2 colleagues inside Google." Nothing reaches Messaging and nothing says it's simulated. | `a1/t5`; `a2/t7.js` (P-06, S-05) | l.2033-2037 | Reword to "Prototype: nothing was sent. In the real product, N colleagues would receive this inside Google." |
| **QA-12** ✔ · Fixed | Medium | A/B | Audience enforcement | As Khush (Los Angeles), view All Company. | "My Office" and "My Department" posts reach only that audience, or the UI says enforcement is simulated. | 6 "My Office" posts are shown to the LA user, including ones from Tokyo, Berlin, Dublin and Bengaluru. No feed, filter, search or share reads `aud`. Sending an LA "My Office" post lists all 15 employees. Labels don't prove enforcement. | `me/p02.html`: `myOfficePostsShownToLA=Tokyo…/Berlin…/Dublin…/Bengaluru…`; `a1/t6` (P-04) | `aud` written l.2073, only displayed l.1650; `passF`/`passQ` l.1572-1585; share list l.1774 | Filter the feed by audience relative to the user, and fix the seed data so "My Office" posts are by LA authors. Or disclose "audience is simulated". |

### 2.2 Other findings

**Missing MVP behavior (B) and prototype honesty**

| ID | Sev | Class | Feature | What happens | Code | Suggested fix |
|---|---|---|---|---|---|---|
| QA-13 · Fixed | Medium | B | "Selected Employee Groups" audience | Choosing it shows no group picker. The post publishes with that label and no groups attached. (P-05) | l.1059, l.2049 | Add a multi-select of `GROUPS`, or remove the option. |
| QA-14 · Open (note removed by owner) | Medium | B/C | Simulation disclosure on Inside | The header states "Verified Google employees only / access depends on verified employment" as fact. The user is hard-coded (`ME`), and a reload silently wipes all posts, comments, saves and messages. The only disclosure is "Concept prototype" in the footer, which is hidden below 860 px. (P-07, N-22) | l.926-929, l.1184 | Add a small "Prototype: simulated sign-in and verification; nothing is saved" note on the Inside header. |
| QA-15 | Low | B | Post types the owner listed | Recognition, Accomplishment and Patent types don't exist. Present: Project update, Question, Event, Idea, Learning opportunity, Employee community, Poll. (P-08) | l.1032-1040 | Add the three types, or note them as out of scope. |
| QA-16 | Low | B | Event posts | "Event" is only a label: no date, time, place or RSVP. The "Upcoming company events" rail rows can't be clicked. (P-09) | l.1032-1059, l.1684-1686 | Add date/place fields and an RSVP or "Interested" toggle, or label events as a placeholder. |

**Search and filters**

| ID | Sev | Class | Feature | What happens | Code | Suggested fix |
|---|---|---|---|---|---|---|
| QA-17 | Medium | A | Search matching | The query is one raw substring over all fields joined. "Ana" returns 22 posts, only 2 by Ana (it matches "manager", "Analytics"). "payments berlin" returns 0. "Sao Paulo" returns 0 (no accent folding). No result count. (S-03) | `passQ` l.1583 | Split into words, AND-match on word boundaries, fold accents, show "N results". |
| QA-18 | Low | A | Two search boxes out of sync | The top-bar search and the feed search drive the same filter but disagree. Clearing the feed search leaves the old text in the top bar; typing in the feed search or clicking a topic doesn't update the top bar. (S-04, N-17) | l.1803-1808, l.1969-1971 | Use one `setQuery()` that updates both boxes. |
| QA-19 | Low | A | Filter pills | Ideas, Employee community and Polls have no filter pill. They are reachable only through All or search. (P-10) | l.951-959, l.1572-1581 | Add pills or an "Other" option. |

**Feed and posts**

| ID | Sev | Class | Feature | What happens | Code | Suggested fix |
|---|---|---|---|---|---|---|
| QA-20 | Low | A | Saved count | Deleted or hidden posts still count toward "Saved internal posts" and still match filters and search. (P-13) | l.1673, l.1587-1592 | Exclude deleted posts, or unsave on delete. |
| QA-21 | Low | A | Reaction icons | Three reaction icons (like/celebrate/love) appear on any post with at least 1 like, even your own post with a single like. (P-11) | l.1608-1611, l.1658 | Show only the reaction types actually used. |
| QA-22 | Low | A | Long unbroken text or URL | A 300-character word or URL is clipped and doesn't wrap. (P-14) | CSS l.181 | Add `overflow-wrap:anywhere` to `.pbody`. |

**Messaging and configuration**

| ID | Sev | Class | Feature | What happens | Code | Suggested fix |
|---|---|---|---|---|---|---|
| QA-23 ✔ | Low | A | Chat-tool config safety | Any `COMPANY.chatTool` value other than `gchat`, `teams` or `slack` (e.g. "Teams") throws a TypeError, and **no coworker profile opens**. (S-10) | l.1830-1836, l.1849-1854 | If `TOOL()` is undefined, leave out the workplace-tool button and keep Message working. |
| QA-24 | Low | A | Message drafts | Draft text is erased in three cases: reopening the same person's pop-up via their profile, switching A→B→A in the dock, and going to the Messaging page. No text ever leaks to the wrong person. (S-08, N-11) | l.1925, l.2350, l.2516 | Keep drafts per person. |
| QA-25 | Low | A | Messaging "Back" focus (≤860 px) | After starting a new conversation with someone with no history and pressing Back, that row disappears and focus is left on a hidden button. (S-09) | l.2365-2366 | Fall back to focusing the compose button. |

**Navigation and accessibility**

| ID | Sev | Class | Feature | What happens | Code | Suggested fix |
|---|---|---|---|---|---|---|
| QA-26 ✔ | Low | A | Modals across route changes | With a profile or the composer open, browser Back changes the page underneath but the modal stays on top, and page scrolling stays locked. (N-10) | `route()` l.2504-2519 | Close all modals in `route()`. |
| QA-27 | Medium | A | Accessibility: dialog focus trap | Tab and Shift+Tab leave the open dialog and reach the nav and footer behind the overlay. (N-05) | `openM` l.1693-1696 | Make the background inert while a modal is open. |
| QA-28 | Medium | A | Accessibility: focus after actions | Using the keyboard to Like, Save, vote or comment rebuilds the feed and drops focus to `<body>`. (N-06) | l.1667-1669 and callers | Restore focus to the same control after re-rendering. |
| QA-29 | Medium | A | Sticky right rail at 1366×768 | The right rail is taller than the viewport but sticky, so "Upcoming company events" and the footer can't be reached until the very end of the ~10,600 px feed, and they sit partly under the Messaging dock. (N-12) | CSS l.81 | Make only the last card sticky, or drop sticky when the rail is taller than the window. |
| QA-30 | Low | A | Accessibility: structure | Home, Network and Jobs have no `<h1>`. Notifications has no heading. Messaging has no `<main>`. Filter and type pills don't expose `aria-pressed`. The composer textarea has no visible focus indicator. The shared menu has no accessible name. (N-13, N-14, N-15, P-15) | l.701-874, CSS l.273, l.2397-2408 | Add the headings and landmark, `aria-pressed` on pills, a focus style on the textarea, and an `aria-label` on the menu. |
| QA-31 | Low | A | Reduced motion and minimum width | With reduced motion on, the post highlight animation and smooth scrolling still run. At 320 px the page needs 334 px and scrolls sideways. (N-19, N-21) | CSS l.45, l.457-460 | Respect `prefers-reduced-motion` in those spots; tighten the nav at ≤340 px. |

**Optional improvements (D)**

| ID | Sev | Class | Feature | What happens | Suggested fix |
|---|---|---|---|---|---|
| QA-32 | Low | D | Directory → profile → back | Opening a profile from the directory closes the directory, so you must reopen it for each person. Comment authors can't be clicked, though comments are an expertise signal. (S-06, S-07) | Stack the profile over the directory; make comment authors open profiles. |
| QA-33 | Low | D | Unavailable hand-off (Fatima) | The recipient card still shows "Direct message · Google Chat" while the text says the tool isn't available. (S-11) | Grey out or hide the chip in the unavailable state. |
| QA-34 | Low | D | Search wording | The placeholder promises "employees", but no people are returned ("Khush Nandecha" → 0). The empty state says "No posts match this filter" when no filter is on. A spaces-only query shows the × button. (S-12) | Use search-specific empty-state text; hide × when the trimmed query is empty. |
| QA-35 | Low | D | Notification badge | The "5" is static HTML. It hides on the first visit and never comes back, even when items are marked unread again. (N-16) | Compute the badge from unread items. |
| QA-36 | Low | D | Composer focus and keyboard flow | Opening the composer focuses Close, not the text box. There is no skip link; 26 Tab presses come before the first post. (P-18, N-23) | Focus `#ptext` on open; add a "Skip to feed" link. |
| QA-37 | Low | D | Polls and own posts | A vote can't be changed. Duplicate poll options are accepted. There's no poll duration and no Edit for your own posts. Delete has no confirmation, but Undo works. (P-16, P-17) | Optional. |
| QA-38 | Low | D | Small touch targets on phones | 252 of 294 Inside controls are under 44 px in one dimension (pills 32, "…" 32, "Sort by" 20 px tall). (N-20) | Enlarge the key controls on phones. |
| QA-39 | Low | D | Minor polish | The "in" logo does nothing. Long posts aren't clamped with "see more". The like button says "1 reactions". The Messaging page scrolls 66 px at 1366×768. (N-18, P-19, P-20, N-24) | Optional. |

**Expected prototype behavior (C):** recorded here so it isn't mistaken for bugs.

| ID | What | Notes |
|---|---|---|
| QA-40 | Workplace-tool hand-off has no deep link | Purely simulated: a 1.1-second timer with no `chat.google.com`, `msteams:` or `slack://` link. It is labelled "Prototype simulation" in every state, and the done state says nothing was opened or sent. (S-14) |
| QA-41 | Lars's first hand-off attempt fails every time the hand-off window is reopened | Works as designed for the failure demo; "Try again" in the same window succeeds. (S-13) |
| QA-42 | One hard-coded user; no persistence; no network | All data is in memory and resets on reload. The page makes no requests besides itself. "People to know" is a fixed list. (S-15, N-22) |

---

## 3. Coverage

| Area | Result | Notes |
|---|---|---|
| Normal internal post, 7 types, 4 audiences | Pass (labels only) | The audience chip is clear before posting, and the published label matches. Enforcement fails: QA-12, QA-13. |
| Cancel a draft (×, Esc, backdrop) | Pass, with caveat | The draft is kept, which causes QA-01. |
| Empty or whitespace post; long text, emoji, line breaks, HTML/script | Pass | `<script>` and `<img onerror>` render as text. Long unbroken words clip (QA-22). |
| Rapid Post clicks | Pass | 6 clicks created 1 post. |
| New post searchable and filterable | Partial | Searchable. No pill for Idea, Community or Poll (QA-19). |
| Sort | Fail | QA-10, QA-07 |
| Own-post Delete + Undo; Hide + Undo | Pass | No Edit (QA-37). |
| Reload | Pass as a limitation | Everything resets (QA-14). |
| Internal text kept out of public flows | **Fail** | Composer leak QA-01. The Home feed, Home search, notifications, messaging and the hand-off all keep internal text out. |
| Likes, comments, saves, polls | Pass, with bugs | QA-08, QA-09, QA-20, QA-21 |
| Inside share | Pass mechanics, fail wording | QA-11. The list shows only Google employees, which is correct. |
| Search: names, topics, departments, offices, case, spaces, clear, empty state | Partial | 44 queries. QA-02, QA-17, QA-18, QA-34 |
| Topics | Fail | QA-03 |
| Profiles: identity consistency | Pass | 76 feed author buttons, 16 directory rows, conversation pop-up header, Messaging page, Home, Network: all open the right person with matching details. |
| Profiles: background sections, missing data, close behavior | Pass | All 16 coworkers. Khush's empty education is hidden. ×, Esc and backdrop work and focus returns. |
| LinkedIn Message route | Pass | 8 coworkers. QA-24 (drafts) is minor. |
| Workplace-tool route | Pass | Every requirement met (see section 4). Bad config is a minor fail (QA-23). |
| Navigation: routes, back/forward, reload, titles, `aria-current` | Pass | QA-26 (modals across routes) |
| Menus: keyboard, `aria-expanded`, Escape order | Pass | QA-30 (menu name) |
| Accessibility at 1366 px: names, labels, contrast | Pass | Zero unnamed buttons at 1366. Contrast is AA everywhere measured (5.0 to 10.4 to 1). |
| Accessibility below 860 px | Fail | QA-05 |
| Focus trap and focus restore | Fail | QA-27, QA-28 |
| Responsive at 1366, 768, 520, 375 | Pass for overflow | Reachability fails: QA-04 |
| Responsive at 1024 and 861-909 | Fail | QA-06 |
| JS errors | Pass | 0 errors across 613 buttons × 2 passes, all 17 inputs and all routes. |
| Network requests, broken images | Pass | Only the page itself; avatars are inline SVG. |
| Rapid clicks on nav, like, save, follow, connect, double-click comment | Pass | No duplicates. QA-07 is a re-sort side effect. |
| Event actions | Unimplemented | QA-16 |
| Recognition, accomplishment, patent posts | Unimplemented | QA-15 |
| Edit own post | Unimplemented | QA-37 |
| Real deep links into Google Chat, Teams or Slack | Unimplemented (expected) | QA-40 |
| Screen reader with real speech, real phones, Safari/Firefox | Blocked | Limits, section 7 |

---

## 4. Requirements check

### Main employee journey

| Step | Result | Evidence |
|---|---|---|
| Employee needs expertise → searches or browses Inside | **Partial** | Works only if the coworker *posted* the words: payments → Ana, onboarding → Grace, research → Hannah, incident review → Diego. Skills and About text aren't searched (QA-02). Two of six topics are empty (QA-03). |
| Finds a relevant coworker | Partial | People to know and the directory work on a desktop. The directory has no search and can't be reached on tablets or phones (QA-04). |
| Opens the profile (identity preserved) | Pass | Every opener tested opened the person clicked. |
| Reviews background | Pass | Title, department, office, About, experience, education and skills shown for all 16 coworkers. |
| Chooses a messaging route | Pass | Both buttons are present and clearly labelled on every Google coworker's profile. |
| Back and close navigation | Pass, with caveat | Focus returns and search is kept. The directory closes when a profile opens (QA-32). |

### LinkedIn Message route

| Requirement | Result |
|---|---|
| "Message" kept and labelled (accessible name "Message … on LinkedIn") | Pass |
| Correct recipient across 8 coworkers; no stale recipient when switching | Pass |
| Empty or whitespace message blocked; Enter sends; Shift+Enter adds a new line | Pass |
| Simulation disclosed ("Prototype · messages aren't delivered") | Pass |
| Dock and Messaging page (list, unread badge, search, new message, back) | Pass (QA-25 minor) |
| Drafts kept | Fail, minor (QA-24) |

### Workplace-tool route ("Message on Google Chat")

| Requirement | Result |
|---|---|
| Separate, clearly labelled button for the employer's tool | Pass |
| One configured tool per employer; never Teams, Slack and Google Chat together | Pass (gchat, teams and slack configs each checked) |
| Recipient and channel clear in every state | Pass |
| Valid deep link | N/A: purely simulated and clearly labelled (QA-40) |
| No claim that a conversation opened or a message was delivered | Pass ("In this prototype nothing was opened and no message was sent.") |
| No auto-forwarding of internal post text | Pass (states "Nothing from LinkedIn Inside is copied over") |
| Missing account mapping (Fatima): unavailable state + "Message on LinkedIn" fallback | Pass |
| Failed hand-off (Lars): error with IT guidance, then retry succeeds | Pass |
| Cancel, ×, Esc, backdrop (including mid-"Opening"); pending timer never changes state later | Pass |
| A → close → B: no stale recipient; double-click on "Open Google Chat" | Pass |
| People outside Google get no workplace-tool button (owner's decision) | Pass |
| Bad configuration value | Fail, minor (QA-23) |

---

## 5. Most important fixes before the presentation

1. ✅ *Fixed in `215f44e`.* **QA-01:** stop internal drafts flowing into the public composer. This is the one finding that contradicts the core privacy claim.
2. ✅ *Fixed.* **QA-02:** let people be found by skills and About text, with a "People" result group in search and a search box in the directory. This makes the main value demonstrable.
3. ✅ *Fixed.* **QA-03:** make the topic links return their posts with real counts, and reset the filter pill on click.
4. ✅ *QA-11 fixed; QA-14 note removed by the owner.* **QA-11 and QA-14:** reword the "Sent to N colleagues" toast, and add a one-line prototype note on the Inside header (simulated sign-in and verification; nothing is saved). Cheap, and it protects credibility.
5. ✅ *Fixed (enforced, not just labelled).* **QA-12 and QA-13:** either filter "My Office" and "My Department" posts for the viewer and add a group picker, or label audience enforcement as simulated.
6. ✅ *Fixed (QA-10 too).* **QA-07, QA-08 and QA-09:** stop re-sorting on like, keep comment drafts, and keep the thread open after posting. These are easy to hit while presenting live.
7. ✅ *Fixed.* If the demo may be shown on a tablet or narrow window: **QA-04, QA-05 and QA-06.**

---

## 6. Test data left behind

- **Live site:** nothing. The app has no storage or backend. On the live site the agents only opened Priya's profile and the Google Chat hand-off dialog and switched pages. No content was created there.
- **Local test copies:** all `[QA TEST]` posts, comments, messages, shares, likes, saves and votes were made in local copies in headless Chrome, in memory, and are gone. This includes `[QA TEST] ME-01` and `N-leak-1`, which were published to the public feed of a local copy while reproducing QA-01.
- **Files:**
  - Temporary scripts, page copies, screenshots and Chrome profiles are in this session's scratchpad under `qa/`. They are outside the repo and may be cleared on restart.
  - This report, `QA_REPORT.md`, is committed to the repo with the fix status above.

---

## 7. Limits on what was verified

- **Single simulated user.** Audience restrictions (QA-12) were judged from code and seed data, not by viewing as a second employee.
- **Synthetic events.** Clicks and keys were synthetic in two agents. The third used Chrome DevTools real input events, which gave the Tab, focus trap and double-click results.
- **No real screen reader.** Names and roles come from Chrome's accessibility tree. Whether the feed's `aria-live` region floods announcements on every keystroke is unverified.
- **No real phones; Chrome only.** No Safari or Firefox. Headless Chrome can't go below ~500 px, so 375 and 320 px were checked with Chrome's mobile emulation and the in-app browser on the live site. Whether Messaging's full-screen-height layout hides the Send bar behind a phone's address bar is unverified.
- **Screenshot and contrast caveats.** Some in-app browser screenshots were stale because the pane was hidden, so DOM measurements were relied on instead. Contrast was computed from CSS values, not from rendered pixels.
- **Not reproduced by me.** Findings without ✔ come from the agents' reproductions with recorded output but were not re-run by me. Every High finding was re-run.
