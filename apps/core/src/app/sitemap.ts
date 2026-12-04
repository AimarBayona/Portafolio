import type { MetadataRoute } from "next";
import { FRAME_IDS } from "@portfolio/contracts";
import { SITE_URL } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/architecture", "/lab", "/cv", ...FRAME_IDS.map((id) => `/lab/${id}`)];
  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: "monthly",
    priority: route === "" ? 1 : route.startsWith("/lab/") ? 0.6 : 0.8,
  }));
}
