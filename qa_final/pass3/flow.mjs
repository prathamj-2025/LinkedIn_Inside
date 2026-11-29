// Pass 3 end-to-end checks: feed content, Diego's Kubernetes posts, seeded engagement, profile activity.
// Drives headless Chrome over the DevTools Protocol with real mouse, keyboard and text input.
// usage: QA_PROFILE=<dir> node flow.mjs <url> <outdir>
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const url = process.argv[2], out = process.argv[3];
mkdirSync(out + "/screenshots", { recursive: true });
const port = 9500 + Math.floor(Math.random() * 300);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", `--remote-debugging-port=${port}`,
   `--user-data-dir=${process.env.QA_PROFILE}`, "--window-size=1366,768", "about:blank"], { stdio: "ignore" });
let ws, id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return "EXC:" + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
const R = []; let nPass = 0, nFail = 0;
const ok = (n, c, d) => { if (c) nPass++; else nFail++; R.push(`${c ? "PASS" : "FAIL"} ${n}${d !== undefined ? " :: " + (typeof d === "string" ? d : JSON.stringify(d)) : ""}`); };
const info = (n, d) => R.push(`INFO ${n} :: ${typeof d === "string" ? d : JSON.stringify(d)}`);
const KEYS = { Tab: 9, Enter: 13, Escape: 27, " ": 32 };
const key = async (k, shift) => { const b = { key: k, code: k === " " ? "Space" : k, windowsVirtualKeyCode: KEYS[k], modifiers: shift ? 8 : 0 };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...b });
  if (k === "Enter") await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...b });
  if (k === " ") await send("Input.dispatchKeyEvent", { type: "char", text: " ", ...b });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...b }); await sleep(80); };
// Real pointer click on the centre of the element the expression returns.
const tap = async (expr) => { const r = await ev(`(function(){var e=${expr};if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});var b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);
  if (!r || typeof r === "string") return false;
  for (const t of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, x: r.x, y: r.y, button: "left", clickCount: 1 });
  await sleep(180); return true; };
const Q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
const typeT = async (t) => { await send("Input.insertText", { text: t }); await sleep(220); };
const shot = async (name) => { await sleep(150); const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${out}/screenshots/${name}.png`, Buffer.from(r.result.data, "base64")); };
const size = async (w, h, mobile) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: !!mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: !!mobile }); };
const load = async (hash = "") => { await send("Page.navigate", { url: "about:blank" }); await sleep(150); await send("Page.navigate", { url: url + hash }); await sleep(1300); };
const active = () => ev(`(function(){var a=document.activeElement;if(!a)return null;var s=a.id?'#'+a.id:a.tagName.toLowerCase()+'.'+String(a.className).split(' ').join('.');
  var p=a.closest('[data-act],[data-p]');return s+(p?'@'+(p.getAttribute('data-act')||p.getAttribute('data-p')):'')+' "'+((a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,40))+'"'})()`);
const actIds = () => ev(`Array.prototype.map.call(document.querySelectorAll('#profAct .actitem'),function(e){return e.getAttribute('data-act')})`);
const feedIds = () => ev(`Array.prototype.map.call(document.querySelectorAll('#feed article.post'),function(e){return e.getAttribute('data-p')})`);
const openProfileVia = async (sel) => { await tap(Q(sel)); await sleep(150); };
const closeTop = async () => { await key("Escape"); await sleep(120); };
// Expected internal activity, written out by hand from the seed data and Khush's audience (LA office, Product Strategy,
// member of all four groups). Restricted posts that Khush must NOT see are listed separately.
const EXPECT = {
  diego: ["d2","d1","l4","p6","i1"], priya: ["e7","c1","q5","g1"], yuki: ["pl3","l5"], lars: ["p2"],
  tom: ["dp2","pl1","q2","i2"], hannah: ["l1","k1","q7"], aiko: ["p4","i3","pl2","c6"]
};
const HIDDEN = { priya: ["dp1","e5"], yuki: ["e1"], lars: ["e3"], owen: ["e4"] };
try {
  let targets; for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(100); } }
  const page = targets.find(t => t.type === "page"); ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } });
  await send("Page.enable"); await send("Runtime.enable"); await send("DOM.enable"); await send("Accessibility.enable");
  await size(1366, 768); await load("#inside");
  await ev(`window.__errs=[];window.addEventListener('error',function(e){window.__errs.push(e.message)})`);

  /* ---------- A. feed variety ---------- */
  const cats = await ev(`(function(){var c={};document.querySelectorAll('#feed article.post .pmeta .mseg:last-child').forEach(function(m){c[m.textContent]=(c[m.textContent]||0)+1});return c})()`);
  ok("A1 feed shows all seven categories", Object.keys(cats).length === 7, cats);
  await shot("01-inside-feed-1366");
  for (const [f, cat] of [["questions","Question"],["events","Event"],["learning","Learning opportunity"],["projects","Project update"]]) {
    await tap(Q(`#pills [data-f="${f}"]`));
    const r = await ev(`(function(){var a=Array.prototype.slice.call(document.querySelectorAll('#feed article.post'));return {n:a.length,bad:a.filter(function(x){return x.querySelector('.pmeta .mseg:last-child').textContent!==${JSON.stringify(cat)}}).length,
      noCm:a.filter(function(x){return !x.querySelector('.cmct')}).map(function(x){return x.getAttribute('data-p')})}})()`);
    ok(`A2 "${f}" filter shows only ${cat}`, r.n > 0 && r.bad === 0, r);
    if (f === "questions") ok("A3 every question has comments (answers)", r.noCm.length === 0, r.noCm);
    if (f === "events") { const t = await ev(`Array.prototype.map.call(document.querySelectorAll('#feed article.post .pbody'),function(b){return /\\b\\d{1,2}:\\d{2}\\s*(AM|PM)\\b/.test(b.textContent)&&/\\b(PT|CET|GMT|JST|IST|SGT|BRT|CT)\\b/.test(b.textContent)})`);
      ok("A4 every visible event states a time and a time zone", t.every(Boolean), t); await shot("02-events-filter-1366"); }
  }
  await tap(Q(`#pills [data-f="all"]`));
  const rail = await ev(`Array.prototype.map.call(document.querySelectorAll('#events .erow'),function(e){return e.getAttribute('data-pv')+':'+e.textContent.replace(/\\s+/g,' ').trim().slice(0,40)})`);
  ok("A5 events rail lists the next four events Khush can see, in date order", rail.map(x => x.split(":")[0]).join() === "l3,e7,l1,e2", rail);
  ok("A6 office-only event elsewhere (Tokyo) is not in the rail", !rail.some(x => /Tokyo/.test(x)), rail);
  await tap(Q('#events [data-pv="e2"]'));
  ok("A7 an event in the rail opens its post", await ev(`!document.getElementById('postModal').hidden && !!document.querySelector('#pvBody [data-p="e2"]')`));
  await closeTop(); ok("A8 closing returns focus to the event", /data-pv|erow/.test(await active() || ""), await active());
  const topics = await ev(`Array.prototype.map.call(document.querySelectorAll('#topics .jtop'),function(b){return b.textContent})`);
  info("topics rail", topics);

  /* ---------- seeded engagement consistency ---------- */
  const cons = await ev(`(function(){var bad=[];document.querySelectorAll('#feed article.post').forEach(function(a){var id=a.getAttribute('data-p');
     var n=a.querySelectorAll('.clist .cmt').length, ct=a.querySelector('.cmct'), shown=ct?parseInt(ct.textContent,10):0; if(n!==shown) bad.push(id+': '+n+' comments vs '+shown+' shown');
     var cn=a.querySelectorAll('.clist .cmt .cnm'); cn.forEach(function(c){ if(!c.getAttribute('data-per')) bad.push(id+' comment without author'); });});return bad})()`);
  ok("C1 every displayed comment count equals the comments in the thread", cons.length === 0, cons);
  const cmTotal = await ev(`document.querySelectorAll('#feed .clist .cmt').length`); info("C seeded comments on visible posts", cmTotal);
  const withCm = await ev(`document.querySelectorAll('#feed article.post .cmct').length+' of '+document.querySelectorAll('#feed article.post').length+' posts have comments'`); info("C coverage", withCm);
  const pl1 = await ev(`(function(){var a=document.querySelector('#feed [data-p="pl1"]');var p=Array.prototype.map.call(a.querySelectorAll('.pres .lab span:last-child'),function(s){return parseInt(s.textContent,10)});
     return {pct:p,sum:p.reduce(function(x,y){return x+y},0),total:a.querySelector('.pvotes').textContent,mine:a.querySelector('.pres.mine .lab span').textContent}})()`);
  ok("C2 seeded poll (Khush voted): results shown, percentages add to 100", pl1.sum === 100 && /258 votes/.test(pl1.total) && /One quarter/.test(pl1.mine), pl1);
  ok("C2b percentages match counts 41/88/23/106 of 258", JSON.stringify(pl1.pct) === JSON.stringify([16, 34, 9, 41]), pl1.pct);
  await tap(Q('#feed [data-p="pl1"] .cmct')); await sleep(100);
  await ev(`document.querySelector('#feed [data-p="pl1"]').scrollIntoView({block:'start',behavior:'instant'});window.scrollBy(0,-70)`); await shot("03-poll-results-and-comments-1366");
  const before = await ev(`(function(){var a=document.querySelector('#feed [data-p="pl2"]');return a.querySelector('.pvotes').textContent})()`);
  await tap(Q('#feed [data-p="pl2"] .jvote[data-i="2"]'));
  const pl2 = await ev(`(function(){var a=document.querySelector('#feed [data-p="pl2"]');var p=Array.prototype.map.call(a.querySelectorAll('.pres .lab span:last-child'),function(s){return parseInt(s.textContent,10)});
     return {pct:p,sum:p.reduce(function(x,y){return x+y},0),total:a.querySelector('.pvotes').textContent,mine:(a.querySelector('.pres.mine .lab span')||{}).textContent}})()`);
  ok("C3 voting adds Khush's vote (216 → 217) to the chosen option", /216 votes/.test(before) && /217 votes/.test(pl2.total) && /Adapt the closest/.test(pl2.mine) && pl2.sum === 100, { before, ...pl2 });
  ok("C3b new percentages match 74/52/62/29 of 217", JSON.stringify(pl2.pct) === JSON.stringify([34, 24, 29, 13]), pl2.pct);
  const snap = `JSON.stringify(Array.prototype.map.call(document.querySelectorAll('#feed article.post'),function(a){return a.getAttribute('data-p')+':'+((a.querySelector('.rxn')||{}).textContent||0)+':'+((a.querySelector('.cmct')||{}).textContent||'')+':'+((a.querySelector('.pvotes')||{}).textContent||'')}).sort())`;
  const s1 = await ev(snap);
  for (const r of ["#home", "#network", "#notifications", "#inside"]) { await ev(`location.hash=${JSON.stringify(r)}`); await sleep(250); }
  ok("C4 reactions, comment counts and votes unchanged after navigating away and back", (await ev(snap)) === s1);
  ok("C5 Khush's seeded reaction is shown as pressed and counted", await ev(`(function(){var a=document.querySelector('#feed [data-p="l1"]');return a.querySelector('[data-a="like"]').getAttribute('aria-pressed')==='true'&&a.querySelector('.rxn').textContent==='88'})()`));

  /* ---------- B/E. primary demo: Kubernetes → Diego's post → profile → activity → contact ---------- */
  await load("#inside");
  await tap(Q("#fs")); await typeT("Kubernetes");
  const ks = await ev(`({people:Array.prototype.map.call(document.querySelectorAll('#feed .pprow'),function(b){return b.getAttribute('data-per')}),posts:Array.prototype.map.call(document.querySelectorAll('#feed article.post'),function(a){return a.getAttribute('data-p')}),count:(document.querySelector('#feed .rcount')||{}).textContent})`);
  ok("E1 \"Kubernetes\" finds Diego", ks.people[0] === "diego", ks);
  ok("E2 \"Kubernetes\" finds both new posts", ks.posts.includes("d1") && ks.posts.includes("d2"), ks);
  info("E2 Kubernetes results", ks);
  await shot("04-kubernetes-search-1366");
  for (const [q, want] of [["agentic", ["d1","d2"]], ["observability", ["d2"]], ["roundtable", ["e6"]], ["interview guide", ["k1"]], ["installment", ["p1"]]]) {
    await ev(`(function(){var f=document.getElementById('fs');f.value='';f.dispatchEvent(new Event('input',{bubbles:true}))})()`);
    await tap(Q("#fs")); await typeT(q);
    const got = await feedIds(); ok(`E3 "${q}" finds ${want.join(",")}`, want.every(w => got.includes(w)), got);
  }
  await ev(`(function(){var f=document.getElementById('fs');f.value='';f.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await tap(Q("#fs")); await typeT("Kubernetes");
  const ttl = await ev(`document.querySelector('#feed [data-p="d1"] .pttl').textContent`);
  ok("B1 Diego post 1 title", ttl === "Taking an agentic AI prototype to Kubernetes", ttl);
  const meta = await ev(`document.querySelector('#feed [data-p="d1"] .pmeta').textContent.replace(/\\s+/g,' ')`);
  ok("B2 Diego post 1 is internal, company-wide, Project update", /Internal/.test(meta) && /Entire Organization/.test(meta) && /Project update/.test(meta), meta);
  await tap(Q('#feed [data-p="d1"] .seemore'));
  const full = await ev(`document.querySelector('#feed [data-p="d1"] .pbody').textContent`);
  ok("B3 \"…more\" reveals Diego's full post", /happy to compare deployment approaches/.test(full) && /Recently helped a team/.test(full));
  await tap(Q('#feed [data-p="d1"] .cmct'));
  await ev(`document.querySelector('#feed [data-p="d1"]').scrollIntoView({block:'start',behavior:'instant'});window.scrollBy(0,-70)`); await shot("05-diego-post-with-comments-1366");
  ok("B4 Diego's replies carry the Author label", await ev(`Array.prototype.every.call(document.querySelectorAll('#feed [data-p="d1"] .cmt'),function(c){return (c.querySelector('.cnm').getAttribute('data-per')==='diego')===!!c.querySelector('.cauth')})`));
  // comment author opens the right profile
  await tap(Q('#feed [data-p="d1"] .cnm[data-per="lars"]'));
  ok("E4 comment author opens their profile (Lars)", await ev(`!document.getElementById('profModal').hidden&&document.getElementById('pfName').textContent.indexOf('Lars Ebbesen')===0`));
  await closeTop();
  await tap(Q('#feed [data-p="d1"] .pname'));
  ok("D1 post author opens Diego's profile", await ev(`document.getElementById('pfName').textContent.indexOf('Diego Salazar')===0`));
  const head = await ev(`document.querySelector('#actHd').textContent.trim()`);
  ok("D2 Inside profile shows \"Recent internal activity\" below About", head === "Recent internal activity" && await ev(`(function(){var s=document.querySelectorAll('#profBody .psec h3');return s[0].textContent==='About'&&s[1].id==='actHd'})()`), head);
  const dAct = await actIds();
  ok("D3 Diego's activity starts with both new posts, newest first", dAct[0] === "d2" && dAct[1] === "d1", dAct);
  const cardTxt = await ev(`document.querySelector('#profAct [data-act="d1"]').textContent.replace(/\\s+/g,' ')`);
  ok("D4 activity card: title, excerpt, time, category, audience, engagement", /Taking an agentic AI prototype to Kubernetes/.test(cardTxt) && /Recently helped/.test(cardTxt) && /3d/.test(cardTxt) && /Internal/.test(cardTxt) && /Entire Organization/.test(cardTxt) && /Project update/.test(cardTxt) && /72/.test(cardTxt) && /4 comments/.test(cardTxt), cardTxt);
  await tap(Q('#profAct .jactall'));
  const dAll = await actIds();
  ok("D5 \"Show all\" lists every eligible Diego post", JSON.stringify(dAll) === JSON.stringify(EXPECT.diego), dAll);
  ok("D5b focus stays on the Show all/fewer button", /jactall/.test(await active()), await active());
  await ev(`document.getElementById('actHd').scrollIntoView({block:'start',behavior:'instant'})`); await shot("06-diego-profile-activity-1366");
  // open the full post from activity, interact, return
  await tap(Q('#profAct [data-act="d1"] .actopen'));
  const pv = await ev(`({open:!document.getElementById('postModal').hidden,title:document.getElementById('pvTtl').textContent,clamped:!!document.querySelector('#pvBody .pbody.clamp'),comments:document.querySelectorAll('#pvBody .clist .cmt').length,cwrap:!document.querySelector('#pvBody .cwrap').hidden})`);
  ok("D6 activity opens the full post with its discussion", pv.open && pv.title === "Diego Salazar’s post" && !pv.clamped && pv.comments === 4 && pv.cwrap, pv);
  await shot("07-post-viewer-from-profile-1366");
  await tap(Q('#pvBody [data-a="like"]'));
  ok("D7 like in the viewer updates the viewer", await ev(`document.querySelector('#pvBody .rxn').textContent==='73'`));
  ok("D7b and the same post in the feed", await ev(`document.querySelector('#feed [data-p="d1"] .rxn').textContent==='73'`));
  await tap(Q('#pvBody .cform input')); await typeT("[QA TEST] what did you use for the work queue?"); await key("Enter");
  ok("D8 comment in the viewer appears in viewer and feed (5)", await ev(`document.querySelectorAll('#pvBody .clist .cmt').length===5&&document.querySelector('#feed [data-p="d1"] .cmct').textContent==='5 comments'`));
  await closeTop();
  const back = await active();
  ok("D9 closing the post returns focus to its activity card", /actopen@d1/.test(back || ""), back);
  const card2 = await ev(`document.querySelector('#profAct [data-act="d1"]').textContent.replace(/\\s+/g,' ')`);
  ok("D10 activity card reflects the new like and comment", /73 · including you/.test(card2) && /5 comments/.test(card2), card2);
  ok("D10b profile still open, scrolled to activity", await ev(`!document.getElementById('profModal').hidden`));
  // keyboard: Enter on the title opens, Tab stays inside, Escape returns
  await ev(`document.querySelector('#profAct [data-act="d2"] .actopen').focus()`); await key("Enter");
  ok("K1 Enter on an activity title opens the post", await ev(`!document.getElementById('postModal').hidden&&!!document.querySelector('#pvBody [data-p="d2"]')`));
  let inside = true; for (let i = 0; i < 25; i++) { await key("Tab"); if (!(await ev(`document.getElementById('postModal').contains(document.activeElement)`))) { inside = false; break; } }
  ok("K2 Tab stays inside the post dialog", inside, await active());
  await key("Escape"); ok("K3 Escape returns to the activity title", /actopen@d2/.test(await active() || ""), await active());
  await ev(`document.querySelector('#profAct [data-act="d2"] .actcm').focus()`); await key("Enter");
  ok("K4 the comment count opens the discussion with the comment box focused", /cform|input/.test(await active() || "") && await ev(`document.getElementById('postModal').contains(document.activeElement)`), await active());
  await key("Escape");
  // author link inside the viewer goes back to the same profile without stacking
  await tap(Q('#profAct [data-act="d1"] .actopen')); await tap(Q('#pvBody .pname'));
  ok("D11 author name in the viewer returns to the open profile", await ev(`document.getElementById('postModal').hidden&&!document.getElementById('profModal').hidden&&document.getElementById('pfName').textContent.indexOf('Diego')===0`));
  // commenter link inside the viewer switches the profile
  await tap(Q('#profAct [data-act="d1"] .actopen')); await tap(Q('#pvBody .cnm[data-per="priya"]'));
  const pr = await actIds();
  ok("D12 commenter in the viewer opens their profile and activity (Priya)", await ev(`document.getElementById('pfName').textContent.indexOf('Priya Nair')===0`) && pr.length > 0, pr);
  await closeTop();
  ok("E5 search context kept after closing profiles", await ev(`document.getElementById('fs').value==='Kubernetes'&&!!document.querySelector('#feed [data-p="d1"]')`));
  // contact: LinkedIn Message
  await tap(Q('#feed [data-p="d1"] .pname'));
  await tap(Q('#profModal .jmsg'));
  const cv = await ev(`({open:!document.getElementById('convo').hidden,name:document.getElementById('cvName').textContent,draft:document.getElementById('cvText').value,body:document.getElementById('cvBody').textContent.replace(/\\s+/g,' ').slice(0,200)})`);
  ok("E6 LinkedIn Message opens a conversation with Diego", cv.open && cv.name === "Diego Salazar", cv);
  ok("E7 no post text is copied into the message", cv.draft === "" && !/agentic|Kubernetes/.test(cv.body), cv);
  info("E7 conversation disclosure", cv.body);
  await shot("08-message-diego-1366");
  await tap(Q('#cvClose'));
  // contact: Google Chat
  await tap(Q('#feed [data-p="d1"] .pname')); await tap(Q('#profModal .jchat'));
  const hc = await ev(`({ttl:document.getElementById('chatTtl').textContent,body:document.getElementById('chatBody').textContent.replace(/\\s+/g,' ')})`);
  ok("E8 Google Chat hand-off names Diego and Google Chat", /Diego Salazar/.test(hc.body) && /Google Chat/.test(hc.body) && /Nothing from LinkedIn Inside is copied/.test(hc.body), hc);
  await tap(Q('#chatFoot [data-h="go"]')); await sleep(1600);
  const hd = await ev(`document.getElementById('chatBody').textContent.replace(/\\s+/g,' ')`);
  ok("E9 hand-off result is disclosed as simulated, recipient Diego", /Hand-off simulated/.test(hd) && /Diego Salazar/.test(hd) && /nothing was opened/.test(hd), hd.slice(0, 160));
  await shot("09-google-chat-diego-1366");
  await tap(Q('#chatFoot [data-h="done"]'));
  // directory context
  await tap(Q('#lkDir')); await tap(Q('#dirQ')); await typeT("kubernetes");
  await tap(Q('#dirList .lrow[data-per="diego"]'));
  ok("E10 directory result opens Diego with activity", (await actIds())[0] === "d2");
  await closeTop();
  ok("E11 directory keeps its search after closing the profile", await ev(`!document.getElementById('listModal').hidden&&document.getElementById('dirQ').value==='kubernetes'`));
  await closeTop();

  /* ---------- D. activity for several authors, audience checks ---------- */
  await load("#inside");
  for (const who of Object.keys(EXPECT)) {
    await ev(`(function(){var b=document.createElement('button');b.className='opro';b.setAttribute('data-per','${who}');b.id='qaOpen';b.style.cssText='position:fixed;left:0;top:200px;z-index:999';b.textContent='qa';document.body.appendChild(b)})()`);
    await tap(Q("#qaOpen")); await ev(`document.getElementById('qaOpen').remove()`);
    if (await ev(`!!document.querySelector('#profAct .jactall')`)) await tap(Q('#profAct .jactall'));
    const got = await actIds();
    ok(`D13 ${who}: activity = eligible posts, newest first`, JSON.stringify(got) === JSON.stringify(EXPECT[who]), got);
    if (HIDDEN[who]) ok(`D14 ${who}: restricted posts not shown (${HIDDEN[who].join(",")})`, !HIDDEN[who].some(h => got.includes(h)), got);
    await closeTop();
  }
  // owen: only his office event is restricted
  await ev(`(function(){var b=document.createElement('button');b.className='opro';b.setAttribute('data-per','owen');b.id='qaOpen';b.style.cssText='position:fixed;left:0;top:200px;z-index:999';b.textContent='qa';document.body.appendChild(b)})()`);
  await tap(Q("#qaOpen")); await ev(`document.getElementById('qaOpen').remove()`); if (await ev(`!!document.querySelector('#profAct .jactall')`)) await tap(Q('#profAct .jactall'));
  const ow = await actIds(); ok("D14 owen: Dublin office event not shown", !ow.includes("e4") && ow.length === 2, ow); await closeTop();
  // group post: visible, share limited to members
  await tap(Q('#pills [data-f="all"]'));
  ok("D15 group post visible to a member, labelled with the group", /Group: Women in Engineering Network/.test(await ev(`document.querySelector('#feed [data-p="g1"] .pmeta').textContent`)));
  await tap(Q('#feed [data-p="g1"] [data-a="send"]'));
  const sh = await ev(`Array.prototype.map.call(document.querySelectorAll('#shList .n'),function(n){return n.textContent})`);
  ok("D16 group post can be sent only to group members", sh.length === 9 && !sh.includes("Diego Salazar") && sh.includes("Priya Nair"), sh);
  await closeTop();
  ok("D17 department post from another department is not in the feed", !(await feedIds()).includes("dp1"));
  ok("D17b own-department post is in the feed", (await feedIds()).includes("dp2"));

  /* ---------- D. Khush: new post, delete, undo, drafts ---------- */
  await tap(Q('.gitem[data-nav="Me"]')); await tap(Q('#menu .mvp'));
  ok("D18 Khush's Inside activity starts empty with a clear message", await ev(`!!document.querySelector('#profAct .actempty')&&/haven’t posted inside Google/.test(document.querySelector('#profAct').textContent)`), await ev(`document.querySelector('#profAct').textContent`));
  await closeTop();
  await tap(Q('#openComp')); await typeT("[QA TEST] unsent internal draft"); await closeTop();
  await tap(Q('.gitem[data-nav="Me"]')); await tap(Q('#menu .mvp'));
  ok("D19 drafts never appear as activity", (await actIds()).length === 0); await closeTop();
  await tap(Q('#openComp'));
  await ev(`(function(){var t=document.getElementById('ptext');t.value='';t.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await tap(Q('#ptext')); await typeT("[QA TEST] Looking for advice on deploying our agentic AI project as an internal service.");
  await tap(Q('#types [data-t="Question"]')); await tap(Q('#pub'));
  const nid = await ev(`document.querySelector('#feed article.post').getAttribute('data-p')`);
  await tap(Q('.gitem[data-nav="Me"]')); await tap(Q('#menu .mvp'));
  const mine = await actIds(); const mineTxt = await ev(`(document.querySelector('#profAct .actitem')||{}).textContent`);
  ok("D20 new post appears at the top of Khush's activity", mine[0] === nid && /Just now/.test(mineTxt) && /Question/.test(mineTxt), { mine, mineTxt });
  await shot("10-khush-activity-new-post-1366");
  // delete in the viewer opened from activity, then Undo there
  await tap(Q('#profAct .actopen')); await tap(Q('#pvBody .pmore'));
  await tap(`Array.prototype.filter.call(document.querySelectorAll('#menu [data-mi]'),function(b){return /Delete post/.test(b.textContent)})[0]`);
  ok("D21 delete in the viewer shows Undo there", await ev(`!!document.querySelector('#pvBody .jundo')`));
  await tap(Q('#pvBody .jundo'));
  ok("D22 Undo restores the post in the viewer, focus on its menu", await ev(`!!document.querySelector('#pvBody article.post')`) && /pmore/.test(await active()), await active());
  await tap(Q('#pvBody .pmore'));
  await tap(`Array.prototype.filter.call(document.querySelectorAll('#menu [data-mi]'),function(b){return /Delete post/.test(b.textContent)})[0]`);
  await closeTop();
  ok("D23 after delete, closing the viewer leaves the profile with the post gone", (await actIds()).length === 0 && await ev(`!!document.querySelector('#profAct .actempty')`), await actIds());
  ok("D23b focus lands on the activity heading", /actHd/.test(await active() || ""), await active());
  await closeTop();
  ok("D24 the feed shows the deleted post's Undo card", await ev(`!!document.querySelector('#feed .hidp[data-p="${nid}"]')`));
  await tap(Q(`#feed .jundo[data-p="${nid}"]`));
  await tap(Q('.gitem[data-nav="Me"]')); await tap(Q('#menu .mvp'));
  ok("D25 Undo in the feed puts it back in activity", (await actIds())[0] === nid); await closeTop();
  // save from the viewer keeps saved count in sync
  const sv0 = await ev(`document.getElementById('savedCt').textContent`);
  await tap(Q('.gitem[data-nav="Me"]')); await tap(Q('#menu .mvp')); await tap(Q('#profAct .actopen')); await tap(Q('#pvBody [data-a="save"]'));
  await closeTop(); await closeTop();
  ok("D26 saving from the viewer updates Saved items", +(await ev(`document.getElementById('savedCt').textContent`)) === +sv0 + 1, sv0);

  /* ---------- D. public profiles ---------- */
  await load("#home");
  await tap(Q('#homeFeed [data-p="h2"] .pname'));
  const pubHead = await ev(`document.getElementById('actHd').textContent.trim()`), pubIds = await actIds();
  ok("D27 Diego opened from Home shows public Activity only", pubHead === "Activity" && JSON.stringify(pubIds) === '["h2"]', { pubHead, pubIds });
  ok("D28 no internal markers in public activity", await ev(`!/Internal|Entire Organization|Project update/.test(document.getElementById('profAct').textContent)`));
  await ev(`document.getElementById('actHd').scrollIntoView({block:'start',behavior:'instant'})`); await shot("11-diego-public-activity-1366");
  await closeTop();
  await tap(Q('#gs')); await typeT("Kubernetes");
  ok("D29 public search does not find internal posts", await ev(`document.querySelectorAll('#homeFeed article.post').length===0`));
  await ev(`(function(){var g=document.getElementById('gs');g.value='';g.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await tap(Q('#homeFeed [data-p="h5"] .pname'));
  ok("D30 external person's profile shows their public post", JSON.stringify(await actIds()) === '["h5"]' && !(await ev(`!!document.querySelector('#profModal .jchat')`)));
  await closeTop();
  await tap(Q('.jpub')); await tap(Q('#ptext')); await typeT("[QA TEST] public post"); await tap(Q('#pub'));
  await tap(Q('.gitem[data-nav="Me"]')); await tap(Q('#menu .mvp'));
  const kp = await actIds(); ok("D31 Khush's new public post appears in public activity", kp.length === 2 && /^h\d{6,}/.test(kp[0]) && kp[1] === "h4", kp);
  await closeTop(); await ev(`location.hash='#inside'`); await sleep(300);
  await tap(Q('.gitem[data-nav="Me"]')); await tap(Q('#menu .mvp'));
  ok("D32 public post is not in Inside activity", (await actIds()).every(x => !/^h/.test(x)), await actIds()); await closeTop();

  /* ---------- layouts ---------- */
  for (const [w, h, m] of [[320, 568, 1], [390, 844, 1], [768, 1024, 1], [1024, 768, 0], [1366, 768, 0], [1440, 900, 0]]) {
    await size(w, h, m); await load("#inside");
    const ov = await ev(`document.documentElement.scrollWidth`);
    await ev(`(function(){var b=document.createElement('button');b.className='opro';b.setAttribute('data-per','diego');b.id='qaOpen';b.style.cssText='position:fixed;left:0;top:200px;z-index:999';b.textContent='qa';document.body.appendChild(b)})()`);
    await tap(Q("#qaOpen")); await ev(`document.getElementById('qaOpen').remove()`);
    const lay = await ev(`(function(){var m=document.querySelector('#profModal .mdl').getBoundingClientRect(),bad=[];document.querySelectorAll('#profAct .actitem, #profAct .actopen, #profAct .acteng').forEach(function(e){var r=e.getBoundingClientRect();if(r.right>m.right+1||r.left<m.left-1)bad.push(e.className)});
       var hs=document.getElementById('profModal').scrollWidth>document.getElementById('profModal').clientWidth;return {bad:bad,modalW:Math.round(m.width),hscroll:hs}})()`);
    ok(`L ${w}x${h}: no sideways scroll; activity fits the profile`, ov <= w && !lay.bad.length && !lay.hscroll, { scrollW: ov, ...lay });
    await ev(`document.getElementById('actHd').scrollIntoView({block:'start',behavior:'instant'})`);
    if ([320, 390, 768, 1440].includes(w)) await shot(`12-diego-activity-${w}x${h}`);
    await tap(Q('#profAct [data-act="d1"] .actopen'));
    const pvl = await ev(`(function(){var m=document.querySelector('#postModal .mdl').getBoundingClientRect();return {l:Math.round(m.left),r:Math.round(m.right),hs:document.getElementById('postModal').scrollWidth>document.getElementById('postModal').clientWidth}})()`);
    ok(`L ${w}x${h}: post viewer fits the width`, pvl.l >= 0 && pvl.r <= w && !pvl.hs, pvl);
    if (w === 390 || w === 320) await shot(`13-post-viewer-${w}x${h}`);
    if (m) { const t = await ev(`(function(){var r=[];document.querySelectorAll('#pvBody .act, #pvBody .cmct').forEach(function(e){var b=e.getBoundingClientRect();r.push(Math.round(b.height))});return r})()`); info(`L ${w} viewer action heights`, t); }
    await closeTop();
    if (m) { const tt = await ev(`(function(){var r=[];document.querySelectorAll('#profAct .actopen,#profAct .actcm').forEach(function(e){var b=e.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2,u=0,d=0;function on(x,y){var h=document.elementFromPoint(x,y);return !!h&&(h===e||e.contains(h))}
         while(u<40&&on(cx,cy-u-1))u++;while(d<40&&on(cx,cy+d+1))d++;r.push(e.className+' '+Math.round(b.height)+'→'+(u+d+1))});return r.slice(0,4)})()`); info(`L ${w} activity tap heights`, tt); }
    await closeTop();
    if (w === 390) { await ev(`window.scrollTo(0,0)`); await shot("14-inside-feed-390x844"); }
  }
  await size(1366, 768); await load("#inside");
  const errs = await ev(`window.__errs`); ok("no JavaScript errors in the final load", !errs || !errs.length, errs);
} catch (e) { R.push("FAIL exception :: " + e.stack); nFail++; }
R.push(`SUMMARY ${nPass} passed, ${nFail} failed`);
writeFileSync(`${out}/flow-results.txt`, R.join("\n") + "\n"); console.log(R.join("\n"));
ws?.close(); chrome.kill();
