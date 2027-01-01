/* PLACEHOLDER HUB · service worker · офлайн-оболочка и быстрый запуск */
'use strict';
var VERSION = 'ph-hub-v1';
var SHELL = VERSION + '-shell';
var ASSETS = VERSION + '-assets';
var SHELL_URLS = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

var OFFLINE = '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">' +
'<meta name="viewport" content="width=device-width,initial-scale=1">' +
'<title>PH HUB · нет сети</title><style>' +
'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;' +
'font-family:Inter,-apple-system,Segoe UI,sans-serif;color:#f3f5f8;background:#07080a;' +
'background-image:radial-gradient(60% 45% at 20% -10%,rgba(255,122,31,.16),transparent 60%),' +
'radial-gradient(50% 40% at 90% 100%,rgba(34,211,238,.10),transparent 60%);padding:24px;text-align:center}' +
'.b{max-width:380px}.m{width:64px;height:64px;border-radius:18px;margin:0 auto 18px;' +
'background:linear-gradient(150deg,#ffb066,#e04000);display:flex;align-items:center;justify-content:center;' +
'font-weight:900;font-size:22px;color:#0a0c0f;box-shadow:0 0 40px rgba(255,122,31,.35)}' +
'h1{font-size:21px;margin:0 0 10px;letter-spacing:-.02em}p{font-size:13.5px;color:#a6aeb9;line-height:1.6;margin:0 0 20px}' +
'button{padding:13px 22px;border-radius:12px;border:0;font:700 14px Inter,sans-serif;color:#fff;cursor:pointer;' +
'background:linear-gradient(135deg,#ff8a3d,#e04000);box-shadow:0 6px 22px rgba(255,122,31,.3)}' +
'</style></head><body><div class="b"><div class="m">PH</div>' +
'<h1>Нет подключения</h1><p>Лига PLACEHOLDER HUB не смогла связаться с сетью. Проверь интернет и попробуй снова — твои данные в безопасности.</p>' +
'<button onclick="location.reload()">Повторить</button></div></body></html>';

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(SHELL).then(function (c) {
      return Promise.all(SHELL_URLS.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== SHELL && k !== ASSETS) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  if (e.data === 'CLEAR_CACHE') {
    e.waitUntil(caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) { return caches.delete(k); }));
    }));
  }
});

function isLive(url) {
  return /supabase\.(co|in)/.test(url.hostname) ||
         /\.supabase\./.test(url.hostname) ||
         /telegram\.org/.test(url.hostname) ||
         /realtime|websocket/i.test(url.pathname);
}

function isStatic(url) {
  return /\.(css|js|svg|png|jpg|jpeg|webp|woff2?|ttf|ico|json|webmanifest)(\?|$)/i.test(url.pathname) ||
         /fonts\.googleapis|fonts\.gstatic|cdnjs|jsdelivr|unpkg/.test(url.hostname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (isLive(url)) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(SHELL).then(function (c) { c.put('./index.html', copy); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (hit) {
          return hit || caches.match('./').then(function (root) {
            return root || new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          });
        });
      })
    );
    return;
  }

  if (isStatic(url)) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(ASSETS).then(function (c) { c.put(req, copy); }).catch(function () {});
          }
          return res;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
  }
});
