import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Lock, Mail, User } from "lucide-react";
import Field from "./Field";

type RegisterFormProps = {
  onSwitch: () => void;
  onSuccess: (name: string) => void;
};

type Errors = {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
  terms?: string;
};

function strengthOf(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
}

export default function RegisterForm({ onSwitch, onSuccess }: RegisterFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  const strength = useMemo(() => strengthOf(password), [password]);
  const strengthLabel = ["", "อ่อนมาก", "อ่อน", "ปานกลาง", "แข็งแรง", "แข็งแรงมาก"][
    password ? Math.max(1, strength) : 0
  ];
  const strengthColor = [
    "",
    "bg-red-400",
    "bg-orange-400",
    "bg-amber-400",
    "bg-brand-500",
    "bg-emerald-500",
  ][password ? Math.max(1, strength) : 0];

  function validate(): Errors {
    const next: Errors = {};
    if (name.trim().length < 2) next.name = "กรุณากรอกชื่อ-นามสกุล";
    if (!email.trim()) next.email = "กรุณากรอกอีเมล";
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "รูปแบบอีเมลไม่ถูกต้อง";
    if (!password) next.password = "กรุณากรอกรหัสผ่าน";
    else if (password.length < 8) next.password = "รหัสผ่านอย่างน้อย 8 ตัวอักษร";
    if (!confirm) next.confirm = "กรุณายืนยันรหัสผ่าน";
    else if (confirm !== password) next.confirm = "รหัสผ่านไม่ตรงกัน";
    if (!terms) next.terms = "กรุณายอมรับข้อกำหนดก่อนสมัครสมาชิก";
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
      onSuccess(name.trim());
    }, 1100);
  }

  const clearError = (key: keyof Errors) =>
    setErrors((prev) => ({ ...prev, [key]: undefined }));

  return (
    <div key="register" className="animate-pop">
      <h2 className="text-3xl font-extrabold tracking-tight text-navy-900">
        สมัครสมาชิก
      </h2>
      <p className="mt-2 text-[15px] text-slate-500">
        มีบัญชีอยู่แล้ว?{" "}
        <button
          type="button"
          onClick={onSwitch}
          className="font-semibold text-brand-600 underline-offset-4 transition hover:text-brand-700 hover:underline"
        >
          เข้าสู่ระบบ
        </button>
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
        <Field
          id="reg-name"
          label="ชื่อ-นามสกุล"
          autoComplete="name"
          placeholder="สมชาย ใจดี"
          icon={<User size={18} />}
          value={name}
          error={errors.name}
          onChange={(e) => {
            setName(e.target.value);
            clearError("name");
          }}
        />
        <Field
          id="reg-email"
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

        <div>
          <Field
            id="reg-password"
            label="รหัสผ่าน"
            type="password"
            autoComplete="new-password"
            placeholder="อย่างน้อย 8 ตัวอักษร"
            icon={<Lock size={18} />}
            value={password}
            error={errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearError("password");
            }}
          />
          {password && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                      i <= strength ? strengthColor : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
              <span className="w-20 text-right text-xs font-medium text-slate-500">
                {strengthLabel}
              </span>
            </div>
          )}
        </div>

        <Field
          id="reg-confirm"
          label="ยืนยันรหัสผ่าน"
          type="password"
          autoComplete="new-password"
          placeholder="พิมพ์รหัสผ่านอีกครั้ง"
          icon={<Lock size={18} />}
          value={confirm}
          error={errors.confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            clearError("confirm");
          }}
        />

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => {
                setTerms(e.target.checked);
                clearError("terms");
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
            />
            <span>
              ฉันยอมรับ{" "}
              <span className="font-semibold text-brand-600 hover:underline">
                ข้อกำหนดการใช้งาน
              </span>{" "}
              และ{" "}
              <span className="font-semibold text-brand-600 hover:underline">
                นโยบายความเป็นส่วนตัว
              </span>
            </span>
          </label>
          {errors.terms && (
            <p className="mt-1.5 text-xs font-medium text-red-500">{errors.terms}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-brand-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-500/35 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" /> กำลังสร้างบัญชี...
            </>
          ) : (
            <>
              สมัครสมาชิก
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
