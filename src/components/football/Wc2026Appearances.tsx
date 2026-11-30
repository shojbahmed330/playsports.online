import appearances from "@/data/wc_2026_appearances.json";
import { flagOf } from "@/lib/flags";
import { Users } from "lucide-react";

type AppearanceRow = {
  pid: string;
  name: string;
  team: string;
  apps: number;
  starts: number;
  pos: string;
};

const ROWS = appearances as AppearanceRow[];

/** 2026 World Cup appearance leaderboard, built from all 104 ESPN rosters. */
export function Wc2026Appearances() {
  const top = ROWS.slice(0, 10);
  if (top.length === 0) return null;

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card/40 p-5">
      <header className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <Users className="size-4 text-emerald-400" aria-hidden="true" />
          Most appearances · 2026
        </h2>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
          All 104 matches
        </span>
      </header>
      <ol className="space-y-2">
        {top.map((p, i) => (
          <li
            key={p.pid}
            className="flex items-center gap-3 rounded-xl border border-border bg-background/40 px-3 py-2"
          >
            <span className="w-5 text-center text-xs tabular-nums text-muted-foreground">
              {i + 1}
            </span>
            <span className="shrink-0 text-xl leading-none" aria-hidden="true">
              {flagOf(p.team)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">{p.name}</div>
              <div className="truncate text-[11px] text-muted-foreground">
                {p.team}
                {p.pos ? ` · ${p.pos}` : ""} · {p.starts} start{p.starts === 1 ? "" : "s"}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-sm font-black tabular-nums">{p.apps}</div>
              <div className="text-[10px] uppercase text-muted-foreground">Apps</div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[11px] text-muted-foreground">
        Source: official ESPN match rosters. Extra-time and substitute appearances included.
      </p>
    </section>
  );
}
