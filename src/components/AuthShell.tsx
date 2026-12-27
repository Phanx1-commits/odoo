import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { CookieSettingsButton } from "./CookieConsent";
import { OrderCard, StockCard, TeamCard } from "./StatCards";
import { SPLIT_MAX, SPLIT_MIN, useSplitPane } from "../lib/useSplitPane";

export type Mode = "login" | "register";

type AuthShellProps = {
  mode: Mode;
  children: ReactNode;
};

export default function AuthShell({ mode, children }: AuthShellProps) {
  const isLogin = mode === "login";
  const { containerRef, width, dragging, reset, handleProps } = useSplitPane();

  return (
    <div ref={containerRef} className="relative flex min-h-full bg-white">
      {/* Left panel — light blue / white */}
      <aside
        style={{ width: `calc(${width}% - 0.375rem)` }}
        className="group/panel relative hidden min-w-0 shrink-0 flex-col justify-between overflow-hidden bg-gradient-to-b from-sky-100 via-[#e8f3fc] to-white px-12 py-14 lg:flex xl:px-16"
      >
        {/* soft blue arcs */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-200/70 blur-2xl" />
          <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-brand-100/80 blur-2xl" />
        </div>

        <div className="relative z-10 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-base font-extrabold text-white">
            O
          </span>
          <span className="text-lg font-extrabold tracking-tight text-navy-900">
            odoo
          </span>
        </div>

        <div className="relative z-10">
          <h1 className="card-enter text-[2rem] font-bold leading-snug tracking-tight text-navy-900">
            {isLogin ? "จัดการทุกงานในที่เดียว" : "เริ่มต้นใช้งานกับทีมของคุณ"}
          </h1>
          <p
            className="card-enter mt-4 max-w-sm text-sm leading-relaxed text-slate-600"
            style={{ animationDelay: "80ms" }}
          >
            ระบบหลังบ้านที่ครบเครื่อง ช่วยให้ทีมทำงานได้ง่ายขึ้น
          </p>

          <div className="mt-9 flex max-w-sm flex-col gap-3">
            <OrderCard />
            <StockCard />
            <TeamCard />
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © 2026 Odoo · ข้อมูลของคุณปลอดภัยกับเรา
        </p>
      </aside>

      {/* Drag handle */}
      <div className="group relative hidden w-3 shrink-0 items-center justify-center lg:flex">
        <div
          {...handleProps}
          role="separator"
          aria-orientation="vertical"
          aria-label="เส้นแบ่งจอ: ลากเพื่อปรับความกว้างแผงซ้าย"
          aria-valuemin={SPLIT_MIN}
          aria-valuemax={SPLIT_MAX}
          aria-valuenow={Math.round(width)}
          aria-valuetext={`แผงซ้ายกว้าง ${Math.round(width)} เปอร์เซ็นต์`}
          tabIndex={0}
          title="ลากเพื่อปรับขนาด • ดับเบิลคลิกเพื่อรีเซ็ต"
          className="peer flex h-full w-3 cursor-col-resize touch-none select-none items-center justify-center outline-none"
        >
          <span
            className={`flex h-14 w-1 items-center justify-center gap-[3px] rounded-full transition-all duration-200 ${
              dragging
                ? "h-20 w-1.5 bg-gradient-to-b from-brand-600 to-sky-500 shadow-[0_0_0_4px_rgba(37,99,235,0.15)]"
                : "bg-sky-200 group-hover:h-16 group-hover:bg-brand-500 peer-focus-visible:bg-brand-600 peer-focus-visible:shadow-[0_0_0_3px_rgba(37,99,235,0.25)]"
            }`}
          >
            <span
              className={`h-1 w-1 rounded-full transition-colors ${
                dragging ? "bg-white" : "bg-white/80"
              }`}
            />
            <span className="h-1 w-1 rounded-full bg-white/80" />
            <span
              className={`h-1 w-1 rounded-full transition-colors ${
                dragging ? "bg-white" : "bg-white/80"
              }`}
            />
          </span>
        </div>
      </div>

      {/* Right form panel */}
      <main className="relative flex min-w-0 flex-1 flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-base font-extrabold text-white">
            O
          </span>
          <span className="text-lg font-extrabold tracking-tight text-navy-900">
            odoo
          </span>
        </div>

        <div className="card-enter mx-auto w-full max-w-md" style={{ animationDelay: "120ms" }}>
          {children}
        </div>

        <p className="mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <ArrowRight size={12} /> © 2026 Odoo
          </span>
          <span aria-hidden>·</span>
          <CookieSettingsButton className="text-slate-400 hover:text-brand-600" />
        </p>
      </main>

      {/* Floating reset button while dragging */}
      {dragging && (
        <button
          type="button"
          onClick={reset}
          className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full border border-sky-200 bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-navy-900 shadow-lg shadow-sky-900/10 backdrop-blur"
        >
          รีเซ็ต • {Math.round(width)}%
        </button>
      )}
    </div>
  );
}
