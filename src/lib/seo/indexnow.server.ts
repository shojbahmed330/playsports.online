// IndexNow protocol — notifies Bing, Yandex, Seznam, Naver instantly on
// new/updated URLs. Google ignores it. One-way ping, no auth needed beyond
// hosting the verification key at /{key}.txt. See https://www.indexnow.org
//
// Bing can reject the shared api.indexnow.org endpoint with 403 while Yandex
// and Seznam accept the same key. We therefore fall back to each engine
// directly and report per-engine status, so one blocked engine does not make
// the whole ping look broken.

const HOST = "www.playsports.online";
const ORIGIN = `https://${HOST}`;

export type IndexNowResult = {
  ok: boolean;
  status?: number;
  error?: string;
  engines?: Record<string, number>;
};

export async function pingIndexNow(paths: string[]): Promise<IndexNowResult> {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return { ok: false, error: "INDEXNOW_KEY not configured" };
  if (paths.length === 0) return { ok: true, engines: {} };

  const urlList = paths.map((p) => (p.startsWith("http") ? p : `${ORIGIN}${p.startsWith("/") ? p : `/${p}`}`));
  const payload = JSON.stringify({
    host: HOST,
    key,
    keyLocation: `${ORIGIN}/${key}.txt`,
    urlList,
  });
  const headers = { "Content-Type": "application/json; charset=utf-8" };
  const engines: Record<string, number> = {};

  try {
    const res = await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers,
      body: payload,
    });
    engines.indexnow = res.status;
    if (res.ok) return { ok: true, status: res.status, engines };
  } catch {
    engines.indexnow = 0;
  }

  // Engine-specific fallback (Bing currently returns 403 for this site).
  for (const [name, url] of [
    ["yandex", "https://yandex.com/indexnow"],
    ["seznam", "https://search.seznam.cz/indexnow"],
  ] as const) {
    try {
      const res = await fetch(url, { method: "POST", headers, body: payload });
      engines[name] = res.status;
    } catch {
      engines[name] = 0;
    }
  }

  const ok = Object.values(engines).some((s) => s >= 200 && s < 300);
  return {
    ok,
    status: engines.indexnow ?? 0,
    engines,
    error: ok ? undefined : "All IndexNow engines rejected the ping",
  };
}
