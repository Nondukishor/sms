"use client";

import { usePathname, useSearchParams } from "next/navigation";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { pageNumbers, type PageWindow } from "@/lib/pagination";
import { cn } from "@/lib/utils";

/** Page links that keep the current filters and drop one-off notices. */
export function Pager({
  window: { param, page, pageCount, total, skip, take },
  label,
}: {
  window: PageWindow;
  label: string;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  if (total === 0) return null;

  const href = (target: number) => {
    const next = new URLSearchParams(params);
    next.delete("message");
    next.delete("error");
    if (target === 1) next.delete(param);
    else next.set(param, String(target));
    const query = next.toString();
    return pathname + (query ? "?" + query : "");
  };
  const edge = (target: number, enabled: boolean) =>
    enabled
      ? { href: href(target) }
      : {
          "aria-disabled": true,
          tabIndex: -1,
          className: "pointer-events-none opacity-50",
        };

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t px-4 py-3 sm:flex-row">
      <p className="text-xs text-muted-foreground tabular-nums">
        Showing {skip + 1}–{Math.min(skip + take, total)} of {total}
      </p>
      {pageCount > 1 && (
        <Pagination
          aria-label={label + " pages"}
          className="mx-0 w-auto justify-end"
        >
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious {...edge(page - 1, page > 1)} />
            </PaginationItem>
            {pageNumbers(page, pageCount).map((item, index) => (
              <PaginationItem
                key={item ?? "gap-" + index}
                className={cn(item !== page && "max-sm:hidden")}
              >
                {item === null ? (
                  <PaginationEllipsis className="max-sm:hidden" />
                ) : (
                  <PaginationLink
                    href={href(item)}
                    isActive={item === page}
                    aria-label={"Page " + item}
                  >
                    {item}
                  </PaginationLink>
                )}
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext {...edge(page + 1, page < pageCount)} />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
