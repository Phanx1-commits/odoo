import { useEffect, useState, type FormEvent } from "react";
import { Check, Globe, Loader2, Sparkles, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import PressableButton from "./PressableButton";

export type WebsiteTemplate = {
  slug: string;
  name: string;
  category: string;
  description: string;
  monthly_price: number;
  features: string[];
  is_popular: boolean;
  sort_order: number;
};

export type RentedWebsite = {
  id: string;
  owner_id: string;
  template_slug: string;
  site_name: string;
  subdomain: string;
  status: "trial" | "active" | "paused";
  monthly_price: number;
  created_at: string;
  updated_at: string;
};

type RentWebsiteModalProps = {
  template: WebsiteTemplate;
  onClose: () => void;
  onCreated: (site: RentedWebsite) => void;
};

function sanitizeSubdomain(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export default function RentWebsiteModal({
  template,
  onClose,
  onCreated,
}: RentWebsiteModalProps) {
  const [siteName, setSiteName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [subdomainEdited, setSubdomainEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleNameChange(value: string) {
    setSiteName(value);
    setError(null);
    if (!subdomainEdited) {
      const slugged = sanitizeSubdomain(value);
      if (slugged.length >= 3) {
        setSubdomain(slugged);
      } else if (!value.trim()) {
        setSubdomain("");
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedName = siteName.trim();
    const cleanSub = sanitizeSubdomain(subdomain);

    if (trimmedName.length < 2) {
      setError("กรุณากรอกชื่อร้านหรือชื่อเว็บไซต์อย่างน้อย 2 ตัวอักษร");
      return;
    }
    if (!/^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$/.test(cleanSub)) {
      setError(
        "Subdomain ต้องยาว 3–32 ตัวอักษร ใช้เฉพาะภาษาอังกฤษพิมพ์เล็ก (a-z), ตัวเลข (0-9) และขีดกลาง (-)",
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: insertError } = await supabase
        .from("rented_websites")
        .insert({
          template_slug: template.slug,
          site_name: trimmedName,
          subdomain: cleanSub,
        })
        .select(
          "id, owner_id, template_slug, site_name, subdomain, status, monthly_price, created_at, updated_at",
        )
        .single();

      if (insertError) {
        if (
          insertError.code === "23505" ||
          insertError.message.toLowerCase().includes("duplicate")
        ) {
          setError("ชื่อ URL (subdomain) นี้ถูกใช้งานแล้ว กรุณาตั้งชื่ออื่น");
        } else {
          setError(`ไม่สามารถสร้างเว็บไซต์ได้: ${insertError.message}`);
        }
        return;
      }

      onCreated(data as RentedWebsite);
    } catch {
      setError("ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSubmitting(false);
    }
  }

  const previewSub = sanitizeSubdomain(subdomain) || "my-shop";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop relative w-full max-w-lg overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-2xl shadow-navy-950/20">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-sky-50 to-brand-50/60 px-6 py-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-brand-700 shadow-xs">
              <Sparkles size={12} />
              ทดลองใช้ฟรี 7 วัน
            </span>
            <h3 className="mt-2 text-xl font-extrabold text-navy-900">
              เช่า {template.name}
            </h3>
            <p className="mt-0.5 text-sm text-slate-600">
              ฿{template.monthly_price.toLocaleString("th-TH")} / เดือนหลังช่วงทดลองใช้
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6">
          <div>
            <label
              htmlFor="rent-site-name"
              className="mb-1.5 block text-sm font-semibold text-navy-900"
            >
              ชื่อร้าน / ชื่อเว็บไซต์
            </label>
            <input
              id="rent-site-name"
              type="text"
              autoFocus
              value={siteName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="เช่น มินิมาร์ทสุขใจ สาขา 1"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
            />
          </div>

          <div>
            <label
              htmlFor="rent-subdomain"
              className="mb-1.5 block text-sm font-semibold text-navy-900"
            >
              ที่อยู่เว็บไซต์ (Subdomain)
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
              <span className="pl-3.5 text-slate-400">
                <Globe size={16} />
              </span>
              <input
                id="rent-subdomain"
                type="text"
                value={subdomain}
                onChange={(e) => {
                  setSubdomainEdited(true);
                  setSubdomain(e.target.value.toLowerCase().replace(/\s+/g, "-"));
                  setError(null);
                }}
                placeholder="my-shop"
                className="min-w-0 flex-1 px-2.5 py-3 text-sm font-medium text-navy-900 outline-none"
              />
              <span className="shrink-0 bg-slate-50 px-3 py-3 text-xs font-semibold text-slate-500 border-l border-slate-200">
                .odoo-app.local
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              URL ของคุณ:{" "}
              <span className="font-semibold text-brand-600">
                https://{previewSub}.odoo-app.local
              </span>
            </p>
          </div>

          {/* Included highlights */}
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
            <p className="text-xs font-bold text-navy-900">ฟีเจอร์ที่รวมอยู่ในแพ็กเกจ</p>
            <ul className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
              {template.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2 text-xs text-slate-600"
                >
                  <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <PressableButton
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-500/25 hover:shadow-lg hover:shadow-brand-500/30 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> กำลังเปิดใช้งานเว็บ...
                </>
              ) : (
                <>เปิดใช้งานทดลองใช้ฟรี 7 วัน</>
              )}
            </PressableButton>
          </div>
        </form>
      </div>
    </div>
  );
}
