#!/usr/bin/env node
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const ROOT = __dirname;
const BACKEND_DIR = path.join(ROOT, 'backend');
const FRONTEND_DIR = path.join(ROOT, 'frontend');
const ELECTRON_DIR = path.join(ROOT, 'electron');

const processes = [];
let isShuttingDown = false;

function checkUrl(url, timeoutMs = 1000) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function waitUrl(url, name, maxRetries = 40, delayMs = 500) {
  return new Promise((resolve, reject) => {
    let retries = 0;
    const interval = setInterval(async () => {
      if (isShuttingDown) {
        clearInterval(interval);
        return reject(new Error('Cancelled by shutdown'));
      }
      const ok = await checkUrl(url);
      if (ok) {
        clearInterval(interval);
        console.log(`\x1b[32m[${name}] Ready at ${url}\x1b[0m`);
        return resolve();
      }
      retries++;
      if (retries >= maxRetries) {
        clearInterval(interval);
        return reject(new Error(`[${name}] Timed out waiting for ${url}`));
      }
    }, delayMs);
  });
}

function logLine(prefix, color, data) {
  const lines = data.toString().split(/\r?\n/);
  for (const line of lines) {
    if (line.trim()) {
      console.log(`\x1b[${color}m[${prefix}]\x1b[0m ${line}`);
    }
  }
}

function runProc(name, cmd, args, cwd, color = '36') {
  console.log(`\x1b[${color}m[${name}] Starting: ${cmd} ${args.join(' ')}\x1b[0m`);
  const isWin = process.platform === 'win32';
  const proc = spawn(cmd, args, {
    cwd,
    shell: isWin,
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  proc.stdout.on('data', (d) => logLine(name, color, d));
  proc.stderr.on('data', (d) => logLine(name, '31', d));

  proc.on('error', (err) => {
    console.error(`\x1b[31m[${name}] Error:\x1b[0m`, err);
  });

  proc.on('close', (code) => {
    console.log(`\x1b[${color}m[${name}] Exited with code ${code}\x1b[0m`);
    if (name === 'electron' && !isShuttingDown) {
      cleanup();
    }
  });

  processes.push(proc);
  return proc;
}

function cleanup() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log('\n\x1b[33mShutting down all processes...\x1b[0m');

  for (const proc of processes) {
    if (!proc || proc.killed) continue;
    try {
      if (process.platform === 'win32' && proc.pid) {
        spawn('taskkill', ['/pid', proc.pid.toString(), '/T', '/F']);
      } else {
        proc.kill('SIGTERM');
      }
    } catch (e) {
      // ignore
    }
  }

  setTimeout(() => process.exit(0), 1000);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);

async function start() {
  console.log('\x1b[1m\x1b[35m=== Windows Security Audit Pro Launch Sequence ===\x1b[0m');

  // 1. Check if backend already running, else start it
  const backendRunning = await checkUrl('http://127.0.0.1:8000/api/health');
  if (backendRunning) {
    console.log('\x1b[32m[backend] Already running on port 8000.\x1b[0m');
  } else {
    runProc('backend', 'python', ['run.py'], BACKEND_DIR, '34');
    try {
      await waitUrl('http://127.0.0.1:8000/api/health', 'backend', 50);
    } catch (e) {
      console.error(e.message);
    }
  }

  // 2. Start frontend (Vite)
  runProc('frontend', 'npm', ['run', 'dev'], FRONTEND_DIR, '32');
  try {
    for (let i = 0; i < 40; i++) {
      if (await checkUrl('http://localhost:5174') || await checkUrl('http://localhost:5175')) {
        console.log('\x1b[32m[frontend] Vite dev server ready.\x1b[0m');
        break;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  } catch (e) {
    console.error(e.message);
  }

  // 3. Start Electron
  console.log('\x1b[35m[electron] Launching Electron window...\x1b[0m');
  runProc('electron', 'npm', ['start'], ELECTRON_DIR, '35');
}

start().catch((err) => {
  console.error('\x1b[31mStartup failed:\x1b[0m', err);
  cleanup();
});
