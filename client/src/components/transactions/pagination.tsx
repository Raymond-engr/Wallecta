import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { page: number; pageCount: number; onPageChange: (page: number) => void };

const chip =
  "grid h-[18px] min-w-[18px] place-items-center rounded border-[0.5px] border-brand/10 px-[1.5px] text-[8px] leading-[18px] text-navy";

/** First page, last page and the neighbours of the current one, with "..." for the gaps. */
function pagesToShow(page: number, count: number): (number | "gap")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "gap", count];
  if (page >= count - 3) return [1, "gap", count - 4, count - 3, count - 2, count - 1, count];
  return [1, "gap", page - 1, page, page + 1, "gap", count];
}

/** Figma 76:2919. */
export function Pagination({ page, pageCount, onPageChange }: Props) {
  return (
    <nav aria-label="Pagination">
      <ul className="flex items-center gap-1">
        <li>
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={cn(chip, "bg-canvas disabled:opacity-50")}
          >
            <ChevronLeft className="size-3" aria-hidden />
          </button>
        </li>
        {pagesToShow(page, pageCount).map((item, i) =>
          item === "gap" ? (
            <li key={`gap-${i}`} aria-hidden className={cn(chip, "bg-canvas")}>
              <Ellipsis className="size-3" />
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                onClick={() => onPageChange(item)}
                className={cn(chip, item === page ? "bg-brand text-white" : "bg-surface hover:bg-brand/10")}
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
            className={cn(chip, "bg-canvas disabled:opacity-50")}
          >
            <ChevronRight className="size-3" aria-hidden />
          </button>
        </li>
      </ul>
    </nav>
  );
}
