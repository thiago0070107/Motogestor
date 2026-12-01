/* Mapeamento app ↔ tabelas do banco, diferença entre estados e fila de operações offline. */
import { rateioDays } from "./calculos";
import { ITEM_BY_KEY } from "./constantes";
import { uid } from "./formato";

export const APP_ID = { "iFood": "ifood", "99 Entrega": "99_entrega", "Uber Flash": "uber_flash", "Lalamove": "lalamove", "Mercado Livre": "mercado_livre", "Keeta": "keeta", "Particular": "particular" };

export const CAT_ID = {
  "Alimentação": "alimentacao", "Lavagem": "lavagem", "Estacionamento": "estacionamento", "Recarga celular": "recarga_celular", "Pedágio": "pedagio", "Multa": "multa", "Outros": "outros",
  "Parcela da moto": "parcela_moto", "Aluguel da moto": "aluguel_moto", "Seguro": "seguro", "Plano de celular": "plano_celular", "Bag/Baú": "bag_bau", "MEI/Impostos": "mei_impostos", "Outros fixos": "outros_fixos",
};

export const invert = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));

export const APP_NAME = invert(APP_ID), CAT_NAME = invert(CAT_ID);

export const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ""));

export const MOTO_LISTS = ["abastecimentos", "manutencoes", "odometro"];

export const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export const LIST_SPEC = {
  ganhos: {
    table: () => "ganhos",
    toRow: (g) => ({ sync_id: g.id, aplicativo_id: APP_ID[g.app] || "particular", data: g.date, valor: +g.valor, observacao: g.nota || null }),
    fromRow: (r) => clean({ id: r.sync_id, app: APP_NAME[r.aplicativo_id] || "Particular", date: r.data, valor: +r.valor, nota: r.observacao || undefined }),
  },
  despesas: {
    table: (x) => (x.freq === "diaria" ? "despesas" : "despesas_fixas"),
    toRow: (x) => x.freq === "diaria"
      ? { sync_id: x.id, categoria_id: CAT_ID[x.cat] || "outros", data: x.date, valor: +x.valor, observacao: x.nota || null }
      : { sync_id: x.id, categoria_id: CAT_ID[x.cat] || "outros_fixos", frequencia: x.freq, valor: +x.valor, inicio: x.date, fim: x.end || null, observacao: x.nota || null },
  },
  abastecimentos: {
    table: () => "abastecimentos",
    toRow: (a) => ({ sync_id: a.id, moto_sync_id: a.motoId, data: a.date, litros: a.litros > 0 ? +a.litros : null, valor: +a.valor, km_rodados: a.km > 0 ? Math.round(a.km) : null }),
    fromRow: (r) => ({ id: r.sync_id, motoId: r.moto_sync_id, date: r.data, litros: +r.litros || 0, valor: +r.valor, km: r.km_rodados || 0 }),
  },
  odometro: {
    table: () => "leituras_odometro",
    toRow: (o) => ({ sync_id: o.id, moto_sync_id: o.motoId, data: o.date, km: Math.round(o.km) }),
    fromRow: (r) => ({ id: r.sync_id, motoId: r.moto_sync_id, date: r.data, km: r.km }),
  },
  manutencoes: {
    table: () => "manutencoes",
    toRow: (m, uidUser) => ({ sync_id: m.id, moto_sync_id: m.motoId, peca_id: m.item, data: m.date, km: Math.round(m.km), valor: +m.valor || 0, rateio_dias: rateioDays(m), observacao: m.nota || null, foto_path: m.fotoId ? `${uidUser}/${m.fotoId}.jpg` : null }),
    fromRow: (r) => clean({ id: r.sync_id, motoId: r.moto_sync_id, item: r.peca_id, date: r.data, km: r.km, valor: +r.valor, rateioDias: r.rateio_dias, nota: r.observacao || undefined, fotoId: r.foto_path ? r.foto_path.split("/")[1].replace(/\.jpg$/, "") : undefined }),
  },
};

export function snapshot(s) {
  return { ganhos: s.ganhos, despesas: s.despesas, abastecimentos: s.abastecimentos, manutencoes: s.manutencoes, odometro: s.odometro, goals: s.goals, intervalos: s.intervalos, motos: s.motos || [] };
}

export /* Compara o estado anterior com o novo e gera as operações para o banco */
function diffOps(prev, next, uidUser) {
  const ops = [];
  // motos primeiro (os lançamentos apontam para elas; a principal é trocada por função própria)
  const mb = new Map((prev.motos || []).map(m => [m.id, m]));
  for (const m of next.motos || []) {
    const o = mb.get(m.id);
    const strip = ({ principal, ...r }) => r;
    if (!o || JSON.stringify(strip(o)) !== JSON.stringify(strip(m))) {
      ops.push({ key: `motos:${m.id}`, table: "motos", kind: "upsert", row: { sync_id: m.id, apelido: m.apelido, modelo: m.modelo || null, placa: m.placa || null, ativa: m.ativa !== false, ...(o ? {} : { principal: !!m.principal }) } });
    }
    if (o && m.principal && !o.principal) ops.push({ key: `rpc:principal`, kind: "rpc", fn: "fn_definir_moto_principal", args: { p_moto_id: m.id } });
  }
  for (const list of Object.keys(LIST_SPEC)) {
    const spec = LIST_SPEC[list];
    const before = new Map((prev[list] || []).map(x => [x.id, x]));
    const after = new Map((next[list] || []).map(x => [x.id, x]));
    for (const [id, x] of after) {
      const old = before.get(id);
      if (old && JSON.stringify(old) === JSON.stringify(x)) continue;
      if (old && spec.table(old) !== spec.table(x)) ops.push({ key: `${spec.table(old)}:${id}`, table: spec.table(old), kind: "delete", match: { sync_id: id } });
      ops.push({ key: `${spec.table(x)}:${id}`, table: spec.table(x), kind: "upsert", row: spec.toRow(x, uidUser) });
    }
    for (const [id, x] of before) if (!after.has(id)) ops.push({ key: `${spec.table(x)}:${id}`, table: spec.table(x), kind: "delete", match: { sync_id: id } });
  }
  // metas (no perfil)
  if (JSON.stringify(prev.goals) !== JSON.stringify(next.goals) && next.goals) {
    ops.push({ key: "usuarios:metas", table: "usuarios", kind: "update", match: { auth_id: uidUser }, row: { meta_diaria: +next.goals.diaria || 0, meta_semanal: +next.goals.semanal || 0, meta_mensal: +next.goals.mensal || 0 } });
  }
  // intervalos por moto e peça
  const pi = prev.intervalos || {}, ni = next.intervalos || {};
  for (const motoId of new Set([...Object.keys(pi), ...Object.keys(ni)])) {
    if (!isUuid(motoId)) continue;
    const a = pi[motoId] || {}, b = ni[motoId] || {};
    for (const peca of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (JSON.stringify(a[peca]) === JSON.stringify(b[peca])) continue;
      const key = `intervalos_peca:${motoId}:${peca}`;
      if (!b[peca]) ops.push({ key, table: "intervalos_peca", kind: "delete", match: { moto_sync_id: motoId, peca_id: peca } });
      else ops.push({ key, table: "intervalos_peca", kind: "upsert", onConflict: "moto_sync_id,peca_id", row: { moto_sync_id: motoId, peca_id: peca, modo: b[peca].modo || "auto", intervalo_km: b[peca].modo === "fixo" ? Math.round(b[peca].km) : null } });
    }
  }
  return ops;
}

export /* Junta operações na fila: a última operação de cada registro vence */
function mergeOutbox(queue, ops) {
  const q = [...queue];
  for (const op of ops) {
    const i = q.findIndex(x => x.key === op.key && x.kind !== "rpc");
    if (i >= 0 && op.kind !== "rpc") q.splice(i, 1);
    q.push(op);
  }
  return q;
}

export const isNetworkError = (e) => !e?.code || /fetch|network|timeout/i.test(e?.message || "") || String(e.code).startsWith("PGRST3");

export async function runOp(client, op) {
  if (op.kind === "upsert") return client.from(op.table).upsert(op.row, { onConflict: op.onConflict || "sync_id" });
  if (op.kind === "delete") return client.from(op.table).delete().match(op.match);
  if (op.kind === "update") return client.from(op.table).update(op.row).match(op.match);
  if (op.kind === "rpc") return client.rpc(op.fn, op.args);
  return { error: null };
}

export async function pullRemote(client) {
  const q = (t) => client.from(t).select("*");
  const [perfil, motos, ganhos, despesas, fixas, abast, leituras, manut, interv] = await Promise.all([
    client.from("usuarios").select("*").maybeSingle(), q("motos").order("criado_em"), q("ganhos"), q("despesas"), q("despesas_fixas"),
    q("abastecimentos"), q("leituras_odometro"), q("manutencoes"), q("intervalos_peca"),
  ]);
  const err = [perfil, motos, ganhos, despesas, fixas, abast, leituras, manut, interv].find(r => r.error)?.error;
  if (err) throw err;
  const intervalos = {};
  for (const r of interv.data) (intervalos[r.moto_sync_id] ||= {})[r.peca_id] = clean({ modo: r.modo, km: r.intervalo_km || undefined });
  const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  return {
    perfil: perfil.data,
    motos: motos.data.map(m => clean({ id: m.sync_id, apelido: m.apelido, modelo: m.modelo || undefined, placa: m.placa || undefined, principal: m.principal, ativa: m.ativa })),
    ganhos: ganhos.data.map(LIST_SPEC.ganhos.fromRow).sort(byDateDesc),
    despesas: [
      ...despesas.data.map(r => clean({ id: r.sync_id, date: r.data, freq: "diaria", cat: CAT_NAME[r.categoria_id] || "Outros", valor: +r.valor, nota: r.observacao || undefined })),
      ...fixas.data.map(r => clean({ id: r.sync_id, date: r.inicio, freq: r.frequencia, cat: CAT_NAME[r.categoria_id] || "Outros fixos", valor: +r.valor, end: r.fim || undefined, nota: r.observacao || undefined })),
    ].sort(byDateDesc),
    abastecimentos: abast.data.map(LIST_SPEC.abastecimentos.fromRow).sort(byDateDesc),
    odometro: leituras.data.map(LIST_SPEC.odometro.fromRow).sort(byDateDesc),
    manutencoes: manut.data.map(LIST_SPEC.manutencoes.fromRow).sort(byDateDesc),
    intervalos,
  };
}

export /* Prepara dados que estavam só no aparelho para subir: ids viram UUID e ganham a moto principal */
function prepareLocalForCloud(s, motoId) {
  const fix = (list) => (s[list] || []).map(x => ({ ...x, id: isUuid(x.id) ? x.id : uid(), ...(MOTO_LISTS.includes(list) ? { motoId: x.motoId || motoId } : {}) }));
  const flat = s.intervalos || {};
  const intervalos = Object.keys(flat).some(k => ITEM_BY_KEY[k]) ? { [motoId]: flat } : flat;
  return { ...s, ganhos: fix("ganhos"), despesas: fix("despesas"), abastecimentos: fix("abastecimentos"), manutencoes: fix("manutencoes"), odometro: fix("odometro"), intervalos };
}
