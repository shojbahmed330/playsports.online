// Warm every sitemap after a deploy so Googlebot hits Vercel's CDN instead of
// a cold serverless function. A deployment resets the edge cache; this script
// restores it in a couple of minutes.
//
// Usage: node scripts/seo-warm-sitemaps.mjs
const BASE = (process.env.BASE_URL ?? "https://www.playsports.online").replace(/\/$/, "");
const CONCURRENCY = 6;

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

async function fetchText(url) {
  const res = await fetch(url, { headers: { "user-agent": "playsports-sitemap-warm/1.0" } });
  return { status: res.status, text: await res.text(), cache: res.headers.get("x-vercel-cache") };
}

const index = await fetchText(`${BASE}/sitemap.xml`);
if (index.status !== 200) {
  console.error(`sitemap.xml returned ${index.status}`);
  process.exit(1);
}
const parts = [...new Set(locs(index.text))];
console.log(`sitemap index: ${index.status}, ${parts.length} children`);

let ok = 0;
let failed = 0;
for (let i = 0; i < parts.length; i += CONCURRENCY) {
  const batch = parts.slice(i, i + CONCURRENCY);
  const results = await Promise.all(
    batch.map(async (url) => {
      try {
        const first = await fetchText(url);
        if (first.status !== 200) return { url, status: first.status };
        // Second request should be served from the edge cache.
        const second = await fetchText(url);
        return { url, status: second.status, cache: second.cache };
      } catch {
        return { url, status: 0 };
      }
    }),
  );
  for (const r of results) {
    if (r.status === 200) ok++;
    else {
      failed++;
      console.error(`${r.status} ${r.url}`);
    }
  }
  process.stdout.write(`\rwarmed ${Math.min(i + CONCURRENCY, parts.length)}/${parts.length}`);
}
console.log(`\nwarm complete: ${ok} ok, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
