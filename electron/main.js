const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

let mainWindow;
let backendProcess = null;
let spawnedBackendHere = false;

const isDev = !app.isPackaged;
const BACKEND_PORT = 8000;
const FRONTEND_PORT = 5174;

function checkHealth(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function waitForBackend(retries = 30) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      checkHealth(`http://127.0.0.1:${BACKEND_PORT}/api/health`).then((ok) => {
        if (ok) return resolve();
        if (n <= 0) return reject(new Error('Backend did not start in time'));
        setTimeout(() => attempt(n - 1), 500);
      });
    };
    attempt(retries);
  });
}

async function startBackend() {
  const alreadyRunning = await checkHealth(`http://127.0.0.1:${BACKEND_PORT}/api/health`);
  if (alreadyRunning) {
    console.log(`Backend already running on port ${BACKEND_PORT}.`);
    return;
  }

  if (isDev) {
    // In dev mode, start Python backend from the backend/ directory if not running
    const backendDir = path.join(__dirname, '..', 'backend');
    console.log('Starting Python backend from:', backendDir);
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    
    backendProcess = spawn(pythonCmd, ['run.py'], {
      cwd: backendDir,
      stdio: 'inherit',
      shell: false,
    });
    spawnedBackendHere = true;
    backendProcess.on('error', (err) => {
      console.error('Failed to spawn python backend:', err);
    });
    return waitForBackend(40);
  }

  // Packaged app mode
  const backendBinary = process.platform === 'win32' ? 'winsec-backend.exe' : 'winsec-backend';
  let backendPath = path.join(process.resourcesPath, 'backend', backendBinary);
  if (!fs.existsSync(backendPath)) {
    const fallbackPath = path.join(__dirname, '..', 'backend', 'dist', backendBinary);
    if (fs.existsSync(fallbackPath)) {
      backendPath = fallbackPath;
    }
  }

  backendProcess = spawn(backendPath, [], { stdio: 'ignore' });
  spawnedBackendHere = true;
  backendProcess.on('error', (err) => {
    console.error('Failed to start bundled backend:', err);
  });

  return waitForBackend();
}

function killBackend() {
  if (backendProcess && spawnedBackendHere) {
    try {
      if (process.platform === 'win32' && backendProcess.pid) {
        spawn('taskkill', ['/pid', backendProcess.pid.toString(), '/T', '/F']);
      } else {
        backendProcess.kill();
      }
    } catch (e) {
      console.error('Error killing backend process:', e);
    }
    backendProcess = null;
  }
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#0B0F19',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  Menu.setApplicationMenu(null);

  if (isDev) {
    // Check if Vite dev server is running on 5174 or 5175
    let viteReady = false;
    let targetPort = FRONTEND_PORT;
    for (let i = 0; i < 25; i++) {
      if (await checkHealth(`http://localhost:5174`)) {
        targetPort = 5174;
        viteReady = true;
        break;
      }
      if (await checkHealth(`http://localhost:5175`)) {
        targetPort = 5175;
        viteReady = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 400));
    }

    const distPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
    if (viteReady) {
      mainWindow.loadURL(`http://localhost:${targetPort}`);
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    } else if (fs.existsSync(distPath)) {
      console.log('Vite server not detected, loading prebuilt frontend dist...');
      mainWindow.loadFile(distPath);
    } else {
      mainWindow.loadURL(`http://localhost:${FRONTEND_PORT}`);
    }
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'frontend', 'dist', 'index.html'));
  }

  // Open external links in OS browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(async () => {
  try {
    await startBackend();
  } catch (e) {
    console.error('Backend startup warning:', e);
  }
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  killBackend();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  killBackend();
});
