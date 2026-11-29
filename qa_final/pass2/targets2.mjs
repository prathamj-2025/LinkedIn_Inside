// Final verification probe (read-only): touch targets, accessible names and screenshots.
// Drives headless Chrome over the DevTools Protocol against a URL (normally the live Vercel site).
// usage: node targets.mjs <url> <outdir>
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
const url = process.argv[2], out = process.argv[3]; // fresh page load for every load(); a hash routes
mkdirSync(out + "/screenshots", { recursive: true });
const port = 9500 + Math.floor(Math.random() * 300);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", `--remote-debugging-port=${port}`,
   `--user-data-dir=${process.env.QA_PROFILE}`, "--window-size=1366,768", "about:blank"], { stdio: "ignore" });
let ws, id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) return "EXC:" + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
const L = []; const log = (k, v) => L.push(k + " :: " + (typeof v === "string" ? v : JSON.stringify(v)));
const KEYS = { Tab: 9, Enter: 13, Escape: 27 };
const key = async (k) => { const b = { key: k, code: k, windowsVirtualKeyCode: KEYS[k] };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...b }); if (k === "Enter") await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...b });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...b }); await sleep(60); };
const tap = async (expr) => { const r = await ev(`(function(){var e=${expr};if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});var b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()`);
  if (!r || typeof r === "string") return false;
  for (const t of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, x: r.x, y: r.y, button: "left", clickCount: 1 });
  await sleep(150); return true; };
const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${out}/screenshots/${name}.png`, Buffer.from(r.result.data, "base64")); };
const size = async (w, h, mobile) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: !!mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: !!mobile }); };
const load = async (hash = "") => { await send("Page.navigate", { url: "about:blank" }); await sleep(150); await send("Page.navigate", { url: url + hash }); await sleep(1400); await ev(GEO); };
// Effective hit area = how far from the centre a tap still lands on this control (pseudo-element extensions count).
// "covered" = share of a 5x5 grid inside the control's own box that resolves to some other control (overlap).
const GEO = `window.__t=function(sel,lim){var IA='button,a,input,select,textarea,[role=button],[tabindex]:not([tabindex="-1"])';
 return Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function(e){return !e.closest('[hidden]')&&e.getClientRects().length}).slice(0,lim||40).map(function(e){
  var r=e.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2; if(cy<0||cy>innerHeight||cx<0||cx>innerWidth) return null;
  var on=function(x,y){var h=document.elementFromPoint(x,y);return !!h&&(h===e||e.contains(h));};
  var u=0,d=0,l=0,rt=0;while(u<40&&on(cx,cy-u-1))u++;while(d<40&&on(cx,cy+d+1))d++;while(l<300&&on(cx-l-1,cy))l++;while(rt<300&&on(cx+rt+1,cy))rt++;
  var bad=0,tot=0;for(var i=0;i<5;i++)for(var j=0;j<5;j++){var x=r.left+r.width*(i+.5)/5,y=r.top+r.height*(j+.5)/5;if(x<0||y<0||x>innerWidth||y>innerHeight)continue;tot++;var h=document.elementFromPoint(x,y);var t=h&&h.closest(IA);if(t&&t!==e&&!e.contains(t)&&!t.contains(e))bad++;}
  return {t:(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,26),w:Math.round(r.width),h:Math.round(r.height),hitW:l+rt+1,hitH:u+d+1,covered:tot?Math.round(100*bad/tot)+'%':'n/a'};}).filter(Boolean);};
window.__gap=function(sel){var a=Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function(e){return !e.closest('[hidden]')&&e.getClientRects().length}).map(function(e){return e.getBoundingClientRect()});
 var m=1e9;for(var i=0;i<a.length;i++)for(var j=i+1;j<a.length;j++){var p=a[i],q=a[j];var dx=Math.max(0,Math.max(p.left,q.left)-Math.min(p.right,q.right)),dy=Math.max(0,Math.max(p.top,q.top)-Math.min(p.bottom,q.bottom));m=Math.min(m,Math.max(dx,dy));}return m===1e9?null:Math.round(m);};`;
const fmt = (a) => Array.isArray(a) ? a.map(x => `${x.t} ${x.w}x${x.h}→hit ${x.hitW}x${x.hitH}${x.covered !== "0%" ? " covered " + x.covered : ""}`).join(" | ") : a;
const axNames = async (sel) => { const doc = await send("DOM.getDocument", { depth: 0 }); const q = await send("DOM.querySelectorAll", { nodeId: doc.result.root.nodeId, selector: sel });
  const names = []; for (const n of q.result.nodeIds) { const ax = await send("Accessibility.getPartialAXTree", { nodeId: n, fetchRelatives: false });
    const node = ax.result?.nodes?.[0]; names.push(node?.name?.value ?? "(none)"); } return names; };


const typeT = async (t) => { await send("Input.insertText", { text: t }); await sleep(200); };
const active = () => ev(`(function(){var a=document.activeElement;return a?(a.id?'#'+a.id:a.tagName.toLowerCase()+'.'+String(a.className).split(' ').join('.'))+' "'+((a.getAttribute('aria-label')||a.textContent||'').trim().slice(0,30))+'"':null})()`);
const openPro = async (who) => { await ev(`(function(){var b=document.createElement('button');b.className='opro';b.setAttribute('data-per','${who}');b.id='qaOpen';b.style.cssText='position:fixed;left:0;top:200px;z-index:999';b.textContent='qa';document.body.appendChild(b)})()`);
  await tap(`document.querySelector('#qaOpen')`); await ev(`document.querySelector('#qaOpen')&&document.querySelector('#qaOpen').remove()`); await sleep(200); };
// separators drawn by ::before: a segment that starts a line must have its separator clipped
const SEP = `(function(){var bad=[],segs=0;Array.prototype.forEach.call(document.querySelectorAll('#feed .pmeta.mwrap'),function(m){var box=m.getBoundingClientRect(),prev=null;
  Array.prototype.forEach.call(m.querySelectorAll('.mseg'),function(s){segs++;var r=s.getBoundingClientRect(),starts=!prev||r.top>=prev.bottom-1;
    var sepVisible=r.left-0.5>box.left; /* the 13px separator box is inside the segment's left edge */
    if(starts&&sepVisible&&prev) bad.push(m.closest('[data-p]').getAttribute('data-p')+':visible-leading');
    if(!starts&&!sepVisible) bad.push(m.closest('[data-p]').getAttribute('data-p')+':missing-mid');
    if(r.right>box.right+1) bad.push(m.closest('[data-p]').getAttribute('data-p')+':clipped-right'); prev=r;});});return {segments:segs,problems:bad};})()`;
const show = (k, a) => log(k, fmt(a));

try {
  let targets; for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(100); } }
  ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } });
  await send("Page.enable"); await send("Runtime.enable"); await send("DOM.enable"); await send("Accessibility.enable");
  log("target", url);
  for (const [w, h, m] of [[320, 568, 1], [390, 844, 1], [768, 1024, 1], [1024, 768, 1], [1366, 768, 0], [1440, 900, 0]]) {
    L.push(`\n## ${w}x${h} ${m ? "(touch emulation)" : "(mouse)"}`);
    await size(w, h, m); await load();
    log("media: any-pointer:coarse / max-width:480", await ev(`[matchMedia('(any-pointer:coarse)').matches, matchMedia('(max-width:480px)').matches]`));
    log("doc width", await ev(`[document.documentElement.scrollWidth, innerWidth]`));
    show("header", await ev(`__t('.gnav .logo, .gnav .gitem',12)`));
    log("header min gap", await ev(`__gap('.gnav .logo, .gnav .gitem')`));
    log("header accessible names", await axNames(".gnav .gitem"));
    await shot(`w${w}-inside-top`);
    // search entry point (narrow) — real keyboard flow
    if (await ev(`!!document.querySelector('#gsBtn')&&!!document.querySelector('#gsBtn').getClientRects().length`)) {
      await tap(`document.querySelector('#gsBtn')`);
      log("search: open -> expanded / focus / overlay box / nav hidden", [await ev(`document.querySelector('#gsBtn').getAttribute('aria-expanded')`), await active(),
        await ev(`(function(){var r=document.querySelector('.gsearch').getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]})()`),
        await ev(`getComputedStyle(document.querySelector('.gnav-right')).visibility`)]);
      await typeT("payments");
      log("search: Inside results after typing", await ev(`[document.querySelector('#fs').value, (document.querySelector('#feed .ppl h2')||{}).textContent, (document.querySelector('#feed .rcount')||{}).textContent]`));
      show("search: overlay input + close", await ev(`__t('#gs, #gsClose')`));
      await shot(`w${w}-search-open`);
      await key("Escape");
      log("search: Escape -> expanded / focus / query kept", [await ev(`document.querySelector('#gsBtn').getAttribute('aria-expanded')`), await active(), await ev(`document.querySelector('#fs').value`)]);
      await key("Enter"); await sleep(150);
      log("search: Enter on magnifier reopens / focus", [await ev(`document.querySelector('#gsBtn').getAttribute('aria-expanded')`), await active()]);
      await ev(`(function(){var g=document.querySelector('#gs');g.value='';g.dispatchEvent(new Event('input',{bubbles:true}))})()`);
      await tap(`document.querySelector('#gsClose')`);
      log("search: Close button -> focus", await active());
      await load("#network"); await tap(`document.querySelector('#gsBtn')`); await typeT("dashboard"); await sleep(300);
      log("search from Network -> route / Home results", [await ev(`location.hash`), await ev(`document.querySelectorAll('#homeFeed article.post').length`), await ev(`(document.querySelector('#hBar h2')||{}).textContent`), await active()]);
      await shot(`w${w}-search-home`);
      await key("Escape"); await load();
    }
    // feed controls
    await ev(`window.scrollTo(0,document.querySelector('#pills').getBoundingClientRect().top+scrollY-120)`); await sleep(150);
    show("feed pills", await ev(`__t('#pills .pill')`)); log("pill min gap", await ev(`__gap('#pills .pill')`));
    show("sort", await ev(`__t('#sortBtn')`));
    await tap(`document.querySelector('#fs')`); await typeT("a");
    show("search clear", await ev(`__t('#fclear')`));
    await ev(`(function(){var f=document.querySelector('#fs');f.value='';f.dispatchEvent(new Event('input',{bubbles:true}));f.blur();})()`);
    await ev(`window.scrollTo(0,document.querySelector('#feed article.post').getBoundingClientRect().top+scrollY-80)`); await sleep(150);
    show("post 1: avatar, name, …", await ev(`__t('#feed article.post:first-of-type .pav, #feed article.post:first-of-type .pname, #feed article.post:first-of-type .pmore')`));
    show("post 1: …more, comment count, actions", await ev(`__t('#feed article.post:first-of-type .seemore, #feed article.post:first-of-type .cmct, #feed article.post:first-of-type .act')`));
    log("metadata separators", await ev(SEP));
    await shot(`w${w}-feed`);
    await ev(`(function(){var v=document.querySelector('#feed .jvote');if(v)window.scrollTo(0,v.getBoundingClientRect().top+scrollY-200)})()`); await sleep(150);
    show("poll options", await ev(`__t('#feed .jvote',4)`)); log("poll option gap", await ev(`__gap('#feed .jvote')`));
    await shot(`w${w}-poll`);
    // Me menu
    await ev(`window.scrollTo(0,0)`); await tap(`document.querySelector('.gitem[data-nav="Me"]')`); await sleep(200);
    show("Me menu", await ev(`__t('#menu .mi, #menu .mvp')`)); await shot(`w${w}-me-menu`); await key("Escape");
    log("Me menu Escape -> focus", await active());
    // composer
    await tap(`document.querySelector('#openComp')`); await sleep(200);
    show("composer types", await ev(`__t('#types .pill')`));
    show("composer close/select", await ev(`__t('#compModal .xbtn, #aud')`));
    await ev(`(function(){var p=document.querySelector('#pub');p.scrollIntoView({block:'center'})})()`); await sleep(100);
    show("composer Post", await ev(`__t('#pub')`)); await shot(`w${w}-composer`); await key("Escape");
    // profile buttons
    await openPro("ana"); show("profile Ana buttons", await ev(`__t('#profModal .pbtns > button')`)); log("profile button gap", await ev(`__gap('#profModal .pbtns > button')`));
    show("profile close", await ev(`__t('#profModal .xbtn')`)); await shot(`w${w}-profile-ana`); await key("Escape");
    await openPro("fatima"); await shot(`w${w}-profile-fatima`); await key("Escape");
    // notifications
    await tap(`document.querySelector('.gitem[data-nav="Notifications"]')`); await sleep(300);
    show("notification pills", await ev(`__t('#nfPills .pill')`));
    show("notification … menus", await ev(`__t('#nfList .ibtn',4)`));
    show("notification rows (hit capped at 81 tall)", await ev(`__t('#nfList .nfgo',2)`));
    await tap(`document.querySelector('#nfList .ibtn')`); await sleep(200);
    show("notification menu rows", await ev(`__t('#menu .mi')`)); await shot(`w${w}-notification-menu`); await key("Escape");
    log("notification menu Escape -> focus", await active());
    // Home: shortcuts row
    await tap(`document.querySelector('.gitem[data-nav="Home"]')`); await sleep(300);
    show("home shortcuts", await ev(`__t('#v-home .ctype')`));
    await tap(`document.querySelectorAll('#v-home .ctype')[0]`); await sleep(200); await shot(`w${w}-home-video`); await key("Escape");
  }
} catch (e) { L.push("EXCEPTION :: " + e.stack); }
writeFileSync(out + "/targets-results.txt", L.join("\n") + "\n"); console.log(L.join("\n")); try { ws?.close(); } catch {} chrome.kill();
