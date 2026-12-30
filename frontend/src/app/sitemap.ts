import type { MetadataRoute } from "next";

const site = (process.env.NEXT_PUBLIC_APP_URL || "https://www.educhase.com").replace(/\/+$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site}/register`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site}/login`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
