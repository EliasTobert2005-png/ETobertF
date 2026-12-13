/* Sparblick · Übersicht */
(function (w) {
'use strict';
var SB = w.SB, C = SB.calc, E = SB.esc;

function progress(title, val, goal, rate, s) {
  var gap = SB.r2(SB.n(goal) - SB.n(val)), badge, sub;
  if (SB.n(goal) <= 0) { badge = SB.tag('kein Ziel', 'n'); sub = 'Lege unter „Sparziele“ ein Ziel fest.'; }
  else if (gap <= 0) { badge = SB.tag('erreicht', 'g'); sub = 'Ziel ' + SB.eur(goal) + ' vollständig erfüllt.'; }
  else if (SB.n(rate) <= 0) { badge = SB.tag('Sparrate fehlt', 'e'); sub = 'Noch ' + SB.eur(gap) + ' offen – ohne Monatsrate wird das Ziel nicht erreicht.'; }
  else {
    var m = Math.ceil(gap / SB.n(rate));
    badge = SB.tag('noch ' + m + ' ' + (m === 1 ? 'Monat' : 'Monate'), 'n');
    sub = 'Noch ' + SB.eur(gap) + ' offen · ' + SB.eur(rate) + ' im Monat · voraussichtlich ' + SB.ymDE(SB.ymAdd(SB.nowYM(), m));
  }
  return '<div class="prog">' +
    '<div class="row"><span class="lab">' + E(title) + ' ' + badge + '</span><span class="val">' + SB.eur(val) + ' / ' + SB.eur(goal) + '</span></div>' +
    '<div style="margin-top:7px">' + SB.bar(val, goal) + '</div>' +
    '<p class="tiny" style="margin-top:6px">' + sub + '</p></div>';
}

SB.views.overview = function () {
  var s = SB.state, n = C.now(s), u = SB.ui;
  var all = C.series(u.series, s);
  var pts = C.seriesRange(all, u.range);
  var cur = pts.length ? pts[pts.length - 1].v : 0;
  var first = pts.length ? pts[0].v : 0;
  var delta = SB.r2(cur - first);
  var h = '';

  /* --- Diagramm --- */
  var chart = '<h2>Vermögensverlauf</h2>' +
    '<div style="margin-top:10px">' + SB.seg('series', u.series, [['depot', 'Depot'], ['reserve', 'Notgroschen'], ['move', 'Auszugstopf'], ['total', 'Gesamt']]) + '</div>' +
    '<div style="margin-top:8px">' + SB.seg('range', u.range, [['3m', '3M'], ['1j', '1J'], ['all', 'Alle']]) + '</div>' +
    '<div style="margin-top:14px"><div class="k sub">' + E(C.seriesKeys[u.series]) + ' heute</div>' +
    '<div class="big-v">' + SB.eur(cur) + '</div>' +
    '<div class="sub" style="margin-top:2px">' + (pts.length > 1
      ? 'Änderung seit ' + SB.dateDE(pts[0].date) + ': <b style="color:' + (delta < 0 ? '#FFB4C0' : '#A1EFE0') + '">' + SB.sign(delta) + '</b>'
      : 'Noch keine Änderung messbar') + '</div></div>' +
    '<div style="margin-top:10px">' + SB.chart(pts) + '</div>';

  if (all.length <= 1) {
    chart += '<div class="chart-note" style="margin-top:10px"><b>Erster Messpunkt.</b> Der Verlauf zeigt bisher nur den heutigen Stand. ' +
      'Jeder <b>Monatsabschluss</b> (Planer → Monatsabschluss) ergänzt den Verlauf um einen weiteren, zeitgenauen Punkt.</div>';
  }
  chart += '<details style="margin-top:12px"><summary>Messwerte (' + pts.length + ')</summary><div style="margin-top:10px">' +
    pts.slice().reverse().map(function (p) {
      return SB.row(E(SB.dateDE(p.date)) + ' <span class="tiny">' + E(p.src) + '</span>', SB.eur(p.v));
    }).join('') + '</div></details>';
  h += '<section class="chart-card">' + chart + '</section>';

  /* --- Freier Betrag --- */
  h += '<section class="free-card"><div class="k">Zusätzlich frei im Monatsplan</div>' +
    '<div class="v">' + SB.eur(n.free) + '</div>' +
    '<p class="k" style="margin-top:4px">' + SB.ymDE(n.ym) + (n.free < 0 ? ' · Der Plan ist nicht gedeckt' : '') + '</p>' +
    '<div class="hr" style="background:rgba(255,255,255,.18)"></div>' +
    SB.row('Gesamtvermögen', SB.eur(n.total), '', 'big') +
    SB.row('Einnahmen', SB.eur(n.income)) +
    SB.row('Ausgaben', '− ' + SB.eur(n.costs)) +
    SB.row('Sparraten', '− ' + SB.eur(n.saveSum)) +
    '</section>';

  /* --- Details --- */
  h += SB.card('<h2>Monat ' + SB.ymDE(n.ym) + '</h2>' +
    SB.row('Nettogehalt', SB.eur(s.salary)) +
    SB.row('Spesen (' + SB.num(s.days, 0) + ' × ' + SB.eur(s.perday) + ')', SB.eur(SB.n(s.days) * SB.n(s.perday))) +
    SB.row('Grundkosten', '− ' + SB.eur(n.costs)) +
    SB.row('Depotsparrate', '− ' + SB.eur(n.rates.depot)) +
    SB.row('Notgroschenrate', '− ' + SB.eur(n.rates.reserve)) +
    SB.row('Auszugsrate', '− ' + SB.eur(n.rates.move)) +
    SB.row('Frei', SB.eur(n.free), SB.cls(n.free), 'strong big'));

  /* --- Rücklagen --- */
  h += SB.card('<h2>Rücklagen</h2>' +
    progress('Notgroschen', s.reserve, s.resGoal, n.rates.reserve, s) +
    progress('Auszugstopf', s.move, s.moveGoal, n.rates.move, s));

  /* --- Stände --- */
  h += SB.card('<h2>Kontostände</h2><p class="sub">Die Summe dieser drei Stände ergibt das Gesamtvermögen.</p>' +
    SB.field('Trading 212 (Depot)', 'depot', 'money') +
    SB.field('C24 Notgroschen', 'reserve', 'money') +
    SB.field('Auszugstopf', 'move', 'money') +
    SB.row('Gesamtvermögen', SB.eur(n.total), '', 'strong big'));

  if (SB.isEmpty) {
    h += SB.card('<h2>Noch keine Daten</h2><p class="sub">Starte leer, lade eine Sicherung oder probiere klar markierte Beispieldaten aus.</p>' +
      '<div class="btns">' + SB.btn('Beispieldaten laden', 'sample') + SB.btn('Sicherung laden', 'import') + '</div>');
  }
  return h;
};
})(window);
