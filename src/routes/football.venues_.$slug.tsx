import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { staticHeaders } from "@/lib/seo/cache-headers";
import { MapPin, Users, Calendar, Trophy, Landmark, ArrowLeft } from "lucide-react";
import {
  WC2026_VENUES,
  getVenueBySlug,
  venueSlug,
  type Wc2026Venue,
} from "@/data/wc2026_venues";
import { breadcrumbList, ldScript } from "@/lib/seo/jsonld";

const BASE = "https://www.playsports.online";

export const Route = createFileRoute("/football/venues_/$slug")({
  headers: staticHeaders,
  loader: ({ params }) => {
    const venue = getVenueBySlug(params.slug);
    if (!venue) throw notFound();
    return { venue };
  },
  head: ({ params, loaderData }) => {
    const venue = loaderData?.venue;
    if (!venue) {
      return {
        meta: [
          { title: "Venue not found — PlaySports" },
          { name: "robots", content: "noindex, follow" },
        ],
      };
    }
    const path = `/football/venues/${params.slug}`;
    const url = `${BASE}${path}`;
    const title = `${venue.stadium} — World Cup 2026 Host Venue | PlaySports`;
    const description = `${venue.stadium} in ${venue.city}, ${venue.country}: capacity ${venue.capacity.toLocaleString()}, opened ${venue.opened}, ${venue.surface.toLowerCase()} surface. World Cup 2026 role: ${venue.role}.`;
    const place = {
      "@context": "https://schema.org",
      "@type": "StadiumOrArena",
      name: venue.stadium,
      url,
      description,
      address: {
        "@type": "PostalAddress",
        addressLocality: venue.city,
        addressCountry: venue.countryCode,
      },
      maximumAttendeeCapacity: venue.capacity,
      event: {
        "@type": "SportsEvent",
        name: "FIFA World Cup 2026",
        startDate: "2026-06-11",
        endDate: "2026-07-19",
        location: { "@type": "Place", name: venue.stadium },
      },
    };
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: "PlaySports" },
        { property: "og:image", content: `${BASE}/og/venue/${params.slug}.png` },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: `${BASE}/og/venue/${params.slug}.png` },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        ldScript(
          breadcrumbList([
            { name: "Home", path: "/" },
            { name: "Football", path: "/football" },
            { name: "Host Venues", path: "/football/venues" },
            { name: venue.stadium, path },
          ]),
        ),
        ldScript(place),
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Venue not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        That stadium is not one of the 16 World Cup 2026 host venues.
      </p>
      <Link
        to="/football/venues"
        className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-indigo-400 hover:underline"
      >
        All host venues
      </Link>
    </div>
  ),
  component: VenuePage,
});

function VenuePage() {
  const { venue } = Route.useLoaderData();
  const related = WC2026_VENUES.filter(
    (v) => v.countryCode === venue.countryCode && v.stadium !== venue.stadium,
  ).slice(0, 4);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10 space-y-8">
      <nav className="text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-indigo-400">
          Home
        </Link>
        <span className="mx-1.5" aria-hidden="true">/</span>
        <Link to="/football" className="hover:text-indigo-400">
          Football
        </Link>
        <span className="mx-1.5" aria-hidden="true">/</span>
        <Link to="/football/venues" className="hover:text-indigo-400">
          Host Venues
        </Link>
        <span className="mx-1.5" aria-hidden="true">/</span>
        <span className="text-foreground">{venue.stadium}</span>
      </nav>

      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-300">
          <span aria-hidden="true">{venue.flag}</span> FIFA World Cup 2026 · {venue.country}
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
          {venue.stadium}
        </h1>
        <p className="flex items-center gap-1.5 text-sm sm:text-base text-muted-foreground">
          <MapPin aria-hidden="true" className="size-4" /> {venue.city}, {venue.country}
        </p>
        <p className="max-w-3xl text-sm sm:text-base text-muted-foreground leading-relaxed">
          {venue.stadium} is one of the 16 host venues for the 2026 FIFA World Cup across the
          United States, Canada and Mexico. Its tournament role: <strong className="text-white">{venue.role}</strong>.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Venue facts">
        <Fact icon={<Users aria-hidden="true" className="size-4" />} label="Capacity" value={venue.capacity.toLocaleString()} />
        <Fact icon={<Calendar aria-hidden="true" className="size-4" />} label="Opened" value={String(venue.opened)} />
        <Fact icon={<Landmark aria-hidden="true" className="size-4" />} label="Country" value={venue.country} />
        <Fact icon={<Trophy aria-hidden="true" className="size-4" />} label="Surface" value={venue.surface} />
      </section>

      <section className="rounded-2xl ring-1 ring-border bg-card p-5 space-y-3">
        <h2 className="text-lg font-bold text-white">World Cup 2026 at {venue.stadium}</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {venue.stadium} ({venue.city}) is hosting <strong className="text-white">{venue.role}</strong> during
          the 2026 tournament. The venue has a tournament capacity of{" "}
          <strong className="text-white">{venue.capacity.toLocaleString()}</strong> and opened in{" "}
          {venue.opened}. The playing surface for the World Cup is{" "}
          <strong className="text-white">{venue.surface.toLowerCase()}</strong>.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Regular tenant{venue.clubTenant.includes(",") ? "s" : ""}:{" "}
          <strong className="text-white">{venue.clubTenant}</strong>. The 2026 World Cup runs from
          11 June to 19 July 2026, with 48 teams and 104 matches across 16 host cities.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">Other {venue.country} host venues</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {related.map((v: Wc2026Venue) => (
            <Link
              key={v.stadium}
              to="/football/venues/$slug"
              params={{ slug: venueSlug(v.stadium) }}
              className="flex items-center justify-between gap-3 rounded-xl ring-1 ring-border bg-card px-4 py-3 text-sm hover:ring-indigo-400/40 transition motion-reduce:transition-none"
            >
              <span>
                <span className="font-semibold text-white">{v.stadium}</span>
                <span className="block text-xs text-muted-foreground">{v.city}</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {v.capacity.toLocaleString()}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Link
          to="/football/venues"
          className="inline-flex min-h-11 items-center gap-1 text-indigo-400 hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> All 16 host venues
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">·</span>
        <Link to="/football" className="inline-flex min-h-11 items-center text-indigo-400 hover:underline">
          Live scores & fixtures
        </Link>
        <span aria-hidden="true" className="text-muted-foreground">·</span>
        <Link
          to="/guides/$slug"
          params={{ slug: "fifa-world-cup-2026-format" }}
          className="inline-flex min-h-11 items-center text-indigo-400 hover:underline"
        >
          2026 format guide
        </Link>
      </div>
    </div>
  );
}

function Fact({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl ring-1 ring-border bg-card p-3">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon} {label}
      </div>
      <div className="mt-1 text-sm font-bold text-white">{value}</div>
    </div>
  );
}
