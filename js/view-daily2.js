/* Sparblick · Alltag — Werkzeuge 7–13 */
(function (w) {
'use strict';
var SB = w.SB, C = SB.calc, E = SB.esc;

/* ===================== 7 · Dienstwagen ===================== */
SB.tools.car = function () {
  var s = SB.state, r = C.car(s), h = '';
  h += SB.card('<h2>Dienstwagen</h2>' +
    SB.field('Übernahme', 'extra.car.start', 'date') +
    SB.field('Rückgabe', 'extra.car.end', 'date') +
    SB.field('Kilometerlimit', 'extra.car.limit', 'int', { unit: 'km' }) +
    SB.field('Starttacho', 'extra.car.base', 'int', { unit: 'km' }) +
    SB.field('Ablesedatum', 'extra.car.read', 'date') +
    SB.field('Tachostand', 'extra.car.now', 'int', { unit: 'km' }));

  if (!r.ok) {
    h += SB.card('<h2>Auswertung</h2>' + SB.note('<b>Angaben unvollständig oder widersprüchlich:</b><br>' + r.errs.map(E).join('<br>'), 'e'));
    return h;
  }
  var over = r.gap < 0;
  h += '<section class="free-card"><div class="k">Voraussichtlich bei Rückgabe</div>' +
    '<div class="v">' + SB.km(r.proj) + '</div>' +
    '<p class="k" style="margin-top:4px">' + (over ? 'Das Limit wird um ' + SB.km(-r.gap) + ' überschritten' : 'Noch ' + SB.km(r.gap) + ' Abstand zum Limit') + '</p>' +
    '<div class="hr" style="background:rgba(255,255,255,.18)"></div>' +
    SB.row('Gefahren', SB.km(r.driven)) +
    SB.row('Übrig bis zum Limit', SB.km(r.left)) +
    SB.row('Tagesdurchschnitt', SB.num(r.perDay, 1) + ' km') + '</section>';

  h += SB.card('<h2>Details</h2>' +
    SB.row('Laufzeit gesamt', r.totalDays + ' Tage') +
    SB.row('Davon vergangen', r.elapsed + ' Tage') +
    SB.row('Verbleibend', r.restDays + ' Tage') +
    SB.row('Schnitt je Monat', SB.num(r.perMonth, 0) + ' km') +
    SB.row('Erlaubt ab jetzt je Tag', SB.num(r.allowedPerDay, 1) + ' km', '', 'strong') +
    (over ? SB.note('Bei gleichbleibendem Schnitt liegt die Hochrechnung ' + SB.km(-r.gap) + ' über dem Limit. Ab jetzt sind höchstens ' + SB.num(r.allowedPerDay, 1) + ' km je Tag möglich.', 'w')
          : SB.note('Bei gleichbleibendem Schnitt bleiben ' + SB.km(r.gap) + ' Reserve.', 'g')));
  return h;
};

/* ===================== 8 · Buchungsanalyse ===================== */
SB.tools.analysis = function () {
  var s = SB.state, a = C.analysis(s), h = '';
  h += SB.card('<h2>Buchungsanalyse</h2>' +
    SB.row('Telekom-Buchungen', String(a.tele.length)) +
    SB.row('Offene Erstattungen', SB.eur(a.openSum), a.openSum > 0 ? 'neg' : 'pos', 'strong big') +
    SB.row('Preisabweichungen', String(a.devs.length)) +
    SB.row('Jahreswirkung der Abweichungen', SB.sign(a.devYear), SB.cls(-a.devYear)));

  h += SB.card('<h2>Telekom & Erstattungen</h2>' +
    (a.tele.length ? '<div class="list">' + a.tele.map(function (t) {
      var ci = s.extra.books.indexOf(t.book);
      return '<div class="item"><div class="item-h"><span class="item-t">' + E(t.book.name) + '</span><span class="item-v">' + SB.eur(t.want) + '</span></div>' +
        '<div class="item-s">' + SB.dateDE(t.book.date) + ' · erstattet ' + SB.eur(t.got) + ' · offen <b class="' + (t.open > 0 ? 'neg' : 'pos') + '">' + SB.eur(Math.max(0, t.open)) + '</b></div>' +
        (t.linked.length ? '<div class="item-s">Zugeordnet: ' + t.linked.map(function (l) {
          var li = s.extra.books.indexOf(l);
          return E(l.name || 'Gutschrift') + ' ' + SB.eur(l.value) + ' ' + SB.btn('lösen', 'an-unlink', { v: li, cls: 'btn-s' });
        }).join(' · ') + '</div>' : '') +
        (t.open > 0.005 && t.cands.length ? '<div class="item-a">' + t.cands.slice(0, 4).map(function (c) {
          var idx = s.extra.books.indexOf(c);
          return SB.btn('+ ' + SB.eur(c.value) + ' · ' + (c.name || 'Gutschrift').slice(0, 18), 'an-link', { v: idx, v2: t.key, cls: 'btn-s' });
        }).join('') + '</div>' : (t.open > 0.005 ? '<div class="item-s mut">Keine passende Gutschrift im selben Monat gefunden.</div>' : '')) +
        '</div>';
    }).join('') + '</div>' : '<div class="empty">Keine Telekom-Buchungen gefunden. Erfasse sie unter „Ausgaben & Buchungen“.</div>'));

  h += SB.card('<h2>Preisabweichungen</h2>' +
    (a.devs.length ? '<div class="list">' + a.devs.map(function (d) {
      return '<div class="item"><div class="item-h"><span class="item-t">' + E(d.name) + ' ' + SB.tag(d.kind, 'n') + '</span>' +
        '<span class="item-v ' + SB.cls(-d.diff) + '">' + SB.sign(d.diff) + '</span></div>' +
        '<div class="item-s">Geplant ' + SB.eur(d.planned) + ' · gezahlt ' + SB.eur(d.paid) + ' am ' + SB.dateDE(d.date) + '</div>' +
        '<div class="item-s">Jahreswirkung: <b class="' + SB.cls(-d.year) + '">' + SB.sign(d.year) + '</b></div></div>';
    }).join('') + '</div>' : '<div class="empty">Keine Abweichungen zwischen Buchungen und gleichnamigen Vertrags- oder Budgetposten.</div>'));

  var u = SB.ui, sp = u.spForm || {};
  var negs = s.extra.books.filter(function (b) { return b.value < 0 && b.cat !== 'Umbuchung'; })
    .sort(function (a2, b2) { return a2.date < b2.date ? 1 : -1; }).slice(0, 40);
  h += SB.card('<h2>Einkauf aufteilen</h2>' +
    '<p class="sub">Ein Einkauf wird in Alltag und Rest geteilt. Die Gesamtausgabe zählt dabei nur einmal.</p>' +
    (negs.length ? '<div class="grid2">' +
      '<div class="stack"><label>Buchung</label>' + SB.selectK('spBook', negs.map(function (b) {
        return [String(s.extra.books.indexOf(b)), SB.dateShort(b.date) + ' ' + (b.name || 'Buchung').slice(0, 22) + ' · ' + SB.num(Math.abs(b.value)) + ' €'];
      }), sp.book === undefined ? String(s.extra.books.indexOf(negs[0])) : sp.book, { wide: true }) + '</div>' +
      '<div class="stack"><label>Davon Alltag</label>' + SB.input('spDaily', 'money', sp.daily === undefined ? '' : sp.daily, { wide: true }) + '</div>' +
      '</div><div class="btns">' + SB.btn('Aufteilung speichern', 'an-split', { cls: 'btn-p' }) + '</div>'
      : '<div class="empty">Noch keine Ausgaben zum Aufteilen.</div>') +
    (a.splits.length ? '<div class="hr"></div><h3>Bestehende Aufteilungen</h3><div class="list">' + a.splits.map(function (x) {
      var i = s.extra.books.indexOf(x.book);
      return '<div class="item"><div class="item-h"><span class="item-t">' + E(x.book.name || 'Buchung') + '</span><span class="item-v">' + SB.eur(Math.abs(x.book.value)) + '</span></div>' +
        '<div class="item-s">' + SB.dateDE(x.book.date) + ' · Alltag ' + SB.eur(x.daily) + ' · Rest ' + SB.eur(x.rest) + '</div>' +
        '<div class="item-a">' + SB.btn('Aufteilung entfernen', 'an-unsplit', { v: i, cls: 'btn-s btn-d' }) + '</div></div>';
    }).join('') + '</div>' +
      SB.row('Gesamtausgabe dieser Einkäufe', SB.eur(a.splitTotal), '', 'strong') +
      SB.row('Davon Alltag', SB.eur(a.splitDaily)) : ''));
  return h;
};
SB.actions['an-link'] = function (el) {
  var i = +el.dataset.v, b = SB.state.extra.books[i]; if (!b) return;
  b.refund = el.dataset.v2;
  SB.commit('Erstattung zugeordnet');
};
SB.actions['an-unlink'] = function (el) {
  var i = +el.dataset.v, b = SB.state.extra.books[i]; if (!b) return;
  delete b.refund;
  SB.commit('Zuordnung aufgehoben');
};
SB.actions['an-split'] = function () {
  var sp = SB.ui.spForm || {};
  var pick = SB.kval('spBook', sp.book);
  var i = (pick === undefined || pick === null || pick === '') ? -1 : +pick;
  var b = SB.state.extra.books[i];
  if (!b) { SB.toast('Bitte eine Buchung wählen', 'bad'); return; }
  var v = SB.parseNum(SB.kval('spDaily', sp.daily));
  if (!Number.isFinite(v) || v < 0) { SB.toast('Bitte einen gültigen Alltagsanteil angeben', 'bad'); return; }
  if (v > Math.abs(b.value) + 0.005) { SB.toast('Der Alltagsanteil darf den Gesamtbetrag nicht übersteigen', 'bad'); return; }
  b.splitDaily = SB.r2(v);
  SB.ui.spForm = { book: String(i) };
  SB.commit('Einkauf aufgeteilt');
};
SB.actions['an-unsplit'] = function (el) {
  var i = +el.dataset.v, b = SB.state.extra.books[i]; if (!b) return;
  SB.confirm('Aufteilung entfernen?', '<p class="sub">Die Buchung „' + E(b.name || 'Buchung') + '“ zählt danach wieder vollständig zu ihrer Kategorie.</p>', function () {
    delete SB.state.extra.books[i].splitDaily;
    SB.commit('Aufteilung entfernt');
  }, 'Entfernen');
};

/* ===================== 9 · Kontoverlauf ===================== */
SB.tools.flow = function () {
  var s = SB.state, f = C.cashFlow(s), b = f.budget, u = SB.ui, h = '';
  h += '<section class="free-card"><div class="k">Tagesbudget bis zum Gehalt</div>' +
    '<div class="v">' + SB.eur(b.perDay) + '</div>' +
    '<p class="k" style="margin-top:4px">' + b.days + ' Tag' + (b.days === 1 ? '' : 'e') + ' · Gehalt am ' + SB.dateDE(b.pay) + '</p>' +
    '<div class="hr" style="background:rgba(255,255,255,.18)"></div>' +
    SB.row('Girostand heute', SB.eur(b.cash)) +
    SB.row('Offene Sparraten', '− ' + SB.eur(b.savings)) +
    SB.row('Offene Abbuchungen', '− ' + SB.eur(b.dueSum)) +
    SB.row('Tiefster Stand', f.low ? SB.eur(f.low.bal) + ' <span class="tiny">' + SB.dateShort(f.low.date) + '</span>' : '—', '', 'strong big') +
    '</section>';

  if (f.firstNeg) h += SB.card(SB.note('<b>Achtung:</b> Am ' + SB.dateDE(f.firstNeg.date) + ' rutscht das Konto erstmals ins Minus (' + SB.eur(f.firstNeg.bal) + ').', 'e'));

  var ev = u.evForm || {};
  h += SB.card('<h2>Zusätzliche Ein- und Ausgänge</h2>' +
    '<div class="grid2">' +
    '<div class="stack"><label>Datum</label>' + SB.input('evDate', 'date', ev.date || SB.today(), { wide: true }) + '</div>' +
    '<div class="stack"><label>Bezeichnung</label>' + SB.input('evName', 'text', ev.name || '', { wide: true, ph: 'z. B. Rückzahlung' }) + '</div>' +
    '<div class="stack"><label>Betrag (− für Ausgang)</label>' + SB.input('evVal', 'money', ev.value === undefined ? '' : ev.value, { wide: true }) + '</div>' +
    '</div><div class="btns">' + SB.btn('Posten hinzufügen', 'ev-add', { cls: 'btn-p' }) + '</div>' +
    (s.studio.events.length ? '<div class="hr"></div><div class="list">' + s.studio.events.slice().sort(function (a, b2) { return a.date < b2.date ? -1 : 1; }).map(function (x) {
      var i = s.studio.events.indexOf(x);
      return '<div class="item"><div class="item-h"><span class="item-t">' + E(x.name || 'Posten') + '</span><span class="item-v ' + SB.cls(x.value) + '">' + SB.sign(x.value) + '</span></div>' +
        '<div class="item-s">' + SB.dateDE(x.date) + '</div>' +
        '<div class="item-a">' + SB.btn('Löschen', 'ev-del', { v: i, cls: 'btn-s btn-d' }) + '</div></div>';
    }).join('') + '</div>' : ''));

  h += SB.card('<h2>Verlauf bis zum Gehalt</h2>' +
    '<div class="scroll-x"><table class="tbl"><thead><tr><th>Tag</th><th>Bewegungen</th><th>Stand</th></tr></thead><tbody>' +
    f.rows.map(function (r) {
      return '<tr><td>' + SB.dateShort(r.date) + '</td><td style="text-align:left">' +
        (r.items.length ? r.items.map(function (it) { return E(it.n) + ' <span class="' + SB.cls(it.v) + '">' + SB.sign(it.v) + '</span>'; }).join('<br>') : '<span class="mut">—</span>') +
        '</td><td class="' + (r.bal < 0 ? 'neg' : '') + '">' + SB.num(r.bal) + '</td></tr>';
    }).join('') + '</tbody></table></div>' +
    '<p class="tiny">Unbezahlte Vertragstermine und datierte Posten werden tageweise zusammengefasst. Offene Sparraten werden heute abgezogen.</p>');
  return h;
};
SB.actions['ev-add'] = function () {
  var e = SB.ui.evForm || {}, v = SB.parseNum(e.value);
  if (!SB.isISO(e.date || SB.today())) { SB.toast('Bitte ein gültiges Datum angeben', 'bad'); return; }
  if (!Number.isFinite(v) || v === 0) { SB.toast('Bitte einen gültigen Betrag angeben', 'bad'); return; }
  SB.state.studio.events.push({ date: e.date || SB.today(), name: String(e.name || '').trim(), value: SB.r2(v) });
  SB.ui.evForm = null;
  SB.commit('Posten hinzugefügt');
};
SB.actions['ev-del'] = function (el) {
  var i = +el.dataset.v, x = SB.state.studio.events[i]; if (!x) return;
  SB.confirm('Posten löschen?', '<p class="sub">„' + E(x.name || 'Posten') + '“ vom ' + SB.dateDE(x.date) + '.</p>', function () {
    SB.state.studio.events.splice(i, 1);
    SB.commit('Posten gelöscht');
  }, 'Löschen');
};

/* ===================== 10 · Wohnungscheck ===================== */
SB.tools.flat = function () {
  var s = SB.state, r = C.flat(s), h = '';
  h += SB.card('<h2>Wohnungscheck</h2>' +
    SB.field('Geplanter Einzug', 'studio.flat.month', 'month', { unit: '' }) +
    SB.field('Kaltmiete', 'studio.flat.cold', 'money') +
    SB.field('Nebenkosten inkl. Heizung', 'studio.flat.utilities', 'money') +
    SB.field('Strom', 'studio.flat.power', 'money') +
    SB.field('Stellplatz', 'studio.flat.park', 'money') +
    '<div class="hr"></div>' +
    SB.field('Kaution', 'studio.flat.deposit', 'money') +
    SB.field('Einrichtung / Umzug', 'studio.flat.setup', 'money') +
    SB.field('Heute enthaltene Wohnkosten', 'studio.flat.replace', 'money', { hint: 'entfallen beim Auszug' }));

  h += '<section class="free-card"><div class="k">Monatskosten der Wohnung</div>' +
    '<div class="v">' + SB.eur(r.month) + '</div>' +
    '<div class="hr" style="background:rgba(255,255,255,.18)"></div>' +
    SB.row('Einmalig beim Einzug', SB.eur(r.movein), '', 'big') +
    SB.row('Frei heute', SB.eur(r.free)) +
    SB.row('Depotsparrate', '+ ' + SB.eur(r.rate)) +
    SB.row('Ersetzte Wohnkosten', '+ ' + SB.eur(r.replace)) +
    SB.row('Neue Monatskosten', '− ' + SB.eur(r.month)) +
    SB.row('Für Depot und Puffer', SB.eur(r.rest), '', 'strong big') + '</section>';

  h += SB.card('<h2>Bewertung</h2>' +
    (r.rest >= 0
      ? SB.note('Nach dem Umzug bleiben <b>' + SB.eur(r.rest) + '</b> im Monat. Davon wäre eine ETF-Rate von bis zu <b>' + SB.eur(r.etf) + '</b> möglich.', 'g')
      : SB.note('Die Wohnung übersteigt den Spielraum um <b>' + SB.eur(-r.rest) + '</b> im Monat. Es bliebe keine ETF-Rate.', 'e')) +
    SB.row('Mögliche ETF-Rate', SB.eur(r.etf), '', 'strong') +
    (SB.isYM(s.studio.flat.month) ? SB.row('Auszugstopf bis ' + SB.ymShort(s.studio.flat.month),
      (function () {
        var m = SB.ymDiff(s.studio.flat.month, SB.nowYM());
        if (m <= 0) return '<span class="mut">Termin liegt nicht in der Zukunft</span>';
        var sim = C.simulate(m, { state: s });
        var v = sim.length ? sim[sim.length - 1].move : SB.n(s.move);
        return SB.eur(v) + (v >= r.movein ? ' ' + SB.tag('reicht', 'g') : ' ' + SB.tag('es fehlen ' + SB.eur(SB.r2(r.movein - v)), 'e'));
      })()) : ''));
  return h;
};

/* ===================== 11 · Gehalt & Überstunden ===================== */
SB.tools.pay = function () {
  var s = SB.state, ym = SB.ui.month, h = '';
  var p = s.studio.pays[ym] || { base: 0, per: 0, over: 0 };
  var f = SB.ui.payForm || {};
  var sum = SB.r2(SB.n(p.base) + SB.n(p.per) + SB.n(p.over));
  var o = C.ot(s);
  var keys = Object.keys(s.studio.pays).sort().reverse();
  var avg = keys.length ? SB.r2(keys.reduce(function (a, k) { var x = s.studio.pays[k]; return a + x.base + x.per + x.over; }, 0) / keys.length) : 0;

  h += SB.card('<h2>Gehalt ' + SB.ymDE(ym) + '</h2>' +
    '<div class="grid2">' +
    '<div class="stack"><label>Grundnetto</label>' + SB.input('pyBase', 'money', f.base === undefined ? SB.num(p.base) : f.base, { wide: true }) + '</div>' +
    '<div class="stack"><label>Spesen</label>' + SB.input('pyPer', 'money', f.per === undefined ? SB.num(p.per) : f.per, { wide: true }) + '</div>' +
    '<div class="stack"><label>Überstunden netto</label>' + SB.input('pyOver', 'money', f.over === undefined ? SB.num(p.over) : f.over, { wide: true }) + '</div>' +
    '</div>' +
    '<div class="btns">' + SB.btn('Monat speichern', 'py-save', { cls: 'btn-p' }) +
    (s.studio.pays[ym] ? SB.btn('Monat löschen', 'py-del', { v: ym, cls: 'btn-d' }) : '') + '</div>' +
    '<div class="hr"></div>' +
    SB.row('Summe des Monats', SB.eur(sum), '', 'strong big') +
    SB.row('Durchschnitt aller erfassten Monate', SB.eur(avg)));

  h += SB.card('<h2>Überstunden umrechnen</h2>' +
    SB.field('Stunden', 'studio.ot.hours', 'money', { unit: 'h' }) +
    SB.field('Stundenlohn', 'studio.ot.wage', 'money') +
    SB.field('Zuschlag', 'studio.ot.bonus', 'pct') +
    SB.field('Arbeitsstunden je Tag', 'studio.ot.day', 'money', { unit: 'h', hint: '1–24' }) +
    '<div class="hr"></div>' +
    SB.row('Auszahlung brutto', SB.eur(o.gross), '', 'strong big') +
    SB.row('Alternativ freie Tage', SB.num(o.days, 2) + ' Tage') +
    '<p class="tiny">Auszahlung brutto = Stunden × Stundenlohn × (1 + Zuschlag / 100).</p>');

  h += SB.card('<h2>Historie</h2>' + (keys.length ? '<div class="list">' + keys.map(function (k) {
    var x = s.studio.pays[k];
    return '<div class="item"><div class="item-h"><span class="item-t">' + SB.ymDE(k) + '</span>' +
      '<span class="item-v">' + SB.eur(x.base + x.per + x.over) + '</span></div>' +
      '<div class="item-s">Grundnetto ' + SB.eur(x.base) + ' · Spesen ' + SB.eur(x.per) + ' · Überstunden ' + SB.eur(x.over) + '</div>' +
      '<div class="item-a">' + SB.btn('Monat anzeigen', 'py-go', { v: k, cls: 'btn-s' }) + SB.btn('Löschen', 'py-del', { v: k, cls: 'btn-s btn-d' }) + '</div></div>';
  }).join('') + '</div>' : '<div class="empty">Noch keine Monate erfasst.</div>'));
  return h;
};
SB.actions['py-save'] = function () {
  var ym = SB.ui.month, f = SB.ui.payForm || {};
  function g(k) { var v = SB.parseNum(f[k]); return Number.isFinite(v) ? SB.r2(v) : 0; }
  var cur = SB.state.studio.pays[ym];
  var o = {
    base: f.base !== undefined ? g('base') : (cur ? cur.base : 0),
    per: f.per !== undefined ? g('per') : (cur ? cur.per : 0),
    over: f.over !== undefined ? g('over') : (cur ? cur.over : 0)
  };
  SB.state.studio.pays[ym] = o;
  SB.ui.payForm = null;
  SB.commit('Gehalt ' + SB.ymDE(ym) + ' gespeichert');
};
SB.actions['py-go'] = function (el) { SB.ui.month = el.dataset.v; SB.ui.payForm = null; SB.render(); };
SB.actions['py-del'] = function (el) {
  var k = el.dataset.v; if (!SB.state.studio.pays[k]) return;
  SB.confirm('Monat löschen?', '<p class="sub">Die Gehaltsangaben für ' + SB.ymDE(k) + ' werden entfernt.</p>', function () {
    delete SB.state.studio.pays[k];
    SB.ui.payForm = null;
    SB.commit('Gehalt ' + SB.ymDE(k) + ' gelöscht');
  }, 'Löschen');
};

/* ===================== 12 · Zielumleitung ===================== */
function when(r) {
  if (r.already) return '<span class="pos">bereits erreicht</span>';
  if (!r.reached) return '<span class="mut">nicht in 50 Jahren</span>';
  return SB.ymDE(r.month) + ' <span class="tiny">' + Math.floor(r.i / 12) + ' J ' + (r.i % 12) + ' M</span>';
}
SB.tools.redirect = function () {
  var s = SB.state, active = s.autoShare !== null;
  var share = active ? s.autoShare : SB.n(s.studio.redirect, 50);
  var cmp = C.redirectCompare(share, s);
  var first = C.simulate(1, { state: s, share: share })[0];
  var firstOff = C.simulate(1, { state: s, share: null })[0];
  var h = '';

  h += SB.card('<h2>Zielumleitung</h2>' +
    '<p class="sub">Sobald der Notgroschen voll wird, fließt ein wählbarer Anteil seiner ungenutzten Rate in das offene Auszugsziel, der Rest ins Depot. Die reguläre Auszugsrate wird zuerst berücksichtigt.</p>' +
    SB.row('Status', active ? SB.tag('aktiv mit ' + SB.pct(s.autoShare, 0), 'g') : SB.tag('nicht aktiv', 'n'), '', 'strong') +
    SB.field('Anteil für den Auszugstopf', 'studio.redirect', 'pct', { hint: '0–100' }) +
    '<div class="btns">' +
    (active
      ? SB.btn('Anteil auf ' + SB.pct(share, 0) + ' ändern', 'rd-set', { cls: 'btn-p' }) + SB.btn('Umleitung abschalten', 'rd-off', { cls: 'btn-d' })
      : SB.btn('Umleitung im Plan aktivieren', 'rd-on', { cls: 'btn-p' })) + '</div>' +
    '<p class="tiny">Die Vorschau rechnet unabhängig von der Aktivierung. Erst nach dem Aktivieren wirkt sie im Plan, in der Prognose und im Planer.</p>');

  h += SB.card('<h2>Erster Monat (' + SB.ymDE(SB.ymAdd(SB.nowYM(), 1)) + ')</h2>' +
    '<div class="scroll-x"><table class="tbl"><thead><tr><th>Topf</th><th>ohne</th><th>mit ' + SB.pct(share, 0) + '</th></tr></thead><tbody>' +
    '<tr><td>Depot</td><td>' + SB.num(firstOff.pay.depot) + '</td><td><b>' + SB.num(first.pay.depot) + '</b></td></tr>' +
    '<tr><td>Notgroschen</td><td>' + SB.num(firstOff.pay.reserve) + '</td><td><b>' + SB.num(first.pay.reserve) + '</b></td></tr>' +
    '<tr><td>Auszugstopf</td><td>' + SB.num(firstOff.pay.move) + '</td><td><b>' + SB.num(first.pay.move) + '</b></td></tr>' +
    '</tbody></table></div>' +
    SB.row('Ungenutzte Notgroschenrate', SB.eur(first.redirect.unused)) +
    SB.row('Davon in den Auszugstopf', SB.eur(first.redirect.toMove)) +
    SB.row('Davon ins Depot', SB.eur(first.redirect.toDepot)));

  h += '<section class="chart-card"><h2>Vergleich über bis zu 50 Jahre</h2>' +
    '<div style="margin-top:12px">' +
    SB.row('Auszugsziel ohne Umleitung', when(cmp.off.move)) +
    SB.row('Auszugsziel mit Umleitung', when(cmp.on.move)) +
    '<div class="hr" style="background:rgba(255,255,255,.14)"></div>' +
    SB.row('Vermögensziel 1 ohne Umleitung', when(cmp.off.goal)) +
    SB.row('Vermögensziel 1 mit Umleitung', when(cmp.on.goal)) +
    '</div>' +
    (function () {
      if (!cmp.off.move.reached || !cmp.on.move.reached || cmp.on.move.already) return '';
      var d = cmp.off.move.i - cmp.on.move.i;
      if (!d) return '<div class="chart-note" style="margin-top:12px">Der Auszugstermin ändert sich durch die Umleitung nicht.</div>';
      return '<div class="chart-note" style="margin-top:12px">Das Auszugsziel wird <b>' + Math.abs(d) + ' Monate ' + (d > 0 ? 'früher' : 'später') + '</b> erreicht.</div>';
    })() + '</section>';
  return h;
};
SB.actions['rd-on'] = function () {
  var v = SB.clamp('studio.redirect', SB.n(SB.state.studio.redirect, 50));
  SB.confirm('Umleitung aktivieren?', '<p class="sub">Ab dem nächsten Monat fließen ' + SB.pct(v, 0) + ' der ungenutzten Notgroschenrate in den Auszugstopf, der Rest ins Depot. Plan und Prognose rechnen dann damit.</p>', function () {
    SB.state.autoShare = v;
    SB.commit('Zielumleitung mit ' + SB.pct(v, 0) + ' aktiviert');
  }, 'Aktivieren');
};
SB.actions['rd-set'] = function () {
  var v = SB.clamp('studio.redirect', SB.n(SB.state.studio.redirect, 50));
  SB.state.autoShare = v;
  SB.commit('Umleitungsanteil auf ' + SB.pct(v, 0) + ' gesetzt');
};
SB.actions['rd-off'] = function () {
  SB.confirm('Umleitung abschalten?', '<p class="sub">Die ungenutzte Notgroschenrate wird danach nicht mehr verteilt. Plan und Prognose rechnen wieder ohne Umleitung.</p>', function () {
    SB.state.autoShare = null;
    SB.commit('Zielumleitung abgeschaltet');
  }, 'Abschalten');
};

/* ===================== 13 · Kaufkraft & Gehaltsplus ===================== */
SB.tools.growth = function () {
  var s = SB.state, g = C.growth(s), h = '';
  h += SB.card('<h2>Annahmen</h2>' +
    SB.field('Laufzeit', 'studio.growth.years', 'int', { unit: 'J', hint: '0–100' }) +
    SB.field('Inflation', 'studio.growth.inf', 'pct') +
    SB.field('Jährliches Plus beim Monatsnetto', 'studio.growth.raise', 'pct') +
    SB.field('Davon investiert', 'studio.growth.pct', 'pct', { hint: '0–100' }) +
    '<div class="hr"></div>' +
    SB.row('Monatsnetto heute', SB.eur(s.salary)) +
    SB.row('Depotsparrate heute', SB.eur(s.monthly)) +
    SB.row('Jahresrendite', SB.pct(s.ret, 1)));

  h += '<section class="free-card"><div class="k">Vermögensziel 2 in heutiger Kaufkraft</div>' +
    '<div class="v">' + SB.eur(g.todayValue) + '</div>' +
    '<p class="k" style="margin-top:4px">' + SB.eur0(g.goal2) + ' in ' + SB.num(g.years, 0) + ' Jahren bei ' + SB.pct(s.studio.growth.inf, 1) + ' Inflation</p>' +
    '<div class="hr" style="background:rgba(255,255,255,.18)"></div>' +
    SB.row('Kaufkraftverlust', SB.eur(SB.r2(g.goal2 - g.todayValue))) +
    SB.row('Preisfaktor', '× ' + SB.num(g.factor, 3)) + '</section>';

  h += SB.card('<h2>Depot mit und ohne Gehaltsplus</h2>' +
    SB.row('Ohne Erhöhung', SB.eur(g.plain), '', 'big') +
    SB.row('Mit jährlicher Erhöhung', SB.eur(g.raised), '', 'big') +
    SB.row('Unterschied', SB.sign(g.diff), SB.cls(g.diff), 'strong big') +
    SB.row('Zusätzliche Rate am Ende', SB.eur(g.lastExtra)) +
    '<p class="tiny">Die erste Erhöhung wirkt ab Monat 13; danach steigt das Monatsnetto jährlich gestaffelt, und der gewählte Anteil davon wird zusätzlich investiert.</p>' +
    (g.steps.length ? '<details style="margin-top:10px"><summary class="sub">Jahreswerte</summary><div class="scroll-x" style="margin-top:8px"><table class="tbl"><thead><tr><th>Jahr</th><th>ohne</th><th>mit</th><th>Zusatzrate</th></tr></thead><tbody>' +
      g.steps.map(function (x) {
        return '<tr><td>' + x.year + '</td><td>' + SB.num(x.plain, 0) + '</td><td>' + SB.num(x.raised, 0) + '</td><td>' + SB.num(x.extra) + '</td></tr>';
      }).join('') + '</tbody></table></div></details>' : ''));
  return h;
};
})(window);
