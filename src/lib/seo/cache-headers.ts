// Shared CDN cache policies for public, non-personalised pages.
//
// Googlebot fetches thousands of URLs; letting Vercel's CDN answer them keeps
// serverless invocations low (the sitemap previously surfaced a 402/429-style
// failure during crawl spikes) and improves TTFB.

/** Evergreen pages whose underlying stats change occasionally (teams, players, guides). */
export function evergreenHeaders() {
  return {
    "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
  };
}

/** Truly static trust pages and venue profiles. */
export function staticHeaders() {
  return {
    "Cache-Control": "public, max-age=600, s-maxage=86400, stale-while-revalidate=604800",
  };
}
