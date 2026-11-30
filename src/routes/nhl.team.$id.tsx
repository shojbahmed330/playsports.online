// Legacy id-based team route — 301 redirects to the canonical slug URL
// when the ESPN id maps to a known franchise; unknown ids go to the
// team directory instead of rendering a soft 404.
import { createFileRoute, redirect } from "@tanstack/react-router";
import { getNhlTeamByEspnId } from "@/lib/seo/nhl-entities";

export const Route = createFileRoute("/nhl/team/$id")({
  loader: ({ params }) => {
    const t = getNhlTeamByEspnId(params.id);
    if (t) {
      throw redirect({ to: "/nhl/teams/$slug", params: { slug: t.slug }, statusCode: 301 });
    }
    throw redirect({ to: "/nhl/teams", statusCode: 301 });
  },
  head: ({ params }) => ({
    meta: [
      { title: `NHL Team ${params.id} — Redirecting` },
      { name: "robots", content: "noindex" },
    ],
  }),
});
