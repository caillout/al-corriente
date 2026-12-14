// Candado simple para el negocio demo: una contraseña (ADMIN_PASSWORD) y una cookie
// httpOnly firmada con HMAC (SESSION_SECRET). Si no hay ADMIN_PASSWORD en desarrollo,
// el candado se apaga.
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "alcorriente_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 días

export function gateEnabled(): boolean {
  if (process.env.ADMIN_PASSWORD) return true;
  // En producción sin contraseña no dejamos el tablero abierto.
  return process.env.NODE_ENV === "production";
}

function secret(): string {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!s) throw new Error("Falta SESSION_SECRET");
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Valor de cookie: "<expira-en-segundos>.<firma>" */
export function createSessionToken(now = Date.now()): string {
  const exp = String(Math.floor(now / 1000) + SESSION_MAX_AGE);
  return `${exp}.${sign(exp)}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): boolean {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) * 1000 < now) return false;
  try {
    return safeEqual(sig, sign(exp));
  } catch {
    return false;
  }
}

export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = createHmac("sha256", "pw").update(input).digest();
  const b = createHmac("sha256", "pw").update(expected).digest();
  return timingSafeEqual(a, b);
}
