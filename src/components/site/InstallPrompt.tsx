import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Download, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "ps_install_dismissed_until";

function dismissedRecently(): boolean {
  try {
    const until = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

function dismissFor(days: number) {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now() + days * 24 * 60 * 60 * 1000));
  } catch {
    /* ignore */
  }
}

/** Compact PWA install banner. Only appears when the browser fires
 * beforeinstallprompt and the user has not dismissed it in the last 30 days. */
export function InstallPrompt() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(display-mode: standalone)").matches) return;
    if (dismissedRecently()) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      timer = setTimeout(() => setVisible(true), 12_000);
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferred(null);
      dismissFor(365);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible || !deferred) return null;
  if (/^\/(admin|auth|premium|mine)/.test(pathname)) return null;

  const close = () => {
    setVisible(false);
    dismissFor(30);
  };

  const install = async () => {
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") dismissFor(365);
      else dismissFor(30);
    } catch {
      /* user cancelled */
    } finally {
      setVisible(false);
      setDeferred(null);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-20 z-[70] px-3 sm:bottom-4">
      <div className="mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-primary/30 bg-card/95 p-3 shadow-2xl backdrop-blur">
        <img src="/logo-64.png" alt="" width={40} height={40} className="size-10 rounded-xl ring-1 ring-white/10" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold">Install PlaySports</div>
          <div className="text-[11px] text-muted-foreground">
            Faster access to live scores from your home screen.
          </div>
        </div>
        <button
          type="button"
          onClick={install}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Download className="size-3.5" aria-hidden="true" /> Install
        </button>
        <button
          type="button"
          onClick={close}
          aria-label="Dismiss install prompt"
          className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
