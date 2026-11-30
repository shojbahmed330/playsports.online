import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { getNhlScoreboard } from "@/lib/nhl.functions";
import { GameCard } from "@/components/sports/GameCard";
import { DateScrubber, todayYmd } from "@/components/sports/DateScrubber";
import { breadcrumbList, ldScript } from "@/lib/seo/jsonld";
import { EmptyState, ErrorState } from "@/components/ui/state";
import { errorMessage } from "@/lib/error-message";

import { withHubLinks } from "@/components/seo/withHubLinks";
export const Route = createFileRoute("/nhl/scores")({
  head: () => ({
    meta: [
      { title: "NHL Scoreboard — Live & Recent Games" },
      {
        name: "description",
        content: "Browse every NHL game by date with live scores, quarters, and matchup details.",
      },
      { property: "og:url", content: "https://www.playsports.online/nhl/scores" },
      { property: "og:title", content: "NHL Scoreboard — Live & Recent Games" },
      {
        property: "og:description",
        content: "Browse every NHL game by date with live scores, quarters, and matchup details.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "PlaySports" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "NHL Scoreboard — Live & Recent Games" },
      {
        name: "twitter:description",
        content: "Browse every NHL game by date with live scores, quarters, and matchup details.",
      },
    ],
    links: [{ rel: "canonical", href: "https://www.playsports.online/nhl/scores" }],
    scripts: [
      ldScript(
        breadcrumbList([
          { name: "Home", path: "/" },
          { name: "NHL", path: "/nhl" },
          { name: "Scores", path: "/nhl/scores" },
        ]),
      ),
    ],
  }),
  component: withHubLinks(NhlScores, { sport: "nhl", currentPath: "/nhl/scores" }),
});

type Filter = "all" | "live" | "upcoming" | "final";

function NhlScores() {
  const [day, setDay] = useState(todayYmd());
  const [filter, setFilter] = useState<Filter>("all");
  const sbFn = useServerFn(getNhlScoreboard);

  const sbQ = useQuery({
    queryKey: ["nhl", "scores", day],
    queryFn: () => sbFn({ data: { yyyymmdd: day } }),
    staleTime: 20_000,
    refetchInterval: (q) => {
      const d = q.state.data as any;
      return d?.games?.some((g: any) => g.status === "in") ? 20_000 : false;
    },
  });

  const games = (sbQ.data?.games ?? []) as Array<{ id: string; status: string }>;
  const filtered = useMemo(() => {
    if (filter === "all") return games;
    if (filter === "live") return games.filter((g) => g.status === "in");
    if (filter === "upcoming") return games.filter((g) => g.status === "pre");
    return games.filter((g) => g.status === "post");
  }, [games, filter]);

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
          NHL Scores &amp; Schedule
        </h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Live NHL scores, final results and upcoming games by date. Pick a date to see every
          matchup, then jump to standings, teams or the playoff race.
        </p>
      </header>
      <DateScrubber selected={day} onChange={setDay} />
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "live", "upcoming", "final"] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`inline-flex min-h-11 items-center rounded-full px-3 text-xs font-bold ring-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              filter === f
                ? "bg-orange-500/20 text-orange-200 ring-orange-500/40"
                : "bg-card text-muted-foreground ring-border hover:text-foreground"
            }`}
          >
            {f.toUpperCase()}
          </button>
        ))}
        <div className="ml-auto text-xs text-muted-foreground">
          {filtered.length} game{filtered.length === 1 ? "" : "s"}
        </div>
      </div>

      {sbQ.isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl ring-1 ring-border bg-card animate-pulse" />
          ))}
        </div>
      )}
      {!sbQ.isLoading && sbQ.error ? (
        <ErrorState
          title="Could not load NHL games"
          message={errorMessage(sbQ.error)}
          onRetry={() => void sbQ.refetch()}
        />
      ) : !sbQ.isLoading && filtered.length === 0 ? (
        <EmptyState
          title="No games match this filter"
          description="Try another date or switch back to All."
        />
      ) : null}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((g) => (
          <GameCard key={g.id} game={g as any} linkTo={`/nhl/game/${g.id}`} />
        ))}
      </div>
    </div>
  );
}
