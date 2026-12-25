import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import Field from "./Field";

type LoginFormProps = {
  onSwitch: () => void;
  onSuccess: (name: string) => void;
};

type Errors = { email?: string; password?: string };

export default function LoginForm({ onSwitch, onSuccess }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  function validate(): Errors {
    const next: Errors = {};
    if (!email.trim()) next.email = "กรุณากรอกอีเมล";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "รูปแบบอีเมลไม่ถูกต้อง";
    if (!password) next.password = "กรุณากรอกรหัสผ่าน";
    else if (password.length < 6) next.password = "รหัสผ่านอย่างน้อย 6 ตัวอักษร";
    return next;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    // TODO: เชื่อมต่อฐานข้อมูลจริง
    window.setTimeout(() => {
      setLoading(false);
      onSuccess(email.trim().split("@")[0]);
    }, 900);
  }

  const clearError = (key: keyof Errors) =>
    setErrors((prev) => ({ ...prev, [key]: undefined }));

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
          className="font-semibold text-brand-600 underline-offset-4 transition hover:text-brand-700 hover:underline"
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
            className="font-semibold text-brand-600 underline-offset-4 transition hover:text-brand-700 hover:underline"
          >
            ลืมรหัสผ่าน?
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-brand-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-500/35 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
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
        </button>
      </form>
    </div>
  );
}
