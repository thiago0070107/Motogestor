/* Listas fixas do app: aplicativos, categorias, peças, cronograma por km, abas, cores do gráfico. */
export const APPS = ["iFood", "99 Entrega", "Uber Flash", "Lalamove", "Mercado Livre", "Keeta", "Particular"];

export const APP_COLORS = { "iFood": "#EA1D2C", "99 Entrega": "#FFD200", "Uber Flash": "#000000", "Lalamove": "#FF6600", "Mercado Livre": "#FFE600", "Keeta": "#00B8D9", "Particular": "#4CAF50" };

export const APP_TEXT_COLORS = { "iFood": "#fff", "99 Entrega": "#000", "Uber Flash": "#fff", "Lalamove": "#fff", "Mercado Livre": "#000", "Keeta": "#fff", "Particular": "#fff" };

export const MAINTENANCE_ITEMS = [
  { key: "oleo",           label: "Troca de Óleo",        icon: "🛢️",  km: 2000,  desc: "Óleo do motor (mineral/semissintético)" },
  { key: "filtro_oleo",    label: "Filtro de Óleo",        icon: "🔩",  km: 4000,  desc: "Trocar junto com o óleo a cada 2 trocas" },
  { key: "vela",           label: "Vela de Ignição",       icon: "⚡",  km: 8000,  desc: "Vela de ignição padrão ou iridium" },
  { key: "filtro_ar",      label: "Filtro de Ar",          icon: "💨",  km: 10000, desc: "Limpeza ou substituição do filtro de ar" },
  { key: "corrente",       label: "Kit Relação",           icon: "⛓️",  km: 20000, desc: "Corrente, coroa e pinhão — lubrificar a cada 500 km" },
  { key: "pastilhas",      label: "Pastilhas de Freio",    icon: "🛑",  km: 12000, desc: "Freio dianteiro e traseiro", wear: true },
  { key: "revisao",        label: "Revisão Geral",         icon: "📋",  km: 5000,  desc: "Regulagem de válvulas, cabo, freios e pneus" },
  { key: "pneu_dianteiro", label: "Pneu Dianteiro",        icon: "⚫",  km: 20000, desc: "Troca conforme o desgaste · calibre 29 PSI", wear: true },
  { key: "pneu_traseiro",  label: "Pneu Traseiro",         icon: "⚫",  km: 12000, desc: "Troca conforme o desgaste · calibre 33 PSI", wear: true },
  { key: "fluido_freio",   label: "Fluido de Freio",       icon: "💧",  km: 15000, desc: "DOT 3 ou DOT 4 — trocar a cada 2 anos ou 15 mil km" },
  { key: "rolamento",      label: "Rolamento de Roda",     icon: "🔄",  km: 25000, desc: "Verificar folga e ruído nas rodas" },
  { key: "amortecedor",    label: "Amortecedor Traseiro",  icon: "🏍️",  km: 30000, desc: "Verificar vazamento e resposta" },
  { key: "outro",          label: "Outro serviço",         icon: "🛠️",  km: 0,     desc: "Qualquer outro reparo ou peça" },
];

export const ITEM_BY_KEY = Object.fromEntries(MAINTENANCE_ITEMS.map(i => [i.key, i]));

export const KM_SCHEDULE = [
  { km: 1000,  items: ["Primeira revisão (concessionária) — essencial para garantia"] },
  { km: 3000,  items: ["🛢️ Troca de Óleo", "📋 Verificar freios e pneus"] },
  { km: 5000,  items: ["📋 Revisão Geral", "⚡ Verificar vela de ignição", "⛓️ Lubrificar corrente"] },
  { km: 6000,  items: ["🛢️ Troca de Óleo + 🔩 Filtro de Óleo"] },
  { km: 8000,  items: ["⚡ Vela de Ignição", "📋 Revisão Geral"] },
  { km: 9000,  items: ["🛢️ Troca de Óleo"] },
  { km: 10000, items: ["💨 Filtro de Ar", "⛓️ Avaliar Corrente/Relação", "📋 Revisão Geral"] },
  { km: 12000, items: ["🛢️ Troca de Óleo + 🔩 Filtro de Óleo", "🛑 Pastilhas de Freio"] },
  { km: 15000, items: ["📋 Revisão Geral", "⚫ Avaliar Pneu Traseiro", "💧 Fluido de Freio"] },
  { km: 18000, items: ["🛢️ Troca de Óleo", "⚡ Vela de Ignição"] },
  { km: 20000, items: ["⚫ Pneu Dianteiro", "⛓️ Kit Corrente/Coroa/Pinhão", "📋 Revisão Geral"] },
  { km: 24000, items: ["🛢️ Troca de Óleo + 🔩 Filtro de Óleo", "🛑 Pastilhas de Freio", "💨 Filtro de Ar"] },
  { km: 25000, items: ["🔄 Rolamento de Roda — verificar folga"] },
  { km: 30000, items: ["📋 Revisão Completa", "🏍️ Amortecedor Traseiro", "⚫ Pneu Traseiro", "💧 Fluido de Freio"] },
];

export const DIARIA_CATS = [
  { key: "Alimentação", icon: "🍔" }, { key: "Lavagem", icon: "🧽" }, { key: "Estacionamento", icon: "🅿️" },
  { key: "Recarga celular", icon: "📱" }, { key: "Pedágio", icon: "🛣️" }, { key: "Multa", icon: "🚨" }, { key: "Outros", icon: "📦" },
];

export const FIXA_CATS = [
  { key: "Parcela da moto", icon: "🏍️" }, { key: "Aluguel da moto", icon: "🔑" }, { key: "Seguro", icon: "🛡️" },
  { key: "Plano de celular", icon: "📶" }, { key: "Bag/Baú", icon: "🎒" }, { key: "MEI/Impostos", icon: "🧾" }, { key: "Outros fixos", icon: "📌" },
];

export const CAT_ICON = Object.fromEntries([...DIARIA_CATS, ...FIXA_CATS, { key: "Gasolina", icon: "⛽" }, { key: "Manutenção", icon: "🔧" }].map(c => [c.key, c.icon]));

export /* Tema: azul-marinho + azul elétrico */
const BLUE = { accent: "#E11D48", soft: "rgba(225,29,72,.16)" };

export const TAB_THEME = Object.fromEntries(["dashboard", "earnings", "expenses", "fuel", "maintenance", "agenda", "reports"].map(k => [k, BLUE]));

export /* Cores do gráfico — validadas para fundo escuro e daltonismo */
const SERIES = [
  { key: "fat",    label: "Ganhos", color: "#0EA572" },
  { key: "gastos", label: "Gastos", color: "#E11D48", dash: "5 4" },
  { key: "lucro",  label: "Lucro",  color: "#3B82F6" },
];

export const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export const MONTHS_FULL = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export const TABS = [
  { key: "dashboard",   icon: "⚡", label: "Início" },
  { key: "earnings",    icon: "💰", label: "Ganhos" },
  { key: "expenses",    icon: "💸", label: "Despesas" },
  { key: "fuel",        icon: "⛽", label: "Gasolina" },
  { key: "maintenance", icon: "🔧", label: "Moto" },
  { key: "agenda",      icon: "📅", label: "Agenda" },
  { key: "reports",     icon: "📊", label: "Relatórios" },
];

export const STATUS_UI = {
  overdue: { label: "Vencido", color: "#EF4444" },
  soon:    { label: "Perto",   color: "#F59E0B" },
  ok:      { label: "Em dia",  color: "var(--emerald-text)" },
  none:    { label: "Sem registro", color: "var(--muted)" },
};

export const PERIODS = [
  { key: "dia",    label: "Dia",    limit: 14, noun: "dias" },
  { key: "semana", label: "Semana", limit: 12, noun: "semanas" },
  { key: "mes",    label: "Mês",    limit: 12, noun: "meses" },
];
