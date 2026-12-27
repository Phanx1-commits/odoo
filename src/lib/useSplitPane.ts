import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

/** ขอบเขตความกว้างแผงซ้าย (เปอร์เซ็นต์ของพื้นที่ทั้งหมด) */
export const SPLIT_MIN = 30;
export const SPLIT_MAX = 60;
export const SPLIT_DEFAULT = 44;

const STORAGE_KEY = "odoo_auth_split_pct";
const KEY_STEP = 2;
const KEY_STEP_BIG = 6;

export function clampSplit(value: number) {
  return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, value));
}

function readStored(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return SPLIT_DEFAULT;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampSplit(parsed) : SPLIT_DEFAULT;
  } catch {
    return SPLIT_DEFAULT;
  }
}

/**
 * เส้นแบ่งจอแบบลากปรับความกว้างได้
 * - ลากด้วยเมาส์/นิ้ว (pointer events + pointer capture)
 * - คีย์บอร์ด: ← → ปรับทีละ 2% (Shift = 6%), Home/End ไปขอบ, Enter/0 รีเซ็ต
 * - ดับเบิลคลิกเพื่อรีเซ็ต
 * - จำความกว้างไว้ใน localStorage
 */
export function useSplitPane() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>(readStored);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(width));
    } catch {
      /* ignore */
    }
  }, [width]);

  // ระหว่างลาก: กัน 선택ข้อความ + เปลี่ยนเคอร์เซอร์ทั้งหน้า
  useEffect(() => {
    if (!dragging) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
    };
  }, [dragging]);

  const updateFromClientX = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setWidth(clampSplit(((clientX - rect.left) / rect.width) * 100));
  }, []);

  const onPointerDown = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  }, []);

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    },
    [dragging, updateFromClientX]
  );

  const endDrag = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  }, []);

  const reset = useCallback(() => setWidth(SPLIT_DEFAULT), []);

  const onKeyDown = useCallback((e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? KEY_STEP_BIG : KEY_STEP;
    let handled = true;
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowDown":
        setWidth((w) => clampSplit(w - step));
        break;
      case "ArrowRight":
      case "ArrowUp":
        setWidth((w) => clampSplit(w + step));
        break;
      case "Home":
        setWidth(SPLIT_MIN);
        break;
      case "End":
        setWidth(SPLIT_MAX);
        break;
      case "Enter":
      case " ":
      case "0":
        setWidth(SPLIT_DEFAULT);
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  }, []);

  return {
    containerRef,
    width,
    dragging,
    reset,
    handleProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onLostPointerCapture: () => setDragging(false),
      onKeyDown,
      onDoubleClick: reset,
    },
  };
}
