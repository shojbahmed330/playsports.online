// ESPN CDN image sizing.
//
// The raw `i/teamlogos/.../500/*.png` and `i/headshots/.../full/*.png` assets are
// 100–250 KB. ESPN's combiner endpoint resizes them server-side (~7–27 KB at
// 160 px), which is the single biggest image win for list pages and heroes.
// Non-ESPN URLs are returned unchanged.

const ESPN_I = /^https?:\/\/a\.espncdn\.com\/i\/(.+)$/i;

export function espnImage(
  url: string | null | undefined,
  width = 160,
  height = width,
): string | null {
  if (!url) return null;
  const match = url.match(ESPN_I);
  if (!match) return url;
  const path = match[1].split("?")[0].split("#")[0];
  if (path.startsWith("combiner/")) return url;
  return `https://a.espncdn.com/combiner/i?img=/i/${path}&w=${width}&h=${height}`;
}

/** Team crest/logo at list/card resolution. */
export function espnLogo(url: string | null | undefined): string | null {
  return espnImage(url, 160, 160);
}

/** Player headshot at card resolution. */
export function espnHeadshot(url: string | null | undefined): string | null {
  return espnImage(url, 160, 160);
}
