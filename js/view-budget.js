/* Sparblick · Budget */
(function (w) {
'use strict';
var SB = w.SB, C = SB.calc, E = SB.esc;

SB.views.budget = function () {
  var s = SB.state, n = C.now(s), u = SB.ui, h = '';
  var tele = C.teleOwn(s);
  var ym = u.month;

  h += SB.card('<h2>Einnahmen</h2>' +
    SB.field('Nettogehalt', 'salary', 'money') +
    SB.field('Spesentage', 'days', 'int', { unit: 'Tage', hint: '0–31' }) +
    SB.field('Tagessatz', 'perday', 'money') +
    SB.row('Spesen gesamt', SB.eur(SB.n(s.days) * SB.n(s.perday))) +
    SB.row('Einnahmen', SB.eur(n.income), '', 'strong big'));

  h += SB.card('<h2>Telekom</h2><p class="sub">Eigenanteil = Rechnung abzüglich der Erstattungen.</p>' +
    SB.field('Rechnung gesamt', 'tele', 'money') +
    SB.field('Erstattung Bruder', 'bro', 'money') +
    SB.field('Erstattung Schwester', 'sis', 'money') +
    SB.field('Erstattung Eltern', 'parents', 'money') +
    SB.row('Eigenanteil', SB.eur(tele), SB.cls(-tele), 'strong'));

  var list = s.costs.length ? '<div class="list">' + s.costs.map(function (c, i) {
    return '<div class="item"><div class="item-h"><span class="item-t">' + E(c[0] || '(ohne Namen)') + '</span><span class="item-v">' + SB.eur(c[1]) + '</span></div>' +
      '<div class="item-a">' + SB.btn('Ändern', 'cost-edit', { v: i, cls: 'btn-s' }) + SB.btn('Löschen', 'cost-del', { v: i, cls: 'btn-s btn-d' }) + '</div></div>';
  }).join('') + '</div>' : '<div class="empty">Noch keine monatlichen Ausgaben erfasst.</div>';

  h += SB.card('<h2>Monatliche Ausgaben</h2>' + list +
    '<div class="hr"></div>' +
    '<div class="grid2">' +
    '<div class="stack"><label>Bezeichnung</label>' + SB.input('costName', 'text', u.costName || '', { wide: true, ph: 'z. B. Fixkosten' }) + '</div>' +
    '<div class="stack"><label>Betrag im Monat</label>' + SB.input('costVal', 'money', u.costVal === undefined ? '' : u.costVal, { wide: true, ph: '0,00' }) + '</div></div>' +
    '<div class="btns">' + SB.btn(u.costEdit !== null && u.costEdit !== undefined ? 'Änderung übernehmen' : 'Ausgabe hinzufügen', 'cost-add', { cls: 'btn-p' }) +
    (u.costEdit !== null && u.costEdit !== undefined ? SB.btn('Abbrechen', 'cost-cancel') : '') + '</div>' +
    '<div class="hr"></div>' +
    SB.row('Summe der Posten', SB.eur(C.costSum(s))) +
    SB.row('Telekom-Eigenanteil', SB.eur(tele)) +
    SB.row('Grundkosten', SB.eur(C.baseCosts(s)), '', 'strong') +
    SB.row('Rest vor Zeitabschnitten', SB.eur(SB.r2(n.income - C.baseCosts(s))), SB.cls(n.income - C.baseCosts(s))));

  var delta = SB.r2(n.costs - C.baseCosts(s));
  h += '<section class="free-card"><div class="k">Zusätzlich frei im Monatsplan</div>' +
    '<div class="v">' + SB.eur(n.free) + '</div>' +
    '<div class="hr" style="background:rgba(255,255,255,.18)"></div>' +
    SB.row('Einnahmen', SB.eur(n.income)) +
    SB.row('Gültige Kosten' + (delta ? ' <span class="tiny">inkl. ' + SB.sign(delta) + ' aus Zeitabschnitten</span>' : ''), '− ' + SB.eur(n.costs)) +
    SB.row('Depotsparrate', '− ' + SB.eur(n.rates.depot)) +
    SB.row('Notgroschenrate', '− ' + SB.eur(n.rates.reserve)) +
    SB.row('Auszugsrate', '− ' + SB.eur(n.rates.move)) +
    '</section>';

  /* Plan gegen Ist */
  var spent = C.spentOf(ym, s), inc = C.incomeOf(ym, s), books = C.booksOf(ym, s).length;
  h += SB.card('<h2>Plan und Ist</h2><p class="sub">Planwerte und tatsächliche Buchungen werden getrennt geführt.</p>' +
    SB.monthPicker('bmonth', ym) +
    '<div class="hr"></div>' +
    SB.row('Plan: Kosten', SB.eur(n.costs)) +
    SB.row('Ist: Ausgaben in ' + SB.ymShort(ym), SB.eur(spent)) +
    SB.row('Abweichung', SB.sign(SB.r2(n.costs - spent)), SB.cls(n.costs - spent)) +
    '<div class="hr"></div>' +
    SB.row('Plan: Einnahmen', SB.eur(n.income)) +
    SB.row('Ist: Eingänge in ' + SB.ymShort(ym), SB.eur(inc)) +
    '<p class="tiny">' + books + ' Buchung' + (books === 1 ? '' : 'en') + ' in diesem Monat erfasst. Buchungen pflegst du unter „Alltag → Ausgaben & Buchungen“.</p>');
  return h;
};

SB.actions['cost-add'] = function () {
  var u = SB.ui, name = String(u.costName || '').trim();
  var val = SB.parseNum(u.costVal);
  if (!name) { SB.toast('Bitte eine Bezeichnung angeben', 'bad'); return; }
  if (!Number.isFinite(val)) { SB.toast('Bitte einen gültigen Betrag angeben', 'bad'); return; }
  if (u.costEdit !== null && u.costEdit !== undefined && SB.state.costs[u.costEdit]) {
    SB.state.costs[u.costEdit] = [name, SB.r2(val)];
    u.costEdit = null; u.costName = ''; u.costVal = '';
    SB.commit('Ausgabe „' + name + '“ geändert');
  } else {
    SB.state.costs.push([name, SB.r2(val)]);
    u.costName = ''; u.costVal = '';
    SB.commit('Ausgabe „' + name + '“ hinzugefügt');
  }
};
SB.actions['cost-edit'] = function (el) {
  var i = +el.dataset.v, c = SB.state.costs[i]; if (!c) return;
  SB.ui.costEdit = i; SB.ui.costName = c[0]; SB.ui.costVal = SB.num(c[1]);
  SB.render();
};
SB.actions['cost-cancel'] = function () { SB.ui.costEdit = null; SB.ui.costName = ''; SB.ui.costVal = ''; SB.render(); };
SB.actions['cost-del'] = function (el) {
  var i = +el.dataset.v, c = SB.state.costs[i]; if (!c) return;
  SB.confirm('Ausgabe löschen?', '<p class="sub">„' + E(c[0]) + '“ über ' + SB.eur(c[1]) + ' im Monat wird aus dem Budget entfernt.</p>', function () {
    SB.state.costs.splice(i, 1);
    if (SB.ui.costEdit === i) { SB.ui.costEdit = null; SB.ui.costName = ''; SB.ui.costVal = ''; }
    SB.commit('Ausgabe „' + c[0] + '“ gelöscht');
  }, 'Löschen');
};
SB.actions['bmonth'] = function (el) { SB.ui.month = SB.ymAdd(SB.ui.month, +el.dataset.v); SB.render(); };
})(window);
