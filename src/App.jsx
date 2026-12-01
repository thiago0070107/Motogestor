/* Raiz do app: abertura (moto girando) → configuração do servidor → login → app. */
import { useEffect, useState } from "react";
import { AppShell } from "./AppShell";
import { Splash } from "./components/Splash";
import { getClient } from "./lib/supabase";
import { AuthScreen } from "./pages/auth/Autenticacao";
import { SetupScreen } from "./pages/auth/Configuracao";

export default function App() {
  const [splash, setSplash] = useState("in");
  const [phase, setPhase] = useState("loading"); // loading | setup | auth | app
  const [session, setSession] = useState(null);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t1 = setTimeout(() => setSplash("out"), reduce ? 300 : 2500);
    const t2 = setTimeout(() => setSplash(null), reduce ? 400 : 3100);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const boot = async () => {
    localStorage.removeItem("motogestor_offline"); // modo de teste sem conta foi desativado
    const client = getClient();
    if (!client) { setPhase("setup"); return; }
    try {
      const { data } = await client.auth.getSession();
      if (data?.session) { enterCloud(data.session); return; }
    } catch {}
    setPhase("auth");
  };
  useEffect(() => { boot(); }, []);

  useEffect(() => {
    const client = getClient();
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((ev, s) => {
      if (ev === "SIGNED_OUT") { setSession(null); setPhase("auth"); }
    });
    return () => data?.subscription?.unsubscribe();
  }, [phase === "setup"]);

  const enterCloud = (s) => {
    const u = s.user;
    setSession({ mode: "cloud", user: { id: u.id, email: u.email, name: u.user_metadata?.nome || u.email.split("@")[0] }, client: getClient() });
    setPhase("app");
  };
  const logout = async () => {
    const c = getClient();
    if (c && session?.mode === "cloud") { try { await c.auth.signOut(); } catch {} }
    setSession(null);
    setPhase(getClient() ? "auth" : "setup");
  };

  const skip = () => { setSplash("out"); setTimeout(() => setSplash(null), 500); };

  return (
    <>
      {splash && <Splash leaving={splash === "out"} onSkip={skip} />}
      {phase === "setup" && <SetupScreen onDone={() => setPhase("auth")} />}
      {phase === "auth" && <AuthScreen onLogged={enterCloud} onSetup={() => setPhase("setup")} />}
      {phase === "app" && session && <AppShell session={{ ...session, logout, openSetup: () => { logout(); setPhase("setup"); } }} />}
    </>
  );
}
