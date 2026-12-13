// Cliente de la API de Pey (CoDi). Solo servidor: usa PEY_API_KEY.
// Fuente: https://docs.pey.mx/openapi.json
import "server-only";
import { z } from "zod";

const DEFAULT_BASE_URL = "https://api.pey.mx";
const TIMEOUT_MS = 20_000;

export type PeyMetadata = Record<string, string | number | boolean | null>;

export class PeyError extends Error {
  readonly status: number;
  readonly type?: string;
  readonly requestId?: string;

  constructor(message: string, status: number, type?: string, requestId?: string) {
    super(message);
    this.name = "PeyError";
    this.status = status;
    this.type = type;
    this.requestId = requestId;
  }
}

// ---------- Esquemas de respuesta ----------

const errorBodySchema = z.object({
  error: z
    .object({
      message: z.string().optional(),
      type: z.string().optional(),
      requestId: z.string().optional(),
    })
    .partial(),
});

const pushResponseSchema = z.object({
  transactionId: z.string().min(1),
  codiId: z.string().optional(),
});
export type PeyPushResponse = z.infer<typeof pushResponseSchema>;

const qrResponseSchema = z.object({
  id: z.string().min(1),
  qrString: z.string().min(1),
  qrImage: z.string().nullish(),
});
export type PeyQrResponse = z.infer<typeof qrResponseSchema>;

export const codiStatusSchema = z.enum(["PENDING", "PROCESSING", "ACTIVE", "ERROR"]);
export type PeyCodiStatus = z.infer<typeof codiStatusSchema>;

const registerBankAccountResponseSchema = z.object({
  id: z.string().min(1),
  codiStatus: codiStatusSchema,
});
export type PeyRegisterBankAccountResponse = z.infer<typeof registerBankAccountResponseSchema>;

const bankAccountSchema = z.object({
  id: z.string().min(1),
  alias: z.string().optional(),
  name: z.string().optional(),
  clabe: z.string().optional(),
  entity: z.enum(["BUSINESS", "PERSON"]).optional(),
  taxId: z.string().optional(),
  codiStatus: codiStatusSchema,
  errorMessage: z.string().optional(),
  dateCreated: z.number().optional(),
});
export type PeyBankAccount = z.infer<typeof bankAccountSchema>;

// ---------- Mensajes legibles ----------

function friendlyMessage(status: number, type?: string, apiMessage?: string): string {
  const detail = apiMessage ? ` (${apiMessage})` : "";
  switch (type) {
    case "CALL_LIMIT_REACHED":
      return "Pey: se alcanzó el límite de llamadas a la API. Intenta de nuevo más tarde.";
    case "SERVICE_UNAVAILABLE":
    case "FLAGS_UNAVAILABLE":
      return "Pey está en mantenimiento en este momento. Intenta de nuevo en unos minutos.";
    case "INVALID_CLABE":
      return `La CLABE no es válida o su banco no tiene CoDi habilitado${detail}.`;
    case "INVALID_AMOUNT":
      return `Monto inválido para CoDi${detail}.`;
    case "BANK_ACCOUNT_NOT_FOUND":
      return "Pey no encontró la cuenta bancaria (no existe o pertenece a otra llave).";
    case "INVALID_STATE":
      return `Pey rechazó la operación por el estado de la cuenta${detail}. ¿La CLABE ya está ACTIVA en CoDi?`;
    case "INCOMPLETE_PARAMETERS":
    case "INVALID_PARAMETER":
    case "INVALID_PARAMETERS":
    case "INVALID_REQUEST":
    case "BAD_REQUEST":
      return `Pey rechazó los datos del cobro${detail}.`;
  }
  if (status === 401 || status === 403) return "Pey rechazó la llave de API (revisa PEY_API_KEY).";
  if (status === 404) return `Pey: recurso no encontrado${detail}.`;
  if (status === 429) return "Pey: se alcanzó el límite de llamadas a la API. Intenta de nuevo más tarde.";
  if (status === 503) return "Pey está en mantenimiento en este momento. Intenta de nuevo en unos minutos.";
  if (status >= 500) return `Pey tuvo un error interno${detail}. Intenta de nuevo.`;
  return `Error de Pey (HTTP ${status})${detail}.`;
}

// ---------- Fetch base ----------

function config() {
  const apiKey = process.env.PEY_API_KEY;
  if (!apiKey) throw new PeyError("Falta configurar PEY_API_KEY en el servidor.", 0, "CONFIG");
  const baseUrl = (process.env.PEY_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  return { apiKey, baseUrl };
}

async function peyFetch<T>(
  method: "GET" | "POST",
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
): Promise<T> {
  const { apiKey, baseUrl } = config();

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    const timeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    throw new PeyError(
      timeout ? "Pey tardó demasiado en responder. Intenta de nuevo." : "No se pudo conectar con Pey.",
      0,
      timeout ? "TIMEOUT" : "NETWORK",
    );
  }

  const text = await res.text();
  let json: unknown = undefined;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
  }

  if (!res.ok) {
    const parsed = errorBodySchema.safeParse(json);
    const e = parsed.success ? parsed.data.error : {};
    console.error(`[pey] ${method} ${path} -> ${res.status} ${e.type ?? ""} requestId=${e.requestId ?? "-"}`);
    throw new PeyError(friendlyMessage(res.status, e.type, e.message), res.status, e.type, e.requestId);
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    console.error(`[pey] ${method} ${path}: respuesta inesperada`, parsed.error.issues);
    throw new PeyError("Pey respondió con un formato inesperado.", res.status, "INVALID_RESPONSE");
  }
  return parsed.data;
}

// ---------- Endpoints ----------

export interface CreatePushChargeInput {
  amount: number; // MXN, > 0 y <= 1,000,000
  phoneNumber: string; // 10 dígitos
  concept?: string; // máx. 40
  expiration?: number; // segundos, >= 360
  numRef?: string; // 1-7 dígitos
  bankAccountId?: string;
  metadata?: PeyMetadata;
}

/** POST /codi/pn: manda una notificación de cobro CoDi al celular del cliente. */
export async function createPushCharge(input: CreatePushChargeInput): Promise<PeyPushResponse> {
  if (!/^[0-9]{10}$/.test(input.phoneNumber)) {
    throw new PeyError("El teléfono del cliente debe tener 10 dígitos.", 0, "INVALID_PARAMETER");
  }
  return peyFetch("POST", "/codi/pn", pushResponseSchema, {
    amount: input.amount,
    phoneNumber: input.phoneNumber,
    concept: input.concept?.slice(0, 40),
    expiration: input.expiration !== undefined ? Math.max(360, Math.floor(input.expiration)) : undefined,
    numRef: input.numRef,
    bankAccountId: input.bankAccountId || undefined,
    metadata: input.metadata,
  });
}

export interface CreateQrChargeInput {
  amount: number; // MXN, 0 = el pagador escribe el monto
  concept?: string; // máx. 40
  expiration?: number; // 0 = sin expiración, o >= 360
  numRef?: string; // 1-7 dígitos
  generateImage?: boolean;
  bankAccountId?: string;
  metadata?: PeyMetadata;
}

/** POST /codi/qr: genera un QR CoDi. */
export async function createQrCharge(input: CreateQrChargeInput): Promise<PeyQrResponse> {
  let expiration = input.expiration;
  if (expiration !== undefined && expiration !== 0) expiration = Math.max(360, Math.floor(expiration));
  return peyFetch("POST", "/codi/qr", qrResponseSchema, {
    amount: input.amount,
    concept: input.concept?.slice(0, 40),
    expiration,
    numRef: input.numRef,
    generateImage: input.generateImage ?? false,
    bankAccountId: input.bankAccountId || undefined,
    metadata: input.metadata,
  });
}

export interface RegisterBankAccountInput {
  alias: string;
  name: string; // nombre legal del titular
  clabe: string; // 18 dígitos
  entity: "BUSINESS" | "PERSON";
  taxId?: string; // RFC 12/13
}

/** POST /bank-account: registra una CLABE para recibir CoDi (queda PENDING hasta 5 días hábiles). */
export async function registerBankAccount(input: RegisterBankAccountInput): Promise<PeyRegisterBankAccountResponse> {
  if (!/^[0-9]{18}$/.test(input.clabe)) {
    throw new PeyError("La CLABE debe tener 18 dígitos.", 0, "INVALID_CLABE");
  }
  return peyFetch("POST", "/bank-account", registerBankAccountResponseSchema, {
    alias: input.alias.slice(0, 255),
    name: input.name.slice(0, 255),
    clabe: input.clabe,
    entity: input.entity,
    taxId: input.taxId || undefined,
  });
}

/** GET /bank-account/{id}: consulta el estado CoDi de una CLABE registrada. */
export async function getBankAccount(id: string): Promise<PeyBankAccount> {
  return peyFetch("GET", `/bank-account/${encodeURIComponent(id)}`, bankAccountSchema);
}

// ---------- Consulta de transacciones (respaldo si el webhook no llega) ----------

const transactionSchema = z
  .object({
    id: z.string().min(1),
    status: z.string(),
    amount: z.coerce.number().optional(),
    datePaid: z.coerce.number().nullish(),
    metadata: z.record(z.string(), z.unknown()).nullish(),
  })
  .passthrough();
export type PeyTransaction = z.infer<typeof transactionSchema>;

const transactionListSchema = z.object({ items: z.array(transactionSchema) }).passthrough();

/** GET /transaction/{id}: estado de una transacción (p. ej. el transactionId de un push). */
export async function getTransaction(id: string): Promise<PeyTransaction> {
  return peyFetch("GET", `/transaction/${encodeURIComponent(id)}`, transactionSchema);
}

/** GET /transaction/codi/qr/{id}: pagos hechos a un QR CoDi. */
export async function listQrTransactions(qrId: string): Promise<PeyTransaction[]> {
  const r = await peyFetch("GET", `/transaction/codi/qr/${encodeURIComponent(qrId)}`, transactionListSchema);
  return r.items;
}
