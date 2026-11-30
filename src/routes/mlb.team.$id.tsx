// Legacy id-based team route — 301 redirects to the canonical slug URL
// when the ESPN id maps to a known franchise; unknown ids go to the
// team directory instead of rendering a soft 404.
import { createFileRoute, redirect } from "@tanstack/react-router";
import { getMlbTeamByEspnId } from "@/lib/seo/mlb-entities";

export const Route = createFileRoute("/mlb/team/$id")({
  loader: ({ params }) => {
    const t = getMlbTeamByEspnId(params.id);
    if (t) {
      throw redirect({ to: "/mlb/teams/$slug", params: { slug: t.slug }, statusCode: 301 });
    }
    throw redirect({ to: "/mlb/teams", statusCode: 301 });
  },
  head: ({ params }) => ({
    meta: [
      { title: `MLB Team ${params.id} — Redirecting`, name: "robots", content: "noindex" },
    ],
  }),
});
