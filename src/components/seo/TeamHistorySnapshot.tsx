// Server-rendered club snapshot for the league team pages. The live
// schedule/roster widgets below are client-rendered, so this block gives
// Google a stable, unique summary of the club's identity and title history.
type TeamHistorySnapshotProps = {
  name: string;
  league: string;
  division?: string;
  city: string;
  titles: number;
  years: number[];
  titleLabel: string;
  historyHref?: string;
};

export function TeamHistorySnapshot({
  name,
  league,
  division,
  city,
  titles,
  years,
  titleLabel,
  historyHref,
}: TeamHistorySnapshotProps) {
  const sorted = [...years].sort((a, b) => a - b);
  const span = sorted.length ? `${sorted[0]}–${sorted[sorted.length - 1]}` : null;
  return (
    <section className="rounded-2xl bg-card p-5 ring-1 ring-border">
      <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
        {name} compete in {league}
        {division ? ` (${division})` : ""} and are based in {city}. They have won{" "}
        <strong className="text-foreground">{titles}</strong> {titleLabel}
        {titles === 1 ? "" : "s"}
        {span ? `, with title seasons spanning ${span}` : ""}.
        {sorted.length ? ` Championship years: ${sorted.join(", ")}.` : ""}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "League", value: league },
          { label: division ? "Division" : "Based in", value: division ?? city },
          { label: titleLabel, value: titles },
          { label: "Title span", value: span ?? "—" },
        ].map((x) => (
          <div key={x.label} className="rounded-xl bg-background/60 px-3 py-2 ring-1 ring-border">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
              {x.label}
            </div>
            <div className="mt-1 text-sm font-black">{x.value}</div>
          </div>
        ))}
      </div>
      {historyHref && sorted.length > 0 && (
        <a
          href={historyHref}
          className="mt-3 inline-flex min-h-11 items-center text-xs font-bold text-primary hover:underline"
        >
          Full {titleLabel.toLowerCase()} history →
        </a>
      )}
    </section>
  );
}
