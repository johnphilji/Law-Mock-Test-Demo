import type { MetadataRoute } from "next";

const site = (process.env.NEXT_PUBLIC_APP_URL || "https://www.educhase.com").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Signed-in areas and APIs have nothing for search engines.
      disallow: ["/admin", "/api", "/dashboard", "/tests", "/test/", "/results", "/checkout", "/account", "/verify-email"],
    },
    sitemap: `${site}/sitemap.xml`,
  };
}
