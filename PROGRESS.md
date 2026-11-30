# Progress

Updated: 2026-11-28 (session 2 — redesign pass + production deploy)

- Branch: `professional-overhaul` (deployed via Vercel CLI, not pushed to GitHub)
- Current phase: **redesign wave complete (21 / 22 mandatory screens)**
- Current screen: final verification / PREM-01 owner decision
- Screens done: **150 / 150 route screens** (audit/fix)
- Redesign done: **22 / 22 mandatory screens** (HOME-01, FB-22, FB-30, PLYR-02, MINE-01, PREM-01 + 17 cricket screens)
- Global items done: **10 / 10 (GLB-01–GLB-10)**
- Blocked: **0 screens**; PREM-01 pricing/checkout is an open owner decision (visual pass shipped, billing unchanged)
- Production: `www.playsports.online` — latest deployment promoted and verified (2026-11-28)
- Screens in progress: 0

## Completed

- Step 1 baseline: `HEALTH_BASELINE.md`.
- Step 2 inventory: `SCREEN_INVENTORY.md` (150 route screens + 10 global/overlay items).
- Step 3 foundation: typecheck 59→0, audit 66→6, PWA deploy script, security headers, shared states, clean search URLs, reduced motion, Prettier line-ending fix.
- Screens:
  1. HOME-01 Home dashboard
  2. CRK-04 Cricket hub
  3. CRK-19 Cricket scores
  4. CRK-01–CRK-26 Cricket module
  5. FB-01–FB-34 Football module
  6. LIVE-01/02, NEWS-01/02, SRCH-01, AUTH-01, ADMIN-01
  7. UTIL-01–UTIL-07
  8. MLB-01–MLB-17
  9. NBA-01–NBA-15
  10. NHL-01–NHL-15
  11. MLS-01–MLS-15
  12. GUIDE-01–04 (guides + highlights)
  13. XSPT-01–05 (archive, team, player, H2H, tournament leaderboard/stage)
  14. MINE-01, PLYR-01/02, PREM-01
- Global items: GLB-01 root layout/404/error shell, GLB-02 desktop header + sport switcher, GLB-03 mobile tab bar + More sheet, GLB-04 footer, GLB-05 breadcrumbs, GLB-06 search page/entry points, GLB-07 player sheets, GLB-08 auth shell, GLB-09 SSR 404/500 shell, GLB-10 PWA worker + manifest.

## Remaining owner/data items

- Premium price/checkout mismatch (owner decision); the page visuals are done.
- 6 remaining dependency advisories (semver-major); Home bundle ~745 KB.
- `/news` has no recaps because `match_recaps` has 0 rows.
- Pushing this branch to GitHub needs credentials for `shojbahmed330` (local git is authenticated as `shojibahmed24`, which gets 403).

## Deployed to production (2026-11-28)

- Vercel project: `allsportslive-878f2a0c` (production URL `https://www.playsports.online`).
- Latest deployment promoted and verified after the encoding repair; `www` serves the clean build.
- Live checks: `/` 200, `/football` 200, `/cricket` 200, `/players` 200, `/premium` 200, player profiles 200 (Devdutt Padikkal, KL Rahul, Pat Cummins), `/no-such-page` 404 branded, `/sw.js` 200 with `Service-Worker-Allowed: /`, manifest with `id` + `shortcuts`.
- Production HTML verified: no mojibake, correct em dashes, flag rendered as an image, no raw ESPN URL text.
- CLI auth: `shojbahmed330`; `.env.local` is gitignored and was not committed.

## News section (2026-11-28)

- `/news` was fully built but served an empty state because `match_recaps` had 0 rows.
- Added a protected generator at `POST/GET /api/public/news-generate` (header `x-news-secret`, env `NEWS_ADMIN_SECRET`). It generates one AI recap per call and upserts it, so it stays inside the serverless timeout.
- Free-tier provider returned HTTP 429 during the first seed run, so AI seeding is optional/deferred. `/news` no longer depends on it.
- Added `src/lib/news-auto.server.ts`: 20 deterministic, data-grounded recaps built from the same archive rows. `/news`, `/news/$slug`, RSS and `sitemap-news.xml` are populated without AI or DB writes; DB rows take precedence when they exist.
- Added `src/lib/news-live.server.ts`: recent completed matches from ESPN (top football leagues + current cricket series) appear as `current-...` recaps with direct match links, cached 10 minutes. Current results lead the page; archive recaps follow.
- Curated 20 seed matches: 8 notable World Cup group matches + 12 cricket finals/classics.
- Extracted the AI prompt + upsert into `src/lib/match-recaps.generate.server.ts`; the admin server functions use the same code.

## Final hardening

- 2026 leaderboard URL collision fixed: the stage route now serves known leaderboard slugs itself (empty state + all-time links) instead of letting them 404.
- Removed the unused `satori` dependency and ran `bun audit fix` (seroval). Advisories: 6 -> 3 (zod 3 build-time path, glob/minimatch dev tooling).
- Tested vendor `manualChunks`; it regressed the entry chunk to ~2.2 MB, so it was reverted. Entry stays ~587 KB raw (Vercel compresses it).
- Branch pushed: `origin/professional-overhaul`.

## P1 audit fixes (2026-11-28)

- Live player clean URLs now resolve for known name mismatches (`kannaur-lokesh` → athlete `422108`). Canonical is the clean URL when it resolves; otherwise it carries `?athlete=<id>` so it never points at a 404.
- Player profile TTFB cut from ~9 s to ~0.4–0.7 s: the loader fetches the bio only, career stats load client-side with a skeleton, and successful Statsguru tables persist in the existing `sports_data_cache` for 7 days (plus 24 h memory).
- `/news` now separates **Latest results** from **From the archive**; aged-out `current-...` URLs 307-redirect to `/news` instead of 404ing.
- Empty 2026 leaderboard pages are `noindex,follow` (no thin-content indexing).
- Long player names wrap instead of truncating on mobile.
- `NEWS_ADMIN_SECRET` rotated; the generator returns 401 without the new secret.

## Dependency + bundle pass (2026-11-28)

- Replaced `@tanstack/zod-adapter` (zod 3 peer) with `src/lib/zod-validator.ts` on zod 4; pinned `zod`, `minimatch` and `glob` via `package.json` overrides. `bun audit`: **0 vulnerabilities**. Vercel/npm compatibility fixed with `$zod`.
- `manualChunks` now splits react (178 KB), radix (106 KB) and icons (32 KB) from the entry; entry dropped from ~587 KB to **~401 KB** raw.
- Browser check found an open React #418 text hydration mismatch on `/` and `/cricket` (pages render); logged as BLK-HYDRATION-02.

## Hydration pass (2026-11-28)

- Added `LocalTime` + `useHydrated`; time/day labels no longer differ between SSR UTC and the viewer's zone. Gated the zone strip, count badges, status bar and cricket slate; removed the unawaited cricket prefetch that raced the dehydrated cache.
- `/` and `/cricket` browser consoles are clean after fixing the last `GameCard` time labels; BLK-HYDRATION-02 closed.

## Premium USDT checkout (2026-11-29)

- `/premium` now offers 1/3/6/12-month plans with a USDT **BEP20** payment card: admin-configured wallet, exact amount, transaction-hash submission and payment history.
- Admin → Monetize → **Crypto payments**: enable checkout, save the BEP20 wallet, review pending hashes on BscScan, approve/reject. Approval extends the user's membership from the current expiry.
- Added `supabase/migrations/20261128190000_crypto_payments.sql` (RLS, unique tx hash, admin review columns). The table is not live until that SQL is applied in the Supabase SQL editor.
- Price stays $3/month; no Google Play Billing.

## SEO Phase 0 — baseline and guardrails (2026-11-29)

- Added `scripts/seo-baseline.mjs` (full sitemap crawl + metadata/schema/issues CSV), `scripts/seo-guard.mjs` (robots/sitemap/key-page/canonical guard) and `scripts/seo-pagespeed.mjs`; npm scripts `seo:baseline`, `seo:guard`, `seo:pagespeed`; daily `.github/workflows/seo.yml`.
- Baseline: 222 sitemaps, 5,967 unique URLs, 643 with issues. Biggest defect: MLB/NBA/NHL/MLS child pages inherited a second hub canonical; removed the parent canonical and verified one self-canonical per child. Remaining: multiple-H1 (273), duplicate titles (95), real lastmod, sitemap review.
- Added `SEO_BASELINE.md` and Lighthouse lab baseline (Home perf 39/LCP 15.1s; Cricket 31/LCP 17.7s/TBT 15.2s). GSC/Bing/GA4 activation is an owner login action.

## SEO Phase 1 — index hygiene (2026-11-29)

- Fixed MLB player profiles (nested route rendered the leaderboard; renamed to mlb.players_. + slug, one self-canonical).
- One H1 per page: sport + competition heroes demote to a div where the page has its own H1 (273 pages fixed).
- Edition/team-season titles use the actual year (95 duplicate titles fixed).
- Removed build-time fake freshness meta; LastUpdated requires a real timestamp.
- /premium noindexed; fixed NHL/MLS hero league names and edition hero season.
- Deployed and spot-verified: 1 canonical + 1 H1 on all sampled pages.

## SEO Phase 2 - Core Web Vitals (2026-11-29)

- Replaced 2+ MB Noto Color Emoji webfont with a 78 KB self-hosted Twemoji flag subset; removed Google Fonts requests.
- ESPN logos/headshots resized through the ESPN combiner at 160 px at the API mapping layer (100-250 KB -> 7-27 KB).
- Lighthouse: Home perf 39->48, LCP 15.1s->6.9s, 2,941->1,104 KB; Cricket perf 31->52, LCP 17.7s->6.1s, TBT 15.2s->0.94s, 3,116->937 KB.
- Final Phase 1 crawl: 5,970/5,970 URLs clean, 0 issues.
- Routine Vercel deploys now use --archive=tgz to avoid the upload quota.

- Home hero now has a visible H1 and the cookie banner is compact; LCP moved to the early H1. Final lab: Home perf 70/LCP 2.14s, Cricket 71/2.43s, News 83/1.38s.

## SEO Phase 3 - trust and E-E-A-T (2026-11-29)

- Added /editorial-policy and /corrections (canonical, footer links, sitemap-core).
- News recaps show By PlaySports Editorial plus real article:modified_time/author/section meta.
- seo-health now returns ok:true when IndexNow auto-ping is ready (cron anon key); manual secret optional.

## SEO Phase 4 - World Cup 2026 venue cluster (2026-11-29)

- 16 venue detail pages at /football/venues/<slug> with StadiumOrArena JSON-LD, breadcrumbs, facts and related-venue links.
- Venues index links to details; football-venues sitemap category added (16 URLs).
- Un-nested venue detail route to avoid inheriting the index canonical/H1.
- OG images: replaced SVG og:image URLs with the 1200x630 og-default.png so social platforms render previews.
- Final crawl after venue + trust pages: 5,992/5,992 URLs clean, 0 issues, 224 sitemaps, 0 failures.

## GSC baseline + indexing (2026-11-29)

- GSC 12-month baseline: 82 clicks, 19,548 impressions, 0.42% CTR; July WC spike then a 98% drop.
- CTR fixes: knockout guide title/answer-first block; team descriptions lead with appearances; internal links from football hub and footer.
- IndexNow key file fixed (was 404) and engine fallback added; Yandex/Seznam accept, Bing still 403 (needs Bing Webmaster verification).

## Brand refresh (2026-11-29)

- New PlaySports logo + favicon set generated and rolled out to header, footer, error page, manifest, JSON-LD and OG image.

## Logo/footer + sitemap re-read (2026-11-29)

- Footer/header wordmark 'S' clipping fixed with gradient padding.
- Legal page renderer fixed for headings/lists.
- Sitemap 7-day edge cache + seo:warm script.
- Added /sitemap-index.xml and listed it in robots for a clean GSC submission.

## 2026 World Cup data complete (2026-11-30)

- 308 goals, 283 cards, 104 matches imported; Spain champion, Mbappé Golden Boot 10.
- All-time top scorers and team/player/campaign pages updated.
- 2026 feed pinned to season 2026; groups/scorers/knockout tabs verified live.
- Sitemap now 246 parts, all warmed with 0 failures.

## UX P0 pass (2026-11-30)

- Football hub defaults to 2026 archive (not 2030).
- Legal pages SSR default content; no loading flash.
- Consent banner shows PlaySports (legacy DB copy sanitised).
- 390px layout verified; no page overflow.
- crypto_payments table still missing (owner action).

- Quick tour no longer auto-opens; football LCP improved 5.6s -> 1.93s (perf 63).

## Search + caching (2026-11-30)

- Instant site-wide search with recent/popular searches and cricket/2026 coverage.
- CDN caching extended to teams, players, campaigns, news and trust pages; verified HIT.

- 2026 scorer assists supported when ESPN supplies them; scoreboard details usually omit the assist, so values may be empty.

- Added World Cup 2026 / 2026 Golden Boot internal links and updated the footer search copy.

## Per-page OG PNG (2026-11-30)

- Dynamic 1200x630 PNG OG cards via resvg-wasm + Inter; page-specific meta on player/team/comp/archive/match/venue pages.
- Verified Mbappé/Spain/World Cup cards; fallback to og-default.png on failure.

- Added share buttons to player, team and news pages (native share + clipboard fallback).

## 2026 appearance leaderboard (2026-11-30)

- Imported 1,039 player appearance rows (3,288 apps) from all 104 ESPN rosters.
- Added the top-10 appearances card to the 2026 records page.

## PWA + 2026 recap guide (2026-11-30)

- Install prompt (beforeinstallprompt, 30-day dismissal) and global offline ribbon.
- New evergreen guide /guides/fifa-world-cup-2026-recap; in sitemap-core and verified 200.

## Accessibility + crawl (2026-11-30)

- 6,551 URLs / 246 sitemaps / 0 issues.
- Home + Football a11y 97 (was 93/89); brand link named, chip scroller role fixed, contrast tokens improved.

- AdSense loader now requires explicit advertising consent before loading; no ads before a consent decision.

- Aligned Hub/timezone/Watch Live/Mine accessible names with visible labels; a11y stays 97.

## A11y 100 + consent-safe ads (2026-11-30)

- Home/Football a11y 100; contrast and label fixes using tokens.
- AdSense loader consent-gated (no script before opt-in).
- Consent banner verified as PlaySports in a fresh session.
