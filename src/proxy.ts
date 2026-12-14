import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, gateEnabled, verifySessionToken } from "@/lib/session";

// Protege las páginas del negocio y sus rutas API (generar cobros, registrar CLABE).
// Quedan públicas: /pay/* y /c/* (cliente final, solo con link privado), /api/webhooks/* (firma de Pey),
// /api/cron/* (CRON_SECRET), /login y /privacidad (aviso de privacidad).
export function proxy(request: NextRequest) {
  if (!gateEnabled()) return NextResponse.next();
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (verifySessionToken(token)) return NextResponse.next();

  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const from = request.nextUrl.pathname;
  if (from !== "/") url.searchParams.set("from", from);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!api/webhooks|api/cron|pay|c/|login|privacidad|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|txt|webmanifest)$).*)",
  ],
};
