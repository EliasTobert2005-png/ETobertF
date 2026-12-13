/* Sparblick · Alltag — Rahmen und Werkzeuge 1–6 */
(function (w) {
'use strict';
var SB = w.SB, C = SB.calc, E = SB.esc;

SB.TOOLS = [
  ['budget', 'Tagesbudget'], ['books', 'Ausgaben & Buchungen'], ['per', 'Spesenkalender'],
  ['contracts', 'Verträge & Abbuchungen'], ['funds', 'Jahresrücklagen'], ['split', 'Depot & Pies'],
  ['car', 'Dienstwagen'], ['analysis', 'Buchungsanalyse'], ['flow', 'Kontoverlauf'],
  ['flat', 'Wohnungscheck'], ['pay', 'Gehalt & Überstunden'], ['redirect', 'Zielumleitung'],
  ['growth', 'Kaufkraft & Gehaltsplus']
];
var MONTHLY = { books: 1, per: 1, analysis: 1, pay: 1 };

SB.views.daily = function () {
  var u = SB.ui, tool = u.tool;
  var h = SB.card('<h2>Mein Alltag</h2>' +
    '<div class="field"><label>Werkzeug</label><span class="fin">' +
    SB.selectK('tool', SB.TOOLS.map(function (t, i) { return [t[0], (i + 1) + '. ' + t[1]]; }), tool) + '</span></div>' +
    (MONTHLY[tool] ? SB.monthPicker('dmonth', u.month) : ''));
  var fn = SB.tools[tool];
  h += fn ? fn() : SB.card('<p class="sub">Werkzeug nicht gefunden.</p>');
  return h;
};
SB.tools = {};
SB.actions['dmonth'] = function (el) { SB.ui.month = SB.ymAdd(SB.ui.month, +el.dataset.v); SB.render(); };

/* ===================== 1 · Tagesbudget ===================== */
SB.tools.budget = function () {
  var s = SB.state, b = C.dayBudget(s), h = '';
  h += '<section class="free-card"><div class="k">Heute verfügbar pro Tag</div>' +
    '<div class="v">' + SB.eur(b.perDay) + '</div>' +
    '<p class="k" style="margin-top:4px">' + b.days + ' Tag' + (b.days === 1 ? '' : 'e') + ' bis zum Gehalt am ' + SB.dateDE(b.pay) + '</p>' +
    '<div class="hr-d"></div>' +
    SB.row('Girostand heute', SB.eur(b.cash)) +
    SB.row('Offene Abbuchungen', '− ' + SB.eur(b.dueSum)) +
    SB.row('Offene Sparraten', '− ' + SB.eur(b.savings)) +
    SB.row('Verfügbar', SB.eur(b.left), '', 'strong big') + '</section>';

  h += SB.card('<h2>Grundlagen</h2>' +
    SB.field('Girostand heute', 'extra.cash', 'money') +
    SB.field('Gehaltstag im Monat', 'extra.pay', 'int', { unit: '.', hint: '1–31' }) +
    SB.field('Sparraten werden abgebucht am', 'extra.saveDue', 'int', { unit: '.', hint: '1–31' }) +
    '<p class="tiny">Heute wird mitgezählt, der Gehaltstag selbst nicht. Sparraten ' +
    (b.savings > 0 ? 'am ' + SB.dateDE(b.savingsDate) + ' noch offen.' : 'in diesem Zeitraum bereits berücksichtigt.') + '</p>');

  if (b.overdue.length) {
    h += SB.card('<h2>Überfällig</h2>' + SB.note('<b>' + b.overdue.length + ' Abbuchung' + (b.overdue.length === 1 ? '' : 'en') + '</b> aus der Vergangenheit sind noch nicht als bezahlt markiert. Sie fehlen im Tagesbudget.', 'w') +
      '<div class="list">' + b.overdue.slice(0, 12).map(function (d) {
        return '<div class="item"><div class="item-h"><span class="item-t">' + E(d.name) + '</span><span class="item-v">' + SB.eur(d.amount) + '</span></div>' +
          '<div class="item-s">fällig am ' + SB.dateDE(d.date) + '</div>' +
          '<div class="item-a">' + SB.btn('Als bezahlt markieren', 'due-pay', { v: d.id, v2: d.date, cls: 'btn-s' }) + '</div></div>';
      }).join('') + '</div>');
  }

  h += SB.card('<h2>Offene Abbuchungen bis zum Gehalt</h2>' +
    (b.dues.length ? '<div class="list">' + b.dues.map(function (d) {
      return '<div class="item"><div class="item-h"><span class="item-t">' + E(d.name) + '</span><span class="item-v">− ' + SB.eur(d.amount) + '</span></div>' +
        '<div class="item-s">' + SB.dateDE(d.date) + '</div>' +
        '<div class="item-a">' + SB.btn('Bezahlt', 'due-pay', { v: d.id, v2: d.date, cls: 'btn-s' }) + '</div></div>';
    }).join('') + '</div>' : '<div class="empty">Keine offenen Abbuchungen bis zum Gehaltstag.</div>'));
  return h;
};
SB.actions['due-pay'] = function (el) {
  var k = el.dataset.v + '_' + el.dataset.v2;
  SB.state.extra.paid[k] = true;
  SB.commit('Abbuchung als bezahlt markiert');
};

/* ===================== 2 · Ausgaben & Buchungen ===================== */
var KEYS = {
  Alltag: ['rewe','edeka','lidl','aldi','penny','kaufland','netto','norma','dm ','dm-','rossmann','müller','bäck','baeck','metzger','restaurant','mcdonald','burger','pizza','kebab','döner','doener','tanken','shell','aral','esso','jet ','total','supermarkt','getränke','kiosk','café','cafe','imbiss','bistro'],
  Vertrag: ['telekom','vodafone','o2','1&1','netflix','spotify','disney','amazon prime','versicherung','allianz','huk','miete','stadtwerke','strom','gas','fitness','mcfit','abo','rundfunk','gez','beitragsservice','handy','mobilfunk','internet','kfz','leasing'],
  Umbuchung: ['übertrag','uebertrag','umbuchung','trade republic','trading 212','scalable','sparplan','eigenübertrag','eigene konten','kreditkarte ausgleich','tagesgeld']
};
SB.guessCat = function (txt) {
  var t = String(txt || '').toLowerCase();
  var ks = Object.keys(KEYS);
  for (var i = 0; i < ks.length; i++) for (var j = 0; j < KEYS[ks[i]].length; j++) if (t.indexOf(KEYS[ks[i]][j]) >= 0) return ks[i];
  return 'Sonstiges';
};
SB.bookKey = function (b) { return b.date + '|' + SB.r2(b.value).toFixed(2) + '|' + String(b.name || '').trim().toLowerCase(); };

SB.tools.books = function () {
  var s = SB.state, u = SB.ui, ym = u.month, h = '';
  var list = C.booksOf(ym, s);
  var spent = C.spentOf(ym, s), inc = C.incomeOf(ym, s), daily = C.dailyOf(ym, s);
  var dBudget = C.dailyBudget(s), rest = SB.r2(dBudget - daily);
  var f = u.bookForm || {};

  h += SB.card('<h2>' + SB.ymDE(ym) + '</h2>' +
    SB.row('Ausgaben', SB.eur(spent)) +
    SB.row('Eingänge', SB.eur(inc)) +
    SB.row('Alltagsbudget', SB.eur(dBudget) + ' <span class="tiny">aus Posten mit „Alltag“</span>') +
    SB.row('Davon ausgegeben', SB.eur(daily)) +
    SB.row('Rest des Alltagsbudgets', SB.eur(rest), SB.cls(rest), 'strong big') +
    '<div style="margin-top:8px">' + SB.bar(Math.min(daily, dBudget), dBudget) + '</div>' +
    '<p class="tiny">Umbuchungen bleiben in der Ausgabensumme unberücksichtigt.</p>');

  h += SB.card('<h2>Buchung erfassen</h2>' +
    '<div class="grid2">' +
    '<div class="stack"><label>Betrag</label>' + SB.input('bkVal', 'money', f.val === undefined ? '' : f.val, { wide: true, ph: 'z. B. 24,90' }) + '</div>' +
    '<div class="stack"><label>Datum</label>' + SB.input('bkDate', 'date', f.date || SB.today(), { wide: true }) + '</div>' +
    '<div class="stack"><label>Text</label>' + SB.input('bkName', 'text', f.name || '', { wide: true, ph: 'z. B. REWE Markt' }) + '</div>' +
    '<div class="stack"><label>Kategorie</label>' + SB.selectK('bkCat', SB.CATS.map(function (c) { return [c, c]; }), f.cat || 'Alltag', { wide: true }) + '</div>' +
    '</div>' +
    '<div class="btns">' + SB.btn('Als Ausgabe buchen', 'bk-add', { v: 'out', cls: 'btn-p' }) + SB.btn('Als Eingang buchen', 'bk-add', { v: 'in' }) + '</div>' +
    '<p class="tiny">Ausgaben werden negativ gespeichert. Der Betrag darf ohne Vorzeichen eingegeben werden.</p>');

  h += SB.card('<h2>Buchungen im Monat (' + list.length + ')</h2>' +
    (list.length ? '<div class="list">' + list.map(function (b) {
      var i = s.extra.books.indexOf(b);
      return '<div class="item"><div class="item-h"><span class="item-t">' + E(b.name || '(ohne Text)') + '</span>' +
        '<span class="item-v ' + (b.value < 0 ? '' : 'pos') + '">' + SB.sign(b.value) + '</span></div>' +
        '<div class="item-s">' + SB.dateDE(b.date) + ' · ' + SB.tag(b.cat, b.cat === 'Umbuchung' ? 'n' : (b.cat === 'Alltag' ? 'g' : 'n')) +
        (b.splitDaily !== undefined && b.splitDaily !== null ? ' · Alltagsanteil ' + SB.eur(b.splitDaily) : '') +
        (b.refund ? ' · ' + SB.tag('Erstattung zugeordnet', 'g') : '') + '</div>' +
        '<div class="item-a"><span class="fin">' + SB.selectK('cat_' + i, SB.CATS.map(function (c) { return [c, c]; }), b.cat) + '</span>' +
        SB.btn('Löschen', 'bk-del', { v: i, cls: 'btn-s btn-d' }) + '</div></div>';
    }).join('') + '</div>' : '<div class="empty">Keine Buchungen in diesem Monat.</div>'));

  h += SB.card('<h2>CSV einlesen</h2>' +
    '<p class="sub">Lokal, ohne Übertragung. Bis 5 MB. Erkannt werden Datum, Beschreibung und Betrag – Komma, Semikolon oder Tabulator, deutsche Dezimalzahlen sowie ISO- und deutsches Datum.</p>' +
    '<div class="btns">' + SB.btn('CSV-Datei wählen', 'csv-pick', { cls: 'btn-p' }) + '</div>' +
    '<p class="tiny">Bereits vorhandene Buchungen werden nach Datum, Text und Betrag abgeglichen – mehrfach gleiche Zeilen bleiben erhalten.</p>');
  return h;
};

SB.actions['bk-add'] = function (el) {
  var f = SB.ui.bookForm || {}, v = SB.parseNum(f.val);
  if (!Number.isFinite(v) || v === 0) { SB.toast('Bitte einen gültigen Betrag angeben', 'bad'); return; }
  var date = f.date || SB.today();
  if (!SB.isISO(date)) { SB.toast('Bitte ein gültiges Datum angeben', 'bad'); return; }
  var out = el.dataset.v === 'out';
  var val = out ? -Math.abs(v) : Math.abs(v);
  var name = String(f.name || '').trim();
  var cat = f.cat || SB.guessCat(name);
  SB.state.extra.books.push({ date: date, value: SB.r2(val), name: name, cat: cat });
  SB.ui.bookForm = { date: date, cat: cat };
  SB.ui.month = SB.ymOf(date);
  SB.commit('Buchung erfasst');
};
SB.actions['bk-del'] = function (el) {
  var i = +el.dataset.v, b = SB.state.extra.books[i]; if (!b) return;
  SB.confirm('Buchung löschen?', '<p class="sub">' + E(b.name || '(ohne Text)') + ' über ' + SB.eur(b.value) + ' vom ' + SB.dateDE(b.date) + '.</p>', function () {
    SB.state.extra.books.splice(i, 1);
    SB.commit('Buchung gelöscht');
  }, 'Löschen');
};

/* --- CSV --- */
SB.csvSplit = function (text) {
  var line = (text.split(/\r?\n/).filter(function (l) { return l.trim(); })[0]) || '';
  var cand = [[';', (line.match(/;/g) || []).length], ['\t', (line.match(/\t/g) || []).length], [',', (line.match(/,/g) || []).length]];
  cand.sort(function (a, b) { return b[1] - a[1]; });
  return cand[0][1] > 0 ? cand[0][0] : ';';
};
SB.csvParse = function (text, sep) {
  var rows = [], row = [], cur = '', q = false;
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch === '\r') { /* ignorieren */ }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (c) { return String(c).trim(); }); });
};
SB.csvDate = function (v) {
  var t = String(v || '').trim();
  var m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) { var iso = m[1] + '-' + m[2] + '-' + m[3]; return SB.isISO(iso) ? iso : null; }
  m = t.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})/);
  if (m) {
    var y = m[3].length === 2 ? (+m[3] > 70 ? '19' + m[3] : '20' + m[3]) : m[3];
    var iso2 = y + '-' + SB.pad(+m[2]) + '-' + SB.pad(+m[1]);
    return SB.isISO(iso2) ? iso2 : null;
  }
  return null;
};
var H_DATE = ['datum','buchungstag','buchungsdatum','valuta','valutadatum','wertstellung','date','booking date','transaction date','posting date'];
var H_TEXT = ['beschreibung','verwendungszweck','buchungstext','text','name','empfänger','empfaenger','auftraggeber','zahlungsempfänger','beguenstigter','begünstigter','description','payee','reference','details','merchant'];
var H_AMT  = ['betrag','umsatz','betrag in eur','betrag (eur)','soll/haben','wert','amount','value','betrag eur'];

SB.actions['csv-pick'] = function () { document.getElementById('fileCsv').click(); };

SB.csvImport = function (text, fileName) {
  var sep = SB.csvSplit(text);
  var rows = SB.csvParse(text, sep);
  if (rows.length < 2) { SB.alert('CSV leer', SB.note('Die Datei enthält keine auswertbaren Zeilen.', 'e')); return; }
  var head = rows[0].map(function (c) { return String(c).replace(/^﻿/, '').trim().toLowerCase(); });
  function find(cands) { for (var i = 0; i < head.length; i++) if (cands.indexOf(head[i]) >= 0) return i; 
    for (var j = 0; j < head.length; j++) for (var k = 0; k < cands.length; k++) if (head[j].indexOf(cands[k]) >= 0) return j; return -1; }
  var iD = find(H_DATE), iT = find(H_TEXT), iA = find(H_AMT);
  var miss = [];
  if (iD < 0) miss.push('Datum'); if (iA < 0) miss.push('Betrag');
  if (miss.length) {
    SB.alert('Spalten nicht erkannt', SB.note('Es fehlen die Spalten: <b>' + E(miss.join(', ')) + '</b>.', 'e') +
      '<p class="sub" style="margin-top:10px">Gefundene Kopfzeile: ' + E(rows[0].join(' | ')) + '</p>');
    return;
  }
  var fresh = [], errs = [];
  for (var r = 1; r < rows.length; r++) {
    var row = rows[r], ln = r + 1;
    var dRaw = row[iD], aRaw = row[iA];
    if ((dRaw === undefined || !String(dRaw).trim()) && (aRaw === undefined || !String(aRaw).trim())) continue;
    var date = SB.csvDate(dRaw);
    if (!date) { errs.push('Zeile ' + ln + ': Datum „' + String(dRaw || '').slice(0, 24) + '“ nicht lesbar.'); continue; }
    var val = SB.parseNum(aRaw);
    if (!Number.isFinite(val)) { errs.push('Zeile ' + ln + ': Betrag „' + String(aRaw || '').slice(0, 24) + '“ nicht lesbar.'); continue; }
    var name = iT >= 0 ? String(row[iT] || '').trim() : '';
    fresh.push({ date: date, value: SB.r2(val), name: name, cat: SB.guessCat(name), line: ln });
  }
  /* Abgleich unter Beachtung der Anzahl */
  var have = {};
  SB.state.extra.books.forEach(function (b) { var k = SB.bookKey(b); have[k] = (have[k] || 0) + 1; });
  var add = [], dup = 0;
  fresh.forEach(function (b) {
    var k = SB.bookKey(b);
    if (have[k] > 0) { have[k]--; dup++; } else add.push(b);
  });
  if (!add.length) {
    SB.alert('Nichts zu übernehmen', SB.note(fresh.length ? 'Alle ' + fresh.length + ' gelesenen Zeilen sind bereits erfasst.' : 'Keine auswertbaren Zeilen gefunden.', dup ? 'g' : 'w') +
      (errs.length ? '<p class="sub" style="margin-top:10px"><b>' + errs.length + ' Fehler:</b></p><ul class="sub" style="margin:6px 0 0 18px;padding:0">' +
        errs.slice(0, 8).map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ul>' : ''));
    return;
  }
  var preview = add.slice(0, 5).map(function (b) {
    return '<div class="row"><span class="lab">' + E(SB.dateDE(b.date)) + ' · ' + E(b.name || '(ohne Text)') + ' <span class="tiny">' + E(b.cat) + '</span></span><span class="val">' + SB.sign(b.value) + '</span></div>';
  }).join('');
  SB.confirm('CSV übernehmen?', '<p class="sub">Datei: ' + E(fileName || 'CSV') + ' · Trennzeichen „' + E(sep === '\t' ? 'Tab' : sep) + '“</p>' +
    '<div style="margin-top:10px">' +
    SB.row('Gelesene Zeilen', String(fresh.length)) +
    SB.row('Neu zu übernehmen', '<b>' + add.length + '</b>') +
    SB.row('Bereits vorhanden', String(dup)) +
    (errs.length ? SB.row('Fehlerhafte Zeilen', '<span class="neg">' + errs.length + '</span>') : '') + '</div>' +
    '<div class="hr"></div><p class="sub">Die ersten ' + Math.min(5, add.length) + ' neuen Zeilen:</p>' + preview +
    (errs.length ? '<div class="hr"></div><p class="sub"><b>Fehler:</b></p><ul class="sub" style="margin:6px 0 0 18px;padding:0">' +
      errs.slice(0, 6).map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') +
      (errs.length > 6 ? '<li>… und ' + (errs.length - 6) + ' weitere</li>' : '') + '</ul>' : ''),
    function () {
      add.forEach(function (b) { SB.state.extra.books.push({ date: b.date, value: b.value, name: b.name, cat: b.cat }); });
      SB.commit(add.length + ' Buchungen aus CSV übernommen');
    }, 'Übernehmen');
};

/* ===================== 3 · Spesenkalender ===================== */
SB.tools.per = function () {
  var s = SB.state, ym = SB.ui.month, p = C.perDays(ym, s);
  var h = SB.card('<h2>Spesenkalender ' + SB.ymDE(ym) + '</h2>' +
    '<p class="sub">Antippen wechselt: frei → offen (gelb) → ausgezahlt (grün) → frei.</p>' +
    SB.calendar(ym, function (iso) { return s.extra.days[iso] || 0; }, 'per-tap') +
    '<div class="hr"></div>' +
    SB.field('Tagessatz', 'perday', 'money') +
    SB.row('Offen (' + p.open + ' Tage)', SB.eur(p.openSum)) +
    SB.row('Ausgezahlt (' + p.paid + ' Tage)', SB.eur(p.paidSum)) +
    SB.row('Markiert gesamt (' + p.all + ' Tage)', SB.eur(p.allSum), '', 'strong big') +
    '<div class="hr"></div>' +
    SB.row('Im Grundbudget hinterlegt', SB.num(s.days, 0) + ' Tage · ' + SB.eur(SB.n(s.days) * SB.n(s.perday))) +
    '<div class="btns">' + SB.btn('Alle ' + p.all + ' markierten Tage übernehmen', 'per-take', { cls: 'btn-p', dis: p.all === SB.n(s.days) }) + '</div>' +
    '<p class="tiny">Die Übernahme setzt die Spesentage im Monatsbudget auf die Zahl der markierten Tage.</p>');
  return h;
};
SB.actions['per-tap'] = function (el) {
  var iso = el.dataset.v, cur = SB.state.extra.days[iso] || 0;
  var next = cur === 0 ? 1 : (cur === 1 ? 2 : 0);
  if (next === 0) delete SB.state.extra.days[iso]; else SB.state.extra.days[iso] = next;
  SB.commit('Spesentag ' + SB.dateDE(iso) + ' ' + (next === 0 ? 'zurückgesetzt' : next === 1 ? 'auf offen gesetzt' : 'auf ausgezahlt gesetzt'), true);
};
SB.actions['per-take'] = function () {
  var ym = SB.ui.month, p = C.perDays(ym, SB.state);
  SB.confirm('Spesentage übernehmen?', '<p class="sub">Die Spesentage im Monatsbudget werden von ' + SB.num(SB.state.days, 0) + ' auf <b>' + p.all + '</b> gesetzt. Das ändert die Einnahmen um ' +
    SB.sign(SB.r2((p.all - SB.n(SB.state.days)) * SB.n(SB.state.perday))) + '.</p>', function () {
    SB.state.days = p.all;
    SB.commit('Spesentage auf ' + p.all + ' gesetzt');
  }, 'Übernehmen');
};

/* ===================== 4 · Verträge & Abbuchungen ===================== */
SB.tools.contracts = function () {
  var s = SB.state, u = SB.ui, today = SB.today(), h = '';
  var cs = s.extra.contracts.slice().sort(function (a, b) { return (a.name || '').localeCompare(b.name || ''); });
  var yearSum = SB.r2(cs.reduce(function (a, c) { return a + C.yearCost(c); }, 0));
  var f = u.ctForm || {};

  h += SB.card('<h2>Verträge</h2>' +
    SB.row('Verträge', String(cs.length)) +
    SB.row('Jahreskosten gesamt', SB.eur(yearSum), '', 'strong big') +
    SB.row('Monatlich im Schnitt', SB.eur(SB.r2(yearSum / 12))) +
    '<p class="tiny">Fehlt der Fälligkeitstag in einem Monat, wird der letzte Tag des Monats verwendet. Nur Tagesbudget und Kontoverlauf nutzen diese Termine direkt.</p>');

  h += SB.card('<h2>' + (u.ctEdit ? 'Vertrag bearbeiten' : 'Neuer Vertrag') + '</h2>' +
    '<div class="grid2">' +
    '<div class="stack"><label>Name</label>' + SB.input('ctName', 'text', f.name || '', { wide: true, ph: 'z. B. Telekom' }) + '</div>' +
    '<div class="stack"><label>Betrag je Fälligkeit</label>' + SB.input('ctAmount', 'money', f.amount === undefined ? '' : f.amount, { wide: true }) + '</div>' +
    '<div class="stack"><label>Erste Fälligkeit</label>' + SB.input('ctDate', 'date', f.date || today, { wide: true }) + '</div>' +
    '<div class="stack"><label>Rhythmus</label>' + SB.selectK('ctFreq', [['1', 'monatlich'], ['3', 'vierteljährlich'], ['12', 'jährlich']], String(f.freq || 1), { wide: true }) + '</div>' +
    '<div class="stack"><label>Ende (optional)</label>' + SB.input('ctEnd', 'date', f.end || '', { wide: true }) + '</div>' +
    '<div class="stack"><label>Kündigungsfrist (Tage)</label>' + SB.input('ctNotice', 'int', f.notice === undefined ? '' : f.notice, { wide: true, ph: 'z. B. 30' }) + '</div>' +
    '</div><div class="btns">' + SB.btn(u.ctEdit ? 'Änderung übernehmen' : 'Vertrag anlegen', 'ct-save', { cls: 'btn-p' }) +
    (u.ctEdit ? SB.btn('Abbrechen', 'ct-cancel') : '') + '</div>');

  h += SB.card('<h2>Übersicht</h2>' + (cs.length ? '<div class="list">' + cs.map(function (c) {
    var nd = C.nextDue(c, today), cd = C.cancelDay(c, today);
    var over = cd && cd < today;
    return '<div class="item"><div class="item-h"><span class="item-t">' + E(c.name || 'Vertrag') + '</span><span class="item-v">' + SB.eur(c.amount) + '</span></div>' +
      '<div class="item-s">' + (c.freq === 1 ? 'monatlich' : c.freq === 3 ? 'vierteljährlich' : 'jährlich') +
      ' · Jahreskosten ' + SB.eur(C.yearCost(c)) + (c.end ? ' · endet ' + SB.dateDE(c.end) : '') + '</div>' +
      '<div class="item-s">Nächste Fälligkeit: ' + (nd ? SB.dateDE(nd) : '—') +
      ' · Letzter Kündigungstag: ' + (cd ? (over ? '<span class="neg">' + SB.dateDE(cd) + ' (verstrichen)</span>' : SB.dateDE(cd)) : '—') + '</div>' +
      '<div class="item-a">' + SB.btn('Termine', 'ct-dates', { v: c.id, cls: 'btn-s' }) +
      SB.btn('Bearbeiten', 'ct-edit', { v: c.id, cls: 'btn-s' }) +
      SB.btn('Löschen', 'ct-del', { v: c.id, cls: 'btn-s btn-d' }) + '</div></div>';
  }).join('') + '</div>' : '<div class="empty">Noch keine Verträge erfasst.</div>'));

  if (u.ctDates) {
    var c2 = s.extra.contracts.filter(function (x) { return x.id === u.ctDates; })[0];
    if (c2) {
      var from = SB.dayAdd(today, -180), to = SB.dayAdd(today, 400);
      var ds = C.dueDates(c2, from, to);
      h += SB.card('<h2>Termine · ' + E(c2.name) + '</h2>' +
        '<p class="sub">Jeden Termin als offen oder bezahlt markieren.</p>' +
        (ds.length ? '<div class="list">' + ds.map(function (iso) {
          var paid = !!s.extra.paid[C.paidKey(c2, iso)];
          return '<div class="item"><div class="item-h"><span class="item-t">' + SB.dateDE(iso) + '</span>' +
            '<span class="item-v">' + SB.tag(paid ? 'bezahlt' : (iso < today ? 'überfällig' : 'offen'), paid ? 'g' : (iso < today ? 'e' : 'w')) + '</span></div>' +
            '<div class="item-a">' + SB.btn(paid ? 'Als offen markieren' : 'Als bezahlt markieren', 'ct-toggle', { v: c2.id, v2: iso, cls: 'btn-s' }) + '</div></div>';
        }).join('') + '</div>' : '<div class="empty">Keine Termine im Zeitraum.</div>') +
        '<div class="btns">' + SB.btn('Schließen', 'ct-dates-close') + '</div>');
    }
  }
  return h;
};
SB.actions['ct-save'] = function () {
  var f = SB.ui.ctForm || {}, name = String(f.name || '').trim();
  var amount = SB.parseNum(f.amount);
  if (!name) { SB.toast('Bitte einen Namen angeben', 'bad'); return; }
  if (!Number.isFinite(amount)) { SB.toast('Bitte einen gültigen Betrag angeben', 'bad'); return; }
  var date = f.date || SB.today();
  if (!SB.isISO(date)) { SB.toast('Bitte eine gültige erste Fälligkeit angeben', 'bad'); return; }
  if (f.end && !SB.isISO(f.end)) { SB.toast('Enddatum ist ungültig', 'bad'); return; }
  if (f.end && f.end < date) { SB.toast('Das Ende liegt vor der ersten Fälligkeit', 'bad'); return; }
  var freq = +(f.freq || 1); if ([1, 3, 12].indexOf(freq) < 0) freq = 1;
  var notice = SB.parseNum(f.notice); if (!Number.isFinite(notice) || notice < 0) notice = 0;
  var obj = { id: SB.ui.ctEdit || SB.uid(), name: name, amount: SB.r2(Math.abs(amount)), date: date, freq: freq, end: f.end || '', notice: Math.round(notice) };
  var i = SB.state.extra.contracts.findIndex(function (x) { return x.id === obj.id; });
  if (i >= 0) SB.state.extra.contracts[i] = obj; else SB.state.extra.contracts.push(obj);
  SB.ui.ctEdit = null; SB.ui.ctForm = null;
  SB.commit('Vertrag „' + name + '“ gespeichert');
};
SB.actions['ct-edit'] = function (el) {
  var c = SB.state.extra.contracts.filter(function (x) { return x.id === el.dataset.v; })[0]; if (!c) return;
  SB.ui.ctEdit = c.id;
  SB.ui.ctForm = { name: c.name, amount: SB.num(c.amount), date: c.date, freq: String(c.freq), end: c.end, notice: String(c.notice) };
  SB.render();
};
SB.actions['ct-cancel'] = function () { SB.ui.ctEdit = null; SB.ui.ctForm = null; SB.render(); };
SB.actions['ct-del'] = function (el) {
  var c = SB.state.extra.contracts.filter(function (x) { return x.id === el.dataset.v; })[0]; if (!c) return;
  SB.confirm('Vertrag löschen?', '<p class="sub">„' + E(c.name) + '“ über ' + SB.eur(c.amount) + ' wird samt Terminmarkierungen entfernt.</p>', function () {
    SB.state.extra.contracts = SB.state.extra.contracts.filter(function (x) { return x.id !== c.id; });
    Object.keys(SB.state.extra.paid).forEach(function (k) { if (k.indexOf(c.id + '_') === 0) delete SB.state.extra.paid[k]; });
    if (SB.ui.ctDates === c.id) SB.ui.ctDates = null;
    SB.commit('Vertrag „' + c.name + '“ gelöscht');
  }, 'Löschen');
};
SB.actions['ct-dates'] = function (el) { SB.ui.ctDates = SB.ui.ctDates === el.dataset.v ? null : el.dataset.v; SB.render(); };
SB.actions['ct-dates-close'] = function () { SB.ui.ctDates = null; SB.render(); };
SB.actions['ct-toggle'] = function (el) {
  var k = el.dataset.v + '_' + el.dataset.v2;
  if (SB.state.extra.paid[k]) delete SB.state.extra.paid[k]; else SB.state.extra.paid[k] = true;
  SB.commit('Termin ' + SB.dateDE(el.dataset.v2) + ' ' + (SB.state.extra.paid[k] ? 'als bezahlt' : 'als offen') + ' markiert', true);
};

/* ===================== 5 · Jahresrücklagen ===================== */
SB.tools.funds = function () {
  var s = SB.state, u = SB.ui, f = u.fdForm || {}, h = '';
  var tot = s.extra.funds.reduce(function (a, x) { return a + C.fundRate(x, s).rate; }, 0);
  h += SB.card('<h2>Jahresrücklagen</h2>' +
    SB.row('Rücklagen', String(s.extra.funds.length)) +
    SB.row('Monatlich zurückzulegen', SB.eur(SB.r2(tot)), '', 'strong big') +
    '<p class="tiny">Der Fehlbetrag wird auf die Monate ab heute bis einschließlich des Fälligkeitsmonats verteilt, mindestens auf einen Monat.</p>');

  h += SB.card('<h2>' + (u.fdEdit !== null && u.fdEdit !== undefined ? 'Rücklage bearbeiten' : 'Neue Rücklage') + '</h2>' +
    '<div class="grid2">' +
    '<div class="stack"><label>Zweck</label>' + SB.input('fdName', 'text', f.name || '', { wide: true, ph: 'z. B. Kfz-Versicherung' }) + '</div>' +
    '<div class="stack"><label>Ziel</label>' + SB.input('fdTarget', 'money', f.target === undefined ? '' : f.target, { wide: true }) + '</div>' +
    '<div class="stack"><label>Aktueller Stand</label>' + SB.input('fdBalance', 'money', f.balance === undefined ? '' : f.balance, { wide: true }) + '</div>' +
    '<div class="stack"><label>Fälligkeit</label>' + SB.input('fdDate', 'date', f.date || '', { wide: true }) + '</div>' +
    '</div><div class="btns">' + SB.btn(u.fdEdit !== null && u.fdEdit !== undefined ? 'Änderung übernehmen' : 'Rücklage anlegen', 'fd-save', { cls: 'btn-p' }) +
    (u.fdEdit !== null && u.fdEdit !== undefined ? SB.btn('Abbrechen', 'fd-cancel') : '') + '</div>');

  h += SB.card('<h2>Übersicht</h2>' + (s.extra.funds.length ? '<div class="list">' + s.extra.funds.map(function (x, i) {
    var r = C.fundRate(x, s);
    return '<div class="item"><div class="item-h"><span class="item-t">' + E(x.name || 'Rücklage') + '</span>' +
      '<span class="item-v">' + SB.eur(x.balance) + ' / ' + SB.eur(x.target) + '</span></div>' +
      '<div style="margin-top:7px">' + SB.bar(x.balance, x.target) + '</div>' +
      '<div class="item-s">' + (r.done ? SB.tag('erreicht', 'g') : 'Fehlbetrag ' + SB.eur(r.gap) + ' · ' + r.months + ' Monate · <b>' + SB.eur(r.rate) + '/Monat</b>') +
      (x.date ? ' · fällig ' + SB.dateDE(x.date) : ' · ohne Fälligkeit') + '</div>' +
      '<div class="item-a">' + SB.btn('Bearbeiten', 'fd-edit', { v: i, cls: 'btn-s' }) + SB.btn('Löschen', 'fd-del', { v: i, cls: 'btn-s btn-d' }) + '</div></div>';
  }).join('') + '</div>' : '<div class="empty">Noch keine Jahresrücklagen erfasst.</div>'));
  return h;
};
SB.actions['fd-save'] = function () {
  var f = SB.ui.fdForm || {}, name = String(f.name || '').trim();
  if (!name) { SB.toast('Bitte einen Zweck angeben', 'bad'); return; }
  var t = SB.parseNum(f.target), b = SB.parseNum(f.balance);
  if (!Number.isFinite(t)) { SB.toast('Bitte ein gültiges Ziel angeben', 'bad'); return; }
  if (!Number.isFinite(b)) b = 0;
  if (f.date && !SB.isISO(f.date)) { SB.toast('Fälligkeit ist kein gültiges Datum', 'bad'); return; }
  var o = { name: name, target: SB.r2(t), balance: SB.r2(b), date: f.date || '' };
  if (SB.ui.fdEdit !== null && SB.ui.fdEdit !== undefined && SB.state.extra.funds[SB.ui.fdEdit]) SB.state.extra.funds[SB.ui.fdEdit] = o;
  else SB.state.extra.funds.push(o);
  SB.ui.fdEdit = null; SB.ui.fdForm = null;
  SB.commit('Rücklage „' + name + '“ gespeichert');
};
SB.actions['fd-edit'] = function (el) {
  var i = +el.dataset.v, x = SB.state.extra.funds[i]; if (!x) return;
  SB.ui.fdEdit = i; SB.ui.fdForm = { name: x.name, target: SB.num(x.target), balance: SB.num(x.balance), date: x.date };
  SB.render();
};
SB.actions['fd-cancel'] = function () { SB.ui.fdEdit = null; SB.ui.fdForm = null; SB.render(); };
SB.actions['fd-del'] = function (el) {
  var i = +el.dataset.v, x = SB.state.extra.funds[i]; if (!x) return;
  SB.confirm('Rücklage löschen?', '<p class="sub">„' + E(x.name) + '“ wird entfernt.</p>', function () {
    SB.state.extra.funds.splice(i, 1);
    if (SB.ui.fdEdit === i) { SB.ui.fdEdit = null; SB.ui.fdForm = null; }
    SB.commit('Rücklage gelöscht');
  }, 'Löschen');
};

/* ===================== 6 · Depot & Aufteilung ===================== */
SB.tools.split = function () {
  var s = SB.state, d = C.split(s), h = '';
  h += SB.card('<h2>Depot</h2>' +
    SB.field('Depotwert', 'depot', 'money') +
    SB.field('Nettoeinzahlungen', 'extra.capital', 'money') +
    SB.field('Einzelaktien (Wert)', 'extra.stockVal', 'money') +
    SB.field('Cash / Übriges', 'extra.otherVal', 'money') +
    '<div class="hr"></div>' +
    SB.row('Gewinn', SB.sign(d.gain), SB.cls(d.gain), 'strong big') +
    SB.row('ETFs (Rest)', SB.eur(d.etf), d.etf < 0 ? 'neg' : '') +
    SB.row('Investiert gesamt', SB.eur(d.invested)));

  h += SB.card('<h2>Aktienanteil</h2>' +
    SB.field('Zielanteil Einzelaktien', 'stocks', 'pct', { hint: '0–100' }) +
    SB.row('Ist-Anteil am investierten Betrag', SB.pct(d.isShare)) +
    '<div style="margin-top:7px">' + SB.bar(d.isShare, Math.max(1, d.target)) + '</div>' +
    SB.row('Abweichung zum Ziel', SB.num(SB.r2(d.isShare - d.target), 1) + ' PP', SB.cls(d.isShare - d.target)));

  /* Pies: Körbe mit Zielgewichtung */
  h += SB.piesBlock();

  /* Die grobe Zweiteilung in Aktien und ETFs ist nur solange nützlich,
     wie keine Pies da sind – sonst machen die Pies dasselbe genauer. */
  if (SB.state.pies.length) return h;

  if (d.error) {
    h += SB.card('<h2>Nächster Sparplan</h2>' + SB.note('Aufteilung nicht möglich: ' + E(d.error), 'e'));
  } else {
    h += SB.card('<h2>Nächster Sparplan über ' + SB.eur(d.rate) + '</h2>' +
      SB.row('In Einzelaktien', SB.eur(d.buyStock), '', 'big') +
      SB.row('In ETFs', SB.eur(d.buyEtf), '', 'big') +
      (d.rawNeed < 0 ? SB.note('Rechnerisch wären ' + SB.eur(-d.rawNeed) + ' Aktien zu viel im Depot – die Rate fließt daher vollständig in ETFs.', 'w') : '') +
      (d.rawNeed > d.rate ? SB.note('Um den Zielanteil sofort zu erreichen, fehlen ' + SB.eur(SB.r2(d.rawNeed - d.rate)) + '. Die Rate wird vollständig in Einzelaktien gelegt.', 'w') : '') +
      '<p class="tiny">Aktienkauf = (ETFs + Aktien + Grundrate) × Zielanteil − Aktien, begrenzt auf 0 bis zur Grundrate. Der Rest geht in ETFs.</p>');
  }
  return h;
};
})(window);
