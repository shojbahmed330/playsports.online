import { errorMessage } from "@/lib/error-message";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { getMatchBySlug, findHighlightUrl } from "@/lib/seo/entities";
import { slugify } from "@/lib/seo/programmatic";
import { canonical } from "@/lib/seo/canonical";
import { breadcrumbList, sportsEvent, faqPage, ldScript } from "@/lib/seo/jsonld";
import { AdSlot } from "@/components/ads/AdSlot";
import { getRecapLinkForMatch } from "@/lib/news.server";
import { MatchRecapCard } from "@/components/news/MatchRecapCard";
import { relatedMatches } from "@/lib/seo/related";
import { EmptyState, ErrorState } from "@/components/ui/state";
import {
  groupTableForTeam,
  matchNarrative,
  tournamentContext,
} from "@/lib/seo/football-enrichment";

function formatDate(value?: string | null): string {
  if (!value) return "";
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const Route = createFileRoute("/football/matches/$slug")({
  loader: async ({ params }) => {
    const m = getMatchBySlug(params.slug);
    if (!m) throw notFound();
    const highlight = findHighlightUrl(m.home_team, m.away_team);
    const recap = await getRecapLinkForMatch("football", params.slug);
    return { match: m, highlight, recap };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Match not found" }, { name: "robots", content: "noindex" }] };
    }
    const { match: m } = loaderData;
    const path = `/football/matches/${params.slug}`;
    const winner =
      m.home_score > m.away_score
        ? m.home_team
        : m.away_score > m.home_score
          ? m.away_team
          : "Draw";
    const title = `${m.home_team} ${m.home_score}–${m.away_score} ${m.away_team} — FIFA World Cup ${m.tournament_year} Match Result | PlaySports`;
    const desc = `${m.home_team} vs ${m.away_team} at the ${m.tournament_year} FIFA World Cup${m.round ? ` (${m.round})` : ""}. Final score ${m.home_score}–${m.away_score}${m.stadium ? `, played at ${m.stadium}${m.city ? ", " + m.city : ""}` : ""}. ${winner === "Draw" ? "Match ended in a draw." : `${winner} won.`}`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:url", content: canonical(path) },
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: "PlaySports" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
      ],
      links: [{ rel: "canonical", href: canonical(path) }],
      scripts: [
        ldScript(
          sportsEvent({
            name: `${m.home_team} vs ${m.away_team}`,
            path,
            sport: "Football",
            startDate: m.match_date,
            homeTeam: m.home_team,
            awayTeam: m.away_team,
            location: m.stadium ? `${m.stadium}${m.city ? ", " + m.city : ""}` : undefined,
            status: "ended",
          }),
        ),
        ldScript(
          breadcrumbList([
            { name: "Home", path: "/" },
            { name: "Football", path: "/football" },
            {
              name: `World Cup ${m.tournament_year}`,
              path: `/archive/football_wc/${m.tournament_year}`,
            },
            { name: `${m.home_team} vs ${m.away_team}`, path },
          ]),
        ),
        ldScript(
          faqPage([
            {
              q: `Who won ${m.home_team} vs ${m.away_team}?`,
              a: `${winner === "Draw" ? `The match ended ${m.home_score}–${m.away_score} — a draw.` : `${winner} won ${m.home_score}–${m.away_score}.`}`,
            },
            {
              q: `When was ${m.home_team} vs ${m.away_team} played?`,
              a: `The match was played on ${m.match_date ? formatDate(m.match_date) : `during the ${m.tournament_year} FIFA World Cup`}${m.round ? ` in the ${m.round}` : ""}.`,
            },
            {
              q: `Where was ${m.home_team} vs ${m.away_team} played?`,
              a: m.stadium
                ? `The match was played at ${m.stadium}${m.city ? " in " + m.city : ""}.`
                : `Venue details for this match are not on record.`,
            },
          ]),
        ),
      ],
    };
  },
  component: MatchSlugPage,
  errorComponent: ({ error, reset }) => (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <ErrorState title="Could not load this match" message={errorMessage(error)} onRetry={reset} />
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <EmptyState
        title="Match not found"
        description="This World Cup match is not in the archive."
      />
    </div>
  ),
});

function MatchSlugPage() {
  const { match: m, highlight, recap } = Route.useLoaderData();
  const ytId = highlight?.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{11})/)?.[1];
  const narrative = matchNarrative(m);
  const context = tournamentContext(m.tournament_year);
  const group = groupTableForTeam(m.home_team, m.tournament_year);
  return (
    <div className="container mx-auto px-4 py-6 pb-20 max-w-4xl">
      <nav className="text-xs text-muted-foreground mb-3" aria-label="Breadcrumb">
        <Link to="/" className="hover:underline">
          Home
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link to="/football" className="hover:underline">
          Football
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link
          to="/archive/$sport/$year"
          params={{ sport: "football_wc", year: String(m.tournament_year) }}
          className="hover:underline"
        >
          World Cup {m.tournament_year}
        </Link>
      </nav>

      <h1 className="text-2xl md:text-3xl font-bold mb-2">
        {m.home_team} {m.home_score}–{m.away_score} {m.away_team}
      </h1>
      <p className="text-muted-foreground mb-3" data-speakable>
        FIFA World Cup {m.tournament_year}
        {m.round ? ` · ${m.round}` : ""}
        {m.match_date ? ` · ${formatDate(m.match_date)}` : ""}
        {m.stadium ? ` · ${m.stadium}${m.city ? ", " + m.city : ""}` : ""}
      </p>

      <p className="max-w-3xl text-sm leading-relaxed text-foreground/90 mb-4">{narrative}</p>

      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <Link
          to="/football/campaigns/$slug"
          params={{ slug: `${slugify(m.home_team)}-world-cup-${m.tournament_year}` }}
          className="inline-flex min-h-11 items-center rounded-full bg-muted px-3 text-xs font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {m.home_team} campaign
        </Link>
        <Link
          to="/football/campaigns/$slug"
          params={{ slug: `${slugify(m.away_team)}-world-cup-${m.tournament_year}` }}
          className="inline-flex min-h-11 items-center rounded-full bg-muted px-3 text-xs font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {m.away_team} campaign
        </Link>
        <Link
          to="/football/tournaments/$year"
          params={{ year: String(m.tournament_year) }}
          className="inline-flex min-h-11 items-center rounded-full bg-muted px-3 text-xs font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          World Cup {m.tournament_year}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <TeamCard team={m.home_team} score={m.home_score} />
        <TeamCard team={m.away_team} score={m.away_score} />
      </div>

      {ytId && (
        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-3">Match Highlights</h2>
          <div className="aspect-video overflow-hidden rounded-lg border">
            <iframe
              className="h-full w-full"
              loading="lazy"
              src={`https://www.youtube-nocookie.com/embed/${ytId}`}
              title={`${m.home_team} vs ${m.away_team} highlights`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </section>
      )}

      {recap && <MatchRecapCard recap={recap} />}

      <AdSlot slot="in_content" />

      <section className="mt-8">
        <h2 className="text-xl font-semibold mb-3">Frequently asked</h2>
        <div className="space-y-3">
          {[
            {
              q: `Who won ${m.home_team} vs ${m.away_team}?`,
              a:
                m.home_score === m.away_score
                  ? `The match ended ${m.home_score}–${m.away_score} — a draw.`
                  : `${m.home_score > m.away_score ? m.home_team : m.away_team} won ${m.home_score}–${m.away_score}.`,
            },
            {
              q: `When was the match played?`,
              a: `${m.match_date ? formatDate(m.match_date) : `During the ${m.tournament_year} FIFA World Cup`}${m.round ? ` in the ${m.round}` : ""}.`,
            },
            {
              q: `Where was it played?`,
              a: m.stadium
                ? `${m.stadium}${m.city ? " in " + m.city : ""}.`
                : `Venue not on record.`,
            },
          ].map((f) => (
            <details key={f.q} className="rounded-lg border px-4 py-3">
              <summary className="font-medium cursor-pointer">{f.q}</summary>
              <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold mb-3">
          Related matches from World Cup {m.tournament_year}
        </h2>
        <div className="flex flex-wrap gap-2">
          {relatedMatches(m, 12).map((x) => (
            <a
              key={x.href}
              href={x.href}
              className="inline-flex min-h-11 items-center rounded-full bg-muted px-3 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {x.label.replace(" — ", " · ")}
            </a>
          ))}
        </div>
      </section>

      {context && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold mb-3">Tournament context</h2>
          <p className="text-sm text-muted-foreground">
            Host: <strong>{context.host}</strong> · Champion: <strong>{context.champion}</strong> ·
            Top scorer: <strong>{context.topScorer}</strong> ({context.topScorerGoals} goals) ·{" "}
            {context.teams} teams, {context.matches} matches, {context.totalGoals} goals.
          </p>
        </section>
      )}

      {group && (
        <section className="mt-8">
          <h2 className="text-xl font-semibold mb-3">{group.label} table</h2>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left">Team</th>
                  <th scope="col" className="px-2 py-2 text-right">P</th>
                  <th scope="col" className="px-2 py-2 text-right">W</th>
                  <th scope="col" className="px-2 py-2 text-right">D</th>
                  <th scope="col" className="px-2 py-2 text-right">L</th>
                  <th scope="col" className="px-2 py-2 text-right">GF</th>
                  <th scope="col" className="px-2 py-2 text-right">GA</th>
                  <th scope="col" className="px-2 py-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((r) => (
                  <tr key={r.team} className="border-t border-border">
                    <td className="px-3 py-2">{r.team}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.played}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.won}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.drawn}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.lost}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.gf}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.ga}</td>
                    <td className="px-2 py-2 text-right font-bold tabular-nums">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function TeamCard({ team, score }: { team: string; score: number }) {
  return (
    <Link
      to="/football/teams/$slug"
      params={{ slug: slugify(team) }}
      className="rounded-lg border p-4 text-center hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="text-sm text-muted-foreground">{team}</div>
      <div className="text-4xl font-bold">{score}</div>
    </Link>
  );
}
