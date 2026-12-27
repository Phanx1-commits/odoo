import { useCallback, useEffect, useRef, useState } from "react";
import type { Session as SupabaseSession } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import AuthShell, { type Mode } from "./components/AuthShell";
import CookieConsent from "./components/CookieConsent";
import HomeLoader from "./components/HomeLoader";
import HomePage, { type HomeUser, type ProfileRow } from "./components/HomePage";
import LoginForm from "./components/LoginForm";
import PosWorkspace from "./components/PosWorkspace";
import RegisterForm from "./components/RegisterForm";
import type { RentedWebsite } from "./components/RentWebsiteModal";
import { supabase } from "./lib/supabase";

type Session = HomeUser | null;

function toSession(sb: SupabaseSession | null, mode: Mode): Session {
  if (!sb?.user) return null;
  const metaName = sb.user.user_metadata?.full_name;
  const email = sb.user.email ?? "";
  const name =
    typeof metaName === "string" && metaName.trim()
      ? metaName.trim()
      : email.split("@")[0] || "ผู้ใช้งาน";
  return { id: sb.user.id, name, email, mode };
}

export default function App() {
  const [mode, setMode] = useState<Mode>("login");
  const [session, setSession] = useState<Session>(null);
  const [initializing, setInitializing] = useState(true);
  const [homeReady, setHomeReady] = useState(false);
  const [loadedProfile, setLoadedProfile] = useState<ProfileRow | null>(null);
  const [activeSite, setActiveSite] = useState<RentedWebsite | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const currentUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const next = toSession(data.session, "login");
      currentUserIdRef.current = next?.id ?? null;
      setSession(next);
      if (!next) {
        setHomeReady(false);
        setLoadedProfile(null);
      }
      setInitializing(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        currentUserIdRef.current = null;
        setSession(null);
        setHomeReady(false);
        setLoadedProfile(null);
        setActiveSite(null);
        return;
      }
      const nextId = nextSession?.user?.id ?? null;
      if (nextId && currentUserIdRef.current !== nextId) {
        currentUserIdRef.current = nextId;
        setHomeReady(false);
        setLoadedProfile(null);
      }
      setSession((prev) => toSession(nextSession, prev?.mode ?? "login"));
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session && activeSite) {
      document.title = `${activeSite.site_name} — ระบบ POS`;
    } else if (session && homeReady) {
      document.title = "Odoo — หน้าหลัก";
    } else if (session) {
      document.title = "Odoo — กำลังโหลด...";
    } else {
      document.title = mode === "login" ? "Odoo — เข้าสู่ระบบ" : "Odoo — สมัครสมาชิก";
    }
  }, [session, homeReady, activeSite, mode]);

  const switchMode = () => setMode((m) => (m === "login" ? "register" : "login"));

  const handleLoaderReady = useCallback((profile: ProfileRow | null) => {
    setLoadedProfile(profile);
    if (profile?.full_name) {
      setSession((prev) => (prev ? { ...prev, name: profile.full_name } : prev));
    }
    setHomeReady(true);
  }, []);

  async function handleLogout() {
    setSigningOut(true);
    await supabase.auth.signOut();
    setSigningOut(false);
    currentUserIdRef.current = null;
    setSession(null);
    setHomeReady(false);
    setLoadedProfile(null);
    setActiveSite(null);
    setMode("login");
  }

  // Demo POS route: /pos?site=<id> works without login and uses placeholder data.
  const routeParams = new URLSearchParams(window.location.search);
  const routePath = window.location.pathname.replace(/\/+$/, "");
  if (
    routePath === "/pos" ||
    routePath === "/inventory" ||
    routePath === "/sales" ||
    routeParams.has("site")
  ) {
    const now = new Date().toISOString();
    const demoSite: RentedWebsite = {
      id: routeParams.get("site") || "demo-site",
      owner_id: "demo",
      template_slug: "retail-pos",
      site_name: routeParams.get("name") || "ร้านสาธิต",
      subdomain: routeParams.get("shop") || "zonten",
      status: "trial",
      monthly_price: 0,
      created_at: now,
      updated_at: now,
    };
    return (
      <>
        <PosWorkspace
          site={demoSite}
          demo
          onBack={() => {
            window.location.href = "/";
          }}
        />
        <CookieConsent />
      </>
    );
  }

  return (
    <>
      {initializing ? (
        <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-brand-50 via-white to-sky-100">
          <Loader2 size={28} className="animate-spin text-brand-600" />
        </div>
      ) : session && !homeReady ? (
        <HomeLoader user={session} onReady={handleLoaderReady} />
      ) : session && activeSite ? (
        <PosWorkspace site={activeSite} onBack={() => setActiveSite(null)} />
      ) : session ? (
        <HomePage
          user={session}
          initialProfile={loadedProfile}
          signingOut={signingOut}
          onNameUpdated={(nextName) => {
            setSession((prev) => (prev ? { ...prev, name: nextName } : prev));
            setLoadedProfile((prev) =>
              prev ? { ...prev, full_name: nextName } : prev,
            );
          }}
          onOpenSite={(site) => setActiveSite(site)}
          onLogout={handleLogout}
        />
      ) : (
        <AuthShell mode={mode}>
          {mode === "login" ? (
            <LoginForm
              onSwitch={switchMode}
              onSuccess={(name) =>
                setSession((prev) =>
                  prev ? { ...prev, name, mode: "login" } : prev,
                )
              }
            />
          ) : (
            <RegisterForm
              onSwitch={switchMode}
              onSuccess={(name) =>
                setSession((prev) =>
                  prev ? { ...prev, name, mode: "register" } : prev,
                )
              }
            />
          )}
        </AuthShell>
      )}

      <CookieConsent />
    </>
  );
}
