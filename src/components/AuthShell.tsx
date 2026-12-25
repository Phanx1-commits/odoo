import type { ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export type Mode = "login" | "register";

type AuthShellProps = {
  mode: Mode;
  children: ReactNode;
};

const features = [
  { icon: Users, text: "จัดการทีมและสิทธิ์ผู้ใช้ในที่เดียว" },
  { icon: BarChart3, text: "ติดตามยอดขายและสต็อกแบบเรียลไทม์" },
  { icon: ShieldCheck, text: "ข้อมูลปลอดภัยด้วยการเข้ารหัส" },
];

export default function AuthShell({ mode, children }: AuthShellProps) {
  const isLogin = mode === "login";

  return (
    <div className="flex min-h-full bg-white">
      {/* Left brand panel — navy tone */}
      <aside
        className={`relative hidden w-[46%] overflow-hidden text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16 ${
          isLogin
            ? "bg-gradient-to-br from-navy-900 via-brand-900 to-brand-700"
            : "bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500"
        } transition-colors duration-700`}
      >
        {/* Decorative shapes */}
        <div className="grid-dots animate-drift absolute inset-0 opacity-40" />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="animate-float absolute right-16 top-28 h-20 w-20 rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm" />
        <div className="animate-float-slow absolute bottom-40 right-28 h-12 w-12 rotate-12 rounded-xl bg-brand-300/40" />
        <div className="animate-float-slow absolute left-16 top-1/2 h-6 w-6 rounded-full bg-white/40" />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-lg font-extrabold text-brand-600 shadow-lg shadow-brand-950/30">
            O
          </span>
          <span className="text-2xl font-extrabold tracking-tight">odoo</span>
        </div>

        {/* Headline */}
        <div className="relative z-10">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold backdrop-blur-sm">
            <Sparkles size={14} className="text-brand-200" />
            {isLogin ? "ยินดีต้อนรับกลับมา" : "เริ่มต้นใช้งานในไม่กี่วินาที"}
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
            {isLogin ? (
              <>
                จัดการทุกงาน
                <br />
                <span className="text-brand-300">ในที่เดียว</span>
              </>
            ) : (
              <>
                สร้างบัญชีใหม่
                <br />
                <span className="text-brand-200">พร้อมลุยกับทีม</span>
              </>
            )}
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-brand-100/90">
            ระบบหลังบ้านที่ครบเครื่อง ช่วยให้ทีมของคุณทำงานได้ง่ายขึ้น
            และตัดสินใจได้เร็วขึ้น
          </p>

          <ul className="mt-8 space-y-3.5">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-brand-50">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon size={16} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* Stat card */}
        <div className="relative z-10 flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
          <div className="flex -space-x-2">
            {["A", "B", "C"].map((c, i) => (
              <span
                key={c}
                className={`flex h-9 w-9 items-center justify-center rounded-full border-2 border-navy-900 text-xs font-bold ${
                  ["bg-brand-300 text-navy-900", "bg-brand-500 text-white", "bg-sky-200 text-navy-900"][i]
                }`}
              >
                {c}
              </span>
            ))}
          </div>
          <div>
            <p className="text-sm font-semibold">มากกว่า 12,000 ทีม</p>
            <p className="flex items-center gap-1 text-xs text-brand-100/80">
              <CheckCircle2 size={12} /> ใช้งานระบบทุกวันทั่วโลก
            </p>
          </div>
        </div>
      </aside>

      {/* Right form panel — white tone */}
      <main className="relative flex flex-1 flex-col justify-center overflow-hidden px-5 py-10 sm:px-10">
        {/* Soft background accents */}
        <div className="pointer-events-none absolute -right-32 -top-32 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-sky-100/70 blur-3xl" />

        {/* Mobile logo */}
        <div className="relative z-10 mb-8 flex items-center gap-2.5 lg:hidden">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-400 text-base font-extrabold text-white shadow-md shadow-brand-200">
            O
          </span>
          <span className="text-xl font-extrabold tracking-tight text-navy-900">
            odoo
          </span>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-md">{children}</div>

        <p className="relative z-10 mt-10 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ArrowRight size={12} /> © 2026 Odoo · ข้อมูลของคุณปลอดภัยกับเรา
        </p>
      </main>
    </div>
  );
}
