/* Sparblick · Verschlüsselte Sicherung
   AES-GCM mit 256 Bit, der Schlüssel kommt über PBKDF2 aus dem Passwort.
   Alles passiert im Browser; das Passwort wird nirgends gespeichert. */
(function (w) {
'use strict';
var SB = w.SB, E = SB.esc;

var KRYPT = 'sparblick-crypt-1';
var ITER = 310000;          /* nach heutiger Empfehlung für PBKDF2-SHA256 */
var MIN = 8;

/* crypto.subtle gibt es nur in einem sicheren Umfeld: https oder localhost.
   Als Datei geöffnet fehlt es – dann bleibt nur die Sicherung im Klartext. */
SB.cryptoOk = function () {
  try { return !!(w.crypto && w.crypto.subtle && w.crypto.subtle.deriveKey && w.isSecureContext); }
  catch (e) { return false; }
};

function b64(buf) {
  var b = new Uint8Array(buf), s = '';
  for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return w.btoa(s);
}
function unb64(str) {
  var s = w.atob(String(str)), b = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}

function key(pass, salt) {
  var enc = new TextEncoder();
  return w.crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
    .then(function (base) {
      return w.crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
}

SB.encryptBackup = function (text, pass) {
  var salt = w.crypto.getRandomValues(new Uint8Array(16));
  var iv = w.crypto.getRandomValues(new Uint8Array(12));
  return key(pass, salt).then(function (k) {
    return w.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(text));
  }).then(function (ct) {
    return JSON.stringify({
      format: KRYPT,
      hinweis: 'Verschlüsselte Sparblick-Sicherung. Nur mit dem Passwort lesbar – es gibt keine Wiederherstellung.',
      kdf: { name: 'PBKDF2', hash: 'SHA-256', iter: ITER, salt: b64(salt) },
      cipher: { name: 'AES-GCM', iv: b64(iv) },
      erstellt: SB.today(),
      data: b64(ct)
    }, null, 2);
  });
};

SB.decryptBackup = function (obj, pass) {
  var salt, iv, data;
  try {
    salt = unb64(obj.kdf.salt); iv = unb64(obj.cipher.iv); data = unb64(obj.data);
  } catch (e) { return Promise.reject(new Error('Die Datei ist beschädigt.')); }
  var it = SB.n(obj.kdf.iter, ITER);
  if (!(it > 0 && it <= 5000000)) return Promise.reject(new Error('Die Datei nennt eine unbrauchbare Schlüsselstärke.'));
  var enc = new TextEncoder();
  return w.crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
    .then(function (base) {
      return w.crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: salt, iterations: it, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    })
    .then(function (k) { return w.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, k, data); })
    .then(function (plain) { return new TextDecoder().decode(plain); });
};

SB.isEncrypted = function (obj) {
  return !!(obj && typeof obj === 'object' && obj.format === KRYPT && obj.kdf && obj.cipher && obj.data);
};

/* ---------- Sichern ---------- */
function pwField(k, label, hint) {
  return '<div class="stack" style="margin-top:10px"><label>' + E(label) +
    (hint ? ' <span class="tiny">' + E(hint) + '</span>' : '') + '</label>' +
    '<input type="password" data-m="' + E(k) + '" class="wide" autocomplete="new-password" ' +
    'autocapitalize="off" autocorrect="off" spellcheck="false"></div>';
}

SB.downloadEncrypted = function () {
  if (!SB.cryptoOk()) {
    SB.alert('Verschlüsseln geht hier nicht',
      SB.note('Der Browser gibt die Verschlüsselung nur über <b>https</b> oder <b>localhost</b> frei. ' +
        'Als Datei geöffnet steht sie nicht zur Verfügung.', 'w') +
      '<p class="sub" style="margin-top:10px">Die Sicherung im Klartext funktioniert weiterhin.</p>');
    return;
  }
  SB.confirm('Verschlüsselt sichern',
    '<p class="sub">Die Datei lässt sich danach nur mit diesem Passwort wieder einlesen.</p>' +
    SB.note('<b>Es gibt keine Wiederherstellung.</b> Passwort vergessen heißt: Diese Sicherung ist verloren.', 'w') +
    pwField('pw1', 'Passwort', 'mindestens ' + MIN + ' Zeichen') +
    pwField('pw2', 'Passwort wiederholen'),
    function (v) {
      var p1 = (v && v.pw1) || '', p2 = (v && v.pw2) || '';
      if (p1.length < MIN) { SB.toast('Das Passwort braucht mindestens ' + MIN + ' Zeichen', 'bad'); return; }
      if (p1 !== p2) { SB.toast('Die beiden Passwörter sind nicht gleich', 'bad'); return; }
      SB.toast('Wird verschlüsselt …', 'ok');
      SB.encryptBackup(SB.exportJSON(), p1).then(function (txt) {
        var name = SB.exportName().replace(/\.json$/, '') + '-verschluesselt.json';
        SB.saveBlob(txt, name);
        SB.meta.lastBackup = SB.today();
        SB.meta.backupCount = SB.dirtyCount;
        SB.persistMeta();
        SB.toast('Verschlüsselte Sicherung „' + name + '“ erstellt', 'ok');
        SB.render();
      }).catch(function (e) {
        SB.toast('Verschlüsseln fehlgeschlagen', 'bad');
        if (w.console) console.error(e);
      });
    }, 'Sichern');
};

/* ---------- Einlesen ---------- */
SB.importEncrypted = function (obj, sourceName) {
  if (!SB.cryptoOk()) {
    SB.alert('Verschlüsselte Sicherung',
      SB.note('Diese Datei ist verschlüsselt. Der Browser gibt die Entschlüsselung nur über ' +
        '<b>https</b> oder <b>localhost</b> frei – als Datei geöffnet geht es nicht.', 'e') +
      '<p class="sub" style="margin-top:10px">Die bisherigen Daten bleiben unverändert.</p>');
    return;
  }
  SB.confirm('Verschlüsselte Sicherung',
    '<p class="sub">Datei: <b>' + E(sourceName || 'Sicherung') + '</b>' +
    (obj.erstellt ? ' · erstellt am ' + E(SB.dateDE(obj.erstellt)) : '') + '</p>' +
    '<p class="sub">Zum Einlesen das Passwort eingeben. Erst danach wird gefragt, ob ersetzt werden soll.</p>' +
    pwField('pw', 'Passwort'),
    function (v) {
      var pass = (v && v.pw) || '';
      if (!pass) { SB.toast('Kein Passwort eingegeben', 'bad'); return; }
      SB.toast('Wird entschlüsselt …', 'ok');
      SB.decryptBackup(obj, pass).then(function (text) {
        SB.importText(text, sourceName);
      }).catch(function (e) {
        var beschaedigt = e && /beschädigt|Schlüsselstärke/.test(String(e.message || ''));
        SB.alert('Nicht entschlüsselt',
          SB.note(beschaedigt ? E(String(e.message)) :
            'Das Passwort passt nicht zu dieser Datei – oder die Datei wurde verändert.', 'e') +
          '<p class="sub" style="margin-top:10px">Die bisherigen Daten bleiben unverändert.</p>');
      });
    }, 'Entschlüsseln');
};
})(window);
