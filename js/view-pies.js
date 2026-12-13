/* Sparblick · Pies (Portfolios mit Zielgewichtung) */
(function (w) {
'use strict';
var SB = w.SB, C = SB.calc, E = SB.esc;

function pies() { return SB.state.pies; }
function curPie() {
  var ps = pies();
  if (!ps.length) return null;
  for (var i = 0; i < ps.length; i++) if (ps[i].id === SB.ui.pie) return ps[i];
  SB.ui.pie = ps[0].id;
  return ps[0];
}
function idxOf(p) {
  var ps = pies();
  for (var i = 0; i < ps.length; i++) if (ps[i].id === p.id) return i;
  return -1;
}
function gainTxt(abs, pct) {
  return '<span class="' + SB.cls(abs) + '">' + SB.sign(abs) + ' <span class="tiny">' +
    (abs >= 0 ? '+' : '−') + SB.num(Math.abs(pct), 2) + ' %</span></span>';
}

/* ---------- Block für das Werkzeug „Depot & Pies“ ---------- */
SB.piesBlock = function () {
  var s = SB.state, ps = pies(), sum = C.pieSum(s), h = '';

  /* Überblick über alle Pies */
  var chips = ps.map(function (p) {
    return '<button type="button" data-act="pieSel" data-v="' + E(p.id) + '" aria-pressed="' +
      (p.id === SB.ui.pie) + '">' + E(p.name) + ' <span class="tiny">' + SB.eur0(C.pieTotal(p)) + '</span></button>';
  }).join('');

  h += SB.card('<h2>Portfolios (Pies)</h2>' +
    '<p class="sub">Eigene Körbe mit Zielgewichtung – Werte trägst du selbst ein. ' +
    'Sparblick fragt keine Kurse ab.</p>' +
    (ps.length
      ? SB.row('Wert aller Pies', SB.eur(sum.total), '', 'big') +
        SB.row('Davon Barmittel', SB.eur(sum.cash)) +
        SB.row('Eingezahlt (Kaufwert)', SB.eur(sum.cost)) +
        SB.row('Gewinn', gainTxt(sum.gain, sum.gainPct), '', 'strong') +
        (Math.abs(SB.r2(sum.total - SB.n(s.depot))) >= 0.01
          ? SB.note('Im Depotfeld stehen ' + SB.eur(s.depot) + ', die Pies ergeben ' + SB.eur(sum.total) + '.', 'w') +
            '<div class="btns">' + SB.btn('Depotwert aus Pies übernehmen', 'pieToDepot') + '</div>'
          : '') +
        '<div class="hr"></div><div class="pie-tab">' + chips + '</div>'
      : '<div class="empty">Noch keine Pie angelegt.</div>') +
    '<div class="field stack"><label>Neue Pie</label><span class="fin">' +
    SB.input('pieNew', 'text', (SB.ui.pieForm && SB.ui.pieForm.name) || '', { ph: 'z. B. Road to 1M' }) +
    SB.btn('Anlegen', 'pieAdd', { cls: 'btn-p' }) + '</span></div>');

  var p = curPie();
  if (!p) return h;

  /* Gewählte Pie */
  var rows = C.pieRows(p), total = C.pieTotal(p), g = C.pieGain(p), tsum = C.targetSum(p);
  var sorted = rows.slice().sort(function (a, b) { return b.target - a.target || b.value - a.value; });

  var segs = sorted.map(function (r, k) { return { label: r.name, value: r.value, cls: SB.pieCls(k) }; });
  if (SB.n(p.cash) > 0) segs.push({ label: 'Barmittel', value: SB.n(p.cash), cls: 'pie-cash' });

  var body = '<h2>' + E(p.name) + '</h2>' +
    SB.donut(segs, SB.eur0(total), '<span class="' + SB.cls(g.abs) + '">' + SB.sign(g.abs) + '</span>') +
    SB.row('Wert der Positionen', SB.eur(g.value)) +
    SB.row('Barmittel', SB.eur(p.cash)) +
    SB.row('Gesamtwert', SB.eur(total), '', 'strong big') +
    SB.row('Eingezahlt (Kaufwert)', SB.eur(g.cost)) +
    SB.row('Gewinn', gainTxt(g.abs, g.pct)) +
    (tsum > 0 && Math.abs(SB.r2(tsum - 100)) >= 0.01
      ? SB.note('Die Zielgewichte ergeben ' + SB.pct(tsum) + ' statt 100 %. Sparblick rechnet sie anteilig auf 100 % um.', 'w')
      : '');

  body += '<div class="hr"></div>' + SB.seg('pieTab', SB.ui.pieTab, [['hold', 'Bestände'], ['bal', 'Ausgleichen']]);

  if (!rows.length) {
    body += '<div class="empty" style="margin-top:11px">Noch keine Position in dieser Pie.</div>';
  } else if (SB.ui.pieTab === 'bal') {
    body += balBlock(p, rows);
  } else {
    body += holdBlock(p, sorted, total);
  }

  /* Position hinzufügen */
  var f = SB.ui.hdForm || {};
  body += '<div class="hr"></div><h3 style="font-size:15px;margin-bottom:8px">Position hinzufügen</h3>' +
    '<div class="field stack"><label>Name</label><span class="fin">' + SB.input('hdName', 'text', f.name || '', { ph: 'z. B. SPDR MSCI World' }) + '</span></div>' +
    '<div class="field"><label>Zielgewicht <span class="tiny">0–100</span></label><span class="fin">' +
    SB.input('hdTarget', 'pct', f.target || '', { ph: '0' }) + '<span class="unit">%</span></span></div>' +
    '<div class="field"><label>Aktueller Wert</label><span class="fin">' + SB.input('hdValue', 'money', f.value || '', { ph: '0,00' }) + '<span class="unit">€</span></span></div>' +
    '<div class="field"><label>Kaufwert <span class="tiny">für den Gewinn</span></label><span class="fin">' +
    SB.input('hdCost', 'money', f.cost || '', { ph: '0,00' }) + '<span class="unit">€</span></span></div>' +
    '<div class="btns">' + SB.btn('Position anlegen', 'hdAdd', { cls: 'btn-p' }) + '</div>';

  /* Einstellungen der Pie */
  var i = idxOf(p);
  body += '<details style="margin-top:13px"><summary>Einstellungen dieser Pie</summary><div style="margin-top:10px">' +
    SB.field('Name', 'pies.' + i + '.name', 'text', { wide: true }) +
    SB.field('Barmittel', 'pies.' + i + '.cash', 'money') +
    SB.field('Anteil an der Sparrate', 'pies.' + i + '.share', 'pct', { hint: '0–100' }) +
    '<div class="btns" style="margin-top:10px">' + SB.btn('Pie löschen', 'pieDel', { cls: 'btn-d' }) + '</div>' +
    '</div></details>';

  h += SB.card(body);

  /* Sparrate verteilen */
  h += planCard(s);
  return h;
};

/* Bestandsliste, nach Zielgewicht sortiert */
function holdBlock(p, sorted, total) {
  var i = idxOf(p);
  return '<div class="wlist" style="margin-top:11px">' + sorted.map(function (r, k) {
    var open = SB.ui.hdEdit === p.id + ':' + r.id;
    var head = '<div class="hold" data-act="hdPick" data-v="' + E(p.id + ':' + r.id) + '" role="button" tabindex="0">' +
      '<span class="dot ' + SB.pieCls(k) + '"></span>' +
      '<span><span class="nm">' + E(r.name) + '</span>' +
      '<span class="sub">' + SB.pct(r.is) + ' <span class="mut">/ Ziel ' + SB.pct(r.target) + '</span></span></span>' +
      '<span class="rt"><b>' + SB.eur(r.value) + '</b><span class="' + SB.cls(r.gain) + '">' + SB.sign(r.gain) + '</span></span>' +
      '</div>';
    if (!open) return head;
    return '<div class="item">' + head + '<div class="hr"></div>' +
      SB.field('Name', 'pies.' + i + '.holdings.' + r.i + '.name', 'text', { wide: true }) +
      SB.field('Zielgewicht', 'pies.' + i + '.holdings.' + r.i + '.target', 'pct', { hint: '0–100' }) +
      SB.field('Aktueller Wert', 'pies.' + i + '.holdings.' + r.i + '.value', 'money') +
      SB.field('Kaufwert', 'pies.' + i + '.holdings.' + r.i + '.cost', 'money') +
      '<div class="btns" style="margin-top:9px">' +
      SB.btn('Fertig', 'hdClose') +
      SB.btn('Position löschen', 'hdDel', { cls: 'btn-d', v: String(r.i) }) + '</div></div>';
  }).join('') + '</div>' +
  '<p class="tiny">Ist-Anteil = Wert der Position geteilt durch den Gesamtwert der Pie, Barmittel eingerechnet.</p>';
}

/* Ausgleich auf die Zielgewichtung */
function balBlock(p, rows) {
  var sorted = rows.slice().sort(function (a, b) { return a.diff - b.diff; });
  var buy = SB.r2(rows.reduce(function (a, r) { return a + Math.max(0, r.diff); }, 0));
  return '<p class="sub" style="margin-top:11px">Damit jede Position genau ihr Zielgewicht hält, ' +
    'ohne frisches Geld – nur durch Umschichten.</p>' +
    '<div class="scroll-x"><table class="tbl"><thead><tr><th>Position</th><th>Soll</th><th>Ist</th><th>Schritt</th></tr></thead><tbody>' +
    sorted.map(function (r) {
      return '<tr><td>' + E(r.name) + '</td><td>' + SB.eur(r.should) + '</td><td>' + SB.eur(r.value) + '</td>' +
        '<td class="' + SB.cls(r.diff) + '">' + (Math.abs(r.diff) < 0.005 ? 'passt' : (r.diff > 0 ? 'kaufen ' : 'abgeben ') + SB.eur(Math.abs(r.diff))) + '</td></tr>';
    }).join('') + '</tbody></table></div>' +
    (buy > 0
      ? SB.note('Umzuschichten sind ' + SB.eur(buy) + '. Barmittel bleiben dabei unangetastet.', 'i')
      : SB.note('Die Pie liegt bereits auf ihrer Zielgewichtung.', 'g'));
}

/* Sparrate über alle Pies verteilen */
function planCard(s) {
  var ps = pies();
  if (!ps.length) return '';
  var n = C.now(s);
  var amt = SB.kval ? SB.kval('pieAmt', SB.ui.pieAmt) : SB.ui.pieAmt;
  var val = (amt === '' || amt === null || amt === undefined) ? n.rates.depot : SB.parseNum(amt);
  if (!Number.isFinite(val) || val < 0) val = 0;
  var sp = C.pieSplit(val, SB.ui.pieMode, s);

  var amount = sp.amount;
  var tbl = sp.pies.map(function (o) {
    var head = '<tr><td><b>' + E(o.name) + '</b> <span class="tiny" style="white-space:nowrap">' + SB.pct(o.share, 0) + '</span></td>' +
      '<td colspan="2"><b>' + SB.eur(o.amount) + '</b></td></tr>';
    var lines = o.spread.filter(function (r) { return r.buy >= 0.005; }).map(function (r) {
      return '<tr><td style="padding-left:16px" class="mut">' + E(r.name) + '</td>' +
        '<td class="mut">' + SB.pct(r.target, 0) + '</td><td>' + SB.eur(r.buy) + '</td></tr>';
    }).join('');
    if (!lines) lines = '<tr><td style="padding-left:16px" colspan="3" class="mut">' +
      (!o.spread.length ? 'keine Position hinterlegt'
        : amount <= 0 ? 'kein Betrag eingetragen'
        : o.share <= 0 ? 'kein Anteil an der Sparrate'
        : 'nichts zu verteilen') + '</td></tr>';
    return head + lines;
  }).join('');

  return SB.card('<h2>Sparrate verteilen</h2>' +
    '<p class="sub">Wohin die nächste Einzahlung geht. Voreingestellt ist die Depotsparrate für ' +
    SB.ymDE(n.ym) + ': ' + SB.eur(n.rates.depot) + '.</p>' +
    '<div class="field"><label>Betrag</label><span class="fin">' +
    SB.input('pieAmt', 'money', (amt === undefined || amt === null || amt === '') ? SB.num(val) : amt, { ph: SB.num(n.rates.depot) }) +
    '<span class="unit">€</span></span></div>' +
    SB.seg('pieMode', SB.ui.pieMode, [['fix', 'Zum Ausgleich'], ['flat', 'Nach Zielgewicht']]) +
    (sp.shareSum <= 0
      ? SB.note('Keine Pie hat einen Anteil an der Sparrate. Trag ihn in den Einstellungen der Pie ein.', 'w')
      : (Math.abs(SB.r2(sp.shareSum - 100)) >= 0.01
        ? SB.note('Die Anteile der Pies ergeben ' + SB.pct(sp.shareSum) + '. Sparblick rechnet sie anteilig auf 100 % um.', 'w')
        : '')) +
    '<div class="scroll-x" style="margin-top:11px"><table class="tbl"><thead><tr><th>Pie / Position</th><th>Ziel</th><th>Betrag</th></tr></thead><tbody>' +
    tbl + '</tbody></table></div>' +
    '<p class="tiny">' + (SB.ui.pieMode === 'flat'
      ? 'Nach Zielgewicht: Der Betrag wird stur nach den Zielgewichten verteilt.'
      : 'Zum Ausgleich: Zuerst bekommen die Positionen Geld, die unter ihrem Zielgewicht liegen. Bleibt etwas übrig, geht es nach Zielgewicht weiter.') + '</p>');
}

/* ---------- Aktionen ---------- */
SB.actions['pieSel'] = function (el) { SB.ui.pie = el.dataset.v; SB.ui.hdEdit = null; SB.render(); };
SB.actions['pieTab'] = function (el) { SB.ui.pieTab = el.dataset.v; SB.render(); };
SB.actions['pieMode'] = function (el) { SB.ui.pieMode = el.dataset.v; SB.render(); };
SB.actions['hdClose'] = function () { SB.ui.hdEdit = null; SB.render(); };
SB.actions['hdPick'] = function (el) {
  SB.ui.hdEdit = SB.ui.hdEdit === el.dataset.v ? null : el.dataset.v;
  SB.render();
};

SB.actions['pieAdd'] = function () {
  var name = String(SB.kval('pieNew', SB.ui.pieForm && SB.ui.pieForm.name) || '').trim();
  if (!name) { SB.toast('Die Pie braucht einen Namen', 'bad'); return; }
  if (pies().length >= 50) { SB.toast('Mehr als 50 Pies gehen nicht', 'bad'); return; }
  var id = SB.uid();
  SB.state.pies.push({ id: id, name: name.slice(0, 60), cash: 0, share: 0, holdings: [] });
  SB.ui.pie = id; SB.ui.pieForm = null; SB.ui.hdEdit = null;
  SB.commit('Pie „' + name + '“ angelegt');
  SB.toast('Pie angelegt', 'ok');
};

SB.actions['pieDel'] = function () {
  var p = curPie(); if (!p) return;
  SB.confirm('Pie löschen?', '<p class="sub">„' + E(p.name) + '“ wird mit allen Positionen entfernt.</p>', function () {
    var i = idxOf(p);
    if (i < 0) return;
    SB.state.pies.splice(i, 1);
    SB.ui.pie = SB.state.pies.length ? SB.state.pies[0].id : null;
    SB.ui.hdEdit = null;
    SB.commit('Pie „' + p.name + '“ gelöscht');
    SB.toast('Pie gelöscht', 'ok');
  });
};

SB.actions['hdAdd'] = function () {
  var p = curPie(); if (!p) { SB.toast('Erst eine Pie anlegen', 'bad'); return; }
  var f = SB.ui.hdForm || {};
  var name = String(SB.kval('hdName', f.name) || '').trim();
  if (!name) { SB.toast('Die Position braucht einen Namen', 'bad'); return; }
  if (p.holdings.length >= 100) { SB.toast('Mehr als 100 Positionen gehen nicht', 'bad'); return; }
  function num(key, cur, lo, hi) {
    var raw = SB.kval(key, cur);
    if (raw === '' || raw === null || raw === undefined) return 0;
    var v = SB.parseNum(raw);
    if (!Number.isFinite(v)) return null;
    return SB.r2(Math.min(hi, Math.max(lo, v)));
  }
  var target = num('hdTarget', f.target, 0, 100);
  var value = num('hdValue', f.value, 0, 1e9);
  var cost = num('hdCost', f.cost, 0, 1e9);
  if (target === null || value === null || cost === null) { SB.toast('Bitte gültige Zahlen eintragen', 'bad'); return; }
  p.holdings.push({ id: SB.uid(), name: name.slice(0, 60), target: target, value: value, cost: cost });
  SB.ui.hdForm = null;
  SB.commit('Position „' + name + '“ angelegt');
  SB.toast('Position angelegt', 'ok');
};

SB.actions['hdDel'] = function (el) {
  var p = curPie(); if (!p) return;
  var k = +el.dataset.v, hd = p.holdings[k];
  if (!hd) return;
  SB.confirm('Position löschen?', '<p class="sub">„' + E(hd.name) + '“ wird aus „' + E(p.name) + '“ entfernt.</p>', function () {
    p.holdings.splice(k, 1);
    SB.ui.hdEdit = null;
    SB.commit('Position „' + hd.name + '“ gelöscht');
    SB.toast('Position gelöscht', 'ok');
  });
};

SB.actions['pieToDepot'] = function () {
  var t = C.pieSum(SB.state).total;
  SB.confirm('Depotwert überschreiben?', '<p class="sub">Der Depotwert wird von ' + SB.eur(SB.state.depot) + ' auf ' + SB.eur(t) + ' gesetzt.</p>', function () {
    SB.state.depot = t;
    SB.commit('Depotwert aus Pies übernommen');
    SB.toast('Depotwert auf ' + SB.eur(t) + ' gesetzt', 'ok');
  });
};
})(window);
