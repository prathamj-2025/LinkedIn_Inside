// Verification-only probe for the remaining QA findings (QA-14, 15, 16, 19, 32, 33, 35, 36, 37, 38, 39).
// Drives a real headless Chrome over the DevTools Protocol: real mouse clicks and key presses,
// exact viewport sizes, and screenshots. It never edits the app; test content is "[QA TEST]" and in memory only.
// usage: node remaining.mjs <path-or-url of index.html> <outdir>
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const target = process.argv[2], out = process.argv[3];
mkdirSync(out + "/screenshots", { recursive: true });
const url = /^https?:/.test(target) ? target : "file://" + target;
const dir = new URL(".", import.meta.url).pathname;
const port = 9800 + Math.floor(Math.random() * 400);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", `--remote-debugging-port=${port}`,
   `--user-data-dir=${process.env.QA_PROFILE || dir + "chprof-rem"}`, "--window-size=1366,768", "about:blank"], { stdio: "ignore" });
let ws, id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return "EXC:" + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
const L = []; const log = (k, v) => { L.push(k + " :: " + (typeof v === "string" ? v : JSON.stringify(v))); };
const KEYS = { Tab: 9, Enter: 13, " ": 32, Escape: 27 };
const key = async (k, shift) => {
  const base = { key: k, code: k === " " ? "Space" : k, windowsVirtualKeyCode: KEYS[k], modifiers: shift ? 8 : 0 };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base });
  if (k === " ") await send("Input.dispatchKeyEvent", { type: "char", text: " ", ...base });
  if (k === "Enter") await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...base });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...base }); await sleep(40);
};
const type = async (t) => { await send("Input.insertText", { text: t }); await sleep(60); };
// Real mouse click at the centre of the element the expression returns (scrolled into view instantly).
const click = async (expr) => {
  const r = await ev(`(function(){var e=${expr};if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});var b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);
  if (!r || typeof r === "string") return false;
  for (const t of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, x: r.x, y: r.y, button: "left", clickCount: 1 });
  await sleep(120); return true;
};
const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${out}/screenshots/${name}.png`, Buffer.from(r.result.data, "base64")); log("screenshot", name + ".png"); };
const size = async (w, h, mobile) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile: !!mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: !!mobile }); };
const load = async () => { await send("Page.navigate", { url }); await sleep(1300); };
const active = () => ev(`(function(a){if(!a||a===document.body)return 'body';return a.tagName+(a.id?'#'+a.id:'')+(a.className?'.'+String(a.className).split(' ').join('.'):'')+' "'+(a.getAttribute('aria-label')||a.textContent||a.value||'').trim().slice(0,40)+'"'})(document.activeElement)`);
// visible = rendered and not inside a hidden ancestor (works for position:fixed dialogs, whose offsetParent is null)
const vis = (sel) => ev(`(function(){var e=document.querySelector(${JSON.stringify(sel)});return !!e&&!e.closest('[hidden]')&&e.getClientRects().length>0})()`);
const go = async (nav) => { await click(`document.querySelector('.gitem[data-nav="${nav}"]')`); await sleep(250); };
// helper installed in the page: geometry of interactive controls
const GEO = `window.__geo=function(sel,lim){var out=[];Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function(e){return e.offsetParent!==null&&!e.closest('[hidden]')}).slice(0,lim||50).forEach(function(e){
  var r=e.getBoundingClientRect();var cx=r.left+r.width/2,cy=r.top+r.height/2;var inView=cy>=0&&cy<=innerHeight&&cx>=0&&cx<=innerWidth;
  var hitOk=null;if(inView){var h=document.elementFromPoint(cx,cy);hitOk=!!h&&(h===e||e.contains(h));}
  /* effective hit area: how far from the centre a tap still reaches this control (pseudo-element extensions count) */
  var hitW=null,hitH=null;if(inView){var on=function(x,y){var h=document.elementFromPoint(x,y);return !!h&&(h===e||e.contains(h));};
    var u=0,dn=0,l=0,rt=0;while(u<40&&on(cx,cy-u-1))u++;while(dn<40&&on(cx,cy+dn+1))dn++;while(l<200&&on(cx-l-1,cy))l++;while(rt<200&&on(cx+rt+1,cy))rt++;hitH=u+dn+1;hitW=l+rt+1;}
  out.push({t:(e.getAttribute('aria-label')||e.textContent||e.placeholder||'').trim().replace(/\\s+/g,' ').slice(0,28),w:Math.round(r.width),h:Math.round(r.height),hitW:hitW,hitH:hitH,x:Math.round(r.left),y:Math.round(r.top),hit:hitOk});});return out;};
window.__gaps=function(sel){var a=Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function(e){return e.offsetParent!==null}).map(function(e){return e.getBoundingClientRect()});var g=[],ov=0;
  for(var i=1;i<a.length;i++){var p=a[i-1],c=a[i];if(Math.abs(p.top-c.top)<4){g.push(Math.round(c.left-p.right));if(c.left<p.right-0.5)ov++;}else{g.push('row');}}return {gaps:g,overlaps:ov};};`;

try {
  let targets;
  for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(100); } }
  ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } });
  await send("Page.enable"); await send("Runtime.enable");
  await size(1366, 768); await load();
  log("build", await ev(`document.title+' | lines='+document.documentElement.outerHTML.split('\\n').length+' | url='+location.href.replace(/^.*\\//,'')`));

  /* ===================== QA-32 directory and comment authors ===================== */
  L.push("\n## QA-32");
  await click(`document.querySelector('#dirBtn')`);
  log("directory open", await vis("#listModal")); log("focus after open", await active());
  await type("design");
  const rows = await ev(`Array.prototype.map.call(document.querySelectorAll('#dirList .lrow'),function(r){return r.querySelector('.n').textContent})`);
  log("rows for 'design'", rows);
  const sc = await ev(`(function(){var e=document.querySelector('#dirList');while(e&&e!==document.body){var s=getComputedStyle(e);if(/(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight)return e.id||e.className;e=e.parentNode;}return 'none'})()`);
  log("directory scroll container", sc);
  await ev(`(function(){var e=document.querySelector('#dirList');while(e&&e!==document.body){var s=getComputedStyle(e);if(/(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight){e.scrollTop=80;window.__dsc=e;return}e=e.parentNode;}})()`);
  const pickName = await ev(`document.querySelectorAll('#dirList .lrow')[1].querySelector('.n').textContent`);
  await click(`document.querySelectorAll('#dirList .lrow')[1]`);
  log("clicked row", pickName);
  log("profile open", await vis("#profModal")); log("profile name", await ev(`document.querySelector('#pfName').childNodes[0].textContent`));
  log("directory still open under profile", await vis("#listModal"));
  await shot("qa32-profile-from-directory-1366");
  await key("Escape"); await sleep(150);
  log("after Escape: profile open", await vis("#profModal")); log("after Escape: directory open", await vis("#listModal"));
  log("after Escape: focus", await active());
  log("after Escape: directory query kept", await ev(`(document.querySelector('#dirQ')||{}).value`));
  await shot("qa32-after-closing-profile-1366");
  if (await vis("#listModal")) { await key("Escape"); await sleep(100); log("second Escape closes the directory; focus", await active()); }
  await click(`document.querySelector('#dirBtn')`);
  log("reopened directory: query", await ev(`document.querySelector('#dirQ').value`) || "(empty)");
  log("reopened directory: scrollTop", await ev(`window.__dsc?window.__dsc.scrollTop:'n/a'`));
  await key("Escape"); await sleep(100);
  // comment authors
  const cpost = await ev(`(function(){var a=Array.prototype.filter.call(document.querySelectorAll('#feed article.post'),function(p){return p.querySelector('.cmct')});return a[0]?a[0].getAttribute('data-p'):null})()`);
  await click(`document.querySelector('#feed [data-p="${cpost}"] .pacts [data-a="comment"]')`);
  const cm = await ev(`(function(){var c=document.querySelector('#feed [data-p="${cpost}"] .cmt');return {name:c.querySelector('.n').textContent,buttons:c.querySelectorAll('button,a,[tabindex]').length,nameTag:c.querySelector('.n').tagName,cursor:getComputedStyle(c.querySelector('.n')).cursor}})()`);
  log("comment author element", cm);
  await click(`document.querySelector('#feed [data-p="${cpost}"] .cmt .n button')||document.querySelector('#feed [data-p="${cpost}"] .cmt .n')`);
  log("click comment author name -> profile open", await vis("#profModal"));
  log("comment author profile name", await ev(`(document.querySelector('#pfName')||{childNodes:[{}]}).childNodes[0].textContent`));
  if (await vis("#profModal")) { await key("Escape"); await sleep(100); log("focus after closing comment-author profile", await active()); }
  await click(`document.querySelector('#feed [data-p="${cpost}"] .cmt .av')`);
  log("click comment author avatar -> profile open", await vis("#profModal"));
  log("comment author (avatar) profile name", await ev(`document.querySelector('#pfName').childNodes[0].textContent`));
  await shot("qa32-comment-author-profile-1366");
  if (await vis("#profModal")) { await key("Escape"); await sleep(100); }
  const pa = await ev(`document.querySelector('#feed [data-p="${cpost}"] .pname').textContent`);
  await click(`document.querySelector('#feed [data-p="${cpost}"] .pname')`);
  log("post author click", { author: pa, profileOpen: await vis("#profModal"), profileName: await ev(`document.querySelector('#pfName').childNodes[0].textContent`) });
  await key("Escape"); await sleep(100);

  /* ===================== QA-33 Fatima unavailable hand-off ===================== */
  L.push("\n## QA-33");
  const openPro = (pid) => ev(`(function(){var b=document.createElement('button');b.className='opro';b.setAttribute('data-per','${pid}');document.body.appendChild(b);b.click();b.parentNode.removeChild(b);})()`);
  await openPro("fatima");
  log("Fatima profile buttons", await ev(`Array.prototype.map.call(document.querySelectorAll('#profTop .pbtns button'),function(b){return b.textContent.trim()})`));
  await click(`document.querySelector('#profModal .jchat')`);
  const fat = await ev(`(function(){var c=document.querySelector('#chatBody .hchan');var s=getComputedStyle(c);return {title:document.querySelector('#chatTtl').textContent,chip:c.textContent,chipColor:s.color,chipOpacity:s.opacity,state:document.querySelector('#chatBody .hstate').textContent,footer:Array.prototype.map.call(document.querySelectorAll('#chatFoot button'),function(b){return b.textContent}),tag:(document.querySelector('#chatFoot .ptag')||{}).textContent}})()`);
  log("Fatima hand-off", fat);
  await shot("qa33-fatima-unavailable-1366");
  await key("Escape"); await key("Escape"); await sleep(100);
  await openPro("ana"); await click(`document.querySelector('#profModal .jchat')`);
  log("Ana hand-off (available, for comparison)", await ev(`({chip:document.querySelector('#chatBody .hchan').textContent,chipColor:getComputedStyle(document.querySelector('#chatBody .hchan')).color,footer:Array.prototype.map.call(document.querySelectorAll('#chatFoot button'),function(b){return b.textContent})})`));
  await shot("qa33-ana-available-1366");
  await key("Escape"); await key("Escape"); await sleep(100);

  /* ===================== QA-35 notification badge ===================== */
  L.push("\n## QA-35");
  const badge = () => ev(`(function(b){return b.hidden?'hidden':'shown "'+b.textContent+'"'})(document.querySelector('#notifDot'))`);
  const unread = () => ev(`document.querySelectorAll('#nfList .nfrow.un').length`);
  log("badge on load", await badge());
  await go("Notifications");
  log("on Notifications: badge", await badge()); log("on Notifications: unread rows", await unread());
  await click(`document.querySelector('[data-nm="n1"]')`);
  log("menu items for unread n1", await ev(`Array.prototype.map.call(document.querySelectorAll('#menu [data-mi]'),function(b){return b.textContent.trim()})`));
  await click(`document.querySelector('#menu [data-mi]')`);
  log("after Mark as read n1: unread rows / badge", [await unread(), await badge()]);
  for (const n of ["n2", "n3"]) { await click(`document.querySelector('[data-nm="${n}"]')`); await click(`document.querySelector('#menu [data-mi]')`); }
  log("after marking n2, n3 read: unread rows / badge", [await unread(), await badge()]);
  for (const n of ["n1", "n2", "n3"]) { await click(`document.querySelector('[data-nm="${n}"]')`); await click(`document.querySelector('#menu [data-mi]')`); }
  log("after Mark as unread n1-n3: unread rows / badge", [await unread(), await badge()]);
  await go("Inside");
  log("back on Inside with 5 unread: badge", await badge());
  await shot("qa35-badge-after-marking-unread-1366");
  log("Messaging badge for comparison (computed by msgBadge())", await ev(`(function(b){return b.hidden?'hidden':'shown'})(document.querySelector('#msgDot'))`));

  /* ===================== QA-36 composer focus and skip link (real keys) ===================== */
  L.push("\n## QA-36");
  await load();
  log("skip link present", await ev(`(function(){var c=Array.prototype.filter.call(document.querySelectorAll('a,button'),function(e){return /skip/i.test(e.textContent)||/skip/i.test(e.className)});return c.length?c.map(function(e){return e.outerHTML.slice(0,80)}):false})()`));
  let n = 0, first = null;
  await ev(`document.activeElement&&document.activeElement.blur()`);
  for (; n < 80; n++) { await key("Tab"); const inFeed = await ev(`!!document.activeElement.closest('#feed article.post')`); if (inFeed) { first = await active(); break; } }
  log("Tab presses from page start to first post control", first ? `${n + 1} (${first})` : "not reached in 80");
  await load(); await ev(`document.activeElement&&document.activeElement.blur()`);
  await key("Tab"); log("first Tab lands on", await active());
  log("skip link visible when focused", await ev(`(function(e){var r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})(document.activeElement)`));
  await shot("qa36-skip-link-focused-1366");
  await key("Enter"); await sleep(100); log("after Enter on skip link: focus", await active());
  await key("Tab"); log("next Tab after skip", await active());
  await ev(`document.querySelector('#openComp').focus()`); await key("Enter"); await sleep(150);
  log("composer opened with Enter: initial focus", await active());
  log("composer focusable order (first 5)", await ev(`Array.prototype.filter.call(document.querySelectorAll('#compModal button,#compModal textarea,#compModal input'),function(e){return e.offsetParent!==null}).slice(0,5).map(function(e){return e.tagName+(e.id?'#'+e.id:'')+' '+(e.getAttribute('aria-label')||e.textContent).trim().slice(0,24)})`));
  let tabsToText = 0; for (; tabsToText < 12; tabsToText++) { if (await ev(`document.activeElement.id==='ptext'`)) break; await key("Tab"); }
  log("Tab presses from initial focus to the text box", tabsToText);
  await shot("qa36-composer-initial-focus-1366");
  await key("Escape"); await sleep(100);
  log("focus after closing composer", await active());

  /* ===================== QA-39 logo, Messaging overflow, wording, see more ===================== */
  L.push("\n## QA-39");
  log("logo element", await ev(`(function(e){return {tag:e.tagName,role:e.getAttribute('role'),tabindex:e.getAttribute('tabindex'),cursor:getComputedStyle(e).cursor,aria:e.getAttribute('aria-label')}})(document.querySelector('.gnav .logo'))`));
  await go("Messaging");
  const hashBefore = await ev(`location.hash`);
  await click(`document.querySelector('.gnav .logo')`);
  log("logo click from Messaging", { hashBefore, hashAfter: await ev(`location.hash`), messagingStillShown: await vis("#v-messaging"), homeShown: await vis("#v-home") });
  await go("Messaging"); await ev(`document.querySelector('.gnav .logo').focus()`); await key("Enter"); await sleep(200);
  log("logo by keyboard (Enter) from Messaging", await ev(`location.hash`));
  const msgGeo = async (label) => {
    await go("Messaging"); await ev(`window.scrollTo(0,0)`);
    const g = await ev(`(function(){var d=document.documentElement,m=document.querySelector('#v-messaging .msg'),pg=document.querySelector('#v-messaging');var r=m.getBoundingClientRect(),pr=pg.getBoundingClientRect();
      var kids=Array.prototype.map.call(pg.children,function(c){var b=c.getBoundingClientRect();return (c.id||c.className).slice(0,20)+':'+Math.round(b.top)+'-'+Math.round(b.bottom)});
      var ml=document.querySelector('#v-messaging .mlist');
      return {viewport:innerWidth+'x'+innerHeight,docScrollHeight:d.scrollHeight,pageOverflow:d.scrollHeight-innerHeight,msgTop:Math.round(r.top),msgBottom:Math.round(r.bottom),msgHeight:Math.round(r.height),pageBottom:Math.round(pr.bottom),pagePadBottom:getComputedStyle(pg).paddingBottom,pageChildren:kids,
        listScrolls:ml?(ml.scrollHeight>ml.clientHeight):null, bodyChildrenBelow:Array.prototype.filter.call(document.body.children,function(c){var b=c.getBoundingClientRect();return c.offsetParent!==null&&b.bottom>innerHeight+1&&b.height>0}).map(function(c){return (c.id||c.className||c.tagName).slice(0,24)+':'+Math.round(c.getBoundingClientRect().bottom)})}})()`);
    await click(`document.querySelector('#v-messaging [data-mt]')`);
    g.threadBodyScrolls = await ev(`(function(b){return b?{scrollH:b.scrollHeight,clientH:b.clientHeight,scrolls:b.scrollHeight>b.clientHeight}:null})(document.querySelector('#v-messaging .mth-b'))`);
    g.pageOverflowWithThread = await ev(`document.documentElement.scrollHeight-innerHeight`);
    log("Messaging geometry " + label, g);
  };
  await msgGeo("1366x768");
  await ev(`window.scrollTo(0,document.documentElement.scrollHeight)`); await sleep(100);
  await shot("qa39-messaging-1366x768-scrolled-to-bottom");
  for (const [w, h, m] of [[1440, 900], [1024, 768], [768, 1024], [390, 844, 1], [320, 568, 1]]) { await size(w, h, m); await sleep(200); await msgGeo(`${w}x${h}`); }
  await size(1366, 768); await load();
  log("reaction labels in feed (distinct)", await ev(`Array.from(new Set(Array.prototype.map.call(document.querySelectorAll('#feed .psoc'),function(s){return s.textContent.replace(/[0-9,]+/g,'N').trim()})))`));
  // own [QA TEST] post: 0 -> 1 reaction, 1 comment
  await click(`document.querySelector('#openComp')`); await click(`document.querySelector('#ptext')`);
  await type("[QA TEST] singular wording check"); await click(`document.querySelector('#pub')`); await sleep(200);
  const mine = await ev(`(function(){var a=Array.prototype.filter.call(document.querySelectorAll('#feed article.post'),function(p){return /\\[QA TEST\\] singular/.test(p.textContent)});return a[0]?a[0].getAttribute('data-p'):null})()`);
  log("[QA TEST] post created", mine);
  await click(`document.querySelector('#feed [data-p="${mine}"] [data-a="like"]')`);
  log("after Like on own post", await ev(`({soc:(document.querySelector('#feed [data-p="${mine}"] .psoc')||{}).textContent,label:document.querySelector('#feed [data-p="${mine}"] [data-a="like"]').getAttribute('aria-label')})`));
  await click(`document.querySelector('#feed [data-p="${mine}"] [data-a="comment"]')`); await click(`document.querySelector('#feed [data-p="${mine}"] .cform input')`);
  await type("[QA TEST] one comment"); await key("Enter"); await sleep(150);
  log("after one comment", await ev(`({soc:(document.querySelector('#feed [data-p="${mine}"] .psoc')||{}).textContent,label:document.querySelector('#feed [data-p="${mine}"] [data-a="comment"]').getAttribute('aria-label')})`));
  await shot("qa39-singular-wording-1366");
  const sm = await ev(`({clamped:document.querySelectorAll('#feed .pbody.clamp').length,seeMore:document.querySelectorAll('#feed .seemore:not([hidden])').length})`);
  log("see more in feed", sm);
  const smPost = await ev(`(document.querySelector('#feed .seemore:not([hidden])')||{closest:function(){return null}}).closest('[data-p]')?.getAttribute('data-p')`);
  if (smPost) { const before = await ev(`document.querySelector('#feed [data-p="${smPost}"] .pbody').getBoundingClientRect().height`);
    await click(`document.querySelector('#feed [data-p="${smPost}"] .seemore')`);
    log("see more click", { post: smPost, heightBefore: Math.round(before), heightAfter: Math.round(await ev(`document.querySelector('#feed [data-p="${smPost}"] .pbody').getBoundingClientRect().height`)), stillClamped: await ev(`document.querySelector('#feed [data-p="${smPost}"] .pbody').classList.contains('clamp')`), focus: await active() }); }

  /* ===================== QA-37 edit, vote change, duplicates, duration, delete/undo ===================== */
  L.push("\n## QA-37");
  await click(`document.querySelector('#feed [data-p="${mine}"] .pmore')`);
  log("own post '…' menu", await ev(`Array.prototype.map.call(document.querySelectorAll('#menu [data-mi]'),function(b){return b.textContent.trim().replace(/\\s+/g,' ')})`));
  await key("Escape");
  const pollPost = await ev(`(document.querySelector('#feed .jvote')||{closest:function(){return null}}).closest('[data-p]')?.getAttribute('data-p')`);
  await click(`document.querySelector('#feed [data-p="${pollPost}"] .jvote')`);
  const afterVote = await ev(`({options:document.querySelectorAll('#feed [data-p="${pollPost}"] .jvote').length,text:document.querySelector('#feed [data-p="${pollPost}"] .poll').textContent.replace(/\\s+/g,' ').slice(0,160),changeCtl:Array.prototype.filter.call(document.querySelectorAll('#feed [data-p="${pollPost}"] .poll button'),function(b){return /change|undo|remove/i.test(b.textContent)}).length})`);
  log("after voting: vote buttons left / change control", afterVote);
  await shot("qa37-poll-after-vote-1366");
  await click(`document.querySelector('#openComp')`);
  await click(`document.querySelector('#types [data-t="Poll"]')`);
  log("poll composer fields", await ev(`({inputs:document.querySelectorAll('#pollBox .popt-in').length,durationField:!!document.querySelector('#pollBox select,#pollBox [type=date],#pollBox [type=number]'),text:document.querySelector('#pollBox').textContent.replace(/\\s+/g,' ').trim().slice(0,120)})`));
  await click(`document.querySelector('#ptext')`); await type("[QA TEST] duplicate options check");
  await click(`document.querySelectorAll('#pollBox .popt-in')[0]`); await type("[QA TEST] Same");
  await click(`document.querySelectorAll('#pollBox .popt-in')[1]`); await type("[QA TEST] Same");
  await shot("qa37-duplicate-options-composer-1366");
  await click(`document.querySelector('#pub')`); await sleep(200);
  log("duplicate options: composer still open", await vis("#compModal"));
  log("duplicate options: focus", await active());
  log("duplicate options: toast", await ev(`(document.querySelector('.toast')||{}).textContent`));
  log("duplicate options: published poll", await ev(`(function(){var a=Array.prototype.filter.call(document.querySelectorAll('#feed article.post'),function(p){return /duplicate options check/.test(p.textContent)});return a[0]?Array.prototype.map.call(a[0].querySelectorAll('.jvote,.popt'),function(o){return o.textContent.trim()}):'not published'})()`));
  if (await vis("#compModal")) await key("Escape");
  await click(`document.querySelector('#feed [data-p="${mine}"] .pmore')`);
  await click(`Array.prototype.filter.call(document.querySelectorAll('#menu [data-mi]'),function(b){return /Delete/.test(b.textContent)})[0]`);
  log("after Delete (no confirmation step?)", await ev(`({dialog:!!document.querySelector('.scrim:not([hidden])'),card:(document.querySelector('#feed .hidp[data-p="${mine}"]')||{}).textContent,focus:document.activeElement.textContent.trim()})`));
  await shot("qa37-delete-undo-card-1366");
  await click(`document.querySelector('#feed .hidp[data-p="${mine}"] .jundo')`);
  log("after Undo: post restored", await ev(`!!document.querySelector('#feed article.post[data-p="${mine}"]')`));

  /* ===================== QA-15 / QA-16 / QA-19 optional capabilities ===================== */
  L.push("\n## QA-15 / QA-16 / QA-19");
  await load();
  log("QA-15 composer post types", await ev(`Array.prototype.map.call(document.querySelectorAll('#types .pill'),function(p){return p.textContent})`));
  log("QA-15 any Recognition/Accomplishment/Patent text in app", await ev(`/recognition|accomplishment|patent/i.test(document.body.innerText)`));
  log("QA-19 feed filter pills", await ev(`Array.prototype.map.call(document.querySelectorAll('#pills .pill'),function(p){return p.textContent})`));
  await click(`document.querySelector('#pills [data-f="events"]')`);
  log("QA-16 Events filter: posts", await ev(`Array.prototype.map.call(document.querySelectorAll('#feed article.post'),function(p){return {cat:(p.querySelector('.pmeta')||{}).textContent.replace(/\\s+/g,' ').slice(-30),rsvp:Array.prototype.filter.call(p.querySelectorAll('button'),function(b){return /rsvp|interested|going|attend|register/i.test(b.textContent)}).length,structured:!!p.querySelector('time,[data-when],.evt,.event')}})`));
  await shot("qa16-events-filter-1366");
  log("QA-16 events rail rows", await ev(`Array.prototype.map.call(document.querySelector('#events').children,function(r){return {tag:r.tagName,text:r.textContent.replace(/\\s+/g,' ').trim().slice(0,60),interactive:!!r.closest('button,a')||!!r.querySelector('button,a')}})`));
  const hb = await ev(`location.hash`); await click(`document.querySelector('#events').firstElementChild`);
  log("QA-16 click first rail row", { hashChanged: (await ev(`location.hash`)) !== hb, modal: await ev(`!!document.querySelector('.scrim:not([hidden])')`), toast: await ev(`(document.querySelector('.toast')||{}).textContent`) });
  await click(`document.querySelector('#openComp')`); await click(`document.querySelector('#types [data-t="Event"]')`);
  log("QA-16 composer with Event type: date/time/place fields", await ev(`document.querySelectorAll('#compModal input[type=date],#compModal input[type=time],#compModal input[type=datetime-local],#compModal [placeholder*=ocation],#compModal [aria-label*=ate]').length`));
  await key("Escape");
  await click(`document.querySelector('#pills [data-f="all"]')`);
  log("QA-19 posts by category in All", await ev(`(function(){var c={};Array.prototype.forEach.call(document.querySelectorAll('#feed article.post .pmeta'),function(m){var k=m.textContent.split('·').pop().trim();c[k]=(c[k]||0)+1});return c})()`));

  /* ===================== QA-14 disclosures ===================== */
  L.push("\n## QA-14");
  log("Inside header prototype note present", await ev(`!!document.querySelector('#v-inside .pnote,#v-inside .protonote')||/prototype/i.test((document.querySelector('#v-inside .ihead,#v-inside header')||{innerText:''}).innerText)`));
  log("Inside header verification copy", await ev(`(function(){var t=document.querySelector('#v-inside').innerText.split('\\n').filter(function(l){return /verif/i.test(l)});return t.slice(0,4)})()`));
  const foot = () => ev(`Array.prototype.filter.call(document.querySelectorAll('.fcopy'),function(f){return !f.closest('[hidden]')&&f.getClientRects().length>0}).map(function(f){return f.textContent.trim()})`);
  log("footer copies visible on Inside at 1366", await foot());
  await openPro("ana"); await click(`document.querySelector('#profModal .jchat')`);
  log("hand-off confirm", await ev(`document.querySelector('#chatModal').innerText.replace(/\\s+/g,' ').slice(0,400)`));
  await click(`document.querySelector('#chatFoot [data-h="go"]')`); await sleep(2600);
  log("hand-off result", await ev(`document.querySelector('#chatModal').innerText.replace(/\\s+/g,' ').slice(0,400)`));
  await key("Escape"); await key("Escape"); await sleep(100);
  await openPro("ana"); await click(`document.querySelector('#profModal .jmsg')`); await sleep(200);
  log("LinkedIn message window note", await ev(`Array.prototype.map.call(document.querySelectorAll('.cv-note'),function(n){return n.textContent+' | visible='+(n.offsetParent!==null)})`));
  await type("[QA TEST] disclosure check"); await key("Enter"); await sleep(300);
  log("after sending a message: toast / last bubble", await ev(`[(document.querySelector('.toast')||{}).textContent,(Array.prototype.slice.call(document.querySelectorAll('#convo .x,#convo .cv-m')).pop()||{}).textContent]`));
  await shot("qa14-message-window-note-1366");
  await load();
  await click(`document.querySelectorAll('#feed article.post')[0].querySelector('[data-a="send"]')`);
  log("share dialog note", await ev(`document.querySelector('#shNote').textContent`));
  await click(`document.querySelector('#shList .shbox')`); await click(`document.querySelector('#shSend')`); await sleep(150);
  log("share result toast", await ev(`(document.querySelector('.toast')||{}).textContent`));
  await go("Messaging"); await click(`document.querySelector('#v-messaging [data-mt]')`);
  log("Messaging page note (thread open)", await ev(`Array.prototype.map.call(document.querySelectorAll('#v-messaging .cv-note'),function(n){return n.textContent+' | visible='+(n.offsetParent!==null)})`));
  await go("Jobs");
  log("Jobs page disclosures", await ev(`(document.querySelector('#v-jobs').innerText.match(/[^\\n]*prototype[^\\n]*/ig)||[]).slice(0,3)`));

  /* ===================== QA-38 mobile targets ===================== */
  for (const [w, h] of [[390, 844], [320, 568]]) {
    L.push(`\n## QA-38 at ${w}x${h}`);
    await size(w, h, true); await load(); await ev(GEO);
    await ev(`window.scrollTo(0,document.querySelector('#pills').getBoundingClientRect().top+scrollY-120)`); await sleep(100);
    log("feed filter pills", await ev(`__geo('#pills .pill')`));
    log("pill gaps / overlaps", await ev(`__gaps('#pills .pill')`));
    log("pill row scrolls sideways", await ev(`(function(p){return {overflowX:getComputedStyle(p).overflowX,scrollW:p.scrollWidth,clientW:p.clientWidth,wraps:p.scrollHeight>40}})(document.querySelector('#pills'))`));
    log("sort control", await ev(`__geo('#sortBtn')`));
    log("search field / Directory button", await ev(`__geo('#fs,#dirBtn,#openComp')`));
    log("header nav items", await ev(`__geo('.gnav .gitem',12)`));
    log("post '…' buttons (first 3)", await ev(`__geo('#feed .pmore',3)`));
    log("post action buttons (first post)", await ev(`__geo('#feed article.post:first-of-type .act',4)`));
    log("'…more' links (first 2)", await ev(`__geo('#feed .seemore',2)`));
    log("topic chips (first 4)", await ev(`__geo('.jtop',4)`));
    await shot(`qa38-pills-sort-${w}x${h}`);
    await click(`document.querySelector('#fs')`); await type("a");
    log("search clear ×", await ev(`__geo('#fclear')`));
    await ev(`(function(){var f=document.querySelector('#fs');f.value='';f.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await click(`document.querySelector('#feed .pmore')`);
    log("post '…' menu items", await ev(`__geo('#menu [data-mi]')`));
    log("menu inside viewport", await ev(`(function(m){var r=m.getBoundingClientRect();return {left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),bottom:Math.round(r.bottom),vw:innerWidth,vh:innerHeight}})(document.querySelector('#menu'))`));
    await shot(`qa38-post-menu-${w}x${h}`);
    await key("Escape");
    await click(`document.querySelector('.gitem[data-nav="Me"]')`);
    log("Me menu items", await ev(`__geo('#menu [data-mi]')`));
    await key("Escape");
    await click(`document.querySelector('#openComp')`);
    log("composer type pills", await ev(`__geo('#types .pill')`));
    log("composer type pill gaps", await ev(`__gaps('#types .pill')`));
    log("composer close / audience / Post", await ev(`__geo('#compModal .xbtn,#compModal .aud-chip,#compModal #aud,#pub')`));
    await shot(`qa38-composer-${w}x${h}`);
    log("composer: Post reachable by scrolling the dialog", await ev(`(function(){var b=document.querySelector('#pub');b.scrollIntoView({block:'center',behavior:'instant'});var r=b.getBoundingClientRect();var h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {y:Math.round(r.top),inView:r.bottom<=innerHeight,hit:!!h&&(h===b||b.contains(h))}})()`));
    await key("Escape");
    await go("Inside");
    log("footer copies visible on Inside", await ev(`Array.prototype.filter.call(document.querySelectorAll('.fcopy'),function(f){return !f.closest('[hidden]')&&f.getClientRects().length>0}).length`));
    await go("Notifications");
    log("notification filter pills", await ev(`__geo('#nfPills .pill')`));
    log("notification '…' buttons (first 3)", await ev(`__geo('#nfList .ibtn',3)`));
  }
} catch (e) { L.push("EXCEPTION :: " + e.stack); }
writeFileSync(out + "/remaining-results.txt", L.join("\n") + "\n");
console.log(L.join("\n")); try { ws?.close(); } catch {} chrome.kill();
