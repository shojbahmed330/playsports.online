// Real content freshness helpers.
//
// Do NOT advertise deploy/build time as "last updated": every timestamp must
// come from the underlying data (article updatedAt, match update, records
// review, player stats sync). Pages without a real timestamp simply omit the
// freshness signal.

export function formatFreshDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}

// Meta tags advertising a real last-updated time to crawlers and social
// platforms. Callers must pass the timestamp of the underlying content.
export function freshnessMeta(
  updatedAt: string,
  section?: string,
): Array<Record<string, string>> {
  const meta: Array<Record<string, string>> = [
    { property: "article:modified_time", content: updatedAt },
    { property: "og:updated_time", content: updatedAt },
    { name: "last-modified", content: updatedAt },
  ];
  if (section) meta.push({ property: "article:section", content: section });
  return meta;
}
