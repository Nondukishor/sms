export const pageSize = 10;

export type SearchParams = Record<string, string | string[] | undefined>;

export type PageWindow = {
  /** Search-param name that holds this list's page number. */
  param: string;
  page: number;
  pageCount: number;
  total: number;
  skip: number;
  take: number;
};

/**
 * Resolves the requested page of a list with `total` rows. Missing or
 * malformed values fall back to page 1; pages past the end clamp to the last.
 */
export function pageWindow(
  query: SearchParams,
  total: number,
  param = "page",
  size = pageSize,
): PageWindow {
  const raw = query[param];
  const requested =
    typeof raw === "string" && /^[1-9]\d{0,5}$/.test(raw) ? Number(raw) : 1;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const page = Math.min(requested, pageCount);
  return {
    param,
    page,
    pageCount,
    total,
    skip: (page - 1) * size,
    take: size,
  };
}

/** The rows of an already-loaded list that fall on the window's page. */
export function pageSlice<T>(items: T[], window: PageWindow) {
  return items.slice(window.skip, window.skip + window.take);
}

/** Page numbers to show, with null marking a gap. */
export function pageNumbers(page: number, pageCount: number) {
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const visible = [...pages]
    .filter((item) => item >= 1 && item <= pageCount)
    .sort((a, b) => a - b);
  return visible.flatMap((item, index) =>
    index > 0 && item - visible[index - 1] > 1 ? [null, item] : [item],
  );
}
