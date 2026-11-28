// Phase 0 SEO baseline: crawl every sitemap URL and record indexability,
// canonical, titles/H1s, schema and thin-content signals.
//
// Usage:
//   node scripts/seo-baseline.mjs [--all] [--limit=300] [--strict]
//
// Outputs:
//   reports/seo-baseline.csv
//   reports/seo-baseline-summary.json
const BASE = (process.env.BASE_URL ?? "https://www.playsports.online").replace(/\/$/, "");
const ALL = process.argv.includes("--all");
const LIMIT_ARG = process.argv.find((a) => a.startsWith("--limit="));
const LIMIT = LIMIT_ARG ? Math.max(1, Number(LIMIT_ARG.split("=")[1])) : 300;
const STRICT = process.argv.includes("--strict");
const CONCURRENCY = 10;
const THIN_WORDS = 120;
const SOFT_404 = /Page not found|Stage not found|Match unavailable|This page didn't load|Competition not found|Article not found/i;

const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

async function fetchText(url, timeoutMs = 20_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "user-agent": "playsports-seo-baseline/1.0" },
    });
    return { status: res.status, finalUrl: res.url, text: await res.text() };
  } catch (error) {
    return { status: 0, finalUrl: url, text: "", error: String(error) };
  } finally {
    clearTimeout(timer);
  }
}

async function collectSitemaps() {
  const root = await fetchText(`${BASE}/sitemap.xml`);
  if (root.status !== 200) throw new Error(`sitemap.xml returned ${root.status}`);
  const queue = locs(root.text);
  const seen = new Set();
  const urls = new Set();
  const failures = [];
  let count = 0;

  while (queue.length > 0) {
    const batch = queue.splice(0, CONCURRENCY).filter((u) => !seen.has(u));
    if (!batch.length) continue;
    for (const u of batch) seen.add(u);
    const results = await Promise.all(
      batch.map(async (u) => ({ u, res: await fetchText(u) })),
    );
    for (const { u, res } of results) {
      count++;
      if (res.status !== 200) {
        failures.push({ url: u, status: res.status });
        continue;
      }
      for (const loc of locs(res.text)) {
        if (loc.endsWith(".xml")) queue.push(loc);
        else urls.add(loc);
      }
    }
    process.stdout.write(`\rSitemaps ${count} · URLs ${urls.size}`);
  }
  process.stdout.write("\n");
  return { urls: [...urls], sitemapCount: count, failures };
}

function meta(html) {
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) =>
    m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
  );
  let description = "";
  let canonical = "";
  let robots = "";
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const name = tag.match(/\bname=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const content = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1] ?? "";
    if (name === "description") description = content;
    if (name === "robots") robots = content.toLowerCase();
  }
  canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)?.[1]?.trim() ?? "";
  const schema = new Set();
  for (const block of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (v) => {
        if (!v) return;
        if (Array.isArray(v)) return v.forEach(walk);
        if (typeof v !== "object") return;
        const t = v["@type"];
        if (typeof t === "string") schema.add(t);
        if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && schema.add(x));
        if (v["@graph"]) walk(v["@graph"]);
      };
      walk(JSON.parse(block[1]));
    } catch {
      /* ignore malformed JSON-LD; counted as no schema */
    }
  }
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
  return {
    title,
    description,
    canonical,
    robots,
    h1s,
    schema: [...schema],
    words: text ? text.split(" ").length : 0,
  };
}

function pageType(path) {
  const p = path.split("?")[0];
  for (const key of ["/cricket", "/football", "/mlb", "/nba", "/nhl", "/mls", "/tournaments", "/players", "/news", "/guides", "/highlights", "/live"]) {
    if (p === key || p.startsWith(key + "/")) return key.slice(1);
  }
  return "other";
}

function issuer(url, res, m) {
  const issues = [];
  const path = new URL(url).pathname.replace(/\/$/, "") || "/";
  const norm = (u) => u.replace(/\/$/, "");
  if (res.status !== 200) issues.push(`status-${res.status}`);
  if (res.status === 200 && norm(res.finalUrl) !== norm(url)) issues.push("redirect");
  if (!m.canonical) issues.push("missing-canonical");
  else if (norm(m.canonical) !== norm(url)) issues.push("canonical-other");
  if (m.robots.includes("noindex")) issues.push("noindex");
  if (SOFT_404.test(res.text)) issues.push("soft-404");
  if (!m.title) issues.push("missing-title");
  if (!m.description) issues.push("missing-description");
  if (m.h1s.length === 0) issues.push("missing-h1");
  if (m.h1s.length > 1) issues.push("multiple-h1");
  if (m.words < THIN_WORDS) issues.push("thin");
  return issues;
}

const { urls: allUrls, sitemapCount, failures } = await collectSitemaps();
const urls = ALL ? allUrls : allUrls.slice(0, LIMIT);
const results = [];
for (let i = 0; i < urls.length; i += CONCURRENCY) {
  const batch = urls.slice(i, i + CONCURRENCY);
  results.push(
    ...(await Promise.all(
      batch.map(async (url) => {
        const res = await fetchText(url);
        const m = meta(res.text);
        return {
          url,
          path: new URL(url).pathname,
          type: pageType(new URL(url).pathname),
          status: res.status,
          finalUrl: res.finalUrl,
          title: m.title,
          description: m.description,
          canonical: m.canonical,
          robots: m.robots,
          h1s: m.h1s,
          schema: m.schema,
          words: m.words,
          issues: issuer(url, res, m),
        };
      }),
    )),
  );
  process.stdout.write(`\rAudited ${Math.min(i + CONCURRENCY, urls.length)}/${urls.length}`);
}
process.stdout.write("\n");

// Duplicate titles/canonicals across the crawled set.
const byTitle = new Map();
const byCanonical = new Map();
for (const r of results) {
  if (r.title) byTitle.set(r.title.toLowerCase(), (byTitle.get(r.title.toLowerCase()) ?? 0) + 1);
  if (r.canonical) byCanonical.set(r.canonical, (byCanonical.get(r.canonical) ?? 0) + 1);
}
for (const r of results) {
  if (r.title && (byTitle.get(r.title.toLowerCase()) ?? 0) > 1) r.issues.push("duplicate-title");
  if (r.canonical && (byCanonical.get(r.canonical) ?? 0) > 1) r.issues.push("duplicate-canonical");
}

const bad = results.filter((r) => r.issues.length > 0);
const byIssue = {};
for (const r of bad) for (const i of r.issues) byIssue[i] = (byIssue[i] ?? 0) + 1;
const byType = {};
const byTypeIssues = {};
for (const r of results) {
  byType[r.type] ??= { total: 0, bad: 0 };
  byType[r.type].total++;
  if (r.issues.length) byType[r.type].bad++;
  byTypeIssues[r.type] ??= {};
  for (const issue of r.issues) {
    byTypeIssues[r.type][issue] = (byTypeIssues[r.type][issue] ?? 0) + 1;
  }
}

const summary = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  sitemaps: sitemapCount,
  sitemapFailures: failures,
  discoveredUrls: allUrls.length,
  auditedUrls: results.length,
  ok: results.length - bad.length,
  bad: bad.length,
  byIssue,
  byType,
  byTypeIssues,
  samples: bad.slice(0, 100).map((r) => ({ url: r.url, issues: r.issues, title: r.title, words: r.words })),
};

const fs = await import("node:fs");
fs.mkdirSync("reports", { recursive: true });
fs.writeFileSync("reports/seo-baseline-summary.json", JSON.stringify(summary, null, 2));
const cols = ["url", "status", "canonical", "title", "h1s", "schema", "words", "issues"];
const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
fs.writeFileSync(
  "reports/seo-baseline.csv",
  [cols.join(","), ...results.map((r) => cols.map((c) => esc(Array.isArray(r[c]) ? r[c].join("|") : r[c])).join(","))].join("\n"),
);

console.log(JSON.stringify({ sitemaps: sitemapCount, discoveredUrls: allUrls.length, audited: results.length, ok: summary.ok, bad: summary.bad, byIssue, byType, sitemapFailures: failures.length }, null, 2));
if (STRICT && bad.length > 0) process.exitCode = 1;
