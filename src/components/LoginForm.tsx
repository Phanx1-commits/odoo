import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { supabase, translateAuthError } from "../lib/supabase";
import Field from "./Field";
import PressableButton from "./PressableButton";

type LoginFormProps = {
  onSwitch: () => void;
  onSuccess: (name: string) => void;
};

type Errors = { email?: string; password?: string };

export default function LoginForm({ onSwitch, onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validate(): Errors {
    const next: Errors = {};
    if (!email.trim()) next.email = "กรุณากรอกอีเมล";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "รูปแบบอีเมลไม่ถูกต้อง";
    if (!password) next.password = "กรุณากรอกรหัสผ่าน";
    else if (password.length < 6) next.password = "รหัสผ่านอย่างน้อย 6 ตัวอักษร";
    return next;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setNotice(null);
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setFormError(translateAuthError(error.message));
        return;
      }
      const metaName = data.user?.user_metadata?.full_name;
      const displayName =
        typeof metaName === "string" && metaName.trim()
          ? metaName.trim()
          : (data.user?.email ?? email.trim()).split("@")[0];
      onSuccess(displayName);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? translateAuthError(err.message)
          : "เกิดข้อผิดพลาดในการเข้าสู่ระบบ",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setFormError(null);
    setNotice(null);
    const trimmed = email.trim();
    if (!trimmed || !/^\S+@\S+\.\S+$/.test(trimmed)) {
      setErrors((prev) => ({
        ...prev,
        email: "กรุณากรอกอีเมลที่ถูกต้องก่อนกดลืมรหัสผ่าน",
      }));
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: window.location.origin,
      });
      if (error) {
        setFormError(translateAuthError(error.message));
      } else {
        setNotice("ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณแล้ว กรุณาตรวจสอบกล่องจดหมาย");
      }
    } catch (err) {
      setFormError(
        err instanceof Error
          ? translateAuthError(err.message)
          : "ไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้",
      );
    } finally {
      setLoading(false);
    }
  }

  const clearError = (key: keyof Errors) => {
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError(null);
    setNotice(null);
  };

  return (
    <div key="login" className="animate-pop">
      <h2 className="text-3xl font-extrabold tracking-tight text-navy-900">
        เข้าสู่ระบบ
      </h2>
      <p className="mt-2 text-[15px] text-slate-500">
        ยังไม่มีบัญชี?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="press-link font-semibold text-brand-600 underline-offset-4 hover:text-brand-700 hover:underline"
        >
          สมัครสมาชิก
        </button>
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        <Field
          id="login-email"
          label="อีเมล"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          icon={<Mail size={18} />}
          value={email}
          error={errors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearError("email");
          }}
        />
        <Field
          id="login-password"
          label="รหัสผ่าน"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          icon={<Lock size={18} />}
          value={password}
          error={errors.password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearError("password");
          }}
        />

        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-slate-600">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 accent-brand-600"
            />
            จดจำฉันไว้
          </label>
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={loading}
            className="press-link font-semibold text-brand-600 underline-offset-4 hover:text-brand-700 hover:underline disabled:opacity-60"
          >
            ลืมรหัสผ่าน?
          </button>
        </div>

        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            {formError}
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            {notice}
          </div>
        )}

        <PressableButton
          type="submit"
          disabled={loading}
          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-brand-500/30 hover:shadow-xl hover:shadow-brand-500/35 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" /> กำลังเข้าสู่ระบบ...
            </>
          ) : (
            <>
              เข้าสู่ระบบ
              <ArrowRight
                size={18}
                className="transition-transform group-hover:translate-x-1"
              />
            </>
          )}
        </PressableButton>
      </form>
    </div>
  );
}
