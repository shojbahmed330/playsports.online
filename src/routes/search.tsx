import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@/lib/zod-validator";
import { z } from "zod";
import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { searchItems, type SearchItem, type SearchKind } from "@/lib/search-index";
import { canonical } from "@/lib/seo/canonical";
import { EmptyState } from "@/components/ui/state";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
});

const RECENT_KEY = "ps_recent_searches";

const KIND_LABEL: Record<SearchKind, string> = {
  team: "Football team",
  player: "Football player",
  tournament: "World Cup",
  competition: "Competition",
  guide: "Guide",
  venue: "2026 venue",
  "cricket-team": "Cricket team",
  "cricket-player": "Cricket player",
  "cricket-tournament": "Cricket series",
  page: "Page",
};

export const Route = createFileRoute("/search")({
  validateSearch: zodValidator(searchSchema),
  head: () => {
    const title = "Search PlaySports — Teams, Players, Matches & Guides";
    const desc =
      "Search every sport on PlaySports: football teams and players, World Cup years, cricket series, guides, venues and more.";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:url", content: canonical("/search") },
        { property: "og:image", content: "https://www.playsports.online/og-default.png" },
        { property: "og:site_name", content: "PlaySports" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
        { name: "robots", content: "noindex, follow" },
      ],
      links: [{ rel: "canonical", href: canonical("/search") }],
    };
  },
  component: SearchPage,
});

const POPULAR = [
  "Spain 2026",
  "Kylian Mbappé",
  "World Cup 2026",
  "Premier League",
  "Virat Kohli",
  "IPL",
];

function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v) => typeof v === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

function SearchPage() {
  const { q } = Route.useSearch();
  const navigate = useNavigate();
  const [text, setText] = useState(q);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => setText(q), [q]);
  useEffect(() => setRecent(readRecent()), []);

  const results = useMemo(() => searchItems(text), [text]);
  const query = text.trim();

  const saveRecent = (term: string) => {
    const next = [term, ...recent.filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    saveRecent(query);
    void navigate({ to: "/search", search: { q: query } });
  };

  const clear = () => {
    setText("");
    void navigate({ to: "/search", search: { q: "" }, replace: true });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="border-b border-border bg-gradient-to-br from-primary/20 via-background to-background py-8 px-4">
        <div className="container mx-auto max-w-3xl">
          <h1 className="mb-3 text-3xl font-black text-foreground">Search PlaySports</h1>
          <p className="mb-4 text-sm text-muted-foreground">
            Teams, players, World Cups, cricket series, guides and venues — all in one place.
          </p>
          <form method="get" action="/search" onSubmit={submit} className="flex gap-2">
            <label htmlFor="site-search" className="sr-only">
              Search teams, players, tournaments, guides or venues
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="site-search"
                name="q"
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Try: Spain 2026, Mbappé, Premier League, IPL…"
                autoComplete="off"
                enterKeyHint="search"
                className="min-h-11 w-full rounded-xl border border-border bg-background pl-9 pr-10 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                autoFocus
              />
              {text && (
                <button
                  type="button"
                  onClick={clear}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="hidden sm:inline">Search</span>
              <Search className="size-4 sm:hidden" aria-hidden="true" />
            </button>
          </form>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl px-4 pt-6">
        {!query && (
          <>
            {recent.length > 0 && (
              <section aria-label="Recent searches" className="mb-6">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                    Recent searches
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setRecent([]);
                      try {
                        localStorage.removeItem(RECENT_KEY);
                      } catch {
                        /* ignore */
                      }
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </button>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {recent.map((term) => (
                    <li key={term}>
                      <button
                        type="button"
                        onClick={() => {
                          setText(term);
                          void navigate({ to: "/search", search: { q: term } });
                        }}
                        className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {term}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <EmptyState
              title="Search every sport"
              description="Type at least two characters — results appear instantly."
              icon={<Search className="size-5" aria-hidden="true" />}
            />
            <nav aria-label="Popular searches" className="mt-6">
              <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Popular searches
              </h2>
              <ul className="flex flex-wrap gap-2">
                {POPULAR.map((term) => (
                  <li key={term}>
                    <button
                      type="button"
                      onClick={() => {
                        setText(term);
                        saveRecent(term);
                        void navigate({ to: "/search", search: { q: term } });
                      }}
                      className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-sm text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </>
        )}

        {query.length > 0 && query.length < 2 && (
          <p className="text-sm text-muted-foreground">Type at least two characters.</p>
        )}

        {query.length >= 2 && results.length === 0 && (
          <EmptyState
            title={`No results for “${query}”`}
            description="Try a team, player, competition, country, venue or a year such as 2026."
            action={
              <Link
                to="/football"
                className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Browse the football hub
              </Link>
            }
          />
        )}

        {results.length > 0 && (
          <>
            <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
              {results.length} result{results.length === 1 ? "" : "s"} for “{query}”
            </p>
            <ul className="space-y-2">
              {results.map((r: SearchItem, i) => (
                <li key={`${r.kind}-${r.name}-${i}`}>
                  <Link
                    {...(r.linkProps as { to: string })}
                    onClick={() => saveRecent(query)}
                    className="group flex min-h-11 items-center gap-3 rounded-xl border border-border bg-card p-3 transition hover:border-primary/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {r.flag ? (
                      <span className="text-2xl" aria-hidden="true">
                        {r.flag}
                      </span>
                    ) : (
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold uppercase text-muted-foreground">
                        {r.name.slice(0, 2)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold group-hover:text-primary">{r.name}</div>
                      <div className="truncate text-xs uppercase tracking-wide text-muted-foreground">
                        {KIND_LABEL[r.kind]}
                        {r.meta ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            {r.meta}
                          </>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
