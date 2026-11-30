// Legacy alias for the sitemap index.
//
// /sitemap.xml is the canonical sitemap index. This alias used to serve an
// identical index, which made Google Search Console report two copies of the
// same sitemap. Keep the URL working with a permanent redirect instead.
import { createFileRoute } from "@tanstack/react-router";

const BASE_URL = "https://www.playsports.online";

export const Route = createFileRoute("/sitemap-index.xml")({
  server: {
    handlers: {
      HEAD: async () =>
        new Response(null, {
          status: 301,
          headers: {
            Location: `${BASE_URL}/sitemap.xml`,
            "Cache-Control": "public, max-age=600, s-maxage=604800",
          },
        }),
      GET: async () =>
        new Response(null, {
          status: 301,
          headers: {
            Location: `${BASE_URL}/sitemap.xml`,
            "Cache-Control": "public, max-age=600, s-maxage=604800",
          },
        }),
    },
  },
});

export { BASE_URL };
