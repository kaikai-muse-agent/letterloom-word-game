// cdp-play.mjs — headless-Chrome playtest for LETTERLOOM: loads the game,
// collects console errors and exceptions, then plays a whole game for real
// through window.__letterloom (type 3 words, force a full warp, finish the
// cloth) and prints the state after each step. Usage:
//   node tools/cdp-play.mjs [url]
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const CHS = '/home/hatch/.cache/puppeteer/chrome-headless-shell/linux-158.0.8127.88/chrome-headless-shell-linux64/chrome-headless-shell';
const url = process.argv[2] || 'http://localhost:8080/index.html';
const port = 9334;

const chrome = spawn(CHS, ['--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`, '--window-size=1280,720', 'about:blank'], { stdio: 'ignore' });
await sleep(2500);

let targets;
for (let i = 0; i < 20; i++) {
  try {
    targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    break;
  } catch { await sleep(500); }
}
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });

let id = 0;
const pending = new Map();
const errors = [];
const send = (method, params) => new Promise((resolve) => {
  const mid = ++id;
  pending.set(mid, resolve);
  ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
});
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 500));
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) {
    errors.push(m.params.type.toUpperCase() + ': ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
  }
};
await send('Runtime.enable');
await send('Page.enable');
await send('Page.navigate', { url });
await sleep(4000);

const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return { __error: JSON.stringify(r.exceptionDetails).slice(0, 400) };
  return r.result.value;
};

const snap = () => evalJs(`(() => { const g = window.__letterloom; if (!g) return 'NO GAME'; const s = g.state; return { screen: s.screen, score: s.score, woven: s.wovenCount, threads: s.threadsLeft, words: s.words.map(w => w.word + ':+' + w.points), best: s.bestWord + ' +' + s.bestPoints, msg: s.message }; })()`);

const report = {};
report.title = await evalJs('document.title');
report.initial = await snap();
// Start from the how-to screen: press Enter to begin.
await evalJs(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); return 1; })()`);
report.afterEnter = await snap();
// Type three words through the real keyboard path.
for (const w of ['STAR', 'LOOM', 'WEAVE']) {
  const r = await evalJs(`window.__letterloom.typeWord('${w}')`);
  report['typed_' + w] = r;
}
report.after3 = await snap();
// A bad word must be rejected and cost no thread. 'SOT' has a real path
// (S-O-T across the top-left) but is not in the loom's word book.
const bad = await evalJs(`window.__letterloom.typeWord('SOT')`);
report.badWord = { returned: bad, state: await snap() };
// Finish the cloth: PLANET, HERBS, STARE, LOOMS. The keyboard's greedy path
// for PLANET takes A(2,2), so one square — A(3,2) — is still open afterwards;
// LANE weaves it in and closes the cloth.
for (const w of ['PLANET', 'HERBS', 'STARE', 'LOOMS', 'LANE']) {
  await evalJs(`window.__letterloom.typeWord('${w}')`);
}
report.afterFinish = await snap();
report.errors = errors;
console.log(JSON.stringify(report, null, 2));
ws.close();
chrome.kill();
process.exit(errors.length ? 1 : 0);
