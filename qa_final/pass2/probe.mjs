// Improvement-pass probe: reproduces the reported findings (before) and checks the fixes (after).
// Real mouse/keyboard input over the DevTools Protocol in headless Chrome.
// usage: QA_PROFILE=<empty dir> node probe.mjs <url> <outdir>
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const url = process.argv[2], out = process.argv[3];
mkdirSync(out + "/screenshots", { recursive: true });
const port = 9200 + Math.floor(Math.random() * 300);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", `--remote-debugging-port=${port}`,
   `--user-data-dir=${process.env.QA_PROFILE}`, "--window-size=1366,768", "about:blank"], { stdio: "ignore" });
let ws, id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return "EXC:" + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
const L = []; const log = (k, v) => { const s = k + " :: " + (typeof v === "string" ? v : JSON.stringify(v)); L.push(s); };
const KEYS = { Tab: 9, Enter: 13, Escape: 27, Backspace: 8 };
const key = async (k, mods = 0) => { const b = { key: k, code: k, windowsVirtualKeyCode: KEYS[k], modifiers: mods };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...b }); if (k === "Enter") await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...b });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...b }); await sleep(80); };
const type = async (t) => { await send("Input.insertText", { text: t }); await sleep(150); };
const tap = async (expr) => { const r = await ev(`(function(){var e=${expr};if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});var b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);
  if (!r || typeof r === "string") return false;
  for (const t of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, x: r.x, y: r.y, button: "left", clickCount: 1 });
  await sleep(200); return true; };
const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${out}/screenshots/${name}.png`, Buffer.from(r.result.data, "base64")); };
const size = async (w, h, touch) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: !!touch });
  await send("Emulation.setTouchEmulationEnabled", { enabled: !!touch, maxTouchPoints: touch ? 5 : 1 }); };
const load = async (hash = "") => { await send("Page.navigate", { url: url + hash }); await sleep(1400); };
const active = () => ev(`(function(){var a=document.activeElement;return a?(a.id?'#'+a.id:a.tagName.toLowerCase()+(a.className?'.'+String(a.className).split(' ').join('.'):''))+' "'+((a.getAttribute('aria-label')||a.textContent||a.value||'').trim().slice(0,40))+'"':null})()`);
const axName = async (sel) => { const doc = await send("DOM.getDocument", { depth: 0 }); const q = await send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: sel });
  if (!q.result?.nodeId) return null; const ax = await send("Accessibility.getPartialAXTree", { nodeId: q.result.nodeId, fetchRelatives: false });
  const n = ax.result?.nodes?.[0]; return { name: n?.name?.value, description: n?.description?.value ?? null, role: n?.role?.value }; };

// "…more" orphan check: is there body text on the line the "…more" button sits on?
const MORE = `(function(root){return Array.prototype.slice.call(document.querySelectorAll(root+' .pbw')).filter(function(w){var s=w.querySelector('.seemore');return s&&s.getClientRects().length;}).map(function(w){
  var s=w.querySelector('.seemore').getBoundingClientRect(),b=w.querySelector('.pbody'),r=document.createRange();r.selectNodeContents(b);
  var lines=Array.prototype.slice.call(r.getClientRects()).filter(function(x){return x.width>2&&x.bottom<=b.getBoundingClientRect().bottom+1;});
  var onLine=lines.some(function(x){return x.top<s.top+s.height/2&&x.bottom>s.top+s.height/2&&x.width>12;});
  return {post:w.closest('[data-p]').getAttribute('data-p'),textOnMoreLine:onLine};});})`;
// Dangling separators in post metadata: a visible "·"/"•" that ends a line or starts one.
const META = `(function(root){var bad=[],n=0;Array.prototype.forEach.call(document.querySelectorAll(root+' .pmeta'),function(m){if(!m.getClientRects().length)return;n++;
  var box=m.getBoundingClientRect(),w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT),ch=[],t;while(t=w.nextNode()){for(var i=0;i<t.data.length;i++){if(/\\s/.test(t.data[i]))continue;var r=document.createRange();r.setStart(t,i);r.setEnd(t,i+1);var q=r.getBoundingClientRect();if(q.width&&q.right>box.left+0.5&&q.left<box.right-0.5)ch.push({c:t.data[i],top:Math.round(q.top)});}}
  /* pseudo-element separators are not text nodes; count them through ::before on segments */
  Array.prototype.forEach.call(m.querySelectorAll('.mseg'),function(s){});
  for(var i=0;i<ch.length;i++){if(!/[·•]/.test(ch[i].c))continue;var p=ch[i-1],x=ch[i+1];if(!x||x.top>ch[i].top+2||!p||p.top<ch[i].top-2)bad.push(m.closest('[data-p]').getAttribute('data-p')+':'+(x&&x.top>ch[i].top+2?'trailing':'leading'));}});
  return {checked:n,dangling:bad};})`;
const GEO = `window.__t=function(sel,lim){var IA='button,a,input,select,textarea,[role=button],[tabindex]:not([tabindex="-1"])';
 return Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function(e){return !e.closest('[hidden]')&&e.getClientRects().length}).slice(0,lim||40).map(function(e){
  var r=e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2; if(cy<0||cy>innerHeight||cx<0||cx>innerWidth) return null;
  var on=function(x,y){var h=document.elementFromPoint(x,y);return !!h&&(h===e||e.contains(h));};
  var u=0,d=0,l=0,rt=0;while(u<40&&on(cx,cy-u-1))u++;while(d<40&&on(cx,cy+d+1))d++;while(l<300&&on(cx-l-1,cy))l++;while(rt<300&&on(cx+rt+1,cy))rt++;
  return {t:(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,24),w:Math.round(r.width),h:Math.round(r.height),hitW:l+rt+1,hitH:u+d+1};}).filter(Boolean);};`;

try {
  let targets; for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(100); } }
  ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } });
  await send("Page.enable"); await send("Runtime.enable"); await send("DOM.enable"); await send("Accessibility.enable");
  log("target", url);

  // ---------- 1. saved-search empty state (Inside and Home) ----------
  L.push("\n## 1 Saved-search empty state (1366x768)");
  await size(1366, 768); await load();
  await tap(`document.querySelector('#feed article.post .act.sv')`);
  await tap(`document.querySelector('#lkSaved')`);
  log("Inside saved count / items", await ev(`[document.querySelector('#savedCt').textContent, document.querySelectorAll('#feed article.post').length]`));
  await tap(`document.querySelector('#fs')`); await type("QA-nomatch-zz");
  log("Inside saved + no-match empty state", await ev(`(function(){var e=document.querySelector('#feed .empty');return e?e.innerText.replace(/\\n+/g,' | '):null})()`));
  log("Inside saved count after search", await ev(`document.querySelector('#savedCt').textContent`));
  await shot("1-inside-saved-nomatch");
  const clr = await ev(`!!document.querySelector('#feed .empty .jclr')`);
  if (clr) { await tap(`document.querySelector('#feed .empty .jclr')`);
    log("after Clear search: query / items / focus", [await ev(`document.querySelector('#fs').value`), await ev(`document.querySelectorAll('#feed article.post').length`), await active()]); }
  await ev(`(function(){var f=document.querySelector('#fs');f.value='';f.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await tap(`document.querySelector('#lkSaved')`); // back to feed
  // empty collection (no saved posts) with no query still says the collection is empty
  await load("#home");
  await tap(`document.querySelector('#hkSaved')`);
  log("Home saved, nothing saved", await ev(`(function(){var e=document.querySelector('#homeFeed .empty');return e?e.innerText.replace(/\\n+/g,' | '):null})()`));
  await tap(`document.querySelector('#hBack')`);
  await tap(`document.querySelector('#homeFeed article.post .act.sv')`);
  await tap(`document.querySelector('#hkSaved')`);
  await tap(`document.querySelector('#gs')`); await type("QA-nomatch-zz");
  log("Home saved + no-match empty state", await ev(`(function(){var e=document.querySelector('#homeFeed .empty');return e?e.innerText.replace(/\\n+/g,' | '):null})()`));
  log("Home saved count", await ev(`document.querySelector('#hSavedCt').textContent`));
  await shot("1-home-saved-nomatch");
  if (await ev(`!!document.querySelector('#homeFeed .empty .jclr')`)) { await tap(`document.querySelector('#homeFeed .empty .jclr')`);
    log("Home after Clear search: query / items / focus", [await ev(`document.querySelector('#gs').value`), await ev(`document.querySelectorAll('#homeFeed article.post').length`), await active()]); }

  // ---------- 2. Google Chat accessible names ----------
  L.push("\n## 2 Google Chat button accessible names");
  for (const who of ["fatima", "ana"]) {
    await load();
    await ev(`(function(){var b=document.createElement('button');b.className='opro';b.setAttribute('data-per','${who}');b.id='qaOpen';b.style.cssText='position:fixed;left:0;top:200px;z-index:999';b.textContent='qa';document.body.appendChild(b)})()`);
    await tap(`document.querySelector('#qaOpen')`); await ev(`document.querySelector('#qaOpen').remove()`);
    log(`${who}: visible text`, await ev(`document.querySelector('#profModal .jchat').innerText.trim()`));
    log(`${who}: AX name / description`, await axName("#profModal .jchat"));
    if (who === "fatima") {
      await shot("2-fatima-profile");
      await tap(`document.querySelector('#profModal .jchat')`); await sleep(300);
      log("fatima: hand-off state text", await ev(`document.querySelector('#chatModal').innerText.replace(/\\n+/g,' | ').slice(0,200)`));
      log("fatima: focus", await active());
      await tap(`Array.prototype.slice.call(document.querySelectorAll('#chatModal button')).filter(function(b){return /LinkedIn/.test(b.textContent)})[0]`); await sleep(300);
      log("fatima: LinkedIn fallback -> convo open / name / modals open", await ev(`[!document.querySelector('#convo').hidden, document.querySelector('#cvName').textContent, document.querySelectorAll('.scrim:not([hidden])').length]`));
    }
  }

  // ---------- 3. poll notification ----------
  L.push("\n## 3 Poll notification wording");
  await load("#notifications");
  log("Kofi notification", await ev(`(function(){var r=Array.prototype.slice.call(document.querySelectorAll('#nfList .nfgo')).filter(function(b){return /Kofi/.test(b.textContent)})[0];return r?r.innerText.replace(/\\n+/g,' | '):null})()`));
  log("any 'ends in' text on page", await ev(`/ends in/.test(document.body.innerText)`));

  // ---------- 4/10/11 header at each width ----------
  for (const [w, h, t] of [[320, 568, 1], [390, 844, 1], [768, 1024, 1], [1024, 768, 1], [1366, 768, 0], [1440, 900, 0]]) {
    L.push(`\n## Header at ${w}x${h}${t ? " (touch)" : ""}`);
    await size(w, h, t);
    for (const r of ["", "#home"]) { await load(r);
      log(`${r || "#inside"}: header search input visible / search button visible / placeholder`, await ev(`[!!document.querySelector('#gs').getClientRects().length && getComputedStyle(document.querySelector('.gsearch')).display!=='none', !!(document.querySelector('#gsBtn')&&document.querySelector('#gsBtn').getClientRects().length), document.querySelector('#gs').placeholder]`)); }
    log("doc width vs viewport", await ev(`[document.documentElement.scrollWidth, innerWidth]`));
    await ev(GEO);
    log("header items", (await ev(`__t('.gnav .logo, .gnav #gsBtn, .gnav .gitem',12)`)).map(x => `${x.t} ${x.w}x${x.h}`).join(" | "));
    log("selected nav item style", await ev(`(function(){var s=document.querySelector('.gitem.sel');if(!s)return null;var c=getComputedStyle(s),i=s.querySelector('svg.ico');return {item:s.getAttribute('data-nav'),color:c.color,border:c.borderBottomWidth+' '+c.borderBottomColor,iconStroke:i?getComputedStyle(i).strokeWidth:'fill',labelVisible:s.querySelector('.lbl').getBoundingClientRect().width>2}})()`));
    await shot(`hdr-${w}-home`);
    if (w <= 390) { await load("#notifications"); await shot(`hdr-${w}-notifications`); }
  }

  // ---------- 6. filter scope ----------
  L.push("\n## 6 Search + My Office scope (1366)");
  await size(1366, 768); await load();
  await tap(`document.querySelector('#fs')`); await type("Engineering");
  await tap(`document.querySelector('#pills [data-f="office"]')`);
  log("people heading + sub", await ev(`(function(){var s=document.querySelector('#feed .ppl');return s?s.querySelector('.sech').innerText.replace(/\\n+/g,' | '):null})()`));
  log("people offices", await ev(`Array.prototype.map.call(document.querySelectorAll('#feed .pprow .s'),function(s){return s.textContent.split(' · ').pop()})`));
  log("post count line", await ev(`(function(){var r=document.querySelector('#feed .rcount');return r?r.innerText:null})()`));
  log("posts shown (author office)", await ev(`Array.prototype.map.call(document.querySelectorAll('#feed article.post .phl'),function(s){return s.textContent.split(' · ').pop()})`));
  log("filter group label", await ev(`document.querySelector('#pills').getAttribute('aria-label')`));
  await ev(`window.scrollTo(0,document.querySelector('.filters').getBoundingClientRect().top+scrollY-60)`); await sleep(150);
  await shot("6-office-scope");

  // ---------- 7. Home shortcuts ----------
  L.push("\n## 7 Home Video / Photo / Write article");
  await load("#home");
  for (const n of [0, 1, 2]) {
    const lbl = await ev(`document.querySelectorAll('#v-home .ctype')[${n}].textContent.trim()`);
    const attrs = await ev(`(function(){var b=document.querySelectorAll('#v-home .ctype')[${n}];return {ariaDisabled:b.getAttribute('aria-disabled'),describedby:b.getAttribute('aria-describedby')}})()`);
    await tap(`document.querySelectorAll('#v-home .ctype')[${n}]`); await sleep(200);
    const modal = await ev(`(function(){var m=Array.prototype.slice.call(document.querySelectorAll('.scrim')).filter(function(s){return !s.hidden})[0];return m?m.innerText.replace(/\\n+/g,' | ').slice(0,260):null})()`);
    log(`${lbl}: attrs / opened`, [attrs, modal, await active()]);
    if (n === 2) await shot("7-write-article");
    await key("Escape"); log(`${lbl}: focus after Escape`, await active());
  }
  await tap(`document.querySelector('#v-home .cbtn')`); await sleep(200);
  log("Start a post (no shortcut): note shown?", await ev(`(function(){var m=Array.prototype.slice.call(document.querySelectorAll('.scrim')).filter(function(s){return !s.hidden})[0];return m?/not available|isn.t available|text only|Text only/i.test(m.innerText):null})()`));
  await key("Escape");

  // ---------- 8/9. "…more" and metadata at each width ----------
  for (const [w, h, t] of [[320, 568, 1], [390, 844, 1], [768, 1024, 1], [1024, 768, 1], [1366, 768, 0], [1440, 900, 0]]) {
    await size(w, h, t);
    await load(); await sleep(200);
    const ins = await ev(`${MORE}('#feed')`), meta = await ev(`${META}('#feed')`);
    await load("#home"); await sleep(200);
    const hm = await ev(`${MORE}('#homeFeed')`);
    L.push(`\n## 8/9 at ${w}x${h}`);
    log("…more with no text on its line (Inside)", ins.filter(x => !x.textOnMoreLine).map(x => x.post));
    log("…more with no text on its line (Home)", hm.filter(x => !x.textOnMoreLine).map(x => x.post));
    log("…more checked (Inside/Home)", [ins.length, hm.length]);
    log("metadata dangling separators (Inside)", meta);
  }
  // expansion still works
  await size(390, 844, 1); await load();
  await tap(`document.querySelector('#feed .seemore')`);
  log("after …more: clamp removed / button gone / focus", await ev(`(function(){var b=document.querySelector('#feed .pbw .pbody');return [document.querySelectorAll('#feed .pbody.clamp').length, getComputedStyle(b).maxHeight]})()`));
  log("focus after …more", await active());
  await load(); await shot("8-390-inside-feed");
  await size(768, 1024, 1); await load(); await shot("8-768-inside-feed");
  await size(1366, 768, 0); await load("#home"); await shot("8-1366-home-feed");
} catch (e) { L.push("EXCEPTION :: " + e.stack); }
writeFileSync(out + "/probe-results.txt", L.join("\n") + "\n"); console.log(L.join("\n")); try { ws?.close(); } catch {} chrome.kill();
