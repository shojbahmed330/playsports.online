import { createFileRoute, redirect } from "@tanstack/react-router";

// The team-history index has no standalone content; send visitors to the
// canonical MLS team directory instead of a soft 404.
export const Route = createFileRoute("/mls/team-history/")({
  beforeLoad: () => {
    throw redirect({ to: "/mls/teams", statusCode: 301 });
  },
});
