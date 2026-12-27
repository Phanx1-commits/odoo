import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in .env",
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey);

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  }
  if (lower.includes("email not confirmed")) {
    return "กรุณายืนยันอีเมลของคุณก่อนเข้าสู่ระบบ";
  }
  if (lower.includes("user already registered")) {
    return "อีเมลนี้ถูกใช้งานแล้ว";
  }
  if (lower.includes("password should be at least")) {
    return "รหัสผ่านต้องมีความยาวอย่างน้อยตามที่ระบบกำหนด";
  }
  if (lower.includes("rate limit")) {
    return "ส่งคำขอบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง";
  }
  if (lower.includes("invalid email")) {
    return "รูปแบบอีเมลไม่ถูกต้อง";
  }
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ต";
  }
  return message;
}
