// Phase 0 mobile CWV baseline via the public PageSpeed Insights API.
// Usage: node scripts/seo-pagespeed.mjs [--all]
const BASE = (process.env.BASE_URL ?? "https://www.playsports.online").replace(/\/$/, "");
const PATHS = ["/", "/cricket", "/football", "/news", "/cricket/players/tom-latham"];
const CONCURRENCY = 2;

async function psi(path) {
  const url = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  url.searchParams.set("url", BASE + path);
  url.searchParams.set("strategy", "mobile");
  for (const c of ["performance", "seo", "accessibility", "best-practices"]) {
    url.searchParams.append("category", c);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { path, status: res.status, error: body?.error?.message ?? "PSI failed" };
    const lr = body.lighthouseResult ?? {};
    const score = (c) => (lr.categories?.[c]?.score != null ? Math.round(lr.categories[c].score * 100) : null);
    const num = (id) => lr.audits?.[id]?.numericValue ?? null;
    const field = body.loadingExperience?.metrics ?? {};
    return {
      path,
      status: res.status,
      performance: score("performance"),
      seo: score("seo"),
      accessibility: score("accessibility"),
      bestPractices: score("best-practices"),
      metrics: {
        lcpMs: num("largest-contentful-paint"),
        cls: num("cumulative-layout-shift"),
        tbtMs: num("total-blocking-time"),
        ttiMs: num("interactive"),
      },
      field: {
        lcpMs: field.LARGEST_CONTENTFUL_PAINT_MS?.percentile ?? null,
        cls: field.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile ?? null,
        inpMs: field.INTERACTION_TO_NEXT_PAINT?.percentile ?? null,
        overall: body.loadingExperience?.overall_category ?? null,
      },
    };
  } catch (e) {
    return { path, status: 0, error: e instanceof Error ? e.message : String(e) };
  } finally {
    clearTimeout(timer);
  }
}

const results = [];
for (let i = 0; i < PATHS.length; i += CONCURRENCY) {
  const batch = PATHS.slice(i, i + CONCURRENCY);
  results.push(...(await Promise.all(batch.map(psi))));
  process.stdout.write(`\rPSI ${Math.min(i + CONCURRENCY, PATHS.length)}/${PATHS.length}`);
}
process.stdout.write("\n");

const fs = await import("node:fs");
fs.mkdirSync("reports", { recursive: true });
fs.writeFileSync("reports/seo-pagespeed.json", JSON.stringify({ generatedAt: new Date().toISOString(), base: BASE, results }, null, 2));

for (const r of results) {
  if (r.error) console.log(`${r.path}  ERROR  ${r.error}`);
  else {
    console.log(
      `${r.path}  perf=${r.performance} seo=${r.seo} a11y=${r.accessibility} bp=${r.bestPractices}  ` +
        `LCP=${r.metrics.lcpMs != null ? Math.round(r.metrics.lcpMs) + "ms" : "-"} ` +
        `CLS=${r.metrics.cls != null ? r.metrics.cls.toFixed(3) : "-"} INP=${r.field.inpMs ?? "-"}`,
    );
  }
}
