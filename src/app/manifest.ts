import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Al Corriente",
    short_name: "Al Corriente",
    description: "Tus abonos se cobran solos por CoDi. El negocio y su cliente ven la misma cuenta. Sin intereses.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#027a48",
    lang: "es-MX",
    icons: [
      { src: "/brand/alcorriente-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/alcorriente-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/alcorriente-icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
