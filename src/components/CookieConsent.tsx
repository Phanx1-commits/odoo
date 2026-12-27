import { useEffect, useState } from "react";
import { Check, Cookie, Settings2, ShieldCheck } from "lucide-react";
import {
  CONSENT_MAX_AGE_DAYS,
  getConsent,
  openConsentSettings,
  saveConsent,
  syncConsentTags,
  useConsent,
} from "../lib/consent";
import PressableButton from "./PressableButton";

/** ปุ่มลิงก์สำหรับเปิดแผงตั้งค่าคุกกี้จากที่ไหนก็ได้ */
export function CookieSettingsButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openConsentSettings}
      className={`press-link underline-offset-4 hover:underline ${className}`}
    >
      ตั้งค่าคุกกี้
    </button>
  );
}

const categories = [
  {
    id: "necessary",
    title: "คุกกี้ที่จำเป็น",
    desc: "ใช้ให้เว็บทำงานได้ เช่น การเข้าสู่ระบบและความปลอดภัย ปิดไม่ได้",
  },
  {
    id: "analytics",
    title: "คุกกี้วิเคราะห์",
    desc: "ช่วยให้เราเข้าใจการใช้งานเพื่อปรับปรุงประสบการณ์",
  },
  {
    id: "marketing",
    title: "คุกกี้การตลาด",
    desc: "ใช้แสดงเนื้อหาและโปรโมชันที่ตรงกับความสนใจของคุณ",
  },
] as const;

type OptionalKey = "analytics" | "marketing";
type Draft = Record<OptionalKey, boolean>;

export default function CookieConsent() {
  const consent = useConsent();
  const [open, setOpen] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [saved, setSaved] = useState(false);
  const [closing, setClosing] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    analytics: consent?.choices.analytics ?? false,
    marketing: consent?.choices.marketing ?? false,
  });

  // เปิดแบนเนอร์อัตโนมัติเมื่อยังไม่เคยตัดสินใจ
  useEffect(() => {
    if (getConsent() === null) setOpen(true);
  }, []);

  // ให้ลิงก์จากที่อื่น (เช่น footer) เปิดแผงตั้งค่าได้
  useEffect(() => {
    const onOpen = () => {
      const current = getConsent();
      setSaved(false);
      setClosing(false);
      setDraft({
        analytics: current?.choices.analytics ?? false,
        marketing: current?.choices.marketing ?? false,
      });
      setShowDetail(true);
      setOpen(true);
    };
    window.addEventListener("odoo:consent-open", onOpen);
    return () => window.removeEventListener("odoo:consent-open", onOpen);
  }, []);

  // ซิงก์แท็กวิเคราะห์ทุกครั้งที่ความยินยอมเปลี่ยน
  useEffect(() => {
    if (consent) syncConsentTags();
  }, [consent]);

  if (!open) return null;

  const isFirstRun = consent === null;

  /** บันทึก → โชว์เครื่องหมายถูกสั้นๆ → เลื่อนปิด */
  function finish(choices: Draft) {
    saveConsent(choices);
    setSaved(true);
    window.setTimeout(() => setClosing(true), 420);
    window.setTimeout(() => {
      setOpen(false);
      setShowDetail(false);
      setSaved(false);
      setClosing(false);
    }, 760);
  }

  function handlePrimary() {
    if (showDetail) finish(draft);
    else finish({ analytics: true, marketing: true });
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3 sm:px-5 sm:pb-5">
      <div
        role="dialog"
        aria-labelledby="cookie-title"
        aria-describedby="cookie-desc"
        className={`mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-brand-100 bg-white/95 shadow-2xl shadow-navy-900/15 backdrop-blur-md transition-all duration-300 ease-out ${
          closing
            ? "pointer-events-none translate-y-4 scale-[0.98] opacity-0"
            : "animate-rise opacity-100"
        }`}
      >
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
                saved ? "bg-emerald-50 text-emerald-600" : "bg-brand-50 text-brand-600"
              }`}
            >
              {saved ? (
                <Check size={20} className="animate-check-pop" />
              ) : (
                <Cookie size={20} />
              )}
            </span>
            <div className="min-w-0">
              <h2
                id="cookie-title"
                className="text-[15px] font-extrabold text-navy-900"
              >
                {saved ? "บันทึกการตั้งค่าคุกกี้แล้ว" : "เราใช้คุกกี้เพื่อพัฒนาประสบการณ์ของคุณ"}
              </h2>
              <p
                id="cookie-desc"
                className="mt-1 text-[13px] leading-relaxed text-slate-500"
              >
                {saved ? (
                  "ขอบคุณ! คุณเปลี่ยนการตั้งค่าได้ทุกเมื่อจากลิงก์ด้านล่างเว็บ"
                ) : (
                  <>
                    คุกกี้ที่จำเป็นเปิดใช้งานเสมอ ส่วนคุกกี้วิเคราะห์และการตลาดจะทำงาน
                    เฉพาะเมื่อคุณยินยอม คุณเปลี่ยนใจได้ทุกเมื่อผ่าน{" "}
                    <CookieSettingsButton className="font-semibold text-brand-600 hover:text-brand-700" />
                  </>
                )}
              </p>
            </div>
          </div>

          {showDetail && !saved && (
            <ul className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
              {categories.map((cat) => {
                const locked = cat.id === "necessary";
                const checked = locked ? true : draft[cat.id as OptionalKey];
                return (
                  <li key={cat.id} className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-navy-900">
                        {cat.title}
                      </p>
                      <p className="text-xs leading-relaxed text-slate-500">
                        {cat.desc}
                      </p>
                    </div>
                    <label className="relative mt-0.5 inline-flex shrink-0 cursor-pointer items-center active:scale-95 transition-transform duration-100">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={checked}
                        disabled={locked}
                        aria-label={cat.title}
                        onChange={(e) => {
                          if (locked) return;
                          const key = cat.id as OptionalKey;
                          setDraft((prev) => ({ ...prev, [key]: e.target.checked }));
                        }}
                      />
                      <span className="h-5 w-9 rounded-full bg-slate-300 transition-colors duration-200 peer-checked:bg-brand-600 peer-disabled:bg-brand-300 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-100" />
                      <span className="absolute left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] peer-checked:translate-x-4" />
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {!saved && (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-end">
              {!showDetail && (
                <PressableButton
                  type="button"
                  onClick={() => setShowDetail(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-600 hover:border-brand-200 hover:text-brand-700 sm:mr-auto"
                >
                  <Settings2 size={15} /> ปรับแต่ง
                </PressableButton>
              )}
              <PressableButton
                type="button"
                onClick={() => finish({ analytics: false, marketing: false })}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-[13px] font-semibold text-slate-600 hover:border-slate-300 hover:bg-slate-50"
              >
                ปฏิเสธทั้งหมด
              </PressableButton>
              <PressableButton
                type="button"
                confirmOnClick
                onClick={handlePrimary}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-2.5 text-[13px] font-bold text-white shadow-lg shadow-brand-500/25 hover:shadow-xl"
              >
                <Check size={15} />
                {showDetail && !isFirstRun ? "บันทึกการตั้งค่า" : "ยอมรับทั้งหมด"}
              </PressableButton>
            </div>
          )}

          <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck size={12} /> เก็บความยินยอมไว้ {CONSENT_MAX_AGE_DAYS} วัน
            และไม่ส่งข้อมูลส่วนตัวไปที่อื่น
          </p>
        </div>
      </div>
    </div>
  );
}
