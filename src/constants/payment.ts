import type { PaymentIntentStatus, PaymentStatusState } from '@/types'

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

export const paymentStatusEmoji = {
  requires_payment_method: '💳',
  requires_confirmation: '🧾',
  requires_action: '🔐',
  processing: '⏳',
  requires_capture: '🔒',
  succeeded: '✅',
  canceled: '❌',

  // Local polling states and the fallback for an unknown status.
  checking: '⏳',
  retry: '🔄',
  timeout: '⏱️',
  failure: '⚠️',
  unknown: '❓',
} as const satisfies Record<PaymentStatusState['type'] | 'unknown', string>
