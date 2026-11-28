// Phase 0 SEO guard: fail fast when crawl surfaces break.
// Usage: node scripts/seo-guard.mjs [--strict]
const BASE = (process.env.BASE_URL ?? "https://www.playsports.online").replace(/\/$/, "");
const STRICT = process.argv.includes("--strict");
const CONCURRENCY = 10;

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

async function fetchText(url, timeoutMs = 20_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "user-agent": "playsports-seo-guard/1.0" },
    });
    return { status: res.status, finalUrl: res.url, text: await res.text() };
  } catch {
    return { status: 0, finalUrl: url, text: "" };
  } finally {
    clearTimeout(timer);
  }
}

const failures = [];
const warnings = [];

const robots = await fetchText(`${BASE}/robots.txt`);
if (robots.status !== 200) failures.push(`robots ${robots.status}`);
for (const rule of ["Sitemap:", "Disallow: /admin", "Disallow: /premium", "Disallow: /api/"]) {
  if (!robots.text.includes(rule)) failures.push(`robots missing "${rule}"`);
}

const sitemap = await fetchText(`${BASE}/sitemap.xml`);
if (sitemap.status !== 200) failures.push(`sitemap.xml ${sitemap.status}`);
const children = locs(sitemap.text);
if (children.length === 0) failures.push("sitemap index has no children");
if (children.length > 60) warnings.push(`sitemap index has ${children.length} children`);

const childFailures = [];
let urlCount = 0;
for (let i = 0; i < children.length; i += CONCURRENCY) {
  const batch = children.slice(i, i + CONCURRENCY);
  const results = await Promise.all(batch.map(async (u) => ({ u, res: await fetchText(u) })));
  for (const { u, res } of results) {
    if (res.status !== 200) childFailures.push(`${res.status} ${u}`);
    else urlCount += locs(res.text).length;
  }
}
if (childFailures.length) failures.push(...childFailures.slice(0, 10));

const keyPages = [
  ["/", 200],
  ["/cricket", 200],
  ["/football", 200],
  ["/news", 200],
  ["/players", 200],
  ["/cricket/players/tom-latham", 200],
  ["/tournaments/fifa-world-cup-2022/top-scorers", 200],
  ["/premium", 200],
  ["/no-such-page-xyz", 404],
];
const pageResults = [];
for (const [path, expected] of keyPages) {
  const res = await fetchText(BASE + path);
  const title = res.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "";
  const canonical = res.text.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)?.[1]?.trim() ?? "";
  const robotsMeta = res.text.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i)?.[1]?.toLowerCase() ?? "";
  pageResults.push({ path, status: res.status, title, canonical, robots: robotsMeta });
  if (res.status !== expected) failures.push(`${path} expected ${expected}, got ${res.status}`);
  if (expected !== 404 && !canonical) failures.push(`${path} missing canonical`);
  if (path === "/" && robotsMeta && !robotsMeta.includes("index")) warnings.push("home robots meta is not indexable");
}
if (pageResults.find((p) => p.path === "/premium")?.robots.includes("noindex") === false) {
  warnings.push("/premium is not noindexed (robots.txt still disallows it)");
}
const search = await fetchText(`${BASE}/search?q=india`);
if (!/noindex/i.test(search.text)) warnings.push("/search results are not noindexed");

const newsSitemap = await fetchText(`${BASE}/sitemap-news.xml`);
const newsUrls = newsSitemap.status === 200 ? locs(newsSitemap.text).length : 0;
if (newsSitemap.status !== 200) failures.push(`sitemap-news.xml ${newsSitemap.status}`);

const health = await fetchText(`${BASE}/api/public/seo-health`);
if (health.status !== 200) failures.push(`seo-health ${health.status}`);
try {
  const body = JSON.parse(health.text);
  if (!body?.indexNow?.keyConfigured) warnings.push("IndexNow key not configured");
} catch {
  failures.push("seo-health is not valid JSON");
}

const summary = {
  checkedAt: new Date().toISOString(),
  base: BASE,
  sitemapChildren: children.length,
  sitemapUrls: urlCount,
  newsUrls,
  pages: pageResults,
  failures,
  warnings,
};
console.log(JSON.stringify(summary, null, 2));
if (failures.length || (STRICT && warnings.length)) process.exitCode = 1;
