export function getPageCount(total: number, itemsPerPage: number): number {
  return Math.ceil(total / itemsPerPage)
}

/** Keep page 1 selected when there are no results. */
export function clampPageToResults(
  page: number,
  total: number,
  itemsPerPage: number,
): number {
  return Math.min(page, Math.max(1, getPageCount(total, itemsPerPage)))
}
