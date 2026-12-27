import { useEffect, useRef, useState } from "react";
import { Check, Terminal } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { HomeUser, ProfileRow } from "./HomePage";

type HomeLoaderProps = {
  user: HomeUser;
  onReady: (profile: ProfileRow | null) => void;
};

type LogEntry = {
  id: string;
  tag: string;
  tagClass: string;
  code: string;
  status?: string;
  done?: boolean;
};

function shortId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}...` : id;
}

export default function HomeLoader({ user, onReady }: HomeLoaderProps) {
  const [visibleCount, setVisibleCount] = useState(1);
  const [progress, setProgress] = useState(10);
  const [profileStatus, setProfileStatus] = useState<"loading" | "ok" | "empty">(
    "loading",
  );
  const [elapsedMs, setElapsedMs] = useState(0);
  const [ready, setReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const startRef = useRef<number>(Date.now());

  const shortUserId = shortId(user.id);
  const host = (import.meta.env.VITE_SUPABASE_URL || "supabase.co")
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");

  const logs: LogEntry[] = [
    {
      id: "cmd",
      tag: "$",
      tagClass: "text-emerald-600",
      code: `odoo boot --mode=${user.mode} --user="${user.email || user.name}"`,
    },
    {
      id: "import",
      tag: "import",
      tagClass: "text-brand-600",
      code: `{ createClient } from "@supabase/supabase-js"`,
    },
    {
      id: "auth",
      tag: "[AUTH]",
      tagClass: "text-sky-600",
      code: `verifySession({ uid: "${shortUserId}" })`,
      status: visibleCount > 2 ? "200 OK" : "...",
      done: visibleCount > 2,
    },
    {
      id: "db",
      tag: "[DB]",
      tagClass: "text-indigo-600",
      code: `connect("wss://${host}")`,
      status: visibleCount > 3 ? "connected" : "...",
      done: visibleCount > 3,
    },
    {
      id: "profile",
      tag: "[SQL]",
      tagClass: "text-amber-600",
      code: `SELECT full_name FROM public.profiles WHERE id = '${shortUserId}'`,
      status:
        profileStatus === "loading"
          ? "querying..."
          : profileStatus === "ok"
            ? "1 row"
            : "0 rows",
      done: profileStatus !== "loading",
    },
    {
      id: "modules",
      tag: "[MOD]",
      tagClass: "text-fuchsia-600",
      code: `hydrate(["my-shops", "retail-pos", "inventory", "profile"])`,
      status: visibleCount > 5 ? "4 ready" : "...",
      done: visibleCount > 5,
    },
    {
      id: "launch",
      tag: "ready",
      tagClass: "text-emerald-600",
      code: `mount(<HomePage user="${user.name}" />)`,
      status: ready ? "LAUNCH" : "...",
      done: ready,
    },
  ];

  useEffect(() => {
    let active = true;
    let loadedProfile: ProfileRow | null = null;
    let profileDone = false;
    let minStepsDone = false;
    startRef.current = Date.now();

    const timerInterval = window.setInterval(() => {
      if (!active) return;
      setElapsedMs(Date.now() - startRef.current);
    }, 60);

    const finish = () => {
      if (!active || !profileDone || !minStepsDone) return;
      setVisibleCount(7);
      setProgress(100);
      setReady(true);
      window.setTimeout(() => {
        if (!active) return;
        setExiting(true);
        window.setTimeout(() => {
          if (!active) return;
          onReady(loadedProfile);
        }, 300);
      }, 360);
    };

    // ดึงข้อมูลโปรไฟล์จริงจาก Supabase ระหว่าง boot sequence
    supabase
      .from("profiles")
      .select("id, full_name, email, accepted_terms_at, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) {
          loadedProfile = data as ProfileRow;
          setProfileStatus("ok");
        } else {
          setProfileStatus("empty");
        }
        profileDone = true;
        finish();
      });

    const schedule: Array<[number, number, number]> = [
      [260, 2, 22],
      [560, 3, 38],
      [880, 4, 54],
      [1220, 5, 70],
      [1580, 6, 84],
      [1940, 7, 94],
    ];

    const timeouts = schedule.map(([delay, count, pct]) =>
      window.setTimeout(() => {
        if (!active) return;
        setVisibleCount(count);
        setProgress(pct);
      }, delay),
    );

    const doneTimeout = window.setTimeout(() => {
      if (!active) return;
      minStepsDone = true;
      finish();
    }, 2250);

    return () => {
      active = false;
      window.clearInterval(timerInterval);
      timeouts.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(doneTimeout);
    };
  }, [user.id, onReady]);

  const filledBlocks = Math.round((progress / 100) * 24);
  const elapsedSec = (elapsedMs / 1000).toFixed(1);

  return (
    <div
      className={`relative flex min-h-full items-center justify-center overflow-hidden bg-white px-4 py-10 font-mono text-slate-800 transition-opacity duration-300 ${
        exiting ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Subtle light tech grid + soft blue glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="animate-float-slow absolute left-1/4 top-1/4 h-72 w-72 rounded-full bg-brand-100/60 blur-3xl" />
        <div className="animate-float absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-sky-100/70 blur-3xl" />
      </div>

      {/* Light Terminal / IDE Card */}
      <div className="card-enter relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-[0_24px_70px_-20px_rgba(37,99,235,0.18)] backdrop-blur-md">
        {/* Title bar */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/90 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-rose-400" />
            <span className="h-3 w-3 rounded-full bg-amber-400" />
            <span className="h-3 w-3 rounded-full bg-emerald-400" />
            <div className="ml-3 flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Terminal size={13} className="text-brand-600" />
              <span>odoo-runtime — boot.ts</span>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wider ${
              ready
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-brand-200 bg-brand-50 text-brand-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                ready ? "bg-emerald-500" : "animate-pulse bg-brand-500"
              }`}
            />
            {ready ? "READY" : "BOOTING"}
          </span>
        </div>

        {/* Code / Log Stream */}
        <div className="space-y-2 px-5 py-6 text-xs leading-relaxed sm:px-6 sm:text-[13px]">
          {logs.slice(0, visibleCount).map((entry, idx) => {
            const isLast = idx === visibleCount - 1;
            return (
              <div
                key={entry.id}
                className="flex items-start justify-between gap-3 rounded-lg px-2 py-1 transition-colors duration-200 hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1 break-all">
                  <span className="mr-2.5 select-none text-slate-300">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className={`mr-2 font-semibold ${entry.tagClass}`}>
                    {entry.tag}
                  </span>
                  <span className="text-slate-700">{entry.code}</span>
                  {isLast && !ready && (
                    <span
                      aria-hidden
                      className="ml-1 inline-block h-3.5 w-2 translate-y-0.5 animate-pulse bg-brand-500 align-baseline"
                    />
                  )}
                </div>

                {entry.status && (
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                      entry.done
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {entry.done && <Check size={11} />}
                    {entry.status}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer Progress */}
        <div className="border-t border-slate-200/80 bg-slate-50/80 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-500">
              <span className="font-bold text-brand-600">&gt;</span>{" "}
              {ready
                ? "All systems online — opening HOME..."
                : "Compiling workspace session..."}
            </span>
            <span className="tabular-nums text-slate-500">
              {elapsedSec}s ·{" "}
              <span className="font-bold text-brand-600">{progress}%</span>
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/80">
              <div
                className={`h-full rounded-full transition-all duration-300 ease-out ${
                  ready
                    ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                    : "bg-gradient-to-r from-brand-600 via-brand-500 to-sky-400"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="hidden select-none text-[11px] tracking-tighter text-brand-500/80 sm:inline">
              [{"█".repeat(filledBlocks)}
              {"░".repeat(24 - filledBlocks)}]
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
