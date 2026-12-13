import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Abona",
    short_name: "Abona",
    description: "Tus abonos llegan solos por CoDi. El negocio y su cliente ven la misma cuenta. Sin intereses.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#027a48",
    lang: "es-MX",
    icons: [
      { src: "/brand/abona-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/abona-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/abona-icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
