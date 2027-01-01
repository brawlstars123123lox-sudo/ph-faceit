'use strict';
const { app, BrowserWindow, shell, ipcMain, Tray, Menu, nativeImage, session, powerMonitor } = require('electron');
const path = require('path');
const fs = require('fs');
const SITE = 'https://brawlstars123123lox-sudo.github.io/ph-faceit/';
const SCOPE = new URL(SITE).pathname.replace(/[^/]*$/, '');
const ORIGIN = new URL(SITE).origin;
const isWin = process.platform === 'win32';
const isMac = process.platform === 'darwin';
const STORE = path.join(app.getPath('userData'), 'window.json');
const TRAY_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAQUlEQVR4nO3TMQ0AMAgEwUPE0E5ZGf+Ck2DxWvPmJuG+ByGEMMZ4H8x9zb3vD1gRkSJiRUSKiBQRKSJSRKSI6AF/BAZp4wNNvAAAAABJRU5ErkJggg==';
app.setName('PH HUB');
if (isWin) app.setAppUserModelId('ph.hub.desktop');
let win = null, splash = null, tray = null, shown = false, offline = false, cssKey = null;

const BRAND_CSS = `
body.ph-desktop{overscroll-behavior:none}
body.ph-desktop ::-webkit-scrollbar{width:10px;height:10px}
body.ph-desktop ::-webkit-scrollbar-track{background:rgba(255,255,255,.05);border-radius:99px}
body.ph-desktop ::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#cfd8e2,#7c8895);border-radius:99px;border:2px solid transparent;background-clip:padding-box}
body.ph-desktop header,body.ph-desktop #hdr{-webkit-app-region:drag;min-height:44px}
body.ph-desktop header button,body.ph-desktop header a,body.ph-desktop header input,
body.ph-desktop #hdr button,body.ph-desktop #hdr a,body.ph-desktop #hdr input,
body.ph-desktop .hdr-right,body.ph-desktop .hright,body.ph-desktop .balance-chip,body.ph-desktop .chipbal,
body.ph-desktop #acctBtn,body.ph-desktop #acChip{-webkit-app-region:no-drag}
body.ph-win header .hdr-right,body.ph-win header .hright,body.ph-win #hdr .hright{padding-right:136px!important}
body.ph-mac header,body.ph-mac #hdr{padding-left:88px!important}
body.ph-desktop #ilBtn,body.ph-desktop #installBtn{display:none!important}
.ph-mark{background:#05070a!important;color:transparent!important;position:relative;overflow:hidden;border:1px solid rgba(255,255,255,.10)!important}
.ph-mark svg{width:100%;height:100%;display:block}
.ph-mark::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.34) 49%,transparent 58%);transform:translateX(-130%);animation:phSheen 7s ease-in-out infinite}
@keyframes phSheen{0%,74%{transform:translateX(-130%)}90%,100%{transform:translateX(130%)}}
`;

const BRAND_JS = `
(function(){
'use strict';
if(window.__phDesktopBrand)return;window.__phDesktopBrand=1;
var n=0;
function svg(){
  var i='phg'+(++n);
  return '<svg viewBox="0 0 720 720" xmlns="http://www.w3.org/2000/svg" aria-label="PH">'+
  '<defs><linearGradient id="'+i+'" gradientUnits="userSpaceOnUse" x1="110" y1="228" x2="620" y2="500">'+
  '<stop offset="0" stop-color="#fff"/><stop offset=".16" stop-color="#f4f8fc"/><stop offset=".34" stop-color="#ccd6e0"/>'+
  '<stop offset=".46" stop-color="#fff"/><stop offset=".58" stop-color="#a9b5c2"/><stop offset=".74" stop-color="#798593"/>'+
  '<stop offset=".88" stop-color="#9fabb8"/><stop offset="1" stop-color="#e3e9ef"/></linearGradient></defs>'+
  '<g fill="url(#'+i+')">'+
  '<path fill-rule="evenodd" d="M64 274L350 260L402 292L392 340L344 376L254 384L224 424L104 452L176 336L126 316Z M246 296L330 292L352 312L340 338L300 352L250 356L268 320Z"/>'+
  '<path d="M444 234L482 250L410 424L356 498L372 410L340 398L404 262Z"/>'+
  '<path d="M592 234L630 250L566 404L512 448L540 356L562 300Z"/>'+
  '<path d="M396 310L668 316L616 344L392 346Z"/></g></svg>';
}
var SEL='.logo-mark,.lmark,.ac-mark,.gate-mark,.tmark,.il-mark,.ph-mark,.brand-mark,.mark';
function mark(el){ if(!el||el.dataset.phlogo)return; el.dataset.phlogo='1'; el.innerHTML=svg(); el.classList.add('ph-mark'); }
function paint(){
  try{
    document.querySelectorAll(SEL).forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.width>=12&&r.width<=140&&r.height>=12&&r.height<=140)mark(el);
    });
    document.querySelectorAll('div,span,b,i').forEach(function(el){
      if(el.dataset.phlogo||el.childElementCount)return;
      if((el.textContent||'').trim()!=='PH')return;
      var r=el.getBoundingClientRect();
      if(r.width>=14&&r.width<=110&&r.height>=14&&r.height<=110)mark(el);
    });
  }catch(e){}
}
function favicon(){
  try{
    var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="220" fill="#05070a"/>'+
    '<g transform="translate(512 512) scale(1.2) translate(-366 -366)" fill="#e9eff6">'+
    '<path fill-rule="evenodd" d="M64 274L350 260L402 292L392 340L344 376L254 384L224 424L104 452L176 336L126 316Z M246 296L330 292L352 312L340 338L300 352L250 356L268 320Z"/>'+
    '<path d="M444 234L482 250L410 424L356 498L372 410L340 398L404 262Z"/><path d="M592 234L630 250L566 404L512 448L540 356L562 300Z"/>'+
    '<path d="M396 310L668 316L616 344L392 346Z"/></g></svg>';
    var l=document.querySelector('link[rel="icon"]')||document.createElement('link');
    l.rel='icon';l.type='image/svg+xml';l.href='data:image/svg+xml,'+encodeURIComponent(s);
    document.head.appendChild(l);
  }catch(e){}
}
var p=(window.PHDesktop&&window.PHDesktop.platform)||'';
document.body.classList.add('ph-desktop');
if(p==='win32')document.body.classList.add('ph-win');
if(p==='darwin')document.body.classList.add('ph-mac');
favicon();paint();
var q=false;
new MutationObserver(function(){ if(q)return;q=true; requestAnimationFrame(function(){q=false;paint();}); }).observe(document.body,{childList:true,subtree:true});
setInterval(paint,1500);
})();
`;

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
  try { const x = new URL(u); return x.origin === ORIGIN && x.pathname.indexOf(SCOPE) === 0; } catch (e) { return false; }
}
function status(t) { if (splash && !splash.isDestroyed()) splash.webContents.send('ph:status', t); }
async function brand(wc) {
  try {
    if (cssKey) { try { await wc.removeInsertedCSS(cssKey); } catch (e) {} }
    cssKey = await wc.insertCSS(BRAND_CSS);
    await wc.executeJavaScript(BRAND_JS, true);
  } catch (e) {}
}
function reveal() {
  if (shown || !win || win.isDestroyed()) return;
  shown = true;
  setTimeout(function () {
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
  win.loadFile(path.join(__dirname, 'offline.html')).catch(function () {});
  reveal();
}
function createSplash() {
  splash = new BrowserWindow({
    width: 460, height: 540, frame: false, transparent: true, resizable: false, movable: true,
    center: true, alwaysOnTop: true, skipTaskbar: true, hasShadow: true, show: false,
    backgroundColor: '#00000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false }
  });
  splash.loadFile(path.join(__dirname, 'splash.html'));
  splash.once('ready-to-show', function () { if (splash) splash.show(); });
}
function createWindow() {
  const st = state(), b = st.b || {};
  const opts = {
    width: b.width || 1320, height: b.height || 860, x: b.x, y: b.y,
    minWidth: 980, minHeight: 640, show: false, backgroundColor: '#05070a',
    title: 'PH HUB — PLACEHOLDER HUB',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false,
      sandbox: false, spellcheck: false, backgroundThrottling: false
    }
  };
  if (isWin) { opts.titleBarStyle = 'hidden'; opts.titleBarOverlay = { color: '#0a0d12', symbolColor: '#dfe7ef', height: 44 }; }
  else if (isMac) { opts.titleBarStyle = 'hiddenInset'; opts.trafficLightPosition = { x: 16, y: 16 }; }
  win = new BrowserWindow(opts);
  win.webContents.setZoomFactor(st.zoom || 1);
  win.webContents.on('did-finish-load', async function () {
    const u = win.webContents.getURL();
    if (allowed(u)) { offline = false; status('Лига загружена'); await brand(win.webContents); reveal(); }
  });
  win.webContents.on('did-navigate-in-page', function () { if (allowed(win.webContents.getURL())) brand(win.webContents); });
  win.webContents.on('did-fail-load', function (e, code, desc, url, mainFrame) { if (mainFrame && code !== -3) goOffline(); });
  win.webContents.on('render-process-gone', function () { try { win.reload(); } catch (e) {} });
  win.webContents.on('did-start-navigation', function (e, u) { if (allowed(u)) status('Загружаем лигу…'); });
  win.webContents.setWindowOpenHandler(function (d) {
    if (allowed(d.url)) return { action: 'allow' };
    shell.openExternal(d.url).catch(function () {});
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', function (e, url) {
    if (allowed(url) || url.indexOf('file://') === 0) return;
    e.preventDefault(); shell.openExternal(url).catch(function () {});
  });
  win.webContents.on('before-input-event', function (e, i) {
    if (i.type !== 'keyDown') return;
    const k = (i.key || '').toLowerCase();
    const z = function (d) { win.webContents.setZoomFactor(Math.min(2, Math.max(.5, win.webContents.getZoomFactor() + d))); };
    if (k === 'f5' || (i.control && k === 'r')) { win.webContents.reloadIgnoringCache(); e.preventDefault(); }
    else if (k === 'f11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (i.control && (k === '+' || k === '=')) { z(.1); e.preventDefault(); }
    else if (i.control && k === '-') { z(-.1); e.preventDefault(); }
    else if (i.control && k === '0') { win.webContents.setZoomFactor(1); e.preventDefault(); }
    else if (k === 'f12') { win.webContents.toggleDevTools(); e.preventDefault(); }
  });
  let t = null;
  const later = function () { clearTimeout(t); t = setTimeout(save, 400); };
  win.on('resize', later); win.on('move', later); win.on('close', save);
  win.on('closed', function () { win = null; });
  status('Проверяем соединение…');
  win.loadURL(SITE).catch(goOffline);
  setTimeout(reveal, 14000);
}
function makeTray() {
  try {
    const trayFile = path.join(__dirname, 'assets', 'tray.png');
    const img = fs.existsSync(trayFile) ? nativeImage.createFromPath(trayFile) : nativeImage.createFromDataURL(TRAY_PNG);
    tray = new Tray(img);
    tray.setToolTip('PH HUB — лига Placeholder Shooter');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Открыть PH HUB', click: function () { if (win) { win.show(); win.focus(); } } },
      { label: 'Перезагрузить', click: function () { if (win) { offline = false; win.loadURL(SITE); } } },
      { type: 'separator' },
      { label: 'Полный экран', click: function () { if (win) win.setFullScreen(!win.isFullScreen()); } },
      { label: 'Сбросить масштаб', click: function () { if (win) win.webContents.setZoomFactor(1); } },
      { type: 'separator' },
      { label: 'Выход', click: function () { app.quit(); } }
    ]));
    tray.on('click', function () { if (win) { win.isVisible() ? win.focus() : win.show(); } });
  } catch (e) {}
}
ipcMain.on('ph:info', function (e) { e.returnValue = { version: app.getVersion(), platform: process.platform, offline: offline }; });
ipcMain.on('ph:min', function () { if (win) win.minimize(); });
ipcMain.on('ph:max', function () { if (win) { win.isMaximized() ? win.unmaximize() : win.maximize(); } });
ipcMain.on('ph:close', function () { if (win) win.close(); });
ipcMain.on('ph:reload', function () { if (win) { offline = false; win.webContents.reloadIgnoringCache(); } });
ipcMain.on('ph:retry', function () { if (win) { offline = false; status('Переподключение…'); win.loadURL(SITE).catch(goOffline); } });
ipcMain.on('ph:external', function (e, u) { if (typeof u === 'string') shell.openExternal(u).catch(function () {}); });
ipcMain.on('ph:zoom', function (e, d) { if (win) win.webContents.setZoomFactor(Math.min(2, Math.max(.5, win.webContents.getZoomFactor() + Number(d || 0)))); });
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', function () { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
app.whenReady().then(function () {
  session.defaultSession.setPermissionRequestHandler(function (wc, perm, cb) { cb(perm === 'clipboard-sanitized-write'); });
  if (!isMac) Menu.setApplicationMenu(null);
  createSplash();
  createWindow();
  makeTray();
  powerMonitor.on('resume', function () { if (offline && win) win.loadURL(SITE).catch(goOffline); });
});
app.on('before-quit', function () { save(); if (tray) { try { tray.destroy(); } catch (e) {} } });
app.on('window-all-closed', function () { app.quit(); });
