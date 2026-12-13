import QRCode from "qrcode";

/**
 * Dibuja el qrString de CoDi como imagen (se genera en el servidor).
 * Con `downloadName`, agrega un botón para guardar el QR en el celular: así quien paga desde el mismo teléfono
 * lo sube desde la galería en la app de su banco sin tener que tomar captura.
 */
export async function QrImage({
  value,
  size = 240,
  className = "",
  downloadName,
}: {
  value: string;
  size?: number;
  className?: string;
  downloadName?: string;
}) {
  const src = await QRCode.toDataURL(value, { margin: 1, width: size * 2, errorCorrectionLevel: "M" });
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img src={src} width={size} height={size} alt="Código QR de cobro CoDi" className={className} />;
  if (!downloadName) return img;
  return (
    <div className="flex flex-col items-center gap-3">
      {img}
      <a
        href={src}
        download={downloadName}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
        </svg>
        Guardar QR en mi celular
      </a>
    </div>
  );
}
