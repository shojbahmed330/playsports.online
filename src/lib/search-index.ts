// Site-wide search index. Built from the same static registries the SEO layer
// uses, so search results always point at real, indexable pages.
import { listTeams, listPlayers } from "@/lib/seo/programmatic";
import { WC_TOURNAMENTS } from "@/data/wc_tournaments";
import { COMPETITIONS } from "@/lib/competitions";
import { listGuides } from "@/content/guides";
import { WC2026_VENUES, venueSlug } from "@/data/wc2026_venues";
import {
  listCricketTeams,
  listCricketPlayers,
  listCricketTournaments,
} from "@/lib/seo/cricket-entities";
import { flagOf } from "@/lib/flags";

export type SearchKind =
  | "team"
  | "player"
  | "tournament"
  | "competition"
  | "guide"
  | "venue"
  | "cricket-team"
  | "cricket-player"
  | "cricket-tournament"
  | "page";

export type SearchItem = {
  kind: SearchKind;
  name: string;
  meta?: string;
  flag?: string;
  keywords?: string;
  linkProps: Record<string, unknown>;
};

const PAGES: SearchItem[] = [
  { kind: "page", name: "Live scores today", meta: "Every sport", linkProps: { to: "/live/today" } },
  { kind: "page", name: "Football hub", meta: "Scores, tables, fixtures", linkProps: { to: "/football" } },
  { kind: "page", name: "World Cup 2026", meta: "Groups, bracket, Golden Boot", linkProps: { to: "/football/world-cup" } },
  { kind: "page", name: "Cricket hub", meta: "Live scores, series, rankings", linkProps: { to: "/cricket" } },
  { kind: "page", name: "IPL", meta: "Scores, standings, records", linkProps: { to: "/cricket/ipl" } },
  { kind: "page", name: "Cricket rankings", meta: "Test, ODI, T20I", linkProps: { to: "/cricket/rankings" } },
  { kind: "page", name: "Cricket records", meta: "All-time lists", linkProps: { to: "/cricket/records" } },
  { kind: "page", name: "MLB hub", meta: "Scores, standings, history", linkProps: { to: "/mlb" } },
  { kind: "page", name: "NBA hub", meta: "Scores, standings, leaders", linkProps: { to: "/nba" } },
  { kind: "page", name: "NHL hub", meta: "Scores, standings, Stanley Cup", linkProps: { to: "/nhl" } },
  { kind: "page", name: "MLS hub", meta: "Scores, standings, cup", linkProps: { to: "/mls" } },
  { kind: "page", name: "News & recaps", meta: "Latest results and analysis", linkProps: { to: "/news" } },
  { kind: "page", name: "Guides & explainers", meta: "Formats, rules, records", linkProps: { to: "/guides" } },
  { kind: "page", name: "2026 host venues", meta: "16 stadiums", linkProps: { to: "/football/venues" } },
  { kind: "page", name: "All-time top scorers", meta: "World Cup", linkProps: { to: "/football/records/top-scorers-all-time" } },
  { kind: "page", name: "2026 records", meta: "Golden Boot, cards, milestones", linkProps: { to: "/football/records/2026-tournament" } },
];

let INDEX: SearchItem[] | null = null;

export function getSearchIndex(): SearchItem[] {
  if (INDEX) return INDEX;
  const out: SearchItem[] = [...PAGES];

  for (const t of listTeams()) {
    out.push({
      kind: "team",
      name: t.name,
      meta: "Football team",
      flag: flagOf(t.name),
      keywords: t.slug.replace(/-/g, " "),
      linkProps: { to: "/football/teams/$slug", params: { slug: t.slug } },
    });
  }

  for (const p of listPlayers()) {
    out.push({
      kind: "player",
      name: p.name,
      meta: p.team,
      keywords: `${p.team} ${p.slug.replace(/-/g, " ")}`,
      linkProps: { to: "/football/players/$slug", params: { slug: p.slug } },
    });
  }

  for (const t of WC_TOURNAMENTS) {
    out.push({
      kind: "tournament",
      name: `${t.year} FIFA World Cup`,
      meta: `Host: ${t.host}${t.champion && t.champion !== "TBD" ? ` · Champion: ${t.champion}` : ""}`,
      keywords: `${t.year} ${t.host} ${t.champion ?? ""}`,
      linkProps: { to: "/football/tournaments/$year", params: { year: String(t.year) } },
    });
  }

  for (const c of COMPETITIONS) {
    out.push({
      kind: "competition",
      name: c.name,
      meta: c.kind === "league" ? "League" : "Competition",
      keywords: `${c.shortName} ${c.espnLeague ?? ""}`,
      linkProps: { to: "/football/$comp", params: { comp: c.slug } },
    });
  }

  for (const g of listGuides()) {
    out.push({
      kind: "guide",
      name: g.title,
      meta: "Guide",
      keywords: `${g.keyword ?? ""} ${g.description ?? ""}`,
      linkProps: { to: "/guides/$slug", params: { slug: g.slug } },
    });
  }

  for (const v of WC2026_VENUES) {
    out.push({
      kind: "venue",
      name: v.stadium,
      meta: `${v.city}, ${v.country}`,
      flag: v.flag,
      keywords: `${v.city} ${v.country} world cup 2026 stadium`,
      linkProps: { to: "/football/venues/$slug", params: { slug: venueSlug(v.stadium) } },
    });
  }

  for (const t of listCricketTeams()) {
    out.push({
      kind: "cricket-team",
      name: t.name,
      meta: "Cricket team",
      flag: t.flag,
      keywords: t.slug.replace(/-/g, " "),
      linkProps: { to: "/cricket/teams/$slug", params: { slug: t.slug } },
    });
  }

  for (const p of listCricketPlayers()) {
    out.push({
      kind: "cricket-player",
      name: p.name,
      meta: p.country ?? "Cricket",
      flag: p.flag,
      keywords: `${p.country ?? ""} ${p.slug.replace(/-/g, " ")}`,
      linkProps: { to: "/cricket/players/$slug", params: { slug: p.slug } },
    });
  }

  for (const t of listCricketTournaments()) {
    out.push({
      kind: "cricket-tournament",
      name: t.longName ?? t.label,
      meta: `Cricket ${t.format.toUpperCase()} series`,
      keywords: `${t.slug.replace(/-/g, " ")} ${t.label} ${t.longName ?? ""}`,
      linkProps: { to: "/cricket/tournaments/$slug", params: { slug: t.slug } },
    });
  }

  INDEX = out;
  return out;
}

function scoreText(query: string, text: string): number {
  const t = text.toLowerCase();
  if (t === query) return 100;
  if (t.startsWith(query)) return 80;
  if (t.includes(query)) return 60;
  let idx = 0;
  for (const ch of query) {
    const found = t.indexOf(ch, idx);
    if (found === -1) return 0;
    idx = found + 1;
  }
  return 20;
}

export function searchItems(rawQuery: string, limit = 40): SearchItem[] {
  const query = rawQuery.trim().toLowerCase();
  if (query.length < 2) return [];
  const tokens = query.split(/\s+/).filter(Boolean);

  const scored = getSearchIndex()
    .map((item) => {
      const primary = scoreText(query, item.name);
      const haystack = `${item.name} ${item.meta ?? ""} ${item.keywords ?? ""}`.toLowerCase();
      const tokenScore = tokens.every((token) => haystack.includes(token)) ? 45 : 0;
      const base = Math.max(primary, tokenScore);
      const score = base > 0 ? base + (item.kind === "page" ? 4 : 0) : 0;
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));

  const seen = new Set<string>();
  const out: SearchItem[] = [];
  for (const { item } of scored) {
    const key = JSON.stringify(item.linkProps);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}
