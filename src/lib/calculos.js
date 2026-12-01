/* Regras de negócio calculadas no aparelho: lucro diário com rateios, km atual, situação das peças, agrupamento dos relatórios. */
import { MONTHS, MONTHS_FULL, PERIODS } from "./constantes";
import { addDays, daysBetween, daysInMonth, ddmm, fmtDay, parseIso, startOfWeekIso, todayIso } from "./formato";

export const EMPTY_DAY = { ganhos: 0, diarias: 0, fuel: 0, maint: 0, fixas: 0, cats: {}, apps: {}, activity: false };

export function buildLedger(state) {
  const today = todayIso();
  const by = {};
  const get = (iso) => (by[iso] ||= { ganhos: 0, diarias: 0, fuel: 0, maint: 0, fixas: 0, cats: {}, apps: {}, activity: false });
  const addCat = (d, k, v) => { d.cats[k] = (d.cats[k] || 0) + v; };
  let earliest = today;
  const seen = (iso) => { if (iso && iso < earliest) earliest = iso; };

  for (const g of state.ganhos) {
    const d = get(g.date); d.ganhos += g.valor; d.apps[g.app] = (d.apps[g.app] || 0) + g.valor; d.activity = true; seen(g.date);
  }
  for (const x of state.despesas) {
    if (x.freq === "diaria") { const d = get(x.date); d.diarias += x.valor; addCat(d, x.cat, x.valor); d.activity = true; seen(x.date); continue; }
    seen(x.date);
    const end = x.end && x.end < today ? x.end : today;
    for (let iso = x.date; iso <= end; iso = addDays(iso, 1)) {
      const share = x.freq === "semanal" ? x.valor / 7 : x.valor / daysInMonth(parseIso(iso));
      const d = get(iso); d.fixas += share; addCat(d, x.cat, share);
    }
  }
  for (const a of state.abastecimentos) {
    const d = get(a.date); d.fuel += a.valor; addCat(d, "Gasolina", a.valor); d.activity = true; seen(a.date);
  }
  for (const m of state.manutencoes) {
    seen(m.date);
    const d0 = get(m.date); d0.activity = true;
    if (!m.valor) continue;
    const n = rateioDays(m);
    for (let i = 0; i < n; i++) {
      const iso = addDays(m.date, i);
      if (iso > today) break;
      const d = get(iso); d.maint += m.valor / n; addCat(d, "Manutenção", m.valor / n);
    }
  }

  const day = (iso) => {
    const d = by[iso] || EMPTY_DAY;
    const gastos = d.diarias + d.fuel + d.maint + d.fixas;
    return { ...d, gastos, lucro: d.ganhos - gastos };
  };
  const sumRange = (from, to) => {
    const t = { ganhos: 0, gastos: 0, lucro: 0 };
    for (let iso = from; iso <= to; iso = addDays(iso, 1)) { const d = day(iso); t.ganhos += d.ganhos; t.gastos += d.gastos; t.lucro += d.lucro; }
    return t;
  };
  return { by, day, sumRange, earliest, today };
}

export function fixedDailyToday(despesas) {
  const today = todayIso();
  return despesas.filter(x => x.freq !== "diaria" && x.date <= today && (!x.end || x.end >= today))
    .reduce((a, x) => a + (x.freq === "semanal" ? x.valor / 7 : x.valor / daysInMonth(new Date())), 0);
}

export function rateioDays(m) {
  if (m.rateioDias > 0) return Math.round(m.rateioDias);
  return m.rateio === "semana" ? 7 : m.rateio === "mes" ? daysInMonth(parseIso(m.date)) : 1;
}

export /* Km atual: última leitura do odômetro + km rodados depois (abastecimentos ou média diária) */
function computeKm(state) {
  const today = todayIso();
  const readings = [
    ...(state.odometro || []).map(o => ({ date: o.date, km: o.km })),
    ...state.manutencoes.filter(m => m.km > 0).map(m => ({ date: m.date, km: m.km })),
  ].sort((a, b) => (a.date === b.date ? a.km - b.km : a.date < b.date ? -1 : 1));

  // média de km por dia: leituras dos últimos 120 dias, senão abastecimentos dos últimos 30
  let kmPerDay = null;
  const recent = readings.filter(r => daysBetween(r.date, today) <= 120);
  if (recent.length >= 2) {
    const f = recent[0], l = recent[recent.length - 1];
    const d = daysBetween(f.date, l.date);
    if (d >= 3 && l.km > f.km) kmPerDay = (l.km - f.km) / d;
  }
  if (!kmPerDay) {
    const fuel = state.abastecimentos.filter(a => a.km > 0 && daysBetween(a.date, today) <= 30);
    if (fuel.length) {
      const first = fuel.reduce((m, a) => (a.date < m ? a.date : m), today);
      kmPerDay = fuel.reduce((s, a) => s + a.km, 0) / Math.max(7, daysBetween(first, today) + 1);
    }
  }

  if (!readings.length) return { km: 0, known: false, kmPerDay, readings };
  const last = readings[readings.length - 1];
  const maxKm = Math.max(...readings.map(r => r.km));
  const daysSince = daysBetween(last.date, today);
  const fuelAfter = state.abastecimentos.filter(a => a.date > last.date).reduce((s, a) => s + (a.km || 0), 0);
  let extra = 0, source = "odometro";
  if (fuelAfter > 0) { extra = fuelAfter; source = "abastecimentos"; }
  else if (kmPerDay && daysSince > 0) { extra = Math.round(kmPerDay * daysSince); source = "media"; }
  return { km: Math.max(maxKm, last.km + extra), known: true, lastReading: last, daysSince, extra, source, kmPerDay, stale: daysSince >= 4, readings };
}

export /* Situação de cada peça, aprendendo com o histórico de trocas do usuário */
function itemStatus(state, item, kmInfo) {
  const hist = state.manutencoes.filter(m => m.item === item.key && m.km > 0).sort((a, b) => a.km - b.km);
  const diffs = [], dayDiffs = [];
  for (let i = 1; i < hist.length; i++) {
    const d = hist[i].km - hist[i - 1].km;
    if (d > 50) { diffs.push(d); dayDiffs.push(daysBetween(hist[i - 1].date, hist[i].date)); }
  }
  const learned = diffs.length ? Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length) : null;
  const learnedDays = dayDiffs.length ? Math.round(dayDiffs.reduce((a, b) => a + b, 0) / dayDiffs.length) : null;
  const paid = hist.filter(m => m.valor > 0);
  const avgCost = paid.length ? paid.reduce((s, m) => s + m.valor, 0) / paid.length : null;
  const cfg = (state.intervalos || {})[item.key] || {};
  const modo = cfg.modo || (item.wear ? "desgaste" : "auto");
  let interval, src;
  if (modo === "fixo" && cfg.km > 0) { interval = cfg.km; src = "fixo"; }
  else if (learned) { interval = learned; src = "media"; }
  else { interval = item.km; src = "padrao"; }
  const last = hist[hist.length - 1] || null;
  const base = { item, hist, learned, learnedDays, avgCost, modo, interval, src, last, count: hist.length };
  if (!last || !kmInfo.known) return { ...base, status: "none", pct: 0, remaining: null, daysLeft: null };
  const used = kmInfo.km - last.km;
  const remaining = interval - used;
  const pct = Math.min(100, Math.max(0, (used / interval) * 100));
  const soonAt = Math.max(interval * 0.15, 200);
  const status = remaining <= 0 ? "overdue" : remaining <= soonAt ? "soon" : "ok";
  const daysLeft = kmInfo.kmPerDay ? Math.max(0, Math.round(remaining / kmInfo.kmPerDay)) : null;
  return { ...base, status, pct, remaining, used, daysLeft };
}

export function suggestDays(st0) {
  if (st0.learnedDays) return Math.max(1, st0.learnedDays);
  return null;
}

export function buildBuckets(ledger, period) {
  const map = new Map();
  for (let iso = ledger.earliest; iso <= ledger.today; iso = addDays(iso, 1)) {
    const key = period === "dia" ? iso : period === "semana" ? startOfWeekIso(iso) : iso.slice(0, 7);
    if (!map.has(key)) map.set(key, { key, fat: 0, gastos: 0, lucro: 0, cats: {} });
    const b = map.get(key), d = ledger.day(iso);
    b.fat += d.ganhos; b.gastos += d.gastos; b.lucro += d.lucro;
    for (const [k, v] of Object.entries(d.cats)) b.cats[k] = (b.cats[k] || 0) + v;
  }
  const limit = PERIODS.find(p => p.key === period).limit;
  const list = [...map.values()].slice(-limit);
  const multiYear = list.length && list[0].key.slice(0, 4) !== list[list.length - 1].key.slice(0, 4);
  return list.map(b => {
    if (period === "dia") { const d = parseIso(b.key); return { ...b, short: ddmm(d), long: fmtDay(b.key) }; }
    if (period === "semana") { const d = parseIso(b.key), e = parseIso(addDays(b.key, 6)); return { ...b, short: ddmm(d), long: `Semana ${ddmm(d)} – ${ddmm(e)}` }; }
    const [yy, mm] = b.key.split("-").map(Number);
    return { ...b, short: multiYear ? `${MONTHS[mm - 1]}/${String(yy).slice(2)}` : MONTHS[mm - 1], long: `${MONTHS_FULL[mm - 1]} ${yy}` };
  });
}

export function niceTicks(min, max, count = 4) {
  const range = max - min || 1;
  const rough = range / count;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= rough) || 10 * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

export function labelBucket(period, key, multiYear) {
  if (period === "dia") { const d = parseIso(key); return { short: ddmm(d), long: fmtDay(key) }; }
  if (period === "semana") { const d = parseIso(key), e = parseIso(addDays(key, 6)); return { short: ddmm(d), long: `Semana ${ddmm(d)} – ${ddmm(e)}` }; }
  const [yy, mm] = key.split("-").map(Number);
  return { short: multiYear ? `${MONTHS[mm - 1]}/${String(yy).slice(2)}` : MONTHS[mm - 1], long: `${MONTHS_FULL[mm - 1]} ${yy}` };
}
