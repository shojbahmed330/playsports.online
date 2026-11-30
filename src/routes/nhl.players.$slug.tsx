// Phase 2.1 — Historical NHL player landing page (SSR, slug-based).
// Sources honors (Conn Smythe / Playoffs MVP) from history.json.
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { getNhlPlayerBySlug, getNhlTeamByName } from "@/lib/seo/nhl-entities";
import { athlete, breadcrumbList, faqPage, ldScript } from "@/lib/seo/jsonld";
import { canonical } from "@/lib/seo/canonical";
import { RelatedLinks } from "@/components/seo/RelatedLinks";
import { relatedForLeaguePlayer } from "@/lib/seo/related";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { errorMessage } from "@/lib/error-message";

export const Route = createFileRoute("/nhl/players/$slug")({
  loader: ({ params }) => {
    const player = getNhlPlayerBySlug(params.slug);
    if (!player) throw notFound();
    return { player };
  },
  head: ({ params, loaderData }) => {
    const p = loaderData?.player;
    const url = canonical(`/nhl/players/${params.slug}`);
    const smythe = p ? p.honors.length : 0;
    const title = p
      ? `${p.name} — NHL Career Honors, Conn Smythe & Stanley Cups`
      : "NHL Player — PlaySports";
    const desc = p
      ? `${p.name} — ${smythe}× Conn Smythe Trophy winner (Stanley Cup Playoffs MVP). Full career honors and championship recap on PlaySports.`
      : "NHL player career honors, awards and Stanley Cup records.";
    const faqs = p
      ? [
          {
            q: `How many Conn Smythe Trophies has ${p.name} won?`,
            a: `${p.name} has won the Conn Smythe Trophy (Stanley Cup Playoffs MVP) ${smythe} time${smythe === 1 ? "" : "s"} (${p.honors.map((h) => h.year).join(", ")}).`,
          },
          {
            q: `Which team did ${p.name} win the Conn Smythe with?`,
            a: `${p.name} won with the ${p.honors.map((h) => `${h.team} (${h.year})`).join(", ")}.`,
          },
        ]
      : [];
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:url", content: url },
        { property: "og:type", content: "profile" },
        { property: "og:site_name", content: "PlaySports" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
        ...(p ? [] : [{ name: "robots", content: "noindex" }]),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: p
        ? [
            ldScript(
              athlete({ name: p.name, path: `/nhl/players/${p.slug}`, sport: "Ice Hockey" }),
            ),
            ldScript(
              breadcrumbList([
                { name: "Home", path: "/" },
                { name: "NHL", path: "/nhl" },
                { name: "Players", path: "/nhl/leaders" },
                { name: p.name, path: `/nhl/players/${p.slug}` },
              ]),
            ),
            ldScript(faqPage(faqs)),
          ]
        : [],
    };
  },
  component: PlayerSlugPage,
  errorComponent: ({ error, reset }) => (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <ErrorState
        title="Could not load this player"
        message={errorMessage(error)}
        onRetry={reset}
      />
    </div>
  ),
  notFoundComponent: () => (
    <div className="py-10">
      <EmptyState
        title="Player not found"
        description="This player is not in the NHL honors archive."
        action={
          <Link
            to="/nhl/leaders"
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Browse NHL leaders
          </Link>
        }
      />
    </div>
  ),
});

function PlayerSlugPage() {
  const { player } = Route.useLoaderData();
  const sorted = [...player.honors].sort((a, b) => b.year - a.year);
  const narrative = buildNarrative(player);
  const years = sorted.map((h) => h.year).filter((y): y is number => typeof y === "number");
  const teams = new Set(sorted.map((h) => h.team).filter(Boolean));
  return (
    <div className="space-y-6 pb-16">
      <header className="rounded-2xl ring-1 ring-border p-6 relative overflow-hidden bg-gradient-to-br from-[#041e42] to-[#c8102e]">
        <div aria-hidden className="absolute inset-0 bg-black/30" />
        <div className="relative">
          <div className="text-[11px] uppercase tracking-[0.2em] text-white/70 font-bold">
            NHL · Career Honors
          </div>
          <h1 className="text-3xl font-extrabold text-white mt-1">{player.name}</h1>
          <p className="text-sm text-white/85 mt-1">
            {player.honors.length}× Conn Smythe Trophy (Stanley Cup Playoffs MVP)
          </p>
        </div>
      </header>

      <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{narrative}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Conn Smythe", value: player.honors.length },
          { label: "First year", value: years.length ? Math.min(...years) : "—" },
          { label: "Last year", value: years.length ? Math.max(...years) : "—" },
          { label: "Teams", value: teams.size },
        ].map((x) => (
          <div key={x.label} className="rounded-xl border border-border bg-card px-4 py-3">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{x.label}</div>
            <div className="mt-1 text-2xl font-black tabular-nums">{x.value}</div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl bg-card ring-1 ring-border p-4">
        <h2 className="text-sm font-bold text-foreground mb-3">Conn Smythe Trophy</h2>
        {sorted.length === 0 ? (
          <EmptyState
            title="No Conn Smythe honors"
            description={`No Conn Smythe Trophy wins are recorded for ${player.name}.`}
          />
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {sorted.map((h, i) => (
              <li
                key={i}
                className="flex min-h-11 items-center gap-3 rounded-xl bg-muted/40 ring-1 ring-border p-2.5 text-sm"
              >
                <span className="font-black tabular-nums text-orange-300 w-14">{h.year}</span>
                <span className="flex-1 text-foreground">Playoffs MVP</span>
                <TeamPill teamName={h.team} />
                <Link
                  to="/nhl/stanley-cup/$year"
                  params={{ year: String(h.year) }}
                  className="inline-flex min-h-11 items-center text-[10px] uppercase tracking-wider text-orange-300 hover:text-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Series →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <RelatedLinks
        title={`More NHL player pages`}
        links={relatedForLeaguePlayer("nhl", player.slug, undefined, 12)}
      />
    </div>
  );
}

function buildNarrative(
  p: NonNullable<ReturnType<typeof getNhlPlayerBySlug>>,
): string {
  const count = p.honors.length;
  if (!count) return `${p.name} does not have a Conn Smythe Trophy on record.`;
  const years = p.honors
    .map((h) => h.year)
    .filter((y): y is number => typeof y === "number")
    .sort((a, b) => a - b);
  const teams = Array.from(new Set(p.honors.map((h) => h.team).filter(Boolean)));
  const parts = [
    `${p.name} won the Conn Smythe Trophy ${count} time${count === 1 ? "" : "s"}${years.length ? ` between ${years[0]} and ${years[years.length - 1]}` : ""}.`,
  ];
  if (teams.length) {
    parts.push(
      `The award${count === 1 ? "" : "s"} came with the ${teams.join(", ")}.`,
    );
  }
  parts.push(
    `Each Conn Smythe links to the full Stanley Cup Final recap for that season.`,
  );
  return parts.join(" ");
}

function TeamPill({ teamName }: { teamName: string }) {
  const t = getNhlTeamByName(teamName);
  if (t) {
    return (
      <Link
        to="/nhl/teams/$slug"
        params={{ slug: t.slug }}
        className="inline-flex min-h-11 items-center rounded-lg px-1 text-xs font-bold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t.abbr}
      </Link>
    );
  }
  return <span className="text-xs text-muted-foreground">{teamName}</span>;
}
