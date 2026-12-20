"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/* ─────────────────────────────────────────────────────────────
 * Page loader: a small gold bank whose pillars rise one by one
 * while a rupee coin drops into the roof.
 *
 * It is shown over the whole page while the admin moves between
 * pages: from the moment a link is tapped until the new page has
 * finished loading (including while a route's loading.tsx shows).
 * ───────────────────────────────────────────────────────────── */

type State = { navigating: boolean; target: string; holds: number };
let state: State = { navigating: false, target: "", holds: 0 };
const listeners = new Set<() => void>();
const emit = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER_STATE: State = { navigating: false, target: "", holds: 0 };

/** Start the loader by hand, e.g. before a router.push(). */
export function startPageLoader(target = "") {
  emit({ navigating: true, target });
}

function labelFor(path: string) {
  if (path.startsWith("/customers/new")) return "Opening new customer";
  if (path.startsWith("/customers/")) return "Loading customer";
  if (path.startsWith("/customers")) return "Loading customers";
  if (path.startsWith("/loans/")) return "Loading loan & EMIs";
  if (path.startsWith("/loans")) return "Loading loans & EMIs";
  if (path.startsWith("/calculator")) return "Opening calculator";
  if (path.startsWith("/export")) return "Preparing export";
  return "Loading your ledger";
}

/** The animated bank drawing alone. */
export function BankLoader({ size = 96 }: { size?: number }) {
  return (
    <svg className="bank-loader" width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="bl-roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFEDB8" />
          <stop offset=".55" stopColor="#F1BC55" />
          <stop offset="1" stopColor="#C98522" />
        </linearGradient>
        <linearGradient id="bl-pillar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C98522" />
          <stop offset=".4" stopColor="#FFE7A6" />
          <stop offset="1" stopColor="#D9962E" />
        </linearGradient>
        <radialGradient id="bl-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFD98A" stopOpacity=".5" />
          <stop offset="1" stopColor="#FFD98A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="106" rx="48" ry="9" fill="url(#bl-glow)" />
      {/* coin dropping into the roof */}
      <g className="bl-coin">
        <circle cx="60" cy="14" r="9" fill="url(#bl-roof)" stroke="#B7761A" strokeWidth="1.6" />
        <path d="M56.5 10h7M56.5 13h7M58 10c3.6 0 3.6 6 0 6h-1.2l5 5" stroke="#8A5410" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
      <path d="M60 30L102 50H18L60 30Z" fill="url(#bl-roof)" />
      <rect x="53" y="40" width="14" height="3" rx="1.5" fill="#8A5410" opacity=".55" />
      <rect x="15" y="50" width="90" height="7" rx="2.5" fill="#D9962E" />
      <g fill="url(#bl-pillar)">
        <rect className="bl-pillar p1" x="23" y="59" width="11" height="34" rx="2" />
        <rect className="bl-pillar p2" x="42" y="59" width="11" height="34" rx="2" />
        <rect className="bl-pillar p3" x="67" y="59" width="11" height="34" rx="2" />
        <rect className="bl-pillar p4" x="86" y="59" width="11" height="34" rx="2" />
      </g>
      <rect x="15" y="93" width="90" height="6" rx="2.5" fill="#D9962E" />
      <rect x="9" y="99" width="102" height="6" rx="2.5" fill="#B7761A" />
    </svg>
  );
}

/** Loader card in the middle of the screen, over a soft blurred page. */
function LoaderOverlay({ label }: { label: string }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="page-loader-card">
        <BankLoader />
        <div className="page-loader-text">
          {label}
          <span className="page-loader-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      </div>
    </div>
  );
}

const SHOW_AFTER_MS = 120; // quick page changes never flash the loader
const MIN_VISIBLE_MS = 450; // once shown, it never blinks off at once
const GIVE_UP_MS = 20000;

/**
 * Mounted once in the app shell (inside <Suspense>, it reads the query string). Watches taps on links inside the app and shows
 * the loader until the new page is on screen.
 */
export function NavLoader() {
  const pathname = usePathname();
  const search = useSearchParams()?.toString() ?? "";
  const where = `${pathname}?${search}`;
  const s = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);

  // Catch taps on in-app links (sidebar, bottom nav, rows, buttons that are links).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // same page
      emit({ navigating: true, target: url.pathname });
    };
    // Capture phase: Next's <Link> calls preventDefault() before a bubbling listener would see the tap.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // The address changed: the new page (or its loading.tsx) is now showing.
  const lastWhere = useRef(where);
  useEffect(() => {
    if (lastWhere.current !== where) {
      lastWhere.current = where;
      if (state.navigating) emit({ navigating: false });
    }
  }, [where]);

  // Back/forward to a page that is already cached.
  useEffect(() => {
    const done = () => state.navigating && emit({ navigating: false });
    window.addEventListener("popstate", done);
    return () => window.removeEventListener("popstate", done);
  }, []);

  const busy = s.navigating || s.holds > 0;

  useEffect(() => {
    if (busy) {
      const show = setTimeout(() => {
        shownAt.current = Date.now();
        setVisible(true);
      }, SHOW_AFTER_MS);
      const giveUp = setTimeout(() => emit({ navigating: false }), GIVE_UP_MS);
      return () => {
        clearTimeout(show);
        clearTimeout(giveUp);
      };
    }
    if (!visible) return;
    const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - shownAt.current));
    const hide = setTimeout(() => setVisible(false), wait);
    return () => clearTimeout(hide);
  }, [busy, visible]);

  if (!visible) return null;
  return <LoaderOverlay label={labelFor(s.target || pathname || "/")} />;
}

/**
 * Put inside a loading.tsx: keeps the loader on screen until the real page replaces
 * the loading screen. It draws nothing itself.
 */
export function LoaderHold() {
  useEffect(() => {
    emit({ holds: state.holds + 1, target: state.target || location.pathname });
    return () => emit({ holds: Math.max(0, state.holds - 1), navigating: false, target: "" });
  }, []);
  return null;
}
