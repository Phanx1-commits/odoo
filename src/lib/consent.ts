/**
 * ระบบความยินยอมคุกกี้ (cookie consent)
 * - เก็บสถานะใน localStorage + mirror ลง cookie เพื่อให้ฝั่ง server อ่านได้
 * - แจ้งการเปลี่ยนแปลงผ่าน event ให้ component อื่น sync กัน
 */

import { useSyncExternalStore } from "react";

export const CONSENT_VERSION = 1;
export const CONSENT_STORAGE_KEY = "odoo_consent_v1";
export const CONSENT_COOKIE = "odoo_consent";
export const CONSENT_MAX_AGE_DAYS = 180;

const CHANGE_EVENT = "odoo:consent-change";
const OPEN_EVENT = "odoo:consent-open";

export type ConsentCategory = "analytics" | "marketing";
export type ConsentChoices = Record<ConsentCategory, boolean>;

export type ConsentRecord = {
  version: number;
  decidedAt: string;
  choices: ConsentChoices;
};

const DEFAULT_CHOICES: ConsentChoices = { analytics: false, marketing: false };

function normalize(input: unknown): ConsentRecord | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<ConsentRecord>;
  if (raw.version !== CONSENT_VERSION) return null;
  if (typeof raw.decidedAt !== "string") return null;
  const choices = (raw.choices ?? {}) as Partial<ConsentChoices>;
  return {
    version: CONSENT_VERSION,
    decidedAt: raw.decidedAt,
    choices: {
      analytics: choices.analytics === true,
      marketing: choices.marketing === true,
    },
  };
}

function readCookie(): ConsentRecord | null {
  const match = document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${CONSENT_COOKIE}=`));
  if (!match) return null;
  try {
    return normalize(JSON.parse(decodeURIComponent(match.split("=").slice(1).join("="))));
  } catch {
    return null;
  }
}

function writeCookie(record: ConsentRecord | null) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  const base = `path=/; SameSite=Lax${secure}`;
  if (!record) {
    document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; ${base}`;
    return;
  }
  const value = encodeURIComponent(JSON.stringify(record));
  document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${
    CONSENT_MAX_AGE_DAYS * 86400
  }; ${base}`;
}

// snapshot ต้องถูก cache ไว้ ไม่งั้น useSyncExternalStore จะ render วนไม่จบ
let snapshot: ConsentRecord | null | undefined;

function read(): ConsentRecord | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw) return normalize(JSON.parse(raw));
  } catch {
    /* localStorage อาจถูกปิด — ตกลงมาใช้ cookie */
  }
  return readCookie();
}

export function getConsent(): ConsentRecord | null {
  if (snapshot === undefined) snapshot = read();
  return snapshot;
}

/** React hook — re-render อัตโนมัติเมื่อความยินยอมเปลี่ยน */
export function useConsent(): ConsentRecord | null {
  return useSyncExternalStore(subscribeConsent, getConsent, getConsent);
}

export function hasConsent(category: ConsentCategory): boolean {
  return getConsent()?.choices[category] === true;
}

export function subscribeConsent(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CONSENT_STORAGE_KEY) {
      snapshot = read();
      listener();
    }
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

function commit(record: ConsentRecord | null) {
  try {
    if (record) {
      localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    } else {
      localStorage.removeItem(CONSENT_STORAGE_KEY);
    }
  } catch {
    /* ignore — cookie ยังเก็บได้ */
  }
  writeCookie(record);
  snapshot = record;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** บันทึกความยินยอม (จำเป็นเปิดเสมอโดยธรรมชาติ) */
export function saveConsent(choices: Partial<ConsentChoices>): ConsentRecord {
  const record: ConsentRecord = {
    version: CONSENT_VERSION,
    decidedAt: new Date().toISOString(),
    choices: { ...DEFAULT_CHOICES, ...choices },
  };
  commit(record);
  return record;
}

export function acceptAll(): ConsentRecord {
  return saveConsent({ analytics: true, marketing: true });
}

export function rejectAll(): ConsentRecord {
  return saveConsent(DEFAULT_CHOICES);
}

/** ล้างความยินยอม (ใช้ตอน debug หรือผู้ใช้ขอนิรโทษ) */
export function resetConsent() {
  commit(null);
}

/** เรียกจากที่ไหนก็ได้เพื่อเปิดหน้าตั้งค่าคุกกี้ */
export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function subscribeOpenSettings(listener: () => void): () => void {
  window.addEventListener(OPEN_EVENT, listener);
  return () => window.removeEventListener(OPEN_EVENT, listener);
}

/**
 * ตัวอย่างการใช้งานจริง: โหลดสคริปต์วิเคราะห์เฉพาะเมื่อได้รับความยินยอม
 * แทนที่ด้วย gtag/plausible ของจริงได้ในจุดนี้
 */
export function syncConsentTags() {
  const choices = getConsent()?.choices;
  const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({
    event: "consent_update",
    analytics_storage: choices?.analytics ? "granted" : "denied",
    ad_storage: choices?.marketing ? "granted" : "denied",
    decided_at: getConsent()?.decidedAt ?? null,
  });
}
