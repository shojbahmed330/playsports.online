import { createFileRoute } from "@tanstack/react-router";
import { staticHeaders } from "@/lib/seo/cache-headers";
import { LegalLayout } from "@/components/site/LegalLayout";

const URL = "https://www.playsports.online/corrections";

const BODY = `## Our commitment
Scores, statistics and records must be right. When something is wrong, we want to fix it quickly and say what changed.

## How to report a correction
Use the **Contact** page and include:
- the page URL,
- what is wrong,
- the correct value,
- a source if you have one (official league, FIFA, ICC, ESPN).

Reports about live scores are prioritised while a match is in progress.

## What happens next
1. We check the report against the source data.
2. Confirmed errors are corrected on the page and in the underlying data.
3. If the error came from a source feed, we note it and re-check when the feed updates.
4. Significant corrections to a recap or guide update the page's "last updated" date.

## What we do not do
- We do not change a verified result to match a claim without a reliable source.
- We do not delete a page to hide an error; we correct it or mark it clearly.
- We do not publish guesses. If a value cannot be verified, it stays out.

## Response times
We aim to review correction reports within two working days. Live-match errors are reviewed as soon as possible.

## Contact
Use the **Contact** page for corrections, data questions or partnership enquiries.`;

export const Route = createFileRoute("/corrections")({
  headers: staticHeaders,
  head: () => ({
    meta: [
      { title: "Corrections Policy — Report a Data Error | PlaySports" },
      {
        name: "description",
        content:
          "How to report a wrong score, statistic or record on PlaySports, how we verify it, and how corrections are published.",
      },
      { property: "og:title", content: "Corrections Policy — PlaySports" },
      {
        property: "og:description",
        content: "Report a data error and see how PlaySports verifies and publishes corrections.",
      },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "PlaySports" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Corrections Policy — PlaySports" },
      {
        name: "twitter:description",
        content: "Report a data error and see how PlaySports verifies and publishes corrections.",
      },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: Page,
});

function Page() {
  return (
    <LegalLayout
      title="Corrections Policy"
      intro="Found a wrong score or statistic? Here is how we verify and fix it."
      body=""
      defaultBody={BODY}
    />
  );
}
