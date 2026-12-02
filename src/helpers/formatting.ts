import { i18n } from '@/i18n'
import { defaultCurrency } from '@/constants/defaultValues'
import type { Order } from '@/types'

export function formatDateTime(dateString: string | null): string {
  if (!dateString) {
    return '✖️'
  }

  try {
    const date = new Date(dateString)

    return date.toLocaleDateString(i18n.resolvedLanguage ?? 'en', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return dateString
  }
}

export function formatPaidAt({
  paidAt,
  paymentStatus,
}: Pick<Order, 'paidAt' | 'paymentStatus'>): string {
  if (paidAt) {
    return formatDateTime(paidAt)
  }

  return paymentStatus === 'succeeded' ? '✏️' : '✖️'
}

export function formatAmount(amount: number, language = 'en'): string {
  return amount.toLocaleString(language, {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  })
}

export function formatCurrencyAmount(amount: number, currency: string): string {
  const formattedAmount = amount.toLocaleString(i18n.resolvedLanguage ?? 'en')
  const currencyCode = (currency || defaultCurrency).toUpperCase()

  return `${formattedAmount} ${currencyCode}`
}
