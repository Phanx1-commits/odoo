import {
  useCallback,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";

type PressableButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** กดแล้วให้เด้งยืนยัน (เช่น ปุ่มที่บันทึกสำเร็จ) */
  confirmOnClick?: boolean;
  children: ReactNode;
};

type Ripple = { id: number; x: number; y: number; size: number };

let rippleId = 0;

/**
 * ปุ่มที่มีอนิเมชัน 2 จังหวะ:
 *  1. กำลังกด — ยุบลง (scale .955) + คลื่น ripple กระจายจากจุดที่กด
 *  2. กดแล้ว — เด้งกลับ (press-pop) + วงแหวนขยายออกหนึ่งครั้ง
 */
export default function PressableButton({
  confirmOnClick = false,
  className = "",
  children,
  onClick,
  disabled,
  ...props
}: PressableButtonProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [popped, setPopped] = useState(false);
  const [ringing, setRinging] = useState(false);

  const cleanup = useCallback((id: number) => {
    setRipples((prev) => prev.filter((r) => r.id !== id));
  }, []);

  function handlePointerDown(e: MouseEvent<HTMLButtonElement>) {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 2.2;
    const id = ++rippleId;
    setRipples((prev) => [
      ...prev,
      { id, x: e.clientX - rect.left, y: e.clientY - rect.top, size },
    ]);
    window.setTimeout(() => cleanup(id), 700);
  }

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    if (disabled) return;
    setPopped(true);
    setRinging(true);
    window.setTimeout(() => setPopped(false), 420);
    window.setTimeout(() => setRinging(false), 540);
    onClick?.(e);
  }

  const classes = [
    "pressable",
    className,
    popped ? "is-popped" : "",
    ringing ? "is-ringing" : "",
    confirmOnClick && popped ? "is-confirmed" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      {...props}
      disabled={disabled}
      className={classes}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden
          className="ripple"
          style={
            {
              "--ripple-x": `${r.x}px`,
              "--ripple-y": `${r.y}px`,
              "--ripple-size": `${r.size}px`,
            } as CSSProperties
          }
        />
      ))}
      {children}
    </button>
  );
}
