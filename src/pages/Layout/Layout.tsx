import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { matchPath, Outlet, useLocation } from 'react-router'
import { cataloguePaths } from '@/routes/route'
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
  const { pathname } = useLocation()
  const isCatalogue = cataloguePaths.some((path) => matchPath(path, pathname))
  const { data: chatAvailability } = useChatAvailabilityQuery(undefined, {
    skip: !isCatalogue,
  })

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
      {isCatalogue && chatAvailability?.enabled && (
        <Suspense fallback={null}>
          <BookshopChat />
        </Suspense>
      )}
    </StyledLayout>
  )
}
