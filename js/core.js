/* Sparblick · core.js — Zustand, Speicherung, Rückgängig, Sicherung */
(function (w) {
'use strict';
var SB = w.SB = w.SB || {};

SB.KEY = 'sparblick1';
SB.META = 'sparblick1_meta';
SB.FORMAT = 'sparblick-2';
SB.UNDO_MAX = 12;

/* ===================== Zahlen & Format ===================== */
SB.n = function (v, d) { var x = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(x) ? x : (d === undefined ? 0 : d); };
SB.r2 = function (v) { return Math.round((SB.n(v) + Number.EPSILON) * 100) / 100; };
SB.eur = function (v) {
  var x = SB.n(v);
  return x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
};
SB.eur0 = function (v) { return SB.n(v).toLocaleString('de-DE', { maximumFractionDigits: 0 }) + ' €'; };
SB.num = function (v, dec) {
  dec = dec === undefined ? 2 : dec;
  return SB.n(v).toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec });
};
SB.pct = function (v, dec) { return SB.num(v, dec === undefined ? 1 : dec) + ' %'; };
SB.km = function (v) { return SB.n(v).toLocaleString('de-DE', { maximumFractionDigits: 0 }) + ' km'; };
SB.sign = function (v) { return (SB.n(v) > 0 ? '+' : '') + SB.eur(v); };
SB.cls = function (v, invert) { var x = SB.n(v); if (!x) return ''; return (invert ? x < 0 : x > 0) ? 'pos' : 'neg'; };

/* Deutsche Eingabe lesen: "1.234,56" / "1234.56" / "1234,56" / "-12" */
SB.parseNum = function (s) {
  if (typeof s === 'number') return Number.isFinite(s) ? s : NaN;
  if (s === null || s === undefined) return NaN;
  var t = String(s).trim().replace(/\s/g, '').replace(/€|EUR/gi, '').replace(/^\+/, '');
  if (!t) return NaN;
  var neg = false;
  if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
  if (/-$/.test(t)) { neg = true; t = t.slice(0, -1); }
  var hasC = t.indexOf(',') >= 0, hasD = t.indexOf('.') >= 0;
  if (hasC && hasD) {
    t = (t.lastIndexOf(',') > t.lastIndexOf('.')) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  } else if (hasC) {
    t = (/,\d{3}$/.test(t) && t.split(',').length > 2) ? t.replace(/,/g, '') : t.replace(',', '.');
  } else if (hasD) {
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  }
  var x = parseFloat(t);
  if (!Number.isFinite(x)) return NaN;
  return neg ? -Math.abs(x) : x;
};

/* ===================== Datum ===================== */
var MON = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
var MONS = ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
var DOW = ['Mo','Di','Mi','Do','Fr','Sa','So'];
SB.MON = MON; SB.MONS = MONS; SB.DOW = DOW;

SB.pad = function (n) { return (n < 10 ? '0' : '') + n; };
SB.isoOf = function (d) { return d.getFullYear() + '-' + SB.pad(d.getMonth() + 1) + '-' + SB.pad(d.getDate()); };
SB.today = function () { return SB.isoOf(new Date()); };
SB.nowYM = function () { return SB.today().slice(0, 7); };
SB.isISO = function (s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(SB.d(s)); };
SB.isYM = function (s) { return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s); };
SB.d = function (iso) { var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +(p[2] || 1)); };
SB.ms = function (iso) { return SB.d(iso).getTime(); };

SB.dateDE = function (iso) { if (!SB.isISO(iso)) return '—'; var p = iso.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; };
SB.dateShort = function (iso) { if (!SB.isISO(iso)) return '—'; var p = iso.split('-'); return p[2] + '.' + p[1] + '.'; };
SB.ymDE = function (ym) { if (!SB.isYM(ym)) return '—'; var p = ym.split('-'); return MON[+p[1] - 1] + ' ' + p[0]; };
SB.ymShort = function (ym) { if (!SB.isYM(ym)) return '—'; var p = ym.split('-'); return MONS[+p[1] - 1] + ' ' + p[0].slice(2); };

SB.ymAdd = function (ym, n) {
  var p = ym.split('-'), y = +p[0], m = +p[1] - 1 + n;
  y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  return y + '-' + SB.pad(m + 1);
};
SB.ymDiff = function (a, b) { // a - b in Monaten
  var pa = a.split('-'), pb = b.split('-');
  return (+pa[0] - +pb[0]) * 12 + (+pa[1] - +pb[1]);
};
SB.lastDayNum = function (ym) { var p = ym.split('-'); return new Date(+p[0], +p[1], 0).getDate(); };
SB.lastDayISO = function (ym) { return ym + '-' + SB.pad(SB.lastDayNum(ym)); };
SB.dayAdd = function (iso, n) { var d = SB.d(iso); d.setDate(d.getDate() + n); return SB.isoOf(d); };
SB.daysBetween = function (a, b) { return Math.round((SB.ms(b) - SB.ms(a)) / 86400000); };
SB.ymOf = function (iso) { return String(iso).slice(0, 7); };
/* Datum im Monat, Tag ggf. auf Monatsende begrenzt */
SB.dayIn = function (ym, day) { var m = SB.lastDayNum(ym); return ym + '-' + SB.pad(Math.min(Math.max(1, day | 0), m)); };

/* ===================== Standardzustand ===================== */
SB.defaults = function () {
  return {
    depot: 0, reserve: 0, move: 0,
    salary: 0, days: 0, perday: 0,
    monthly: 0, stocks: 0, ret: 0,
    resRate: 0, moveRate: 0,
    resGoal: 0, moveGoal: 0,
    goal: 0, goal2: 0,
    tele: 0, bro: 0, sis: 0, parents: 0,
    costs: [], phases: [], closings: {},
    deadline: '', autoShare: null,
    extra: {
      books: [], contracts: [], funds: [], days: {}, paid: {},
      cash: 0, pay: 1, saveDue: 1, capital: 0, stockVal: 0, otherVal: 0,
      car: { start: '', end: '', limit: 0, base: 0, read: '', now: 0 }
    },
    weight: { unit: 'kg', goal: 0, weeks: [] },
    pies: [],
    studio: {
      pays: {},
      /* flat und growth haben kein Werkzeug mehr. Die Felder bleiben, damit
         ältere Sicherungen weiterhin verlustfrei gelesen und geschrieben werden. */
      flat: { month: '', cold: 0, utilities: 0, power: 0, park: 0, deposit: 0, setup: 0, replace: 0 },
      events: [],
      growth: { years: 10, inf: 2, raise: 2, pct: 50 },
      ot: { hours: 0, wage: 0, bonus: 25, day: 8 },
      redirect: 50
    }
  };
};

/* Beispieldaten (klar markiert) */
SB.sample = function () {
  return {
    format: SB.FORMAT,
    state: {
      depot: 3000, reserve: 900, move: 100, salary: 2400, days: 10, perday: 14,
      monthly: 500, stocks: 10, ret: 5, resRate: 200, moveRate: 100,
      resGoal: 1000, moveGoal: 3000, goal: 100000, goal2: 1000000,
      tele: 100, bro: 20, sis: 10, parents: 10,
      costs: [['Fixkosten', 700], ['Alltag', 300]],
      phases: [], closings: {}, deadline: '2028-01'
    }
  };
};

/* Tiefes Zusammenführen: Unbekannte Felder bleiben erhalten (verlustfrei) */
function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
SB.merge = function (base, over) {
  var out = Array.isArray(base) ? base.slice() : (isObj(base) ? Object.assign({}, base) : base);
  if (!isObj(over)) return (over === undefined ? out : (Array.isArray(over) ? over.slice() : over));
  if (!isObj(out)) out = {};
  Object.keys(over).forEach(function (k) {
    var v = over[k];
    if (isObj(v) && isObj(out[k])) out[k] = SB.merge(out[k], v);
    else if (Array.isArray(v)) out[k] = JSON.parse(JSON.stringify(v));
    else out[k] = v;
  });
  return out;
};
SB.clone = function (o) { return JSON.parse(JSON.stringify(o)); };

/* Pfadzugriff: "extra.cash", "studio.flat.cold" */
SB.get = function (path, root) {
  var o = root || SB.state, p = String(path).split('.');
  for (var i = 0; i < p.length; i++) { if (o === null || o === undefined) return undefined; o = o[p[i]]; }
  return o;
};
SB.set = function (path, val, root) {
  var o = root || SB.state, p = String(path).split('.');
  for (var i = 0; i < p.length - 1; i++) {
    /* Listen bleiben Listen: nur fehlende Zwischenstufen werden angelegt */
    if (o[p[i]] === null || typeof o[p[i]] !== 'object') o[p[i]] = /^\d+$/.test(p[i + 1]) ? [] : {};
    o = o[p[i]];
  }
  o[p[p.length - 1]] = val;
};

/* ===================== Grenzen ===================== */
SB.LIMITS = {
  days: [0, 31], stocks: [0, 100], ret: [-50, 50],
  'studio.growth.years': [0, 100], 'studio.growth.inf': [-20, 50],
  'studio.growth.raise': [-50, 100], 'studio.growth.pct': [0, 100],
  'studio.redirect': [0, 100], 'studio.ot.bonus': [0, 300], 'studio.ot.day': [1, 24],
  'extra.pay': [1, 31], 'extra.saveDue': [1, 31]
};
/* Grenzen für Pfade mit Listenindex */
SB.LIMIT_RX = [
  [/^pies\.\d+\.share$/, [0, 100]],
  [/^pies\.\d+\.holdings\.\d+\.target$/, [0, 100]],
  [/^weight\.goal$/, [0, 1000]]
];
SB.clamp = function (path, v) {
  var L = SB.LIMITS[path];
  if (!L) for (var i = 0; i < SB.LIMIT_RX.length; i++) if (SB.LIMIT_RX[i][0].test(path)) { L = SB.LIMIT_RX[i][1]; break; }
  if (!L) return v;
  return Math.min(L[1], Math.max(L[0], v));
};

/* ===================== Laden & Speichern ===================== */
SB.state = SB.defaults();
SB.prev = null;          // Stand vor der laufenden Änderung
SB.undoStack = [];
SB.dirtyCount = 0;

SB.normalize = function (raw) {
  var s = SB.merge(SB.defaults(), raw || {});
  if (!Array.isArray(s.costs)) s.costs = [];
  s.costs = s.costs.filter(function (c) { return Array.isArray(c) && c.length >= 2; })
    .map(function (c) { return [String(c[0]), SB.n(c[1])]; });
  if (!Array.isArray(s.phases)) s.phases = [];
  s.phases = s.phases.filter(function (p) { return p && SB.isYM(p.month); }).map(function (p) {
    return {
      month: p.month, name: String(p.name || ''), delta: SB.n(p.delta),
      depot: p.depot === null || p.depot === undefined || p.depot === '' ? null : SB.n(p.depot),
      reserve: p.reserve === null || p.reserve === undefined || p.reserve === '' ? null : SB.n(p.reserve),
      move: p.move === null || p.move === undefined || p.move === '' ? null : SB.n(p.move)
    };
  }).sort(function (a, b) { return a.month < b.month ? -1 : 1; });
  if (!isObj(s.closings)) s.closings = {};
  Object.keys(s.closings).forEach(function (k) {
    if (!SB.isYM(k)) { delete s.closings[k]; return; }
    var c = s.closings[k];
    s.closings[k] = { depot: SB.n(c.depot), reserve: SB.n(c.reserve), move: SB.n(c.move), spent: SB.n(c.spent), daily: SB.n(c.daily), budget: SB.n(c.budget) };
  });
  if (s.autoShare !== null && s.autoShare !== undefined) {
    var a = SB.n(s.autoShare, NaN);
    s.autoShare = Number.isFinite(a) ? Math.min(100, Math.max(0, a)) : null;
  } else s.autoShare = null;
  if (!SB.isYM(s.deadline)) s.deadline = SB.isYM(s.deadline) ? s.deadline : (s.deadline ? '' : '');

  var e = s.extra;
  e.books = (Array.isArray(e.books) ? e.books : []).filter(function (b) { return b && SB.isISO(b.date); })
    .map(function (b) {
      var o = { date: b.date, value: SB.n(b.value), name: String(b.name || ''), cat: SB.CATS.indexOf(b.cat) >= 0 ? b.cat : 'Sonstiges' };
      if (b.splitDaily !== undefined && b.splitDaily !== null) o.splitDaily = SB.n(b.splitDaily);
      if (b.refund !== undefined && b.refund !== null) o.refund = String(b.refund);
      return o;
    });
  e.contracts = (Array.isArray(e.contracts) ? e.contracts : []).filter(function (c) { return c && SB.isISO(c.date); })
    .map(function (c) {
      var f = SB.n(c.freq, 1); if ([1, 3, 12].indexOf(f) < 0) f = 1;
      return { id: String(c.id || SB.uid()), name: String(c.name || ''), amount: SB.n(c.amount), date: c.date, freq: f, end: SB.isISO(c.end) ? c.end : '', notice: SB.n(c.notice) };
    });
  e.funds = (Array.isArray(e.funds) ? e.funds : []).map(function (f) {
    return { name: String(f.name || ''), target: SB.n(f.target), balance: SB.n(f.balance), date: SB.isISO(f.date) ? f.date : '' };
  });
  if (!isObj(e.days)) e.days = {};
  Object.keys(e.days).forEach(function (k) { if (!SB.isISO(k) || [1, 2].indexOf(SB.n(e.days[k])) < 0) delete e.days[k]; else e.days[k] = SB.n(e.days[k]); });
  if (!isObj(e.paid)) e.paid = {};
  Object.keys(e.paid).forEach(function (k) { if (!e.paid[k]) delete e.paid[k]; else e.paid[k] = true; });
  ['cash', 'capital', 'stockVal', 'otherVal'].forEach(function (k) { e[k] = SB.n(e[k]); });
  e.pay = Math.min(31, Math.max(1, SB.n(e.pay, 1) || 1));
  e.saveDue = Math.min(31, Math.max(1, SB.n(e.saveDue, 1) || 1));
  if (!isObj(e.car)) e.car = SB.defaults().extra.car;
  e.car = {
    start: SB.isISO(e.car.start) ? e.car.start : '', end: SB.isISO(e.car.end) ? e.car.end : '',
    limit: SB.n(e.car.limit), base: SB.n(e.car.base), read: SB.isISO(e.car.read) ? e.car.read : '', now: SB.n(e.car.now)
  };

  /* Gewicht: Wochen mit bis zu sieben Tageswerten oder einem Schnitt von Hand */
  if (!isObj(s.weight)) s.weight = SB.defaults().weight;
  s.weight.unit = (s.weight.unit === 'lb' || s.weight.unit === 'kg') ? s.weight.unit : 'kg';
  s.weight.goal = SB.n(s.weight.goal);
  s.weight.weeks = (Array.isArray(s.weight.weeks) ? s.weight.weeks : []).map(function (wk) {
    wk = isObj(wk) ? wk : {};
    var days = Array.isArray(wk.days) ? wk.days : [];
    var out = [];
    for (var i = 0; i < 7; i++) {
      var v = days[i];
      out.push((v === null || v === undefined || v === '' || !Number.isFinite(SB.n(v, NaN))) ? null : SB.r2(SB.n(v)));
    }
    var a = (wk.avg === null || wk.avg === undefined || wk.avg === '') ? null : SB.n(wk.avg, NaN);
    return { days: out, avg: Number.isFinite(a) ? SB.r2(a) : null, note: String(wk.note || '') };
  });

  /* Pies: Portfolios mit Zielgewichtung */
  s.pies = (Array.isArray(s.pies) ? s.pies : []).map(function (p) {
    p = isObj(p) ? p : {};
    return {
      id: String(p.id || SB.uid()),
      name: String(p.name || 'Pie'),
      cash: SB.n(p.cash),
      share: Math.min(100, Math.max(0, SB.n(p.share))),
      holdings: (Array.isArray(p.holdings) ? p.holdings : []).map(function (h) {
        h = isObj(h) ? h : {};
        return {
          id: String(h.id || SB.uid()),
          name: String(h.name || ''),
          target: Math.min(100, Math.max(0, SB.n(h.target))),
          value: SB.n(h.value),
          cost: SB.n(h.cost)
        };
      })
    };
  });

  var st = s.studio;
  if (!isObj(st.pays)) st.pays = {};
  Object.keys(st.pays).forEach(function (k) {
    if (!SB.isYM(k)) { delete st.pays[k]; return; }
    var p = st.pays[k]; st.pays[k] = { base: SB.n(p.base), per: SB.n(p.per), over: SB.n(p.over) };
  });
  st.events = (Array.isArray(st.events) ? st.events : []).filter(function (x) { return x && SB.isISO(x.date); })
    .map(function (x) { return { date: x.date, name: String(x.name || ''), value: SB.n(x.value) }; });
  if (!isObj(st.flat)) st.flat = SB.defaults().studio.flat;
  st.flat = {
    month: SB.isYM(st.flat.month) ? st.flat.month : '',
    cold: SB.n(st.flat.cold), utilities: SB.n(st.flat.utilities), power: SB.n(st.flat.power),
    park: SB.n(st.flat.park), deposit: SB.n(st.flat.deposit), setup: SB.n(st.flat.setup), replace: SB.n(st.flat.replace)
  };
  st.growth = SB.merge(SB.defaults().studio.growth, isObj(st.growth) ? st.growth : {});
  ['years', 'inf', 'raise', 'pct'].forEach(function (k) { st.growth[k] = SB.clamp('studio.growth.' + k, SB.n(st.growth[k])); });
  st.ot = SB.merge(SB.defaults().studio.ot, isObj(st.ot) ? st.ot : {});
  ['hours', 'wage', 'bonus', 'day'].forEach(function (k) { st.ot[k] = SB.n(st.ot[k]); });
  st.ot.day = Math.min(24, Math.max(1, st.ot.day || 8));
  st.redirect = SB.clamp('studio.redirect', SB.n(st.redirect, 50));

  ['depot','reserve','move','salary','days','perday','monthly','stocks','ret','resRate','moveRate','resGoal','moveGoal','goal','goal2','tele','bro','sis','parents']
    .forEach(function (k) { s[k] = SB.n(s[k]); });
  s.days = Math.min(31, Math.max(0, Math.round(s.days)));
  s.stocks = Math.min(100, Math.max(0, s.stocks));
  s.ret = Math.min(50, Math.max(-50, s.ret));
  return s;
};

SB.CATS = ['Alltag', 'Vertrag', 'Sonstiges', 'Umbuchung'];
SB.uid = function () { return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };

SB.load = function () {
  var ok = true, msg = '';
  try {
    var raw = w.localStorage.getItem(SB.KEY);
    if (raw) {
      var obj = JSON.parse(raw);
      var st = obj && obj.state ? obj.state : obj;
      SB.state = SB.normalize(st);
      SB.isEmpty = false;
    } else { SB.state = SB.defaults(); SB.isEmpty = true; }
  } catch (err) { ok = false; msg = 'Gespeicherte Daten unlesbar – leerer Start.'; SB.state = SB.defaults(); SB.isEmpty = true; }
  SB.prev = SB.clone(SB.state);
  try { SB.meta = JSON.parse(w.localStorage.getItem(SB.META) || '{}'); } catch (e2) { SB.meta = {}; }
  if (!ok) SB.toast(msg, 'bad');
  return ok;
};

SB.persist = function () {
  try {
    w.localStorage.setItem(SB.KEY, JSON.stringify({ format: SB.FORMAT, saved: new Date().toISOString(), state: SB.state }));
    SB.isEmpty = false;
    return true;
  } catch (err) {
    SB.toast('Speichern fehlgeschlagen: ' + (err && err.name === 'QuotaExceededError' ? 'Speicher voll.' : 'Browser blockiert den Speicher.'), 'bad');
    return false;
  }
};
SB.persistMeta = function () { try { w.localStorage.setItem(SB.META, JSON.stringify(SB.meta || {})); } catch (e) {} };

/* Eine Änderung abschließen: Schnappschuss, rechnen, speichern, zeichnen, melden */
SB.commit = function (label, silent) {
  SB.undoStack.push({ label: label || 'Änderung', snap: SB.prev || SB.clone(SB.state), at: Date.now() });
  if (SB.undoStack.length > SB.UNDO_MAX) SB.undoStack.shift();
  SB.prev = SB.clone(SB.state);
  SB.dirtyCount++;
  var ok = SB.persist();
  SB.render();
  if (ok && !silent) SB.toast(label ? label + ' gespeichert' : 'Gespeichert', 'ok');
  return ok;
};
/* Zustand ohne Schnappschuss übernehmen (Import, Rückgängig) */
SB.apply = function (newState, label) {
  SB.state = SB.normalize(newState);
  SB.prev = SB.clone(SB.state);
  var ok = SB.persist();
  SB.render();
  if (ok && label) SB.toast(label, 'ok');
  return ok;
};

SB.undo = function () {
  if (!SB.undoStack.length) { SB.toast('Nichts zum Rückgängigmachen', 'bad'); return; }
  var top = SB.undoStack[SB.undoStack.length - 1];
  SB.confirm('Rückgängig machen?', 'Der Stand vor „' + SB.esc(top.label) + '“ wird wiederhergestellt. Danach bleiben ' + (SB.undoStack.length - 1) + ' Schritte übrig.', function () {
    var e = SB.undoStack.pop();
    SB.state = SB.normalize(e.snap);
    SB.prev = SB.clone(SB.state);
    SB.persist(); SB.render();
    SB.toast('„' + e.label + '“ rückgängig gemacht', 'ok');
  });
};

/* ===================== Sicherung: Export ===================== */
SB.exportName = function () { return 'Sparblick-' + SB.today() + '.json'; };
SB.exportJSON = function () { return JSON.stringify({ format: SB.FORMAT, saved: new Date().toISOString(), state: SB.state }, null, 2); };
/* Laeuft Sparblick in einem fremden Rahmen (Vorschau, eingebettete Seite)?
   Dort verweigern Browser das Herunterladen, ohne einen Fehler zu werfen.
   Die App darf dann keine Sicherung melden, die es nicht gibt. */
SB.canSaveFile = function () {
  try { return window.self === window.top; } catch (e) { return false; }
};
SB.saveBlob = function (text, name) {
  var blob = new Blob([text], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
};

/* Sichern – im Klartext oder verschlüsselt, je nach gewählter Art */
SB.download = function (mode) {
  if (!SB.canSaveFile()) {
    SB.alert('Sichern geht hier nicht',
      SB.note('Sparblick läuft gerade in einem fremden Rahmen – etwa in einer Vorschau oder ' +
        'eingebettet in eine andere Seite. Der Browser lässt das Herunterladen von Dateien ' +
        'dort nicht zu.', 'w') +
      '<p class="sub" style="margin-top:10px">Öffne Sparblick in einem eigenen Fenster, dann ' +
      'funktioniert das Sichern. Es wurde <strong>keine</strong> Sicherung angelegt.</p>');
    return;
  }
  var m = mode || (SB.meta && SB.meta.backupMode) || 'klar';
  if (m === 'krypt') {
    if (SB.downloadEncrypted) { SB.downloadEncrypted(); return; }
    SB.toast('Verschlüsseln steht hier nicht zur Verfügung', 'bad');
    return;
  }
  try {
    SB.saveBlob(SB.exportJSON(), SB.exportName());
    SB.meta.lastBackup = SB.today(); SB.meta.backupCount = SB.dirtyCount; SB.persistMeta();
    SB.toast('Sicherung „' + SB.exportName() + '“ erstellt', 'ok');
    SB.render();
  } catch (e) { SB.toast('Sicherung fehlgeschlagen', 'bad'); }
};

/* ===================== Sicherung: Import & Prüfung ===================== */
SB.validate = function (obj) {
  var errs = [];
  if (!obj || typeof obj !== 'object') { return ['Datei enthält kein gültiges JSON-Objekt.']; }
  var fmt = obj.format;
  if (typeof fmt !== 'string' || !/^sparblick(-\d+)?$/.test(fmt)) errs.push('Feld „format“ fehlt oder ist unbekannt (erwartet „' + SB.FORMAT + '“).');
  var s = obj.state;
  if (!s || typeof s !== 'object' || Array.isArray(s)) { errs.push('Feld „state“ fehlt.'); return errs; }
  var numKeys = ['depot','reserve','move','salary','days','perday','monthly','stocks','ret','resRate','moveRate','resGoal','moveGoal','goal','goal2','tele','bro','sis','parents'];
  numKeys.forEach(function (k) {
    if (s[k] === undefined) return;
    if (typeof s[k] !== 'number' || !Number.isFinite(s[k])) errs.push('„' + k + '“ ist keine gültige Zahl.');
  });
  if (typeof s.days === 'number' && (s.days < 0 || s.days > 31)) errs.push('„days“ muss zwischen 0 und 31 liegen.');
  if (typeof s.stocks === 'number' && (s.stocks < 0 || s.stocks > 100)) errs.push('„stocks“ muss zwischen 0 und 100 liegen.');
  if (typeof s.ret === 'number' && (s.ret < -50 || s.ret > 50)) errs.push('„ret“ muss zwischen -50 und 50 liegen.');
  if (s.costs !== undefined) {
    if (!Array.isArray(s.costs)) errs.push('„costs“ muss eine Liste sein.');
    else s.costs.forEach(function (c, i) {
      if (!Array.isArray(c) || c.length < 2 || typeof c[0] !== 'string' || typeof c[1] !== 'number' || !Number.isFinite(c[1]))
        errs.push('„costs“ Eintrag ' + (i + 1) + ' muss [Name, Betrag] sein.');
    });
  }
  if (s.phases !== undefined) {
    if (!Array.isArray(s.phases)) errs.push('„phases“ muss eine Liste sein.');
    else {
      var seen = {};
      s.phases.forEach(function (p, i) {
        if (!p || typeof p !== 'object') { errs.push('„phases“ Eintrag ' + (i + 1) + ' ist ungültig.'); return; }
        if (!SB.isYM(p.month)) errs.push('„phases“ Eintrag ' + (i + 1) + ': „month“ muss JJJJ-MM sein.');
        else { if (seen[p.month]) errs.push('Zwei Zeitabschnitte starten im selben Monat (' + p.month + ').'); seen[p.month] = 1; }
        if (p.delta !== undefined && p.delta !== null && typeof p.delta !== 'number') errs.push('„phases“ Eintrag ' + (i + 1) + ': „delta“ muss eine Zahl sein.');
        ['depot','reserve','move'].forEach(function (k) {
          if (p[k] !== undefined && p[k] !== null && typeof p[k] !== 'number') errs.push('„phases“ Eintrag ' + (i + 1) + ': „' + k + '“ muss Zahl oder null sein.');
        });
      });
    }
  }
  if (s.closings !== undefined) {
    if (!s.closings || typeof s.closings !== 'object' || Array.isArray(s.closings)) errs.push('„closings“ muss ein nach Monat indiziertes Objekt sein.');
    else Object.keys(s.closings).forEach(function (k) {
      if (!SB.isYM(k)) errs.push('„closings“: „' + k + '“ ist kein Monat im Format JJJJ-MM.');
      var c = s.closings[k];
      if (!c || typeof c !== 'object') errs.push('„closings“ ' + k + ' ist ungültig.');
      else if (typeof c.daily === 'number' && typeof c.spent === 'number' && c.daily > c.spent + 0.005)
        errs.push('„closings“ ' + k + ': Alltagsanteil übersteigt die Gesamtausgaben.');
    });
  }
  if (s.deadline !== undefined && s.deadline !== '' && s.deadline !== null && !SB.isYM(s.deadline)) errs.push('„deadline“ muss JJJJ-MM sein.');
  if (s.autoShare !== undefined && s.autoShare !== null && (typeof s.autoShare !== 'number' || s.autoShare < 0 || s.autoShare > 100)) errs.push('„autoShare“ muss null oder 0–100 sein.');
  if (s.extra !== undefined) {
    var e = s.extra;
    if (!e || typeof e !== 'object' || Array.isArray(e)) errs.push('„extra“ muss ein Objekt sein.');
    else {
      ['books','contracts','funds'].forEach(function (k) { if (e[k] !== undefined && !Array.isArray(e[k])) errs.push('„extra.' + k + '“ muss eine Liste sein.'); });
      if (Array.isArray(e.books)) e.books.forEach(function (b, i) {
        if (!b || !SB.isISO(b.date)) errs.push('„extra.books“ Eintrag ' + (i + 1) + ': „date“ muss JJJJ-MM-TT sein.');
        else if (typeof b.value !== 'number' || !Number.isFinite(b.value)) errs.push('„extra.books“ Eintrag ' + (i + 1) + ': „value“ muss eine Zahl sein.');
      });
      if (Array.isArray(e.contracts)) e.contracts.forEach(function (c, i) {
        if (!c || !SB.isISO(c.date)) errs.push('„extra.contracts“ Eintrag ' + (i + 1) + ': „date“ muss JJJJ-MM-TT sein.');
        else if ([1, 3, 12].indexOf(c.freq) < 0) errs.push('„extra.contracts“ Eintrag ' + (i + 1) + ': „freq“ muss 1, 3 oder 12 sein.');
        if (c && c.end && !SB.isISO(c.end)) errs.push('„extra.contracts“ Eintrag ' + (i + 1) + ': „end“ muss JJJJ-MM-TT sein.');
      });
      if (Array.isArray(e.funds)) e.funds.forEach(function (f, i) {
        if (f && f.date && !SB.isISO(f.date)) errs.push('„extra.funds“ Eintrag ' + (i + 1) + ': „date“ muss JJJJ-MM-TT sein.');
      });
      if (e.days && typeof e.days === 'object') Object.keys(e.days).forEach(function (k) {
        if (!SB.isISO(k)) errs.push('„extra.days“: „' + k + '“ ist kein Datum JJJJ-MM-TT.');
        else if ([1, 2].indexOf(e.days[k]) < 0) errs.push('„extra.days“ ' + k + ': Wert muss 1 oder 2 sein.');
      });
      if (e.pay !== undefined && (typeof e.pay !== 'number' || e.pay < 1 || e.pay > 31)) errs.push('„extra.pay“ muss 1–31 sein.');
      if (e.saveDue !== undefined && (typeof e.saveDue !== 'number' || e.saveDue < 1 || e.saveDue > 31)) errs.push('„extra.saveDue“ muss 1–31 sein.');
      if (e.car && typeof e.car === 'object') {
        ['start','end','read'].forEach(function (k) { if (e.car[k] && !SB.isISO(e.car[k])) errs.push('„extra.car.' + k + '“ muss JJJJ-MM-TT sein.'); });
      }
    }
  }
  if (s.weight !== undefined) {
    var wg = s.weight;
    if (!wg || typeof wg !== 'object' || Array.isArray(wg)) errs.push('„weight“ muss ein Objekt sein.');
    else {
      if (wg.unit !== undefined && ['kg', 'lb'].indexOf(wg.unit) < 0) errs.push('„weight.unit“ muss „kg“ oder „lb“ sein.');
      if (wg.goal !== undefined && wg.goal !== null && typeof wg.goal !== 'number') errs.push('„weight.goal“ muss eine Zahl sein.');
      if (wg.weeks !== undefined) {
        if (!Array.isArray(wg.weeks)) errs.push('„weight.weeks“ muss eine Liste sein.');
        else wg.weeks.forEach(function (wk, i) {
          if (!wk || typeof wk !== 'object') { errs.push('„weight.weeks“ Woche ' + (i + 1) + ' ist ungültig.'); return; }
          if (wk.days !== undefined) {
            if (!Array.isArray(wk.days)) errs.push('„weight.weeks“ Woche ' + (i + 1) + ': „days“ muss eine Liste sein.');
            else {
              if (wk.days.length > 7) errs.push('„weight.weeks“ Woche ' + (i + 1) + ': höchstens 7 Tageswerte.');
              wk.days.forEach(function (d, j) {
                if (d !== null && d !== undefined && (typeof d !== 'number' || !Number.isFinite(d)))
                  errs.push('„weight.weeks“ Woche ' + (i + 1) + ', Tag ' + (j + 1) + ': Zahl oder null erwartet.');
                if (typeof d === 'number' && (d <= 0 || d > 1000))
                  errs.push('„weight.weeks“ Woche ' + (i + 1) + ', Tag ' + (j + 1) + ': Wert außerhalb 0–1000.');
              });
            }
          }
          if (wk.avg !== undefined && wk.avg !== null && (typeof wk.avg !== 'number' || wk.avg <= 0 || wk.avg > 1000))
            errs.push('„weight.weeks“ Woche ' + (i + 1) + ': „avg“ muss null oder 0–1000 sein.');
        });
      }
    }
  }
  if (s.pies !== undefined) {
    if (!Array.isArray(s.pies)) errs.push('„pies“ muss eine Liste sein.');
    else s.pies.forEach(function (p, i) {
      if (!p || typeof p !== 'object') { errs.push('„pies“ Eintrag ' + (i + 1) + ' ist ungültig.'); return; }
      if (p.share !== undefined && (typeof p.share !== 'number' || p.share < 0 || p.share > 100))
        errs.push('„pies“ Eintrag ' + (i + 1) + ': „share“ muss 0–100 sein.');
      if (p.holdings !== undefined) {
        if (!Array.isArray(p.holdings)) errs.push('„pies“ Eintrag ' + (i + 1) + ': „holdings“ muss eine Liste sein.');
        else p.holdings.forEach(function (h, j) {
          if (!h || typeof h !== 'object') { errs.push('„pies“ ' + (i + 1) + ', Position ' + (j + 1) + ' ist ungültig.'); return; }
          if (h.target !== undefined && (typeof h.target !== 'number' || h.target < 0 || h.target > 100))
            errs.push('„pies“ ' + (i + 1) + ', Position ' + (j + 1) + ': „target“ muss 0–100 sein.');
          ['value', 'cost'].forEach(function (k) {
            if (h[k] !== undefined && (typeof h[k] !== 'number' || !Number.isFinite(h[k])))
              errs.push('„pies“ ' + (i + 1) + ', Position ' + (j + 1) + ': „' + k + '“ muss eine Zahl sein.');
          });
        });
      }
    });
  }
  if (s.studio !== undefined) {
    var t = s.studio;
    if (!t || typeof t !== 'object' || Array.isArray(t)) errs.push('„studio“ muss ein Objekt sein.');
    else {
      if (t.pays && typeof t.pays === 'object') Object.keys(t.pays).forEach(function (k) { if (!SB.isYM(k)) errs.push('„studio.pays“: „' + k + '“ ist kein Monat JJJJ-MM.'); });
      if (t.flat && t.flat.month && !SB.isYM(t.flat.month)) errs.push('„studio.flat.month“ muss JJJJ-MM sein.');
      if (Array.isArray(t.events)) t.events.forEach(function (x, i) { if (!x || !SB.isISO(x.date)) errs.push('„studio.events“ Eintrag ' + (i + 1) + ': „date“ muss JJJJ-MM-TT sein.'); });
      if (t.growth && typeof t.growth === 'object') {
        if (t.growth.years !== undefined && (t.growth.years < 0 || t.growth.years > 100)) errs.push('„studio.growth.years“ muss 0–100 sein.');
        if (t.growth.pct !== undefined && (t.growth.pct < 0 || t.growth.pct > 100)) errs.push('„studio.growth.pct“ muss 0–100 sein.');
      }
      if (t.redirect !== undefined && t.redirect !== null && (typeof t.redirect !== 'number' || t.redirect < 0 || t.redirect > 100)) errs.push('„studio.redirect“ muss 0–100 sein.');
    }
  }
  return errs;
};

SB.importText = function (text, sourceName) {
  var obj;
  try { obj = JSON.parse(text); }
  catch (e) { SB.alert('Sicherung nicht lesbar', '<p class="note e">Die Datei ist kein gültiges JSON.<br>' + SB.esc(String(e.message || e)) + '</p><p class="sub" style="margin-top:10px">Die bisherigen Daten bleiben unverändert.</p>'); return; }
  if (SB.isEncrypted && SB.isEncrypted(obj)) { SB.importEncrypted(obj, sourceName); return; }
  var errs = SB.validate(obj);
  if (errs.length) {
    SB.alert('Sicherung abgelehnt', '<p class="note e">' + errs.length + ' Fehler gefunden. Die bisherigen Daten bleiben unverändert.</p><ul class="sub" style="margin:10px 0 0 18px;padding:0">' +
      errs.slice(0, 12).map(function (x) { return '<li>' + SB.esc(x) + '</li>'; }).join('') +
      (errs.length > 12 ? '<li>… und ' + (errs.length - 12) + ' weitere</li>' : '') + '</ul>');
    return;
  }
  var next = SB.normalize(obj.state);
  var sum = [
    ['Datei', sourceName || 'Sicherung'],
    ['Format', obj.format],
    ['Gesamtvermögen', SB.eur(next.depot + next.reserve + next.move)],
    ['Kostenposten', String(next.costs.length)],
    ['Zeitabschnitte', String(next.phases.length)],
    ['Monatsabschlüsse', String(Object.keys(next.closings).length)],
    ['Buchungen', String(next.extra.books.length)],
    ['Verträge', String(next.extra.contracts.length)],
    ['Pies', String(next.pies.length)],
    ['Gewichtswochen', String(next.weight.weeks.length)]
  ];
  SB.confirm('Daten ersetzen?', '<p class="sub">Die geprüfte Sicherung ersetzt <b>alle</b> jetzigen Daten. Rückgängig ist danach möglich.</p><div style="margin-top:12px">' +
    sum.map(function (r) { return '<div class="row"><span class="lab">' + SB.esc(r[0]) + '</span><span class="val">' + SB.esc(r[1]) + '</span></div>'; }).join('') + '</div>',
    function () {
      SB.undoStack.push({ label: 'Sicherung geladen', snap: SB.prev || SB.clone(SB.state), at: Date.now() });
      if (SB.undoStack.length > SB.UNDO_MAX) SB.undoStack.shift();
      SB.apply(next, 'Sicherung übernommen');
    }, 'Ersetzen');
};

SB.readFile = function (file, maxMB, cb) {
  if (!file) return;
  if (file.size > maxMB * 1024 * 1024) { SB.toast('Datei größer als ' + maxMB + ' MB', 'bad'); return; }
  var fr = new FileReader();
  fr.onerror = function () { SB.toast('Datei konnte nicht gelesen werden', 'bad'); };
  fr.onload = function () { cb(String(fr.result), file.name); };
  fr.readAsText(file, 'utf-8');
};

/* ===================== Text ===================== */
SB.esc = function (s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
};
})(window);
