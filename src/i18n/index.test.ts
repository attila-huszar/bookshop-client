import { createElement } from 'react'
import { useTranslation } from 'react-i18next'
import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import en from '../../public/locales/en.json'
import hu from '../../public/locales/hu.json'

let translations: typeof import('./index')

function urlToString(url: string | URL | Request): string {
  if (typeof url === 'string') return url
  if (url instanceof URL) return url.href
  return url.url
}

function TermsTitle() {
  const { t } = useTranslation('translation', { i18n: translations.i18n })

  return createElement('p', null, t('terms.title'))
}

async function importTranslations(): Promise<void> {
  translations = await import('./index')
  if (!translations.i18n.isInitialized) {
    await new Promise<void>((resolve) => {
      translations.i18n.on('initialized', () => resolve())
    })
  }
  expect(translations.i18n.isInitialized).toBe(true)
}

beforeEach(() => {
  vi.resetModules()
  localStorage.removeItem('language')
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US'])
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US')
})

describe('local translations', () => {
  it('switches between both languages', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/locales/en.json') {
        return Promise.resolve(Response.json(en))
      }
      if (url === '/locales/hu.json') {
        return Promise.resolve(Response.json(hu))
      }
      return Promise.reject(new Error(`Unexpected URL: ${urlToString(url)}`))
    })
    await importTranslations()

    await waitFor(() =>
      expect(translations.i18n.t('terms.title')).toBe(en.terms.title),
    )

    await translations.i18n.changeLanguage('hu')

    await waitFor(() =>
      expect(translations.i18n.t('terms.title')).toBe(hu.terms.title),
    )
    expect(document.documentElement.lang).toBe('hu')
    expect(localStorage.getItem('language')).toBeNull()

    await translations.i18n.changeLanguage('en')

    await waitFor(() =>
      expect(translations.i18n.t('terms.title')).toBe(en.terms.title),
    )
    expect(document.documentElement.lang).toBe('en')
  })

  it('loads only Hungarian for the saved preference at startup', async () => {
    localStorage.setItem('language', 'hu')
    const request = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/locales/hu.json') {
        return Promise.resolve(Response.json(hu))
      }
      return Promise.reject(new Error(`Unexpected URL: ${urlToString(url)}`))
    })
    await importTranslations()

    expect(request.mock.calls.map(([url]) => url)).not.toContain(
      '/locales/en.json',
    )
    expect(translations.i18n.resolvedLanguage).toBe('hu')
    expect(
      translations.i18n.t('terms.orderButton', {
        amount: '12.00',
        currency: 'EUR',
      }),
    ).toContain('Megrendelés és fizetés')
  })

  it('uses saved English even when the browser prefers Hungarian', async () => {
    localStorage.setItem('language', 'en')
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['hu-HU'])
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/locales/en.json') {
        return Promise.resolve(Response.json(en))
      }
      return Promise.reject(new Error(`Unexpected URL: ${urlToString(url)}`))
    })
    await importTranslations()

    expect(translations.i18n.resolvedLanguage).toBe('en')
    expect(localStorage.getItem('language')).toBe('en')
  })
})

describe('cross-tab language preferences', () => {
  let stop: (() => void) | undefined

  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/locales/en.json') {
        return Promise.resolve(Response.json(en))
      }
      if (url === '/locales/hu.json') {
        return Promise.resolve(Response.json(hu))
      }
      return Promise.reject(new Error(`Unexpected URL: ${urlToString(url)}`))
    })
  })

  afterEach(() => {
    stop?.()
    stop = undefined
  })

  function notifyLanguageChange(storageArea = localStorage, key = 'language') {
    window.dispatchEvent(new StorageEvent('storage', { storageArea, key }))
  }

  it('adopts the current saved preference and updates mounted content without writing it back', async () => {
    await importTranslations()
    stop = translations.listenForLanguageChanges()
    render(createElement(TermsTitle))
    localStorage.setItem('language', 'hu')
    const save = vi.spyOn(Storage.prototype, 'setItem')

    await act(async () => {
      const changed = new Promise<void>((resolve) => {
        translations.i18n.once('languageChanged', () => resolve())
      })

      // The stored value is authoritative, even if an older event was queued.
      window.dispatchEvent(
        new StorageEvent('storage', {
          storageArea: localStorage,
          key: 'language',
          newValue: 'en',
        }),
      )
      await changed
    })

    expect(await screen.findByText(hu.terms.title)).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('hu')
    expect(save).not.toHaveBeenCalled()
  })

  it('ignores unrelated storage events and invalid saved languages', async () => {
    await importTranslations()
    stop = translations.listenForLanguageChanges()
    const change = vi.spyOn(translations.i18n, 'changeLanguage')
    localStorage.setItem('language', 'hu')
    notifyLanguageChange(sessionStorage)
    notifyLanguageChange(localStorage, 'cart')
    localStorage.setItem('language', '{"language":"hu"}')
    notifyLanguageChange()

    expect(change).not.toHaveBeenCalled()
    expect(translations.i18n.resolvedLanguage).toBe('en')
  })

  it('catches missed preferences when a tab becomes visible', async () => {
    await importTranslations()
    stop = translations.listenForLanguageChanges()
    localStorage.setItem('language', 'hu')
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(translations.i18n.resolvedLanguage).toBe('en')

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))

    await waitFor(() => expect(translations.i18n.resolvedLanguage).toBe('hu'))
  })

  it('stops updating the language after cleanup', async () => {
    await importTranslations()
    stop = translations.listenForLanguageChanges()
    stop()

    localStorage.setItem('language', 'hu')
    notifyLanguageChange()
    window.dispatchEvent(new Event('focus'))

    expect(translations.i18n.resolvedLanguage).toBe('en')
  })
})

describe('CDN translations', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_I18N_CDN_URL', 'https://cdn.tolg.ee/test-cdn-url')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('loads translations from the CDN when available', async () => {
    const request = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === 'https://cdn.tolg.ee/test-cdn-url/en.json') {
        return Promise.resolve(
          Response.json({ terms: { title: 'Published terms' } }),
        )
      }
      return Promise.reject(new Error(`Unexpected URL: ${urlToString(url)}`))
    })
    await importTranslations()
    render(createElement(TermsTitle))

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        'https://cdn.tolg.ee/test-cdn-url/en.json',
        expect.objectContaining({ method: 'GET' }),
      ),
    )
    expect(await screen.findByText('Published terms')).toBeVisible()
  })

  it('falls back to local locale files when the CDN request fails', async () => {
    const request = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === 'https://cdn.tolg.ee/test-cdn-url/en.json') {
        return Promise.reject(new TypeError('Failed to fetch'))
      }
      if (url === '/locales/en.json') {
        return Promise.resolve(Response.json(en))
      }
      return Promise.reject(new Error(`Unexpected URL: ${urlToString(url)}`))
    })
    await importTranslations()
    render(createElement(TermsTitle))

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        'https://cdn.tolg.ee/test-cdn-url/en.json',
        expect.objectContaining({ method: 'GET' }),
      ),
    )
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/locales/en.json',
        expect.objectContaining({ method: 'GET' }),
      ),
    )
    expect(await screen.findByText(en.terms.title)).toBeVisible()
  })

  it('uses local locale files when CDN URL is not set', async () => {
    vi.unstubAllEnvs()
    const request = vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      if (url === '/locales/en.json') {
        return Promise.resolve(Response.json(en))
      }
      return Promise.reject(new Error(`Unexpected URL: ${urlToString(url)}`))
    })
    await importTranslations()

    await waitFor(() =>
      expect(request).toHaveBeenCalledWith(
        '/locales/en.json',
        expect.objectContaining({ method: 'GET' }),
      ),
    )
    expect(translations.i18n.t('terms.title')).toBe(en.terms.title)
  })
})
