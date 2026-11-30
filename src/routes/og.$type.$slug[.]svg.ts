// Dynamic OG share image — 1200x630 SVG preview.
// URL: /og/{type}/{slug}.svg  where type ∈ team | player | vs | archive | match | comp | default
// Slug may contain extra context after a `--` separator (e.g. `argentina--football_wc`).
import { createFileRoute } from "@tanstack/react-router";
import { renderOgSvg } from "@/lib/seo/og-image";

export const Route = createFileRoute("/og/$type/$slug.svg")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const p = params as Record<string, string>;
        const slug = String(p["slug.svg"] ?? p.slug ?? "").replace(/\.svg$/i, "");
        const svg = renderOgSvg({ type: p.type, slug });
        return new Response(svg, {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
          },
        });
      },
    },
  },
});
