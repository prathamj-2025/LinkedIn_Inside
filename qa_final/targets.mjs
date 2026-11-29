// Final verification probe (read-only): touch targets, accessible names and screenshots.
// Drives headless Chrome over the DevTools Protocol against a URL (normally the live Vercel site).
// usage: node targets.mjs <url> <outdir>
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
const load = async () => { await send("Page.navigate", { url }); await sleep(1500); await ev(GEO); };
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

try {
  let targets; for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(100); } }
  ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } });
  await send("Page.enable"); await send("Runtime.enable"); await send("DOM.enable"); await send("Accessibility.enable");
  await size(1366, 768); await load();
  log("source", await ev(`location.href`));
  log("sha1 of served index.html", await ev(`(async function(){var t=await (await fetch(location.origin+'/?n='+Date.now(),{cache:'no-store'})).text();var d=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(t));return Array.from(new Uint8Array(d)).map(function(x){return x.toString(16).padStart(2,'0')}).join('')})()`));

  // ---------- visual review screenshots (desktop) ----------
  L.push("\n## Desktop 1366x768 screenshots and tokens");
  log("tokens", await ev(`(function(){var b=getComputedStyle(document.body),h=getComputedStyle(document.querySelector('.gnav')),c=getComputedStyle(document.querySelector('#v-inside .card'));return {font:b.fontFamily,size:b.fontSize,bodyBg:b.backgroundColor,navH:document.querySelector('.gnav').offsetHeight,navBg:h.backgroundColor,cardRadius:c.borderRadius,cardShadow:c.boxShadow,cardBg:c.backgroundColor}})()`));
  await shot("d1366-inside-top");
  await ev(`window.scrollTo(0,document.querySelector('#feed').getBoundingClientRect().top+scrollY-70)`); await sleep(200); await shot("d1366-inside-feed");
  await tap(`document.querySelector('.gitem[data-nav="Home"]')`); await sleep(300); await shot("d1366-home");
  await tap(`document.querySelector('.gitem[data-nav="My Network"]')`); await sleep(300); await shot("d1366-network");
  await tap(`document.querySelector('.gitem[data-nav="Jobs"]')`); await sleep(300); await shot("d1366-jobs");
  await tap(`document.querySelector('.gitem[data-nav="Messaging"]')`); await sleep(300); await tap(`document.querySelector('#v-messaging [data-mt]')`); await shot("d1366-messaging");
  await tap(`document.querySelector('.gitem[data-nav="Notifications"]')`); await sleep(300); await shot("d1366-notifications");
  await tap(`document.querySelector('.gitem[data-nav="Inside"]')`); await sleep(300);
  await tap(`document.querySelector('#feed .pav')`); await sleep(300); await shot("d1366-profile");
  await key("Escape");
  await tap(`document.querySelector('#openComp')`); await sleep(200); await shot("d1366-composer"); await key("Escape");
  await tap(`document.querySelector('.gitem[data-nav="Me"]')`); await sleep(200); await shot("d1366-me-menu"); await key("Escape");
  // hover / focus states on a pill and a post action
  log("pill states", await ev(`(function(){var p=document.querySelector('#pills .pill:not(.on)'),o=document.querySelector('#pills .pill.on'),s=getComputedStyle(p),so=getComputedStyle(o);return {idle:{bg:s.backgroundColor,border:s.borderColor,color:s.color,font:s.fontSize+'/'+s.fontWeight},selected:{bg:so.backgroundColor,color:so.color}}})()`));
  log("header nav accessible names (1366)", await axNames(".gnav .gitem"));

  // ---------- touch targets ----------
  for (const [w, h, m] of [[320, 568, 1], [390, 844, 1], [768, 1024, 1], [1024, 768, 1]]) {
    L.push(`\n## Touch targets at ${w}x${h} (touch emulation on)`);
    await size(w, h, m); await load();
    log("header icons", fmt(await ev(`__t('.gnav .gitem',12)`)));
    log("header icon min gap (px)", await ev(`__gap('.gnav .gitem')`));
    log("header nav accessible names", await axNames(".gnav .gitem"));
    log("logo / header search", fmt(await ev(`__t('.gnav .logo, #gs',2)`)));
    await ev(`window.scrollTo(0,document.querySelector('#pills').getBoundingClientRect().top+scrollY-120)`); await sleep(150);
    log("feed filter pills", fmt(await ev(`__t('#pills .pill')`)));
    log("pill min gap (px)", await ev(`__gap('#pills .pill')`));
    log("sort", fmt(await ev(`__t('#sortBtn')`)));
    await tap(`document.querySelector('#fs')`); await send("Input.insertText", { text: "a" }); await sleep(150);
    log("search clear ×", fmt(await ev(`__t('#fclear')`)));
    await ev(`(function(){var f=document.querySelector('#fs');f.value='';f.dispatchEvent(new Event('input',{bubbles:true}));f.blur();})()`);
    await ev(`window.scrollTo(0,document.querySelector('#feed article.post').getBoundingClientRect().top+scrollY-80)`); await sleep(150);
    log("first post: avatar, name, …", fmt(await ev(`__t('#feed article.post:first-of-type .pav, #feed article.post:first-of-type .pname, #feed article.post:first-of-type .pmore')`)));
    log("first post: …more, comment count", fmt(await ev(`__t('#feed article.post:first-of-type .seemore, #feed article.post:first-of-type .cmct')`)));
    log("first post: actions", fmt(await ev(`__t('#feed article.post:first-of-type .act')`)));
    await shot(`t${w}-feed`);
    await ev(`(function(){var v=document.querySelector('#feed .jvote');if(v)window.scrollTo(0,v.getBoundingClientRect().top+scrollY-200)})()`); await sleep(150);
    log("poll options", fmt(await ev(`__t('#feed .jvote',4)`)));
    await ev(`window.scrollTo(0,0)`);
    await tap(`document.querySelector('.gitem[data-nav="Me"]')`); await sleep(200);
    log("Me menu rows", fmt(await ev(`__t('#menu .mi, #menu .mvp')`)));
    await shot(`t${w}-me-menu`); await key("Escape");
    await tap(`document.querySelector('#openComp')`); await sleep(200);
    log("composer type pills", fmt(await ev(`__t('#types .pill')`)));
    log("composer close / audience select / Post", fmt(await ev(`__t('#compModal .xbtn, #aud, #pub')`)));
    await key("Escape");
    await tap(`document.querySelector('.gitem[data-nav="Notifications"]')`); await sleep(300);
    log("notification pills", fmt(await ev(`__t('#nfPills .pill')`)));
    log("notification rows / … menus", fmt(await ev(`__t('#nfList .nfgo, #nfList .ibtn',8)`)));
    await tap(`document.querySelector('#nfList .ibtn')`); await sleep(200);
    log("notification menu rows", fmt(await ev(`__t('#menu [data-mi]')`)));
    await shot(`t${w}-notifications-menu`); await key("Escape");
  }
} catch (e) { L.push("EXCEPTION :: " + e.stack); }
writeFileSync(out + "/targets-results.txt", L.join("\n") + "\n"); console.log(L.join("\n")); try { ws?.close(); } catch {} chrome.kill();
