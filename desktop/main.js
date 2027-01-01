'use strict';
const { app, BrowserWindow, shell, ipcMain, Tray, Menu, nativeImage, session, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');

const SITE = 'https://brawlstars123123lox-sudo.github.io/ph-faceit/';
const SCOPE = new URL(SITE).pathname.replace(/[^/]*$/, '');
const ORIGIN = new URL(SITE).origin;
const isWin = process.platform === 'win32';
const isMac = process.platform === 'darwin';
const ICO = path.join(__dirname, 'assets', 'icon.ico');
const PNG = path.join(__dirname, 'assets', 'icon.png');
const TRAY = path.join(__dirname, 'assets', 'tray.png');
const STORE = path.join(app.getPath('userData'), 'window.json');

app.setName('PH HUB');
if (isWin) app.setAppUserModelId('ph.hub.desktop');

let win = null, splash = null, tray = null, shown = false, offline = false, cssKey = null;
const CSS = fs.readFileSync(path.join(__dirname, 'inject', 'brand.css'), 'utf8');
const JS = fs.readFileSync(path.join(__dirname, 'inject', 'brand.js'), 'utf8');

function state() { try { return JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch (e) { return {}; } }
function save() {
  if (!win || win.isDestroyed()) return;
  try {
    fs.writeFileSync(STORE, JSON.stringify({
      b: win.getNormalBounds ? win.getNormalBounds() : win.getBounds(),
      max: win.isMaximized(), zoom: win.webContents.getZoomFactor()
    }));
  } catch (e) {}
}
function allowed(u) {
  try { const x = new URL(u); return x.origin === ORIGIN && x.pathname.startsWith(SCOPE); } catch (e) { return false; }
}
function status(t) { if (splash && !splash.isDestroyed()) splash.webContents.send('ph:status', t); }

async function brand(wc) {
  try {
    if (cssKey) { try { await wc.removeInsertedCSS(cssKey); } catch (e) {} }
    cssKey = await wc.insertCSS(CSS);
    await wc.executeJavaScript(JS, true);
  } catch (e) {}
}

function reveal() {
  if (shown || !win || win.isDestroyed()) return;
  shown = true;
  setTimeout(() => {
    if (splash && !splash.isDestroyed()) splash.close();
    splash = null;
    if (!win || win.isDestroyed()) return;
    if (state().max) win.maximize();
    win.show(); win.focus();
  }, 480);
}

function goOffline() {
  offline = true;
  if (!win || win.isDestroyed()) return;
  win.loadFile(path.join(__dirname, 'offline.html')).catch(() => {});
  reveal();
}

function createSplash() {
  splash = new BrowserWindow({
    width: 460, height: 540, frame: false, transparent: true, resizable: false, movable: true,
    center: true, alwaysOnTop: true, skipTaskbar: true, hasShadow: true, show: false,
    backgroundColor: '#00000000', icon: isWin ? ICO : PNG,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false }
  });
  splash.loadFile(path.join(__dirname, 'splash.html'));
  splash.once('ready-to-show', () => splash && splash.show());
}

function createWindow() {
  const st = state(), b = st.b || {};
  const opts = {
    width: b.width || 1320, height: b.height || 860, x: b.x, y: b.y,
    minWidth: 980, minHeight: 640, show: false, backgroundColor: '#05070a',
    icon: isWin ? ICO : PNG, title: 'PH HUB — PLACEHOLDER HUB',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false,
      sandbox: false, spellcheck: false, backgroundThrottling: false
    }
  };
  if (isWin) { opts.titleBarStyle = 'hidden'; opts.titleBarOverlay = { color: '#0a0d12', symbolColor: '#dfe7ef', height: 44 }; }
  else if (isMac) { opts.titleBarStyle = 'hiddenInset'; opts.trafficLightPosition = { x: 16, y: 16 }; }

  win = new BrowserWindow(opts);
  win.webContents.setZoomFactor(st.zoom || 1);

  win.webContents.on('did-finish-load', async () => {
    const u = win.webContents.getURL();
    if (allowed(u)) { offline = false; status('Лига загружена'); await brand(win.webContents); reveal(); }
  });
  win.webContents.on('did-navigate-in-page', () => { if (allowed(win.webContents.getURL())) brand(win.webContents); });
  win.webContents.on('did-fail-load', (e, code, desc, url, main_) => { if (main_ && code !== -3) goOffline(); });
  win.webContents.on('render-process-gone', () => { try { win.reload(); } catch (e) {} });
  win.webContents.on('did-start-navigation', (_e, u) => { if (allowed(u)) status('Загружаем лигу…'); });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (allowed(url)) return { action: 'allow' };
    shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (allowed(url) || url.startsWith('file://')) return;
    e.preventDefault(); shell.openExternal(url).catch(() => {});
  });

  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    const k = (i.key || '').toLowerCase();
    const z = d => win.webContents.setZoomFactor(Math.min(2, Math.max(.5, win.webContents.getZoomFactor() + d)));
    if (k === 'f5' || (i.control && k === 'r')) { win.webContents.reloadIgnoringCache(); e.preventDefault(); }
    else if (k === 'f11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (i.control && (k === '+' || k === '=')) { z(.1); e.preventDefault(); }
    else if (i.control && k === '-') { z(-.1); e.preventDefault(); }
    else if (i.control && k === '0') { win.webContents.setZoomFactor(1); e.preventDefault(); }
    else if (k === 'f12') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });

  let t = null;
  const later = () => { clearTimeout(t); t = setTimeout(save, 400); };
  win.on('resize', later); win.on('move', later);
  win.on('close', save);
  win.on('closed', () => { win = null; });

  status('Проверяем соединение…');
  win.loadURL(SITE).catch(goOffline);
  setTimeout(reveal, 14000);
}

function makeTray() {
  try {
    const img = nativeImage.createFromPath(isWin ? ICO : TRAY);
    tray = new Tray(isWin ? img.resize({ width: 16, height: 16 }) : img.resize({ width: 18, height: 18 }));
    tray.setToolTip('PH HUB — лига Placeholder Shooter');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Открыть PH HUB', click: () => { if (win) { win.show(); win.focus(); } } },
      { label: 'Перезагрузить', click: () => { if (win) { offline = false; win.loadURL(SITE); } } },
      { type: 'separator' },
      { label: 'Полноэкранный режим', click: () => { if (win) win.setFullScreen(!win.isFullScreen()); } },
      { label: 'Сбросить масштаб', click: () => { if (win) win.webContents.setZoomFactor(1); } },
      { type: 'separator' },
      { label: 'Выход', click: () => app.quit() }
    ]));
    tray.on('click', () => { if (win) { win.isVisible() ? win.focus() : win.show(); } });
  } catch (e) {}
}

ipcMain.on('ph:info', e => { e.returnValue = { version: app.getVersion(), platform: process.platform, offline }; });
ipcMain.on('ph:min', () => win && win.minimize());
ipcMain.on('ph:max', () => { if (win) win.isMaximized() ? win.unmaximize() : win.maximize(); });
ipcMain.on('ph:close', () => win && win.close());
ipcMain.on('ph:reload', () => { if (win) { offline = false; win.webContents.reloadIgnoringCache(); } });
ipcMain.on('ph:retry', () => { if (win) { offline = false; status('Переподключение…'); win.loadURL(SITE).catch(goOffline); } });
ipcMain.on('ph:external', (_e, u) => { if (typeof u === 'string') shell.openExternal(u).catch(() => {}); });
ipcMain.on('ph:zoom', (_e, d) => { if (win) win.webContents.setZoomFactor(Math.min(2, Math.max(.5, win.webContents.getZoomFactor() + Number(d || 0)))); });

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'clipboard-sanitized-write'));
  if (!isMac) Menu.setApplicationMenu(null);
  createSplash();
  createWindow();
  makeTray();
  powerMonitor.on('resume', () => { if (offline && win) win.loadURL(SITE).catch(goOffline); });
});

app.on('before-quit', () => { save(); if (tray) { try { tray.destroy(); } catch (e) {} } });
app.on('window-all-closed', () => app.quit());
