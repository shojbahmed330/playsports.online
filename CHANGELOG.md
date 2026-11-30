# Changelog

## SEO Phase 3 — trust and E-E-A-T (2026-11-29)

- Added `/editorial-policy` (sources, AI-assisted drafting and human review, independence, advertising) and `/corrections` (how to report a wrong score/stat, verification, response times). Both are indexable, canonical, in the footer and in `sitemap-core.xml`.
- News recaps now show **By PlaySports Editorial** and emit real `article:modified_time`, `article:author` and `article:section` meta alongside the existing NewsArticle schema.
- `/api/public/seo-health` now reports `ok: true` when IndexNow can ping via the cron anon key; `autoPingReady` is exposed and the manual ping secret is optional.

## SEO Phase 2 — Core Web Vitals (2026-11-29)

- Replaced Google’s Noto Color Emoji webfont (2+ MB of woff2 chunks) with a self-hosted 78 KB Twemoji flag subset (`unicode-range` limited to flags) served with a one-year immutable cache. No Google Fonts request remains.
- ESPN team logos and player headshots now use the ESPN combiner at 160 px (`src/lib/espn-image.ts`), cutting 100–250 KB PNGs to ~7–27 KB across every API mapper.
- Lab results: Home perf **39 → 48** (LCP 15.1s → 6.9s, bytes 2,941 → 1,104 KB); Cricket perf **31 → 52** (LCP 17.7s → 6.1s, TBT 15.2s → 0.94s, bytes 3,116 → 937 KB).
- Home hero now renders a real visible H1 (`sr-only` before) and the cookie banner is more compact, moving LCP off the late consent paragraph. Final lab: Home **perf 70 / LCP 2.14s / TBT 0.85s**, Cricket **71 / 2.43s / 0.80s**, News **83 / 1.38s**.
- Final post-fix crawl: **5,970 / 5,970 sitemap URLs clean, 0 issues** (222 sitemaps, 0 failures).
- After the venue/trust cluster: **5,992 / 5,992 URLs clean, 0 issues** (224 sitemaps, 0 failures).

## SEO Phase 1 — index hygiene (2026-11-29)

- **MLB player profiles fixed:** `mlb.players.$slug.tsx` was nested under the leaders page (no `<Outlet>`), so every profile rendered the leaderboard and inherited the parent canonical. Renamed to `mlb.players_.$slug.tsx`; profiles now render the player H1 and one self-canonical.
- **One H1 per page:** MLB/NBA/NHL/MLS heroes and the shared `CompetitionHero` demote their title to a `<div>` on routes with their own H1. Fixes 273 duplicate-H1 pages (finals, championships, team/player history, records, news, Euro/Copa pages).
- **Duplicate titles fixed:** `buildCompetitionHead()` accepts a season override; edition and team-season pages now title the actual year, not the current 2028 season (95 pages).
- **No fake freshness:** removed build-time `article:modified_time`, `og:updated_time`, `last-modified` from `leaf-head.ts` and `buildCompetitionHead()`; `LastUpdated` renders only with a real content timestamp.
- `/premium` is now `noindex, follow`; edition heroes show the edition year (e.g. Euro 2024); fixed NHL/MLS hero league-name copy.

## SEO Phase 0 — baseline and guardrails (2026-11-29)

- Added `scripts/seo-baseline.mjs`, `scripts/seo-guard.mjs`, `scripts/seo-pagespeed.mjs`, npm scripts and a daily SEO guard workflow.
- Baseline: 222 sitemaps, 5,967 unique URLs, 643 issues; fixed the critical duplicate canonical on all MLB/NBA/NHL/MLS child pages (parent layouts no longer emit a hub canonical; four child pages verified with exactly one self-canonical).
- Added `SEO_BASELINE.md` with issue counts, Lighthouse lab CWV and GSC/Bing/GA4 owner actions.
- Remaining Phase 1 (shipped in the next section): 273 multiple-H1 pages, 95 duplicate titles, real lastmod, sitemap consolidation review.

## Premium USDT BEP20 checkout (2026-11-29)

- `/premium` now supports 1/3/6/12-month plans paid in **USDT BEP20**: admin-configured wallet, exact USDT amount, transaction-hash submission and per-user payment history.
- Admin → Monetize → **Crypto payments**: enable checkout, save/change the BEP20 wallet, open each hash on BscScan, approve/reject. Approval extends `memberships.premium_until` (stacking from the current expiry).
- Added `supabase/migrations/20261128190000_crypto_payments.sql` with RLS (users see their own requests; admins see all), a unique tx-hash constraint and review fields. **Apply this SQL in the Supabase SQL editor before enabling checkout.**
- Premium stays $3/month; no Google Play Billing.

## News generator + final hardening (2026-11-28)

- Added protected `GET/POST /api/public/news-generate` (`x-news-secret` / `NEWS_ADMIN_SECRET`) to generate and upsert one recap per call; free-tier AI returned 429 during seeding, so it is optional.
- Added `src/lib/news-auto.server.ts`: 20 deterministic archive recaps (8 football + 12 cricket) keep `/news`, article pages, RSS and `sitemap-news.xml` populated with no AI/DB dependency; DB rows take precedence.
- Added `src/lib/news-live.server.ts`: recent completed ESPN matches (top five football leagues + current cricket series) are merged as `current-...` recaps with direct match links, cached for 10 minutes. `/news` now leads with current results, then archive recaps.
- Career stats: each Statsguru request now has its own 12 s timeout (client-side fill), profile loads first, successful tables persist in `sports_data_cache` for 7 days and memory for 24 h; one slow format no longer blanks the whole table.
- Live player clean URLs: known name mismatches get an alias (`kannaur-lokesh` → 422108); canonical uses the clean URL when it resolves, otherwise `?athlete=<id>`.
- `/news` splits Latest results from the archive; aged-out `current-...` URLs redirect to `/news`; empty 2026 leaderboards are `noindex,follow`; long player names wrap on mobile.
- Extracted the recap prompt/upsert into `src/lib/match-recaps.generate.server.ts`; admin server functions now share it.
- Fixed the `/tournaments/fifa-world-cup-2026/<leaderboard>` collision: known boards render inside the stage route instead of 404ing.
- Removed the unused `satori` dependency, replaced `@tanstack/zod-adapter` with a local zod 4 validator and pinned zod/minimatch/glob; `bun audit` is now **0**.
- Selective `manualChunks` splits react/radix/icons; entry is ~401 KB raw (was ~587 KB).
- Hydration: `LocalTime` + mount gates for count badges/zone strip/status bar/cricket slate; the last `GameCard` time labels were fixed. `/` and `/cricket` browser consoles are clean.

## Encoding repair and player-profile hardening (2026-11-28)

- Repaired UTF-8 → CP1252 mojibake across 48 source files and 3 docs (em dashes, middots, emoji, arrows) and removed stray BOMs; production HTML now has zero corrupted sequences.
- Added `tests/encoding.test.ts` so a future bulk rewrite cannot reintroduce mojibake.
- ESPN athlete fetch now rotates between two public hosts and retries 4×; transient 503s no longer produce a false 404, and failures show a friendly retry state instead of a raw "ESPN 503".
- Live player profiles render the flag URL as an image (it was printed as raw text) and keep the headshot fallback.
- `mine.tsx` / `players.tsx` lint fixes (`as never` casts, commented empty catch).

## HOME-01 Home dashboard

- Kept: compact now-first hero, live ticker, sport chips, cricket/football slates, sport doors, newsletter.
- Removed: mounted hero gate, unused effect, duplicate loading condition.
- Fixed: SSR now awaits hero feeds (`ensureQueryData`) so the hero/ticker/counts are in the HTML; feed failure shows `ErrorState` with Retry; live dot no longer causes a hydration attribute mismatch.
- Added: shared `SectionHeader`, token-based live colour, reduced-motion support.
- Deferred: JS chunk splitting and merging ForYou/Pulse/Live.

## CRK-04 Cricket hub

- Kept: hero, live pulse, international block, featured series, auto-discovered series, live/today/upcoming/results.
- Removed: local `Section` markup, hardcoded empty box, unused `now` field.
- Fixed: SSR slate (`ensureQueryData`), feed error + Retry, shared empty state, 44 px “See all” links, reduced-motion live dots.

## CRK-19 Cricket scores

- Fixed: SSR live tab, error retry, dead series links, hydration-safe local today, 44 px filters/date buttons, reduced motion.
- Added: shared empty state with Reset filters.
- Kept: tabs, date strip, series/format filters, grouped match cards, canonical.

## CRK-13 Cricket match detail

- Fixed: canonical keeps non-default `leagueId`; missing match no longer prints raw server errors; branded not-found; live score region announced; 44 px CTAs.
- Added: validated search via `zodValidator`, friendly retry state.
- Global: cleaned search URLs (`?leagueId=8043` instead of `%228043%22`) while accepting old links.

## CRK-21 Cricket series hub

- Fixed: curated series SSR, error/retry states, 44 px filters, reduced-motion dots, polling only when live.
- Added: shared loading/empty states; bilateral tours no longer dehydrate on SSR (hydration-safe).
- Kept: bilateral block, format/type filters, series cards, canonical.

## CRK-24 Cricket teams

- Fixed: team cards now open the team profile when one exists (series fallback otherwise), instead of always opening a series.
- Added: SSR team lists, all-error + partial-error states, shared empty state, labelled search, 44 px chips, reduced-motion skeleton.
- Kept: league filters, crests, dedupe across leagues.

## CRK-23 Cricket team profile

- Fixed: meaningless international “home ground” FAQ; bare error/not-found replaced with branded states and 44 px CTAs.
- Added: Explore links (history/rankings/series/players), OG image and Twitter tags.
- Kept: SSR profile, rankings/franchise facts, FAQ schema, related teams.

## CRK-16 Cricket rankings

- Fixed: removed `any` from the rankings data path; typed JSON shape.
- Added: honest bundled-snapshot date/source note, shared empty state, table caption/sticky header, `aria-pressed`, 44 px controls.
- Kept: category × format selectors, player links, ratings and trends.

## CRK-18 Cricket records

- Fixed: removed `any` from the records data path; added links from every record card to its full category page.
- Added: shared empty state with Clear filters, labelled search, 44 px chips, table captions, snapshot date.
- Kept: static records, player links, format filter.

## CRK-15 Cricket players

- Fixed: removed `any` from rankings data; explained that ratings are format-specific.
- Added: visible count, snapshot date, full-rankings link, shared empty state, labelled search, `aria-pressed`, 44 px chips.
- Kept: player search, role/format filters, cards and player links.

## CRK-14 Cricket player profile

- Fixed: country FAQ no longer prints “null”; bare error/not-found replaced; empty records explained.
- Added: OG/Twitter tags, Explore links, 44 px related links, table caption; player index now links to profiles.
- Kept: SSR records, athlete/FAQ schema, related players, cached AI FAQs.

## CRK-17 Cricket record category

- Fixed: player links/schema now use the real slug and only link when a profile exists (search fallback otherwise).
- Added: OG/Twitter tags, snapshot date, branded error/not-found, empty leaderboard state, 44 px related links.
- Kept: SSR leaderboard, FAQs, ItemList schema and other-record links.

## CRK-06 IPL hub

- Fixed: feed-error banner now has Retry; standings team names link to franchise pages.
- Added: reduced-motion hero ping.
- Kept: SSR overview/history/caps, live/upcoming/recent sections, standings preview, champions list.

## CRK-09 IPL scores

- Fixed: feed-error banner has Retry; local empty state replaced with the shared one and a “Show all matches” action; invalid match ids are skipped globally.
- Added: filtered/total count, labelled season select, `aria-pressed`, 44 px status chips.
- Kept: SSR season loader, URL filters, match grid.

## CRK-10 IPL standings

- Fixed: feed Retry; franchise links; labelled season picker; shared empty state.
- Added: season in subtitle, table caption and `scope`.
- Kept: SSR table, top-4 highlighting, NRR and form chips.

## CRK-12 IPL teams

- Fixed: branded error boundary with retry; shared empty state; focus-visible card ring; reduced-motion hover; accessible title history.
- Added: CollectionPage JSON-LD.
- Kept: SSR team directory, gradient cards, title-first sorting.

## CRK-07 IPL players

- Fixed: shared retry banner for leaderboard failures; branded error boundary; labelled 44 px season picker; season-aware sixes heading; shared empty state.
- Added: CollectionPage JSON-LD.
- Kept: SSR leaderboards, Orange/Purple cap cards with historical fallback, six-hitting table.

## CRK-08 IPL records

- Fixed: season-leader errors now show Retry; branded error boundary; labelled search/sort/metric/season controls; `aria-pressed` chips; shared empty states; reduced-motion cards; accessible record counts.
- Added: CollectionPage JSON-LD; neutral season badge.
- Kept: static all-time record book, search/filter/sort, live leaderboard panel.

## CRK-11 IPL team profile

- Fixed: squad errors show Retry; branded error boundary and shared not-found state; associated season label; 44 px season/tab controls; `aria-pressed` tabs; shared empty states; reduced-motion hero/squad; accessible trophy counts.
- Added: OG/Twitter meta.
- Kept: hero, captain timeline, squad grid, fixtures, H2H and titles tabs.

## CRK-05 IPL history

- Fixed: bracket errors show Retry; branded error boundary; shared empty states; labelled filters; `aria-pressed` era chips; accordion `aria-expanded`/`aria-controls`; sr-only auction-bar data; removed discarded filter write; no in-place year sort; reduced-motion Hall cards; real auction count.
- Added: CollectionPage JSON-LD.
- Kept: season cards, Hall of Champions, auction trend/headlines and playoff brackets.

## CRK-20 cricket series detail

- Fixed: query failures now show a retryable shared error state; branded route error/not-found states; shared empty state; standings caption/`scope`; `h2` section titles; reduced-motion live pulse; hidden decorative emoji/icon.
- Kept: hero, live/upcoming/results grids, derived standings and SportNav live count.

## CRK-25 cricket tournament profile

- Fixed: shared retryable error and not-found states; table caption/`scope`; player links now use the shared `slugify`; `main-content` id; 44 px CTA/related links; shared empty state for missing champions.
- Added: OG site name and Twitter meta.
- Kept: champions/top runs/wickets, FAQs, related tournaments and JSON-LD.

## CRK-26 tournaments index

- Fixed: shared empty state; `main-content` id; focus-visible cards; `h3` card titles.
- Kept: grouped tournament hub and JSON-LD.

## CRK-02 cricket highlights index

- Fixed: shared empty state; `main-content` id; focus-visible cards; `h3` titles; human-readable dates.
- Kept: tournament-grouped highlight cards and JSON-LD.

## Global

- Fixed: removed duplicate `id="main-content"` from 24 page/component roots; the `__root` wrapper is now the single skip-link target.
- Fixed: football now renders `SportNav` once from the `/football` layout, so every football child route (campaigns, countries, top-scorers, venues, players, matches) has site navigation without duplicate headers.

## CRK-01 cricket highlight detail

- Fixed: shared retryable error and not-found states; `main-content` id; 44 px links; focus rings; hidden breadcrumb separators; human-readable dates; removed unused `itemList`.
- Added: OG site name/Twitter meta; privacy-enhanced `youtube-nocookie.com` embed.
- Kept: video/FAQ/breadcrumb JSON-LD, recap card, team profiles, related highlights.

## CRK-22 cricket team history

- Fixed: missing site header and cricket sub-nav; content now uses a padded max-width `main`; shared not-found/empty/error states; 44 px links; foreground/muted tokens instead of hardcoded white.
- Added: OG site name/Twitter meta.
- Kept: trophy/runner-up lists, related teams and JSON-LD.

## CRK-03 cricket history

- Fixed: champions list is now a real table with caption/`scope`; empty-data guard and empty states; `aria-pressed` 44 px tournament selector; hidden decorative icons; 44 px footer link.
- Kept: tournament switch, hero summary, leaderboards and JSON-LD.

## FB-19 / FB-32 football programmatic hubs

- Fixed: labelled 44 px filters (campaigns), focus-visible cards, hidden breadcrumb separators, shared empty states.
- Added: OG site name/Twitter meta and CollectionPage/itemList JSON-LD.
- Kept: year/team filtering and all-time featured card.

## FB-21 / FB-28 football directories

- Fixed: labelled breadcrumbs, hidden separators, focus-visible cards, shared empty states; 44 px A–Z letter/player targets; sticky rail offset below nav; truthful country meta copy.
- Added: OG site name/Twitter meta and CollectionPage/itemList JSON-LD.
- Kept: nation ranking and A–Z grouping.

## FB-34 football venues

- Fixed: stale future-tense copy after the 2026 tournament; labelled breadcrumb; hidden separators/icons/flags; 44 px related links; reduced-motion cards; shared empty state.
- Kept: 16-stadium country grouping, metadata and JSON-LD.

## FB-33 football tournament year

- Fixed: shared retryable error and not-found states; labelled breadcrumb; hidden separators/emoji/flags; 44 px scorer/year links.
- Added: OG site name/Twitter meta.
- Kept: podium, stats, awards, top scorers and JSON-LD.

## FB-31 football top scorers year

- Fixed: table caption/scopes; shared retryable error/not-found states; empty scorer row; labelled breadcrumb; hidden separators; 44 px player/team/year links.
- Added: OG site name/Twitter meta.
- Kept: year/all-time modes, FAQ JSON-LD and year nav.

## FB-09 / FB-10 / FB-14 football competition pages

- Fixed: shared retryable error, not-found and empty states; 44 px back/edition links with focus rings; reduced-motion spinner.
- Kept: record categories, decade roll-ups, standings/Copa fallbacks and competition head.

## FB-11 / FB-13 football records + seasons alias

- Fixed: Euro/Copa records now use `playsports.online` canonicals (old `allsportslive.lovable.app` URLs removed); added site name/Twitter/breadcrumb JSON-LD; shared error/not-found states; focus-visible cards, hidden icons and reduced motion.
- Verified: `/seasons/:year` alias returns 307 to canonical `/history/:year`.

## FB-17 football competition teams

- Fixed: Euro teams canonical now `playsports.online`; shared retryable error/empty states; hidden reduced-motion spinner; focus-visible/reduced-motion cards; breadcrumb JSON-LD and site/Twitter meta.
- Kept: club/nation directory and Euro teams page.

## FB-04 football competition history

- Fixed: Euro/Copa history canonical and item URLs now use `playsports.online`; shared error/not-found/empty states; 44 px links, hidden icons, focus rings, reduced motion; site/Twitter/breadcrumb JSON-LD.
- Kept: Euro/Copa history experiences and generic decade/edition history.

## FB-05 football competition overview

- Fixed: hydration mismatch risk from server-formatted local kickoff time (now mount-gated); scoreboard errors show a retry and no longer masquerade as off-season; shared not-found/error states; focus-visible quick links; hidden arrow icons.
- Kept: hero/countdown, facts, honours, scorers, news, H2H and archive widgets.

## FB-01 football competition fixtures

- Fixed: primary scoreboard failure now shows a retryable error instead of a false “no fixtures”; Euro zero-game empty state; shared not-found/error boundaries; hidden reduced-motion spinner/skeleton.
- Logged: up-to-181-request tournament date scan as a known perf follow-up in `DECISIONS.md`.
- Kept: Euro/Copa roadmaps, calendar strip and month groups.

## FB-12 football competition scores

- Fixed: local kickoff label and generic date heading mount-gated; query/payload errors now show a retryable ErrorState; shared not-found/error boundaries; reduced-motion skeleton.
- Logged: shared `DateScrubber` locale/UTC hydration risk in `BLOCKERS.md`.
- Kept: Euro/Copa heroes, ticker, date scrubber, jump bar and recap.

## FB-08 football competition players

- Fixed: Euro players canonical now `playsports.online`; shared retryable error/empty states; hidden reduced-motion spinner; focus-visible/reduced-motion leader rows; site/Twitter/breadcrumb JSON-LD.
- Kept: leader categories and Euro players page.

## FB-15 football competition team page

- Fixed: next-fixture local date mount-gated; query/payload errors retryable; shared not-found/empty/error states; 44 px nav/related links, focus rings, reduced-motion spinner.
- Kept: record/standing/venue, next fixture and cross-links.

## FB-16 football team season

- Fixed: match dates mount-gated; feed errors retryable; shared empty/error/not-found states; 44 px H2H/back links, focus rings, reduced-motion spinner; removed duplicate season label from the title.
- Kept: season summary and match list.

## FB-06 football competition match

- Fixed: kickoff time mount-gated; feed errors retryable; shared empty/error/not-found states; hidden/reduced-motion spinner and icons; 44 px back/H2H links.
- Kept: scoreboard, goals, officials and H2H link.

## FB-07 football competition player

- Fixed: feed errors retryable; shared empty/error/not-found states; hidden reduced-motion spinner; 44 px back/team links.
- Kept: profile, team link, stats and career block.

## FB-02 football head-to-head

- Fixed: match dates mount-gated; feed errors retryable; shared empty/error/not-found states; hidden icons, reduced-motion spinner, 44 px links.
- Kept: win/draw summary and completed meetings list.

## FB-03 football history year

- Fixed: shared error/not-found/empty states; hidden stat icons; 44 px links; removed duplicate season label from the head title.
- Kept: edition recap, awards, squad and notable moments.

## FB-25 football mine

- Fixed: feed errors retryable; shared empty/error states and removed the local component; page header no longer sticky under the shared nav; hidden icons, reduced-motion spinner/cards, 44 px controls, focus rings; removed `any` search updater.
- Kept: starred-team live/upcoming/recent feed and reminders.

## FB-18 football campaign detail

- Fixed: shared error/not-found/empty states; empty match-results state; labelled breadcrumb; hidden separators; 44 px links/focus rings; human-readable dates; OG site name/Twitter meta.
- Kept: campaign stats, match results, top scorers and related links.

## FB-20 country World Cup year

- Fixed: shared error/not-found/empty states; labelled breadcrumb; hidden flag/separators; 44 px links; OG site name/Twitter meta.
- Kept: campaign summary, results and scorers.

## FB-24 football match recap slug

- Fixed: shared error/not-found states with retry; labelled breadcrumb; hidden separators; human dates; 44 px links/focus rings; privacy-enhanced YouTube; OG site name/Twitter meta.
- Kept: score, highlights, recap, FAQs and related matches.

## FB-29 football records category

- Fixed: shared error/not-found/empty states; zero-match goals-per-game guard; shared card surface; labelled breadcrumb; hidden separators; table caption/`scope`; 44 px links/focus rings; OG site name/Twitter meta.
- Kept: all-time scorers, iconic records, 2026 live totals and tournament totals.

## FB-26 football player profile

- Fixed: shared error/not-found/empty states; removed permanent live pulse and redundant “Live” badge; removed stale “currently active” copy; breadcrumb separators hidden; sr-only card labels; 44 px team/related links and focus rings; OG site name/Twitter meta.
- Kept: hero stat strip, tournament breakdown, about copy, FAQs and related links.

## FB-22 football hub

- Fixed: archive query error state with retry; route error boundary; shared empty states; loading announced; favourites/tab/collapse accessible names and states; non-interactive click wrappers removed; route-owned `gray-*` replaced with tokens; unused imports removed; OG site name.
- Kept: 2026 live/group/knockout/scorers views, archive groups and symmetric bracket, match modal, coachmark and favourites picker.

## FB-27 football player World Cup year

- Fixed: shared error/not-found/empty states; empty-history desc guard; labelled breadcrumbs; hidden separators/flag/medal; table caption/`scope`; 44 px links/focus rings; shared card surface; OG site name/Twitter meta.
- Kept: per-year stat strip, tournament context and career goals/cards table aliases.

## FB-30 football team profile

- Fixed: shared error/not-found/empty states; raw ISO dates replaced with UTC-formatted dates; labelled breadcrumb; hidden separators/flag; sr-only win/draw/loss labels; 44 px links/focus rings; OG site name/Twitter meta.
- Kept: team-colour hero, stat pills, top scorers, recent matches, appearances and team directory.

## FB-23 football match centre

- Fixed: shared error/empty states; invalid-id state; query retry; route error boundary; route-owned black/gray/white classes replaced with tokens; loading announced; decorative icons hidden; watch disclosure `aria-controls`; 44 px back button and focus rings; OG site name.
- Kept: live match centre, highlights, probability/momentum, venue/form/H2H, officials, watch panel, predictions, comments and FAQs.

## LIVE-01 / LIVE-02 live hubs

- Fixed: unknown sport now returns a real 404 with a shared empty state; honest hub copy; labelled breadcrumbs; hidden separators; 44 px links/CTAs; shared card surface; OG site name/Twitter meta.
- Kept: per-sport routing and the cross-sport live index.

## NEWS-01 / NEWS-02 news module

- Fixed: shared error/not-found/empty states; RSS/empty actions 44 px; decorative icons hidden; cards and links focus rings; computed reading time; headline alt text; `bg-muted` badge; OG site name.
- Kept: recap listing, RSS feed, article metadata, key moments, match link and related recaps.

## SRCH-01 search

- Fixed: shared initial/no-results states; labelled input and submit button; token header/input; hidden flags; 44 px controls/focus rings; World Cup scope copy; consistent result-kind labels; OG site name.
- Kept: fuzzy country/player/tournament search, year shortcut and capped result list.

## AUTH-01 admin sign in

- Fixed: session-check loading state; inline `role="alert"` error with `aria-invalid`/`aria-describedby`; busy label; hidden icons; 44 px controls/focus rings; primary token button; OG site name.
- Kept: email/password sign-in, success toast and admin redirect.

## ADMIN-01 admin console

- Fixed: route error boundary; announced auth check; match-query retry plus shared loading/empty/error states; labels/`aria-pressed`; 44 px buttons/inputs; focus rings; hidden icons/flags; remaining `gray-*` replaced with tokens; OG site name.
- Kept: role gate, sidebar sections, seeding, monetisation/SEO cards and per-match video save flow.

## UTIL-01–07 utility pages

- Fixed: `LegalLayout` empty/loading states, labelled breadcrumb, hidden slash, 44 px Home link, static status dot; contact inline error/success, field names/autocomplete, token controls; cookie consent button; unsubscribe status/retry states.
- Kept: DB-backed legal copy with static defaults, contact delivery and token unsubscribe.

## MLB hub, scores, standings, news, teams

- Fixed: MLB layout canonical/OG/Twitter meta; scoreboard/standings/news/teams query errors with retry; shared empty states; 44 px filter/search/section links and focus rings; `aria-pressed` filters; hidden icons/pulse dots; token text in the hub.

## MLB remaining screens

- Fixed: shared error/not-found/empty states across champions, history, postseason, records, team history, World Series year, game centre, player/leaders pages; table captions/`scope`; 44 px links/controls/focus rings; `aria-pressed` toggles; `noindex` for missing entities; OG site name/Twitter meta; token surfaces.
- Kept: all MLB content, brackets, honors, leaderboards and game tabs.

## NBA module

- Fixed: layout canonical/OG/Twitter; scoreboard, standings, leaders and news query errors with retry; shared empty states; 44 px filters/search/tabs/links; `aria-pressed` toggles; hidden icons/pulse dots; table captions/`scope`; `noindex` for missing players/teams/games/editions; token surfaces across hub, scores, teams, player and history pages.
- Kept: all NBA hubs, standings, leaders, news, game centre, player/team profiles and Finals history.

## NHL module

- Fixed: layout canonical/OG/Twitter; scoreboard, standings, leaders and news query errors with retry; shared empty states; 44 px filters/tabs/links; `aria-pressed` toggles; hidden icons/pulse dots; table captions/`scope`; `noindex` for missing players/teams/games/editions; token surfaces across hub, scores, teams, player and history pages.
- Kept: all NHL hubs, standings, leaders, news, game centre, player/team profiles and Stanley Cup history.

## GLB-01–GLB-10 Global shell

- Fixed: global header (GLB-02) now mounts once in the root for every route that has no section layout, so `/search`, `/guides`, `/highlights`, `/players`, `/mine`, `/premium`, `/live`, `/archive`, `/team`, `/player`, `/vs` and `/tournaments` no longer ship without desktop navigation.
- Fixed: exactly one breadcrumb per page — shared trail only where the route does not render its own; dynamic segments are no longer linked to guessed paths that 404.
- Fixed: 404/500 shells. Root cause of the plain-text "Not Found" was the IndexNow route `$key[.]txt.tsx` (invalid param name → matched every single-segment URL); it now returns a branded 404 page for non-`.txt` requests. React 404 gained a search action and section links; SSR 500 responses send `no-store` + `X-Robots-Tag: noindex`; both static pages use the dark palette with 44 px actions.
- Fixed: footer search input had a duplicate `id="site-search"`; renamed to `footer-site-search` and wired its label.
- Fixed: search page now offers popular queries and a recovery action on zero results; result count is announced.
- Fixed: PWA manifest gained `id`, `lang`, `dir` and four shortcuts; navigation caching and the SW `navigateFallback` denylist now exclude `/admin`, `/auth`, `/mine`.
- A11y/tokens: 44 px targets across header, footer, breadcrumbs, mobile tab bar and player sheets; focus rings; `aria-hidden` icons; `motion-reduce` on pulses/spinners/slide-ins; player sheet roles/Escape/scroll lock; mobile submenu backdrop is a labelled button and Escape closes it.
- Fixed: mobile "Scorers" tab no longer lights up on `/football`; "More" menu covers news/guides/highlights/premium and cricket uses a trophy icon.

## MLS, guides, cross-sport and premium screens

- Fixed: shared error/empty/not-found states across MLS, guides/highlights, archive/team/player/H2H, tournament leaderboards/stages, players hub and premium; 44 px links/tabs/controls; `aria-pressed` toggles; UTC dates; privacy-enhanced highlight embeds; `noindex` for missing entities; OG site name/Twitter meta; token surfaces; announced loading.
- Kept: all MLS content, guides, highlights, personal feed, player stats, tournament pages and premium plans.

## Cricket, players and remaining redesign screens

- Tokenised every cricket and IPL file (51 files, palette → 0) plus FB-30 football team and MINE-01; guard test now scans the whole cricket module dynamically.
- Cricket player links are now real SEO URLs (`/cricket/players/<name>`) resolved through the historical registry or ESPN, with athlete-id fast path from scorecards; the old loading sheet got a timeout, retry and "Open full profile" link.
- Extracted the players hub tabs into `components/players/PlayersTabs.tsx` (route 930 → 504 lines).
- Premium page (PREM-01) got the token/type-scale pass and joined the design-system guard; pricing/checkout untouched.
- `fetchCricketPlayer` now retries ESPN 5xx/429 up to three times, so intermittent 503s no longer turn real player pages into 404s; transient failures render a retryable error instead of not-found.
- Fixed `DateScrubber` hydration (mount gate + UTC formatting).
- Production deployed and verified: `/`, `/cricket`, `/cricket/ipl`, `/players`, `/mine`, `/football/teams/argentina`, 404 shell, `/sw.js`, manifest.

## Foundation

- Added overhaul documentation: `PROJECT_NOTES.md`, `HEALTH_BASELINE.md`, `SCREEN_INVENTORY.md`, `DESIGN_SYSTEM.md`, `PROGRESS.md`, `DECISIONS.md`, `BLOCKERS.md`, `SECURITY_FINDINGS.md`.
- Baseline: build pass, 24/24 tests pass, typecheck 59 errors, lint 84k problems, 66 dependency vulnerabilities.
- Fixed typecheck to **0 errors** (unknown error values, search param casts, typed dynamic links, root error boundary).
- Added Prettier `endOfLine: auto` to stop CRLF false positives.
- `bun audit fix`: 66 → 6 vulnerabilities (3 critical → 0 critical).
- Fixed PWA deploy: `scripts/postbuild-pwa.mjs` copies `sw.js`/workbox into Nitro output; `bun run build` runs it.
- Added security headers and SW cache headers in `vercel.json`.
- Added shared states `EmptyState`, `ErrorState`, `LoadingState`, `SectionHeader`, `InlineSpinner` in `src/components/ui/state.tsx`.
- Added `errorMessage()` helper + tests; tests now 27/27.
- Fixed a rules-of-hooks violation on the cross-sport team page.

## SEO Phase 4 — World Cup 2026 venue cluster (2026-11-29)

- Added 16 indexable venue pages at /football/venues/<slug> (MetLife, Azteca, BMO Field, etc.) with stadium facts, 2026 role, related venues, breadcrumbs and StadiumOrArena JSON-LD.
- Venues index cards now link to each detail page; the new ootball-venues sitemap category lists all 16 URLs.
- Fixed the nested-route trap (parent venues page had no Outlet): detail routes are un-nested via ootball.venues_. + slug, so each page gets its own H1 and one self-canonical.

- Social cards: page-specific og:image/	witter:image now use the 1200x630 PNG og-default.png instead of SVG, which major platforms do not render. Competition, archive, match, player, team and H2H pages are covered.

## SEO GSC baseline + indexing fixes (2026-11-29)

- Added the 12-month GSC baseline (82 clicks / 19,548 impressions / 0.42% CTR) to SEO_BASELINE; full breakdown in reports/gsc/gsc-analysis.md.
- Rewrote the knockout guide title/description to target 'knockout stage' and 'bracket', added an answer-first quick-answer block and internal links to the 2026 bracket.
- Team descriptions now lead with World Cup appearance count and years (e.g. Egypt: 3 World Cups, 1934/1990/2018).
- Added SSR internal links: football hub now links to guides, host venues and all-time records; footer links to Guides and 2026 Venues.
- Fixed the IndexNow key file (was 404) with a static key file and path-derived verification; IndexNow now accepts Yandex (200) and Seznam (200) even though Bing returns 403 for this site. Per-engine status is reported.
- Priority URL list for GSC URL Inspection: reports/gsc/priority-urls.txt.

## Brand refresh — new logo and favicon (2026-11-29)

- New PlaySports mark: navy rounded badge, gold play triangle, cyan swoosh and motion lines. Source at public/logo-mark.svg.
- Regenerated icon-512.png, icon-192.png, pple-touch-icon.png, logo-64.png, avicon-32.png, avicon-16.png and the 1200x630 og-default.png social card.
- Header uses the badge + gradient wordmark ('Scores · Stats · History'); footer, error page and JSON-LD publisher logo updated; favicon links include 16/32/192/512 and apple touch; manifest theme colour is now #070d1b.
- Dynamic OG SVG fallback rebranded from AllSportsLive/AS to PlaySports/PS.

## Logo/footer polish + sitemap re-read path (2026-11-29)

- Fixed the footer wordmark's clipped final 'S' by extending the gradient background (pr-1) on the italic uppercase wordmark; same guard on the header and error page.
- Rewrote LegalLayout's markdown renderer to be line-based so headings and lists render correctly without requiring blank lines (editorial/corrections/about pages).
- Sitemap parts now cache for 7 days at the edge; added un run seo:warm to pre-warm all 224 parts after every deploy.
- Added a clean sitemap index URL /sitemap-index.xml (identical content) for GSC, since Google cached a 'Couldn't fetch' error against /sitemap.xml; robots.txt lists both.
- GSC status is stale (last read Oct 30); resubmitting the new index path gives Google a URL without failed-fetch history.

## 2026 World Cup data complete (2026-11-30)

- Added the completed 2026 tournament dataset from ESPN: **308 goals** (14 own goals, 16 penalties), **283 cards** (268 yellow, 15 red) and all **104 matches** (group stage through the final).
- 2026 results: **Spain beat Argentina 1–0** in the final; England beat France 6–4 for third. **Kylian Mbappé** won the Golden Boot with **10 goals**.
- All-time top scorers now: Mbappé 22, Messi 21, Klose 16, Ronaldo 15, Müller/Kane 14. Updated the World Cup overview card, all-time records page, player/team/campaign/archive pages, wc_tournaments, wc_records, competition-records (Spain now 2 titles) and the champions registry.
- Fixed the 2026 feed: wc2026.functions is pinned to season 2026 (the old liveWcYear() returned 2030 after July), ESPN gets dates=2026 (long date ranges return HTTP 400), and the 2026 tabs use the 2026 views even when 2030 is the next tournament.
- Verified: 2026 Golden Boot list (Mbappé 10, Messi 8, Haaland/Bellingham 7), Group A–L tables, full Round of 32 bracket, 104-match archive, 308-goal records page.

## UX P0 pass (2026-11-30)

- /football now defaults to the most recently completed World Cup (2026) instead of the next future edition (2030); live tournaments still win.
- Legal pages (about, privacy, terms, cookies, disclaimer) render their default content server-side; the 'Loading…' flash is gone.
- Consent banner sanitises the legacy 'AllSportsLive' copy to PlaySports at render time (DB copy still needs updating).
- Verified no page-level horizontal overflow at 390px; tickers/subnavs are intentional horizontal scroll rails.
- crypto_payments is still absent from the live DB (PGRST205); premium checkout remains blocked on the owner applying the migration.

## Football LCP fix — tour no longer auto-opens (2026-11-30)

- The first-visit quick tour auto-opened after 600 ms as a full-screen modal; Lighthouse picked it as the LCP element (5.6s). It is now opt-in via the existing 'Replay tour' button.
- Football lab result: perf **63**, LCP **1.93s** (was 5.6s), FCP 1.93s, CLS 0.031. The LCP is now the early-painted 'FIFA World Cup 2026' H1.
- First-time visitors see the content immediately; the tour remains available on demand.

## Site-wide instant search + page caching (2026-11-30)

- Rebuilt /search as an instant, client-side index across football teams/players, World Cups, competitions, guides, 2026 venues, cricket teams/players/series and all sport hubs. Results update as you type, with recent searches (localStorage), clear button, popular searches and noindex retained.
- Search index lives in src/lib/search-index.ts; the page only loads data when opened.
- Extended CDN route caching to team, player, player-year, campaign, country-year, news and trust pages; verified x-vercel-cache: MISS -> HIT on team/player/about pages.
- Fixed the search scoring bug that let every static page match a query via the +4 page boost.

## 2026 scorer assists support (2026-11-30)

- Wc2026PlayerEvent/getWc2026TopScorers now carry an optional assist when the provider includes the second participant; the Golden Boot panel shows 'N assists' when present. ESPN's scoreboard details usually omit assists, so the value may stay empty unless the summary feed is used.

## Internal links + search discovery polish (2026-11-30)

- Football hub internal links now include World Cup 2026 and the 2026 Golden Boot records page.
- Footer search placeholder now reflects the site-wide search (teams, players, competitions, guides, venues).

## Per-page OG PNG cards (2026-11-30)

- Added /og/{type}/{slug}.png using @resvg/resvg-wasm + self-hosted Inter woff2 fonts; the SVG renderer is shared with the .svg preview route.
- Player, team, H2H, archive, match, competition and venue pages now emit page-specific 1200x630 PNG og:image and 	witter:image; campaign and player-year pages use the same card. JSON-LD's default event image is PNG too.
- The resvg wasm (2.4 MB) is served from /og/resvg.wasm with immutable caching; only social/crawler requests fetch it. If rendering fails, the route redirects to og-default.png.
- Verified live: Mbappé player card, Spain team card, World Cup competition card; meta tags point at the PNG endpoints.

## Share buttons on player/team/news pages (2026-11-30)

- Player, team and news pages now expose the native share sheet (with clipboard fallback) using the same component as match pages; combined with the new per-page PNG OG cards, shared links preview correctly.
- ShareButton is now a proper type=button control with a neutral accessible title.

## 2026 appearance leaderboard (2026-11-30)

- Generated src/data/wc_2026_appearances.json from all 104 ESPN match rosters: 1,039 players, 3,288 appearances, with starts and positions.
- Added a server-rendered 'Most appearances · 2026' card to /football/records/2026-tournament (top 10, apps + starts).
- Data includes substitutes and extra time; players are deduplicated by ESPN id.

## PWA install prompt, offline ribbon + 2026 recap guide (2026-11-30)

- Added a compact PWA install banner (only after eforeinstallprompt, 30-day dismissal, hidden in standalone mode and on admin/auth/premium/mine).
- Wired the existing offline ribbon globally so every route shows the offline state when the network drops.
- Added the evergreen guide /guides/fifa-world-cup-2026-recap: final, semifinals, third-place match, Golden Boot, tournament numbers, hat-tricks and internal links. Added to the guide index and sitemap-core.
- Verified the recap page returns 200 with the expected title and is present in sitemap-core.xml.

## Accessibility pass + full crawl (2026-11-30)

- Full sitemap crawl: **6,551 URLs / 246 sitemaps, 0 issues**, 0 failures. Includes the 2026 recap guide and all new 2026 player/team/campaign pages.
- Accessibility (Lighthouse mobile): Home and Football **93 → 97**.
- Brand link now has an explicit accessible name; football chip scroller uses role=group instead of an incomplete tablist; footer/nav 	ext-gray-500 and low-opacity white text moved to the theme's muted/readable tokens.
- Remaining contrast findings are mostly tertiary metadata; no structural a11y failures remain on the audited pages.

- All-time appearances record updated: Lionel Messi now 34 matches across six tournaments (2006–2026), ahead of Matthäus (25), Klose (24), Maldini (23) and Maradona (21).

- Team pages with 2026 history now link directly to their 2026 campaign page (share button alongside).

## AdSense consent gate (2026-11-30)

- AdSense now loads only when the user has explicitly accepted advertising consent; the previous behaviour loaded the ad script before a decision. A rejection keeps ads off. Analytics was already consent-gated.
- This is required before enabling AdSense (currently disabled in site_settings).

- Accessibility follow-up: Hub, timezone, Watch Live and Mine controls now expose accessible names that include their visible labels; football a11y label mismatches reduced from 6 to 3 (Home/Football remain 97).

## Accessibility 100 + consent-safe ads (2026-11-30)

- Home and Football Lighthouse accessibility now **100** (was 93/89 at the start of the pass). Fixed brand/tab landmark names, label-content mismatches, low-contrast gray text and the Watch Live/2026 LIVE chips using design tokens only.
- AdSense now requires explicit advertising consent before the script loads; no ads before a decision.
- Verified the consent banner renders 'PlaySports' copy in a fresh browser session; AdSense remains disabled in site_settings.
