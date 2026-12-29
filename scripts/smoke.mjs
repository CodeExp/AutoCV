// Starts the packaged application and checks that its interface is displayed.
// Usage: node scripts/smoke.mjs <path of the executable> [arguments]
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const port = 9333;
const [executable, ...args] = process.argv.slice(2);
if (!executable) throw new Error('Missing path of the executable');

const profile = mkdtempSync(path.join(tmpdir(), 'autocv-smoke-'));
const app = spawn(executable, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, ...args], {
  stdio: 'inherit',
});
let stopped;
app.on('error', (error) => (stopped = error.message));
app.on('exit', (code, signal) => (stopped ??= `exit code ${code ?? signal}`));

/** Evaluates an expression in the page, through the Chrome DevTools Protocol. */
function evaluate(url, expression) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.onopen = () => socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression } }));
    socket.onerror = () => reject(new Error('DevTools connection failed'));
    socket.onclose = () => reject(new Error('DevTools connection closed'));
    socket.onmessage = ({ data }) => {
      resolve(JSON.parse(data).result?.result?.value);
      socket.close();
    };
  });
}

async function isDisplayed() {
  try {
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const page = pages.find(({ type }) => type === 'page');
    return await evaluate(
      page.webSocketDebuggerUrl,
      `document.querySelector('#root')?.childElementCount > 0 && typeof window.desktop === 'object'`,
    );
  } catch {
    return false; // Not ready yet.
  }
}

let displayed = false;
const deadline = Date.now() + 60_000;
while (!displayed && !stopped && Date.now() < deadline) {
  await sleep(500);
  displayed = await isDisplayed();
}
app.kill();
console.log(displayed ? 'The interface is displayed.' : `The interface is not displayed (${stopped ?? 'timeout'}).`);
process.exit(displayed ? 0 : 1);
