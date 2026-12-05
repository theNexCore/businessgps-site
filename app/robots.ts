import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/members", "/login", "/signup"] },
    sitemap: "https://ourbizgps.com/sitemap.xml",
    host: "https://ourbizgps.com",
  };
}
