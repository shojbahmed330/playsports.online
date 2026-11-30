import { createFileRoute, redirect } from "@tanstack/react-router";

// The team-history index has no standalone content; send visitors to the
// canonical NBA team directory instead of a soft 404.
export const Route = createFileRoute("/nba/team-history/")({
  beforeLoad: () => {
    throw redirect({ to: "/nba/teams", statusCode: 301 });
  },
});
