import type { SyntheticEvent } from 'react'
import imagePlaceholder from '@/assets/svg/image_placeholder.svg'

export function getCountryFlagUrl(countryCode: string): string {
  return `https://flagcdn.com/${countryCode.toLowerCase()}.svg`
}

export function showBookCoverPlaceholder(
  event: SyntheticEvent<HTMLImageElement>,
) {
  const image = event.currentTarget

  if (image.getAttribute('src') !== imagePlaceholder) {
    image.src = imagePlaceholder
  }
}
