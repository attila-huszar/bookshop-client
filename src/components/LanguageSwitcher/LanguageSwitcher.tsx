import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { languageStorageKey, shopLanguage, type ShopLanguage } from '@/i18n'
import { IconButton } from '@/components/Button'
import { localStorageAdapter } from '@/helpers/browserStorage'
import { getCountryFlagUrl } from '@/helpers/images'
import { languageOptions } from '@/constants/defaultValues'
import { SpinnerIcon } from '@/assets/svg'
import {
  FlagImage,
  MenuLanguageButton,
  Switcher,
} from './LanguageSwitcher.style'

export function LanguageSwitcher({
  variant = 'icon',
}: {
  variant?: 'menu' | 'icon'
}) {
  const { t, i18n } = useTranslation()
  const selected = shopLanguage(i18n.resolvedLanguage)
  const flagCountry =
    languageOptions.find((option) => option.language === selected)?.country ??
    languageOptions[0].country
  const nextLanguage = selected === 'en' ? 'hu' : 'en'
  const switchLabel = t('language.switchTo', {
    language: t(`language.${nextLanguage}`),
  })
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const switching = useRef(false)

  const handleLanguageChange = async (language: ShopLanguage) => {
    if (switching.current) {
      return
    }

    switching.current = true
    setIsLoading(true)
    setHasError(false)

    try {
      await i18n.changeLanguage(language)

      if (!i18n.hasResourceBundle(language, 'translation')) {
        setHasError(true)

        return
      }

      try {
        localStorageAdapter.set(languageStorageKey, language)
      } catch {
        // Language switching still works when browser storage is unavailable.
      }
    } catch {
      setHasError(true)
    } finally {
      switching.current = false
      setIsLoading(false)
    }
  }

  const flag = (
    <FlagImage
      key={flagCountry}
      src={getCountryFlagUrl(flagCountry)}
      alt=""
      width={24}
      height={16}
      onLoad={(event) => {
        event.currentTarget.style.visibility = 'visible'
      }}
    />
  )

  return (
    <Switcher $variant={variant} role="group" aria-label={t('language.label')}>
      {variant === 'icon' && (
        <IconButton
          type="button"
          $outline
          $color="var(--color-primary)"
          aria-label={switchLabel}
          title={switchLabel}
          loading={isLoading}
          onClick={() => void handleLanguageChange(nextLanguage)}
          icon={flag}
        />
      )}
      {variant === 'menu' && (
        <MenuLanguageButton
          type="button"
          aria-label={switchLabel}
          title={switchLabel}
          disabled={isLoading}
          aria-busy={isLoading}
          onClick={() => void handleLanguageChange(nextLanguage)}>
          {isLoading ? (
            <SpinnerIcon width={24} height={16} aria-hidden="true" />
          ) : (
            flag
          )}
          <span lang={selected}>{t(`language.${selected}`)}</span>
        </MenuLanguageButton>
      )}
      {isLoading && <p role="status">{t('language.loading')}</p>}
      {hasError && <p role="alert">{t('language.loadError')}</p>}
    </Switcher>
  )
}
