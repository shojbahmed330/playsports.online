// Small visible freshness badge. Only renders when a real content timestamp
// is supplied — never the deploy/build time.
import { formatFreshDate } from "@/lib/seo/freshness";

export function LastUpdated({
  iso,
  label = "Last updated",
  className = "",
}: {
  iso?: string;
  label?: string;
  className?: string;
}) {
  if (!iso) return null;
  const pretty = formatFreshDate(iso);
  return (
    <p
      className={`text-xs text-muted-foreground ${className}`}
      data-testid="last-updated"
    >
      {label}{" "}
      <time dateTime={iso} itemProp="dateModified">
        {pretty}
      </time>
    </p>
  );
}
