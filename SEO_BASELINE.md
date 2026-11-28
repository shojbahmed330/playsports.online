# SEO Baseline — Phase 0

**Date:** 2026-11-29  
**Site:** https://www.playsports.online  
**Scope:** sitemap inventory, indexability, canonicals, titles/H1s, schema coverage, lab CWV, analytics/crawl instrumentation.  
**Method:** `node scripts/seo-baseline.mjs --all`, `node scripts/seo-guard.mjs`, Lighthouse 13.6 mobile runs (Chrome headless), live `robots.txt`/sitemap probes and `site_settings` reads.

---

## 1. Executive summary

- **5,967 unique URLs** discovered across **222 child sitemaps** (6,319 `<loc>` entries; 352 duplicates across sitemaps).
- **5,324 clean / 643 with at least one issue (10.8%)** on the pre-fix crawl.
- The biggest defect was **duplicate canonicals on every MLB, NBA, NHL and MLS child page**: the parent sport layout emitted a second canonical to the hub. All four sports were 100% affected.
- **Fixed on 2026-11-29:** removed the parent canonical from `mlb.tsx`, `nba.tsx`, `nhl.tsx`, `mls.tsx`; index routes keep their own canonical. Verified `/mlb/scores`, `/nba/standings`, `/nhl/teams`, `/mls/scores` now emit exactly one self-canonical.
- Remaining index hygiene: **multiple H1s (273)**, **duplicate titles (95)**, and whatever canonical issues remain after the post-fix rerun (full rerun running at the time of writing).
- **Lab performance is the biggest ranking risk:** Home Lighthouse performance 39, LCP ~15.1s; Cricket 31, LCP ~17.7s, TBT ~15.2s. SEO/accessibility/best-practices scores are otherwise strong.
- **Analytics is disabled** (`site_settings.analytics.enabled=false`; no GA4/GSC verification). GSC/Bing baseline export is an owner action.
- **Consent banner still says “AllSportsLive”**, not PlaySports — a trust/brand consistency issue to fix in the DB copy.
- **IndexNow key is configured**; `/sitemap-news.xml` has 36 URLs; `/premium` is disallowed in robots.

---

## 2. Crawl inventory

| Metric | Value |
|---|---|
| Sitemap index children | 222 |
| `<loc>` entries | 6,319 |
| Unique URLs | 5,967 |
| Duplicate `<loc>` entries | 352 |
| Sitemap fetch failures | 0 |
| Clean URLs | 5,324 |
| URLs with ≥1 issue | **643 (10.8%)** |

### 2.1 Issues (pre-fix crawl)

| Issue | Count |
|---|---|
| `canonical-other` | 535 |
| `duplicate-canonical` | 538 |
| `multiple-h1` | 273 |
| `duplicate-title` | 95 |
| `redirect` | 1 |
| `missing-canonical` | 0 |
| `missing-title` | 0 |
| `missing-description` | 0 |
| `noindex` | 0 |
| `soft-404` | 0 |
| `thin` (<120 words) | 0 |

> The `thin` counter counts all visible text, including nav/footer, so it is a weak signal. Phase 1 will use a data-row/content-specific threshold.

### 2.2 By page type (pre-fix)

| Type | URLs | With issues |
|---|---|---|
| Football | 5,088 | 104 |
| MLB | 227 | **227** |
| NBA | 115 | **115** |
| NHL | 108 | **108** |
| MLS | 88 | **88** |
| Cricket | 175 | 0 |
| News | 37 | 0 |
| Tournaments | 19 | 0 |
| Guides | 13 | 0 |
| Highlights | 82 | 0 |
| Live | 7 | 0 |
| Other/static | 7 | 1 (home false positive in old script) |

The MLB/NBA/NHL/MLS result is explained by the duplicate-canonical bug. Football’s 104 issues are mostly title/H1 duplication, not status or canonical.

---

## 3. Canonical fix (verified)

**Problem:** parent routes `src/routes/mlb.tsx`, `nba.tsx`, `nhl.tsx`, `mls.tsx` returned:

```ts
links: [{ rel: "canonical", href: canonical("/mlb") }]
```

TanStack merged that with every child route’s own canonical, producing two tags. Example before:

```html
<link rel="canonical" href="https://www.playsports.online/mlb"/>
<link rel="canonical" href="https://www.playsports.online/mlb/scores"/>
```

**Fix:** removed the `links` block from the four parent layouts. Index routes (`mlb.index.tsx`, `nba.index.tsx`, `nhl.index.tsx`, `mls.index.tsx`) already declare their own canonical.

**Verification after deploy:**

```
/mlb/scores      canonicals=1 -> /mlb/scores
/nba/standings   canonicals=1 -> /nba/standings
/nhl/teams       canonicals=1 -> /nhl/teams
/mls/scores      canonicals=1 -> /mls/scores
```

A full post-fix crawl was started to confirm no child lost its canonical.

---

## 4. Lab Core Web Vitals (Lighthouse 13.6, mobile)

Run date: 2026-11-29. Machine/network-dependent, not field p75. PSI API was quota-limited, so Lighthouse CLI with installed Chrome was used.

| Page | Perf | SEO | A11y | BP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | **39** | 100 | 93 | 100 | **15.1s** | 0.003 | **3.0s** |
| `/cricket` | **31** | 100 | 93 | 96 | **17.7s** | 0.034 | **15.2s** |
| `/football` | **53** | 100 | 88 | 100 | **12.4s** | 0.013 | 0.47s |
| `/news` | **67** | 100 | 96 | 100 | 6.1s | 0.000 | 0.25s |
| `/cricket/players/tom-latham` | **80** | 100 | 97 | 100 | 3.1s | 0.000 | 0.25s |

**Read:** SEO/technical markup is strong (SEO 100 on all five). Performance is the constraint: LCP is dominated by late hero/data rendering and JS execution; Cricket’s TBT (~15s) points to heavy client work. Field CrUX/GSC CWV is still needed.

---

## 5. Instrumentation state

| Surface | Current state | Action |
|---|---|---|
| Google Search Console | No verification meta / no API baseline | Owner: add domain property (DNS), submit sitemap, export 16 months |
| Bing Webmaster | IndexNow key configured | Owner: import from GSC, submit sitemap |
| GA4 / GTM | `analytics.enabled=false`, empty IDs | Owner: enable in Admin → Settings, add `G-...` |
| Consent banner | Enabled, copy says **“AllSportsLive”** | Fix to PlaySports; keep consent mode v2 |
| AdSense | `enabled=false`; client/slot/ads.txt configured | Launch after CWV + trust pages; consent first |
| IndexNow | Key + ping endpoint configured; `seo-health` OK | Keep daily/cron ping on publish |
| News sitemap | 36 URLs; current recaps age out after 4 days | Keep redirects; add evergreen recaps |
| Robots | Blocks `/admin`, `/auth`, `/mine`, `/premium`, `/api`, UTM/ref params | OK |
| Search results | Noindex verified by guard | Keep out of sitemap |
| Premium | `noindex, follow` added 2026-11-29; also robots-disallowed | Keep out of sitemap |

---

## 6. Phase 0 deliverables

- `scripts/seo-baseline.mjs` — full sitemap crawl, metadata/schema/issue extraction, CSV + summary JSON in `reports/`.
- `scripts/seo-guard.mjs` — robots/sitemap/key-page/canonical/news/health checks; exits non-zero on hard failures.
- `scripts/seo-pagespeed.mjs` — PageSpeed Insights baseline (quota-limited; Lighthouse used instead).
- `.github/workflows/seo.yml` — daily SEO guard against production.
- `package.json` scripts: `seo:baseline`, `seo:guard`, `seo:pagespeed`.
- `reports/` is gitignored; raw crawl and Lighthouse JSON stay local.
- Guard result: **0 failures**, 2 warnings (222 sitemap children; `/premium` not noindexed but robots-disallowed).

### Commands

```bash
bun run seo:baseline
bun run seo:guard
bun run seo:pagespeed
bun run audit:sitemap
bun run audit:static
```

---

## 7. Manual owner actions (GSC/Bing/GA4)

1. **GSC:** add `playsports.online` domain property; verify by DNS. Add `https://www.playsports.online/` URL-prefix property too if useful.
2. **GSC sitemaps:** submit `https://www.playsports.online/sitemap.xml`; check all 222 child sitemaps for “Success” vs “Unknown”.
3. **GSC baseline:** export Performance (16 months), Page indexing, Core Web Vitals, Crawl stats.
4. **Bing:** import GSC; submit sitemap; confirm IndexNow.
5. **GA4:** Admin → Settings → Analytics: enable, add `G-...`; keep consent mode.
6. **Consent copy:** replace “AllSportsLive” with “PlaySports” in `site_settings.consent.banner_text`.
7. **CrUX/CWV:** after 28 days, compare field p75 with the Lighthouse lab numbers above.

---

## 8. Phase 1 fixes shipped (2026-11-29)

1. **MLB player profiles un-nested.** `mlb.players.$slug.tsx` was nested under the leaders page, which had no `<Outlet>`; every `/mlb/players/<slug>` rendered the leaderboard and emitted the parent canonical. Renamed to `mlb.players_.$slug.tsx` (same pattern as `mlb.teams_.$slug.tsx`). Profiles now render the player H1 and a single self-canonical.
2. **One H1 per page.** Sport heroes (MLB/NBA/NHL/MLS) and the shared `CompetitionHero` now demote their title to a `<div>` on routes that render their own page H1. Fixed 273 duplicate-H1 pages across finals, championships, team/player history, records, news, Euro/Copa history and records.
3. **Duplicate titles fixed.** `buildCompetitionHead()` accepts a real `season` override; edition pages (`/football/<comp>/history/<year>`) and team-season pages now title the actual year instead of the current 2028 season (95 pages).
4. **No fake freshness.** Removed build-time `article:modified_time`, `og:updated_time`, `last-modified` from `leaf-head.ts` and `buildCompetitionHead()`. `LastUpdated` renders only with a real content timestamp; `freshnessMeta(updatedAt)` requires one.
5. **`/premium` noindexed** and still excluded from sitemaps.
6. **Copy bugs:** NHL hero now says “National Hockey League” (was “National Basketball Association”); MLS hero says “Major League Soccer”.
7. **Edition hero season:** `/football/euro/history/2024` now shows “UEFA European Championship 2024”, not 2028.

### Remaining Phase 1 queue

- [x] Full post-fix crawl: **5,970 / 5,970 URLs clean, 0 issues** (222 sitemaps, 0 failures).
- [x] Final crawl after the venue/trust cluster: **5,992 / 5,992 URLs clean, 0 issues** (224 sitemaps, 0 failures).
- [ ] Review 222 sitemap children; consolidate only if GSC shows all Success.
- [ ] Apply a real thin-content gate (data rows + unique prose), not raw word count.
- [ ] CWV: hero LCP, Cricket TBT, client data fetch, image sizes; measure before/after.
- [ ] World Cup 2026 cluster build (hub, 48 teams, groups, venues, fixtures).
- [ ] News: evergreen finals/classics; author/date schema; keep current recaps redirecting.
- [ ] GSC/Bing/GA4 baseline (owner account access required).
- [ ] Fix the consent banner copy in `site_settings.consent.banner_text` (still “AllSportsLive” in the live DB; code fallback already says PlaySports).

---

## 9. Phase 2 progress — Core Web Vitals (2026-11-29)

Two contained fixes removed most of the page weight:

1. **Emoji font replaced.** The site loaded Google’s Noto Color Emoji (2+ MB across many woff2 chunks) just to render flag emoji on Windows. Replaced with a self-hosted 78 KB `TwemojiCountryFlags.woff2` subset + unicode-range. No `fonts.googleapis.com` request remains; the font is cached `immutable` for a year.
2. **ESPN images resized server-side.** All ESPN team logos and player headshots now go through the ESPN combiner (`w=160&h=160`), cutting a 115 KB crest to ~7–20 KB. Applied at the API mapping layer (`src/lib/espn-image.ts`), so every list, card and hero benefits.

| Page | Perf | LCP | TBT | CLS | Total bytes |
|---|---|---|---|---|---|
| Home before | 39 | 15.1s | 3.0s | 0.003 | 2,941 KB |
| Home after font + image fix | 48 | 6.9s | 1.7s | 0.003 | 1,104 KB |
| Home after visible H1 + consent tweak | **70** | **2.14s** | **0.85s** | 0.003 | ~1,100 KB |
| Cricket before | 31 | 17.7s | 15.2s | 0.034 | 3,116 KB |
| Cricket after | **71** | **2.43s** | **0.80s** | 0.000 | ~937 KB |
| News | 83 | 1.38s | 0.59s | 0.000 | — |

The Home/Cricket LCP was the cookie-consent paragraph appearing after hydration — a large late block. Adding a real visible H1 to the compact hero (it was `sr-only`) and making the consent banner more compact moved LCP to the early-painted H1. **Home and Cricket now pass the LCP Core Web Vital in lab tests.**

### Deploy note

Vercel’s free upload quota can reject deploys after many file uploads. Use `npx vercel deploy --yes --archive=tgz` for routine deploys.

---

## 10. Phase 3 progress — trust and E-E-A-T (2026-11-29)

- **Editorial policy** (`/editorial-policy`): data sources, AI-assisted drafting and human review, independence, advertising/affiliate separation.
- **Corrections policy** (`/corrections`): how to report a wrong score/stat, verification steps, response times, what we will not change.
- Both pages are indexable, canonical, linked in the footer and listed in `sitemap-core.xml`.
- **News bylines:** every recap shows “By PlaySports Editorial” and real `article:modified_time` / `article:author` / `article:section` meta; the NewsArticle schema already carried the same author and dates.
- **SEO health:** `/api/public/seo-health` now returns `ok: true` when IndexNow can ping with the cron anon key, and exposes `autoPingReady`; a manual ping secret is optional.

---

## 11. GSC baseline — last 12 months (export 2026-11-29)

| Metric | Value |
|---|---|
| Clicks | 82 |
| Impressions | 19,548 |
| CTR | 0.42% |
| Queries / pages in export | 1,004 / 810 |
| Brand clicks / impressions | 8 / 152 |

- **July 2026 spike:** 76 clicks and 16,144 impressions in July (World Cup), then 0 clicks / 2,064 impressions in August and ~2 clicks/month since. Traffic is event-dependent.
- **Top opportunity:** `/guides/how-fifa-world-cup-knockouts-work` — 4,118 impressions, 7 clicks, position 11.1. Title/description rewritten to include “knockout stage” and “bracket”, plus an answer-first paragraph and internal links.
- **Team queries:** `/football/teams/egypt` — 792 impressions, 1 click, position 9.9 for “how many world cups has egypt played”. Descriptions now lead with the appearance count and years.
- **Devices:** mobile 59 clicks / 8,759 impressions (pos 9.7); desktop 21 / 10,614 (pos 40.4).
- **Countries:** India (21 clicks), UK (11), Canada (5), Bangladesh (4); US has 2,855 impressions but only 3 clicks.
- **Ceiling:** 82 clicks/year for 5,992 URLs means authority/link-building and evergreen content are the next constraint, not index coverage.

Full breakdown: `reports/gsc/gsc-analysis.md` (gitignored).

---

## 9. Phase 0 exit criteria

- [x] Full URL inventory captured.
- [x] Sitemap/robots/canonical guard automated.
- [x] Daily production guard workflow added.
- [x] Critical duplicate-canonical bug found and fixed.
- [x] Lab CWV baseline captured.
- [x] Phase 1 index hygiene: canonical, H1 and duplicate-title fixes shipped.
- [x] Full post-fix crawl: **5,970 / 5,970 clean, 0 issues**.
- [ ] GSC/Bing/GA4 baseline (owner account access required).

**Status:** Phase 0 baseline and guardrails shipped; Phase 1 index-hygiene fixes deployed and spot-verified. GSC/Bing/GA4 activation needs owner login.
