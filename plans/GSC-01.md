# GSC-01 — Google Search Console ইনডেক্সিং সমস্যা: কারণ ও সমাধান

**সাইট:** https://www.playsports.online  
**রিপোর্ট:** GSC Coverage Drilldown, ৪টি ZIP (export 2026-11-30)  
**GSC ডেটার শেষ তারিখ:** 2026-11-27  
**লাইভ যাচাই:** 2026-11-30  
**মোট affected URL (৪টি টেবিলে):** 1,457

> **আপডেট (১ Dec ২০২৬):** 143টি 4xx URL-এর **সবগুলোই এখন 200**। আলাদা একটি 404 (`/cricket/players/pakistan`) এখন **301 → `/cricket/teams/pakistan`**; লাইভে 301→200 verified।
>
> **GSC-তে সম্পন্ন (১ Dec ২০২৬):**
> - ভুল HTML sitemap `/cricket/teams/pakistan` remove করা হয়েছে।
> - `/sitemap-index.xml` + ৭টি nested index + stale leaf sitemap remove করা হয়েছে।
> - এখন শুধু `/sitemap.xml` submitted; status **Success**।
> - `/sitemap.xml` এখন **238টি flat leaf sitemap** — nested index বা empty legacy নেই।
> - `/sitemap-index.xml` এখন **301 → `/sitemap.xml`**।
> - ৪xx validation GSC-তে **Started** (143 pending)।
> - `/cricket/teams/pakistan`, `/mlb/players`, `/players` — **Request Indexing** করা হয়েছে।
>
> **পরের ব্যাচ (১ Dec ২০২৬):**
> - Country-year → campaign **301** deployed; ৫৪৯টি duplicate URL consolidate হয়েছে।
> - Sitemap এখন **218 children**, country-year entry **0**।
> - ৮টি 404-এর সবগুলো relevant page-এ **301**; GSC-তে 404 validation **Started**।
> - Team-history index ও missing team-history → team directory/team page **301**।
> - Legacy ID route-এর unknown ID → team directory **301** (soft 404 বন্ধ)।
> - বাকি soft 404: `/cricket/team-history/new-zealand`, `/football/matches/croatia-vs-belgium-2022-12-01`, `/nhl/scores` — content enrichment দরকার।
>
> **Player-year cleanup (১ Dec ২০২৬):**
> - ১ গোলের tournament page **1,151**টি এখন `noindex,follow`; sitemap থেকেও বাদ।
> - ২+ গোলের **537**টি player-year page indexable ও sitemap-এ আছে।
> - Main player page সবগুলো indexable রাখা হয়েছে।
> - Sitemap এখন **167 children** (player 88, country 3)।
> - Live verified: ২ গোলের page indexable, ১ গোলের page noindex।
>
> **Thin-page enrichment (১ Dec ২০২৬):**
> - Cricket team-history page: finals summary + titles/runner-up/win-rate stats যোগ; New Zealand page ১২৪ → ১৯০ words।
> - Football match page: match summary + two campaign links + tournament link; Croatia–Belgium 2022 page ১৬১ → ২০৪ words।
> - NHL/MLB/NBA/MLS scores page: page-specific intro (H2; layout-এর H1-এর সাথে duplicate এড়াতে)।
> - এই পরিবর্তনগুলো live deploy হয়েছে; GSC recrawl-এর পর soft 404 কমা উচিত।
>
> **Full enrichment (১ Dec ২০২৬):**
> - Football: campaign page-এ group table + tournament context; player page-এ scoring profile, teammates, team results; player-year page-এ team results, other scorers, tournament top scorers; match page-এ group table + context।
> - League: MLB/NBA/NHL player career narratives, NBA Finals ও MLB World Series series narratives, cricket player summary।
> - Live sample words: campaign 303, player 346, player-year 219, match 269, MLB player 122, NBA player 147।
> - Verification: 110 redirect URL-এর 107টি 301, 1টি trailing-slash 307, 2টি query variant 200 (canonical `/football`); 8টি 404-এর সব 301; 4টি soft 404-এর 3টি 200, 1টি 301।
> - H2H page: record summary, biggest win, venue/round details, campaign links (67 → 131 words)।
> - Cricket highlights: match summary + format/stage/venue/date facts (→ 249 words)।
> - MLB/NBA/NHL/MLS team pages: SSR club snapshot with league, city, titles, championship years (117–130 words)।
> - Competition edition pages: winner/runner-up/top scorer/best player narrative (→ 112 words)।
> - Trailing slash: server middleware এখন `/path/` → `/path` **301**; আগের 307 আর নেই।
> - Build fix: `scripts/fix-route-tree-paths.mjs` TanStack route-tree-এর absolute Windows paths normalize করে, যাতে junction path থেকেও `typecheck` clean থাকে।

---

## ১. এক নজরে

| GSC সমস্যা | সংখ্যা | বর্তমান লাইভ অবস্থা | রায় |
|---|---:|---|---|
| Blocked due to other 4xx issue | 143 | **143/143 এখন 200** | সার্ভার-সাইডে ঠিক হয়েছে, GSC এখনো recrawl করেনি |
| Page with redirect | 110 | স্যাম্পল ও রুট কোড অনুযায়ী **307 Temporary Redirect** | ঠিক হয়নি — 301 করতে হবে |
| Crawled — currently not indexed | 358 | 200, কিন্তু পাতাগুলো খুব পাতলা/একই টেমপ্লেট | ঠিক হয়নি — কনটেন্ট সমস্যা |
| Discovered — currently not indexed | 846 | 200, কিন্তু অনেক hub/page Google crawl করেনি | ঠিক হয়নি — crawl path ও quality সমস্যা |
| Sitemap | 6,551 URL | 120টি random URL-এর সবগুলো 200, noindex নেই, self-canonical | টেকনিক্যালি ঠিক, ছোট cleanup বাকি |

**সংক্ষেপে:** 4xx সমস্যাটা এখন সার্ভারে ঠিক আছে, শুধু Google Search Console-এ Validate Fix করতে হবে। কিন্তু আসল বড় সমস্যা হলো **প্রচুর পাতলা, একই রকম programmatic page** — Google সেগুলো crawl করছে, কিন্তু index করার মতো মূল্য নেই বলে বাদ দিচ্ছে। এর সাথে **307 redirect** এবং **hub page গুলো index না হওয়া** যোগ হয়েছে।

---

## ২. কোন ফাইলে কী আছে

### ২.১ Blocked due to other 4xx issue — 143

- Crawl তারিখ: 2026-11-05 → 2026-11-26
- সবচেয়ে বেশি:
  - `/football/players/*` — 71
  - `/football/teams/*` — 12
  - `/football/matches/*` — 11
  - `/football/campaigns/*` — 5
  - `/mls/team-history/*` — 4
  - `/mls/teams/*` — 4
- এর মধ্যে **103টি এখনো sitemap-এ আছে**; **40টি sitemap-এ নেই** (পুরোনো redirect/subpage)।
- উদাহরণ: `/football`, `/about`, `/mlb`, `/nhl`, `/mls`, `/mlb/scores`, `/football/players/renato-augusto`, `/football/teams/ghana`, `/football/players/cristiano-ronaldo/world-cup-cards`.

### ২.২ Page with redirect — 110

- Crawl তারিখ: 2026-07-05 → 2026-10-28
- 93টি পুরোনো player URL: `/player/football_wc/*` → `/football/players/*`
- 6টি `/mls/team/*`, 4টি `/team/football_wc/*`, 3টি `/nhl/team/*`
- রুট কোড অনুযায়ী সবই **307** (স্যাম্পল টেস্টে নিশ্চিত); sitemap-এ একটিও নেই।
- `/football/campaigns/` এবং `/football?filter=live`-ও এই তালিকায় ছিল; এখন query variant 200 + canonical `/football`, trailing slash এখনো 307।

### ২.৩ Crawled — currently not indexed — 358

- Crawl তারিখ: 2026-07-04 → 2026-10-25
- সবচেয়ে বেশি:
  - `/football/players/*` — 118
  - `/nba/finals/*` — 23
  - `/football/campaigns/*` — 21
  - `/football/matches/*` — 20
  - `/vs/football_wc/*` — 17
  - `/mlb/world-series/*` — 11
  - `/cricket/highlights/*` — 10
  - `/football/countries/*` — 10
- উদাহরণ: `/football/players/mats-hummels`, `/mlb/players/don-sutton`, `/cricket/teams/gujarat-titans`, `/football/laliga/history/2002`, `/football/players/ivan-bek`.

### ২.৪ Discovered — currently not indexed — 846

- একটি URL-ও crawl হয়নি (`Last crawled = 1970-01-01`)।
- 834টি এখনো sitemap-এ আছে; 12টি নেই।
- সবচেয়ে বেশি:
  - `/mlb/players/*` — 126
  - `/football/campaigns/*` — 103
  - `/football/countries/*` — 72
  - `/football/copa-america/*` — 52
  - `/cricket/players/*` — 47
  - `/football/teams/*` — 37
  - `/nba/teams/*` — 24
  - `/football/euro/*` — 22
  - `/mlb/teams/*` — 21
  - `/nhl/team-history/*` — 21
- গুরুত্বপূর্ণ hub page-ও এই তালিকায়: `/mlb/players`, `/football/countries`, `/cricket`, `/players`, `/contact`।

---

## ৩. লাইভ যাচাই — ঠিক আছে কি না?

### ৩.১ 4xx: 143/143 এখন 200

আমি 143টি URL-ই Googlebot user-agent দিয়ে আবার check করেছি:

- **143টি এখন 200**
- 103টি 4xx URL এখনো sitemap-এ আছে, কিন্তু এখন 200 — তাই sitemap থেকে সরানোর দরকার নেই।
- **আলাদা 404 (4xx তালিকার নয়):** `/cricket/players/pakistan` ছিল একটি ভুল country slug; এটি "Crawled — currently not indexed" তালিকায় ছিল। এখন **301 → `/cricket/teams/pakistan`** (১ Dec ২০২৬-এ deploy হয়েছে); সঠিক URL `/cricket/teams/pakistan` 200।

**তার মানে:** 4xx-এর মূল কারণটা সার্ভারে আর নেই। GSC-র ডেটা 27 November পর্যন্ত; এরপর সাইটে বড় deploy হয়েছে (27–30 November, 160+ commit)। তাই GSC পুরোনো ফলাফল দেখাচ্ছে।

**কিন্তু:** GSC "other 4xx" বললে exact code দেখায় না। URL Inspection-এ "Page fetch" খুলে দেখতে হবে Googlebot আসলে কী পাচ্ছে — 400, 406, 410 নাকি অন্য কিছু। 429 হলে GSC সেটাকে "Server error (5xx)"-এ দেখাত, তাই 429 সম্ভাবনা কম।

**করণীয়:** GSC → URL Inspection → `/football`, `/about`, `/mlb/scores`, `/football/players/cristiano-ronaldo/world-cup-cards` → **Test Live URL**। 200 দেখালে **Validate Fix**।

### ৩.২ Redirect: 110টি এখনো 307

- `/player/football_wc/mats-hummels` → **307** → `/football/players/mats-hummels`
- `/football/campaigns/` → **307** → `/football/campaigns`
- `/mls/team/18418` → **307** → `/mls/teams/atlanta-united-fc`

307 মানে **temporary**। Google পুরোনো URL-কে স্থায়ীভাবে নতুন URL-এ merge করে না, তাই "Page with redirect" থেকে যায়। **301 permanent** করলে signal পুরোপুরি transfer হয় এবং পুরোনো URL দ্রুত তালিকা থেকে বাদ পড়ে।

### ৩.৩ Crawled but not indexed: পাতলা কনটেন্ট

আমি ২০টি sample page-এর মূল কনটেন্ট (nav/footer বাদ দিয়ে) মেপেছি:

| Page type | Unique words | উদাহরণ |
|---|---:|---|
| Football player main | ~161 | `/football/players/mats-hummels` |
| Football player-year | ~89 | `/football/players/lionel-messi/world-cup-2014` |
| Country-year | ~126 | `/football/countries/brazil/world-cup-1994` |
| Campaign | ~161 | `/football/campaigns/argentina-world-cup-1994` |
| Match | ~170 | `/football/matches/paraguay-vs-trinidad-and-tobago-2006-06-20` |
| La Liga history | ~92 | `/football/laliga/history/2002` |
| MLB player | ~85–103 | `/mlb/players/babe-ruth` |
| H2H | ~67 | `/vs/football_wc/czechoslovakia-vs-kuwait` |

এগুলোতে `noindex` নেই, canonical ঠিক আছে, কিন্তু **unique information খুব কম**। Google crawl করেছে, দেখেছে প্রায় একই টেমপ্লেট, তাই index করেনি।

**সবচেয়ে বড় duplicate উদাহরণ:**

- `/football/campaigns/argentina-world-cup-1994`
- `/football/countries/argentina/world-cup-1994`

দুটোর H1 একই, তথ্যও একই। দুটোই self-canonical। Google একটাকে index করে, অন্যটাকে বাদ দেয়। এভাবে **549টি country-year** আর **506টি campaign** — প্রায় পুরোটাই duplicate family।

**Player subpage:**

- `/football/players/lionel-messi/world-cup-goals` — শুধু H1 + একটি section
- `/football/players/lionel-messi/world-cup-cards` — একই
- `/football/players/lionel-messi/world-cup-2022` — ~89 words

এগুলো main player page-এর duplicate; আলাদা index করার মতো কনটেন্ট নেই।

### ৩.৪ Discovered but not indexed: crawl path ভেঙেছে

846টির মধ্যে অনেক hub page আছে। Hub index না হলে তার child page-গুলো কম crawl হয়:

- `/mlb/players` → 126টি MLB player page-এর parent
- `/football/countries` → 72টি country-year page-এর parent
- `/cricket/players` → 47টি cricket player page-এর parent
- `/cricket`, `/players`, `/contact` — এগুলোও index হয়নি

অক্টোবর 24 – নভেম্বর 24 সময়ে `/football`, `/mlb`, `/nhl`, `/mls`, `/about`-এর মতো **core hub page-ই 4xx** ছিল। এতে Google-এর crawl path ও internal-link signal দুর্বল হয়েছে; child pageগুলো কম crawl হয়েছে। এখন hub গুলো 200, কিন্তু Google এখনো recrawl করেনি।

### ৩.৫ Sitemap: টেকনিক্যালি ঠিক, ছোট cleanup

- মোট **6,551 URL**
- **472টি leaf sitemap**, **246টি top-level entry**
- 7টি nested index আছে: matches (33), teams (4), players (139), countries (23), records (26), competitions (7), venues (1)
- **গুরুত্বপূর্ণ:** এই 7টি nested index ছাড়াও সব leaf sitemap top-level `/sitemap.xml`-এ সরাসরি আছে। তাই nested index discovery আটকাচ্ছে না — এগুলো শুধু বাড়তি।
- 120টি random sitemap URL check: **সব 200, কোথাও noindex নেই, canonical mismatch নেই**।
- Football leaf sitemap-এ `<lastmod>` নেই (0); core-এ 14টি আছে। Google changefreq/priority পড়ে না, lastmod কিছুটা freshness signal দেয়।
- `/sitemap-index.xml` আর `/sitemap.xml` — দুটোই একই index; GSC-তে একটি রাখাই ভালো।

### ৩.৬ সময়রেখা — সমস্যা কখন বাড়ল

GSC-র Chart.csv থেকে:

| তারিখ | 4xx | Discovered | Crawled not indexed | Redirect |
|---|---:|---:|---:|---:|
| 2026-09-04 | 0 | 894 | 21 | 59 |
| 2026-10-24 | 28 | 894 | 73 | 122 |
| 2026-11-10 | 88 | 894 | 184 | 116 |
| 2026-11-17 | 137 | 923 | 335 | 112 |
| 2026-11-24 | 143 | 846 | 358 | 110 |

৪xx বাড়ার সাথে সাথে **Crawled-not-indexed**ও বাড়ছে। এর মানে Google নতুন page crawl করছে, কিন্তু quality ভালো না হওয়ায় index করছে না। একই সময়ে সাইটে হাজারো programmatic page যোগ হয়েছে। তাই সমস্যাটা শুধু "Google দেরি করছে" নয় — **নতুন page-গুলোর quality**ই মূল কারণ।

---

## ৪. মূল কারণ — গুরুত্ব অনুযায়ী

### কারণ ১: Sitemap-এ থাকা page-গুলো 4xx দিয়েছিল (এখন ঠিক)

অক্টোবর 24 থেকে নভেম্বর 24-এর মধ্যে 143টি URL-এ Googlebot 4xx পেয়েছে — এর মধ্যে সাইটের core hub (`/football`, `/about`, `/mlb`, `/nhl`, `/mls`) আছে। এতে:

- Google-এর crawl path ভেঙেছে
- crawl budget নষ্ট হয়েছে
- hub-এর child pageগুলো "Discovered" হয়ে আটকে আছে

এখন 143/143 URL 200। তাই **প্রযুক্তিগত কারণটা ঠিক হয়েছে**, শুধু GSC recrawl বাকি।

### কারণ ২: পাতলা ও duplicate programmatic page (আসল বড় সমস্যা)

6,551টি URL-এর মধ্যে **5,670টি** একই ধরনের template:

- 1,593 player main
- 1,878 player-year
- 549 country-year
- 506 campaign
- 811 match
- 95 competition history
- 129 MLB player
- 19 NBA player
- 21 NHL player
- 69 cricket player

এর অনেক page-এ 67–170 words unique content। Google Crawled-not-indexed-এ 358টি এমন page রেখেছে। Sitemap-এ থাকলেই index হয় না — **unique value** লাগে।

### কারণ ৩: 307 temporary redirect

110টি পুরোনো URL 307 দিয়ে redirect হচ্ছে। 301 না হলে Google পুরোনো URL-কে স্থায়ীভাবে বাদ দেয় না, signal-ও পুরোপুরি transfer করে না।

### কারণ ৪: Hub page নিজেই index হয়নি

`/mlb/players`, `/football/countries`, `/cricket/players`, `/players`, `/cricket` — এগুলো "Discovered" তালিকায়। Hub index না হলে child pageগুলোর internal link কম কাজ করে। Sitemap থাকলেও crawl priority কমে।

### কারণ ৫: Sitemap hygiene (ছোট)

- 7টি redundant nested index
- football leaf sitemap-এ lastmod নেই
- `/sitemap-index.xml` duplicate alias
- 103টি historical 4xx URL এখনো sitemap-এ (এখন 200, তাই সমস্যা নেই; monitor করতে হবে)

### কারণ ৬: নতুন সাইটের crawl budget

6,551টি URL একটি নতুন সাইটের জন্য অনেক। Google সবগুলো একসাথে crawl করে না। প্রথমে বিশ্বাসযোগ্যতা (authority), unique content, internal link দেখে। তাই quality ঠিক না হলে সংখ্যা বাড়ালে লাভ নেই।

---

## ৫. সমাধান প্ল্যান

### Phase 0 — GSC-তে যাচাই (আপনি করবেন, ১৫ মিনিট)

1. **URL Inspection** করুন:
   - `https://www.playsports.online/football`
   - `https://www.playsports.online/about`
   - `https://www.playsports.online/mlb/scores`
   - `https://www.playsports.online/football/players/cristiano-ronaldo/world-cup-cards`
   - প্রতিটিতে **Test Live URL** → 200 হচ্ছে কি না দেখুন।
2. 200 হলে **Page indexing → Blocked due to other 4xx issue → Validate Fix**।
3. **Sitemaps**:
   - `/sitemap.xml` রাখুন (Success)
   - `/sitemap-index.xml` GSC থেকে remove করুন
   - `sitemap-football-competitions.xml` stale দেখাচ্ছে — resubmit করুন (Phase 1-এর nested-index cleanup-এর পর এটি আর দরকার হবে না)
4. **Request Indexing** করুন শুধু এই ১০টি গুরুত্বপূর্ণ URL-এ:
   - `/`
   - `/football`
   - `/cricket`
   - `/mlb`
   - `/players`
   - `/football/players`
   - `/mlb/players`
   - `/football/countries`
   - `/cricket/players`
   - `/contact`
5. 846টি URL একসাথে Request Indexing করবেন না — Google এতে spam signal পায়, crawl budget-ও নষ্ট হয়।

### Phase 1 — টেকনিক্যাল ফিক্স (আমি করব, ~১ দিন)

1. **301 redirect** (সব legacy redirect route-এ):
   - `src/routes/player.$sport.$slug.tsx` → `redirect({ ..., statusCode: 301 })`
   - `src/routes/team.$sport.$slug.tsx` → `statusCode: 301`
   - `src/routes/mlb.team.$id.tsx`, `mls.team.$id.tsx`, `nba.team.$id.tsx`, `nhl.team.$id.tsx` → `statusCode: 301`
   - `src/routes/football.$comp.seasons.$year.tsx`, `news.$slug.tsx` (current-* redirect) → `statusCode: 301`
   - trailing slash (`/football/campaigns/`) → 301
   - `/cricket/players/pakistan` → `/cricket/teams/pakistan` (301) — **[সম্পন্ন, ১ Dec ২০২৬]**; শুধু cricket team slug-গুলোর জন্য guard যোগ করা হয়েছে
2. **Sitemap cleanup**:
   - `rootSitemapParts()` থেকে 7টি nested category index বাদ দিন; সব leaf sitemap সরাসরি থাকবে
   - `/sitemap-index.xml` → `/sitemap.xml`-এ 301, অথবা route remove
   - football team/player/campaign entry-তে সঠিক `lastmod` যোগ করুন (শুধু যেখানে আসল update date আছে)
   - একটি test/script যোগ করুন: sitemap-এর কোনো URL 3xx/4xx হলে build fail
3. **Internal link**:
   - `/world-cup-goals`, `/world-cup-cards` link → main player page + anchor
   - পুরোনো `/player/football_wc/*` link কোথাও থাকলে সরান
   - hub → child link গুলো descriptive anchor text দিয়ে strengthen করুন
4. **Monitoring script**:
   - `scripts/gsc-coverage-audit.mjs`
   - GSC CSV পড়বে, live status check করবে, sitemap-এর সাথে মিলাবে, রিপোর্ট দেবে
   - সপ্তাহে একবার চালাবেন

### Phase 2 — কনটেন্ট consolidation ও enrichment (আসল কাজ, ২–৪ দিন)

**নীতি:** সব 6,551 URL index করার চেষ্টা নয় — **unique value আছে এমন page** index করা, বাকিগুলো 301/noindex। পেজ ডিলিট করা যাবে না (আপনার নিয়ম)।

#### ২.১ Country-year → Campaign consolidation

- রাখুন: `/football/campaigns/<team>-world-cup-<year>` (এতে match results, top scorers, other campaigns আছে)
- 301 করুন: `/football/countries/<country>/world-cup-<year>` → সংশ্লিষ্ট campaign page
- `/football/countries` hub থাকবে, সেখান থেকে campaign page-এ link যাবে
- লাভ: ~549টি duplicate URL কমবে, দুটোর বদলে একটাতে signal জমবে

#### ২.২ Player subpage consolidation

- `/football/players/<slug>/world-cup-goals` → main player page + `#tournament-breakdown`
- `/football/players/<slug>/world-cup-cards` → main player page + `#cards`
- `/football/players/<slug>/world-cup-<year>`:
  - যদি সেই tournament-এ player-এর **৩+ ম্যাচ** বা **২+ গোল** থাকে → রেখে দিন, match log যোগ করুন
  - নাহলে → main player page-এ 301
- main player page-এ যোগ করুন:
  - "Every World Cup goal" table (তারিখ, opponent, minute, score)
  - "Matches" table
  - "Cards" table
  - একই team-এর related player link

ডেটা আছে: `src/data/wc_goals.json`, `wc_cards.json`, `wc_group_matches.json`, `wc_2026_goals.json`, `wc_2026_cards.json`।

#### ২.৩ Campaign ও match page enrichment

- Campaign page-এ যোগ করুন:
  - সব match-এর ফলাফল, scorer, venue
  - group standings
  - squad/top scorers
  - cards
- Match page-এ যোগ করুন:
  - goal scorers, minutes
  - cards
  - venue, attendance
  - lineups (যদি ডেটা থাকে)
- এতে 161→300+ words unique content হবে।

#### ২.৪ অন্য template

- **La Liga history**: final standings, top scorers, champion path, final match
- **MLB player**: career stats table (HR, hits, RBI, AVG), awards, teams, leaderboard rank
- **NBA finals**: series result, MVP, game scores, stats
- **NHL / MLS / cricket team history**: season-by-season, titles, captains, home ground
- **H2H**: ২টির কম meeting হলে `noindex,follow` অথবা team page-এ merge

#### ২.৫ Quality threshold (প্রস্তাব)

| Page type | Index রাখার শর্ত |
|---|---|
| Player main | ≥২ World Cup goal **অথবা** ≥২ tournament **অথবা** ≥৫ match |
| Player-year | সেই tournament-এ ≥২ goal **অথবা** ≥৩ match |
| Campaign | ≥৩ match (সব World Cup team-ই qualifies) |
| Country-year | সবগুলো campaign-এ 301 |
| Match | সবগুলো রাখুন, কিন্তু scorer/card/venue data যোগ করুন |
| MLB/NBA/NHL player | career stats table থাকলে রাখুন, নাহলে noindex |
| H2H | ≥২ meeting |
| Cricket team history | ≥১ season/title data |

শর্ত পূরণ না হলে:
1. আগে enrich করার চেষ্টা করুন
2. তারপরও thin হলে `noindex,follow` + sitemap থেকে বাদ
3. পেজ ডিলিট করবেন না

এতে sitemap 6,551 → আনুমানিক **3,000–4,000** high-quality URL-এ নামতে পারে। কম URL = বেশি crawl focus = বেশি index।

### Phase 3 — Internal linking ও crawl path (১ দিন)

- Home/footer/main nav থেকে সব hub-এ link
- প্রতিটি sport hub → sub-hub → detail page
- Home-এ "Popular" / "Recently updated" block
- প্রতিটি campaign/team/player page-এ related link
- যাচাই: home থেকে প্রতিটি sitemap URL **৩ click-এর মধ্যে** পৌঁছায় কি না
- orphan page শনাক্ত করার script

### Phase 4 — পরিমাপ (সাপ্তাহিক)

প্রতি সপ্তাহে GSC-তে দেখুন:

| Metric | এখন | লক্ষ্য |
|---|---:|---:|
| Blocked 4xx | 143 | 0 |
| Page with redirect | 110 | 0 |
| Discovered | 846 | <300 |
| Crawled not indexed | 358 | <150 |
| Indexed | GSC দেখুন | বাড়তে থাকবে |

সাথে চালান:
- `bun run typecheck`
- `bun run test`
- `bun run build`
- `node scripts/seo-baseline.mjs`
- `scripts/gsc-coverage-audit.mjs`

---

## ৬. Page-type অনুযায়ী করণীয়

| Page type | সংখ্যা | সমস্যা | করণীয় | অগ্রাধিকার |
|---|---:|---|---|---|
| Football player main | 1,593 | ~161 words, template | Goal/match/card log যোগ করুন | উচ্চ |
| Football player-year | 1,878 | ~89 words, duplicate | ৩+ match/২+ goal হলে রাখুন, নাহলে 301 | উচ্চ |
| Country-year | 549 | Campaign-এর duplicate | Campaign-এ 301 | উচ্চ |
| Campaign | 506 | ~161 words | Match list, scorers, standings যোগ করুন | উচ্চ |
| Match | 811 | ~170 words | Scorer/card/venue যোগ করুন | মধ্যম |
| Competition history | 95 | ~92 words | Standings, top scorers যোগ করুন | মধ্যম |
| MLB player | 129 | ~85–103 words | Career stats table যোগ করুন | মধ্যম |
| NBA/NHL player | 40 | thin | Stats যোগ করুন, নাহলে noindex | মধ্যম |
| Cricket player | 69 | thin | Career stats যোগ করুন | মধ্যম |
| H2H | কম | ~67 words | <২ meeting হলে noindex | নিম্ন |
| Hubs | ~20 | অনেকগুলো index হয়নি | Content + internal link + Request Indexing | উচ্চ |

---

## ৭. প্রত্যাশিত ফলাফল ও সময়

| সময় | প্রত্যাশা |
|---|---|
| ১–২ সপ্তাহ | 4xx → 0, redirect → 0, গুরুত্বপূর্ণ hub recrawl |
| ৩–৪ সপ্তাহ | Discovered 846 → 50%+ কমবে; Crawled-not-indexed কমতে শুরু করবে |
| ৬–৮ সপ্তাহ | Indexed page বাড়বে, long-tail impression বাড়বে |
| ৩ মাস | Sitemap URL কমে quality বাড়বে; crawl budget স্থির হবে |

**সতর্কতা:** Google-এর recrawl ধীর। ৪৮ ঘণ্টায় ফলাফল আশা করবেন না। 301-এর পরও পুরোনো URL ২–৪ সপ্তাহ GSC-তে থাকতে পারে।

---

## ৮. ঝুঁকি ও নিয়ম

- 846টি URL একসাথে Request Indexing করবেন না — Google এটাকে spam/bot pattern হিসেবে দেখতে পারে।
- Traffic/backlink আছে এমন page noindex করবেন না; আগে GSC Performance দেখুন।
- পেজ ডিলিট করবেন না — 301 বা `noindex,follow` ব্যবহার করুন।
- Canonical বদলালে সাথে 301 দিন; শুধু canonical বদলালে duplicate থেকে যায়।
- WAF/firewall যেন Googlebot-কে block না করে; Vercel Firewall logs check করুন।
- Production-এ deploy করার আগে preview-তে 301, sitemap, canonical যাচাই করুন।
- 2026 World Cup pageগুলো অক্ষত রাখুন — সেগুলো এখন সবচেয়ে গুরুত্বপূর্ণ।

---

## ৯. আপনার সিদ্ধান্ত দরকার

1. **Country-year → Campaign 301** — ঠিক আছে? (আমার সুপারিশ: হ্যাঁ, campaign রাখুন)
2. **Player subpage (`world-cup-goals`, `world-cup-cards`)** — main player page-এ 301 করবেন? (সুপারিশ: হ্যাঁ)
3. **Player-year page** — ৩+ match/২+ goal না হলে 301 করবেন? (সুপারিশ: হ্যাঁ)
4. **Thin page policy** — enrich করা সম্ভব না হলে `noindex` + sitemap থেকে বাদ? (সুপারিশ: হ্যাঁ)
5. **H2H <২ meeting** — noindex? (সুপারিশ: হ্যাঁ)
6. **Sitemap cleanup** — 7টি nested index বাদ + `/sitemap-index.xml` 301? (সুপারিশ: হ্যাঁ)

---

## ১০. পরের ধাপ

আপনি এই ফাইলটি দেখে বলবেন:

- **"Plan approved, Phase 1 shuru koro"** → আমি 301 redirect, sitemap cleanup, internal link fix, monitoring script দিয়ে শুরু করব।
- **"Phase 2 o shuru koro"** → country-year consolidation এবং player/match enrichment শুরু করব।
- **আগে শুধু GSC validate করব** → আপনি Phase 0 শেষ করে ফলাফল জানাবেন, তারপর code change।

আমার সুপারিশ: **আগে Phase 0 (GSC Validate Fix) + Phase 1 (301/sitemap)** — এগুলো কম ঝুঁকি, দ্রুত ফল দেয়। তারপর Phase 2-এ content consolidation।
