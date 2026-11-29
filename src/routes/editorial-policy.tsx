import { createFileRoute } from "@tanstack/react-router";
import { staticHeaders } from "@/lib/seo/cache-headers";
import { LegalLayout } from "@/components/site/LegalLayout";

const URL = "https://www.playsports.online/editorial-policy";

const BODY = `## What we publish
PlaySports publishes live scores, fixtures, standings, player and team statistics and historical archives for football, cricket, MLB, NBA, NHL and MLS, plus short match recaps, explainers and guides.

## Where our data comes from
- **Live scores and fixtures:** ESPN public feeds and official league data.
- **Cricket statistics:** ESPNcricinfo Statsguru and ICC public data.
- **Tournament records:** FIFA, ICC and official tournament archives.
- **Match recaps and guides:** written from the verified match facts above.

We credit sources on the page where it matters and never invent scores, scorers, minutes, cards or statistics.

## How content is produced
- Scores, tables and player numbers are generated from the source data and refresh automatically.
- Recaps, explainers and guides may be drafted with AI assistance, then checked against the source data by an editor before publishing.
- AI is never used to invent facts. If the data cannot be verified, the claim is removed.

## Corrections and updates
We correct errors when we find them or when a reader reports them. See our **Corrections policy** for how to report a mistake and what happens next.

## Independence
PlaySports is an independent fan project. We are not affiliated with FIFA, ICC, MLB, NBA, NHL, MLS, any league, team or broadcaster. All trademarks belong to their respective owners.

## Advertising and affiliates
Some links may earn a commission. Advertising and affiliate partners never influence scores, rankings, statistics or editorial judgements.

## Contact
Questions about this policy: use the **Contact** page.`;

export const Route = createFileRoute("/editorial-policy")({
  headers: staticHeaders,
  head: () => ({
    meta: [
      { title: "Editorial Policy — Sources, AI Use & Accuracy | PlaySports" },
      {
        name: "description",
        content:
          "How PlaySports sources live scores and statistics, how AI-assisted recaps are reviewed, and how we keep editorial content accurate and independent.",
      },
      { property: "og:title", content: "Editorial Policy — PlaySports" },
      {
        property: "og:description",
        content: "Our sources, AI-review process, corrections and independence policy.",
      },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "PlaySports" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Editorial Policy — PlaySports" },
      {
        name: "twitter:description",
        content: "Our sources, AI-review process, corrections and independence policy.",
      },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: Page,
});

function Page() {
  return (
    <LegalLayout
      title="Editorial Policy"
      intro="Where our data comes from, how recaps are reviewed, and how we stay independent."
      body=""
      defaultBody={BODY}
    />
  );
}
