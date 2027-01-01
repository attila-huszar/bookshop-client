import { lazy, Suspense, useEffect, useState, ViewTransition } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation } from 'react-router'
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
  const location = useLocation()
  const pageKey = `${location.pathname}${location.search}`
  const [loadChat, setLoadChat] = useState(false)

  useEffect(() => {
    // Defer the chat chunk until the browser is idle so it doesn't compete
    // with critical initial resources.
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => setLoadChat(true), {
        timeout: 2000,
      })
      return () => window.cancelIdleCallback(id)
    }

    const id = window.setTimeout(() => setLoadChat(true), 0)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <StyledLayout>
      <SkipLink href="#main-content">{t('navigation.skipToContent')}</SkipLink>
      <PageShadow aria-hidden="true" />
      <ExtraSpace />
      <Header />
      <MainContent id="main-content" tabIndex={-1}>
        <ViewTransition name="page" key={pageKey}>
          <div>
            <Suspense fallback={<Loading fullScreen />}>
              <Outlet />
            </Suspense>
          </div>
        </ViewTransition>
      </MainContent>
      <Footer />
      {chatAvailability?.enabled && loadChat && (
        <Suspense fallback={null}>
          <BookshopChat />
        </Suspense>
      )}
    </StyledLayout>
  )
}
