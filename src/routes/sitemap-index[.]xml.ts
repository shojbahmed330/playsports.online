// Fresh sitemap-index URL.
//
// Google Search Console cached a "Couldn't fetch" error for /sitemap.xml from
// before the sitemap CDN-cache fix. This alias serves the identical index at a
// clean path so GSC can be given a URL with no failed-fetch history.
import { createFileRoute } from "@tanstack/react-router";
import { renderSitemapIndex } from "./sitemap[.]xml";

const BASE_URL = "https://www.playsports.online";

export const Route = createFileRoute("/sitemap-index.xml")({
  server: {
    handlers: {
      HEAD: async () =>
        new Response(null, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=600, s-maxage=604800, stale-while-revalidate=604800",
          },
        }),
      GET: async () =>
        new Response(renderSitemapIndex(), {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=600, s-maxage=604800, stale-while-revalidate=604800",
            "X-Sitemap-Type": "index",
          },
        }),
    },
  },
});

export { BASE_URL };
