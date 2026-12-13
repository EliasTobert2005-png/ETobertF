/* Sparblick · Planer */
(function (w) {
'use strict';
var SB = w.SB, C = SB.calc, E = SB.esc;

function rateTxt(v) { return (v === null || v === undefined) ? '<span class="mut">erbt</span>' : (SB.n(v) === 0 ? '<b>stoppt</b>' : SB.eur(v)); }

SB.views.planner = function () {
  var s = SB.state, u = SB.ui, h = '', ym = u.month;
  var r = C.ratesAt(ym, s), costs = C.costsAt(ym, s), free = C.freeAt(ym, s);
  var base = C.baseCosts(s), delta = SB.r2(costs - base);

  /* ---- Monat ---- */
  h += SB.card('<h2>Finanzplaner</h2>' + SB.monthPicker('pmonth', ym) +
    '<div class="hr"></div>' +
    SB.row('Einnahmen', SB.eur(C.income(s))) +
    SB.row('Kosten' + (delta ? ' <span class="tiny">' + SB.sign(delta) + ' gegenüber heute</span>' : ''), '− ' + SB.eur(costs)) +
    SB.row('Depotsparrate', '− ' + SB.eur(r.depot)) +
    SB.row('Notgroschenrate', '− ' + SB.eur(r.reserve)) +
    SB.row('Auszugsrate', '− ' + SB.eur(r.move)) +
    SB.row('Rest', SB.eur(free), SB.cls(free), 'strong big'));

  /* ---- Zeitabschnitte ---- */
  var ph = s.phases.slice().sort(function (a, b) { return a.month < b.month ? -1 : 1; });
  var list = ph.length ? '<div class="list">' + ph.map(function (p, i) {
    var idx = s.phases.indexOf(p);
    var cum = C.costsAt(p.month, s);
    return '<div class="item"><div class="item-h"><span class="item-t">' + E(p.name || 'Abschnitt') + '</span>' +
      '<span class="item-v">' + SB.ymShort(p.month) + '</span></div>' +
      '<div class="item-s">Kosten ' + SB.sign(p.delta) + ' → ' + SB.eur(cum) + ' · Depot ' + rateTxt(p.depot) + ' · Notgroschen ' + rateTxt(p.reserve) + ' · Auszug ' + rateTxt(p.move) + '</div>' +
      '<div class="item-s">Rest ab Start: <b>' + SB.eur(C.freeAt(p.month, s)) + '</b></div>' +
      '<div class="item-a">' + SB.btn('Bearbeiten', 'ph-edit', { v: idx, cls: 'btn-s' }) +
      SB.btn('Zum Monat', 'ph-go', { v: p.month, cls: 'btn-s' }) +
      SB.btn('Löschen', 'ph-del', { v: idx, cls: 'btn-s btn-d' }) + '</div></div>';
  }).join('') + '</div>' : '<div class="empty">Noch keine Zeitabschnitte. Typische Übergänge: Ende des Auto-Abos, gefüllter Notgroschen, höhere Depotrate, eigene Wohnung.</div>';

  var f = u.phForm || {};
  h += SB.card('<h2>Zeitabschnitte</h2>' +
    '<p class="sub">Kostenänderungen kumulieren ab dem Startmonat. Neue Raten ersetzen alte, leere Felder erben den Vorwert, 0 stoppt die Rate.</p>' +
    list + '<div class="hr"></div>' +
    '<h3>' + (u.phEdit !== null && u.phEdit !== undefined ? 'Abschnitt bearbeiten' : 'Neuer Abschnitt') + '</h3>' +
    '<div class="grid2">' +
    '<div class="stack"><label>Startmonat</label>' + SB.input('phMonth', 'month', f.month || SB.ymAdd(SB.nowYM(), 1), { wide: true }) + '</div>' +
    '<div class="stack"><label>Bezeichnung</label>' + SB.input('phName', 'text', f.name || '', { wide: true, ph: 'z. B. Auto-Abo endet' }) + '</div>' +
    '<div class="stack"><label>Kostenänderung (± €)</label>' + SB.input('phDelta', 'money', f.delta === undefined ? '' : f.delta, { wide: true, ph: 'z. B. -250' }) + '</div>' +
    '<div class="stack"><label>Depotrate (leer = erbt)</label>' + SB.input('phDepot', 'money', f.depot === undefined ? '' : f.depot, { wide: true, ph: 'leer' }) + '</div>' +
    '<div class="stack"><label>Notgroschenrate (leer = erbt)</label>' + SB.input('phReserve', 'money', f.reserve === undefined ? '' : f.reserve, { wide: true, ph: 'leer' }) + '</div>' +
    '<div class="stack"><label>Auszugsrate (leer = erbt)</label>' + SB.input('phMove', 'money', f.move === undefined ? '' : f.move, { wide: true, ph: 'leer' }) + '</div>' +
    '</div>' +
    '<div class="btns">' + SB.btn(u.phEdit !== null && u.phEdit !== undefined ? 'Änderung übernehmen' : 'Abschnitt anlegen', 'ph-save', { cls: 'btn-p' }) +
    (u.phEdit !== null && u.phEdit !== undefined ? SB.btn('Abbrechen', 'ph-cancel') : '') + '</div>');

  /* ---- Auszugstermin ---- */
  var d = C.deadline(s);
  var dh = SB.field('Zieltermin Auszug', 'deadline', 'month', { unit: '' });
  if (!d.ok && d.why === 'none') dh += SB.note('Lege einen Zieltermin fest, um die nötige Monatsrate zu berechnen.', 'i');
  else if (!d.ok && d.why === 'past') dh += SB.note('Der Zieltermin ' + SB.ymDE(d.deadline) + ' liegt nicht in der Zukunft. Bitte einen späteren Monat wählen.', 'e');
  else if (d.done) dh += SB.note('Das Auszugsziel von ' + SB.eur(s.moveGoal) + ' ist bereits erreicht.', 'g');
  else {
    dh += '<div class="hr"></div>' +
      SB.row('Monate bis zum Termin', d.months + ' <span class="tiny">' + SB.ymShort(SB.nowYM()) + ' – ' + SB.ymShort(SB.ymAdd(d.deadline, -1)) + '</span>') +
      SB.row('Fehlbetrag', SB.eur(d.gap)) +
      SB.row('Nötige Monatsrate', SB.eur(d.need), '', 'strong big') +
      SB.row('Geplanter Endstand', SB.eur(d.end)) +
      SB.row('Gegenüber Ziel', SB.sign(d.diff), SB.cls(d.diff));
    if (d.reachable) dh += SB.note('In jedem Monat reichen der freie Betrag plus die eingeplante Auszugsrate für ' + SB.eur(d.need) + ' aus.', 'g');
    else dh += SB.note('In ' + d.tight.length + ' Monat' + (d.tight.length === 1 ? '' : 'en') + ' reicht der freie Betrag plus Auszugsrate nicht für ' + SB.eur(d.need) + ': ' +
      E(d.tight.slice(0, 6).map(SB.ymShort).join(', ')) + (d.tight.length > 6 ? ' …' : '') + '.', 'w');
    dh += '<details style="margin-top:10px"><summary class="sub">Monatsübersicht</summary><div class="scroll-x" style="margin-top:8px"><table class="tbl"><thead><tr><th>Monat</th><th>Frei</th><th>Rate</th><th>Spielraum</th></tr></thead><tbody>' +
      d.rows.map(function (x) {
        return '<tr><td>' + SB.ymShort(x.month) + '</td><td>' + SB.num(x.free) + '</td><td>' + SB.num(x.rate) + '</td><td class="' + (x.ok ? 'pos' : 'neg') + '">' + SB.num(x.head) + '</td></tr>';
      }).join('') + '</tbody></table></div></details>';
  }
  h += SB.card('<h2>Auszugstermin prüfen</h2>' + dh);

  /* ---- Monatsabschluss ---- */
  var cl = s.closings[ym], pre = u.closeForm || {};
  var preSpent = pre.spent !== undefined ? pre.spent : (cl ? SB.num(cl.spent) : SB.num(C.spentOf(ym, s)));
  var preDaily = pre.daily !== undefined ? pre.daily : (cl ? SB.num(cl.daily) : SB.num(C.dailyOf(ym, s)));
  var keys = Object.keys(s.closings).sort().reverse();

  h += SB.card('<h2>Monatsabschluss</h2>' +
    '<p class="sub">Hält Kontostände, Ist-Ausgaben und den damaligen Kostenplan fest. Die aktuellen Stände bleiben unverändert.</p>' +
    SB.monthPicker('cmonth', ym, { label: 'Abschlussmonat' }) +
    (cl ? SB.note('Für ' + SB.ymDE(ym) + ' liegt bereits ein Abschluss vor (' + SB.eur(cl.depot + cl.reserve + cl.move) + ').', 'w') : '') +
    '<div class="grid2" style="margin-top:12px">' +
    '<div class="stack"><label>Depot</label>' + SB.input('clDepot', 'money', pre.depot !== undefined ? pre.depot : SB.num(cl ? cl.depot : s.depot), { wide: true }) + '</div>' +
    '<div class="stack"><label>Notgroschen</label>' + SB.input('clReserve', 'money', pre.reserve !== undefined ? pre.reserve : SB.num(cl ? cl.reserve : s.reserve), { wide: true }) + '</div>' +
    '<div class="stack"><label>Auszugstopf</label>' + SB.input('clMove', 'money', pre.move !== undefined ? pre.move : SB.num(cl ? cl.move : s.move), { wide: true }) + '</div>' +
    '<div class="stack"><label>Ist-Ausgaben</label>' + SB.input('clSpent', 'money', preSpent, { wide: true }) + '</div>' +
    '<div class="stack"><label>davon Alltag</label>' + SB.input('clDaily', 'money', preDaily, { wide: true }) + '</div>' +
    '<div class="stack"><label>Kostenplan damals</label>' + SB.input('clBudget', 'money', pre.budget !== undefined ? pre.budget : SB.num(cl ? cl.budget : costs), { wide: true }) + '</div>' +
    '</div>' +
    '<p class="tiny">Aus den Buchungen vorbelegt: Ausgaben ' + SB.eur(C.spentOf(ym, s)) + ', davon Alltag ' + SB.eur(C.dailyOf(ym, s)) + '.</p>' +
    '<div class="btns">' + SB.btn('Abschluss speichern', 'cl-save', { cls: 'btn-p' }) + SB.btn('Aus Buchungen füllen', 'cl-fill') + '</div>' +
    '<div class="hr"></div><h3>Historie</h3>' +
    (keys.length ? '<div class="list">' + keys.map(function (m) {
      var c = s.closings[m];
      return '<div class="item"><div class="item-h"><span class="item-t">' + SB.ymDE(m) + '</span><span class="item-v">' + SB.eur(c.depot + c.reserve + c.move) + '</span></div>' +
        '<div class="item-s">Depot ' + SB.eur(c.depot) + ' · Notgroschen ' + SB.eur(c.reserve) + ' · Auszug ' + SB.eur(c.move) + '</div>' +
        '<div class="item-s">Ausgaben ' + SB.eur(c.spent) + ' (Alltag ' + SB.eur(c.daily) + ') · Plan ' + SB.eur(c.budget) + ' · ' +
        '<span class="' + SB.cls(c.budget - c.spent) + '">' + SB.sign(SB.r2(c.budget - c.spent)) + '</span></div>' +
        '<div class="item-a">' + SB.btn('Laden', 'cl-load', { v: m, cls: 'btn-s' }) + SB.btn('Löschen', 'cl-del', { v: m, cls: 'btn-s btn-d' }) + '</div></div>';
    }).join('') + '</div>' : '<div class="empty">Noch keine Monatsabschlüsse. Jeder Abschluss ergänzt den Vermögensverlauf.</div>'));

  /* ---- Was wäre, wenn? ---- */
  var wf = u.whatIf || {};
  var incl = wf.incl === undefined ? '' : wf.incl, al = wf.alone === undefined ? '' : wf.alone, sh = wf.shared === undefined ? '' : wf.shared;
  var W = C.whatIf(s, SB.parseNum(incl) || 0, SB.parseNum(al) || 0, SB.parseNum(sh) || 0);
  h += SB.card('<h2>Was wäre, wenn?</h2>' +
    '<p class="sub">Vergleicht allein wohnen und mit Bruder. Der Plan bleibt unverändert.</p>' +
    '<div class="grid2">' +
    '<div class="stack"><label>Bisher enthaltene Wohnkosten</label>' + SB.input('wfIncl', 'money', incl, { wide: true, ph: '0,00' }) + '</div>' +
    '<div class="stack"><label>Neue Wohnkosten: allein</label>' + SB.input('wfAlone', 'money', al, { wide: true, ph: '0,00' }) + '</div>' +
    '<div class="stack"><label>Neue Wohnkosten: mit Bruder</label>' + SB.input('wfShared', 'money', sh, { wide: true, ph: '0,00' }) + '</div>' +
    '</div><div class="hr"></div>' +
    SB.row('Frei heute', SB.eur(W.base)) +
    SB.row('Allein wohnen', SB.eur(W.alone), SB.cls(W.alone), 'big') +
    SB.row('Mit Bruder', SB.eur(W.shared), SB.cls(W.shared), 'big') +
    SB.row('Unterschied', SB.sign(W.diff), SB.cls(W.diff), 'strong'));

  /* ---- Darstellung ---- */
  var th = SB.theme(), nowT = SB.themeNow();
  h += SB.card('<h2>Darstellung</h2>' +
    '<p class="sub">Gilt nur für dieses Gerät und steht nicht in der Sicherung.</p>' +
    SB.seg('theme', th, [['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']]) +
    SB.row('Gerade aktiv', nowT === 'dark' ? 'Dunkel' : 'Hell') +
    (th === 'auto' ? '<p class="tiny">Automatisch folgt der Systemeinstellung und wechselt mit ihr mit.</p>'
                   : '<p class="tiny">Die Systemeinstellung wird übergangen.</p>'));

  /* ---- Datensicherung ---- */
  var lb = SB.meta && SB.meta.lastBackup;
  var since = lb ? SB.daysBetween(lb, SB.today()) : null;
  var warn = (!lb && SB.dirtyCount > 0) || (since !== null && since >= 30);
  h += SB.card('<h2>Datensicherung</h2>' +
    '<p class="sub">Die Sicherung liegt als Klartext-JSON auf deinem Gerät. Bei neuer Webadresse hier wieder einlesen.</p>' +
    SB.row('Letzte Sicherung', lb ? SB.dateDE(lb) + ' <span class="tiny">vor ' + since + ' Tagen</span>' : '<span class="mut">noch keine</span>') +
    SB.row('Änderungen in dieser Sitzung', String(SB.dirtyCount)) +
    SB.row('Dateiname', E(SB.exportName())) +
    (warn ? SB.note('Erinnerung: Es ist Zeit für eine neue Sicherung.', 'w') : '') +
    '<div class="btns" style="margin-top:12px">' + SB.btn('Sicherung herunterladen', 'export', { cls: 'btn-p' }) + SB.btn('Sicherung laden', 'import') + '</div>' +
    '<p class="tiny">Bewahre die Datei privat auf – sie gehört weder in einen Chat noch in ein Projekt.</p>');
  return h;
};

/* ===== Aktionen ===== */
SB.actions['pmonth'] = function (el) { SB.ui.month = SB.ymAdd(SB.ui.month, +el.dataset.v); SB.render(); };
SB.actions['cmonth'] = function (el) { SB.ui.month = SB.ymAdd(SB.ui.month, +el.dataset.v); SB.ui.closeForm = null; SB.render(); };
SB.actions['ph-go'] = function (el) { SB.ui.month = el.dataset.v; SB.render(); };

function rateVal(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return null;
  var v = SB.parseNum(raw);
  return Number.isFinite(v) ? SB.r2(v) : null;
}
SB.actions['ph-save'] = function () {
  var u = SB.ui, f = u.phForm || {};
  var month = f.month || SB.ymAdd(SB.nowYM(), 1);
  if (!SB.isYM(month)) { SB.toast('Bitte einen gültigen Startmonat wählen', 'bad'); return; }
  var dup = SB.state.phases.findIndex(function (p) { return p.month === month; });
  if (dup >= 0 && dup !== u.phEdit) { SB.toast('Für ' + SB.ymDE(month) + ' gibt es bereits einen Abschnitt', 'bad'); return; }
  var dRaw = f.delta, delta = (dRaw === undefined || String(dRaw).trim() === '') ? 0 : SB.parseNum(dRaw);
  if (!Number.isFinite(delta)) { SB.toast('Kostenänderung ist keine gültige Zahl', 'bad'); return; }
  var obj = {
    month: month, name: String(f.name || '').trim() || 'Abschnitt', delta: SB.r2(delta),
    depot: rateVal(f.depot), reserve: rateVal(f.reserve), move: rateVal(f.move)
  };
  if (u.phEdit !== null && u.phEdit !== undefined && SB.state.phases[u.phEdit]) SB.state.phases[u.phEdit] = obj;
  else SB.state.phases.push(obj);
  SB.state.phases.sort(function (a, b) { return a.month < b.month ? -1 : 1; });
  u.phEdit = null; u.phForm = null;
  SB.commit('Zeitabschnitt „' + obj.name + '“ gespeichert');
};
SB.actions['ph-edit'] = function (el) {
  var i = +el.dataset.v, p = SB.state.phases[i]; if (!p) return;
  SB.ui.phEdit = i;
  SB.ui.phForm = {
    month: p.month, name: p.name, delta: SB.num(p.delta),
    depot: p.depot === null ? '' : SB.num(p.depot),
    reserve: p.reserve === null ? '' : SB.num(p.reserve),
    move: p.move === null ? '' : SB.num(p.move)
  };
  SB.render();
};
SB.actions['ph-cancel'] = function () { SB.ui.phEdit = null; SB.ui.phForm = null; SB.render(); };
SB.actions['ph-del'] = function (el) {
  var i = +el.dataset.v, p = SB.state.phases[i]; if (!p) return;
  SB.confirm('Zeitabschnitt löschen?', '<p class="sub">„' + E(p.name) + '“ ab ' + SB.ymDE(p.month) + ' wird entfernt. Spätere Monate rechnen dann ohne diese Änderung.</p>', function () {
    SB.state.phases.splice(i, 1);
    if (SB.ui.phEdit === i) { SB.ui.phEdit = null; SB.ui.phForm = null; }
    SB.commit('Zeitabschnitt gelöscht');
  }, 'Löschen');
};

SB.actions['cl-fill'] = function () {
  var ym = SB.ui.month, s = SB.state;
  SB.ui.closeForm = {
    depot: SB.num(s.depot), reserve: SB.num(s.reserve), move: SB.num(s.move),
    spent: SB.num(C.spentOf(ym, s)), daily: SB.num(C.dailyOf(ym, s)), budget: SB.num(C.costsAt(ym, s))
  };
  SB.render(); SB.toast('Aus Buchungen vorbelegt');
};
SB.actions['cl-save'] = function () {
  var ym = SB.ui.month, s = SB.state, f = SB.ui.closeForm || {};
  function g(k, fb) { var v = f[k] !== undefined ? SB.parseNum(f[k]) : fb; return Number.isFinite(v) ? SB.r2(v) : fb; }
  var cl = s.closings[ym];
  var o = {
    depot: g('depot', cl ? cl.depot : SB.n(s.depot)),
    reserve: g('reserve', cl ? cl.reserve : SB.n(s.reserve)),
    move: g('move', cl ? cl.move : SB.n(s.move)),
    spent: g('spent', C.spentOf(ym, s)),
    daily: g('daily', C.dailyOf(ym, s)),
    budget: g('budget', C.costsAt(ym, s))
  };
  if (o.daily > o.spent + 0.005) { SB.toast('Der Alltagsanteil darf die Gesamtausgaben nicht übersteigen', 'bad'); return; }
  function go() {
    SB.state.closings[ym] = o;
    SB.ui.closeForm = null;
    SB.commit('Monatsabschluss ' + SB.ymDE(ym) + ' gespeichert');
  }
  if (cl) SB.confirm('Abschluss überschreiben?', '<p class="sub">Für ' + SB.ymDE(ym) + ' liegt bereits ein Abschluss vor. Er wird durch die neuen Werte ersetzt.</p>', go, 'Überschreiben');
  else go();
};
SB.actions['cl-load'] = function (el) {
  var m = el.dataset.v, c = SB.state.closings[m]; if (!c) return;
  SB.ui.month = m;
  SB.ui.closeForm = { depot: SB.num(c.depot), reserve: SB.num(c.reserve), move: SB.num(c.move), spent: SB.num(c.spent), daily: SB.num(c.daily), budget: SB.num(c.budget) };
  SB.render();
};
SB.actions['cl-del'] = function (el) {
  var m = el.dataset.v; if (!SB.state.closings[m]) return;
  SB.confirm('Abschluss löschen?', '<p class="sub">Der Monatsabschluss ' + SB.ymDE(m) + ' wird entfernt und verschwindet aus dem Vermögensverlauf.</p>', function () {
    delete SB.state.closings[m];
    SB.commit('Monatsabschluss ' + SB.ymDE(m) + ' gelöscht');
  }, 'Löschen');
};
})(window);
