import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shree Kuber Finance",
    short_name: "Kuber Finance",
    description: "Track customers, loans and EMIs",
    start_url: "/",
    display: "standalone",
    background_color: "#f1eff9",
    theme_color: "#15143d",
    orientation: "portrait",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
