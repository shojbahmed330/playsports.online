import { createFileRoute, redirect } from "@tanstack/react-router";

// The team-history index has no standalone content; send visitors to the
// canonical MLB team directory instead of a soft 404.
export const Route = createFileRoute("/mlb/team-history/")({
  beforeLoad: () => {
    throw redirect({ to: "/mlb/teams", statusCode: 301 });
  },
});
