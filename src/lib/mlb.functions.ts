import { createServerFn } from "@tanstack/react-start";
import { espnLogo, espnHeadshot } from "@/lib/espn-image";
import { cachedFetch } from "@/lib/sports-cache";

const SITE = "https://site.api.espn.com/apis/site/v2/sports/baseball/mlb";
const CORE = "https://site.web.api.espn.com/apis/common/v3/sports/baseball/mlb";

/**
 * Persistent ESPN fetch: reads/writes `sports_data_cache` in Supabase so
 * cold Vercel workers still serve fast data, and stale data survives ESPN
 * outages. Cache key includes the full URL so query params are scoped.
 */
async function get(url: string, ttlMs: number): Promise<unknown> {
  return cachedFetch<unknown>(
    { key: `espn:mlb:${url}`, sport: "mlb", category: "raw", ttlMs },
    async () => {
      const res = await fetch(url, { headers: { "user-agent": "lovable-mlb/1.0" } });
      if (!res.ok) throw new Error(`ESPN ${res.status} ${url}`);
      return res.json();
    },
  );
}

// ───────── DTOs ─────────
export type MlbTeam = {
  id: string;
  name: string;          // "Los Angeles Dodgers"
  shortName: string;     // "Dodgers"
  abbr: string;
  logo: string | null;
  color: string | null;
  alt: string | null;
  location: string;
  record: string | null;
  venue: string | null;
  division: string | null;
  standingSummary: string | null;
};

export type MlbTeamStat = { name: string; abbr: string; value: string };
export type MlbTeamLeader = {
  category: string;
  displayValue: string;
  athleteId: string | null;
  athleteName: string;
  headshot: string | null;
  position: string | null;
};
export type MlbInjury = {
  athleteId: string | null;
  athleteName: string;
  position: string | null;
  status: string;
  type: string | null;
  detail: string | null;
  date: string | null;
  headshot: string | null;
};
export type MlbRosterPlayer = {
  id: string;
  name: string;
  jersey: string | null;
  position: string | null;
  bats: string | null;
  throws: string | null;
  age: number | null;
  headshot: string | null;
};

export type MlbScheduleGame = {
  id: string;
  startTs: number;
  status: "pre" | "in" | "post";
  statusDetail: string;
  opponent: { id: string; abbr: string; name: string; logo: string | null };
  homeAway: "home" | "away";
  result: string | null;       // "W 6-3"
  venue: string | null;
};

export type MlbLeaderEntry = {
  rank: number;
  athleteId: string;
  athleteName: string;
  teamAbbr: string | null;
  teamLogo: string | null;
  value: string;       // formatted display
  position: string | null;
  headshot: string | null;
};

export type MlbLeaderCategory = {
  key: string;          // "homeRuns"
  label: string;        // "Home Runs"
  group: "batting" | "pitching";
  entries: MlbLeaderEntry[];
};

export type MlbAthlete = {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  jersey: string | null;
  position: string | null;
  bats: string | null;
  throws: string | null;
  age: number | null;
  height: string | null;
  weight: string | null;
  birthDate: string | null;
  birthplace: string | null;
  experience: string | null;
  college: string | null;
  team: { id: string; name: string; abbr: string; logo: string | null } | null;
  headshot: string | null;
  status: string | null;
};

export type MlbCareerRow = {
  season: string;        // "2024"
  team: string;
  stats: Record<string, string>;  // label -> value
};

export type MlbCareer = {
  group: "batting" | "pitching" | "fielding" | "unknown";
  headers: string[];     // ["AVG", "HR", "RBI", ...]
  rows: MlbCareerRow[];
};

// ───────── Teams ─────────
export const getMlbTeams = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const raw = (await get(`${SITE}/teams`, 6 * 60 * 60_000)) as any;
      const sports = raw?.sports?.[0]?.leagues?.[0]?.teams ?? [];
      const teams: MlbTeam[] = sports.map((s: any) => {
        const t = s?.team ?? {};
        return {
          id: String(t.id ?? ""),
          name: t.displayName ?? "",
          shortName: t.shortDisplayName ?? t.name ?? "",
          abbr: t.abbreviation ?? "",
          logo: espnLogo(t.logos?.[0]?.href ?? null),
          color: t.color ? `#${t.color}` : null,
          alt: t.alternateColor ? `#${t.alternateColor}` : null,
          location: t.location ?? "",
          record: null,
          venue: null,
          division: null,
        };
      });
      teams.sort((a, b) => a.name.localeCompare(b.name));
      return { teams, error: null as string | null };
    } catch (e) {
      return { teams: [] as MlbTeam[], error: e instanceof Error ? e.message : "Unknown" };
    }
  });

// ───────── Team detail + schedule + roster ─────────
export const getMlbTeam = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    try {
      const [teamRaw, scheduleRaw, rosterRaw, injuriesRaw] = await Promise.all([
        get(`${SITE}/teams/${data.id}`, 60 * 60_000) as Promise<any>,
        get(`${SITE}/teams/${data.id}/schedule`, 10 * 60_000) as Promise<any>,
        get(`${SITE}/teams/${data.id}/roster`, 6 * 60 * 60_000) as Promise<any>,
        get(`${SITE}/teams/${data.id}/injuries`, 30 * 60_000).catch(() => null) as Promise<any>,
      ]);
      const t = teamRaw?.team ?? {};
      const team: MlbTeam = {
        id: String(t.id ?? data.id),
        name: t.displayName ?? "",
        shortName: t.shortDisplayName ?? "",
        abbr: t.abbreviation ?? "",
        logo: espnLogo(t.logos?.[0]?.href ?? null),
        color: t.color ? `#${t.color}` : null,
        alt: t.alternateColor ? `#${t.alternateColor}` : null,
        location: t.location ?? "",
        record: t.record?.items?.[0]?.summary ?? null,
        venue: t.franchise?.venue?.fullName ?? null,
        division: t.groups?.parent?.name ?? null,
        standingSummary: t.standingSummary ?? null,
      };

      // Team season statistics from record items
      const recItems: any[] = t?.record?.items ?? [];
      const overall = recItems.find((r: any) => r.type === "total") ?? recItems[0];
      const stats: MlbTeamStat[] = (overall?.stats ?? []).map((s: any) => ({
        name: s.name ?? s.displayName ?? "",
        abbr: s.abbreviation ?? s.shortDisplayName ?? s.name ?? "",
        value: s.displayValue ?? String(s.value ?? ""),
      })).filter((s: MlbTeamStat) => s.abbr && s.value);

      // Leaders
      const leadersRaw: any[] = t?.leaders ?? [];
      const leaders: MlbTeamLeader[] = [];
      for (const cat of leadersRaw) {
        const top = cat?.leaders?.[0];
        if (!top) continue;
        leaders.push({
          category: cat.displayName ?? cat.name ?? "",
          displayValue: top.displayValue ?? "",
          athleteId: top.athlete?.id ? String(top.athlete.id) : null,
          athleteName: top.athlete?.displayName ?? top.athlete?.shortName ?? "",
          headshot: espnHeadshot(top.athlete?.headshot?.href ?? null),
          position: top.athlete?.position?.abbreviation ?? null,
        });
      }

      // Injuries
      const injuriesList: any[] = injuriesRaw?.injuries ?? [];
      const injuries: MlbInjury[] = [];
      for (const group of injuriesList) {
        const items: any[] = group?.injuries ?? (Array.isArray(group) ? group : []);
        for (const inj of items) {
          const a = inj.athlete ?? {};
          injuries.push({
            athleteId: a.id ? String(a.id) : null,
            athleteName: a.displayName ?? a.fullName ?? "",
            position: a.position?.abbreviation ?? null,
            status: inj.status ?? inj.type?.description ?? "—",
            type: inj.type?.description ?? null,
            detail: inj.details?.detail ?? inj.shortComment ?? inj.longComment ?? null,
            date: inj.date ?? null,
            headshot: espnHeadshot(a.headshot?.href ?? null),
          });
        }
      }


      const evs: any[] = scheduleRaw?.events ?? [];
      const schedule: MlbScheduleGame[] = evs.map((e: any) => {
        const comp = e?.competitions?.[0] ?? {};
        const home = (comp.competitors ?? []).find((c: any) => c.homeAway === "home") ?? {};
        const away = (comp.competitors ?? []).find((c: any) => c.homeAway === "away") ?? {};
        const isHome = String(home?.team?.id ?? "") === String(data.id);
        const opp = isHome ? away : home;
        const state = e?.status?.type?.state ?? "pre";
        const homeScore = home?.score ? Number(home.score) : null;
        const awayScore = away?.score ? Number(away.score) : null;
        let result: string | null = null;
        if (state === "post" && homeScore != null && awayScore != null) {
          const win = (isHome ? homeScore > awayScore : awayScore > homeScore);
          result = `${win ? "W" : "L"} ${isHome ? homeScore : awayScore}-${isHome ? awayScore : homeScore}`;
        }
        return {
          id: String(e.id ?? ""),
          startTs: e.date ? new Date(e.date).getTime() : 0,
          status: (state === "in" || state === "post") ? state : "pre",
          statusDetail: e?.status?.type?.shortDetail ?? "",
          opponent: {
            id: String(opp?.team?.id ?? ""),
            abbr: opp?.team?.abbreviation ?? "",
            name: opp?.team?.displayName ?? opp?.team?.name ?? "",
            logo: espnLogo(opp?.team?.logos?.[0]?.href ?? opp?.team?.logo ?? null),
          },
          homeAway: isHome ? ("home" as const) : ("away" as const),
          result,
          venue: comp?.venue?.fullName ?? null,
        };
      }).sort((a: MlbScheduleGame, b: MlbScheduleGame) => a.startTs - b.startTs);

      const groups: any[] = rosterRaw?.athletes ?? [];
      const roster: MlbRosterPlayer[] = [];
      for (const g of groups) {
        const items: any[] = g?.items ?? [];
        for (const a of items) {
          roster.push({
            id: String(a.id ?? ""),
            name: a.displayName ?? a.fullName ?? "",
            jersey: a.jersey ?? null,
            position: a.position?.abbreviation ?? a.position?.name ?? (g.position ?? null),
            bats: a.bats?.abbreviation ?? null,
            throws: a.throws?.abbreviation ?? null,
            age: typeof a.age === "number" ? a.age : null,
            headshot: espnHeadshot(a.headshot?.href ?? null),
          });
        }
      }

      return { team, schedule, roster, stats, leaders, injuries, error: null as string | null };
    } catch (e) {
      return {
        team: null as MlbTeam | null,
        schedule: [] as MlbScheduleGame[],
        roster: [] as MlbRosterPlayer[],
        stats: [] as MlbTeamStat[],
        leaders: [] as MlbTeamLeader[],
        injuries: [] as MlbInjury[],
        error: e instanceof Error ? e.message : "Unknown",
      };
    }
  });

// ───────── Leaders (batting + pitching) ─────────
const BATTING_CATEGORIES: Array<{ key: string; label: string; sortDir?: "asc" | "desc" }> = [
  { key: "homeRuns", label: "Home Runs" },
  { key: "RBIs", label: "Runs Batted In" },
  { key: "hits", label: "Hits" },
  { key: "runs", label: "Runs" },
  { key: "avg", label: "Batting Average" },
  { key: "stolenBases", label: "Stolen Bases" },
  { key: "onBasePct", label: "On-Base %" },
  { key: "slugAvg", label: "Slugging %" },
  { key: "OPS", label: "OPS" },
  { key: "doubles", label: "Doubles" },
  { key: "triples", label: "Triples" },
  { key: "walks", label: "Walks" },
  { key: "totalBases", label: "Total Bases" },
];
const PITCHING_CATEGORIES: Array<{ key: string; label: string; sortDir?: "asc" | "desc" }> = [
  { key: "wins", label: "Wins" },
  { key: "strikeouts", label: "Strikeouts" },
  { key: "ERA", label: "ERA", sortDir: "asc" },
  { key: "WHIP", label: "WHIP", sortDir: "asc" },
  { key: "saves", label: "Saves" },
  { key: "innings", label: "Innings Pitched" },
  { key: "holds", label: "Holds" },
  { key: "qualityStarts", label: "Quality Starts" },
  { key: "strikeoutsPerNineInnings", label: "K / 9" },
];

const STATS_BYATHLETE = "https://site.web.api.espn.com/apis/common/v3/sports/baseball/mlb/statistics/byathlete";

async function fetchLeaderCategory(
  season: number,
  group: "batting" | "pitching",
  key: string,
  sortDir: "asc" | "desc",
  label: string,
): Promise<MlbLeaderCategory | null> {
  try {
    const url = `${STATS_BYATHLETE}?season=${season}&seasontype=2&category=${group}&sort=${group}.${key}:${sortDir}&limit=25`;
    const raw = (await get(url, 60 * 60_000)) as any;
    const athletes: any[] = raw?.athletes ?? [];
    if (!athletes.length) return null;
    const meta = (raw?.categories ?? []).find((c: any) => c?.name === group);
    const idx: number = meta?.names?.indexOf?.(key) ?? -1;
    const entries: MlbLeaderEntry[] = athletes.map((row: any, i: number) => {
      const a = row?.athlete ?? {};
      const cat = (row?.categories ?? []).find((c: any) => c?.name === group);
      const value = idx >= 0 ? (cat?.totals?.[idx] ?? String(cat?.values?.[idx] ?? "")) : "";
      const teamLogo = a?.teamLogos?.[0]?.href ?? null;
      return {
        rank: i + 1,
        athleteId: String(a?.id ?? ""),
        athleteName: a?.displayName ?? a?.shortName ?? "",
        teamAbbr: a?.teamShortName ?? null,
        teamLogo,
        value: String(value ?? ""),
        position: a?.position?.abbreviation ?? null,
        headshot: espnHeadshot(a?.headshot?.href ?? null),
      };
    });
    return { key, label, group, entries };
  } catch {
    return null;
  }
}

async function buildLeadersForSeason(season: number) {
  const [batting, pitching] = await Promise.all([
    Promise.all(BATTING_CATEGORIES.map((c) => fetchLeaderCategory(season, "batting", c.key, c.sortDir ?? "desc", c.label))),
    Promise.all(PITCHING_CATEGORIES.map((c) => fetchLeaderCategory(season, "pitching", c.key, c.sortDir ?? "desc", c.label))),
  ]);
  return {
    batting: batting.filter((c): c is MlbLeaderCategory => !!c && c.entries.length > 0),
    pitching: pitching.filter((c): c is MlbLeaderCategory => !!c && c.entries.length > 0),
  };
}

export const getMlbLeaders = createServerFn({ method: "GET" })
  .inputValidator((d: { season?: number }) => d)
  .handler(async ({ data }) => {
    const { currentSeason } = await import("@/lib/tournament-config");
    const requested = data.season ?? currentSeason("mlb");
    try {
      let used = requested;
      let res = await buildLeadersForSeason(used);
      if (!res.batting.length && !res.pitching.length) {
        used = requested - 1;
        res = await buildLeadersForSeason(used);
      }
      return {
        season: used,
        requestedSeason: requested,
        batting: res.batting,
        pitching: res.pitching,
        error: null as string | null,
      };
    } catch (e) {
      return {
        season: requested,
        requestedSeason: requested,
        batting: [] as MlbLeaderCategory[],
        pitching: [] as MlbLeaderCategory[],
        error: e instanceof Error ? e.message : "Unknown",
      };
    }
  });


// ───────── Athlete bio + career ─────────
export const getMlbAthlete = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    try {
      const [bioRaw, statsRaw] = await Promise.all([
        get(`${CORE}/athletes/${data.id}`, 6 * 60 * 60_000) as Promise<any>,
        get(`${CORE}/athletes/${data.id}/stats`, 60 * 60_000) as Promise<any>,
      ]);
      const a = bioRaw?.athlete ?? bioRaw ?? {};
      const team = a?.team ?? null;
      const athlete: MlbAthlete = {
        id: String(a.id ?? data.id),
        name: a.displayName ?? a.fullName ?? "",
        firstName: a.firstName ?? "",
        lastName: a.lastName ?? "",
        jersey: a.jersey ?? null,
        position: a.position?.abbreviation ?? a.position?.name ?? null,
        bats: a.bats?.displayValue ?? a.bats?.abbreviation ?? null,
        throws: a.throws?.displayValue ?? a.throws?.abbreviation ?? null,
        age: typeof a.age === "number" ? a.age : null,
        height: a.displayHeight ?? null,
        weight: a.displayWeight ?? null,
        birthDate: a.dateOfBirth ?? null,
        birthplace: [a.birthPlace?.city, a.birthPlace?.state, a.birthPlace?.country].filter(Boolean).join(", ") || null,
        experience: a.displayExperience ?? (a.experience?.years != null ? `${a.experience.years} yrs` : null),
        college: a.college?.name ?? null,
        team: team ? {
          id: String(team.id ?? ""),
          name: team.displayName ?? team.name ?? "",
          abbr: team.abbreviation ?? "",
          logo: espnLogo(team.logos?.[0]?.href ?? team.logo ?? null),
        } : null,
        headshot: espnHeadshot(a.headshot?.href ?? null),
        status: a.status?.name ?? null,
      };

      // Career stats: parse the "categories" tree
      const categories: any[] = statsRaw?.categories ?? [];
      // Prefer batting unless player is a pitcher
      const wantPitching = (athlete.position ?? "").toUpperCase().startsWith("P");
      const pick = categories.find((c) => (c?.name ?? "").toLowerCase().includes(wantPitching ? "pitch" : "batt"))
        ?? categories[0];
      let career: MlbCareer = { group: "unknown", headers: [], rows: [] };
      if (pick) {
        const labels: string[] = pick.labels ?? pick.names ?? [];
        const headersFull: string[] = labels.slice(0, 12);
        // statistics typically has season-by-season rows under "splitCategories" or "statistics"
        const statSets: any[] = pick.statistics ?? pick.totals ?? [];
        const rows: MlbCareerRow[] = [];
        for (const s of statSets) {
          const seasonName = s?.season?.displayName ?? s?.season?.year ?? s?.displayName ?? "";
          if (!seasonName) continue;
          const teamName = s?.team?.abbreviation ?? s?.teamShortName ?? "—";
          const stats: Record<string, string> = {};
          const vals: any[] = s?.stats ?? s?.values ?? [];
          headersFull.forEach((h, i) => {
            const v = vals[i];
            stats[h] = v != null ? String(v) : "—";
          });
          rows.push({ season: String(seasonName), team: String(teamName), stats });
        }
        career = {
          group: wantPitching ? "pitching" : "batting",
          headers: headersFull,
          rows: rows.reverse(),
        };
      }

      return { athlete, career, error: null as string | null };
    } catch (e) {
      return {
        athlete: null as MlbAthlete | null,
        career: { group: "unknown", headers: [], rows: [] } as MlbCareer,
        error: e instanceof Error ? e.message : "Unknown",
      };
    }
  });

// ───────── Game Summary (Live Boxscore) ─────────
export type MlbLinescoreTeam = {
  id: string;
  abbr: string;
  name: string;
  shortName: string;
  logo: string | null;
  color: string | null;
  score: number | null;
  hits: number | null;
  errors: number | null;
  record: string | null;
  winner: boolean | null;
  innings: (number | null)[];
};

export type MlbBoxRow = {
  athleteId: string;
  name: string;
  pos: string | null;
  stats: Record<string, string>;
};
export type MlbBoxGroup = {
  teamId: string;
  teamAbbr: string;
  teamLogo: string | null;
  group: "batting" | "pitching" | "fielding";
  headers: string[];
  rows: MlbBoxRow[];
  totals: Record<string, string>;
};

export type MlbScoringPlay = {
  id: string;
  inning: string;        // "Top 5th"
  text: string;
  awayScore: number | null;
  homeScore: number | null;
  teamAbbr: string | null;
};

export type MlbProbable = {
  athleteId: string | null;
  name: string;
  headshot: string | null;
  summary: string | null;  // "5-3, 3.21 ERA"
  teamAbbr: string | null;
};

export type MlbWinProbPoint = {
  idx: number;
  homeWinPct: number;     // 0..1
  inning: string;         // "Top 5th"
  text: string;
  awayScore: number | null;
  homeScore: number | null;
  scoring: boolean;
};

export type MlbPlay = {
  id: string;
  inning: string;            // "Top 5th"
  inningNumber: number;
  isTopInning: boolean;
  text: string;              // play description
  type: string | null;       // "Single", "Strikeout", etc.
  scoring: boolean;
  awayScore: number | null;
  homeScore: number | null;
  outs: number | null;
  batterId: string | null;
  batterName: string | null;
  pitcherId: string | null;
  pitcherName: string | null;
};

export type MlbGameSummary = {
  id: string;
  status: "pre" | "in" | "post";
  statusDetail: string;
  shortDetail: string;
  startTs: number;
  venue: { name: string | null; city: string | null; capacity: number | null; indoor: boolean | null };
  weather: { condition: string | null; temperature: number | null } | null;
  broadcast: string | null;
  odds: { provider: string | null; details: string | null; overUnder: number | null } | null;
  attendance: number | null;
  home: MlbLinescoreTeam;
  away: MlbLinescoreTeam;
  inningCount: number;
  scoringPlays: MlbScoringPlay[];
  boxscore: MlbBoxGroup[];
  probables: { home: MlbProbable | null; away: MlbProbable | null };
  leaders: Array<{ teamAbbr: string; name: string; athleteId: string; headshot: string | null; displayValue: string; label: string }>;
  winProbability: MlbWinProbPoint[];
  plays: MlbPlay[];
};

function pickInnings(team: any): (number | null)[] {
  const linescores: any[] = team?.linescores ?? [];
  return linescores.map((l) => (typeof l?.value === "number" ? l.value : l?.value != null ? Number(l.value) : null));
}

function pickStat(team: any, key: string): number | null {
  const stats: any[] = team?.statistics ?? [];
  const s = stats.find((x) => (x?.name ?? "").toLowerCase() === key.toLowerCase() || (x?.abbreviation ?? "").toLowerCase() === key.toLowerCase());
  if (!s) return null;
  const v = s?.displayValue ?? s?.value;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export const getMlbGame = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }) => {
    try {
      const raw = (await get(`${SITE}/summary?event=${encodeURIComponent(data.id)}`, 15_000)) as any;
      const header = raw?.header ?? {};
      const comp = header?.competitions?.[0] ?? {};
      const competitors: any[] = comp?.competitors ?? [];
      const homeC = competitors.find((c) => c.homeAway === "home") ?? competitors[0] ?? {};
      const awayC = competitors.find((c) => c.homeAway === "away") ?? competitors[1] ?? {};

      const state = comp?.status?.type?.state ?? "pre";
      const status: "pre" | "in" | "post" = state === "in" ? "in" : state === "post" ? "post" : "pre";

      function buildTeam(c: any): MlbLinescoreTeam {
        const t = c?.team ?? {};
        return {
          id: String(t.id ?? ""),
          abbr: t.abbreviation ?? "",
          name: t.displayName ?? t.name ?? "",
          shortName: t.shortDisplayName ?? t.name ?? "",
          logo: espnLogo(t.logos?.[0]?.href ?? t.logo ?? null),
          color: t.color ? `#${t.color}` : null,
          score: c?.score != null ? Number(c.score) : null,
          hits: pickStat(c, "hits"),
          errors: pickStat(c, "errors"),
          record: (c?.record ?? []).find?.((r: any) => r?.type === "total")?.displayValue ?? c?.records?.[0]?.summary ?? null,
          winner: typeof c?.winner === "boolean" ? c.winner : null,
          innings: pickInnings(c),
        };
      }
      const home = buildTeam(homeC);
      const away = buildTeam(awayC);
      const inningCount = Math.max(home.innings.length, away.innings.length, 9);

      // Scoring plays
      const scoringRaw: any[] = raw?.scoringPlays ?? [];
      const scoringPlays: MlbScoringPlay[] = scoringRaw.map((p) => ({
        id: String(p?.id ?? `${p?.period?.number}-${p?.sequenceNumber}`),
        inning: p?.period?.displayValue ?? (p?.period?.number ? `Inning ${p.period.number}` : ""),
        text: p?.text ?? "",
        awayScore: p?.awayScore != null ? Number(p.awayScore) : null,
        homeScore: p?.homeScore != null ? Number(p.homeScore) : null,
        teamAbbr: p?.team?.abbreviation ?? null,
      }));

      // Boxscore — players array per team contains groups
      const boxscoreTeams: any[] = raw?.boxscore?.players ?? [];
      const box: MlbBoxGroup[] = [];
      for (const t of boxscoreTeams) {
        const team = t?.team ?? {};
        const groups: any[] = t?.statistics ?? [];
        for (const g of groups) {
          const groupName = (g?.name ?? g?.type ?? "").toLowerCase();
          const group: "batting" | "pitching" | "fielding" =
            groupName.includes("pitch") ? "pitching"
            : groupName.includes("field") ? "fielding"
            : "batting";
          const headers: string[] = (g?.labels ?? g?.descriptions ?? []).slice(0, 12);
          const athletesRaw: any[] = g?.athletes ?? [];
          const rows: MlbBoxRow[] = athletesRaw.filter((a) => a?.athlete?.id).map((a) => {
            const stats: string[] = a?.stats ?? [];
            const map: Record<string, string> = {};
            headers.forEach((h, i) => { map[h] = stats[i] ?? "—"; });
            return {
              athleteId: String(a.athlete.id),
              name: a.athlete.displayName ?? a.athlete.fullName ?? "",
              pos: a.athlete.position?.abbreviation ?? a.position?.abbreviation ?? null,
              stats: map,
            };
          });
          const totalsArr: string[] = g?.totals ?? [];
          const totals: Record<string, string> = {};
          headers.forEach((h, i) => { totals[h] = totalsArr[i] ?? ""; });
          box.push({
            teamId: String(team.id ?? ""),
            teamAbbr: team.abbreviation ?? "",
            teamLogo: espnLogo(team.logos?.[0]?.href ?? team.logo ?? null),
            group,
            headers,
            rows,
            totals,
          });
        }
      }

      // Probables
      function probableFrom(c: any): MlbProbable | null {
        const p = c?.probables?.[0] ?? c?.probableStarter ?? null;
        if (!p) return null;
        const ath = p?.athlete ?? p ?? {};
        return {
          athleteId: ath?.id ? String(ath.id) : null,
          name: ath?.displayName ?? ath?.fullName ?? "",
          headshot: espnHeadshot(ath?.headshot?.href ?? null),
          summary: p?.statistics?.[0]?.displayValue ?? p?.statusAbbreviation ?? p?.note ?? null,
          teamAbbr: c?.team?.abbreviation ?? null,
        };
      }

      // Game leaders
      const leadersRaw: any[] = raw?.leaders ?? comp?.leaders ?? [];
      const leaders: MlbGameSummary["leaders"] = [];
      for (const teamBlock of leadersRaw) {
        const tAbbr = teamBlock?.team?.abbreviation ?? "";
        const cats: any[] = teamBlock?.leaders ?? [];
        for (const c of cats) {
          const top = c?.leaders?.[0];
          if (!top?.athlete) continue;
          leaders.push({
            teamAbbr: tAbbr,
            name: top.athlete.displayName ?? "",
            athleteId: String(top.athlete.id ?? ""),
            headshot: espnHeadshot(top.athlete.headshot?.href ?? null),
            displayValue: top.displayValue ?? "",
            label: c?.shortDisplayName ?? c?.displayName ?? "",
          });
        }
      }

      // Venue + weather + odds
      const venue = {
        name: raw?.gameInfo?.venue?.fullName ?? comp?.venue?.fullName ?? null,
        city: raw?.gameInfo?.venue?.address?.city ?? null,
        capacity: raw?.gameInfo?.venue?.capacity ?? null,
        indoor: raw?.gameInfo?.venue?.indoor ?? null,
      };
      const weatherRaw = raw?.gameInfo?.weather ?? raw?.weather;
      const weather = weatherRaw ? {
        condition: weatherRaw?.displayValue ?? weatherRaw?.conditionId ?? null,
        temperature: typeof weatherRaw?.temperature === "number" ? weatherRaw.temperature : null,
      } : null;
      const oddsRaw = raw?.pickcenter?.[0] ?? comp?.odds?.[0] ?? null;
      const odds = oddsRaw ? {
        provider: oddsRaw?.provider?.name ?? null,
        details: oddsRaw?.details ?? null,
        overUnder: typeof oddsRaw?.overUnder === "number" ? oddsRaw.overUnder : null,
      } : null;
      const broadcast = (comp?.broadcasts ?? []).map((b: any) => (b?.names ?? [b?.media?.shortName]).filter(Boolean).join("/")).filter(Boolean).join(" · ") || null;
      const attendance = typeof comp?.attendance === "number" ? comp.attendance : null;

      // Win Probability
      const wpRaw: any[] = raw?.winprobability ?? [];
      const playsRaw: any[] = raw?.plays ?? [];
      const playsById = new Map<string, any>();
      for (const p of playsRaw) {
        if (p?.id) playsById.set(String(p.id), p);
      }
      const winProbability: MlbWinProbPoint[] = wpRaw.map((w, idx) => {
        const play = w?.playId ? playsById.get(String(w.playId)) : null;
        return {
          idx,
          homeWinPct: typeof w?.homeWinPercentage === "number" ? w.homeWinPercentage : 0.5,
          inning: play?.period?.displayValue ?? "",
          text: play?.text ?? "",
          awayScore: play?.awayScore != null ? Number(play.awayScore) : null,
          homeScore: play?.homeScore != null ? Number(play.homeScore) : null,
          scoring: !!play?.scoringPlay,
        };
      });

      // Full play-by-play
      const plays: MlbPlay[] = playsRaw.map((p) => {
        const part = p?.participants ?? [];
        const batter = part.find((x: any) => (x?.type ?? "").toLowerCase() === "batter") ?? part[0];
        const pitcher = part.find((x: any) => (x?.type ?? "").toLowerCase() === "pitcher");
        return {
          id: String(p?.id ?? `${p?.period?.number}-${p?.sequenceNumber}`),
          inning: p?.period?.displayValue ?? "",
          inningNumber: p?.period?.number ?? 0,
          isTopInning: !!p?.period?.type?.startsWith?.("T") || (p?.period?.displayValue ?? "").toLowerCase().startsWith("top"),
          text: p?.text ?? "",
          type: p?.type?.text ?? p?.type?.type ?? null,
          scoring: !!p?.scoringPlay,
          awayScore: p?.awayScore != null ? Number(p.awayScore) : null,
          homeScore: p?.homeScore != null ? Number(p.homeScore) : null,
          outs: typeof p?.outs === "number" ? p.outs : null,
          batterId: batter?.athlete?.id ? String(batter.athlete.id) : null,
          batterName: batter?.athlete?.displayName ?? null,
          pitcherId: pitcher?.athlete?.id ? String(pitcher.athlete.id) : null,
          pitcherName: pitcher?.athlete?.displayName ?? null,
        };
      });

      const summary: MlbGameSummary = {
        id: String(header?.id ?? data.id),
        status,
        statusDetail: comp?.status?.type?.detail ?? comp?.status?.type?.description ?? "",
        shortDetail: comp?.status?.type?.shortDetail ?? "",
        startTs: header?.competitions?.[0]?.date ? new Date(header.competitions[0].date).getTime() : 0,
        venue,
        weather,
        broadcast,
        odds,
        attendance,
        home,
        away,
        inningCount,
        scoringPlays,
        boxscore: box,
        probables: { home: probableFrom(homeC), away: probableFrom(awayC) },
        leaders,
        winProbability,
        plays,
      };

      return { summary, error: null as string | null };
    } catch (e) {
      return {
        summary: null as MlbGameSummary | null,
        error: e instanceof Error ? e.message : "Unknown",
      };
    }
  });

// ───────── STANDINGS PRO ─────────
export type MlbStandingRow = {
  teamId: string;
  team: string;
  shortName: string;
  abbr: string;
  logo: string | null;
  seed: number | null;
  wins: number;
  losses: number;
  pct: number | null;
  gamesBack: string | null;
  divisionGamesBack: string | null;
  streak: string | null;
  last10: string | null;
  home: string | null;
  away: string | null;
  runsFor: number | null;
  runsAgainst: number | null;
  runDiff: number | null;
  playoffPct: string | null;
  divisionPct: string | null;
  wildCardPct: string | null;
  magicDivision: number | null;
  magicWildcard: number | null;
};
export type MlbDivision = { name: string; rows: MlbStandingRow[] };
export type MlbLeague = { name: string; abbr: string; divisions: MlbDivision[] };

function rowFromEntry(e: any): MlbStandingRow {
  const stats: any[] = e?.stats ?? [];
  const find = (k: string) =>
    stats.find((s: any) => s?.name === k || s?.shortDisplayName === k);
  const num = (k: string): number | null => {
    const s = find(k);
    return s && typeof s.value === "number" ? s.value : null;
  };
  const str = (k: string): string | null => {
    const s = find(k);
    return s?.displayValue ?? null;
  };
  const t = e?.team ?? {};
  return {
    teamId: String(t.id ?? ""),
    team: t.displayName ?? t.name ?? "",
    shortName: t.shortDisplayName ?? t.name ?? "",
    abbr: t.abbreviation ?? "",
    logo: espnLogo(t.logos?.[0]?.href ?? t.logo ?? null),
    seed: num("playoffSeed"),
    wins: num("wins") ?? 0,
    losses: num("losses") ?? 0,
    pct: num("winPercent"),
    gamesBack: str("gamesBehind"),
    divisionGamesBack: str("divisionGamesBehind"),
    streak: str("streak"),
    last10: str("Last Ten Games") ?? str("lastTenGames"),
    home: str("Home") ?? str("home"),
    away: str("Road") ?? str("Away") ?? str("road"),
    runsFor: num("pointsFor"),
    runsAgainst: num("pointsAgainst"),
    runDiff: num("pointDifferential") ?? num("differential"),
    playoffPct: str("playoffPercent"),
    divisionPct: str("divisionPercent"),
    wildCardPct: str("wildCardPercent"),
    magicDivision: num("magicNumberDivision"),
    magicWildcard: num("magicNumberWildcard"),
  };
}

export const getMlbStandingsPro = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const url = "https://site.web.api.espn.com/apis/v2/sports/baseball/mlb/standings?level=3";
      const raw = (await get(url, 30 * 60_000)) as any;
      const leagues: MlbLeague[] = [];
      for (const lg of raw?.children ?? []) {
        const divisions: MlbDivision[] = [];
        for (const div of lg?.children ?? []) {
          const entries = div?.standings?.entries ?? [];
          const rows = entries.map(rowFromEntry);
          rows.sort((a: MlbStandingRow, b: MlbStandingRow) =>
            (b.pct ?? 0) - (a.pct ?? 0));
          divisions.push({ name: div.name ?? "Division", rows });
        }
        leagues.push({
          name: lg.name ?? "League",
          abbr: lg.abbreviation ?? "",
          divisions,
        });
      }
      return { leagues, error: null as string | null };
    } catch (e) {
      return { leagues: [] as MlbLeague[], error: e instanceof Error ? e.message : "Unknown" };
    }
  });

// ───────── Player search ─────────
export type MlbPlayerSearchHit = {
  id: string;
  name: string;
  position: string | null;
  teamName: string | null;
  teamAbbr: string | null;
  teamLogo: string | null;
  headshot: string | null;
};

export const searchMlbPlayers = createServerFn({ method: "GET" })
  .inputValidator((d: { q: string }) => d)
  .handler(async ({ data }) => {
    const q = (data.q ?? "").trim();
    if (q.length < 2) return { hits: [] as MlbPlayerSearchHit[], error: null as string | null };
    try {
      const url = `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(q)}&limit=25&type=player&sport=baseball&league=mlb`;
      const raw = (await get(url, 10 * 60_000)) as any;
      const results: any[] =
        raw?.results?.[0]?.contents ??
        raw?.results ??
        raw?.items ??
        [];
      const hits: MlbPlayerSearchHit[] = [];
      for (const r of results) {
        const item = r?.athlete ?? r;
        const id = String(item?.id ?? r?.id ?? "");
        if (!id) continue;
        const team = item?.team ?? r?.subtitle ?? null;
        hits.push({
          id,
          name: item?.displayName ?? item?.name ?? r?.title ?? "",
          position: item?.position?.abbreviation ?? null,
          teamName: typeof team === "string" ? team : (team?.displayName ?? team?.name ?? null),
          teamAbbr: typeof team === "object" ? (team?.abbreviation ?? null) : null,
          teamLogo: espnLogo(typeof team === "object" ? (team?.logos?.[0]?.href ?? team?.logo ?? null) : null),
          headshot: espnHeadshot(item?.headshot?.href ?? item?.image?.href ?? r?.image?.url ?? null),
        });
      }
      // Dedupe by id
      const seen = new Set<string>();
      const unique = hits.filter((h) => (seen.has(h.id) ? false : (seen.add(h.id), true)));
      return { hits: unique.slice(0, 20), error: null as string | null };
    } catch (e) {
      return { hits: [] as MlbPlayerSearchHit[], error: e instanceof Error ? e.message : "Unknown" };
    }
  });

// ───────── Athlete Game Log (per-season) ─────────
export type MlbGameLogRow = {
  date: string;             // ISO
  opponentAbbr: string | null;
  opponentLogo: string | null;
  homeAway: "home" | "away" | null;
  result: string | null;    // "W 6-3"
  stats: Record<string, string>;
};

export type MlbGameLogSeason = {
  season: number;
  group: "batting" | "pitching" | "fielding" | "unknown";
  headers: string[];
  rows: MlbGameLogRow[];
};

export const getMlbAthleteGameLog = createServerFn({ method: "GET" })
  .inputValidator((d: { id: string; season?: number }) => d)
  .handler(async ({ data }) => {
    const { currentSeason } = await import("@/lib/tournament-config");
    const season = data.season ?? currentSeason("mlb");
    try {
      const url = `${CORE}/athletes/${data.id}/gamelog?season=${season}`;
      const raw = (await get(url, 15 * 60_000)) as any;

      // ESPN gamelog shape: { events: { [eventId]: {...} }, seasonTypes: [{categories:[{events:[{eventId,stats:[]}]}]}], names:[], labels:[], displayNames:[] }
      const events: Record<string, any> = raw?.events ?? {};
      const seasonTypes: any[] = raw?.seasonTypes ?? [];

      // Pick first season type with events (regular season usually)
      let cat: any = null;
      let labels: string[] = [];
      let groupName: string = "";
      for (const st of seasonTypes) {
        const cats: any[] = st?.categories ?? [];
        for (const c of cats) {
          if ((c?.events?.length ?? 0) > 0) {
            cat = c;
            labels = c?.labels ?? st?.labels ?? raw?.labels ?? raw?.displayNames ?? [];
            groupName = (c?.type ?? c?.name ?? "").toLowerCase();
            break;
          }
        }
        if (cat) break;
      }
      const headers: string[] = (labels ?? []).slice(0, 14).map((s: any) => String(s));
      const group: MlbGameLogSeason["group"] =
        groupName.includes("pitch") ? "pitching" :
        groupName.includes("batt") ? "batting" :
        groupName.includes("field") ? "fielding" : "batting";

      const rows: MlbGameLogRow[] = [];
      const evs: any[] = cat?.events ?? [];
      for (const e of evs) {
        const ev = events[String(e?.eventId ?? "")] ?? {};
        const opp = ev?.opponent ?? {};
        const stats: Record<string, string> = {};
        const vals: any[] = e?.stats ?? [];
        headers.forEach((h, i) => { stats[h] = vals[i] != null ? String(vals[i]) : "—"; });
        rows.push({
          date: ev?.gameDate ?? ev?.date ?? "",
          opponentAbbr: opp?.abbreviation ?? null,
          opponentLogo: opp?.logo ?? opp?.logos?.[0]?.href ?? null,
          homeAway: ev?.atVs === "vs" ? "home" : ev?.atVs === "@" ? "away" : null,
          result: ev?.gameResult && ev?.score ? `${ev.gameResult} ${ev.score}` : (ev?.score ?? null),
          stats,
        });
      }

      return {
        season,
        log: { season, group, headers, rows } as MlbGameLogSeason,
        error: null as string | null,
      };
    } catch (e) {
      return {
        season,
        log: { season, group: "unknown", headers: [], rows: [] } as MlbGameLogSeason,
        error: e instanceof Error ? e.message : "Unknown",
      };
    }
  });

// ───────── POSTSEASON BRACKET ─────────
export type MlbPostseasonGame = {
  id: string;
  date: string;
  startTs: number;
  status: "pre" | "in" | "post";
  statusDetail: string;
  home: { id: string; abbr: string; name: string; logo: string | null; score: number | null; winner: boolean };
  away: { id: string; abbr: string; name: string; logo: string | null; score: number | null; winner: boolean };
};

export type MlbPostseasonSeries = {
  key: string;
  title: string;          // e.g. "American League Division Series"
  round: "Wild Card" | "Division Series" | "League Championship" | "World Series" | "Other";
  league: "AL" | "NL" | "MLB";
  summary: string | null; // "LAD wins 3-1"
  teamA: { id: string; abbr: string; name: string; logo: string | null; wins: number };
  teamB: { id: string; abbr: string; name: string; logo: string | null; wins: number };
  games: MlbPostseasonGame[];
};

function classifyRound(headline: string): { round: MlbPostseasonSeries["round"]; league: MlbPostseasonSeries["league"] } {
  const h = headline.toLowerCase();
  const league: MlbPostseasonSeries["league"] =
    h.includes("american league") || h.startsWith("al ") ? "AL"
    : h.includes("national league") || h.startsWith("nl ") ? "NL"
    : "MLB";
  if (h.includes("world series")) return { round: "World Series", league: "MLB" };
  if (h.includes("championship")) return { round: "League Championship", league };
  if (h.includes("division series")) return { round: "Division Series", league };
  if (h.includes("wild card")) return { round: "Wild Card", league };
  return { round: "Other", league };
}

export const getMlbPostseason = createServerFn({ method: "GET" })
  .inputValidator((d: { year?: number }) => d)
  .handler(async ({ data }) => {
    const year = data.year ?? new Date().getFullYear();
    try {
      const url = `${SITE}/scoreboard?dates=${year}&seasontype=3&limit=200`;
      const raw = (await get(url, 30 * 60_000)) as any;
      const events: any[] = raw?.events ?? [];

      const seriesMap = new Map<string, MlbPostseasonSeries>();

      for (const e of events) {
        const comp = e?.competitions?.[0] ?? {};
        const notes: any[] = comp?.notes ?? [];
        const headline = notes[0]?.headline ?? notes[0]?.title ?? e?.name ?? "";
        const seriesObj = comp?.series ?? null;
        const competitors: any[] = comp?.competitors ?? [];
        const home = competitors.find((c) => c.homeAway === "home") ?? competitors[0] ?? {};
        const away = competitors.find((c) => c.homeAway === "away") ?? competitors[1] ?? {};

        const { round, league } = classifyRound(headline);
        // Build a stable series key: prefer series.competitors id pair (sorted) + headline
        const idA = String(home?.team?.id ?? "");
        const idB = String(away?.team?.id ?? "");
        const pair = [idA, idB].sort().join("-");
        const key = `${headline}::${pair}`;

        const state = comp?.status?.type?.state ?? "pre";
        const status: "pre" | "in" | "post" = state === "in" ? "in" : state === "post" ? "post" : "pre";

        const game: MlbPostseasonGame = {
          id: String(e.id ?? ""),
          date: e?.date ?? "",
          startTs: e?.date ? new Date(e.date).getTime() : 0,
          status,
          statusDetail: comp?.status?.type?.shortDetail ?? "",
          home: {
            id: idA,
            abbr: home?.team?.abbreviation ?? "",
            name: home?.team?.shortDisplayName ?? home?.team?.name ?? "",
            logo: espnLogo(home?.team?.logo ?? home?.team?.logos?.[0]?.href ?? null),
            score: home?.score != null ? Number(home.score) : null,
            winner: !!home?.winner,
          },
          away: {
            id: idB,
            abbr: away?.team?.abbreviation ?? "",
            name: away?.team?.shortDisplayName ?? away?.team?.name ?? "",
            logo: espnLogo(away?.team?.logo ?? away?.team?.logos?.[0]?.href ?? null),
            score: away?.score != null ? Number(away.score) : null,
            winner: !!away?.winner,
          },
        };

        let s = seriesMap.get(key);
        if (!s) {
          s = {
            key,
            title: headline || `${round} ${league}`,
            round,
            league,
            summary: seriesObj?.summary ?? seriesObj?.title ?? null,
            teamA: { id: idA, abbr: game.home.abbr, name: game.home.name, logo: game.home.logo, wins: 0 },
            teamB: { id: idB, abbr: game.away.abbr, name: game.away.name, logo: game.away.logo, wins: 0 },
            games: [],
          };
          seriesMap.set(key, s);
        }
        s.games.push(game);
        if (game.status === "post") {
          if (game.home.winner) {
            if (game.home.id === s.teamA.id) s.teamA.wins++;
            else s.teamB.wins++;
          } else if (game.away.winner) {
            if (game.away.id === s.teamA.id) s.teamA.wins++;
            else s.teamB.wins++;
          }
        }
      }

      const series = Array.from(seriesMap.values()).map((s) => {
        s.games.sort((a, b) => a.startTs - b.startTs);
        if (!s.summary && (s.teamA.wins || s.teamB.wins)) {
          const winner = s.teamA.wins > s.teamB.wins ? s.teamA : s.teamB.wins > s.teamA.wins ? s.teamB : null;
          if (winner) s.summary = `${winner.abbr} wins ${Math.max(s.teamA.wins, s.teamB.wins)}-${Math.min(s.teamA.wins, s.teamB.wins)}`;
        }
        return s;
      });

      const order: MlbPostseasonSeries["round"][] = ["Wild Card", "Division Series", "League Championship", "World Series", "Other"];
      series.sort((a, b) => {
        const ra = order.indexOf(a.round), rb = order.indexOf(b.round);
        if (ra !== rb) return ra - rb;
        if (a.league !== b.league) return a.league.localeCompare(b.league);
        return (a.games[0]?.startTs ?? 0) - (b.games[0]?.startTs ?? 0);
      });

      return { year, series, error: null as string | null };
    } catch (e) {
      return { year, series: [] as MlbPostseasonSeries[], error: e instanceof Error ? e.message : "Unknown" };
    }
  });

// ───────── HISTORICAL SEASON LEADERS (multi-season snapshot) ─────────
export type MlbSeasonLeaderTop = {
  key: string;
  label: string;
  group: "batting" | "pitching";
  top: { athleteId: string; athleteName: string; teamAbbr: string | null; teamLogo: string | null; value: string; headshot: string | null }[];
};

export const getMlbSeasonLeaderSnapshot = createServerFn({ method: "GET" })
  .inputValidator((d: { season: number }) => d)
  .handler(async ({ data }) => {
    try {
      const pickList: Array<{ key: string; label: string; group: "batting" | "pitching"; sortDir?: "asc" | "desc" }> = [
        { key: "homeRuns", label: "Home Runs", group: "batting" },
        { key: "RBIs", label: "RBI", group: "batting" },
        { key: "avg", label: "Batting Average", group: "batting" },
        { key: "hits", label: "Hits", group: "batting" },
        { key: "stolenBases", label: "Stolen Bases", group: "batting" },
        { key: "OPS", label: "OPS", group: "batting" },
        { key: "wins", label: "Wins", group: "pitching" },
        { key: "strikeouts", label: "Strikeouts", group: "pitching" },
        { key: "ERA", label: "ERA", group: "pitching", sortDir: "asc" },
        { key: "saves", label: "Saves", group: "pitching" },
        { key: "WHIP", label: "WHIP", group: "pitching", sortDir: "asc" },
      ];

      const cats = await Promise.all(
        pickList.map((p) => fetchLeaderCategory(data.season, p.group, p.key, p.sortDir ?? "desc", p.label)),
      );
      const out: MlbSeasonLeaderTop[] = [];
      cats.forEach((c, i) => {
        if (!c || !c.entries.length) return;
        const p = pickList[i];
        out.push({
          key: p.key,
          label: p.label,
          group: p.group,
          top: c.entries.slice(0, 5).map((e) => ({
            athleteId: e.athleteId,
            athleteName: e.athleteName,
            teamAbbr: e.teamAbbr,
            teamLogo: e.teamLogo,
            value: e.value,
            headshot: e.headshot,
          })),
        });
      });

      return { season: data.season, categories: out, error: null as string | null };
    } catch (e) {
      return { season: data.season, categories: [] as MlbSeasonLeaderTop[], error: e instanceof Error ? e.message : "Unknown" };
    }
  });

