import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${brand.name} — Every event is a journey`,
    short_name: brand.name.slice(0, 12),
    description: brand.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F5F0E8",
    theme_color: "#171717",
    lang: "en-IN",
    categories: ["travel", "entertainment", "events"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Browse events", url: "/events" },
      { name: "Saved trips", url: "/trips" },
    ],
  };
}
