// Minimal headless-Chrome driver over CDP (node --experimental-websocket). Used for UI QA scripts.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const CH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export async function launch(dir, port = 9333) {
  port = port + Math.floor(Math.random() * 500);  // avoid attaching to a stale instance
  const p = spawn(CH, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.find(t => t.type === 'page')) break; } catch (e) {} await new Promise(r => setTimeout(r, 200)); }
  const t = targets.find(t => t.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(); const logs = [];
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
    else if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  });
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  const api = {
    logs, send,
    async size(w, h, mobile = false) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile }); },
    async dark(on) { await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: on ? 'dark' : 'light' }] }); },
    async goto(url) { await send('Page.navigate', { url }); await api.sleep(700); },
    async reload() { await send('Page.reload'); await api.sleep(700); },
    async eval(expr) { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
    async key(code, key, mods = 0) { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key, modifiers: mods, windowsVirtualKeyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : (key === 'Enter' ? 13 : 0) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key, modifiers: mods }); await api.sleep(120); },
    async click(sel, mods = 0) {
      let r = null;
      for (let i = 0; i < 30 && !r; i++) { try { r = await api.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return null; e.scrollIntoView({block:'center'}); const b=e.getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2];})()`); } catch (e) {} if (!r) await api.sleep(100); }
      if (!r) throw new Error('no element ' + sel);
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: r[0], y: r[1], button: 'left', clickCount: 1, modifiers: mods });
      await api.sleep(150);
    },
    async shot(file, full = true) {
      let clip;
      if (full) { const m = await send('Page.getLayoutMetrics'); const c = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 6000), scale: 1 }; }
      const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full, clip });
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    },
    sleep: ms => new Promise(r => setTimeout(r, ms)),
    async close() { try { await send('Browser.close'); } catch (e) {} p.kill(); },
  };
  return api;
}
