import type { MetadataRoute } from "next";
import { siteUrl } from "@/src/config";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    {
      url: `${base}/ja`,
      lastModified: new Date(),
      alternates: { languages: { ja: `${base}/ja`, en: `${base}/en` } },
    },
    {
      url: `${base}/en`,
      lastModified: new Date(),
      alternates: { languages: { ja: `${base}/ja`, en: `${base}/en` } },
    },
  ];
}
