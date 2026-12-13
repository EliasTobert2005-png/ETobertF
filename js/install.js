/* Sparblick · Als App nutzen und offline arbeiten */
(function (w) {
'use strict';
var SB = w.SB, E = SB.esc;

SB.pwa = {
  sw: 'aus',        /* aus | laeuft | neu | geht-nicht */
  prompt: null,     /* gemerkte Einladung des Browsers */
  err: ''
};

/* Läuft die App schon vom Startbildschirm? */
SB.standalone = function () {
  try {
    return !!(w.navigator.standalone ||
      (w.matchMedia && w.matchMedia('(display-mode: standalone)').matches) ||
      (w.matchMedia && w.matchMedia('(display-mode: minimal-ui)').matches));
  } catch (e) { return false; }
};
function isIOS() {
  var ua = w.navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && w.navigator.maxTouchPoints > 1);   /* iPad meldet sich als Mac */
}

/* ---------- Offlinedienst anmelden ---------- */
SB.initPWA = function () {
  if (w.location.protocol !== 'http:' && w.location.protocol !== 'https:') {
    SB.pwa.sw = 'geht-nicht';
    SB.pwa.err = 'Die Seite liegt als Datei auf dem Gerät. Offlinebetrieb und Installation brauchen einen Webserver.';
    return;
  }
  if (!('serviceWorker' in w.navigator)) {
    SB.pwa.sw = 'geht-nicht';
    SB.pwa.err = 'Dieser Browser kennt keinen Offlinedienst.';
    return;
  }
  w.navigator.serviceWorker.register('sw.js').then(function (reg) {
    SB.pwa.sw = w.navigator.serviceWorker.controller ? 'laeuft' : 'wird-eingerichtet';
    if (reg.waiting) { SB.pwa.sw = 'neu'; SB.render(); }
    reg.addEventListener('updatefound', function () {
      var sw = reg.installing;
      if (!sw) return;
      sw.addEventListener('statechange', function () {
        if (sw.state !== 'installed') return;
        if (w.navigator.serviceWorker.controller) {
          SB.pwa.sw = 'neu';
          SB.toast('Neue Fassung bereit – beim nächsten Start aktiv', 'ok');
        } else {
          SB.pwa.sw = 'laeuft';
          SB.toast('Sparblick ist jetzt offline nutzbar', 'ok');
        }
        SB.render();
      });
    });
    if (!w.navigator.serviceWorker.controller) {
      w.navigator.serviceWorker.ready.then(function () { SB.pwa.sw = 'laeuft'; SB.render(); });
    }
  }).catch(function (e) {
    SB.pwa.sw = 'geht-nicht';
    SB.pwa.err = String(e && e.message || e);
  });

  w.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    SB.pwa.prompt = e;
    SB.render();
  });
  w.addEventListener('appinstalled', function () {
    SB.pwa.prompt = null;
    SB.toast('Sparblick ist installiert', 'ok');
    SB.render();
  });
};

/* ---------- Karte im Planer ---------- */
SB.installCard = function () {
  var p = SB.pwa, h = '<h2>Als App nutzen</h2>';
  var standalone = SB.standalone();

  h += '<p class="sub">Sparblick lässt sich auf den Startbildschirm legen: eigenes Symbol, ' +
    'Vollbild ohne Adressleiste, und nach dem ersten Laden auch ohne Netz.</p>';

  var stand = standalone
    ? SB.tag('läuft als App', 'g')
    : '<span class="mut">läuft im Browser</span>';
  var off = p.sw === 'laeuft' ? SB.tag('gespeichert', 'g')
    : p.sw === 'neu' ? SB.tag('neue Fassung bereit', 'w')
    : p.sw === 'wird-eingerichtet' ? '<span class="mut">wird eingerichtet …</span>'
    : '<span class="mut">nein</span>';

  h += SB.row('Darstellung', stand) + SB.row('Offline nutzbar', off);

  if (p.sw === 'neu') {
    h += SB.note('Eine neuere Fassung liegt bereit. Beim nächsten vollständigen Start ist sie aktiv – ' +
      'oder du wechselst jetzt.', 'i') +
      '<div class="btns">' + SB.btn('Jetzt wechseln', 'pwaReload', { cls: 'btn-p' }) + '</div>';
  }

  if (standalone) {
    h += SB.note('Du nutzt Sparblick bereits als App.', 'g');
  } else if (p.sw === 'geht-nicht') {
    h += SB.note(E(p.err) + ' Leg die Dateien auf einen Webserver oder starte den kleinen ' +
      'Server aus der Anleitung, dann klappt beides.', 'w');
  } else if (p.prompt) {
    h += '<div class="btns">' + SB.btn('Auf dem Gerät installieren', 'pwaInstall', { cls: 'btn-p' }) + '</div>';
  } else if (isIOS()) {
    h += SB.note('<b>iPhone und iPad:</b> unten auf das Teilen-Symbol tippen, dann ' +
      '<b>„Zum Home-Bildschirm“</b>. Danach startet Sparblick wie eine eigene App.', 'i');
  } else {
    h += SB.note('In Chrome oder Edge: Menü → <b>Installieren</b>. In Safari am Mac: ' +
      '<b>Ablage → Zum Dock hinzufügen</b>. Firefox am Rechner kann das nicht.', 'i');
  }

  h += '<p class="tiny">Auch als App bleiben alle Daten im Speicher dieses Geräts. ' +
    'Die Sicherung von Hand ersetzt das nicht – wird die App gelöscht, sind die Daten weg.</p>';
  return SB.card(h);
};

SB.actions['pwaInstall'] = function () {
  var e = SB.pwa.prompt;
  if (!e) { SB.toast('Dieser Browser bietet gerade keine Installation an', 'bad'); return; }
  SB.pwa.prompt = null;
  e.prompt();
  e.userChoice.then(function (r) {
    if (r && r.outcome === 'accepted') SB.toast('Sparblick wird installiert', 'ok');
    else SB.toast('Installation abgebrochen', 'bad');
    SB.render();
  }).catch(function () { SB.render(); });
};

SB.actions['pwaReload'] = function () {
  SB.confirm('Jetzt auf die neue Fassung wechseln?',
    'Sparblick lädt neu. Gespeicherte Daten bleiben erhalten, der Rückgängig-Verlauf dieser Sitzung nicht.',
    function () {
      try {
        if (w.navigator.serviceWorker && w.navigator.serviceWorker.getRegistration) {
          w.navigator.serviceWorker.getRegistration().then(function (reg) {
            if (reg && reg.waiting) reg.waiting.postMessage('jetzt-wechseln');
            setTimeout(function () { w.location.reload(); }, 120);
          });
          return;
        }
      } catch (e) {}
      w.location.reload();
    });
};
})(window);
