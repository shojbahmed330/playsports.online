// Legacy id-based MLS team route — 301 redirects to the canonical slug URL.
// Unknown ids go to the team directory instead of rendering a soft 404.
import { createFileRoute, redirect } from "@tanstack/react-router";
import { getMlsTeamByEspnId } from "@/lib/seo/mls-entities";

export const Route = createFileRoute("/mls/team/$id")({
  loader: ({ params }) => {
    const t = getMlsTeamByEspnId(params.id);
    if (t) {
      throw redirect({ to: "/mls/teams/$slug", params: { slug: t.slug }, statusCode: 301 });
    }
    throw redirect({ to: "/mls/teams", statusCode: 301 });
  },
  head: ({ params }) => ({
    meta: [
      { title: `MLS Team ${params.id} — Redirecting` },
      { name: "robots", content: "noindex" },
    ],
  }),
});
