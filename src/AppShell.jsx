/* Casca do app logado: cabeçalho, navegação, sincronização com o Supabase (fila offline), conta e alertas. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Eye, EyeOff, Gauge, Moon, Sun } from "lucide-react";
import { AlertLine, StaleKm } from "./components/Alertas";
import { PrimaryButton } from "./components/Formulario";
import { Empty } from "./components/Lista";
import { Sheet } from "./components/Sheet";
import { KmSheet } from "./components/sheets/KmSheet";
import { MotosSection } from "./components/sheets/MotosSheet";
import { buildLedger, computeKm, itemStatus } from "./lib/calculos";
import { ITEM_BY_KEY, MAINTENANCE_ITEMS, TABS, TAB_THEME } from "./lib/constantes";
import { confetti } from "./lib/efeitos";
import { initialState, loadState } from "./lib/estado";
import { buzz, greetNow, prefersReduced, uid } from "./lib/formato";
import { cloudPhotos, deletePhoto } from "./lib/fotos";
import { MOTO_LISTS, diffOps, isNetworkError, mergeOutbox, prepareLocalForCloud, pullRemote, runOp, snapshot } from "./lib/sync";
import { Agenda } from "./pages/Agenda";
import { Despesas } from "./pages/Despesas";
import { Ganhos } from "./pages/Ganhos";
import { Gasolina } from "./pages/Gasolina";
import { Inicio } from "./pages/Inicio";
import { Moto } from "./pages/Moto";
import { Relatorios } from "./pages/Relatorios";
import { st } from "./styles/estilos";

export function AppShell({ session }) {
  const storeKey = `motogestor_v5_${session.user.id}`;
  const [state, setState] = useState(() => loadState(storeKey));
  const [toast, setToast] = useState(null);
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState(session.mode === "cloud" ? "loading" : "local");
  const [accountOpen, setAccountOpen] = useState(false);
  const [kmOpen, setKmOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [hidden, setHidden] = useState(() => localStorage.getItem("motogestor_privacy") === "1");
  const [light, setLight] = useState(() => localStorage.getItem("motogestor_theme") === "light");
  const toastTimer = useRef();
  useEffect(() => { document.documentElement.classList.toggle("light-theme", light); localStorage.setItem("motogestor_theme", light ? "light" : "dark"); }, [light]);
  const togglePrivacy = () => { setHidden(h => { localStorage.setItem("motogestor_privacy", h ? "0" : "1"); return !h; }); };
  const touch = useRef(null);

  cloudPhotos.client = session.client; cloudPhotos.uid = session.mode === "cloud" ? session.user.id : null;

  const showToast = (msg, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ msg, type, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => { const t = setTimeout(() => setReady(true), 400); return () => clearTimeout(t); }, []);

  // ── Nuvem: tabelas normalizadas + fila offline ──
  const cloud = session.mode === "cloud";
  const outboxKey = `motogestor_fila_v5_${session.user.id}`;
  const synced = useRef(!cloud);
  const prevRef = useRef(snapshot(state));
  const outbox = useRef((() => { try { return JSON.parse(localStorage.getItem(outboxKey) || "[]"); } catch { return []; } })());
  const flushing = useRef(false);
  const flushTimer = useRef();
  const [pending, setPending] = useState(outbox.current.length);
  const saveOutbox = () => { try { localStorage.setItem(outboxKey, JSON.stringify(outbox.current)); } catch {} setPending(outbox.current.length); };

  const flush = async () => {
    if (!cloud || flushing.current) return;
    if (!outbox.current.length) { setSync(s => (s === "nosql" ? s : "ok")); return; }
    flushing.current = true; setSync("saving");
    let offline = false, rejected = 0;
    while (outbox.current.length) {
      const op = outbox.current[0];
      let res;
      try { res = await runOp(session.client, op); } catch (e) { res = { error: e }; }
      if (res?.error) {
        if (isNetworkError(res.error)) { offline = true; break; }
        if (String(res.error.code) === "42P01") { setSync("nosql"); flushing.current = false; return; }
        console.warn("Operação recusada pelo banco", op, res.error); rejected++;
      }
      outbox.current.shift(); saveOutbox();
    }
    flushing.current = false;
    setSync(offline ? "offline" : "ok");
    if (rejected) showToast(`${rejected} lançamento(s) recusado(s) pelo servidor`, "error");
  };
  const scheduleFlush = (ms = 700) => { clearTimeout(flushTimer.current); flushTimer.current = setTimeout(flush, ms); };

  const pull = async () => {
    if (!cloud) return;
    await flush();
    if (outbox.current.length) { synced.current = true; prevRef.current = snapshot(state); return; } // sem internet: segue com o que está no aparelho
    try {
      const r = await pullRemote(session.client);
      let motos = r.motos;
      if (!motos.length) {
        const m = { id: uid(), apelido: "Minha moto", principal: true, ativa: true };
        const { error } = await session.client.from("motos").insert({ sync_id: m.id, apelido: m.apelido, principal: true });
        if (!error) motos = [m];
      }
      const motoAtiva = (motos.find(m => m.principal) || motos[0])?.id || null;
      const goals = r.perfil ? { diaria: +r.perfil.meta_diaria, semanal: +r.perfil.meta_semanal, mensal: +r.perfil.meta_mensal } : state.goals;
      const remoteState = { ...initialState, ...r, goals, motos, motoAtiva, tab: state.tab, celebrated: state.celebrated };
      delete remoteState.perfil;
      const remoteEmpty = !r.ganhos.length && !r.despesas.length && !r.abastecimentos.length && !r.manutencoes.length && !r.odometro.length;
      const localHas = (state.ganhos?.length || 0) + (state.despesas?.length || 0) + (state.abastecimentos?.length || 0) + (state.manutencoes?.length || 0) > 0;
      const migratedKey = `motogestor_migrado_${session.user.id}`;
      prevRef.current = snapshot(remoteState);
      synced.current = true;
      if (remoteEmpty && localHas && !localStorage.getItem(migratedKey)) {
        localStorage.setItem(migratedKey, "1");
        setState({ ...prepareLocalForCloud(state, motoAtiva), motos, motoAtiva, goals: state.goals });
        showToast("Enviando seus dados do aparelho para a nuvem ☁️");
      } else {
        setState(remoteState);
      }
      setSync("ok");
    } catch (e) {
      synced.current = true; prevRef.current = snapshot(state);
      setSync(String(e?.code) === "42P01" ? "nosql" : "offline");
    }
  };
  useEffect(() => {
    pull();
    const on = () => flush();
    window.addEventListener("online", on);
    const iv = setInterval(() => { if (outbox.current.length) flush(); }, 30000);
    return () => { window.removeEventListener("online", on); clearInterval(iv); };
  }, []);

  // ── Salva no aparelho e coloca as mudanças na fila ──
  useEffect(() => {
    try { localStorage.setItem(storeKey, JSON.stringify(state)); }
    catch { showToast("Memória do aparelho cheia", "error"); }
    if (!cloud || !synced.current) return;
    const next = snapshot(state);
    const ops = diffOps(prevRef.current, next, session.user.id);
    prevRef.current = next;
    if (!ops.length) return;
    outbox.current = mergeOutbox(outbox.current, ops); saveOutbox();
    setSync("saving"); scheduleFlush();
  }, [state]);

  // ── Toque com onda + vibração ──
  useEffect(() => {
    const onDown = (e) => {
      const btn = e.target.closest?.("button, .tap");
      if (!btn || btn.disabled) return;
      buzz(6);
      if (prefersReduced()) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2.2;
      const span = document.createElement("span");
      span.className = "ripple";
      span.style.width = span.style.height = size + "px";
      span.style.left = e.clientX - r.left - size / 2 + "px";
      span.style.top = e.clientY - r.top - size / 2 + "px";
      btn.appendChild(span);
      setTimeout(() => span.remove(), 650);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const ledger = useMemo(() => buildLedger(state), [state.ganhos, state.despesas, state.abastecimentos, state.manutencoes]);
  const motoKey = state.motoAtiva || "local";
  const motoView = useMemo(() => {
    const mine = (x) => !state.motoAtiva || !x.motoId || x.motoId === state.motoAtiva;
    const iv = state.intervalos || {};
    const flat = Object.keys(iv).some(k => ITEM_BY_KEY[k]) ? iv : (iv[motoKey] || {});
    return { ...state, manutencoes: state.manutencoes.filter(mine), abastecimentos: state.abastecimentos.filter(mine), odometro: (state.odometro || []).filter(mine), intervalos: flat };
  }, [state, motoKey]);
  const kmInfo = useMemo(() => computeKm(motoView), [motoView]);
  const statuses = useMemo(() => MAINTENANCE_ITEMS.filter(i => i.km > 0).map(i => itemStatus(motoView, i, kmInfo)), [motoView, kmInfo]);
  const alerts = statuses.filter(s => s.status === "soon" || s.status === "overdue");
  const hoje = ledger.day(ledger.today);

  useEffect(() => {
    if (!ready) return;
    if (hoje.lucro >= (state.goals.diaria || Infinity) && state.celebrated !== ledger.today) {
      confetti(); buzz([20, 40, 20]);
      showToast("🎉 Meta diária batida!");
      setState(s => ({ ...s, celebrated: ledger.today }));
    }
  }, [hoje.lucro, state.goals.diaria, ready]);

  const activeIdx = Math.max(0, TABS.findIndex(t => t.key === state.tab));
  const setTab = (t) => { setState(s => ({ ...s, tab: t })); window.scrollTo({ top: 0, behavior: prefersReduced() ? "auto" : "smooth" }); };

  // ── Deslizar para trocar de aba ──
  const onTouchStart = (e) => {
    if (e.target.closest("input, textarea, svg, .no-swipe, .sheet")) { touch.current = null; return; }
    const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  };
  const onTouchEnd = (e) => {
    const s = touch.current; touch.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2 && Date.now() - s.time < 600) {
      const next = activeIdx + (dx < 0 ? 1 : -1);
      if (next >= 0 && next < TABS.length) { buzz(10); setTab(TABS[next].key); }
    }
  };

  const api = {
    add: (list, item) => setState(s => ({ ...s, [list]: [{ id: uid(), ...(MOTO_LISTS.includes(list) && s.motoAtiva ? { motoId: s.motoAtiva } : {}), ...item }, ...(s[list] || [])] })),
    update: (list, id, patch) => setState(s => ({ ...s, [list]: s[list].map(x => (x.id === id ? { ...x, ...patch } : x)) })),
    remove: (list, id) => setState(s => {
      const item = s[list].find(x => x.id === id);
      if (item?.fotoId) deletePhoto(item.fotoId);
      return { ...s, [list]: s[list].filter(x => x.id !== id) };
    }),
  };
  const theme = TAB_THEME.dashboard;
  const setIntervalo = (peca, cfg) => setState(s => {
    const iv = s.intervalos || {};
    const nested = Object.keys(iv).some(k => ITEM_BY_KEY[k]) ? { [s.motoAtiva || "local"]: iv } : iv;
    const key = s.motoAtiva || "local";
    return { ...s, intervalos: { ...nested, [key]: { ...(nested[key] || {}), [peca]: cfg } } };
  });
  const props = { state: motoView, fullState: state, setState, showToast, ledger, kmInfo, statuses, alerts, api, setTab, theme, setIntervalo, openKm: () => setKmOpen(true) };
  const initial = (session.user.name || "M").trim().charAt(0).toUpperCase();
  const syncInfo = {
    loading: ["Sincronizando…", "var(--brand-text)"], saving: ["Salvando…", "var(--brand-text)"], ok: ["Salvo na nuvem", "var(--emerald-text)"],
    offline: [`Sem internet · ${pending} na fila`, "#F59E0B"], nosql: ["Falta rodar o SQL no Supabase", "#EF4444"], local: ["Só neste aparelho", "var(--text-3)"],
  }[sync];

  return (
    <div style={st.root} className={hidden ? "privacy" : ""} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header style={st.header} className="glass">
        <div style={st.headerContent}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <button onClick={() => setAccountOpen(true)} className="avatar" aria-label="Minha conta">
              <span className="avatar-inner">{initial}</span><span className={`sync-dot ${sync === "saving" || sync === "loading" ? "pulsing" : ""}`} style={{ background: syncInfo[1] }} />
            </button>
            <div style={{ minWidth: 0 }}>
              <div style={st.appTitle} className="display">Moto<span className="brand-text">Gestor</span></div>
              <div style={st.appSubtitle}>{greetNow()}, {session.user.name.split(" ")[0]}</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            <button onClick={() => setKmOpen(true)} className="km-chip" title="Editar km atual"><Gauge size={14} className="brand-ico" /><span className="num keep">{kmInfo.known ? `${kmInfo.km.toLocaleString("pt-BR")} km` : "km"}</span></button>
            <button onClick={togglePrivacy} className="icon-circle" aria-label={hidden ? "Mostrar valores" : "Ocultar valores"}>{hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            <button onClick={() => setBellOpen(true)} className="icon-circle" aria-label="Alertas"><Bell size={16} />{(alerts.length > 0 || kmInfo.stale) && <span className="bell-dot" />}</button>
          </div>
        </div>
      </header>

      <main style={st.content}>
        <div key={state.tab} className="page stagger">
          {state.tab === "dashboard"   && <Inicio {...props} />}
          {state.tab === "earnings"    && <Ganhos {...props} />}
          {state.tab === "expenses"    && <Despesas {...props} />}
          {state.tab === "fuel"        && <Gasolina {...props} />}
          {state.tab === "maintenance" && <Moto {...props} />}
          {state.tab === "agenda"      && <Agenda {...props} state={state} />}
          {state.tab === "reports"     && <Relatorios {...props} session={session} pending={pending} />}
        </div>
      </main>

      <nav style={st.bottomNav} className="glass">
        <div className="nav-indicator" style={{ width: `${100 / TABS.length}%`, transform: `translateX(${activeIdx * 100}%)` }} />
        {TABS.map(t => {
          const active = state.tab === t.key;
          return (
            <button key={t.key} onClick={() => setTab(t.key)} className={`nav-btn ${active ? "active" : ""}`} style={st.navBtn}>
              <span className="nav-icon" style={st.navIcon}>{t.icon}</span>
              {t.key === "maintenance" && alerts.length > 0 && <span className="nav-badge">{alerts.length}</span>}
              <span style={{ ...st.navLabel, color: active ? "var(--brand-text)" : "var(--muted)" }}>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {toast && (
        <div key={toast.id} className="toast" style={{ ...st.toast, background: toast.type === "success" ? "#059669" : "#EF4444", color: toast.type === "success" ? "#fff" : "#2b0703" }}>
          {toast.msg}
        </div>
      )}

      <Sheet open={accountOpen} onClose={() => setAccountOpen(false)} title="Minha conta">
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
          <div className="avatar big">{initial}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 17 }}>{session.user.name}</div>
            <div style={{ ...st.hint, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{session.user.email || "Modo de teste, sem conta"}</div>
          </div>
        </div>
        <div style={{ ...st.listRow, borderTop: "1px solid #15294B" }}>
          <span style={{ fontSize: 13.5 }}>☁️ Sincronização</span>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: syncInfo[1] }}>{syncInfo[0]}</span>
        </div>
        <div style={st.listRow}>
          <span style={{ fontSize: 13.5, display: "flex", alignItems: "center", gap: 8 }}>{light ? <Sun size={16} /> : <Moon size={16} />} Aparência</span>
          <button className="theme-switch" onClick={() => setLight(l => !l)} aria-label="Trocar tema"><span className={light ? "on" : ""} />{light ? "Claro" : "Escuro"}</button>
        </div>
        {sync === "nosql" && <div style={{ ...st.hint, marginTop: 8 }}>A tabela ainda não existe no seu Supabase. Rode o script SQL da tela de configuração.</div>}
        <div style={{ height: 14 }} />
        {session.mode === "cloud" && <MotosSection state={state} setState={setState} showToast={showToast} />}
        <button onClick={() => { setAccountOpen(false); session.logout(); }} className="btn" style={st.dangerBtn}>Sair da conta</button>
      </Sheet>

      <Sheet open={bellOpen} onClose={() => setBellOpen(false)} title="🔔 Alertas">
        {alerts.length === 0 && !kmInfo.stale && <Empty icon="✅" title="Tudo certo!" text="Nenhuma troca perto de vencer." />}
        {alerts.map(a => <AlertLine key={a.item.key} s={a} />)}
        {kmInfo.stale && <div style={{ marginTop: 10 }}><StaleKm kmInfo={kmInfo} openKm={() => { setBellOpen(false); setKmOpen(true); }} /></div>}
        {alerts.length > 0 && <PrimaryButton style={{ marginTop: 8 }} onClick={() => { setBellOpen(false); setTab("maintenance"); }}>Ver situação das peças</PrimaryButton>}
      </Sheet>

      <KmSheet open={kmOpen} onClose={() => setKmOpen(false)} kmInfo={kmInfo} api={api} showToast={showToast} />
    </div>
  );
}
