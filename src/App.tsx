import { useState } from "react";
import { CheckCircle2, LogOut } from "lucide-react";
import AuthShell, { type Mode } from "./components/AuthShell";
import LoginForm from "./components/LoginForm";
import RegisterForm from "./components/RegisterForm";

type Session = { name: string; mode: Mode } | null;

export default function App() {
  const [mode, setMode] = useState<Mode>("login");
  const [session, setSession] = useState<Session>(null);

  const switchMode = () => setMode((m) => (m === "login" ? "register" : "login"));

  if (session) {
    return (
      <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-brand-50 via-white to-sky-100 px-5">
        <div className="animate-pop w-full max-w-md rounded-3xl border border-brand-100 bg-white p-10 text-center shadow-xl shadow-brand-100/60">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <CheckCircle2 size={34} />
          </span>
          <h2 className="mt-6 text-2xl font-extrabold text-navy-900">
            {session.mode === "login" ? "เข้าสู่ระบบสำเร็จ" : "สมัครสมาชิกสำเร็จ"}
          </h2>
          <p className="mt-2 text-slate-500">
            สวัสดี <span className="font-semibold text-brand-600">{session.name}</span>{" "}
            ยินดีต้อนรับสู่ Odoo
          </p>
          <p className="mt-1 text-xs text-slate-400">
            (หน้านี้เป็นการสาธิต ยังไม่ได้เชื่อมต่อฐานข้อมูล)
          </p>
          <button
            type="button"
            onClick={() => {
              setSession(null);
              setMode("login");
            }}
            className="mt-8 inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            <LogOut size={16} /> ออกจากระบบ
          </button>
        </div>
      </div>
    );
  }

  return (
    <AuthShell mode={mode}>
      {mode === "login" ? (
        <LoginForm
          onSwitch={switchMode}
          onSuccess={(name) => setSession({ name, mode: "login" })}
        />
      ) : (
        <RegisterForm
          onSwitch={switchMode}
          onSuccess={(name) => setSession({ name, mode: "register" })}
        />
      )}
    </AuthShell>
  );
}
