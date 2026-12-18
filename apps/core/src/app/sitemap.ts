import type { MetadataRoute } from "next";
import { projects } from "@portfolio/content";
import { FRAME_IDS } from "@portfolio/contracts";
import { SITE_URL } from "@/config/site";

const PRIMARY = ["", "/projects", "/engineering", "/architecture", "/lab", "/lab/monitor", "/lab/integration", "/workspace", "/cockpit", "/sdk-playground", "/design-system", "/ai-workflow", "/responsive", "/settings", "/cv"];
const DOMAINS = ["/engineering/frontend", "/engineering/backend", "/engineering/data", "/engineering/oracle", "/engineering/mongodb"];

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [...PRIMARY, ...DOMAINS, ...projects.map((p) => `/projects/${p.id}`), ...FRAME_IDS.map((id) => `/lab/${id}`)];
  return routes.map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: "monthly",
    priority: route === "" ? 1 : PRIMARY.includes(route) ? 0.8 : 0.6,
  }));
}
