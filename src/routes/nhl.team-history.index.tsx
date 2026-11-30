import { createFileRoute, redirect } from "@tanstack/react-router";

// The team-history index has no standalone content; send visitors to the
// canonical NHL team directory instead of a soft 404.
export const Route = createFileRoute("/nhl/team-history/")({
  beforeLoad: () => {
    throw redirect({ to: "/nhl/teams", statusCode: 301 });
  },
});
