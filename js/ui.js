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
SB.modalYes = function () {
  var f = mYes, b = document.getElementById('modalB'), vals = {};
  /* Felder im Dialog vor dem Schließen auslesen (data-m = Schlüssel) */
  if (b) Array.prototype.forEach.call(b.querySelectorAll('[data-m]'), function (el) { vals[el.dataset.m] = el.value; });
  SB.closeModal();
  if (f) f(vals);
};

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
    '<input type="month" data-k="' + E(act) + '_in" data-t="monthjump" value="' + E(ym) + '" style="width:168px;min-width:0">' +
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
    var last = i === pts.length - 1;
    return '<g class="pt" data-act="chartpt" data-v="' + i + '">' +
      '<circle cx="' + X(p.t).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="11" fill="transparent"></circle>' +
      '<circle class="chart-dot' + (last ? ' last' : '') + '" cx="' + X(p.t).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="' + (last ? 5 : 3.6) + '"></circle></g>';
  }).join('');
  var labs = '';
  if (pts.length > 1) {
    labs = '<text class="chart-lab" x="' + pL + '" y="' + (H - 5) + '">' + E(SB.dateShort(pts[0].date)) + '</text>' +
      '<text class="chart-lab" x="' + (W - pR) + '" y="' + (H - 5) + '" text-anchor="end">' + E(SB.dateShort(pts[pts.length - 1].date)) + '</text>';
  } else {
    labs = '<text class="chart-lab" x="' + (W / 2) + '" y="' + (H - 5) + '" text-anchor="middle">' + E(SB.dateDE(pts[0].date)) + '</text>';
  }
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Vermögensverlauf">' +
    '<defs><linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop class="chart-stop-a" offset="0%"/><stop class="chart-stop-b" offset="100%"/></linearGradient></defs>' +
    (area ? '<path class="chart-area" d="' + area + '" fill="url(#gA)"/>' : '') +
    (pts.length > 1 ? '<path class="chart-line" d="' + d + '"/>' : '') +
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

/* ---------- Gewichtsverlauf: Wochenschnitt als Linie, Tageswerte als Punkte ---------- */
SB.weightChart = function (rows, unit) {
  var W = 640, H = 200, pL = 46, pR = 10, pT = 14, pB = 22;
  var filled = rows.filter(function (r) { return r.avg !== null; });
  if (!filled.length) return '<svg class="chart chart-w" viewBox="0 0 ' + W + ' ' + H + '"></svg>';

  var vals = [];
  rows.forEach(function (r) {
    if (r.avg !== null) vals.push(r.avg);
    r.days.forEach(function (d) { if (d !== null && d !== undefined) vals.push(d); });
  });
  var vMin = Math.min.apply(null, vals), vMax = Math.max.apply(null, vals);
  if (vMax - vMin < 0.5) { vMax += 0.5; vMin -= 0.5; }
  var pad = (vMax - vMin) * 0.12; vMax += pad; vMin -= pad;

  var n = rows.length;
  function X(i) { return n > 1 ? pL + i / (n - 1) * (W - pL - pR) : (pL + W - pR) / 2; }
  function Y(v) { return pT + (1 - (v - vMin) / (vMax - vMin)) * (H - pT - pB); }
  var step = n > 1 ? (W - pL - pR) / (n - 1) : 0;

  /* Gitter mit Beschriftung links */
  var grid = '', i, k;
  for (k = 0; k <= 4; k++) {
    var v = vMin + (vMax - vMin) * (1 - k / 4), y = Y(v);
    grid += '<line class="chart-grid" x1="' + pL + '" y1="' + y.toFixed(1) + '" x2="' + (W - pR) + '" y2="' + y.toFixed(1) + '"/>' +
      '<text class="chart-lab" x="' + (pL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end">' + E(SB.num(v, 1)) + '</text>';
  }

  /* Tageswerte: leicht um die Wochenmitte gestreut */
  var dots = '';
  rows.forEach(function (r, ri) {
    r.days.forEach(function (d, dj) {
      if (d === null || d === undefined) return;
      var off = step > 0 ? (dj - 3) / 7 * step * 0.72 : 0;
      dots += '<circle class="chart-day" cx="' + (X(ri) + off).toFixed(1) + '" cy="' + Y(d).toFixed(1) + '" r="2.6"></circle>';
    });
  });

  /* Wochenschnitt */
  var seg = [], cur = [];
  rows.forEach(function (r, ri) {
    if (r.avg === null) { if (cur.length) { seg.push(cur); cur = []; } return; }
    cur.push(X(ri).toFixed(1) + ' ' + Y(r.avg).toFixed(1));
  });
  if (cur.length) seg.push(cur);
  var line = seg.filter(function (g) { return g.length > 1; })
    .map(function (g) { return '<path class="chart-line" d="M' + g.join(' L') + '"/>'; }).join('');

  var pts = '', lastIdx = -1;
  rows.forEach(function (r, ri) { if (r.avg !== null) lastIdx = ri; });
  rows.forEach(function (r, ri) {
    if (r.avg === null) return;
    var last = ri === lastIdx;
    pts += '<g class="pt" data-act="wpt" data-v="' + ri + '">' +
      '<circle cx="' + X(ri).toFixed(1) + '" cy="' + Y(r.avg).toFixed(1) + '" r="11" fill="transparent"></circle>' +
      '<circle class="chart-dot' + (last ? ' last' : '') + '" cx="' + X(ri).toFixed(1) + '" cy="' + Y(r.avg).toFixed(1) + '" r="' + (last ? 5 : 3.6) + '"></circle></g>';
  });

  /* Wochenbeschriftung, bei vielen Wochen ausgedünnt */
  var every = Math.ceil(n / 10), labs = '';
  rows.forEach(function (r, ri) {
    if (ri % every !== 0 && ri !== n - 1) return;
    labs += '<text class="chart-lab' + (ri === n - 1 ? ' on' : '') + '" x="' + X(ri).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle">W' + r.week + '</text>';
  });

  return '<svg class="chart chart-w" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Gewichtsverlauf in ' + E(unit || 'kg') + '">' +
    grid + dots + line + pts + labs + '</svg>';
};

/* ---------- Ringdiagramm ---------- */
/* segs: [{label, value, cls}] – cls ist eine Farbklasse aus dem Stylesheet */
SB.donut = function (segs, center, sub) {
  var R = 42, CX = 50, CY = 50, SW = 13;
  var total = segs.reduce(function (a, s) { return a + Math.max(0, SB.n(s.value)); }, 0);
  var U = 2 * Math.PI * R, off = 0, ring = '';
  if (total <= 0) {
    ring = '<circle class="donut-empty" cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="none" stroke-width="' + SW + '"/>';
  } else {
    segs.forEach(function (s) {
      var v = Math.max(0, SB.n(s.value));
      if (v <= 0) return;
      var len = v / total * U;
      /* Die Lücke zwischen den Segmenten darf das Segment nie auffressen:
         eine negative Strichlänge macht das Attribut ungültig und der Browser
         zeichnet dann einen vollen Ring in dieser Farbe. */
      var dash = Math.max(0.6, len - Math.min(1.2, len * 0.4));
      ring += '<circle class="donut-seg ' + (s.cls || 'pie-c0') + '" cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="none" stroke-width="' + SW +
        '" stroke-dasharray="' + dash.toFixed(2) + ' ' + (U - dash).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"><title>' +
        E(s.label + ': ' + SB.pct(v / total * 100)) + '</title></circle>';
      off += len;
    });
  }
  return '<div class="donut-wrap"><svg class="donut" viewBox="0 0 100 100" role="img" aria-label="Aufteilung">' +
    '<g transform="rotate(-90 50 50)">' + ring + '</g></svg>' +
    '<div class="donut-mid"><b>' + E(center || '') + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</div></div>';
};

/* Farbklasse nach Position in der Liste */
SB.pieCls = function (i) { return 'pie-c' + (i % 8); };
})(window);
