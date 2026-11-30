import type { PaymentIntentStatus } from '@/types'

export const checkoutQueryParams = {
  paymentIntent: 'payment_intent',
  paymentToken: 'payment_intent_client_secret',
  redirectStatus: 'redirect_status',
} as const

export const paymentIntentStatuses: readonly PaymentIntentStatus[] = [
  'requires_payment_method',
  'requires_confirmation',
  'requires_action',
  'processing',
  'requires_capture',
  'succeeded',
  'canceled',
]
