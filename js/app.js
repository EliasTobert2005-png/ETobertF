/* Sparblick · app.js — Navigation, Eingaben, Start */
(function (w) {
'use strict';
var SB = w.SB, E = SB.esc;

SB.ui = {
  view: 'overview', tool: 'budget', month: SB.nowYM(),
  series: 'depot', range: '1j',
  costEdit: null, costName: '', costVal: '',
  phEdit: null, phForm: null, closeForm: null,
  bookForm: null, ctEdit: null, ctForm: null, ctDates: null,
  fdEdit: null, fdForm: null, spForm: null, evForm: null, payForm: null,
  wWeek: -1, pie: null, pieTab: 'hold', pieMode: 'fix', pieForm: null, hdForm: null, hdEdit: null, pieAmt: ''
};

/* ---------- Freie Eingabefelder → Oberflächenzustand ---------- */
var KMAP = {
  costName: ['costName'], costVal: ['costVal'],
  phMonth: ['phForm', 'month'], phName: ['phForm', 'name'], phDelta: ['phForm', 'delta'],
  phDepot: ['phForm', 'depot'], phReserve: ['phForm', 'reserve'], phMove: ['phForm', 'move'],
  clDepot: ['closeForm', 'depot'], clReserve: ['closeForm', 'reserve'], clMove: ['closeForm', 'move'],
  clSpent: ['closeForm', 'spent'], clDaily: ['closeForm', 'daily'], clBudget: ['closeForm', 'budget'],
  bkVal: ['bookForm', 'val'], bkDate: ['bookForm', 'date'], bkName: ['bookForm', 'name'], bkCat: ['bookForm', 'cat'],
  ctName: ['ctForm', 'name'], ctAmount: ['ctForm', 'amount'], ctDate: ['ctForm', 'date'],
  ctFreq: ['ctForm', 'freq'], ctEnd: ['ctForm', 'end'], ctNotice: ['ctForm', 'notice'],
  fdName: ['fdForm', 'name'], fdTarget: ['fdForm', 'target'], fdBalance: ['fdForm', 'balance'], fdDate: ['fdForm', 'date'],
  spBook: ['spForm', 'book', 1], spDaily: ['spForm', 'daily'],
  evDate: ['evForm', 'date'], evName: ['evForm', 'name'], evVal: ['evForm', 'value'],
  pyBase: ['payForm', 'base'], pyPer: ['payForm', 'per'], pyOver: ['payForm', 'over'],
  pieNew: ['pieForm', 'name'],
  hdName: ['hdForm', 'name'], hdTarget: ['hdForm', 'target'], hdValue: ['hdForm', 'value'], hdCost: ['hdForm', 'cost'],
  pieAmt: ['pieAmt']
};

/* ---------- Zeichnen ---------- */
var main = null, pointerDown = false, pendingRender = false;

/* Ein Neuzeichnen während gedrückter Maus/Finger würde das gerade geklickte
   Element ersetzen – der Klick ginge verloren. Deshalb aufschieben. */
SB.render = function () {
  if (pointerDown) { pendingRender = true; return; }
  SB.draw();
};
function flushRender() {
  if (!pendingRender) return;
  pendingRender = false;
  setTimeout(SB.draw, 0);
}

SB.draw = function () {
  if (!main) main = document.getElementById('main');
  var act = document.activeElement;
  var inMain = !!(act && main && main.contains(act));
  var fKey = act && act.dataset ? (act.dataset.f || act.dataset.k) : null;
  /* Knöpfe und knopfartige Zeilen behalten den Tastaturfokus */
  var aKey = (inMain && !fKey && act.dataset && act.dataset.act)
    ? '[data-act="' + act.dataset.act.replace(/"/g, '') + '"]' +
      (act.dataset.v !== undefined ? '[data-v="' + act.dataset.v.replace(/"/g, '') + '"]' : '')
    : null;
  var selEnd = act && act.setSelectionRange && act.type === 'text' ? act.selectionEnd : null;
  var scroll = w.scrollY;
  /* Aufgeklappte Bereiche bleiben beim Neuzeichnen offen */
  var open = {};
  Array.prototype.forEach.call(main ? main.querySelectorAll('details[open] > summary') : [], function (sm) {
    open[sm.textContent] = 1;
  });

  var fn = SB.views[SB.ui.view] || SB.views.overview;
  var html = '';
  try { html = fn(); }
  catch (err) {
    html = SB.card('<h2>Ansicht konnte nicht gezeichnet werden</h2>' + SB.note(E(String(err && err.message || err)), 'e'));
    if (w.console) console.error(err);
  }
  main.innerHTML = html;

  Array.prototype.forEach.call(document.querySelectorAll('.nav-b'), function (b) {
    if (b.dataset.view === SB.ui.view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  Array.prototype.forEach.call(main.querySelectorAll('details > summary'), function (sm) {
    if (open[sm.textContent]) sm.parentNode.open = true;
  });

  var ub = document.getElementById('undoBtn');
  if (ub) { ub.disabled = !SB.undoStack.length; ub.title = SB.undoStack.length ? 'Rückgängig: ' + SB.undoStack[SB.undoStack.length - 1].label + ' (' + SB.undoStack.length + '/' + SB.UNDO_MAX + ')' : 'Nichts zum Rückgängigmachen'; }

  if (fKey) {
    var el = main.querySelector('[data-f="' + fKey.replace(/"/g, '') + '"], [data-k="' + fKey.replace(/"/g, '') + '"]');
    if (el && typeof el.focus === 'function') {
      el.focus();
      if (selEnd !== null && el.setSelectionRange) { try { el.setSelectionRange(selEnd, selEnd); } catch (e) {} }
    }
  } else if (aKey) {
    var ael = main.querySelector(aKey);
    if (ael && typeof ael.focus === 'function') ael.focus();
  }
  w.scrollTo(0, scroll);
};

/* ---------- Eingaben ---------- */
function readField(el) {
  var path = el.dataset.f, type = el.dataset.t, raw = el.value;
  if (type === 'money' || type === 'int' || type === 'pct') {
    var v = SB.parseNum(raw);
    if (!Number.isFinite(v)) {
      el.classList.add('err');
      SB.toast('„' + raw + '“ ist keine gültige Zahl', 'bad');
      return null;
    }
    el.classList.remove('err');
    if (type === 'int') v = Math.round(v);
    var before = v;
    v = SB.clamp(path, v);
    if (v !== before) SB.toast('Wert auf ' + SB.num(v, type === 'money' ? 2 : 0) + ' begrenzt', 'bad');
    return SB.r2(v);
  }
  if (type === 'month') { if (raw && !SB.isYM(raw)) { SB.toast('Ungültiger Monat', 'bad'); return null; } return raw; }
  if (type === 'date') { if (raw && !SB.isISO(raw)) { SB.toast('Ungültiges Datum', 'bad'); return null; } return raw; }
  return raw;
}
function labelOf(el) {
  var f = el.closest ? el.closest('.field') : null;
  var l = f ? f.querySelector('label') : null;
  return l ? l.textContent.replace(/\s+/g, ' ').trim().replace(/ (0–31|0–100|−50 bis \+50|1–31|1–24|0–100)$/, '') : 'Wert';
}

/* Wert eines freien Feldes: zuerst der gemerkte, sonst der im Formular stehende */
SB.kval = function (key, uiVal) {
  if (uiVal !== undefined && uiVal !== null && uiVal !== '') return uiVal;
  var el = document.querySelector('[data-k="' + String(key).replace(/"/g, '') + '"]');
  return el ? el.value : uiVal;
};

function storeK(key, value) {
  var m = KMAP[key];
  if (!m) return false;
  if (m.length === 1) SB.ui[m[0]] = value;
  else { if (!SB.ui[m[0]]) SB.ui[m[0]] = {}; SB.ui[m[0]][m[1]] = value; }
  return !!m[2];
}

/* Laufende Eingabe nur merken – niemals neu zeichnen */
function onInput(ev) {
  var el = ev.target;
  if (!el || !el.dataset || !el.dataset.k) return;
  if (el.dataset.t === 'monthjump' || el.dataset.k === 'tool' || el.dataset.k.indexOf('cat_') === 0) return;
  storeK(el.dataset.k, el.value);
}

function onChange(ev) {
  var el = ev.target;
  if (!el || !el.dataset) return;

  /* Zustandsgebundene Felder */
  if (el.dataset.f) {
    var old = SB.get(el.dataset.f);
    var v = readField(el);
    if (v === null) { SB.render(); return; }
    if (String(old) === String(v)) { SB.render(); return; }
    SB.set(el.dataset.f, v);
    SB.commit(labelOf(el) + ' geändert', true);
    SB.toast('Gespeichert', 'ok');
    return;
  }
  if (!el.dataset.k) return;
  var key = el.dataset.k;

  /* Monatssprung über Datumsfeld */
  if (el.dataset.t === 'monthjump') {
    if (SB.isYM(el.value)) { SB.ui.month = el.value; SB.render(); }
    else SB.toast('Ungültiger Monat', 'bad');
    return;
  }
  /* Werkzeugauswahl */
  if (key === 'tool') { SB.ui.tool = el.value; SB.ui.ctDates = null; SB.render(); return; }
  /* Gewicht: Tageswerte, Schnitt von Hand, Wochennotiz */
  if (/^wd[0-6]$/.test(key)) { SB.weightDay(+key.slice(2), el.value, el); return; }
  if (key === 'wavg') { SB.weightAvg(el.value, el); return; }
  if (key === 'wnote') {
    var wi = SB.n(SB.ui.wWeek, SB.state.weight.weeks.length - 1);
    var wk = SB.state.weight.weeks[wi];
    if (wk && wk.note !== el.value) { wk.note = String(el.value).slice(0, 300); SB.commit('Notiz zur Woche', true); SB.toast('Gespeichert', 'ok'); }
    return;
  }
  /* Betrag für die Verteilung auf die Pies */
  if (key === 'pieAmt') { SB.ui.pieAmt = el.value; SB.render(); return; }
  /* Kategorie einer Buchung ändern */
  if (key.indexOf('cat_') === 0) {
    var i = +key.slice(4), b = SB.state.extra.books[i];
    if (b && b.cat !== el.value) { b.cat = el.value; SB.commit('Kategorie geändert'); }
    return;
  }
  if (storeK(key, el.value)) SB.render();
}

function onClick(ev) {
  var el = ev.target.closest ? ev.target.closest('[data-act]') : null;
  if (!el) return;
  var fn = SB.actions[el.dataset.act];
  if (!fn) return;
  ev.preventDefault();
  try { fn(el, ev); }
  catch (err) { SB.toast('Aktion fehlgeschlagen', 'bad'); if (w.console) console.error(err); }
}

/* ---------- Allgemeine Aktionen ---------- */
SB.actions['series'] = function (el) { SB.ui.series = el.dataset.v; SB.render(); };
SB.actions['range'] = function (el) { SB.ui.range = el.dataset.v; SB.render(); };
SB.actions['chartpt'] = function (el) {
  var pts = SB.calc.seriesRange(SB.calc.series(SB.ui.series, SB.state), SB.ui.range);
  var p = pts[+el.dataset.v]; if (!p) return;
  SB.toast(SB.dateDE(p.date) + ' · ' + SB.eur(p.v) + ' · ' + p.src);
};
SB.actions['export'] = function () { SB.download(); };
SB.actions['backupMode'] = function (el) {
  var v = el.dataset.v === 'krypt' ? 'krypt' : 'klar';
  if (v === 'krypt' && !(SB.cryptoOk && SB.cryptoOk())) {
    SB.toast('Verschlüsseln braucht https oder localhost', 'bad');
    return;
  }
  SB.meta.backupMode = v;
  SB.persistMeta();
  SB.render();
};
SB.actions['import'] = function () { document.getElementById('fileJson').click(); };
SB.actions['sample'] = function () {
  SB.confirm('Beispieldaten laden?', '<p class="sub">Es werden <b>klar markierte Beispieldaten</b> geladen (fiktive Person, 4.000 € Vermögen, 2.540 € Einnahmen). Alle jetzigen Daten werden ersetzt. Rückgängig ist möglich.</p>', function () {
    SB.undoStack.push({ label: 'Beispieldaten geladen', snap: SB.clone(SB.state), at: Date.now() });
    if (SB.undoStack.length > SB.UNDO_MAX) SB.undoStack.shift();
    SB.apply(SB.sample().state, 'Beispieldaten geladen');
  }, 'Laden');
};
SB.actions['goto'] = function (el) { SB.ui.view = el.dataset.v; SB.render(); };


/* ---------- Darstellung: Automatisch → Hell → Dunkel ---------- */
var THEMES = [
  ['auto',  'Automatisch', 'Folgt dem System'],
  ['light', 'Hell',        'Immer hell'],
  ['dark',  'Dunkel',      'Immer dunkel']
];
var ICONS = {
  auto:  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none"/></svg>',
  light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M4.3 4.3l1.6 1.6M18.1 18.1l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.3 19.7l1.6-1.6M18.1 5.9l1.6-1.6"/></svg>',
  dark:  '<svg viewBox="0 0 24 24"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.4 8.4 0 1 0 20 14.2z"/></svg>'
};
SB.theme = function () {
  var t = SB.meta && SB.meta.theme;
  return (t === 'light' || t === 'dark') ? t : 'auto';
};
/* Welche Darstellung gerade tatsächlich gilt */
SB.themeNow = function () {
  var t = SB.theme();
  if (t !== 'auto') return t;
  return (w.matchMedia && w.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
};
SB.applyTheme = function () {
  var t = SB.theme();
  document.documentElement.setAttribute('data-theme', t);
  var tc = document.getElementById('themeColor');
  if (tc) tc.setAttribute('content', SB.themeNow() === 'dark' ? '#0A142E' : '#F1F3FA');
  var b = document.getElementById('themeBtn');
  if (b) {
    b.innerHTML = ICONS[t] || ICONS.auto;
    var e = THEMES.filter(function (x) { return x[0] === t; })[0] || THEMES[0];
    var txt = 'Darstellung: ' + e[1] + (t === 'auto' ? ' (' + (SB.themeNow() === 'dark' ? 'gerade dunkel' : 'gerade hell') + ')' : '') + ' – zum Wechseln tippen';
    b.title = txt; b.setAttribute('aria-label', txt);
  }
};
SB.setTheme = function (t, quiet) {
  SB.meta = SB.meta || {};
  SB.meta.theme = t;
  SB.persistMeta();
  SB.applyTheme();
  if (!quiet) {
    var e = THEMES.filter(function (x) { return x[0] === t; })[0] || THEMES[0];
    SB.toast('Darstellung: ' + e[1] + (t === 'auto' ? ' – ' + e[2] : ''), 'ok');
  }
};
SB.cycleTheme = function () {
  var cur = SB.theme();
  var i = THEMES.map(function (x) { return x[0]; }).indexOf(cur);
  SB.setTheme(THEMES[(i + 1) % THEMES.length][0]);
};
SB.actions['theme'] = function (el) { SB.setTheme(el.dataset.v); };

/* ---------- Start ---------- */
function init() {
  main = document.getElementById('main');
  SB.load();

  SB.applyTheme();
  document.getElementById('themeBtn').addEventListener('click', function () { SB.cycleTheme(); });
  if (w.matchMedia) {
    var mq = w.matchMedia('(prefers-color-scheme: dark)');
    var onSys = function () { if (SB.theme() === 'auto') { SB.applyTheme(); SB.render(); } };
    if (mq.addEventListener) mq.addEventListener('change', onSys);
    else if (mq.addListener) mq.addListener(onSys);
  }
  document.getElementById('undoBtn').addEventListener('click', function () { SB.undo(); });
  document.getElementById('saveBtn').addEventListener('click', function () { SB.download(); });
  document.getElementById('modalYes').addEventListener('click', function () { SB.modalYes(); });
  document.getElementById('modalNo').addEventListener('click', function () { SB.closeModal(); });
  document.getElementById('modal').addEventListener('click', function (e) { if (e.target.id === 'modal') SB.closeModal(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !document.getElementById('modal').hidden) SB.closeModal();
  });

  Array.prototype.forEach.call(document.querySelectorAll('.nav-b'), function (b) {
    b.addEventListener('click', function () {
      SB.ui.view = b.dataset.view;
      SB.render();
      main.scrollIntoView({ block: 'start' });
      w.scrollTo(0, 0);
    });
  });

  main.addEventListener('input', onInput);
  main.addEventListener('change', onChange);
  main.addEventListener('click', onClick);
  /* Zeilen, die wie ein Knopf wirken, auch mit Tastatur bedienbar */
  main.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    var el = e.target;
    if (!el || !el.dataset || !el.dataset.act) return;
    if (/^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName)) return;
    e.preventDefault();
    el.click();
  });

  document.addEventListener('pointerdown', function () { pointerDown = true; }, true);
  ['pointerup', 'pointercancel'].forEach(function (t) {
    document.addEventListener(t, function () { pointerDown = false; flushRender(); }, true);
  });
  w.addEventListener('blur', function () { pointerDown = false; flushRender(); });

  document.getElementById('fileJson').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    SB.readFile(f, 5, function (txt, name) { SB.importText(txt, name); });
    e.target.value = '';
  });
  document.getElementById('fileCsv').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    SB.readFile(f, 5, function (txt, name) { SB.csvImport(txt, name); });
    e.target.value = '';
  });

  SB.render();

  /* Offlinebetrieb und Installation vorbereiten */
  if (SB.initPWA) SB.initPWA();

  /* Erinnerung an die nächste Sicherung */
  var lb = SB.meta && SB.meta.lastBackup;
  var since = lb ? SB.daysBetween(lb, SB.today()) : null;
  if (!SB.isEmpty && (since === null || since >= 30)) {
    setTimeout(function () {
      SB.toast(since === null ? 'Noch keine Sicherung vorhanden – oben auf „Sichern“' : 'Letzte Sicherung vor ' + since + ' Tagen', 'bad');
    }, 900);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})(window);
