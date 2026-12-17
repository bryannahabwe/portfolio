import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// Canonical URL. Served from the cognix server.
export default defineConfig({
  site: "https://bryan.umbatech.com",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap()],
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
});
