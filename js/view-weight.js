/* Sparblick · Gewicht */
(function (w) {
'use strict';
var SB = w.SB, C = SB.calc, E = SB.esc;

var DAY = ['Tag 1', 'Tag 2', 'Tag 3', 'Tag 4', 'Tag 5', 'Tag 6', 'Tag 7'];

function unit(s) { return s.weight.unit === 'lb' ? 'lb' : 'kg'; }
function fmt(v, s) { return v === null || v === undefined ? '–' : SB.num(v, 2) + ' ' + unit(s); }

/* Aktuell bearbeitete Woche: zuletzt gewählte, sonst die letzte */
function curIdx(s) {
  var n = s.weight.weeks.length;
  if (!n) return -1;
  var i = SB.n(SB.ui.wWeek, -1);
  return (i >= 0 && i < n) ? i : n - 1;
}

/* Ein Minus ist gut, wenn kein Ziel gesetzt ist oder das Ziel darunter liegt */
function deltaCls(d, s) {
  if (d === null || Math.abs(d) < 0.005) return '';
  var goal = SB.n(s.weight.goal);
  var last = C.weightStats(s).last;
  var down = d < 0;
  if (goal > 0 && last && last.avg !== null) return ((last.avg > goal) === down) ? 'good' : 'bad';
  return down ? 'good' : 'bad';
}
function deltaTxt(d, s) {
  if (d === null) return '<span class="mut">–</span>';
  var c = deltaCls(d, s);
  return '<span class="' + (c === 'good' ? 'pos' : (c === 'bad' ? 'neg' : 'mut')) + '">' +
    (d > 0 ? '+' : d < 0 ? '−' : '±') + SB.num(Math.abs(d), 2) + '</span>';
}

SB.views.weight = function () {
  var s = SB.state, st = C.weightStats(s), h = '';
  var u = unit(s), idx = curIdx(s);

  if (idx < 0) {
    h += SB.card('<h2>Gewicht</h2><p class="sub">Einmal in der Woche wiegen reicht. Trag ein, was du hast – ' +
      'der Schnitt rechnet mit den Tagen, die da sind.</p>' +
      '<div class="empty">Noch keine Woche angelegt.</div>' +
      '<div class="btns">' + SB.btn('Erste Woche anlegen', 'wAdd', { cls: 'btn-p' }) + '</div>');
    h += settingsCard(s);
    return h;
  }

  var wk = s.weight.weeks[idx], row = st.rows[idx];
  var a = C.weekAvg(wk);

  /* 1 · Schnitt der gewählten Woche */
  var sub = '';
  sub += SB.row('Zur Vorwoche', deltaTxt(row.delta, s));
  sub += SB.row('Seit Woche 1', deltaTxt(row.total, s));
  if (SB.n(s.weight.goal) > 0 && row.avg !== null)
    sub += SB.row('Bis zum Ziel <span class="tiny">' + E(SB.num(s.weight.goal, 1) + ' ' + u) + '</span>',
      '<b>' + E(SB.num(Math.abs(SB.r2(row.avg - SB.n(s.weight.goal))), 2) + ' ' + u) + '</b>');

  h += SB.card('<p class="sub">Durchschnitt Woche ' + row.week + '</p>' +
    '<p class="big">' + (row.avg === null ? '–' : E(SB.num(row.avg, 2))) + '<small>' + E(u) + '</small></p>' +
    (row.manual ? '<p class="tiny mut">Schnitt von Hand eingetragen.</p>' : '') +
    '<div class="hr"></div>' + sub, 'edge');

  /* 2 · Woche eintragen */
  var cells = '';
  for (var j = 0; j < 7; j++) {
    var d = wk.days[j];
    cells += '<div class="wcell"><span>' + DAY[j] + '</span>' +
      SB.input('wd' + j, 'wnum', d === null || d === undefined ? '' : SB.num(d, 2), { ph: '–' }) + '</div>';
  }
  cells += '<div class="wcell avg"><span>Schnitt</span>' +
    (a.count > 0
      ? '<div class="box" title="Rechnet aus den eingetragenen Tagen">' + E(SB.num(a.avg, 2)) + '</div>'
      : SB.input('wavg', 'wnum', a.avg === null ? '' : SB.num(a.avg, 2), { ph: '–' })) +
    '</div>';

  h += SB.card('<h2>Woche ' + row.week + ' eintragen</h2>' +
    '<div class="wgrid">' + cells + '</div>' +
    SB.note(a.count + ' von 7 Tagen eingetragen. ' + (a.count > 0
      ? 'Der Schnitt rechnet mit den Tagen, die da sind.'
      : 'Ohne Tageswerte kannst du den Schnitt direkt eintragen.'), 'i') +
    '<div class="field stack"><label>Notiz zur Woche</label><span class="fin">' +
    SB.input('wnote', 'text', wk.note, { wide: true, ph: 'z. B. Schritte, Training, Ausreißer' }) + '</span></div>' +
    '<div class="btns">' +
    SB.btn('Neue Woche starten', 'wAdd', { cls: 'btn-p' }) +
    SB.btn('Woche leeren', 'wClear') +
    SB.btn('Woche löschen', 'wDel', { cls: 'btn-d' }) +
    '</div>');

  /* 3 · Verlauf */
  if (st.filledCount > 0) {
    h += '<section class="chart-card"><h2>Verlauf</h2>' +
      '<p class="sub">Linie: Wochenschnitt · Punkte: einzelne Tage</p>' +
      SB.weightChart(st.rows, u) +
      '<p class="chart-note" style="margin-top:10px">Tiefster Schnitt ' + E(SB.num(st.min, 2) + ' ' + u) + ' · höchster ' +
      E(SB.num(st.max, 2) + ' ' + u) + ' · ' + st.filledCount + ' von ' + st.weeks + ' Wochen gefüllt</p>' +
      '</section>';
  }

  /* 4 · Alle Wochen */
  var list = st.rows.slice().reverse().map(function (r) {
    var mark = r.avg === null ? '<span class="mut">leer</span>'
      : (r.manual ? '<span class="cnt">Schnitt</span>' : '<span class="cnt">' + r.count + '/7</span>');
    return '<div class="wrow' + (r.i === idx ? ' on' : '') + '" data-act="wPick" data-v="' + r.i + '" role="button" tabindex="0">' +
      '<span class="wk">Woche ' + r.week + '</span>' + mark +
      '<span class="val">' + (r.avg === null ? '–' : E(SB.num(r.avg, 2))) + '</span>' +
      '<span class="dlt">' + deltaTxt(r.delta, s) + '</span>' +
      (r.note ? '<span class="tiny mut" style="grid-column:1/-1">' + E(r.note) + '</span>' : '') +
      '</div>';
  }).join('');
  h += SB.card('<h2>Alle Wochen</h2><p class="sub">Tippe eine Woche an, um sie zu bearbeiten.</p>' +
    '<div class="wlist">' + list + '</div>');

  h += settingsCard(s);
  return h;
};

function settingsCard(s) {
  return SB.card('<h2>Einstellungen</h2>' +
    SB.field('Einheit', 'weight.unit', 'select', { options: [['kg', 'Kilogramm'], ['lb', 'Pfund']], unit: '' }) +
    SB.field('Zielgewicht', 'weight.goal', 'money', { unit: unit(s), hint: '0 = kein Ziel' }) +
    SB.note('Die Gewichtsdaten liegen wie alles andere nur auf diesem Gerät und wandern mit in die Sicherung.', 'i'));
}

/* ---------- Eingaben ---------- */
/* Leeres Feld löscht den Wert. Alles andere muss eine Zahl zwischen 0 und 1000 sein. */
function readW(raw, el) {
  if (!String(raw).trim()) { if (el) el.classList.remove('err'); return null; }
  var v = SB.parseNum(raw);
  if (!Number.isFinite(v) || v <= 0 || v > 1000) {
    if (el) el.classList.add('err');
    SB.toast(Number.isFinite(v) ? 'Gewicht muss zwischen 0 und 1000 liegen' : '„' + raw + '“ ist keine gültige Zahl', 'bad');
    return undefined;
  }
  if (el) el.classList.remove('err');
  return SB.r2(v);
}

SB.weightDay = function (j, raw, el) {
  var s = SB.state, idx = curIdx(s);
  if (idx < 0) return;
  var v = readW(raw, el);
  if (v === undefined) return;
  var wk = s.weight.weeks[idx];
  if (wk.days[j] === v) { SB.render(); return; }
  wk.days[j] = v;
  SB.commit('Tag ' + (j + 1) + ' in Woche ' + (idx + 1), true);
  SB.toast('Gespeichert', 'ok');
  SB.render();
};

SB.weightAvg = function (raw, el) {
  var s = SB.state, idx = curIdx(s);
  if (idx < 0) return;
  var v = readW(raw, el);
  if (v === undefined) return;
  var wk = s.weight.weeks[idx];
  if (wk.avg === v) { SB.render(); return; }
  wk.avg = v;
  SB.commit('Schnitt in Woche ' + (idx + 1), true);
  SB.toast('Gespeichert', 'ok');
  SB.render();
};

SB.actions['wPick'] = function (el) { SB.ui.wWeek = +el.dataset.v; SB.render(); };

SB.actions['wAdd'] = function () {
  var s = SB.state;
  if (s.weight.weeks.length >= 520) { SB.toast('Mehr als 520 Wochen gehen nicht', 'bad'); return; }
  s.weight.weeks.push({ days: [null, null, null, null, null, null, null], avg: null, note: '' });
  SB.ui.wWeek = s.weight.weeks.length - 1;
  SB.commit('Woche ' + s.weight.weeks.length + ' angelegt');
  SB.toast('Woche ' + s.weight.weeks.length + ' angelegt', 'ok');
};

SB.actions['wClear'] = function () {
  var s = SB.state, idx = curIdx(s);
  if (idx < 0) return;
  SB.confirm('Woche ' + (idx + 1) + ' leeren?', '<p class="sub">Alle Tageswerte und der Schnitt dieser Woche werden gelöscht.</p>', function () {
    var wk = SB.state.weight.weeks[idx];
    wk.days = [null, null, null, null, null, null, null];
    wk.avg = null;
    SB.commit('Woche ' + (idx + 1) + ' geleert');
    SB.toast('Woche ' + (idx + 1) + ' geleert', 'ok');
  });
};

SB.actions['wDel'] = function () {
  var s = SB.state, idx = curIdx(s);
  if (idx < 0) return;
  SB.confirm('Woche ' + (idx + 1) + ' löschen?', '<p class="sub">Die Woche verschwindet aus dem Verlauf. Die späteren Wochen rücken auf.</p>', function () {
    SB.state.weight.weeks.splice(idx, 1);
    SB.ui.wWeek = Math.min(idx, SB.state.weight.weeks.length - 1);
    SB.commit('Woche ' + (idx + 1) + ' gelöscht');
    SB.toast('Woche gelöscht', 'ok');
  });
};

/* Punkt im Verlauf antippen */
SB.actions['wpt'] = function (el) {
  var s = SB.state, r = C.weightRows(s)[+el.dataset.v];
  if (!r || r.avg === null) return;
  SB.toast('Woche ' + r.week + ': ' + SB.num(r.avg, 2) + ' ' + unit(s) +
    (r.delta === null ? '' : ' (' + (r.delta > 0 ? '+' : '−') + SB.num(Math.abs(r.delta), 2) + ')'), 'ok');
};
})(window);
