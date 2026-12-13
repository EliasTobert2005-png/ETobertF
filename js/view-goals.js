/* Sparblick · Sparziele */
(function (w) {
'use strict';
var SB = w.SB, C = SB.calc, E = SB.esc;

function goalBlock(title, target, s) {
  var t = SB.n(target);
  if (t <= 0) return SB.row(title, '<span class="mut">kein Ziel gesetzt</span>');
  var r = C.reachMonth(t, { state: s });
  var txt;
  if (r.already) txt = SB.tag('bereits erreicht', 'g');
  else if (!r.reached) txt = '<span class="mut">nicht innerhalb von 100 Jahren</span>';
  else txt = SB.ymDE(r.month) + ' <span class="tiny">(in ' + Math.floor(r.i / 12) + ' J ' + (r.i % 12) + ' M)</span>';
  return SB.row(title + ' <span class="tiny">' + SB.eur0(t) + '</span>', txt);
}

SB.views.goals = function () {
  var s = SB.state, n = C.now(s), h = '';
  var rate = n.rates.depot, stockPart = SB.r2(rate * SB.n(s.stocks) / 100), etfPart = SB.r2(rate - stockPart);

  h += SB.card('<h2>Depotsparrate</h2>' +
    SB.field('Sparrate im Monat', 'monthly', 'money') +
    SB.field('Einzelaktienanteil', 'stocks', 'pct', { hint: '0–100' }) +
    SB.field('Erwartete Jahresrendite', 'ret', 'pct', { hint: '−50 bis +50' }) +
    '<div class="hr"></div>' +
    SB.row('Einzelaktien', SB.eur(stockPart) + ' <span class="tiny">' + SB.pct(s.stocks, 0) + '</span>') +
    SB.row('ETF-Rest', SB.eur(etfPart) + ' <span class="tiny">' + SB.pct(100 - SB.n(s.stocks), 0) + '</span>') +
    (rate !== SB.n(s.monthly) ? SB.note('Ein Zeitabschnitt setzt für ' + SB.ymDE(n.ym) + ' die Rate auf ' + SB.eur(rate) + '.', 'i') : ''));

  h += SB.card('<h2>Rücklagen</h2>' +
    SB.field('Ziel Notgroschen', 'resGoal', 'money') +
    SB.field('Monatsrate Notgroschen', 'resRate', 'money') +
    '<div class="hr"></div>' +
    SB.field('Ziel Auszugstopf', 'moveGoal', 'money') +
    SB.field('Monatsrate Auszugstopf', 'moveRate', 'money'));

  h += SB.card('<h2>Vermögensziele</h2><p class="sub">Für die Prognose zählen Depot und Notgroschen.</p>' +
    SB.field('Vermögensziel 1', 'goal', 'money') +
    SB.field('Vermögensziel 2', 'goal2', 'money') +
    '<div class="hr"></div>' +
    goalBlock('Ziel 1 erreicht', s.goal, s) +
    goalBlock('Ziel 2 erreicht', s.goal2, s));

  /* Zehnjahreskurve */
  var sim = C.simulate(120, { state: s });
  var years = sim.filter(function (r) { return r.i % 12 === 0; });
  var end = sim.length ? sim[sim.length - 1] : null;
  var startW = SB.r2(SB.n(s.depot) + SB.n(s.reserve));
  var paid = SB.r2(sim.reduce(function (a, r) { return a + r.pay.depot + r.pay.reserve; }, 0));

  h += '<section class="chart-card"><h2>Prognose über zehn Jahre</h2>' +
    '<p class="sub">Depot + Notgroschen, ab ' + SB.ymDE(SB.ymAdd(n.ym, 1)) + ' mit den jeweils gültigen Raten.</p>' +
    '<div style="margin-top:12px"><div class="k sub">Endwert nach 10 Jahren</div>' +
    '<div class="big-v">' + SB.eur(end ? end.wealth : startW) + '</div></div>' +
    '<div style="margin-top:10px">' + SB.chart(years.map(function (r) {
      return { date: SB.lastDayISO(r.month), t: SB.ms(SB.lastDayISO(r.month)), v: r.wealth, src: SB.ymDE(r.month) };
    })) + '</div>' +
    '<div style="margin-top:12px">' +
    SB.row('Heute', SB.eur(startW)) +
    SB.row('Eingezahlt in 10 Jahren', SB.eur(paid)) +
    SB.row('Davon Wertzuwachs', SB.eur(SB.r2((end ? end.wealth : startW) - startW - paid))) +
    '</div>' +
    '<details style="margin-top:12px"><summary>Jahreswerte</summary><div style="margin-top:10px">' +
    years.map(function (r) {
      return SB.row('Jahr ' + (r.i / 12) + ' <span class="tiny">' + SB.ymShort(r.month) + '</span>',
        SB.eur(r.wealth) + ' <span class="tiny">D ' + SB.eur0(r.depot) + ' · N ' + SB.eur0(r.reserve) + '</span>');
    }).join('') + '</div></details>' +
    '<div class="chart-note" style="margin-top:12px">Modellrechnung <b>vor Steuern und Gebühren</b>. ' +
    'Das Depot wächst monatlich mit ' + SB.pct(s.ret, 1) + ' p. a.; die Einzahlung erfolgt jeweils am Monatsende. ' +
    'Der Notgroschen wird unverzinst bis zur Zielhöhe aufgefüllt.</div></section>';

  if (s.autoShare !== null) {
    h += SB.card(SB.note('Die <b>Zielumleitung</b> ist mit ' + SB.pct(s.autoShare, 0) + ' aktiv und in dieser Prognose berücksichtigt. ' +
      'Einstellungen unter „Alltag → Zielumleitung“.', 'g'));
  }
  return h;
};
})(window);
