// Token del link privado "Mi cuenta" (/c/<token>). Sin dependencias de servidor
// para poder usarlo también desde el seed.
import { randomBytes } from "node:crypto";

/** 24 bytes aleatorios en base64url = 32 caracteres (192 bits): imposible de adivinar. */
export function newAccessToken(): string {
  return randomBytes(24).toString("base64url");
}

/** Filtro barato antes de ir a la base: solo letras, números, - y _. */
export function looksLikeAccessToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{24,80}$/.test(token);
}
