import type { BookComparison, BookCriteria, Filters } from '@/types'

export type BooksQueryArgs = {
  currentPage: number
  itemsPerPage: number
  criteria?: BookCriteria
}

/** Omit bounds covering the initial range and reuse the unfiltered query when nothing narrows it. */
export function buildBookCriteria(
  initial: Filters,
  filters?: Filters,
): BookCriteria | undefined {
  if (!filters) {
    return undefined
  }

  const criteria: BookCriteria = {}
  const ranges = [
    ['discountPrice', filters.price, initial.price],
    ['publishYear', filters.publishYear, initial.publishYear],
  ] as const

  for (const [field, range, initialRange] of ranges) {
    const [min, max] = range
    const [initialMin = -Infinity, initialMax = Infinity] = initialRange
    const bounds: BookComparison[] = []

    if (min !== undefined && min > initialMin) {
      bounds.push(`gte:${min}`)
    }

    if (max !== undefined && max < initialMax) {
      bounds.push(`lte:${max}`)
    }

    if (bounds.length > 0) {
      criteria[field] = bounds
    }
  }

  if (filters.genre.length) {
    criteria.genre = filters.genre
  }

  if (filters.discount === 'discountOnly') {
    criteria.discount = ['gte:1']
  } else if (filters.discount === 'fullPriceOnly') {
    criteria.discount = ['eq:0']
  }

  if (filters.rating > 1) {
    criteria.rating = [`gte:${filters.rating}`]
  }

  return Object.keys(criteria).length ? criteria : undefined
}

export function booksSearchParams({
  currentPage,
  itemsPerPage,
  criteria,
}: BooksQueryArgs): URLSearchParams {
  const params = new URLSearchParams({
    page: String(currentPage),
    limit: String(itemsPerPage),
  })

  for (const [key, value] of Object.entries(criteria ?? {})) {
    for (const item of value ?? []) {
      params.append(key, item)
    }
  }

  return params
}
