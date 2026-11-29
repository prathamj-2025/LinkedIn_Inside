# LinkedIn Inside: content and profile-activity pass

Date: 2026-11-28. Base: `3214063`. Demo context: Khush is working on an agentic AI project and needs help deploying the agent as an internal service. He searches Inside for Kubernetes, finds Diego Salazar's posts, reviews his profile, and contacts him. Agentic AI is the subject of Khush's work; no AI feature was added to LinkedIn Inside.

All content is fictional seed data held in `index.html`. There is no backend, and nothing is sent anywhere.

## 1. Summary of changes

### A. Inside feed content (`POSTS` in `index.html`)

The feed now has 47 seeded posts; Khush can see 42 of them (it had 38 and 34).

| Category | Posts Khush sees | What changed |
|---|---|---|
| Project update | 10 | Removed unsupported impact numbers (checkout abandonment %, activation points, deploy minutes). Ana's post now lists concrete pilot learnings in bullets. Added Diego's two posts, Marcus's follow-up on metric definitions, and a Product Strategy department post. |
| Question | 7 | Every question now has useful answers in its comments, plus a reply from the asker. |
| Event | 3 (7 in total; 4 are office-only elsewhere) | Every event states the date, time, time zone, and where or how to join. Added an org-wide Women in Engineering panel. |
| Learning opportunity | 7 | Sessions now have dates, times, time zones and joining details. The incident review and contract posts are now recorded resources. Added Hannah's knowledge-sharing post on interview questions. |
| Idea | 5 | Each idea ends with a concrete invitation for feedback. Removed the "forty person-hours" figure. |
| Employee community | 7 | Added joining details. Added a group-only Women in Engineering post. |
| Poll | 3 | Options rewritten so each answer is distinct. Added a third poll (learning formats). |

- **Event dates.** They follow the app's existing timeline: the public events already used weekdays from Dec 2025. Every weekday was checked against the calendar.
- **Events rail.** "Upcoming company events" is now built from the dated posts Khush can see. It shows the next four, in date order, and each opens its post. Before, it was a separate hard-coded list that included the Tokyo office-only event Khush can't see.
- **Topics.** Topic tags were updated: "Agentic AI on Kubernetes" was added, "Data definitions" now includes the follow-up post, and "Mentoring circles" became "Women in Engineering".
- **Topic counts.** They now exclude posts you've hidden.
- **Titles.** A few posts can carry an optional title, shown in bold above the text. This uses the existing post card; it is not a new post type.
- **Restricted posts.** These were added so the audience rules have something to act on:
  - `dp1`: Priya, My Department, Engineering. Not visible to Khush.
  - `dp2`: Tom, My Department, Product Strategy. Visible to Khush.
  - `g1`: Priya, shared with the Women in Engineering Network group only.

### B. Diego's posts

`d1` "Taking an agentic AI prototype to Kubernetes" (3d) and `d2` "Observability for AI agent workloads" (20h):

- They use Diego's existing ID, the Project update category, and the Entire Organization audience. The text is exactly as specified.
- Each is stored once in the seed data, so it survives a refresh and has no duplicates.
- Diego's role, skills, experience and other posts are unchanged.
- Some of his older posts had unsupported numbers removed (same as section A), and `i1` was re-dated to 6d.

### C. Seeded engagement

- 89 comments across 39 of the 42 posts Khush can see. They include follow-up questions, answers, and author replies.
- Replies by the post's author carry an **Author** label.
- Every commenter can see the post they comment on, for example LA colleagues on LA office posts.
- Diego's posts have deployment and monitoring questions from Lars, Priya, Marcus and Hannah, each answered by Diego.
- Khush's own state is seeded consistently:
  - He liked Hannah's session post; its 88 reactions include his.
  - He voted "One quarter" on Tom's planning poll; its 258 votes include his.
- **Poll percentages** now use largest-remainder rounding, so they always add to 100 and come from the same counts as the total. They used to be rounded separately and could add to 99 or 101.
- All engagement is fixed seed data, so nothing is regenerated when the page re-renders.

### D. Profile activity (every author)

- **Inside profiles.** Profiles opened on Inside show **Recent internal activity** below About.
- **Profiles opened anywhere else** (Home, Network, Messaging, Notifications) show **Activity** with public posts only.
- **Who is included.** The list is built from the same `POSTS`/`PUB` records as the feed: the author's posts that aren't deleted or hidden, filtered by the same `canSee()` audience check the feed uses. It doesn't filter by author alone.
  - Example: Priya's profile shows her group post but not her Engineering-only post or her Bengaluru office event.
- **Card contents:**
  - who posted it
  - the title or opening sentence
  - a two-line excerpt
  - time, the Internal label, audience and category
  - reactions (with "including you" when Khush reacted), votes, and comment count
- **Number shown.** Three cards are shown at first, with "Show all N posts" to expand.
- **Empty state.** It says so clearly, for example Khush's profile before he posts on Inside.
- **Opening a post.** The title, the comment count or the card itself opens the full post in a dialog.
  - The dialog uses the same post card and handlers as the feed: like, comment, save, send, vote, the "…" menu, delete and Undo all work there.
  - The feed, rail, saved count and activity update from the same record.
  - Closing the dialog returns focus to the same activity card, even after the list re-renders. If the post was deleted, focus goes to the section heading.
- **People links in the dialog.** The author's name returns to the open profile. A commenter's name switches the profile to that person.
- **Unchanged:**
  - Drafts never appear as activity.
  - Internal posts never appear in public activity or public search.
  - Messaging and Google Chat still start empty with nothing copied over, and keep their simulation disclosures.

### Other fixes found while testing

- At 320 px, the long audience labels ("Group: Women in Engineering Network", "My Department (Product Strategy)") were clipped. Now a label wraps inside itself only when it is wider than the whole line.
- After Undo inside a dialog, focus returns within that dialog.

## 2. Files changed

- `index.html`: seed data, events rail, post title and Author label, poll rounding, post dialog, profile activity, CSS.
- `qa_tests/t.js`: expectations updated for the new seed data:
  - visible posts 34 → 42 (three checks)
  - topic counts "2,3,3,3,2,3"

  No check was removed or weakened. The audience checks (office posts hidden, share list limited) are unchanged and pass.
- `qa_final/pass3/flow.mjs`: new end-to-end suite for this pass, 100 checks.
- `qa_final/pass3/CONTENT_ACTIVITY_PASS.md`: this report. `QA_REPORT.md` now points here.
- `qa_final/pass3/local/` and `qa_final/pass3/live/`: results and screenshots.

## 3. Tests and results

### Local (working tree, before commit)

| Suite | Checks | Result |
|---|---|---|
| `qa_tests/run.sh` (functional) | 69 | all pass (after the count updates above) |
| `qa_tests/find.sh` (finding probes) | 24 | all pass |
| `find.sh` with an unknown chat tool / no chat tool | 6 / 6 | all pass |
| `qa_tests/lay.sh` (17 widths) | 17 | all pass |
| `qa_tests/resp.sh` (320×568 to 1440×900) | 99 | all pass |
| `qa_tests/keys.mjs` normal / reduced motion (real keys) | 8 / 10 | all pass |
| `qa_final/pass3/flow.mjs` (this pass, real mouse, keys and text) | 100 | all pass |
| `qa_final/pass2/targets2.mjs` (tap areas, metadata separators, 6 sizes) | n/a | no separator problems at any size; tap areas same as pass 2 |

Raw output: `local/suites.txt`, `local/flow-results.txt`, `local/targets2-results.txt`.

### What `flow.mjs` covers

- **Primary demo.** Inside → type "Kubernetes" → Diego is the only person found, and both new posts are found → "…more" → comments → author name → profile → Recent internal activity:
  - d2 and d1 come first.
  - The card shows the right time, category, audience and counts.
  - Open the full post → like and comment there → the feed and the card both update → close → focus is back on the card.
  - LinkedIn Message opens a conversation with Diego, with an empty draft and no post text.
  - Google Chat hand-off names Diego and Google Chat, says nothing is copied, and the simulated result is disclosed.
- **Search.** "agentic", "observability", "roundtable", "interview guide" and "installment" each find the right posts. Searching "Kubernetes" on public Home finds nothing.
- **Context kept.** The search query survives opening and closing profiles. The directory keeps its query after a profile is closed.
- **Filters.** Projects, Questions, Events and Learning each show only their category. Every question has answers, and every event states a time and time zone.
- **Seeded engagement:**
  - Comment counts equal the comments in each thread.
  - The seeded poll shows 16/34/9/41 % of 258 votes.
  - Voting adds Khush's vote: 216 → 217, with 34/24/29/13 %.
  - Counts are unchanged after visiting Home, Network and Notifications and coming back.
- **Activity for seven authors** matches hand-written expectations for eight authors (Diego, Priya, Yuki, Lars, Tom, Hannah, Aiko and Owen). Restricted department and office posts are absent.
- **Group post.** It can only be sent to the 9 group members.
- **Khush's own posts:**
  - Empty Inside activity at first; drafts don't appear.
  - A new post appears at the top as "Just now · Question".
  - Delete and Undo inside the dialog work; delete then close leaves the activity empty, with focus on the heading.
  - The feed shows the Undo card, and Undo restores the post in activity.
  - Saving from the dialog updates the saved count.
  - A new public post appears in public activity and not in Inside activity.
- **Public profiles.** Diego opened from Home shows only `h2`, with no internal labels. An external person shows only their public post and no Google Chat button.
- **Keyboard:**
  - Enter on an activity title opens the post.
  - Tab stays inside the dialog.
  - Escape returns to the title.
  - The comment count opens the discussion with the comment box focused.
- **Layout** at 320×568, 390×844, 768×1024 (with touch emulation), 1024×768, 1366×768 and 1440×900:
  - no sideways scroll
  - activity cards fit inside the profile
  - the post dialog fits the width
  - activity title and comment-count tap areas are 44 px tall on touch

### Deployed site (https://linked-in-inside.vercel.app/, commit `0cf520f`)

- The live `index.html` is byte-identical to the committed file (SHA-1 `eb1aa0ec65f6…`).
- `flow.mjs` against the live URL: **100 passed, 0 failed**. The results match the local run line for line, apart from the IDs generated for new test posts (`live/flow-results.txt`, `live/screenshots/`).
- The `qa_tests` regression suites and the `targets2` probe ran on the local copy of this same file. They were not re-run against the live URL.

## 4. Screenshots (`local/screenshots/`)

| File | Shows |
|---|---|
| `01-inside-feed-1366.png` | Feed variety, topics and the derived events rail |
| `02-events-filter-1366.png` | Events filter with dates, times and joining details |
| `03-poll-results-and-comments-1366.png` | Seeded poll results (Khush voted), comments with an Author reply |
| `04-kubernetes-search-1366.png` | "Kubernetes": Diego as the matching person, both posts |
| `05-diego-post-with-comments-1366.png` | Diego's post with deployment questions and his answers |
| `06-diego-profile-activity-1366.png` | Diego's Recent internal activity (all 5 posts) |
| `07-post-viewer-from-profile-1366.png` | Full post opened from the activity list |
| `08-message-diego-1366.png`, `09-google-chat-diego-1366.png` | Both contact routes, recipient Diego |
| `10-khush-activity-new-post-1366.png` | Khush's new Inside post in his activity |
| `11-diego-public-activity-1366.png` | Diego opened from Home: public Activity only |
| `12-diego-activity-{320x568,390x844,768x1024,1440x900}.png` | Activity at four sizes |
| `13-post-viewer-{320x568,390x844}.png` | Post dialog on phones |
| `14-inside-feed-390x844.png`, `15-group-post-meta-320x568.png` | Phone feed; group post label wrapping at 320 px |

## 5. Unresolved items and limits

- **Inside profiles show internal activity only**, and public profiles show public activity only. A profile opened on Inside doesn't also list the person's public posts. This keeps the two clearly separate, as asked.
- **Search covers post text, titles, author and topics, but not comments.** This is unchanged from before.
- **Comments show no timestamps** (unchanged).
- **Opening a post** expands its comment thread in the feed too, because comment open/closed state is per post.
- **Opening another person's profile from inside the dialog** replaces the open profile. There is no back stack, so Close returns to wherever the first profile was opened from.
- **If a post dialog was opened from the events rail and a profile was then opened on top of it,** closing that profile can't return focus to the author link inside the now-closed dialog.
- **Not verified:** real phones and tablets (touch was emulated), Safari and Firefox, screen readers and voice control, and any comparison with signed-in LinkedIn.
- **Rail events** link to their posts but have no RSVP or registration, as asked.

## 6. Commit and deployment

- Committed to `main` as `0cf520f` and pushed.
- Vercel deployed it to https://linked-in-inside.vercel.app/, and the live page matches the commit byte for byte.
- The `[QA TEST]` posts, comments and votes made during testing exist only in each test browser's memory. Nothing persists on the site.
