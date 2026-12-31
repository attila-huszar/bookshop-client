import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE } from '@/routes/route'
import { booksApi, useBooksByPropertyQuery } from '@/store/api/booksApi'
import { booksQueryArgs } from '@/store/selectors'
import { Button } from '@/components/Button'
import { useAppSelector } from '@/hooks/redux'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'
import { showBookCoverPlaceholder } from '@/helpers/images'
import { CacheTime, uiTiming } from '@/constants/time'
import { BookCollection } from '@/types'
import { imagePlaceholder } from '@/assets/svg'
import {
  CoverGlow,
  CoverImage,
  FeaturedBook,
  FeaturedBooks,
  FeaturedCover,
  FeaturedLink,
  FeaturedTitle,
  SkeletonCover,
  StyledFeatured,
  Welcome,
} from './Featured.style'

export function Featured({ skipQuery = false }: { skipQuery?: boolean }) {
  const { t } = useTranslation()
  const queryArgs = useAppSelector(booksQueryArgs)
  const prefetchBook = booksApi.usePrefetch('book', {
    ifOlderThan: CacheTime.FiveMinutes,
  })
  const prefetchBookOnHover = useDebouncedCallback(
    prefetchBook,
    uiTiming.prefetchDelayMs,
  )
  const prefetchBooks = booksApi.usePrefetch('books', {
    ifOlderThan: CacheTime.FiveMinutes,
  })
  const prefetchOptions = booksApi.usePrefetch('searchOptions', {
    ifOlderThan: CacheTime.OneHour,
  })

  const prefetchShop = () => {
    void prefetchBooks(queryArgs)
    void prefetchOptions(undefined)
  }

  const prefetchShopOnHover = useDebouncedCallback(
    prefetchShop,
    uiTiming.prefetchDelayMs,
  )

  const {
    data: featuredBooks = [],
    isLoading,
    isUninitialized,
  } = useBooksByPropertyQuery(BookCollection.Featured, {
    skip: skipQuery,
    refetchOnMountOrArgChange: CacheTime.FifteenMinutes,
  })
  const navigate = useNavigate()
  const reserveSpace = isLoading || isUninitialized

  return (
    <StyledFeatured>
      <Welcome>
        <h2>{t('home.featured')}</h2>
        <p>{t('home.featuredDescription')}</p>
        <Button
          onClick={() => void navigate(`/${ROUTE.BOOKS}`)}
          onMouseEnter={prefetchShopOnHover}
          onMouseLeave={prefetchShopOnHover.cancel}
          onFocus={prefetchShop}
          $shadow
          $size="wide"
          $textSize="lg">
          {t('home.findBook')}
        </Button>
      </Welcome>
      {featuredBooks.length > 0 ? (
        <FeaturedBooks>
          {featuredBooks.map((book, index) => {
            const coverSrc = book.imgUrl || imagePlaceholder

            return (
              <FeaturedBook key={book.id}>
                <FeaturedLink
                  to={`/${ROUTE.BOOK}?id=${book.id}`}
                  onMouseEnter={() => prefetchBookOnHover(book.id)}
                  onMouseLeave={prefetchBookOnHover.cancel}
                  onFocus={() => void prefetchBook(book.id)}>
                  <FeaturedCover>
                    <CoverGlow
                      src={coverSrc}
                      alt=""
                      aria-hidden="true"
                      fetchPriority={index === 0 ? 'high' : undefined}
                      onError={showBookCoverPlaceholder}
                    />
                    <CoverImage
                      src={coverSrc}
                      alt={book.title}
                      fetchPriority={index === 0 ? 'high' : undefined}
                      onError={showBookCoverPlaceholder}
                    />
                  </FeaturedCover>
                  <FeaturedTitle aria-hidden="true">{book.title}</FeaturedTitle>
                </FeaturedLink>
              </FeaturedBook>
            )
          })}
        </FeaturedBooks>
      ) : reserveSpace ? (
        <FeaturedBooks aria-hidden="true">
          {[0, 1, 2].map((slot) => (
            <FeaturedBook key={slot}>
              <SkeletonCover />
            </FeaturedBook>
          ))}
        </FeaturedBooks>
      ) : null}
    </StyledFeatured>
  )
}
