/* Busca dos relatórios calculados no banco (funções fn_resumo_periodo e fn_gastos_por_categoria). */
import { labelBucket } from "./calculos";
import { addDays, isoOf, parseIso, startOfWeekIso } from "./formato";

export async function fetchServerReport(client, ledger, period) {
  const t = ledger.today;
  let ini = period === "dia" ? addDays(t, -13) : period === "semana" ? addDays(startOfWeekIso(t), -7 * 11) : (() => { const d = parseIso(t); return isoOf(new Date(d.getFullYear(), d.getMonth() - 11, 1)); })();
  if (ini < ledger.earliest) ini = period === "dia" ? ledger.earliest : period === "semana" ? startOfWeekIso(ledger.earliest) : ledger.earliest.slice(0, 8) + "01";
  const [res, cats] = await Promise.all([
    client.rpc("fn_resumo_periodo", { p_periodo: period, p_inicio: ini, p_fim: t }),
    client.rpc("fn_gastos_por_categoria", { p_inicio: ini, p_fim: t }),
  ]);
  if (res.error) throw res.error;
  if (cats.error) throw cats.error;
  const rows = res.data || [];
  const multiYear = rows.length && rows[0].periodo_inicio.slice(0, 4) !== rows[rows.length - 1].periodo_inicio.slice(0, 4);
  const data = rows.map(r => {
    const key = period === "mes" ? r.periodo_inicio.slice(0, 7) : r.periodo_inicio;
    return { key, fat: +r.ganhos, gastos: +r.gastos, lucro: +r.lucro, cats: {}, ...labelBucket(period, key, multiYear) };
  });
  return { data, cats: Object.fromEntries((cats.data || []).map(c => [c.categoria, +c.valor])) };
}
