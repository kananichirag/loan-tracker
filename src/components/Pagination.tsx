import Link from "next/link";
import { Icon } from "./ui";

export const PAGE_SIZE = 20;

/** Reads ?page= safely: always an integer from 1 to the last page. */
export function pageFrom(raw: string | undefined, total: number, size = PAGE_SIZE) {
  const last = Math.max(1, Math.ceil(total / size));
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) && n >= 1 ? Math.min(n, last) : 1;
}

/** Page numbers to show: 1 … 4 5 [6] 7 8 … 20 */
function pageList(page: number, last: number): (number | "…")[] {
  const out: (number | "…")[] = [];
  const from = Math.max(2, page - 1);
  const to = Math.min(last - 1, page + 1);
  out.push(1);
  if (from > 2) out.push("…");
  for (let i = from; i <= to; i++) out.push(i);
  if (to < last - 1) out.push("…");
  if (last > 1) out.push(last);
  return out;
}

/** Server-rendered pagination: plain links, so it works without JavaScript and keeps search/filter params. */
export function Pagination({
  page,
  total,
  basePath,
  params = {},
  size = PAGE_SIZE,
  noun = "items",
}: {
  page: number;
  total: number;
  basePath: string;
  params?: Record<string, string | undefined>;
  size?: number;
  noun?: string;
}) {
  const last = Math.max(1, Math.ceil(total / size));
  if (total === 0) return null;
  const href = (p: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);

  return (
    <nav className="pagination" aria-label="Pages">
      <span className="small muted">
        Showing {from}–{to} of {total} {noun}
      </span>
      {last > 1 && (
        <div className="pages">
          {page > 1 ? (
            <Link prefetch={false} href={href(page - 1)} className="page-btn" aria-label="Previous page">
              <Icon name="back" size={14} /> <span className="page-word">Prev</span>
            </Link>
          ) : (
            <span className="page-btn disabled" aria-hidden="true">
              <Icon name="back" size={14} /> <span className="page-word">Prev</span>
            </span>
          )}
          {pageList(page, last).map((p, i) =>
            p === "…" ? (
              <span key={`gap-${i}`} className="page-gap">
                …
              </span>
            ) : (
              <Link
                prefetch={false}
                key={p}
                href={href(p)}
                className={`page-btn${p === page ? " active" : ""}`}
                aria-current={p === page ? "page" : undefined}
              >
                {p}
              </Link>
            ),
          )}
          {page < last ? (
            <Link prefetch={false} href={href(page + 1)} className="page-btn" aria-label="Next page">
              <span className="page-word">Next</span> <Icon name="back" size={14} className="flip" />
            </Link>
          ) : (
            <span className="page-btn disabled" aria-hidden="true">
              <span className="page-word">Next</span> <Icon name="back" size={14} className="flip" />
            </span>
          )}
        </div>
      )}
    </nav>
  );
}
