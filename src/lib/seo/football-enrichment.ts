// Shared football content helpers for the programmatic pages. The goal is to
// turn one-line template pages into pages with genuinely unique context:
// group tables, tournament context, scoring profiles and teammate lists.
import { getTournament } from "@/data/wc_tournaments";
import {
  teamYearMatches,
  teamYearGoals,
  teamYearCards,
  playerGoals,
  playerCards,
  tournamentMatches,
  yearTopScorers,
  type Match,
} from "@/lib/seo/programmatic";
import type { CampaignSummary } from "@/lib/seo/programmatic-pages";

export type GroupTableRow = {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
};

export type GroupTable = {
  label: string;
  rows: GroupTableRow[];
};

export function tournamentContext(year: number) {
  const t = getTournament(year);
  if (!t) return null;
  return {
    host: t.host,
    champion: t.champion,
    runnerUp: t.runnerUp,
    topScorer: t.topScorer,
    topScorerGoals: t.topScorerGoals,
    teams: t.teams,
    matches: t.matches,
    totalGoals: t.totalGoals,
  };
}

export function groupTableForTeam(team: string, year: number): GroupTable | null {
  const label = teamYearMatches(team, year).find((m) => /^group\b/i.test(m.round ?? ""))?.round;
  if (!label) return null;
  const matches = tournamentMatches(year).filter((m) => m.round === label);
  if (!matches.length) return null;

  const pointsForWin = year >= 1994 ? 3 : 2;
  const table = new Map<string, GroupTableRow>();
  const ensure = (name: string) => {
    const cur = table.get(name) ?? {
      team: name,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      points: 0,
    };
    table.set(name, cur);
    return cur;
  };

  for (const m of matches) {
    const home = ensure(m.home_team);
    const away = ensure(m.away_team);
    home.played++;
    away.played++;
    home.gf += m.home_score;
    home.ga += m.away_score;
    away.gf += m.away_score;
    away.ga += m.home_score;
    if (m.home_score > m.away_score) {
      home.won++;
      away.lost++;
      home.points += pointsForWin;
    } else if (m.home_score < m.away_score) {
      away.won++;
      home.lost++;
      away.points += pointsForWin;
    } else {
      home.drawn++;
      away.drawn++;
      home.points += 1;
      away.points += 1;
    }
  }

  const rows = Array.from(table.values()).map((r) => ({
    ...r,
    gd: r.gf - r.ga,
  }));
  rows.sort(
    (a, b) =>
      b.points - a.points ||
      b.gd - a.gd ||
      b.gf - a.gf ||
      a.team.localeCompare(b.team),
  );

  // FIFA's next tiebreak is head-to-head among the teams still level. A
  // simple alphabetical sort would put Argentina above Bulgaria in 1994 even
  // though Bulgaria beat them 2-0, so build a mini-table for each tie group.
  const ordered: GroupTableRow[] = [];
  let i = 0;
  while (i < rows.length) {
    let j = i + 1;
    while (
      j < rows.length &&
      rows[j].points === rows[i].points &&
      rows[j].gd === rows[i].gd &&
      rows[j].gf === rows[i].gf
    ) {
      j++;
    }
    const tied = rows.slice(i, j);
    if (tied.length > 1) {
      const mini = new Map<string, { points: number; gd: number; gf: number }>();
      for (const t of tied) mini.set(t.team, { points: 0, gd: 0, gf: 0 });
      for (const m of matches) {
        const home = mini.get(m.home_team);
        const away = mini.get(m.away_team);
        if (!home || !away) continue;
        home.gf += m.home_score;
        home.gd += m.home_score - m.away_score;
        away.gf += m.away_score;
        away.gd += m.away_score - m.home_score;
        if (m.home_score > m.away_score) home.points += pointsForWin;
        else if (m.home_score < m.away_score) away.points += pointsForWin;
        else {
          home.points += 1;
          away.points += 1;
        }
      }
      tied.sort((a, b) => {
        const ma = mini.get(a.team)!;
        const mb = mini.get(b.team)!;
        return (
          mb.points - ma.points ||
          mb.gd - ma.gd ||
          mb.gf - ma.gf ||
          a.team.localeCompare(b.team)
        );
      });
    }
    ordered.push(...tied);
    i = j;
  }
  return { label, rows: ordered };
}

export function campaignNarrative(c: CampaignSummary): string {
  const t = getTournament(c.year);
  const top = c.topScorers[0];
  const finish = c.finalPosition ? `finished as ${c.finalPosition}` : "competed";
  const parts = [
    `${c.team} ${finish} at the ${c.year} FIFA World Cup${t?.host ? ` in ${t.host}` : ""}.`,
    `They played ${c.matches.length} match${c.matches.length === 1 ? "" : "es"}, recording ${c.wins} win${c.wins === 1 ? "" : "s"}, ${c.draws} draw${c.draws === 1 ? "" : "s"} and ${c.losses} defeat${c.losses === 1 ? "" : "s"}, scoring ${c.goalsFor} and conceding ${c.goalsAgainst}.`,
  ];
  if (top) {
    parts.push(
      `${top.name} led the scoring with ${top.goals} goal${top.goals === 1 ? "" : "s"}.`,
    );
  }
  if (t?.champion) parts.push(`${t.champion} won the tournament.`);
  return parts.join(" ");
}

export function playerCareerNarrative(
  name: string,
  team: string,
  stats: {
    goalsTotal: number;
    years: number[];
    byYear: Array<{ year: number; goals: number }>;
    pen: number;
    og: number;
    cardsTotal: number;
  },
): string {
  if (!stats.goalsTotal) {
    return `${name} does not have a World Cup goal on record for ${team}.`;
  }
  const best = [...stats.byYear].sort((a, b) => b.goals - a.goals)[0];
  const parts = [
    `${name} scored ${stats.goalsTotal} World Cup goal${stats.goalsTotal === 1 ? "" : "s"} for ${team} across ${stats.years.length} tournament${stats.years.length === 1 ? "" : "s"} (${stats.years.join(", ")}).`,
  ];
  if (stats.pen) parts.push(`${stats.pen} came from the penalty spot.`);
  if (stats.og) parts.push(`${stats.og} were own goals.`);
  if (best && best.goals > 1) {
    parts.push(
      `Their best return was ${best.goals} goals at the ${best.year} tournament.`,
    );
  }
  if (stats.cardsTotal) {
    parts.push(
      `They also picked up ${stats.cardsTotal} card${stats.cardsTotal === 1 ? "" : "s"} at the finals.`,
    );
  }
  return parts.join(" ");
}

export function playerYearNarrative(
  name: string,
  team: string,
  year: number,
  stats: { goals: number; pen: number; og: number; cards: number },
): string {
  const t = getTournament(year);
  const teamMatches = teamYearMatches(team, year);
  const parts = [
    `At the ${year} FIFA World Cup, ${name} scored ${stats.goals} goal${stats.goals === 1 ? "" : "s"} for ${team}${stats.pen ? `, including ${stats.pen} from the penalty spot` : ""}.`,
    `${team} played ${teamMatches.length} match${teamMatches.length === 1 ? "" : "es"} at the tournament.`,
  ];
  if (t?.champion) parts.push(`${t.champion} lifted the trophy.`);
  if (stats.cards) {
    parts.push(
      `${name} also received ${stats.cards} card${stats.cards === 1 ? "" : "s"}.`,
    );
  }
  return parts.join(" ");
}

export function teammateScorers(team: string, year: number, excludeName: string): Array<{ name: string; goals: number }> {
  const map = new Map<string, number>();
  for (const g of teamYearGoals(team, year)) {
    if (g.name === excludeName || g.og) continue;
    map.set(g.name, (map.get(g.name) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([name, goals]) => ({ name, goals }));
}

export function teamCardSummary(team: string, year: number) {
  const cards = teamYearCards(team, year);
  const yellow = cards.filter((c) => c.type !== "red").length;
  const red = cards.filter((c) => c.type === "red").length;
  return { total: cards.length, yellow, red };
}

export function tournamentTopScorers(year: number, limit = 5) {
  return yearTopScorers(year, limit);
}

export function playerGoalBreakdown(name: string, year?: number) {
  const goals = playerGoals(name, year);
  const cards = playerCards(name, year);
  return {
    goals: goals.length,
    penalties: goals.filter((g) => g.pen).length,
    ownGoals: goals.filter((g) => g.og).length,
    openPlay: goals.filter((g) => !g.pen && !g.og).length,
    cards: cards.length,
    yellow: cards.filter((c) => c.type !== "red").length,
    red: cards.filter((c) => c.type === "red").length,
  };
}

export function matchNarrative(m: Match): string {
  const t = getTournament(m.tournament_year);
  const venue = m.stadium ? ` at ${m.stadium}${m.city ? ` in ${m.city}` : ""}` : "";
  const result =
    m.home_score === m.away_score
      ? "the match ended in a draw"
      : `${m.home_score > m.away_score ? m.home_team : m.away_team} won`;
  return `${m.home_team} and ${m.away_team} met in the ${m.round ?? "tournament"} at the ${m.tournament_year} FIFA World Cup${venue}. The match finished ${m.home_score}–${m.away_score}; ${result}.${t?.champion ? ` ${t.champion} won the tournament.` : ""}`;
}
