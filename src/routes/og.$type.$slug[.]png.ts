// Dynamic OG PNG — what social platforms actually render.
// URL: /og/{type}/{slug}.png
// The SVG renderer is shared with the .svg preview route; resvg converts it to
// a 1200x630 PNG and we cache the result at the edge for a week.
import { createFileRoute } from "@tanstack/react-router";
import { Resvg, initWasm } from "@resvg/resvg-wasm";
import { renderOgSvg } from "@/lib/seo/og-image";

let ready: Promise<Uint8Array[]> | null = null;

async function ensureRenderer(origin: string): Promise<Uint8Array[]> {
  if (!ready) {
    ready = (async () => {
      const wasm = await fetch(`${origin}/og/resvg.wasm`);
      if (!wasm.ok) throw new Error(`resvg wasm ${wasm.status}`);
      await initWasm(wasm);
      const buffers = await Promise.all(
        [400, 700, 900].map(async (weight) => {
          const res = await fetch(`${origin}/fonts/og-inter-${weight}.woff2`);
          if (!res.ok) throw new Error(`og font ${weight} ${res.status}`);
          return new Uint8Array(await res.arrayBuffer());
        }),
      );
      return buffers;
    })();
  }
  return ready;
}

export const Route = createFileRoute("/og/$type/$slug.png")({
  server: {
    handlers: {
      HEAD: async () =>
        new Response(null, {
          status: 200,
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
          },
        }),
      GET: async ({ params, request }) => {
        const p = params as Record<string, string>;
        const origin = new URL(request.url).origin;
        const fallback = () => Response.redirect(`${origin}/og-default.png`, 302);
        try {
          const fonts = await ensureRenderer(origin);
          const slug = String(p["slug.png"] ?? p.slug ?? "").replace(/\.png$/i, "");
          const svg = renderOgSvg({ type: p.type, slug });
          const png = new Resvg(svg, {
            fitTo: { mode: "width", value: 1200 },
            font: { fontBuffers: fonts, defaultFontFamily: "Inter" },
          })
            .render()
            .asPng();
          return new Response(png as unknown as BodyInit, {
            headers: {
              "Content-Type": "image/png",
              "Content-Length": String(png.length),
              "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
            },
          });
        } catch {
          return fallback();
        }
      },
    },
  },
});
