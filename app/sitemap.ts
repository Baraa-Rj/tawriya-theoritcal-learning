import type { MetadataRoute } from "next";
import { getEnv } from "@/lib/env";

/** Public, non-personal pages only. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = getEnv().NEXT_PUBLIC_SITE_URL;
  return ["/", "/practice", "/exam", "/signs", "/search"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
