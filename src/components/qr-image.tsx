import QRCode from "qrcode";

/** Dibuja el qrString de CoDi como imagen (se genera en el servidor). */
export async function QrImage({ value, size = 240, className = "" }: { value: string; size?: number; className?: string }) {
  const src = await QRCode.toDataURL(value, { margin: 1, width: size * 2, errorCorrectionLevel: "M" });
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} width={size} height={size} alt="Código QR de cobro CoDi" className={className} />
  );
}
