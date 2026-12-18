import type { MetadataRoute } from "next";
import { publicIndexing, siteUrl } from "@/src/config";

export default function robots(): MetadataRoute.Robots {
  if (!publicIndexing()) {
    return {
      rules: { userAgent: "*", disallow: "/" },
      sitemap: `${siteUrl()}/sitemap.xml`,
    };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
