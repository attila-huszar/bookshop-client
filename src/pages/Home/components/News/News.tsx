import { useTranslation } from 'react-i18next'
import { useNewsQuery } from '@/store/api/newsApi'
import { SwiperComponent } from '@/components/SwiperComponent'
import { CacheTime } from '@/constants/time'
import { StyledNews } from './News.style'
import { NewsCard } from './NewsCard'
import { NewsCardPlaceholder } from './NewsCardPlaceholder'

export function News({ skipQuery = false }: { skipQuery?: boolean }) {
  const { t } = useTranslation()

  const {
    data: newsItems = [],
    isLoading,
    isUninitialized,
  } = useNewsQuery(undefined, {
    skip: skipQuery,
    refetchOnMountOrArgChange: CacheTime.FifteenMinutes,
  })
  const reserveSpace = isLoading || isUninitialized

  if (!newsItems.length && !reserveSpace) {
    return null
  }

  return (
    <StyledNews>
      <h2>{t('home.news')}</h2>
      {newsItems.length > 0 ? (
        <SwiperComponent>
          {newsItems.map((newsItem) => (
            <NewsCard key={newsItem.id} {...newsItem} />
          ))}
        </SwiperComponent>
      ) : (
        <NewsCardPlaceholder />
      )}
    </StyledNews>
  )
}
