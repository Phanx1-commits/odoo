import { useEffect, useState, type FormEvent } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import type { HomeUser, ProfileRow } from "./HomePage";
import PressableButton from "./PressableButton";

type ProfileModalProps = {
  user: HomeUser;
  profile: ProfileRow | null;
  loadingProfile: boolean;
  signingOut: boolean;
  onClose: () => void;
  onSaved: (nextProfile: ProfileRow) => void;
  onLogout: () => void;
};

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

export default function ProfileModal({
  user,
  profile,
  loadingProfile,
  signingOut,
  onClose,
  onSaved,
  onLogout,
}: ProfileModalProps) {
  const [fullNameInput, setFullNameInput] = useState(
    profile?.full_name || user.name,
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    setFullNameInput(profile?.full_name || user.name);
  }, [profile?.full_name, user.name]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaveMessage(null);
    const trimmed = fullNameInput.trim();
    if (trimmed.length < 2) {
      setSaveMessage({
        type: "error",
        text: "กรุณากรอกชื่อ-นามสกุลอย่างน้อย 2 ตัวอักษร",
      });
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ full_name: trimmed })
        .eq("id", user.id)
        .select("id, full_name, email, accepted_terms_at, created_at, updated_at")
        .single();

      if (error) {
        setSaveMessage({
          type: "error",
          text: `บันทึกไม่สำเร็จ: ${error.message}`,
        });
        return;
      }

      const updated = data as ProfileRow;
      onSaved(updated);
      setSaveMessage({
        type: "success",
        text: "บันทึกชื่อโปรไฟล์เรียบร้อยแล้ว",
      });
    } catch {
      setSaveMessage({
        type: "error",
        text: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาลองใหม่",
      });
    } finally {
      setSaving(false);
    }
  }

  const displayName = profile?.full_name || user.name;
  const initials = getInitials(displayName);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop relative w-full max-w-lg overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-2xl shadow-navy-950/20">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-sky-50 via-brand-50/60 to-white px-6 py-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-sky-500 text-base font-extrabold text-white shadow-md shadow-brand-500/25">
              {initials}
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-lg font-extrabold text-navy-900">
                บัญชีและโปรไฟล์ผู้เช่า
              </h3>
              <p className="truncate text-xs text-slate-500">
                {profile?.email ?? user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างโปรไฟล์"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white hover:text-slate-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label
                htmlFor="modal-profile-fullname"
                className="mb-1.5 block text-sm font-semibold text-navy-900"
              >
                ชื่อ-นามสกุล
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <User size={17} />
                </span>
                <input
                  id="modal-profile-fullname"
                  type="text"
                  value={fullNameInput}
                  onChange={(e) => {
                    setFullNameInput(e.target.value);
                    setSaveMessage(null);
                  }}
                  placeholder="กรอกชื่อ-นามสกุล"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-navy-900 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-profile-email"
                className="mb-1.5 block text-sm font-semibold text-navy-900"
              >
                อีเมล
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <Mail size={17} />
                </span>
                <input
                  id="modal-profile-email"
                  type="email"
                  value={profile?.email ?? user.email}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-500 outline-none"
                />
              </div>
            </div>

            {saveMessage && (
              <div
                className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium ${
                  saveMessage.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-600"
                }`}
              >
                {saveMessage.type === "success" && <Check size={16} />}
                <span>{saveMessage.text}</span>
              </div>
            )}

            <PressableButton
              type="submit"
              disabled={saving || loadingProfile}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-500/25 hover:shadow-lg disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> กำลังบันทึก...
                </>
              ) : (
                <>
                  <Save size={16} /> บันทึกชื่อโปรไฟล์
                </>
              )}
            </PressableButton>
          </form>

          {/* Account Details */}
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              ข้อมูลบัญชี
            </p>
            <dl className="grid gap-2.5 sm:grid-cols-2">
              <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                  <Calendar size={14} />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-slate-500">
                    วันที่สมัครสมาชิก
                  </dt>
                  <dd className="text-xs font-semibold text-navy-900">
                    {loadingProfile ? "กำลังโหลด..." : formatThaiDate(profile?.created_at)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                  <ShieldCheck size={14} />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium text-slate-500">
                    ยอมรับข้อกำหนดเมื่อ
                  </dt>
                  <dd className="text-xs font-semibold text-navy-900">
                    {loadingProfile
                      ? "กำลังโหลด..."
                      : formatThaiDate(profile?.accepted_terms_at)}
                  </dd>
                </div>
              </div>
            </dl>
            <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-emerald-500" />
                แก้ไขล่าสุด:{" "}
                <strong className="font-semibold text-navy-900">
                  {loadingProfile ? "กำลังโหลด..." : formatThaiDate(profile?.updated_at)}
                </strong>
              </span>
            </div>
          </div>

          {/* Logout inside profile modal too */}
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              ปิด
            </button>
            <PressableButton
              type="button"
              disabled={signingOut}
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <LogOut size={15} />
              )}
              ออกจากระบบ
            </PressableButton>
          </div>
        </div>
      </div>
    </div>
  );
}
