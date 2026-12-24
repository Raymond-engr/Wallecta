import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { page: number; pageCount: number; onPageChange: (page: number) => void };

const chip =
  "grid h-8 min-w-8 place-items-center rounded-lg border border-navy/10 px-2 font-amount text-xs font-semibold tabular-nums text-navy transition-colors";

function pagesToShow(page: number, count: number): (number | "gap")[] {
  if (count <= 5) return Array.from({ length: count }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, 4, "gap", count];
  if (page >= count - 2) return [1, "gap", count - 3, count - 2, count - 1, count];
  return [1, "gap", page - 1, page, page + 1, "gap", count];
}

export function Pagination({ page, pageCount, onPageChange }: Props) {
  return (
    <nav aria-label="Pagination">
      <ul className="flex items-center gap-1.5">
        <li>
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={cn(chip, "bg-canvas hover:bg-surface disabled:opacity-45")}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
        </li>
        {pagesToShow(page, pageCount).map((item, i) =>
          item === "gap" ? (
            <li key={`gap-${i}`} aria-hidden className={cn(chip, "bg-canvas")}>
              <Ellipsis className="size-3.5 text-navy/60" />
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                onClick={() => onPageChange(item)}
                className={cn(
                  chip,
                  item === page
                    ? "border-brand bg-brand text-white"
                    : "bg-surface hover:border-brand/30 hover:bg-brand/10",
                )}
              >
                {item}
              </button>
            </li>
          ),
        )}
        <li>
          <button
            type="button"
            aria-label="Next page"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
            className={cn(chip, "bg-canvas hover:bg-surface disabled:opacity-45")}
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </li>
      </ul>
    </nav>
  );
}
