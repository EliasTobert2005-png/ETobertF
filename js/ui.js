/* Sparblick · ui.js — Bausteine, Meldungen, Diagramm */
(function (w) {
'use strict';
var SB = w.SB, E = SB.esc;
SB.views = SB.views || {};
SB.actions = SB.actions || {};

/* ---------- Meldungen ---------- */
var tTimer = null;
SB.toast = function (msg, kind) {
  var el = document.getElementById('status'); if (!el) return;
  el.textContent = msg;
  el.className = 'status on' + (kind ? ' ' + kind : '');
  clearTimeout(tTimer);
  tTimer = setTimeout(function () { el.className = 'status' + (kind ? ' ' + kind : ''); }, 2600);
};

var mYes = null;
SB.confirm = function (title, html, onYes, yesLabel) {
  var m = document.getElementById('modal');
  document.getElementById('modalT').textContent = title;
  document.getElementById('modalB').innerHTML = html;
  var yes = document.getElementById('modalYes'), no = document.getElementById('modalNo');
  yes.hidden = false; yes.textContent = yesLabel || 'Bestätigen'; no.textContent = 'Abbrechen';
  mYes = onYes; m.hidden = false;
  setTimeout(function () { yes.focus(); }, 10);
};
SB.alert = function (title, html) {
  var m = document.getElementById('modal');
  document.getElementById('modalT').textContent = title;
  document.getElementById('modalB').innerHTML = html;
  var yes = document.getElementById('modalYes'), no = document.getElementById('modalNo');
  yes.hidden = true; no.textContent = 'Schließen';
  mYes = null; m.hidden = false;
  setTimeout(function () { no.focus(); }, 10);
};
SB.closeModal = function () { document.getElementById('modal').hidden = true; mYes = null; };
SB.modalYes = function () { var f = mYes; SB.closeModal(); if (f) f(); };

/* ---------- Bausteine ---------- */
SB.row = function (lab, val, cls, extra) {
  return '<div class="row' + (extra ? ' ' + extra : '') + '"><span class="lab">' + lab + '</span><span class="val' + (cls ? ' ' + cls : '') + '">' + val + '</span></div>';
};
SB.card = function (inner, cls) { return '<section class="card' + (cls ? ' ' + cls : '') + '">' + inner + '</section>'; };
SB.note = function (txt, kind) { return '<p class="note ' + (kind || 'i') + '">' + txt + '</p>'; };
SB.tag = function (txt, kind) { return '<span class="tag ' + (kind || 'n') + '">' + E(txt) + '</span>'; };

/* Feld: data-f = Pfad, data-t = Typ */
SB.field = function (label, path, type, opt) {
  opt = opt || {};
  var v = opt.value !== undefined ? opt.value : SB.get(path);
  var shown;
  if (type === 'money') shown = SB.num(v);
  else if (type === 'pct' || type === 'int' || type === 'raw') shown = (v === null || v === undefined || v === '') ? '' : String(SB.num(v, opt.dec === undefined ? 0 : opt.dec)).replace(/\s/g, '');
  else shown = (v === null || v === undefined) ? '' : String(v);
  if (type === 'pct' || type === 'int' || type === 'raw') shown = (v === null || v === undefined || v === '') ? '' : String(v);
  var inp;
  if (type === 'date' || type === 'month') {
    inp = '<input type="' + (type === 'month' ? 'month' : 'date') + '" data-f="' + E(path) + '" data-t="' + type + '" value="' + E(shown) + '"' + (opt.attrs || '') + '>';
  } else if (type === 'text') {
    inp = '<input type="text" data-f="' + E(path) + '" data-t="text" value="' + E(shown) + '"' + (opt.wide ? ' class="wide"' : '') + (opt.ph ? ' placeholder="' + E(opt.ph) + '"' : '') + (opt.attrs || '') + '>';
  } else if (type === 'select') {
    inp = '<select data-f="' + E(path) + '" data-t="select">' + (opt.options || []).map(function (o) {
      return '<option value="' + E(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + E(o[1]) + '</option>';
    }).join('') + '</select>';
  } else {
    inp = '<input type="text" inputmode="decimal" data-f="' + E(path) + '" data-t="' + type + '" value="' + E(shown) + '"' + (opt.ph ? ' placeholder="' + E(opt.ph) + '"' : '') + (opt.attrs || '') + '>';
  }
  var unit = opt.unit !== undefined ? opt.unit : (type === 'money' ? '€' : (type === 'pct' ? '%' : ''));
  return '<div class="field"><label>' + label + (opt.hint ? ' <span class="tiny">' + opt.hint + '</span>' : '') + '</label>' +
    '<span class="fin">' + inp + (unit ? '<span class="unit">' + E(unit) + '</span>' : '') + '</span></div>';
};
/* Freies Eingabefeld ohne Zustandsbindung (data-k = Schlüssel) */
SB.input = function (key, type, value, opt) {
  opt = opt || {};
  var t = (type === 'date' || type === 'month') ? type : 'text';
  return '<input type="' + (t === 'text' ? 'text' : t) + '"' + (t === 'text' && type !== 'text' ? ' inputmode="decimal"' : '') +
    ' data-k="' + E(key) + '" data-t="' + E(type) + '" value="' + E(value === null || value === undefined ? '' : value) + '"' +
    (opt.wide ? ' class="wide"' : '') + (opt.ph ? ' placeholder="' + E(opt.ph) + '"' : '') + (opt.attrs || '') + '>';
};
SB.selectK = function (key, options, value, opt) {
  opt = opt || {};
  return '<select data-k="' + E(key) + '" data-t="select"' + (opt.wide ? ' class="wide"' : '') + '>' + options.map(function (o) {
    return '<option value="' + E(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + E(o[1]) + '</option>';
  }).join('') + '</select>';
};
SB.seg = function (act, cur, items) {
  return '<div class="seg">' + items.map(function (it) {
    return '<button type="button" data-act="' + E(act) + '" data-v="' + E(it[0]) + '" aria-pressed="' + (String(it[0]) === String(cur)) + '">' + E(it[1]) + '</button>';
  }).join('') + '</div>';
};
SB.btn = function (label, act, opt) {
  opt = opt || {};
  return '<button type="button" class="btn' + (opt.cls ? ' ' + opt.cls : '') + '" data-act="' + E(act) + '"' +
    (opt.v !== undefined ? ' data-v="' + E(opt.v) + '"' : '') + (opt.v2 !== undefined ? ' data-v2="' + E(opt.v2) + '"' : '') +
    (opt.dis ? ' disabled' : '') + '>' + E(label) + '</button>';
};
SB.bar = function (val, goal, opt) {
  opt = opt || {};
  var g = SB.n(goal), v = SB.n(val);
  var p = g > 0 ? Math.max(0, Math.min(100, v / g * 100)) : 0;
  return '<div class="bar' + (g > 0 && v >= g ? ' done' : '') + '"><i style="width:' + p.toFixed(2) + '%"></i></div>';
};
SB.monthPicker = function (act, ym, opt) {
  opt = opt || {};
  return '<div class="field"><label>' + (opt.label || 'Monat') + '</label><span class="fin">' +
    '<button type="button" class="btn btn-s" data-act="' + E(act) + '" data-v="-1">‹</button>' +
    '<input type="month" data-k="' + E(act) + '_in" data-t="monthjump" value="' + E(ym) + '" style="width:148px">' +
    '<button type="button" class="btn btn-s" data-act="' + E(act) + '" data-v="1">›</button></span></div>';
};

/* ---------- Diagramm (zeitgetreu) ---------- */
SB.chart = function (pts, opt) {
  opt = opt || {};
  var W = 640, H = 170, pL = 6, pR = 6, pT = 14, pB = 20;
  if (!pts.length) return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '"></svg>';
  var vs = pts.map(function (p) { return p.v; });
  var vMin = Math.min.apply(null, vs), vMax = Math.max.apply(null, vs);
  if (vMax - vMin < 1) { vMax = vMax + Math.max(1, Math.abs(vMax) * 0.08); vMin = vMin - Math.max(1, Math.abs(vMin) * 0.08); }
  var tMin = pts[0].t, tMax = pts[pts.length - 1].t;
  var spanT = tMax - tMin;
  function X(t) { return spanT > 0 ? pL + (t - tMin) / spanT * (W - pL - pR) : W / 2; }
  function Y(v) { return pT + (1 - (v - vMin) / (vMax - vMin)) * (H - pT - pB); }
  var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.v).toFixed(1); }).join(' ');
  var area = pts.length > 1 ? d + ' L' + X(tMax).toFixed(1) + ' ' + (H - pB) + ' L' + X(tMin).toFixed(1) + ' ' + (H - pB) + ' Z' : '';
  var dots = pts.map(function (p, i) {
    return '<g class="pt" data-act="chartpt" data-v="' + i + '">' +
      '<circle cx="' + X(p.t).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="11" fill="transparent"></circle>' +
      '<circle cx="' + X(p.t).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="' + (i === pts.length - 1 ? 5 : 3.6) + '" fill="' + (i === pts.length - 1 ? '#fff' : '#90E4D7') + '" stroke="#182746" stroke-width="1.6"></circle></g>';
  }).join('');
  var labs = '';
  if (pts.length > 1) {
    labs = '<text x="' + pL + '" y="' + (H - 5) + '" fill="#8295BD" font-size="11">' + E(SB.dateShort(pts[0].date)) + '</text>' +
      '<text x="' + (W - pR) + '" y="' + (H - 5) + '" fill="#8295BD" font-size="11" text-anchor="end">' + E(SB.dateShort(pts[pts.length - 1].date)) + '</text>';
  } else {
    labs = '<text x="' + (W / 2) + '" y="' + (H - 5) + '" fill="#8295BD" font-size="11" text-anchor="middle">' + E(SB.dateDE(pts[0].date)) + '</text>';
  }
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Vermögensverlauf">' +
    '<defs><linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#90E4D7" stop-opacity=".30"/><stop offset="100%" stop-color="#90E4D7" stop-opacity="0"/></linearGradient></defs>' +
    (area ? '<path d="' + area + '" fill="url(#gA)"/>' : '') +
    (pts.length > 1 ? '<path d="' + d + '" fill="none" stroke="#90E4D7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
    dots + labs + '</svg>';
};

/* ---------- Kalender ---------- */
SB.calendar = function (ym, stateOf, act, markOf) {
  var n = SB.lastDayNum(ym), first = SB.d(ym + '-01').getDay();
  var lead = (first + 6) % 7;                   // Montag zuerst
  var h = '<div class="cal">' + SB.DOW.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
  for (var i = 0; i < lead; i++) h += '<button class="d pad" disabled tabindex="-1"></button>';
  for (var day = 1; day <= n; day++) {
    var iso = ym + '-' + SB.pad(day);
    var st = stateOf(iso) || 0;
    var mark = markOf ? markOf(iso) : '';
    h += '<button type="button" class="d' + (st ? ' s' + st : '') + (mark ? ' due' : '') + '" data-act="' + E(act) + '" data-v="' + iso + '"' +
      (mark ? ' title="' + E(mark) + '"' : '') + '>' + day + '</button>';
  }
  return h + '</div>';
};
})(window);
