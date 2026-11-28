// Real keyboard test via Chrome DevTools Protocol: trusted Tab / Enter / Space key events.
// usage: node keys.mjs <file.html> [reduced]
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
const file = process.argv[2], reduced = process.argv[3] === "reduced";
const dir = new URL(".", import.meta.url).pathname;
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${port}`,
   `--user-data-dir=${dir}chprof-cdp`, "--window-size=1366,768", "about:blank"], { stdio: "ignore" });
let ws, id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
const key = async (k, shift) => {
  const code = { Tab: 9, Enter: 13, " ": 32 }[k];
  const base = { key: k, code: k === " " ? "Space" : k, windowsVirtualKeyCode: code, modifiers: shift ? 8 : 0 };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base });
  if (k === " ") await send("Input.dispatchKeyEvent", { type: "char", text: " ", ...base });
  if (k === "Enter") await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...base });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...base }); await sleep(30);
};
const R = []; const ok = (n, c, d) => R.push(`${c ? "PASS" : "FAIL"} ${n}${c ? "" : " :: " + d}`);
try {
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(100); } }
  const page = targets.find(t => t.type === "page");
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  ws.addEventListener("message", m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } });
  await send("Page.enable"); await send("Runtime.enable");
  if (reduced) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: "file://" + file }); await sleep(1200);
  const active = () => ev(`(function(a){return a?(a.closest('.scrim')?'IN:'+a.closest('.scrim').id:'OUT')+' '+a.tagName+(a.id?'#'+a.id:'')+'.'+String(a.className).slice(0,20):'none'})(document.activeElement)`);

  // QA-27: real Tab x40 and Shift+Tab x40 inside the composer dialog
  await ev(`document.querySelector('#openComp').focus()`); await key("Enter"); await sleep(100);
  ok("composer opened by keyboard", (await ev(`!document.querySelector('#compModal').hidden`)), "not open");
  let escaped = [];
  for (let i = 0; i < 40; i++) { await key("Tab"); const a = await active(); if (!a.startsWith("IN:compModal")) escaped.push(a); }
  for (let i = 0; i < 40; i++) { await key("Tab", true); const a = await active(); if (!a.startsWith("IN:compModal")) escaped.push(a); }
  ok("QA-27 real Tab/Shift+Tab (80 presses) never leave the composer", !escaped.length, escaped.slice(0, 3).join(" | "));
  await ev(`document.querySelector('#compModal [data-close]').click()`);
  // stacked dialogs: profile -> Google Chat hand-off
  await ev(`(function(){var b=document.createElement('button');b.className='opro';b.setAttribute('data-per','ana');document.body.appendChild(b);b.click();b.remove();document.querySelector('#profModal .jchat').focus();})()`);
  await key("Enter"); await sleep(100);
  escaped = [];
  for (let i = 0; i < 20; i++) { await key("Tab"); const a = await active(); if (!a.startsWith("IN:chatModal")) escaped.push(a); }
  ok("QA-27 Tab stays in the top dialog when two are stacked", !escaped.length, escaped.slice(0, 3).join(" | "));
  await ev(`document.querySelector('#chatModal [data-close]').click(); document.querySelector('#profModal [data-close]').click();`);
  ok("background interactive again after closing", await ev(`!document.querySelector('.gnav').inert && document.body.style.overflow===''`), "still inert");

  // QA-28: keyboard Like / Save / vote keep focus on a visible control in the same post
  const same = (pid) => ev(`(function(a){return !!a && a!==document.body && a.offsetParent!==null && !!a.closest('[data-p="${pid}"]')})(document.activeElement)`);
  const pid = await ev(`document.querySelectorAll('#feed article.post')[2].getAttribute('data-p')`);
  await ev(`document.querySelector('#feed [data-p="${pid}"] [data-a="like"]').focus()`); await key(" ");
  ok("QA-28 Space on Like keeps focus", await same(pid), await active());
  await key("Enter"); // unlike
  await ev(`document.querySelector('#feed [data-p="${pid}"] [data-a="save"]').focus()`); await key("Enter");
  ok("QA-28 Enter on Save keeps focus", await same(pid), await active()); await key("Enter");
  const vid = await ev(`(document.querySelector('#feed .jvote')||{closest:()=>null}).closest('[data-p]')?.getAttribute('data-p')`);
  if (vid) { await ev(`document.querySelector('#feed [data-p="${vid}"] .jvote').focus()`); await key("Enter");
    ok("QA-28 Enter on a poll option keeps focus", await same(vid), await active()); }
  const cid = await ev(`document.querySelectorAll('#feed article.post')[4].getAttribute('data-p')`);
  await ev(`document.querySelector('#feed [data-p="${cid}"] .pacts [data-a="comment"]').focus()`); await key("Enter");
  await send("Input.insertText", { text: "[QA TEST] keyboard comment" }); await key("Enter"); await sleep(50);
  ok("QA-28 Enter posts comment and keeps focus in the input", await ev(`document.activeElement.matches('[data-p="${cid}"] .cform input') && document.activeElement.value===''`), await active());

  // QA-31: reduced motion (only meaningful in the reduced run)
  if (reduced) {
    ok("QA-31 reduced motion: no highlight animation", await ev(`(function(){var d=document.createElement('div');d.className='flash';document.body.appendChild(d);var a=getComputedStyle(d).animationName;d.remove();return a==='none'})()`), "animation runs");
    ok("QA-31 reduced motion: scroll-behavior auto", await ev(`getComputedStyle(document.documentElement).scrollBehavior==='auto'`), "smooth");
  }
} catch (e) { R.push("FAIL exception :: " + e.message); }
console.log(R.join("\n")); try { ws?.close(); } catch {} chrome.kill();
