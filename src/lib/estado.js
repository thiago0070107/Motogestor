/* Estado inicial, carregamento do aparelho e migração de versões antigas. */
import { isoOf, todayIso, uid } from "./formato";

export const initialState = {
  ganhos: [], despesas: [], abastecimentos: [], manutencoes: [], odometro: [], intervalos: {},
  goals: { diaria: 300, semanal: 1800, mensal: 7000 },
  tab: "dashboard", celebrated: null,
};

export function migrateV2(old) {
  const s = { ...initialState, goals: old.goals || initialState.goals };
  for (const h of old.history || []) {
    let iso = h.iso;
    if (!iso && h.date) { const p = h.date.split("/").map(Number); if (p.length === 3) iso = isoOf(new Date(p[2], p[1] - 1, p[0])); }
    if (!iso) continue;
    Object.entries(h.earnings || {}).forEach(([app, v]) => v > 0 && s.ganhos.push({ id: uid(), date: iso, app, valor: v }));
    if (h.fuelCost > 0) s.abastecimentos.push({ id: uid(), date: iso, litros: 0, valor: h.fuelCost, km: 0 });
    if (h.alimentacao > 0) s.despesas.push({ id: uid(), date: iso, freq: "diaria", cat: "Alimentação", valor: h.alimentacao });
    if (h.outros > 0) s.despesas.push({ id: uid(), date: iso, freq: "diaria", cat: "Outros", valor: h.outros });
    if (h.parcela > 0) s.despesas.push({ id: uid(), date: iso, freq: "diaria", cat: "Outros", valor: h.parcela, nota: "Parcela (importado)" });
  }
  Object.entries(old.maintenanceKm || {}).forEach(([key, km]) => km > 0 && s.manutencoes.push({ id: uid(), date: todayIso(), item: key, km, valor: 0, rateio: "dia", nota: "Importado da versão anterior" }));
  return s;
}

export function loadState(key) {
  try {
    const v4 = localStorage.getItem(key);
    if (v4) return { ...initialState, ...JSON.parse(v4), tab: "dashboard" };
    if (!localStorage.getItem("motogestor_v3_imported")) {
      const v3 = localStorage.getItem("motoboy_app_v3");
      const v2 = localStorage.getItem("motoboy_app_v2");
      if (v3 || v2) {
        localStorage.setItem("motogestor_v3_imported", "1");
        if (v3) return { ...initialState, ...JSON.parse(v3), tab: "dashboard" };
        return migrateV2(JSON.parse(v2));
      }
    }
  } catch {}
  return initialState;
}
