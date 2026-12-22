import { initReactI18next } from 'react-i18next'
import i18next, { type i18n as I18n } from 'i18next'
import ChainedBackend from 'i18next-chained-backend'
import HttpBackend from 'i18next-http-backend'
import { log } from '@/api/logs'
import { localStorageAdapter } from '@/helpers/browserStorage'

const supportedLngs = ['en', 'hu'] as const

export type ShopLanguage = (typeof supportedLngs)[number]
const defaultLanguage: ShopLanguage = 'en'
export const languageStorageKey = 'language'

function supportedLanguage(language: unknown): ShopLanguage | undefined {
  if (typeof language !== 'string') {
    return undefined
  }

  const baseLanguage = language.toLowerCase().split('-')[0]

  return supportedLngs.find((supported) => supported === baseLanguage)
}

export function shopLanguage(language: string | undefined): ShopLanguage {
  return supportedLanguage(language) ?? defaultLanguage
}

function storedLanguage(): ShopLanguage | undefined {
  try {
    return supportedLanguage(
      localStorageAdapter.get<unknown>(languageStorageKey),
    )
  } catch {
    return undefined
  }
}

function browserLanguage(): ShopLanguage | undefined {
  const languages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language]

  return languages
    .map(supportedLanguage)
    .find((language) => language !== undefined)
}

const i18nCdnUrl = import.meta.env.VITE_I18N_CDN_URL?.trim()
const localLocalePath = '/locales/{{lng}}.json'
const backend = i18nCdnUrl
  ? {
      backends: [HttpBackend, HttpBackend],
      backendOptions: [
        { loadPath: `${i18nCdnUrl}/{{lng}}.json` },
        { loadPath: localLocalePath },
      ],
    }
  : {
      backends: [HttpBackend],
      backendOptions: [{ loadPath: localLocalePath }],
    }

export const i18n: I18n = i18next.createInstance()

i18n.use(ChainedBackend).use(initReactI18next)

i18n.on('languageChanged', (language: string) => {
  document.documentElement.lang = shopLanguage(language)
})

export function listenForLanguageChanges() {
  const synchronize = () => {
    const language = storedLanguage()

    if (!language || language === i18n.resolvedLanguage) {
      return
    }

    void i18n.changeLanguage(language).catch((error: unknown) => {
      log.error('Unable to synchronize language', { error })
    })
  }

  const onStorage = (event: StorageEvent) => {
    if (
      event.storageArea === localStorage &&
      (event.key === languageStorageKey || event.key === null)
    ) {
      synchronize()
    }
  }

  const onForeground = () => {
    if (document.visibilityState === 'visible') {
      synchronize()
    }
  }

  window.addEventListener('storage', onStorage)
  window.addEventListener('focus', onForeground)
  window.addEventListener('pageshow', onForeground)
  document.addEventListener('visibilitychange', onForeground)

  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('focus', onForeground)
    window.removeEventListener('pageshow', onForeground)
    document.removeEventListener('visibilitychange', onForeground)
  }
}

void i18n.init({
  lng: storedLanguage() ?? browserLanguage() ?? defaultLanguage,
  supportedLngs,
  backend,
  interpolation: { escapeValue: false },
  react: { bindI18nStore: 'added' },
})
