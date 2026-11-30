import { errorMessage } from "@/lib/error-message";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { findH2H, h2hMatches } from "@/lib/seo/programmatic";
import { canonical } from "@/lib/seo/canonical";
import { breadcrumbList, faqPage, ldScript } from "@/lib/seo/jsonld";
import { AffiliateStrip } from "@/components/affiliates/AffiliateStrip";
import { AdSlot } from "@/components/ads/AdSlot";
import { EmptyState, ErrorState } from "@/components/ui/state";

function formatDate(value?: string): string {
  if (!value) return "";
  const d = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const Route = createFileRoute("/vs/$sport/$matchup")({
  loader: ({ params }) => {
    const h = findH2H(params.sport, params.matchup);
    if (!h) throw notFound();
    return { h2h: h, matches: h2hMatches(h.teamA, h.teamB) };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) return {};
    const { h2h, matches } = loaderData;
    const path = `/vs/${params.sport}/${params.matchup}`;
    // compute tallies for FAQ answers
    let aW = 0,
      bW = 0,
      dr = 0;
    matches.forEach(
      (m: {
        home_team: string;
        away_team: string;
        home_score: number;
        away_score: number;
        tournament_year: number;
      }) => {
        const aHome = m.home_team === h2h.teamA;
        const aS = aHome ? m.home_score : m.away_score;
        const bS = aHome ? m.away_score : m.home_score;
        if (aS > bS) aW++;
        else if (aS < bS) bW++;
        else dr++;
      },
    );
    const lastM = matches[matches.length - 1] as
      | {
          home_team: string;
          away_team: string;
          home_score: number;
          away_score: number;
          tournament_year: number;
        }
      | undefined;
    const lastStr = lastM
      ? `Their most recent World Cup meeting was at the ${lastM.tournament_year} tournament: ${lastM.home_team} ${lastM.home_score}–${lastM.away_score} ${lastM.away_team}.`
      : "No previous World Cup meeting on record.";
    const title = `${h2h.teamA} vs ${h2h.teamB} — World Cup Head-to-Head Record | PlaySports`;
    const desc = `${h2h.teamA} vs ${h2h.teamB} at the FIFA World Cup: ${matches.length} meeting${matches.length === 1 ? "" : "s"}, ${h2h.teamA} ${aW}W · ${dr}D · ${h2h.teamB} ${bW}W. Full history, scores and tournaments.`;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:url", content: canonical(path) },
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: "PlaySports" },
        { property: "og:image", content: `https://www.playsports.online/og/vs/${params.matchup}.png` },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
        { name: "twitter:image", content: `https://www.playsports.online/og/vs/${params.matchup}.png` },
      ],
      links: [{ rel: "canonical", href: canonical(path) }],
      scripts: [
        ldScript(
          breadcrumbList([
            { name: "Home", path: "/" },
            { name: "Football", path: "/football" },
            { name: `${h2h.teamA} vs ${h2h.teamB}`, path },
          ]),
        ),
        ldScript(
          faqPage([
            {
              q: `How many times have ${h2h.teamA} and ${h2h.teamB} met at the World Cup?`,
              a: `${h2h.teamA} and ${h2h.teamB} have met ${matches.length} time${matches.length === 1 ? "" : "s"} at the FIFA World Cup finals.`,
            },
            {
              q: `What is the ${h2h.teamA} vs ${h2h.teamB} World Cup head-to-head record?`,
              a: `${h2h.teamA} ${aW} wins, ${h2h.teamB} ${bW} wins, ${dr} draw${dr === 1 ? "" : "s"} across ${matches.length} World Cup meeting${matches.length === 1 ? "" : "s"}.`,
            },
            { q: `When did ${h2h.teamA} last play ${h2h.teamB} at the World Cup?`, a: lastStr },
          ]),
        ),
      ],
    };
  },

  component: H2HPage,
  errorComponent: ({ error, reset }) => (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <ErrorState
        title="Could not load this matchup"
        message={errorMessage(error)}
        onRetry={reset}
      />
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <EmptyState
        title="Matchup not found"
        description="These teams do not have a World Cup head-to-head page."
        action={
          <Link
            to="/football"
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Football hub
          </Link>
        }
      />
    </div>
  ),
});

function H2HPage() {
  const { h2h, matches } = Route.useLoaderData();
  // tally
  let aW = 0,
    bW = 0,
    dr = 0,
    aG = 0,
    bG = 0;
  matches.forEach((m: any) => {
    const aHome = m.home_team === h2h.teamA;
    const aScore = aHome ? m.home_score : m.away_score;
    const bScore = aHome ? m.away_score : m.home_score;
    aG += aScore;
    bG += bScore;
    if (aScore > bScore) aW++;
    else if (aScore < bScore) bW++;
    else dr++;
  });
  const latest = matches[matches.length - 1];
  const biggest = matches.reduce((best: any, m: any) => {
    if (!best) return m;
    return Math.abs(m.home_score - m.away_score) >
      Math.abs(best.home_score - best.away_score)
      ? m
      : best;
  }, null);
  const years = Array.from(new Set(matches.map((m: any) => m.tournament_year))).slice(-8);

  return (
    <div className="container mx-auto px-4 py-6 pb-20 max-w-4xl">
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex flex-wrap items-center text-xs text-muted-foreground"
      >
        <Link
          to="/"
          className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Home
        </Link>
        <span aria-hidden="true"> / </span>
        <Link
          to="/football"
          className="inline-flex min-h-11 items-center hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Football
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground" aria-current="page">
          H2H
        </span>
      </nav>
      <h1 className="text-3xl font-bold mb-2">
        {h2h.teamA} vs {h2h.teamB}
      </h1>
      <p className="text-muted-foreground mb-6">
        FIFA World Cup head-to-head record across {matches.length} meeting
        {matches.length === 1 ? "" : "s"}.
      </p>

      <div className="grid grid-cols-3 gap-3 mb-6 text-center">
        <div className="rounded-lg border p-4">
          <div className="text-xs text-muted-foreground">{h2h.teamA} wins</div>
          <div className="text-3xl font-bold">{aW}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-xs text-muted-foreground">Draws</div>
          <div className="text-3xl font-bold">{dr}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-xs text-muted-foreground">{h2h.teamB} wins</div>
          <div className="text-3xl font-bold">{bW}</div>
        </div>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Aggregate goals: {h2h.teamA} {aG} — {bG} {h2h.teamB}
      </p>

      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-foreground/90">
        {h2h.teamA} and {h2h.teamB} have met {matches.length} time
        {matches.length === 1 ? "" : "s"} at the FIFA World Cup. {h2h.teamA} have {aW} win
        {aW === 1 ? "" : "s"}, {h2h.teamB} have {bW}, with {dr} draw{dr === 1 ? "" : "s"}.
        {latest
          ? ` The most recent meeting was ${latest.home_team} ${latest.home_score}–${latest.away_score} ${latest.away_team} at the ${latest.tournament_year} tournament.`
          : ""}
        {biggest
          ? ` The biggest margin was ${biggest.home_team} ${biggest.home_score}–${biggest.away_score} ${biggest.away_team} in ${biggest.tournament_year}.`
          : ""}
      </p>

      <AffiliateStrip placement="inline" sport={Route.useParams().sport} />

      <section className="mt-8">
        <h2 className="text-xl font-semibold mb-3">All Meetings</h2>
        {matches.length === 0 ? (
          <EmptyState
            title="No meetings on record"
            description="These teams have not met at the World Cup finals."
          />
        ) : (
          <ul className="space-y-2">
            {matches.map((m: any, i: number) => (
              <li
                key={i}
                className="flex justify-between rounded-xl border border-border bg-card/40 px-3 py-2 text-sm"
              >
                <span>
                  <span className="block">
                    {[formatDate(m.match_date), `WC ${m.tournament_year}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {[m.round, m.stadium, m.city].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="font-medium">
                  {m.home_team} {m.home_score}–{m.away_score} {m.away_team}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AdSlot slot="in_content" />

      <section className="mt-8 flex gap-2">
        <Link
          to="/football/teams/$slug"
          params={{ slug: slug(h2h.teamA) }}
          className="inline-flex min-h-11 items-center rounded-xl border border-border px-3 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          View {h2h.teamA}
        </Link>
        <Link
          to="/football/teams/$slug"
          params={{ slug: slug(h2h.teamB) }}
          className="inline-flex min-h-11 items-center rounded-xl border border-border px-3 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          View {h2h.teamB}
        </Link>
      </section>

      {years.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-semibold">Campaigns at those World Cups</h2>
          <div className="flex flex-wrap gap-2">
            {years.map((year: number) => (
              <span key={year} className="flex flex-wrap gap-2">
                <Link
                  to="/football/campaigns/$slug"
                  params={{ slug: `${slug(h2h.teamA)}-world-cup-${year}` }}
                  className="inline-flex min-h-11 items-center rounded-full bg-muted px-3 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {h2h.teamA} {year}
                </Link>
                <Link
                  to="/football/campaigns/$slug"
                  params={{ slug: `${slug(h2h.teamB)}-world-cup-${year}` }}
                  className="inline-flex min-h-11 items-center rounded-full bg-muted px-3 text-xs hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {h2h.teamB} {year}
                </Link>
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function slug(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
