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

/** Parse the stored cover palette JSON; returns an empty array on missing or invalid data. */
export function parseCoverPalette(value: string | null | undefined): string[] {
  if (!value) {
    return []
  }

  try {
    const parsed: unknown = JSON.parse(value)

    if (!Array.isArray(parsed)) {
      return []
    }

    return parsed.filter((color): color is string => typeof color === 'string')
  } catch {
    return []
  }
}
