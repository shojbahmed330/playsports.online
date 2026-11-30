// Phase 3 — Cricket per-team international/tournament history programmatic SEO page.
import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { canonical } from "@/lib/seo/canonical";
import { breadcrumbList, faqPage, ldScript } from "@/lib/seo/jsonld";
import { getCricketTeamHistory, type ChampionRow } from "@/lib/seo/multisport-programmatic";
import { getCricketTeamBySlug } from "@/lib/seo/cricket-entities";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import { relatedForCricketTeam } from "@/lib/seo/related";
import { SportNav } from "@/components/sports/SportNav";
import { CricketSubNav } from "@/components/cricket/CricketSubNav";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { errorMessage } from "@/lib/error-message";

export const Route = createFileRoute("/cricket/team-history/$slug")({
  loader: ({ params }) => {
    const h = getCricketTeamHistory(params.slug);
    if (!h) {
      const team = getCricketTeamBySlug(params.slug);
      if (team) {
        throw redirect({
          to: "/cricket/teams/$slug",
          params: { slug: team.slug },
          statusCode: 301,
        });
      }
      throw notFound();
    }
    return { h };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData)
      return {
        meta: [{ title: "Team history — Cricket" }, { name: "robots", content: "noindex" }],
      };
    const { h } = loaderData;
    const url = canonical(`/cricket/team-history/${params.slug}`);
    const wins = h.championships.length;
    const title = `${h.name} Trophy History — ${wins} title${wins === 1 ? "" : "s"} across ICC & T20 events`;
    const desc = `${h.name} in major cricket tournaments: ${wins} title${wins === 1 ? "" : "s"}, ${h.runnerUps.length} runner-up finish${h.runnerUps.length === 1 ? "" : "es"}. Full trophy history on PlaySports.`;
    const latest = h.championships[0];
    const faqs = [
      {
        q: `How many major cricket titles has ${h.name} won?`,
        a: `${h.name} have won ${wins} major ICC / franchise cricket title${wins === 1 ? "" : "s"} on record.`,
      },
      ...(latest
        ? [
            {
              q: `When did ${h.name} last win a major cricket trophy?`,
              a: `Their most recent title on record was ${latest.seasonLabel}, defeating ${latest.runnerUp}.`,
            },
          ]
        : []),
    ];
    return {
      meta: [
        { title },
        { name: "description", content: desc.slice(0, 158) },
        { property: "og:title", content: title },
        { property: "og:description", content: desc.slice(0, 200) },
        { property: "og:url", content: url },
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: "PlaySports" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc.slice(0, 200) },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        ldScript(
          breadcrumbList([
            { name: "Home", path: "/" },
            { name: "Cricket", path: "/cricket" },
            { name: "History", path: "/cricket/history" },
            { name: h.name, path: `/cricket/team-history/${params.slug}` },
          ]),
        ),
        ldScript(faqPage(faqs)),
      ],
    };
  },
  component: CricketTeamHistoryPage,
  errorComponent: ({ error, reset }) => (
    <div className="min-h-screen">
      <SportNav />
      <CricketSubNav />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <ErrorState
          title="Could not load team history"
          message={errorMessage(error)}
          onRetry={reset}
        />
      </div>
    </div>
  ),
  notFoundComponent: () => (
    <div className="min-h-screen">
      <SportNav />
      <CricketSubNav />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <EmptyState
          title="No trophy history on record"
          description="This team is not in the trophy-history dataset."
          action={
            <Link
              to="/cricket/history"
              className="inline-flex min-h-11 items-center rounded-full bg-[var(--color-accent-cricket)]/15 px-4 text-sm font-bold text-[var(--color-accent-cricket)] ring-1 ring-[var(--color-accent-cricket)]/30"
            >
              See cricket history
            </Link>
          }
        />
      </div>
    </div>
  ),
});

function CricketTeamHistoryPage() {
  const { h } = Route.useLoaderData();
  const team = getCricketTeamBySlug(h.slug);
  const finals = h.championships.length + h.runnerUps.length;
  const latestRunnerUp = [...h.runnerUps].sort((a, b) => b.year - a.year)[0];
  const winRate = finals ? Math.round((h.championships.length / finals) * 100) : null;
  return (
    <div className="min-h-screen">
      <SportNav />
      <CricketSubNav />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10 pb-16 space-y-6">
        <header className="rounded-2xl bg-card ring-1 ring-border p-6">
          <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-bold">
            Cricket · Trophy history
          </div>
          <h1 className="text-3xl font-extrabold text-foreground mt-1">{h.name}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            <b className="text-primary">{h.championships.length}</b> title
            {h.championships.length === 1 ? "" : "s"} · <b>{h.runnerUps.length}</b> runner-up ·{" "}
            <b>{h.appearances}</b> total appearance{h.appearances === 1 ? "" : "s"}
          </p>
          {team ? (
            <Link
              to="/cricket/teams/$slug"
              params={{ slug: team.slug }}
              className="mt-3 inline-flex min-h-11 items-center text-xs text-primary font-semibold hover:underline"
            >
              → {team.name} squad & fixtures
            </Link>
          ) : null}
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-foreground/90">
            {h.name} have won {h.championships.length} major title
            {h.championships.length === 1 ? "" : "s"} and finished as runner-up{" "}
            {h.runnerUps.length} time{h.runnerUps.length === 1 ? "" : "s"} across{" "}
            {h.appearances} tracked tournament appearance
            {h.appearances === 1 ? "" : "s"}.
            {finals > 0 && h.championships.length === 0
              ? ` They have reached ${finals} major final${finals === 1 ? "" : "s"} but are still chasing a first tracked title.`
              : ""}
            {latestRunnerUp
              ? ` Their most recent final was ${latestRunnerUp.seasonLabel}, where they lost to ${latestRunnerUp.champion}${latestRunnerUp.result ? ` (${latestRunnerUp.result})` : ""}.`
              : ""}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Finals" value={finals} />
            <Stat label="Titles" value={h.championships.length} />
            <Stat label="Runner-up" value={h.runnerUps.length} />
            <Stat label="Win rate" value={winRate === null ? "—" : `${winRate}%`} />
          </div>
        </header>

        {h.championships.length > 0 && (
          <section className="rounded-2xl bg-card ring-1 ring-border p-4">
            <h2 className="text-xs uppercase tracking-wider font-bold text-primary mb-3">
              Titles ({h.championships.length})
            </h2>
            <ul className="divide-y divide-border">
              {h.championships.map((c: ChampionRow) => (
                <li key={c.seasonLabel} className="py-2 flex items-baseline gap-3 text-sm">
                  <span className="tabular-nums font-black text-primary w-14">{c.year}</span>
                  <span className="text-foreground">{c.seasonLabel}</span>
                  <span className="text-muted-foreground">
                    def. {c.runnerUp}
                    {c.result ? ` · ${c.result}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {h.runnerUps.length > 0 && (
          <section className="rounded-2xl bg-card ring-1 ring-border p-4">
            <h2 className="text-xs uppercase tracking-wider font-bold text-muted-foreground mb-3">
              Runner-up finishes ({h.runnerUps.length})
            </h2>
            <ul className="divide-y divide-border">
              {h.runnerUps.map((c: ChampionRow) => (
                <li key={c.seasonLabel} className="py-2 flex items-baseline gap-3 text-sm">
                  <span className="tabular-nums font-black text-muted-foreground w-14">
                    {c.year}
                  </span>
                  <span className="text-foreground">{c.seasonLabel}</span>
                  <span className="text-muted-foreground">
                    lost to {c.champion}
                    {c.result ? ` · ${c.result}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!h.championships.length && !h.runnerUps.length && (
          <EmptyState
            title="No finals on record"
            description="This team has no title or runner-up finishes in the tracked tournaments."
          />
        )}
        <div className="text-sm">
          <Link
            to="/cricket/history"
            className="inline-flex min-h-11 items-center text-primary font-semibold hover:underline"
          >
            ← Cricket history
          </Link>
        </div>
        <RelatedLinks title="Explore more cricket teams" links={relatedForCricketTeam(h.slug)} />
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-background/60 px-3 py-2 ring-1 ring-border">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
        {label}
      </div>
      <div className="text-lg font-black tabular-nums text-foreground">{value}</div>
    </div>
  );
}
