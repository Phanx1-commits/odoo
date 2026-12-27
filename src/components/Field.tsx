import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: ReactNode;
  error?: string;
};

export default function Field({
  label,
  icon,
  error,
  type = "text",
  id,
  ...props
}: FieldProps) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && show ? "text" : type;
  const errorId = `${id}-error`;

  return (
    <div className="animate-rise">
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-navy-900"
      >
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-0 flex w-11 items-center justify-center text-brand-400">
          {icon}
        </span>
        <input
          id={id}
          type={inputType}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-xl border bg-white py-3 pl-11 pr-11 text-[15px] text-navy-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
            error
              ? "border-red-300 focus:border-red-400 focus:ring-red-100"
              : "border-slate-200 hover:border-brand-300 focus:border-brand-500 focus:ring-brand-100"
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="press-link absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-brand-600"
            aria-label={show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            tabIndex={-1}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && (
        <p
          id={errorId}
          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-500"
        >
          <AlertCircle size={14} />
          {error}
        </p>
      )}
    </div>
  );
}
