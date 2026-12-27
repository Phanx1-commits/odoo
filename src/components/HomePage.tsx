import { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  Coffee,
  ExternalLink,
  Globe,
  Loader2,
  LogOut,
  Pause,
  Play,
  Plus,
  Scissors,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Store,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { CookieSettingsButton } from "./CookieConsent";
import PressableButton from "./PressableButton";
import ProfileModal from "./ProfileModal";
import RentWebsiteModal, {
  type RentedWebsite,
  type WebsiteTemplate,
} from "./RentWebsiteModal";

export type HomeUser = {
  id: string;
  name: string;
  email: string;
  mode: "login" | "register";
};

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  accepted_terms_at: string | null;
  created_at: string;
  updated_at: string;
};

type HomePageProps = {
  user: HomeUser;
  initialProfile?: ProfileRow | null;
  signingOut: boolean;
  onNameUpdated: (nextName: string) => void;
  onOpenSite: (site: RentedWebsite) => void;
  onLogout: () => void;
};

function getTemplateVisual(slug: string) {
  switch (slug) {
    case "restaurant":
      return {
        icon: UtensilsCrossed,
        tint: "bg-orange-50 text-orange-600",
        accent: "from-orange-500/10 via-amber-50/40 to-white",
      };
    case "cafe":
      return {
        icon: Coffee,
        tint: "bg-amber-50 text-amber-700",
        accent: "from-amber-500/10 via-orange-50/40 to-white",
      };
    case "retail":
      return {
        icon: ShoppingBag,
        tint: "bg-brand-50 text-brand-600",
        accent: "from-brand-500/10 via-sky-50/40 to-white",
      };
    case "salon":
      return {
        icon: Scissors,
        tint: "bg-pink-50 text-pink-600",
        accent: "from-pink-500/10 via-rose-50/40 to-white",
      };
    case "booking":
      return {
        icon: CalendarCheck2,
        tint: "bg-indigo-50 text-indigo-600",
        accent: "from-indigo-500/10 via-sky-50/40 to-white",
      };
    case "clinic":
      return {
        icon: Stethoscope,
        tint: "bg-emerald-50 text-emerald-600",
        accent: "from-emerald-500/10 via-teal-50/40 to-white",
      };
    default:
      return {
        icon: Globe,
        tint: "bg-sky-50 text-sky-600",
        accent: "from-sky-500/10 via-brand-50/40 to-white",
      };
  }
}

function getStatusBadge(status: RentedWebsite["status"]) {
  switch (status) {
    case "active":
      return {
        label: "เปิดใช้งาน",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
        dot: "bg-emerald-500",
      };
    case "paused":
      return {
        label: "พักใช้งาน",
        className: "border-slate-200 bg-slate-100 text-slate-600",
        dot: "bg-slate-400",
      };
    default:
      return {
        label: "ทดลองใช้ฟรี",
        className: "border-sky-200 bg-sky-50 text-sky-700",
        dot: "bg-sky-500",
      };
  }
}

function formatThaiDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export default function HomePage({
  user,
  initialProfile = null,
  signingOut,
  onNameUpdated,
  onLogout,
}: HomePageProps) {
  const [profile, setProfile] = useState<ProfileRow | null>(initialProfile);
  const [loadingProfile, setLoadingProfile] = useState(!initialProfile);
  const [profileOpen, setProfileOpen] = useState(false);

  const [templates, setTemplates] = useState<WebsiteTemplate[]>([]);
  const [mySites, setMySites] = useState<RentedWebsite[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [rentTarget, setRentTarget] = useState<WebsiteTemplate | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busySiteId, setBusySiteId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (initialProfile && initialProfile.id === user.id) {
      setProfile(initialProfile);
      setLoadingProfile(false);
      if (initialProfile.full_name && initialProfile.full_name !== user.name) {
        onNameUpdated(initialProfile.full_name);
      }
      return;
    }

    let active = true;
    setLoadingProfile(true);
    supabase
      .from("profiles")
      .select("id, full_name, email, accepted_terms_at, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) {
          setProfile(data as ProfileRow);
          if (data.full_name && data.full_name !== user.name) {
            onNameUpdated(data.full_name);
          }
        }
        setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [user.id, initialProfile]);

  useEffect(() => {
    let active = true;
    setLoadingCatalog(true);

    Promise.all([
      supabase
        .from("website_templates")
        .select(
          "slug, name, category, description, monthly_price, features, is_popular, sort_order",
        )
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("rented_websites")
        .select(
          "id, owner_id, template_slug, site_name, subdomain, status, monthly_price, created_at, updated_at",
        )
        .eq("owner_id", user.id)
        .order("created_at", { ascending: false }),
    ]).then(([tplRes, sitesRes]) => {
      if (!active) return;
      if (!tplRes.error && tplRes.data) {
        setTemplates(tplRes.data as WebsiteTemplate[]);
      }
      if (!sitesRes.error && sitesRes.data) {
        setMySites(sitesRes.data as RentedWebsite[]);
      }
      setLoadingCatalog(false);
    });

    return () => {
      active = false;
    };
  }, [user.id]);

  const retailTemplate = useMemo(
    () => templates.find((t) => t.slug === "retail") ?? templates[0] ?? null,
    [templates],
  );

  const templateMap = useMemo(() => {
    const map = new Map<string, WebsiteTemplate>();
    templates.forEach((t) => map.set(t.slug, t));
    return map;
  }, [templates]);

  const monthlyTotal = useMemo(
    () =>
      mySites
        .filter((s) => s.status !== "paused")
        .reduce((sum, s) => sum + s.monthly_price, 0),
    [mySites],
  );

  async function handleToggleStatus(site: RentedWebsite) {
    setBusySiteId(site.id);
    setNotice(null);
    const nextStatus: RentedWebsite["status"] =
      site.status === "paused" ? "active" : "paused";

    const { data, error } = await supabase
      .from("rented_websites")
      .update({ status: nextStatus })
      .eq("id", site.id)
      .select(
        "id, owner_id, template_slug, site_name, subdomain, status, monthly_price, created_at, updated_at",
      )
      .single();

    setBusySiteId(null);
    if (!error && data) {
      setMySites((prev) =>
        prev.map((item) => (item.id === site.id ? (data as RentedWebsite) : item)),
      );
      setNotice(
        nextStatus === "paused"
          ? `พักการใช้งานเว็บไซต์ "${site.site_name}" แล้ว`
          : `เปิดใช้งานเว็บไซต์ "${site.site_name}" อีกครั้งแล้ว`,
      );
    }
  }

  async function handleDeleteSite(site: RentedWebsite) {
    setBusySiteId(site.id);
    setNotice(null);
    const { error } = await supabase
      .from("rented_websites")
      .delete()
      .eq("id", site.id);

    setBusySiteId(null);
    setConfirmDeleteId(null);
    if (!error) {
      setMySites((prev) => prev.filter((item) => item.id !== site.id));
      setNotice(`ลบเว็บไซต์ "${site.site_name}" ออกจากบัญชีแล้ว`);
    }
  }

  function handleQuickRentRetail() {
    if (retailTemplate) {
      setRentTarget(retailTemplate);
    } else {
      document.getElementById("catalog-section")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  const displayName = profile?.full_name || user.name;
  const initials = getInitials(displayName);

  return (
    <div className="flex min-h-full flex-col bg-gradient-to-br from-sky-50 via-white to-brand-50/60">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-sky-100/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-base font-extrabold text-white shadow-sm shadow-brand-500/25">
                O
              </span>
              <span className="text-lg font-extrabold tracking-tight text-navy-900">
                odoo
              </span>
            </div>
            <span className="hidden rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 sm:inline-flex">
              ศูนย์รวมเว็บให้เช่า
            </span>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            <a
              href="#my-sites-section"
              className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-brand-700"
            >
              เว็บไซต์ของฉัน ({mySites.length})
            </a>
            <a
              href="#catalog-section"
              className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-brand-700"
            >
              เลือกเช่าเว็บ
            </a>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-sky-50 hover:text-brand-700"
            >
              โปรไฟล์
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              title="ดูและแก้ไขโปรไฟล์"
              aria-label="เปิดโปรไฟล์และข้อมูลบัญชี"
              className="flex items-center gap-2 rounded-full border border-sky-100 bg-sky-50/70 p-1 transition hover:border-brand-300 hover:bg-brand-50 sm:pr-3"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white shadow-xs">
                {initials}
              </span>
              <span className="hidden max-w-[130px] truncate text-sm font-semibold text-navy-900 sm:inline">
                {displayName}
              </span>
            </button>

            <PressableButton
              type="button"
              disabled={signingOut}
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <LogOut size={16} />
              )}
              <span className="hidden sm:inline">ออกจากระบบ</span>
            </PressableButton>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 sm:py-10">
        {/* Hero Banner */}
        <section className="card-enter relative overflow-hidden rounded-3xl border border-sky-100 bg-gradient-to-br from-sky-100/90 via-brand-50/60 to-white p-7 shadow-lg shadow-brand-100/40 sm:p-10">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-200/40 blur-2xl" />
            <div className="absolute -bottom-24 right-24 h-56 w-56 rounded-full bg-sky-200/50 blur-2xl" />
          </div>

          <div className="relative z-10 flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 px-3 py-1 text-xs font-semibold text-emerald-700 shadow-xs">
                <CheckCircle2 size={14} />
                {user.mode === "register"
                  ? "สมัครสมาชิกสำเร็จ • พร้อมเริ่มเช่าเว็บไซต์"
                  : `สวัสดี ${displayName} • เชื่อมต่อ Supabase แล้ว`}
              </div>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-4xl">
                เช่าระบบ{" "}
                <span className="text-brand-600">ร้านค้าปลีก / POS</span>{" "}
                สำหรับร้านของคุณ
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                เปิดหน้าร้านค้าปลีกของตัวเองได้ทันที รองรับ{" "}
                <strong className="font-semibold text-navy-900">
                  สแกนบาร์โค้ด จัดการสต็อก ออกใบเสร็จ และสรุปกำไร-ขาดทุน
                </strong>{" "}
                ตั้งชื่อร้านแล้วเริ่มทดลองใช้ฟรีได้ใน 1 นาที
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <PressableButton
                  type="button"
                  onClick={handleQuickRentRetail}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/30 hover:shadow-xl hover:shadow-brand-500/35"
                >
                  <Plus size={18} />
                  เช่าระบบร้านค้าปลีก / POS
                </PressableButton>
                <a
                  href="#catalog-section"
                  className="inline-flex items-center gap-2 rounded-xl border border-brand-200 bg-white/90 px-5 py-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
                >
                  <Store size={17} />
                  ดูรายละเอียดแพ็กเกจ
                </a>
              </div>
            </div>

            {/* Summary KPI Cards */}
            <div className="grid shrink-0 grid-cols-3 gap-3 lg:w-[340px] lg:grid-cols-1">
              <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-xs backdrop-blur-sm">
                <p className="text-xs font-medium text-slate-500">เว็บไซต์ที่กำลังเช่า</p>
                <p className="mt-1 text-2xl font-extrabold text-navy-900">
                  {loadingCatalog ? "—" : mySites.length}{" "}
                  <span className="text-sm font-semibold text-slate-500">เว็บ</span>
                </p>
              </div>
              <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-xs backdrop-blur-sm">
                <p className="text-xs font-medium text-slate-500">ค่าเช่าประมาณการ/เดือน</p>
                <p className="mt-1 text-2xl font-extrabold text-brand-600">
                  ฿{loadingCatalog ? "—" : monthlyTotal.toLocaleString("th-TH")}
                </p>
              </div>
              <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-xs backdrop-blur-sm">
                <p className="text-xs font-medium text-slate-500">ค่าบริการแพ็กเกจ</p>
                <p className="mt-1 text-2xl font-extrabold text-emerald-600">
                  ฿{retailTemplate ? retailTemplate.monthly_price.toLocaleString("th-TH") : "450"}{" "}
                  <span className="text-sm font-semibold text-slate-500">/เดือน</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Global Action Notice */}
        {notice && (
          <div className="animate-pop mt-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
              {notice}
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="shrink-0 text-xs font-bold text-emerald-700 hover:underline"
            >
              ปิด
            </button>
          </div>
        )}

        {/* Section 1: My Rented Websites */}
        <section id="my-sites-section" className="mt-10 scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-navy-900">
                <Globe size={20} className="text-brand-600" />
                เว็บไซต์ของฉัน
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                จัดการเว็บไซต์ที่คุณเช่าไว้ทั้งหมด (เก็บข้อมูลจริงใน Supabase)
              </p>
            </div>
          </div>

          {loadingCatalog ? (
            <div className="mt-5 flex items-center justify-center rounded-3xl border border-slate-200/80 bg-white py-12">
              <Loader2 size={24} className="animate-spin text-brand-600" />
            </div>
          ) : mySites.length === 0 ? (
            <div className="mt-5 flex flex-col items-center justify-center rounded-3xl border border-dashed border-sky-200 bg-white/80 px-6 py-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <ShoppingBag size={28} />
              </span>
              <h3 className="mt-4 text-lg font-extrabold text-navy-900">
                คุณยังไม่มีร้านค้าปลีกที่เช่าไว้
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                เริ่มต้นเปิดร้านค้าปลีก / POS ของคุณได้เลย พร้อมระบบขายหน้าร้าน สแกนบาร์โค้ด และจัดการสต็อก
              </p>
              <PressableButton
                type="button"
                onClick={handleQuickRentRetail}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-500/25 hover:bg-brand-700"
              >
                <Plus size={16} />
                เช่าระบบร้านค้าปลีก / POS
              </PressableButton>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {mySites.map((site) => {
                const tpl = templateMap.get(site.template_slug);
                const visual = getTemplateVisual(site.template_slug);
                const Icon = visual.icon;
                const badge = getStatusBadge(site.status);
                const isBusy = busySiteId === site.id;

                return (
                  <div
                    key={site.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-sky-300 hover:shadow-md hover:shadow-brand-100/40"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${visual.tint}`}
                          >
                            <Icon size={22} />
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-extrabold text-navy-900">
                              {site.site_name}
                            </h3>
                            <p className="truncate text-xs text-slate-500">
                              {tpl?.name ?? site.template_slug}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                        <span className="truncate font-mono font-semibold text-brand-600">
                          {site.subdomain}.odoo-app.local
                        </span>
                        <span className="shrink-0 font-bold text-navy-900">
                          ฿{site.monthly_price.toLocaleString("th-TH")}/เดือน
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                      <span className="text-[11px] text-slate-400">
                        สร้างเมื่อ {formatThaiDate(site.created_at)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            window.open(
                              `/pos?site=${site.id}`,
                              '_blank',
                              'noopener,noreferrer'
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-brand-700"
                        >
                          <ExternalLink size={13} />
                          เปิดจัดการ
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(site)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                        >
                          {site.status === "paused" ? (
                            <>
                              <Play size={12} /> เปิดใช้
                            </>
                          ) : (
                            <>
                              <Pause size={12} /> พัก
                            </>
                          )}
                        </button>

                        {confirmDeleteId === site.id ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteSite(site)}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              "ยืนยันลบ"
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(site.id)}
                            aria-label={`ลบ ${site.site_name}`}
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 2: Featured Retail POS Package */}
        <section id="catalog-section" className="mt-12 scroll-mt-24">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-navy-900">
              <Sparkles size={20} className="text-brand-600" />
              แพ็กเกจที่เปิดให้เช่า
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              ตอนนี้เปิดให้บริการระบบร้านค้าปลีก / POS ทดลองใช้ฟรี 7 วัน
            </p>
          </div>

          {retailTemplate && (
            <article className="mt-5 overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-50/60 via-white to-sky-50/70 p-6 shadow-md shadow-brand-100/40 sm:p-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-md shadow-brand-500/25">
                      <ShoppingBag size={24} />
                    </span>
                    <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">
                      เปิดให้บริการแล้ว
                    </span>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      ทดลองใช้ฟรี 7 วัน
                    </span>
                  </div>

                  <h3 className="mt-4 text-2xl font-extrabold text-navy-900">
                    {retailTemplate.name}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                    {retailTemplate.description}
                  </p>

                  <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    {retailTemplate.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-sm text-slate-700"
                      >
                        <Check
                          size={16}
                          className="mt-0.5 shrink-0 text-emerald-600"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex shrink-0 flex-col items-stretch rounded-2xl border border-sky-100 bg-white p-6 text-center shadow-sm lg:w-64">
                  <p className="text-xs font-semibold text-slate-500">ค่าเช่ารายเดือน</p>
                  <div className="mt-1 flex items-baseline justify-center gap-1">
                    <span className="text-4xl font-extrabold text-navy-900">
                      ฿{retailTemplate.monthly_price.toLocaleString("th-TH")}
                    </span>
                    <span className="text-xs font-medium text-slate-500">/ เดือน</span>
                  </div>
                  <p className="mt-1 text-xs text-emerald-600 font-medium">
                    เริ่มใช้งานได้ฟรี 7 วันแรก
                  </p>
                  <PressableButton
                    type="button"
                    onClick={() => setRentTarget(retailTemplate)}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-3 text-sm font-bold text-white shadow-md shadow-brand-500/25 hover:shadow-lg"
                  >
                    <Plus size={16} />
                    เช่าระบบนี้เลย
                  </PressableButton>
                </div>
              </div>
            </article>
          )}
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white/80 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-5 text-xs text-slate-400">
          <span>© 2026 Odoo — ศูนย์รวมเว็บให้เช่า</span>
          <span aria-hidden>·</span>
          <CookieSettingsButton className="text-slate-400 hover:text-brand-600" />
        </div>
      </footer>

      {/* Profile Modal */}
      {profileOpen && (
        <ProfileModal
          user={user}
          profile={profile}
          loadingProfile={loadingProfile}
          signingOut={signingOut}
          onClose={() => setProfileOpen(false)}
          onSaved={(updated) => {
            setProfile(updated);
            onNameUpdated(updated.full_name);
          }}
          onLogout={onLogout}
        />
      )}

      {/* Rent Website Modal */}
      {rentTarget && (
        <RentWebsiteModal
          template={rentTarget}
          onClose={() => setRentTarget(null)}
          onCreated={(site) => {
            setMySites((prev) => [site, ...prev]);
            setRentTarget(null);
            setNotice(
              `เปิดใช้งานเว็บไซต์ "${site.site_name}" (${site.subdomain}.odoo-app.local) สำเร็จแล้ว! ทดลองใช้ฟรี 7 วัน`,
            );
            document
              .getElementById("my-sites-section")
              ?.scrollIntoView({ behavior: "smooth" });
          }}
        />
      )}
    </div>
  );
}
