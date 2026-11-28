import { createClient } from "@supabase/supabase-js";
import type { ErpUserRole, UserRole } from "../types";

export const BOOTSTRAPPED_ADMIN_EMAIL = "henrrycamposdj@gmail.com";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ""
).trim();

if (!supabaseUrl || !supabaseKey) {
  console.error(
    "Faltan las variables de entorno VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY."
  );
}

export const supabase = createClient(
  supabaseUrl || "https://invalid.supabase.co",
  supabaseKey || "missing-publishable-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

/**
 * Secondary non-persisting Supabase client used when an Admin registers a new user
 * via supabase.auth.signUp() so the admin's active browser session is never overwritten.
 */
export function createIsolatedAuthClient() {
  return createClient(
    supabaseUrl || "https://invalid.supabase.co",
    supabaseKey || "missing-publishable-key",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "sigre-admin-user-provisioning",
      },
    }
  );
}

/**
 * Normalizes any role string from public.users (Spanish or English) to ErpUserRole.
 */
export function normalizeToErpRole(raw: unknown): ErpUserRole {
  const clean = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (clean === "admin" || clean === "administrador" || clean === "director") {
    return "admin";
  }
  if (clean === "docente" || clean === "teacher" || clean === "profesor") {
    return "docente";
  }
  if (clean === "apoderado" || clean === "guardian" || clean === "padre" || clean === "tutor") {
    return "apoderado";
  }
  if (clean === "estudiante" || clean === "student" || clean === "alumno") {
    return "estudiante";
  }
  return "estudiante";
}

/**
 * Normalizes any role string (Spanish or English) to internal UserRole used by views.
 */
export function normalizeToUserRole(raw: unknown): UserRole {
  const erpRole = normalizeToErpRole(raw);
  switch (erpRole) {
    case "admin":
      return "admin";
    case "docente":
      return "teacher";
    case "apoderado":
      return "guardian";
    case "estudiante":
    default:
      return "student";
  }
}

export function getErpRoleLabel(role: ErpUserRole | UserRole): string {
  const normalized = normalizeToErpRole(role);
  switch (normalized) {
    case "admin":
      return "Administrador";
    case "docente":
      return "Docente";
    case "apoderado":
      return "Apoderado";
    case "estudiante":
    default:
      return "Estudiante";
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(val: unknown): val is string {
  return typeof val === "string" && UUID_REGEX.test(val.trim());
}

export function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function asUuidOrNull(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export function clampStr(val: string | undefined | null, maxLen: number): string {
  if (val === undefined || val === null) return "";
  return String(val).trim().slice(0, maxLen);
}

export function clampOptStr(val: string | undefined | null, maxLen: number): string | null {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

export function clampStrList(list: string[] | undefined | null, maxItems: number, maxLen = 160): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => typeof item === "string" && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLen));
}

export function normalizeDateOrNull(val: string | undefined | null): string | null {
  if (!val) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  // Accept YYYY-MM-DD or ISO timestamps and extract YYYY-MM-DD for DATE columns
  const match = trimmed.match(/^\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : null;
}

export function normalizeTimeOrNull(val: string | undefined | null): string | null {
  if (!val) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^\d{1,2}:\d{2}(:\d{2})?/);
  if (!match) return null;
  const parts = match[0].split(":");
  const hh = parts[0].padStart(2, "0");
  const mm = parts[1].padStart(2, "0");
  const ss = parts[2] ? parts[2].padStart(2, "0") : "00";
  return `${hh}:${mm}:${ss}`;
}

export function formatSupabaseError(error: any, context: string): Error {
  const code = error?.code || "";
  const message = error?.message || "Error inesperado en la base de datos.";
  if (code === "42501" || message.toLowerCase().includes("row-level security")) {
    return new Error(
      `Permiso denegado por RLS en ${context}. Verifique las políticas de Row Level Security en Supabase.`
    );
  }
  if (code === "23505") {
    return new Error(`Registro duplicado en ${context}: ya existe un registro con ese código o correo.`);
  }
  if (code === "23503") {
    return new Error(`Referencia inválida en ${context}: asegúrese de que el registro relacionado exista.`);
  }
  if (code === "22P02") {
    return new Error(`Formato de datos inválido en ${context}.`);
  }
  return new Error(`${context}: ${message}`);
}
