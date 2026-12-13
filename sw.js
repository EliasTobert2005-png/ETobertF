/* Sparblick · Offlinebetrieb
   Beim Ändern einer Datei die VERSION hochzählen – nur dann holt der
   Browser den Dienst neu und legt den Zwischenspeicher frisch an. */
'use strict';
var VERSION = 'sparblick-1';

var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/theme-early.js',
  './js/core.js',
  './js/calc.js',
  './js/ui.js',
  './js/view-overview.js',
  './js/view-budget.js',
  './js/view-goals.js',
  './js/view-planner.js',
  './js/view-daily.js',
  './js/view-daily2.js',
  './js/view-weight.js',
  './js/view-pies.js',
  './js/crypto.js',
  './js/install.js',
  './js/app.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    /* reload umgeht den normalen Browserzwischenspeicher */
    return Promise.all(SHELL.map(function (u) {
      return fetch(new Request(u, { cache: 'reload' }))
        .then(function (r) { if (r.ok) return c.put(u, r); })
        .catch(function () {});
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { return k === VERSION ? null : caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  /* Seitenaufruf: erst das Netz, damit eine neue Fassung sofort ankommt */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) {
        var copy = r.clone();
        caches.open(VERSION).then(function (c) { c.put('./index.html', copy); });
        return r;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) {
          return r || new Response('Sparblick ist offline und noch nicht gespeichert.',
            { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
        });
      })
    );
    return;
  }

  /* Alles andere: aus dem Speicher ausliefern und im Hintergrund auffrischen */
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (r) {
      if (r && r.ok) { var copy = r.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
      return r;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});

self.addEventListener('message', function (e) {
  if (e.data === 'jetzt-wechseln') self.skipWaiting();
});
