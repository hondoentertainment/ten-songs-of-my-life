import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { chapters } from "@/data/chapters";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();

  return [
    {
      url: base,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${base}/all`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${base}/make`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...chapters.map((chapter) => ({
      url: `${base}/songs/${chapter.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
