import { errorMessage } from "@/lib/error-message";
import { evergreenHeaders } from "@/lib/seo/cache-headers";
import { createFileRoute, notFound, Link, redirect } from "@tanstack/react-router";
import {
  getCampaignSummary,
  listCampaignSlugs,
  type CampaignSummary,
} from "@/lib/seo/programmatic-pages";
import { findTeam, slugify } from "@/lib/seo/programmatic";
import { canonical } from "@/lib/seo/canonical";
import { breadcrumbList, faqPage, articlePage, ldScript } from "@/lib/seo/jsonld";
import { AdSlot } from "@/components/ads/AdSlot";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { relatedCampaigns } from "@/lib/seo/related";
import {
  campaignNarrative,
  groupTableForTeam,
  teamCardSummary,
  tournamentContext,
} from "@/lib/seo/football-enrichment";

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const Route = createFileRoute("/football/campaigns/$slug")({
  headers: evergreenHeaders,
  loader: ({ params }) => {
    const c = getCampaignSummary(params.slug);
    if (!c) {
      // Old links sometimes use the pre-1990 team name with a modern year
      // (e.g. west-germany-world-cup-2022). Send those to the modern campaign
      // when it exists, otherwise to the team's current page.
      const normalized = params.slug.replace(
        /^west-germany-world-cup-/,
        "germany-world-cup-",
      );
      if (normalized !== params.slug && getCampaignSummary(normalized)) {
        throw redirect({
          to: "/football/campaigns/$slug",
          params: { slug: normalized },
          statusCode: 301,
        });
      }
      const m = params.slug.match(/^(.+)-world-cup-\d{4}$/);
      if (m) {
        const teamSlug = m[1] === "west-germany" ? "germany" : m[1];
        const team = findTeam("football_wc", teamSlug);
        if (team) {
          throw redirect({
            to: "/football/teams/$slug",
            params: { slug: team.slug },
            statusCode: 301,
          });
        }
      }
      throw notFound();
    }
    return c;
  },
  head: ({ params, loaderData }) => {
    if (!loaderData)
      return { meta: [{ title: "Not found" }, { name: "robots", content: "noindex" }] };
    const c = loaderData;
    const path = `/football/campaigns/${params.slug}`;
    const title = `${c.team} at the ${c.year} FIFA World Cup — Campaign, Results & Top Scorers | PlaySports`;
    const summary = c.finalPosition
      ? `${c.team} finished as ${c.finalPosition} at the ${c.year} FIFA World Cup.`
      : `${c.team}'s ${c.year} FIFA World Cup campaign.`;
    const desc = `${summary} Record: ${c.wins}W–${c.draws}D–${c.losses}L, ${c.goalsFor} scored, ${c.goalsAgainst} conceded across ${c.matches.length} matches.`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:url", content: canonical(path) },
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: "PlaySports" },
        { property: "og:image", content: `https://www.playsports.online/og/team/${params.slug}.png` },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
      ],
      links: [{ rel: "canonical", href: canonical(path) }],
      scripts: [
        ldScript(
          breadcrumbList([
            { name: "Home", path: "/" },
            { name: "Football", path: "/football" },
            { name: "Campaigns", path: "/football/campaigns" },
            { name: `${c.team} ${c.year}`, path },
          ]),
        ),
        ldScript(
          faqPage([
            {
              q: `How did ${c.team} finish at the ${c.year} World Cup?`,
              a: c.finalPosition
                ? `${c.team} finished as ${c.finalPosition} with a record of ${c.wins} wins, ${c.draws} draws, and ${c.losses} losses.`
                : `${c.team} played ${c.matches.length} matches at the ${c.year} World Cup, going ${c.wins}W-${c.draws}D-${c.losses}L.`,
            },
            {
              q: `Who was ${c.team}'s top scorer at the ${c.year} World Cup?`,
              a: c.topScorers[0]
                ? `${c.topScorers[0].name} led ${c.team} with ${c.topScorers[0].goals} goal${c.topScorers[0].goals === 1 ? "" : "s"}.`
                : `Individual scorers for this ${c.team} campaign are not on record.`,
            },
            {
              q: `How many matches did ${c.team} play at the ${c.year} World Cup?`,
              a: `${c.team} played ${c.matches.length} match${c.matches.length === 1 ? "" : "es"} at the ${c.year} tournament, scoring ${c.goalsFor} and conceding ${c.goalsAgainst}.`,
            },
          ]),
        ),
        ldScript(
          articlePage({
            headline: `${c.team} at the ${c.year} FIFA World Cup`,
            description: desc,
            path,
            articleSection: "World Cup Campaigns",
            keywords: [c.team, `World Cup ${c.year}`, "campaign", "results", "top scorers"],
            speakableSelectors: ["h1", "[data-speakable]"],
          }),
        ),
      ],
    };
  },
  component: CampaignPage,
  errorComponent: ({ error, reset }) => (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <ErrorState
        title="Could not load this campaign"
        message={errorMessage(error)}
        onRetry={reset}
      />
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <EmptyState
        title="Campaign not found"
        description="This World Cup campaign is not in the archive."
      />
    </div>
  ),
});

function CampaignPage() {
  const c = Route.useLoaderData();
  const otherYears = listCampaignSlugs()
    .filter((x) => x.team === c.team && x.year !== c.year)
    .slice(0, 12);
  const narrative = campaignNarrative(c);
  const group = groupTableForTeam(c.team, c.year);
  const context = tournamentContext(c.year);
  const cards = teamCardSummary(c.team, c.year);

  return (
    <div className="container mx-auto max-w-4xl px-4 py-6 pb-20">
      <nav className="mb-3 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/" className="hover:underline">
          Home
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link to="/football" className="hover:underline">
          Football
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link to="/football/campaigns" className="hover:underline">
          Campaigns
        </Link>
      </nav>
      <h1 className="mb-2 text-2xl font-bold md:text-3xl">
        {c.team} at the {c.year} FIFA World Cup
      </h1>
      <p className="mb-3 text-muted-foreground" data-speakable>
        {c.finalPosition ? `Finished as ${c.finalPosition}. ` : ""}Record {c.wins}W–{c.draws}D–
        {c.losses}L across {c.matches.length} matches ({c.goalsFor} for, {c.goalsAgainst} against).
      </p>
      <p className="mb-6 max-w-3xl text-sm leading-relaxed">{narrative}</p>

      <div className="mb-6 grid grid-cols-3 gap-3">
        <StatCard label="Wins" value={c.wins} />
        <StatCard label="Draws" value={c.draws} />
        <StatCard label="Losses" value={c.losses} />
        <StatCard label="Goals For" value={c.goalsFor} />
        <StatCard label="Goals Against" value={c.goalsAgainst} />
        <StatCard label="Matches" value={c.matches.length} />
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">Match results</h2>
        {c.matches.length === 0 ? (
          <EmptyState
            title="No match results recorded"
            description="Match results for this campaign are not in the archive."
          />
        ) : (
          <div className="divide-y divide-border rounded-2xl border border-border bg-card/40">
            {c.matches.map((m: CampaignSummary["matches"][number], i: number) => {
              const isHome = m.home_team === c.team;
              const my = isHome ? m.home_score : m.away_score;
              const op = isHome ? m.away_score : m.home_score;
              const opp = isHome ? m.away_team : m.home_team;
              const result = my > op ? "W" : my < op ? "L" : "D";
              const resultColor =
                result === "W"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : result === "L"
                    ? "bg-red-500/15 text-red-400"
                    : "bg-yellow-500/15 text-yellow-400";
              return (
                <div key={i} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span
                      className={`grid size-6 place-items-center rounded-full text-[11px] font-bold ${resultColor}`}
                    >
                      {result}
                    </span>
                    <div>
                      <div className="font-semibold">
                        vs{" "}
                        <Link
                          to="/football/teams/$slug"
                          params={{ slug: slugify(opp) }}
                          className="inline-flex min-h-11 items-center hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {opp}
                        </Link>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {m.round ?? "Group Stage"}
                        {m.match_date ? ` · ${formatDate(m.match_date)}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="text-lg font-bold tabular-nums">
                    {my}–{op}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {group && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">{group.label} table</h2>
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-sm">
              <caption className="sr-only">
                {group.label} standings at the {c.year} FIFA World Cup
              </caption>
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left">Team</th>
                  <th scope="col" className="px-2 py-2 text-right">P</th>
                  <th scope="col" className="px-2 py-2 text-right">W</th>
                  <th scope="col" className="px-2 py-2 text-right">D</th>
                  <th scope="col" className="px-2 py-2 text-right">L</th>
                  <th scope="col" className="px-2 py-2 text-right">GF</th>
                  <th scope="col" className="px-2 py-2 text-right">GA</th>
                  <th scope="col" className="px-2 py-2 text-right">GD</th>
                  <th scope="col" className="px-2 py-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((r) => (
                  <tr
                    key={r.team}
                    className={`border-t border-border ${r.team === c.team ? "bg-gold/10 font-semibold" : ""}`}
                  >
                    <td className="px-3 py-2">{r.team}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.played}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.won}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.drawn}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.lost}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.gf}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.ga}</td>
                    <td className="px-2 py-2 text-right tabular-nums">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                    <td className="px-2 py-2 text-right font-bold tabular-nums">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Points use the {c.year >= 1994 ? "3" : "2"}-points-for-a-win rule of the era.
          </p>
        </section>
      )}

      {context && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Tournament context</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Host", value: context.host },
              { label: "Champion", value: context.champion },
              { label: "Top scorer", value: `${context.topScorer} (${context.topScorerGoals})` },
              { label: "Goals", value: String(context.totalGoals) },
            ].map((x) => (
              <div key={x.label} className="rounded-xl border border-border bg-card/60 px-4 py-3">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {x.label}
                </div>
                <div className="mt-1 text-sm font-bold">{x.value}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {context.teams} teams played {context.matches} matches. {c.team} collected{" "}
            {cards.total} card{cards.total === 1 ? "" : "s"} ({cards.yellow} yellow, {cards.red} red).
          </p>
        </section>
      )}

      {c.topScorers.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">
            Top scorers for {c.team} in {c.year}
          </h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card/40">
            {c.topScorers.map((s: CampaignSummary["topScorers"][number]) => (
              <li key={s.name} className="flex items-center justify-between px-4 py-3 text-sm">
                <Link
                  to="/football/players/$slug"
                  params={{ slug: slugify(s.name) }}
                  className="inline-flex min-h-11 items-center font-medium hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {s.name}
                </Link>
                <span className="font-bold tabular-nums">
                  {s.goals} goal{s.goals === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AdSlot slot="in_content" />

      {otherYears.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Other {c.team} World Cup campaigns</h2>
          <div className="flex flex-wrap gap-2">
            {otherYears.map((o) => (
              <Link
                key={o.slug}
                to="/football/campaigns/$slug"
                params={{ slug: o.slug }}
                className="inline-flex min-h-11 items-center rounded-full bg-muted px-3 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {o.year}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6">
        <Link
          to="/football/top-scorers/$year"
          params={{ year: String(c.year) }}
          className="inline-flex min-h-11 items-center text-sm text-gold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          → See the full {c.year} World Cup top scorers →
        </Link>
      </section>

      <RelatedLinks
        title={`Explore more about ${c.team} and the ${c.year} World Cup`}
        links={relatedCampaigns(`${slugify(c.team)}-world-cup-${c.year}`, 14)}
      />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card/60 px-4 py-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
    </div>
  );
}
