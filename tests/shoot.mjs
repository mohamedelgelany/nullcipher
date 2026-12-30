/* تشغيل Chrome عبر CDP: لقطات شاشة + تسجيل أخطاء الكونسول + تنفيذ خطوات تفاعل */
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const PORT = 9333 + Math.floor(Math.random() * 300);
const args = process.argv.slice(2);
const opts = { url: 'file:///downloads/crypto-site/index.html#home', out: '/tmp/shot.png', width: 1280, height: 900, full: '1', wait: 1400, script: '', mobile: '0' };
for (const a of args) {
  const m = a.match(/^--([a-z]+)=(.*)$/s);
  if (m) opts[m[1]] = m[2];
}
const chrome = spawn('google-chrome', [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  '--remote-debugging-port=' + PORT, '--window-size=' + opts.width + ',' + opts.height,
  '--allow-file-access-from-files', 'about:blank'
], { stdio: ['ignore', 'ignore', 'pipe'] });
chrome.stderr.on('data', () => {});

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function waitDevtools() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + PORT + '/json/version');
      if (r.ok) return await r.json();
    } catch (e) {}
    await sleep(200);
  }
  throw new Error('devtools not up');
}

const errors = [];
let scriptResult = null;
let ws, nextId = 1;
const pending = new Map();
function send(method, params) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params: params || {} }));
  return new Promise((res, rej) => pending.set(id, { res, rej }));
}

(async () => {
  await waitDevtools();
  const target = await (await fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank', { method: 'PUT' })).json();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id); pending.delete(msg.id);
      msg.error ? p.rej(new Error(JSON.stringify(msg.error))) : p.res(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push('EXCEPTION: ' + (d.exception && d.exception.description || d.text));
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push('CONSOLE: ' + msg.params.args.map(a => a.value || a.description || '').join(' '));
    } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push('LOG: ' + msg.params.entry.text);
    }
  });

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: Number(opts.width), height: Number(opts.height), deviceScaleFactor: 1, mobile: opts.mobile === '1'
  });
  await send('Page.navigate', { url: opts.url });
  await sleep(Number(opts.wait));
  if (opts.script) {
    const r = await send('Runtime.evaluate', { expression: opts.script, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) errors.push('SCRIPT: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description));
    else scriptResult = r.result && r.result.value;
    await sleep(900);
  }
  if (opts.full === '1') {
    const m = await send('Page.getLayoutMetrics');
    const h = Math.min(7000, Math.ceil(m.cssContentSize.height));
    await send('Emulation.setDeviceMetricsOverride', { width: Number(opts.width), height: h, deviceScaleFactor: 1, mobile: opts.mobile === '1' });
    await sleep(500);
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(opts.out, Buffer.from(shot.data, 'base64'));
  console.log(JSON.stringify({ out: opts.out, errors, scriptResult }, null, 1));
  ws.close();
  chrome.kill('SIGKILL');
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); chrome.kill('SIGKILL'); process.exit(1); });
