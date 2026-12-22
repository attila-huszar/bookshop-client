export type Filters = {
  genre: string[]
  price: number[]
  discount: 'allBooks' | 'discountOnly' | 'fullPriceOnly'
  publishYear: number[]
  rating: Rating
}

type Rating = 0.5 | 1.5 | 2.5 | 3.5 | 4.5
export type BookComparison = `${'eq' | 'gt' | 'gte' | 'lt' | 'lte'}:${number}`

/** Applied catalogue criteria use API parameter names and omit inactive filters. */
export type BookCriteria = {
  genre?: string[]
  discountPrice?: BookComparison[]
  discount?: BookComparison[]
  publishYear?: BookComparison[]
  rating?: BookComparison[]
}
