import { useTranslation } from 'react-i18next'
import { useBooksByPropertyQuery } from '@/store/api/booksApi'
import { Card, CardPlaceholder } from '@/components/Card'
import { SwiperComponent } from '@/components/SwiperComponent'
import { CacheTime } from '@/constants/time'
import { BookCollection } from '@/types'
import { StyledTopSellers } from './TopSellers.style'

export function TopSellers() {
  const { t } = useTranslation()

  const {
    data: booksTopSellers = [],
    isLoading,
    isUninitialized,
  } = useBooksByPropertyQuery(BookCollection.TopSellers, {
    refetchOnMountOrArgChange: CacheTime.FifteenMinutes,
  })
  const reserveSpace = isLoading || isUninitialized

  if (!booksTopSellers.length && !reserveSpace) {
    return null
  }

  return (
    <StyledTopSellers>
      <h2>{t('common.fields.topSellers')}</h2>
      {booksTopSellers.length > 0 ? (
        <SwiperComponent>
          {booksTopSellers.map((book) => (
            <Card key={book.id} book={book} imageLoading="lazy" />
          ))}
        </SwiperComponent>
      ) : (
        <CardPlaceholder />
      )}
    </StyledTopSellers>
  )
}
