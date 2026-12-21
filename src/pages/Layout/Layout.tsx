import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router'
import { useChatAvailabilityQuery } from '@/store/api/chatApi'
import { Footer } from '@/components/Footer'
import { ExtraSpace, Header } from '@/components/Header'
import { Loading } from '@/components/Loading'
import { MainContent, PageShadow, SkipLink, StyledLayout } from './Layout.style'

const BookshopChat = lazy(
  () => import('@/components/BookshopChat/BookshopChat'),
)

export function Layout() {
  const { t } = useTranslation()
  const { data: chatAvailability } = useChatAvailabilityQuery()

  return (
    <StyledLayout>
      <SkipLink href="#main-content">{t('navigation.skipToContent')}</SkipLink>
      <PageShadow aria-hidden="true" />
      <ExtraSpace />
      <Header />
      <MainContent id="main-content" tabIndex={-1}>
        <Suspense fallback={<Loading fullScreen />}>
          <Outlet />
        </Suspense>
      </MainContent>
      <Footer />
      {chatAvailability?.enabled && (
        <Suspense fallback={null}>
          <BookshopChat />
        </Suspense>
      )}
    </StyledLayout>
  )
}
