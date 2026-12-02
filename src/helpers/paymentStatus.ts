import { i18n } from '@/i18n'
import { paymentStatusEmoji } from '@/constants/payment'
import type { PaymentIntentStatus } from '@/types'

export const isPaymentSuccessful = (status: unknown) =>
  status === 'requires_capture' || status === 'succeeded'

export const isPaymentProcessingOrSuccessful = (status: unknown) =>
  status === 'processing' || isPaymentSuccessful(status)

export const getPaymentStatusLabel = (
  status: PaymentIntentStatus | undefined,
): string =>
  status ? i18n.t(`payment.labels.${status}`) : i18n.t('common.unknown')

export const formatPaymentStatus = (
  status: PaymentIntentStatus | undefined,
): string =>
  `${paymentStatusEmoji[status ?? 'unknown']} ${getPaymentStatusLabel(status)}`
