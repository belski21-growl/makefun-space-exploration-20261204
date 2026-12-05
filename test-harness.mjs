import { spawn } from 'node:child_process';

const port = 9333;
const url = 'http://localhost:8822/';
const chrome = spawn('chromium', [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${port}`,
  '--window-size=1920,1080',
  url
], { stdio: ['ignore', 'ignore', 'pipe'] });

let stderr = '';
chrome.stderr.on('data', d => { stderr += d.toString(); });

async function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

async function run() {
  await wait(1800);
  const vres = await fetch(`http://127.0.0.1:${port}/json/list`);
  const list = await vres.json();
  const page = list.find(p => p.type === 'page') || list[0];
  if (!page || !page.webSocketDebuggerUrl) {
    throw new Error('No page debug url found: ' + JSON.stringify(list));
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 1;
  const pending = new Map();
  const errors = [];
  const logs = [];

  ws.onmessage = (evt) => {
    const msg = JSON.parse(evt.data);
    if (msg.method === 'Runtime.consoleAPICalled') {
      logs.push(msg.params.args.map(a => a.value ?? a.description).join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description || ''));
    } else if (msg.id && pending.has(msg.id)) {
      const cb = pending.get(msg.id);
      pending.delete(msg.id);
      cb(msg);
    }
  };

  await new Promise(r => ws.onopen = r);

  function send(method, params = {}) {
    return new Promise(res => {
      const curId = id++;
      pending.set(curId, res);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });
  }

  await send('Runtime.enable');
  await send('Page.enable');
  await wait(1500);

  const evalRes = await send('Runtime.evaluate', {
    expression: 'JSON.stringify({ ready: window.NYX?.state?.ready, hasThree: !!window.NYX?.THREE, sceneChildren: window.NYX?.scene?.children?.map(c=>c.name) })'
  });

  console.log('EVAL RESULT:', evalRes.result?.result?.value ?? evalRes.result);

  console.log('CONSOLE ERRORS:', errors);

  ws.close();
  chrome.kill();
  process.exit(errors.length === 0 ? 0 : 1);
}

run().catch(err => {
  console.error('Harness error:', err);
  chrome.kill();
  process.exit(1);
});
