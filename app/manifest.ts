import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BusinessGPS",
    short_name: "BusinessGPS",
    description: "BusinessGPS members: your chapter, meetings, materials and more.",
    start_url: "/members",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#001749",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
