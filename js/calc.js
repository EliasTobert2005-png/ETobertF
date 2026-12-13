/* Sparblick · calc.js — Rechenkern */
(function (w) {
'use strict';
var SB = w.SB;
var C = SB.calc = {};

/* ---------- Einnahmen & Kosten ---------- */
C.income = function (s) { s = s || SB.state; return SB.r2(SB.n(s.salary) + SB.n(s.days) * SB.n(s.perday)); };
C.teleOwn = function (s) { s = s || SB.state; return SB.r2(SB.n(s.tele) - SB.n(s.bro) - SB.n(s.sis) - SB.n(s.parents)); };
C.costSum = function (s) { s = s || SB.state; return SB.r2((s.costs || []).reduce(function (a, c) { return a + SB.n(c[1]); }, 0)); };
C.baseCosts = function (s) { s = s || SB.state; return SB.r2(C.costSum(s) + C.teleOwn(s)); };

/* Alltagsbudget: Posten mit „Alltag“ im Namen */
C.dailyBudget = function (s) {
  s = s || SB.state;
  return SB.r2((s.costs || []).reduce(function (a, c) {
    return a + (/alltag/i.test(String(c[0])) ? SB.n(c[1]) : 0);
  }, 0));
};

/* ---------- Zeitabschnitte ---------- */
C.phasesUpTo = function (ym, s) {
  s = s || SB.state;
  return (s.phases || []).filter(function (p) { return p.month <= ym; })
    .sort(function (a, b) { return a.month < b.month ? -1 : 1; });
};
/* Kostenänderungen ab Start kumulieren */
C.costsAt = function (ym, s) {
  s = s || SB.state;
  var d = C.phasesUpTo(ym, s).reduce(function (a, p) { return a + SB.n(p.delta); }, 0);
  return SB.r2(C.baseCosts(s) + d);
};
/* Neue Raten ersetzen alte, leere erben, 0 stoppt */
C.ratesAt = function (ym, s) {
  s = s || SB.state;
  var r = { depot: SB.n(s.monthly), reserve: SB.n(s.resRate), move: SB.n(s.moveRate) };
  C.phasesUpTo(ym, s).forEach(function (p) {
    ['depot', 'reserve', 'move'].forEach(function (k) {
      if (p[k] !== null && p[k] !== undefined) r[k] = SB.n(p[k]);
    });
  });
  return r;
};
C.freeAt = function (ym, s) {
  s = s || SB.state;
  var r = C.ratesAt(ym, s);
  return SB.r2(C.income(s) - C.costsAt(ym, s) - r.depot - r.reserve - r.move);
};

/* ---------- Übersicht des laufenden Monats ---------- */
C.now = function (s) {
  s = s || SB.state;
  var ym = SB.nowYM();
  var r = C.ratesAt(ym, s), costs = C.costsAt(ym, s), inc = C.income(s);
  return {
    ym: ym, income: inc, costs: costs, rates: r,
    saveSum: SB.r2(r.depot + r.reserve + r.move),
    free: SB.r2(inc - costs - r.depot - r.reserve - r.move),
    total: SB.r2(SB.n(s.depot) + SB.n(s.reserve) + SB.n(s.move))
  };
};

/* ---------- Monatsschritt mit optionaler Umleitung ---------- */
C.step = function (bal, rates, s, share) {
  var g = Math.pow(1 + SB.n(s.ret) / 100, 1 / 12);
  var resGoal = SB.n(s.resGoal), moveGoal = SB.n(s.moveGoal);
  var resNeed = Math.max(0, resGoal - bal.reserve);
  var resPay = Math.max(0, Math.min(rates.reserve, resNeed));
  var unused = Math.max(0, rates.reserve - resPay);

  var moveNeed = Math.max(0, moveGoal - bal.move);
  var movePay = Math.max(0, Math.min(rates.move, moveNeed));   // reguläre Auszugsrate zuerst

  var toMove = 0, toDepot = 0;
  if (share !== null && share !== undefined && unused > 0) {
    var openMove = Math.max(0, moveGoal - (bal.move + movePay));
    toMove = Math.min(unused * (SB.n(share) / 100), openMove);
    toDepot = unused - toMove;
  }
  var depotPay = rates.depot + toDepot;
  return {
    depot: bal.depot * g + depotPay,
    reserve: bal.reserve + resPay,
    move: bal.move + movePay + toMove,
    pay: { depot: SB.r2(depotPay), reserve: SB.r2(resPay), move: SB.r2(movePay + toMove) },
    redirect: { toMove: SB.r2(toMove), toDepot: SB.r2(toDepot), unused: SB.r2(unused) }
  };
};

/* months Monate ab dem Folgemonat simulieren */
C.simulate = function (months, opts) {
  opts = opts || {};
  var s = opts.state || SB.state;
  var share = opts.share !== undefined ? opts.share : s.autoShare;
  var bal = {
    depot: opts.depot !== undefined ? opts.depot : SB.n(s.depot),
    reserve: opts.reserve !== undefined ? opts.reserve : SB.n(s.reserve),
    move: opts.move !== undefined ? opts.move : SB.n(s.move)
  };
  var start = opts.from || SB.nowYM();
  var out = [];
  var rateOverride = opts.rates || null;
  for (var i = 1; i <= months; i++) {
    var ym = SB.ymAdd(start, i);
    var rates = rateOverride || C.ratesAt(ym, s);
    var st = C.step(bal, rates, s, share);
    bal = { depot: st.depot, reserve: st.reserve, move: st.move };
    out.push({
      i: i, month: ym, depot: bal.depot, reserve: bal.reserve, move: bal.move,
      wealth: bal.depot + bal.reserve, total: bal.depot + bal.reserve + bal.move,
      rates: rates, pay: st.pay, redirect: st.redirect,
      free: SB.r2(C.income(s) - (rateOverride ? C.costsAt(ym, s) : C.costsAt(ym, s)) - rates.depot - rates.reserve - rates.move)
    });
  }
  return out;
};

/* Frühester Monat, in dem ein Ziel erreicht wird (Depot + Notgroschen) */
C.reachMonth = function (target, opts) {
  opts = opts || {};
  var s = opts.state || SB.state;
  target = SB.n(target);
  if (target <= 0) return { reached: true, already: true, month: null, i: 0 };
  var startWealth = (opts.depot !== undefined ? opts.depot : SB.n(s.depot)) + (opts.reserve !== undefined ? opts.reserve : SB.n(s.reserve));
  if (startWealth >= target) return { reached: true, already: true, month: null, i: 0 };
  var max = opts.maxMonths || 1200;      // Abbruch nach 100 Jahren
  var share = opts.share !== undefined ? opts.share : s.autoShare;
  var bal = {
    depot: opts.depot !== undefined ? opts.depot : SB.n(s.depot),
    reserve: opts.reserve !== undefined ? opts.reserve : SB.n(s.reserve),
    move: opts.move !== undefined ? opts.move : SB.n(s.move)
  };
  var start = opts.from || SB.nowYM();
  for (var i = 1; i <= max; i++) {
    var ym = SB.ymAdd(start, i);
    var st = C.step(bal, C.ratesAt(ym, s), s, share);
    bal = { depot: st.depot, reserve: st.reserve, move: st.move };
    if (bal.depot + bal.reserve >= target) return { reached: true, already: false, month: ym, i: i, value: bal.depot + bal.reserve };
  }
  return { reached: false, already: false, month: null, i: max };
};

/* Frühester Monat, in dem der Auszugstopf sein Ziel erreicht */
C.moveReach = function (opts) {
  opts = opts || {};
  var s = opts.state || SB.state;
  var goal = SB.n(s.moveGoal);
  var startMove = opts.move !== undefined ? opts.move : SB.n(s.move);
  if (goal <= 0 || startMove >= goal) return { reached: true, already: true, month: null, i: 0 };
  var max = opts.maxMonths || 1200;
  var share = opts.share !== undefined ? opts.share : s.autoShare;
  var bal = {
    depot: opts.depot !== undefined ? opts.depot : SB.n(s.depot),
    reserve: opts.reserve !== undefined ? opts.reserve : SB.n(s.reserve),
    move: startMove
  };
  var start = opts.from || SB.nowYM();
  for (var i = 1; i <= max; i++) {
    var ym = SB.ymAdd(start, i);
    var st = C.step(bal, C.ratesAt(ym, s), s, share);
    bal = { depot: st.depot, reserve: st.reserve, move: st.move };
    if (bal.move >= goal - 0.005) return { reached: true, already: false, month: ym, i: i, value: bal.move };
  }
  return { reached: false, already: false, month: null, i: max };
};

/* ---------- Auszugstermin ---------- */
C.deadline = function (s) {
  s = s || SB.state;
  var dl = s.deadline, cur = SB.nowYM();
  if (!SB.isYM(dl)) return { ok: false, why: 'none' };
  var months = SB.ymDiff(dl, cur);               // laufender Monat bis vor den Zielmonat
  if (months <= 0) return { ok: false, why: 'past', months: months, deadline: dl };
  var gap = SB.r2(SB.n(s.moveGoal) - SB.n(s.move));
  var need = gap <= 0 ? 0 : Math.ceil((gap / months) * 100) / 100;   // auf volle Cent aufgerundet
  var end = SB.n(s.move), rows = [], tight = [];
  for (var i = 0; i < months; i++) {
    var ym = SB.ymAdd(cur, i);
    var r = C.ratesAt(ym, s), free = C.freeAt(ym, s);
    end += r.move;
    var head = SB.r2(free + r.move);
    var okM = head >= need - 0.005;
    if (!okM) tight.push(ym);
    rows.push({ month: ym, rate: r.move, free: free, head: head, ok: okM });
  }
  return {
    ok: true, deadline: dl, months: months, gap: gap, need: need,
    end: SB.r2(end), diff: SB.r2(end - SB.n(s.moveGoal)),
    rows: rows, tight: tight, reachable: tight.length === 0 && gap > 0, done: gap <= 0
  };
};

/* ---------- Vermögensverlauf ---------- */
C.seriesKeys = { depot: 'Depot', reserve: 'Notgroschen', move: 'Auszugstopf', total: 'Gesamtvermögen' };
C.series = function (key, s) {
  s = s || SB.state;
  var today = SB.today(), curYM = SB.nowYM(), pts = [];
  Object.keys(s.closings || {}).sort().forEach(function (m) {
    if (m >= curYM) return;                       // nur vergangene Monatsenden
    var c = s.closings[m], iso = SB.lastDayISO(m);
    if (iso >= today) return;
    var v = key === 'total' ? SB.n(c.depot) + SB.n(c.reserve) + SB.n(c.move) : SB.n(c[key]);
    pts.push({ date: iso, t: SB.ms(iso), v: v, src: 'Abschluss ' + SB.ymDE(m) });
  });
  var cur = key === 'total' ? SB.n(s.depot) + SB.n(s.reserve) + SB.n(s.move) : SB.n(s[key]);
  pts.push({ date: today, t: SB.ms(today), v: cur, src: 'Heutiger Stand' });
  pts.sort(function (a, b) { return a.t - b.t; });
  return pts;
};
C.seriesRange = function (pts, range) {
  if (range === 'all' || !pts.length) return pts.slice();
  var days = range === '3m' ? 92 : 365;
  var cut = SB.ms(SB.today()) - days * 86400000;
  var out = pts.filter(function (p) { return p.t >= cut; });
  return out.length ? out : pts.slice(-1);
};

/* ---------- Verträge: Termine ---------- */
C.dueDates = function (c, fromISO, toISO) {
  var out = [];
  if (!SB.isISO(c.date)) return out;
  var day = +c.date.slice(8, 10), ym = SB.ymOf(c.date), guard = 0;
  var endISO = SB.isISO(c.end) ? c.end : null;
  while (guard++ < 2400) {
    var iso = SB.dayIn(ym, day);                  // fehlt der Tag: letzter Tag des Monats
    if (iso > toISO) break;
    if (endISO && iso > endISO) break;
    if (iso >= fromISO && iso >= c.date) out.push(iso);
    ym = SB.ymAdd(ym, c.freq);
  }
  return out;
};
C.nextDue = function (c, fromISO) {
  var list = C.dueDates(c, fromISO, SB.dayAdd(fromISO, 400));
  return list.length ? list[0] : null;
};
C.cancelDay = function (c, fromISO) {
  var notice = SB.n(c.notice);
  var ref = SB.isISO(c.end) ? c.end : C.nextDue(c, fromISO);
  if (!ref) return null;
  return SB.dayAdd(ref, -notice);
};
C.yearCost = function (c) { return SB.r2(SB.n(c.amount) * (12 / SB.n(c.freq, 1))); };
C.paidKey = function (c, iso) { return c.id + '_' + iso; };

/* ---------- Tagesbudget ---------- */
C.nextPayday = function (s, fromISO) {
  s = s || SB.state; fromISO = fromISO || SB.today();
  var day = SB.n(s.extra.pay, 1) || 1, ym = SB.ymOf(fromISO);
  var iso = SB.dayIn(ym, day);
  if (iso <= fromISO) iso = SB.dayIn(SB.ymAdd(ym, 1), day);
  return iso;
};
C.openSavings = function (s, fromISO) {
  s = s || SB.state; fromISO = fromISO || SB.today();
  var pay = C.nextPayday(s, fromISO);
  var day = SB.n(s.extra.saveDue, 1) || 1, ym = SB.ymOf(fromISO);
  var iso = SB.dayIn(ym, day);
  if (iso < fromISO) iso = SB.dayIn(SB.ymAdd(ym, 1), day);
  var r = C.ratesAt(SB.ymOf(fromISO), s);
  var sum = SB.r2(r.depot + r.reserve + r.move);
  return (iso >= fromISO && iso < pay) ? { date: iso, sum: sum } : { date: iso, sum: 0 };
};
C.openDues = function (s, fromISO, toISO) {
  s = s || SB.state;
  var out = [];
  (s.extra.contracts || []).forEach(function (c) {
    C.dueDates(c, fromISO, toISO).forEach(function (iso) {
      if (!s.extra.paid[C.paidKey(c, iso)]) out.push({ date: iso, name: c.name, amount: SB.n(c.amount), id: c.id });
    });
  });
  return out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
};
C.overdue = function (s, fromISO) {
  s = s || SB.state;
  var back = SB.dayAdd(fromISO, -400), out = [];
  (s.extra.contracts || []).forEach(function (c) {
    C.dueDates(c, back, SB.dayAdd(fromISO, -1)).forEach(function (iso) {
      if (!s.extra.paid[C.paidKey(c, iso)]) out.push({ date: iso, name: c.name, amount: SB.n(c.amount), id: c.id });
    });
  });
  return out.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
};
C.dayBudget = function (s) {
  s = s || SB.state;
  var today = SB.today(), pay = C.nextPayday(s, today);
  var days = Math.max(1, SB.daysBetween(today, pay));   // heute einschließen, Gehaltstag ausschließen
  var dues = C.openDues(s, today, SB.dayAdd(pay, -1));
  var dueSum = SB.r2(dues.reduce(function (a, x) { return a + x.amount; }, 0));
  var sav = C.openSavings(s, today);
  var cash = SB.n(s.extra.cash);
  var left = SB.r2(cash - dueSum - sav.sum);
  return {
    today: today, pay: pay, days: days, cash: cash, dues: dues, dueSum: dueSum,
    savings: sav.sum, savingsDate: sav.date, left: left,
    perDay: SB.r2(left / days), overdue: C.overdue(s, today)
  };
};

/* ---------- Kontoverlauf ---------- */
C.cashFlow = function (s) {
  s = s || SB.state;
  var b = C.dayBudget(s), bal = b.cash, out = [], low = null;
  var sav = C.openSavings(s, b.today);
  if (sav.sum > 0) bal -= sav.sum;                        // offene Sparraten heute abziehen
  var evs = (s.studio.events || []);
  var end = SB.dayAdd(b.pay, -1), cur = b.today, guard = 0;
  while (cur <= end && guard++ < 400) {
    var items = [];
    b.dues.forEach(function (d) { if (d.date === cur) { bal -= d.amount; items.push({ n: d.name, v: -d.amount }); } });
    evs.forEach(function (e) { if (e.date === cur) { bal += SB.n(e.value); items.push({ n: e.name || 'Posten', v: SB.n(e.value) }); } });
    if (cur === b.today && sav.sum > 0) items.unshift({ n: 'Offene Sparraten', v: -sav.sum });
    out.push({ date: cur, bal: SB.r2(bal), items: items });
    if (low === null || bal < low.bal) low = { date: cur, bal: SB.r2(bal) };
    cur = SB.dayAdd(cur, 1);
  }
  var firstNeg = null;
  for (var i = 0; i < out.length; i++) if (out[i].bal < 0) { firstNeg = out[i]; break; }
  return { rows: out, low: low, budget: b, firstNeg: firstNeg };
};

/* ---------- Buchungen ---------- */
C.booksOf = function (ym, s) {
  s = s || SB.state;
  return (s.extra.books || []).filter(function (b) { return SB.ymOf(b.date) === ym; })
    .sort(function (a, b) { return a.date > b.date ? -1 : (a.date < b.date ? 1 : 0); });
};
/* Ausgabensumme: nur negative Buchungen außer Umbuchungen */
C.spentOf = function (ym, s) {
  return SB.r2(C.booksOf(ym, s).reduce(function (a, b) {
    return a + (b.value < 0 && b.cat !== 'Umbuchung' ? -b.value : 0);
  }, 0));
};
/* Alltagsanteil: Kategorie Alltag + Teilbeträge aus splitDaily */
C.dailyOf = function (ym, s) {
  return SB.r2(C.booksOf(ym, s).reduce(function (a, b) {
    if (b.value >= 0 || b.cat === 'Umbuchung') return a;
    if (b.splitDaily !== undefined && b.splitDaily !== null) return a + Math.min(Math.abs(SB.n(b.splitDaily)), -b.value);
    return a + (b.cat === 'Alltag' ? -b.value : 0);
  }, 0));
};
C.incomeOf = function (ym, s) {
  return SB.r2(C.booksOf(ym, s).reduce(function (a, b) { return a + (b.value > 0 && b.cat !== 'Umbuchung' ? b.value : 0); }, 0));
};

/* ---------- Spesen ---------- */
C.perDays = function (ym, s) {
  s = s || SB.state;
  var open = 0, paid = 0;
  Object.keys(s.extra.days || {}).forEach(function (k) {
    if (SB.ymOf(k) !== ym) return;
    if (s.extra.days[k] === 1) open++; else if (s.extra.days[k] === 2) paid++;
  });
  var rate = SB.n(s.perday);
  return { open: open, paid: paid, all: open + paid, openSum: SB.r2(open * rate), paidSum: SB.r2(paid * rate), allSum: SB.r2((open + paid) * rate) };
};

/* ---------- Jahresrücklagen ---------- */
C.fundRate = function (f, s) {
  var gap = SB.r2(SB.n(f.target) - SB.n(f.balance));
  if (gap <= 0) return { gap: 0, months: 0, rate: 0, done: true };
  var months = 1;
  if (SB.isISO(f.date)) months = Math.max(1, SB.ymDiff(SB.ymOf(f.date), SB.nowYM()) + 1);  // bis einschließlich Fälligkeitsmonat
  return { gap: gap, months: months, rate: Math.ceil((gap / months) * 100) / 100, done: false };
};

/* ---------- Depot & Aufteilung ---------- */
C.split = function (s) {
  s = s || SB.state;
  var e = s.extra, depot = SB.n(s.depot), capital = SB.n(e.capital);
  var stock = SB.n(e.stockVal), other = SB.n(e.otherVal);
  var etf = SB.r2(depot - stock - other);
  var invested = SB.r2(etf + stock);
  var rate = SB.n(s.monthly), target = SB.n(s.stocks) / 100;
  var err = null;
  if (depot <= 0) err = 'Kein Depotwert erfasst.';
  else if (stock < 0 || other < 0) err = 'Negative Teilbeträge sind nicht möglich.';
  else if (etf < -0.005) err = 'Aktien und Cash übersteigen den Depotwert um ' + SB.eur(-etf) + '.';
  else if (rate <= 0) err = 'Es ist keine Depotsparrate hinterlegt.';
  var raw = (etf + stock + rate) * target - stock;
  var buyStock = Math.min(rate, Math.max(0, SB.r2(raw)));
  return {
    depot: depot, capital: capital, gain: SB.r2(depot - capital),
    stock: stock, other: other, etf: etf, invested: invested,
    isShare: invested > 0 ? SB.r2(stock / invested * 100) : 0,
    target: SB.n(s.stocks), rate: rate,
    buyStock: err ? 0 : buyStock, buyEtf: err ? 0 : SB.r2(rate - buyStock),
    rawNeed: SB.r2(raw), error: err
  };
};

/* ---------- Dienstwagen ---------- */
C.car = function (s) {
  s = s || SB.state;
  var c = s.extra.car, errs = [];
  if (!SB.isISO(c.start)) errs.push('Übernahmedatum fehlt.');
  if (!SB.isISO(c.end)) errs.push('Rückgabedatum fehlt.');
  if (SB.isISO(c.start) && SB.isISO(c.end) && c.end <= c.start) errs.push('Rückgabe muss nach der Übernahme liegen.');
  if (!SB.isISO(c.read)) errs.push('Ablesedatum fehlt.');
  if (SB.isISO(c.read) && SB.isISO(c.start) && c.read < c.start) errs.push('Ablesedatum liegt vor der Übernahme.');
  if (SB.isISO(c.read) && SB.isISO(c.end) && c.read > c.end) errs.push('Ablesedatum liegt nach der Rückgabe.');
  if (SB.n(c.limit) <= 0) errs.push('Kilometerlimit fehlt.');
  if (SB.n(c.now) < SB.n(c.base)) errs.push('Tachostand ist kleiner als der Starttacho.');
  if (errs.length) return { ok: false, errs: errs };
  var driven = SB.n(c.now) - SB.n(c.base);
  var elapsed = Math.max(1, SB.daysBetween(c.start, c.read));
  var total = Math.max(1, SB.daysBetween(c.start, c.end));
  var perDay = driven / elapsed;
  var proj = perDay * total;
  return {
    ok: true, driven: driven, left: SB.r2(SB.n(c.limit) - driven),
    elapsed: elapsed, totalDays: total, restDays: Math.max(0, total - elapsed),
    perDay: perDay, perMonth: perDay * 30.44, proj: proj,
    gap: SB.n(c.limit) - proj, allowedPerDay: Math.max(0, (SB.n(c.limit) - driven) / Math.max(1, total - elapsed))
  };
};

/* ---------- Wohnungscheck ---------- */
C.flat = function (s) {
  s = s || SB.state;
  var f = s.studio.flat;
  var month = SB.r2(SB.n(f.cold) + SB.n(f.utilities) + SB.n(f.power) + SB.n(f.park));
  var movein = SB.r2(month + SB.n(f.deposit) + SB.n(f.setup));
  var n = C.now(s);
  var rest = SB.r2(n.free + n.rates.depot + SB.n(f.replace) - month);
  return { month: month, movein: movein, rest: rest, etf: Math.max(0, rest), free: n.free, rate: n.rates.depot, replace: SB.n(f.replace) };
};

/* ---------- Gehalt & Überstunden ---------- */
C.ot = function (s) {
  s = s || SB.state;
  var o = s.studio.ot;
  var gross = SB.r2(SB.n(o.hours) * SB.n(o.wage) * (1 + SB.n(o.bonus) / 100));
  var days = SB.n(o.day) > 0 ? SB.n(o.hours) / SB.n(o.day) : 0;
  return { gross: gross, days: days };
};

/* ---------- Kaufkraft & Gehaltsplus ---------- */
C.growth = function (s) {
  s = s || SB.state;
  var g = s.studio.growth;
  var years = Math.max(0, Math.min(100, SB.n(g.years)));
  var months = Math.round(years * 12);
  var gm = Math.pow(1 + SB.n(s.ret) / 100, 1 / 12);
  var base = SB.n(s.monthly), salary = SB.n(s.salary);
  var raise = SB.n(g.raise) / 100, part = SB.n(g.pct) / 100;
  var a = SB.n(s.depot), b = SB.n(s.depot), steps = [];
  for (var i = 1; i <= months; i++) {
    a = a * gm + base;
    var yr = Math.floor((i - 1) / 12);                 // erste Erhöhung ab Monat 13
    var extra = yr > 0 ? salary * (Math.pow(1 + raise, yr) - 1) * part : 0;
    b = b * gm + base + extra;
    if (i % 12 === 0) steps.push({ year: i / 12, plain: a, raised: b, extra: SB.r2(extra) });
  }
  var real = Math.pow(1 + SB.n(g.inf) / 100, years);
  return {
    years: years, plain: a, raised: b, diff: SB.r2(b - a),
    goal2: SB.n(s.goal2), todayValue: real > 0 ? SB.n(s.goal2) / real : SB.n(s.goal2),
    factor: real, steps: steps,
    lastExtra: months >= 12 ? SB.r2(salary * (Math.pow(1 + raise, Math.floor((months - 1) / 12)) - 1) * part) : 0
  };
};

/* ---------- Buchungsanalyse ---------- */
C.analysis = function (s) {
  s = s || SB.state;
  var books = s.extra.books || [];
  var tele = books.filter(function (b) { return /telekom/i.test(b.name) && b.value < 0; });
  var credits = books.filter(function (b) { return b.value > 0 && b.cat !== 'Umbuchung'; });
  var usedRefund = {};
  books.forEach(function (b) { if (b.refund) usedRefund[b.refund] = (usedRefund[b.refund] || 0) + 1; });

  var teleRows = tele.map(function (t) {
    var key = t.date + '|' + t.value + '|' + t.name;
    var linked = books.filter(function (b) { return b.refund === key; });
    var got = SB.r2(linked.reduce(function (a, b) { return a + Math.abs(b.value); }, 0));
    var want = Math.abs(t.value);
    var cands = credits.filter(function (c) {
      return !c.refund && SB.ymOf(c.date) === SB.ymOf(t.date) && c.value > 0 && c.value <= want + 0.005;
    });
    return { book: t, key: key, want: want, got: got, open: SB.r2(want - got), linked: linked, cands: cands };
  }).sort(function (a, b) { return a.book.date < b.book.date ? 1 : -1; });

  /* Preisabweichungen zu gleichnamigen Vertrags- oder Budgetposten */
  var refs = [];
  (s.extra.contracts || []).forEach(function (c) { if (c.name) refs.push({ name: c.name, amount: SB.n(c.amount), kind: 'Vertrag', freq: SB.n(c.freq, 1) }); });
  (s.costs || []).forEach(function (c) { if (c[0]) refs.push({ name: c[0], amount: SB.n(c[1]), kind: 'Budget', freq: 1 }); });
  var devs = [];
  refs.forEach(function (r) {
    var hits = books.filter(function (b) {
      return b.value < 0 && b.name && String(b.name).toLowerCase().indexOf(String(r.name).toLowerCase()) >= 0;
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (!hits.length) return;
    var last = hits[0], paid = Math.abs(last.value), diff = SB.r2(paid - r.amount);
    if (Math.abs(diff) < 0.005) return;
    devs.push({ name: r.name, kind: r.kind, planned: r.amount, paid: paid, diff: diff, date: last.date, year: SB.r2(diff * (12 / r.freq)) });
  });

  var splits = books.filter(function (b) { return b.splitDaily !== undefined && b.splitDaily !== null; })
    .map(function (b) { return { book: b, daily: Math.min(Math.abs(SB.n(b.splitDaily)), Math.abs(b.value)), rest: SB.r2(Math.abs(b.value) - Math.min(Math.abs(SB.n(b.splitDaily)), Math.abs(b.value))) }; });

  return {
    tele: teleRows,
    openSum: SB.r2(teleRows.reduce(function (a, r) { return a + Math.max(0, r.open); }, 0)),
    devs: devs, devYear: SB.r2(devs.reduce(function (a, d) { return a + d.year; }, 0)),
    splits: splits,
    splitTotal: SB.r2(splits.reduce(function (a, x) { return a + Math.abs(x.book.value); }, 0)),
    splitDaily: SB.r2(splits.reduce(function (a, x) { return a + x.daily; }, 0))
  };
};

/* ---------- Zielumleitung: Vergleich ---------- */
C.redirectCompare = function (share, s) {
  s = s || SB.state;
  var max = 600;   // bis zu 50 Jahre
  return {
    off: { move: C.moveReach({ state: s, share: null, maxMonths: max }), goal: C.reachMonth(s.goal, { state: s, share: null, maxMonths: max }) },
    on: { move: C.moveReach({ state: s, share: share, maxMonths: max }), goal: C.reachMonth(s.goal, { state: s, share: share, maxMonths: max }) },
    share: share, max: max
  };
};

/* ---------- Was wäre, wenn? ---------- */
C.whatIf = function (s, costNow, alone, shared) {
  s = s || SB.state;
  var n = C.now(s);
  function v(cost) { return SB.r2(n.free + SB.n(costNow) - SB.n(cost)); }
  return { base: n.free, included: SB.n(costNow), alone: v(alone), shared: v(shared), diff: SB.r2(v(shared) - v(alone)) };
};

/* ---------- Gewicht: Wochen ---------- */
/* Eine Woche hat bis zu sieben Tageswerte. Fehlt ein Tag, rechnet der Schnitt
   nur mit den vorhandenen. Steht kein Tag drin, gilt der Schnitt von Hand. */
C.weekAvg = function (wk) {
  if (!wk) return { avg: null, count: 0, manual: false };
  var sum = 0, n = 0, i;
  for (i = 0; i < 7; i++) if (wk.days[i] !== null && wk.days[i] !== undefined) { sum += wk.days[i]; n++; }
  if (n > 0) return { avg: SB.r2(sum / n), count: n, manual: false };
  if (wk.avg !== null && wk.avg !== undefined) return { avg: SB.r2(wk.avg), count: 0, manual: true };
  return { avg: null, count: 0, manual: false };
};

C.weightRows = function (s) {
  s = s || SB.state;
  var out = [], prev = null, first = null;
  (s.weight.weeks || []).forEach(function (wk, i) {
    var a = C.weekAvg(wk);
    if (first === null && a.avg !== null) first = a.avg;
    out.push({
      i: i, week: i + 1, avg: a.avg, count: a.count, manual: a.manual,
      note: wk.note || '',
      delta: (a.avg !== null && prev !== null) ? SB.r2(a.avg - prev) : null,
      total: (a.avg !== null && first !== null) ? SB.r2(a.avg - first) : null,
      days: wk.days.slice()
    });
    if (a.avg !== null) prev = a.avg;
  });
  return out;
};

C.weightStats = function (s) {
  s = s || SB.state;
  var rows = C.weightRows(s);
  var filled = rows.filter(function (r) { return r.avg !== null; });
  var last = rows.length ? rows[rows.length - 1] : null;
  var lastFilled = filled.length ? filled[filled.length - 1] : null;
  var goal = SB.n(s.weight.goal);
  var vals = filled.map(function (r) { return r.avg; });
  return {
    rows: rows, weeks: rows.length, filledCount: filled.length,
    current: last, last: lastFilled,
    prev: filled.length > 1 ? filled[filled.length - 2] : null,
    firstAvg: filled.length ? filled[0].avg : null,
    min: vals.length ? Math.min.apply(null, vals) : null,
    max: vals.length ? Math.max.apply(null, vals) : null,
    goal: goal,
    toGoal: (goal > 0 && lastFilled) ? SB.r2(lastFilled.avg - goal) : null,
    unit: s.weight.unit || 'kg'
  };
};

/* ---------- Pies: Portfolios mit Zielgewichtung ---------- */
C.pieValue = function (p) {                       // nur Positionen, ohne Barmittel
  return SB.r2((p.holdings || []).reduce(function (a, h) { return a + SB.n(h.value); }, 0));
};
C.pieTotal = function (p) { return SB.r2(C.pieValue(p) + SB.n(p.cash)); };
C.pieCost = function (p) {
  return SB.r2((p.holdings || []).reduce(function (a, h) { return a + SB.n(h.cost); }, 0));
};
C.pieGain = function (p) {
  var cost = C.pieCost(p), val = C.pieValue(p);
  return { abs: SB.r2(val - cost), cost: cost, value: val, pct: cost > 0 ? SB.r2((val - cost) / cost * 100) : 0 };
};
C.targetSum = function (p) {
  return SB.r2((p.holdings || []).reduce(function (a, h) { return a + SB.n(h.target); }, 0));
};

/* Positionen mit Ist-Anteil, Abweichung und Ausgleich.
   Der Ist-Anteil rechnet gegen den Gesamtwert der Pie, Barmittel eingeschlossen –
   so wie Trading 212 es zeigt. Der Ausgleich verteilt nur die Positionen. */
C.pieRows = function (p) {
  var total = C.pieTotal(p), val = C.pieValue(p), tsum = C.targetSum(p);
  return (p.holdings || []).map(function (h, i) {
    var target = SB.n(h.target);
    var norm = tsum > 0 ? target / tsum : 0;          // auf 100 % normiert
    var should = SB.r2(val * norm);                   // Soll aus dem Positionswert
    var gain = SB.r2(SB.n(h.value) - SB.n(h.cost));
    return {
      i: i, id: h.id, name: h.name || 'Position',
      target: target, norm: SB.r2(norm * 100),
      value: SB.n(h.value), cost: SB.n(h.cost),
      is: total > 0 ? SB.r2(SB.n(h.value) / total * 100) : 0,
      isOfVal: val > 0 ? SB.r2(SB.n(h.value) / val * 100) : 0,
      should: should, diff: SB.r2(should - SB.n(h.value)),
      gain: gain, gainPct: SB.n(h.cost) > 0 ? SB.r2(gain / SB.n(h.cost) * 100) : 0
    };
  });
};

/* Betrag auf die Positionen einer Pie verteilen.
   mode 'fix'  = zuerst die Untergewichte auffüllen, der Rest nach Zielgewichtung
   mode 'flat' = komplett nach Zielgewichtung */
C.pieSpread = function (p, amount, mode) {
  amount = SB.r2(Math.max(0, SB.n(amount)));
  var rows = C.pieRows(p), tsum = C.targetSum(p);
  var out = rows.map(function (r) { return { i: r.i, id: r.id, name: r.name, target: r.target, norm: r.norm, value: r.value, buy: 0 }; });
  if (!rows.length || tsum <= 0 || amount <= 0) return { rows: out, amount: amount, rest: amount, mode: mode || 'fix' };

  function byTarget(rest) {
    out.forEach(function (o) { o.buy = SB.r2(o.buy + rest * (o.target / tsum)); });
  }

  if (mode === 'flat') { byTarget(amount); }
  else {
    var val = C.pieValue(p), after = val + amount;
    var need = rows.map(function (r) { return Math.max(0, SB.r2(after * (r.target / tsum) - r.value)); });
    var nsum = need.reduce(function (a, b) { return a + b; }, 0);
    if (nsum <= 0) { byTarget(amount); }
    else if (nsum >= amount) { out.forEach(function (o, k) { o.buy = SB.r2(amount * (need[k] / nsum)); }); }
    else { out.forEach(function (o, k) { o.buy = need[k]; }); byTarget(amount - nsum); }
  }

  /* Rundungsrest auf die größte Position legen, damit die Summe genau stimmt */
  var sum = out.reduce(function (a, o) { return a + o.buy; }, 0);
  var rest = SB.r2(amount - sum);
  if (Math.abs(rest) >= 0.01) {
    var big = 0;
    out.forEach(function (o, k) { if (o.buy > out[big].buy) big = k; });
    out[big].buy = SB.r2(out[big].buy + rest);
  }
  return { rows: out, amount: amount, rest: 0, mode: mode || 'fix' };
};

/* Sparrate über alle Pies verteilen: erst nach deren Anteil, dann in jeder Pie.
   Summieren die Anteile nicht auf 100 %, wird anteilig normiert. */
C.pieSplit = function (amount, mode, s) {
  s = s || SB.state;
  amount = SB.r2(Math.max(0, SB.n(amount)));
  var pies = s.pies || [];
  var ssum = SB.r2(pies.reduce(function (a, p) { return a + SB.n(p.share); }, 0));
  var out = pies.map(function (p) {
    var part = ssum > 0 ? SB.r2(amount * (SB.n(p.share) / ssum)) : 0;
    return { id: p.id, name: p.name, share: SB.n(p.share), amount: part, spread: C.pieSpread(p, part, mode).rows };
  });
  var sum = out.reduce(function (a, o) { return a + o.amount; }, 0);
  return { pies: out, amount: amount, shareSum: ssum, rest: SB.r2(amount - sum) };
};

/* Alle Pies zusammen */
C.pieSum = function (s) {
  s = s || SB.state;
  var pies = s.pies || [];
  var total = 0, cost = 0, cash = 0, val = 0;
  pies.forEach(function (p) { total += C.pieTotal(p); cost += C.pieCost(p); cash += SB.n(p.cash); val += C.pieValue(p); });
  var gain = SB.r2(val - cost);
  return {
    count: pies.length, total: SB.r2(total), value: SB.r2(val), cash: SB.r2(cash),
    cost: SB.r2(cost), gain: gain, gainPct: cost > 0 ? SB.r2(gain / cost * 100) : 0
  };
};
})(window);
