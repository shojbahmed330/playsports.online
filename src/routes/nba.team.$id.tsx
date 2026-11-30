// Legacy id-based team route — 301 redirects to canonical slug URL when known.
import { createFileRoute, redirect } from "@tanstack/react-router";
import { getNbaTeamByEspnId } from "@/lib/seo/nba-entities";

export const Route = createFileRoute("/nba/team/$id")({
  loader: ({ params }) => {
    const t = getNbaTeamByEspnId(params.id);
    if (t) throw redirect({ to: "/nba/teams/$slug", params: { slug: t.slug }, statusCode: 301 });
    throw redirect({ to: "/nba/teams", statusCode: 301 });
  },
  head: ({ params }) => ({
    meta: [
      { title: `NBA Team ${params.id} — Redirecting` },
      { name: "robots", content: "noindex" },
    ],
  }),
});
