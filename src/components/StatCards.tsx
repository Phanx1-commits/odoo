import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  CheckCircle2,
  PackageCheck,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";

/** ความเอียงสูงสุด (องศา) และระยะแม่เหล็กดึงสุด (px) */
const MAX_TILT = 7;
const MAX_MAG = 8;

/** นับตัวเลขวิ่ง 0 → target ทุกครั้งที่ hover (เคารพ prefers-reduced-motion) */
function useCountUp(target: number, active: boolean, duration = 700) {
  const [value, setValue] = useState(target);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const start = performance.now();
    setValue(0);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setValue(Math.round(target * eased));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, target, duration]);

  return active ? value : target;
}

type TiltCardProps = {
  className?: string;
  style?: CSSProperties;
  hovered: boolean;
  onHoverChange: (hovered: boolean) => void;
  children: ReactNode;
};

/** การ์ดเอียง 3D + ดึงตามเมาส์ (magnetic) + ไฟสะท้อนวิ่งตาม cursor */
function TiltCard({
  className = "",
  style,
  hovered,
  onHoverChange,
  children,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width; // 0..1
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${px * 100}%`);
    el.style.setProperty("--my", `${py * 100}%`);
    el.style.setProperty("--tilt-x", `${(0.5 - py) * MAX_TILT * 2}deg`);
    el.style.setProperty("--tilt-y", `${(px - 0.5) * MAX_TILT * 2}deg`);
    el.style.setProperty("--mag-x", `${(px - 0.5) * MAX_MAG}px`);
    el.style.setProperty("--mag-y", `${(py - 0.5) * MAX_MAG}px`);
  }, []);

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (el) {
      el.style.setProperty("--tilt-x", "0deg");
      el.style.setProperty("--tilt-y", "0deg");
      el.style.setProperty("--mag-x", "0px");
      el.style.setProperty("--mag-y", "0px");
      el.style.setProperty("--mx", "50%");
      el.style.setProperty("--my", "50%");
    }
    onHoverChange(false);
  }, [onHoverChange]);

  return (
    <div
      ref={ref}
      onMouseEnter={() => onHoverChange(true)}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      data-hovered={hovered || undefined}
      className={`stat-card relative overflow-hidden ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

const ORDER_BARS = [10, 16, 8, 20, 14, 24, 18];

export function OrderCard() {
  const [hovered, setHovered] = useState(false);
  const orders = useCountUp(284, hovered);
  const percent = useCountUp(18, hovered, 600);

  return (
    <div className="card-enter" style={{ animationDelay: "180ms" }}>
      <TiltCard
        hovered={hovered}
        onHoverChange={setHovered}
        className="card-float rounded-xl border border-sky-200/80 bg-white/80 px-4 py-3 shadow-sm shadow-sky-100 backdrop-blur-sm"
        style={{ "--float-delay": "0s" } as CSSProperties}
      >
        <div className="flex items-center gap-2.5">
          <span className="card-icon flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <ShoppingBag size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-slate-500">ออเดอร์วันนี้</p>
            <p className="text-sm font-semibold tabular-nums text-navy-900">
              {orders.toLocaleString("th-TH")} รายการ
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-600">
            <TrendingUp size={11} /> {percent}%
          </span>
        </div>

        {/* มินิบาร์ 7 แท่ง ดีดขึ้นทีละแท่งตอน hover */}
        <div className="mt-3 flex h-6 items-end gap-1" aria-hidden>
          {ORDER_BARS.map((h, i) => (
            <span
              key={i}
              className="flex-1 origin-bottom rounded-sm bg-gradient-to-t from-brand-200 to-sky-300 transition-transform duration-500 ease-out"
              style={{
                height: `${h}px`,
                transform: hovered ? "scaleY(1)" : "scaleY(0.18)",
                transitionDelay: `${i * 45}ms`,
              }}
            />
          ))}
        </div>
      </TiltCard>
    </div>
  );
}

export function StockCard() {
  const [hovered, setHovered] = useState(false);
  const stock = useCountUp(96, hovered, 900);

  return (
    <div className="card-enter" style={{ animationDelay: "300ms" }}>
      <TiltCard
        hovered={hovered}
        onHoverChange={setHovered}
        className="card-float ml-6 rounded-xl border border-sky-200/80 bg-white/80 px-4 py-3 shadow-sm shadow-sky-100 backdrop-blur-sm"
        style={{ "--float-delay": "-1.6s" } as CSSProperties}
      >
        <div className="flex items-center gap-2.5">
          <span className="card-icon flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <PackageCheck size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-slate-500">สต็อกคงเหลือ</p>
            <p className="text-sm font-semibold tabular-nums text-navy-900">
              {stock}% พร้อมส่ง
            </p>
          </div>
          <CheckCircle2
            size={16}
            className={`transition-transform duration-500 ease-out ${
              hovered ? "scale-125 -rotate-12 text-emerald-500" : "text-emerald-500"
            }`}
          />
        </div>

        {/* เกจ Stock เติมตามตัวเลขวิ่ง */}
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-sky-100"
          aria-hidden
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-sky-400"
            style={{ width: `${stock}%` }}
          />
        </div>
      </TiltCard>
    </div>
  );
}

const TEAM_AVATARS = [
  { label: "A", cls: "bg-brand-300 text-navy-900" },
  { label: "B", cls: "bg-brand-500 text-white" },
  { label: "C", cls: "bg-sky-200 text-navy-900" },
];

export function TeamCard() {
  const [hovered, setHovered] = useState(false);
  const online = useCountUp(12, hovered, 600);

  return (
    <div className="card-enter" style={{ animationDelay: "420ms" }}>
      <TiltCard
        hovered={hovered}
        onHoverChange={setHovered}
        className="card-float rounded-xl border border-sky-200/80 bg-white/80 px-4 py-3 shadow-sm shadow-sky-100 backdrop-blur-sm"
        style={{ "--float-delay": "-3s" } as CSSProperties}
      >
        <div className="flex items-center gap-2.5">
          <span className="team-avatars flex" aria-hidden>
            {TEAM_AVATARS.map((a) => (
              <span
                key={a.label}
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ring-2 ring-white ${a.cls}`}
              >
                {a.label}
              </span>
            ))}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-slate-500">ทีมของคุณ</p>
            <p className="flex items-center gap-1.5 text-sm font-semibold tabular-nums text-navy-900">
              <span className="relative flex h-1.5 w-1.5" aria-hidden>
                {hovered && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              {online} คนออนไลน์
            </p>
          </div>
          <Users
            size={15}
            className={`transition-transform duration-500 ease-out ${
              hovered ? "-rotate-6 scale-110 text-brand-500" : "text-slate-400"
            }`}
          />
        </div>
      </TiltCard>
    </div>
  );
}
