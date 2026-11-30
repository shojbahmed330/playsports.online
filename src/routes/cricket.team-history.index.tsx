import { createFileRoute, redirect } from "@tanstack/react-router";

// The team-history index has no standalone content; send visitors to the
// canonical cricket team directory instead of a soft 404.
export const Route = createFileRoute("/cricket/team-history/")({
  beforeLoad: () => {
    throw redirect({ to: "/cricket/teams", statusCode: 301 });
  },
});
