import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/state";

/**
 * Tiny safe Markdown-ish renderer: paragraphs, #/## headings, - list items, **bold**.
 * Line-based so headings and lists do not need a blank line before them.
 * Avoids dangerouslySetInnerHTML. Plain text only — no HTML in source.
 */
function renderBody(body: string): ReactNode {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const raw = lines[i] ?? "";
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    if (line.startsWith("## ")) {
      out.push(
        <h2 key={key++} className="text-xl font-bold mt-8 mb-3">
          {renderInline(line.slice(3))}
        </h2>,
      );
      i++;
      continue;
    }

    if (line.startsWith("# ")) {
      out.push(
        <h2 key={key++} className="text-2xl font-bold mt-8 mb-3">
          {renderInline(line.slice(2))}
        </h2>,
      );
      i++;
      continue;
    }

    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("- ")) {
        items.push((lines[i] ?? "").trim().slice(2));
        i++;
      }
      out.push(
        <ul key={key++} className="list-disc pl-6 my-3 space-y-1">
          {items.map((item, j) => (
            <li key={j}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    const para: string[] = [];
    while (i < lines.length) {
      const t = (lines[i] ?? "").trim();
      if (!t || t.startsWith("#") || t.startsWith("- ")) break;
      para.push(lines[i] ?? "");
      i++;
    }
    out.push(
      <p key={key++} className="my-3 leading-relaxed text-sm text-muted-foreground">
        {para.map((l, j) => (
          <span key={j}>
            {renderInline(l)}
            {j < para.length - 1 ? <br /> : null}
          </span>
        ))}
      </p>,
    );
  }

  return out;
}

function renderInline(text: string): ReactNode {
  // **bold** only — keep it simple.
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={i} className="text-foreground">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

export function LegalLayout({
  title,
  intro,
  body,
  defaultBody,
  loading,
  updated,
  children,
}: {
  title: string;
  intro?: string;
  body?: string;
  defaultBody?: string;
  loading?: boolean;
  updated?: string;
  children?: ReactNode;
}) {
  const effective = body && body.trim().length > 0 ? body : defaultBody;
  return (
    <main className="min-h-screen pb-24 bg-gradient-to-b from-background via-background to-background/60">
      <div className="mx-auto max-w-3xl px-4 pt-8 pb-10">
        <nav className="text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Home
          </Link>
          <span className="mx-1.5 opacity-50" aria-hidden="true">
            /
          </span>
          <span className="text-foreground" aria-current="page">
            {title}
          </span>
        </nav>

        <header className="mt-5 border-b border-border/60 pb-6">
          <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-emerald-500/90 font-semibold">
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            PlaySports
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight">{title}</h1>
          {intro && (
            <p className="mt-3 text-base text-muted-foreground max-w-2xl leading-relaxed">
              {intro}
            </p>
          )}
          {updated && (
            <p className="mt-3 text-[11px] uppercase tracking-widest text-muted-foreground/80">
              Last updated · {updated}
            </p>
          )}
        </header>

        <article className="mt-6 prose-asl">
          {loading ? (
            <div
              className="inline-flex items-center gap-2 text-sm text-muted-foreground"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Loading…
            </div>
          ) : effective ? (
            renderBody(effective)
          ) : (
            <EmptyState
              title="Content unavailable"
              description="This page has no published content yet. Please check back soon."
            />
          )}
          {children}
        </article>
      </div>
    </main>
  );
}
