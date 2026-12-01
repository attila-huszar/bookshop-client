import { type SubmitEvent, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useElements, useStripe } from '@stripe/react-stripe-js'
import type { ParseKeys, TFunction } from 'i18next'
import { ROUTE } from '@/routes/route'
import {
  useAcceptPaymentTermsMutation,
  useLazyPaymentQuery,
} from '@/store/api/paymentsApi'
import { checkoutSuperseded } from '@/store/slices/payment'
import { areCartItemsEqual, readStoredCart } from '@/helpers/cart'
import { readCheckoutPaymentId } from '@/helpers/checkoutStorage'
import { getApiError, getErrorMessage } from '@/helpers/errors'
import { isPaymentProcessingOrSuccessful } from '@/helpers/paymentStatus'
import { baseURL } from '@/constants/envConfig'
import { checkoutQueryParams } from '@/constants/payment'
import type {
  ApiError,
  CartItem,
  CheckoutTerms,
  ErrorCode,
  StripeError,
  StripeErrorType,
} from '@/types'
import { HttpErrorCode, TermsErrorCode } from '@/types/ApiError'
import { useAppDispatch } from './redux'
import { useComponentLifetime } from './useComponentLifetime'
import { useLanguage } from './useLanguage'

const retryableApiCodes: readonly ErrorCode[] = [
  HttpErrorCode.Internal,
  HttpErrorCode.DatabaseBusy,
  HttpErrorCode.Timeout,
  HttpErrorCode.RateLimited,
  HttpErrorCode.UnknownResponse,
  TermsErrorCode.Unavailable,
]

const retryableStripeErrorTypes: readonly StripeErrorType[] = [
  'api_connection_error',
  'api_error',
  'rate_limit_error',
]

function getStripePaymentErrorMessage(
  error: Pick<StripeError, 'type' | 'message'>,
  t: TFunction,
): string {
  switch (error.type) {
    case 'card_error':
    case 'validation_error':
      return error.message ?? t(`payment.errors.${error.type}`)

    case 'rate_limit_error':
    case 'api_connection_error':
    case 'api_error':
    case 'authentication_error':
    case 'invalid_request_error':
    case 'idempotency_error':
      return t(`payment.errors.${error.type}`)

    default:
      return error.message ?? t('common.unexpectedError')
  }
}

type SubmissionError = {
  messageKey?: ParseKeys
  message?: string
  apiError?: ApiError
  stripeError?: Pick<StripeError, 'type' | 'message'>
  retryable?: boolean
}

type PaymentSubmitInput = {
  email: string
  paymentId: string
  orderItems: CartItem[]
  terms: CheckoutTerms | null
  termsAccepted: boolean
}

export function usePaymentSubmit(input: PaymentSubmitInput) {
  const { t, language } = useLanguage()
  const stripe = useStripe()
  const elements = useElements()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [submissionError, setSubmissionError] =
    useState<SubmissionError | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const submitting = useRef(false)
  const lifecycleRef = useComponentLifetime()
  const [acceptTerms] = useAcceptPaymentTermsMutation()
  const [retrievePayment] = useLazyPaymentQuery()
  const { email, paymentId, orderItems, terms, termsAccepted } = input

  const recoverPaymentStatus = async (error: StripeError) => {
    if (
      error.code !== 'payment_intent_unexpected_state' &&
      !retryableStripeErrorTypes.includes(error.type)
    ) {
      return
    }

    // Another tab may have confirmed, or our response may have been lost.
    // A failed lookup must preserve the original confirmation error.
    const payment = await retrievePayment(paymentId, false)
      .unwrap()
      .catch(() => undefined)
    const status = payment?.status

    if (isPaymentProcessingOrSuccessful(status) || status === 'canceled') {
      return status
    }
  }

  const submitPayment = async (): Promise<void> => {
    const lifecycle = lifecycleRef.current

    if (submitting.current || !lifecycle?.active) {
      return
    }

    setSubmissionError(null)

    if (!terms || !termsAccepted) {
      setSubmissionError({ messageKey: 'terms.required' })

      return
    }

    const checkActivePayment = () => {
      if (readCheckoutPaymentId() === paymentId) {
        return true
      }

      dispatch(checkoutSuperseded())

      return false
    }

    if (paymentId && !checkActivePayment()) {
      return
    }

    if (!stripe || !elements || !paymentId) {
      setSubmissionError({ messageKey: 'checkout.notReady' })

      return
    }

    if (!email) {
      setSubmissionError({ messageKey: 'checkout.missingEmail' })

      return
    }

    const checkBasketMatchesOrder = () => {
      if (areCartItemsEqual(orderItems, readStoredCart())) {
        return true
      }

      setSubmissionError({ messageKey: 'checkout.basketChanged' })

      return false
    }

    if (!checkBasketMatchesOrder()) {
      return
    }

    submitting.current = true
    setIsLoading(true)

    const canContinue = () => lifecycle.active && checkActivePayment()

    try {
      // Persist acceptance before Stripe can confirm or redirect the payment.
      await acceptTerms({
        paymentId,
        version: terms.version,
        language,
        accepted: true,
      }).unwrap()

      if (!canContinue() || !checkBasketMatchesOrder()) {
        return
      }

      const { paymentIntent, error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          receipt_email: email,
          payment_method_data: {
            billing_details: { email },
          },
          return_url: `${baseURL}/${ROUTE.CHECKOUT}`,
        },
        redirect: 'if_required',
      })

      if (!canContinue()) {
        return
      }

      let status = paymentIntent?.status

      if (error) {
        status = await recoverPaymentStatus(error)

        if (!canContinue()) {
          return
        }
      }

      if (!status) {
        setSubmissionError({
          stripeError: error
            ? { type: error.type, message: error.message }
            : undefined,
          retryable: error
            ? retryableStripeErrorTypes.includes(error.type)
            : false,
        })

        return
      }

      const searchParams = new URLSearchParams({
        [checkoutQueryParams.redirectStatus]: status,
      })

      void navigate(`/${ROUTE.CHECKOUT}?${searchParams.toString()}`, {
        replace: true,
      })
    } catch (error) {
      if (!canContinue()) {
        return
      }

      const apiError = getApiError(error)
      setSubmissionError({
        message: apiError ? undefined : getErrorMessage(error, '') || undefined,
        retryable: !apiError || retryableApiCodes.includes(apiError.code),
        apiError,
      })
    } finally {
      submitting.current = false
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    return submitPayment()
  }

  let error: string | null = null

  if (submissionError) {
    const fallback = submissionError.stripeError
      ? getStripePaymentErrorMessage(submissionError.stripeError, t)
      : t(submissionError.messageKey ?? 'checkout.submitFailed')
    error = getErrorMessage(
      submissionError.apiError,
      submissionError.message ?? fallback,
    )
  }

  return {
    handleSubmit,
    canRetry: submissionError?.retryable ?? false,
    error,
    clearError: () => setSubmissionError(null),
    isLoading,
    isStripeReady: Boolean(stripe && elements),
  }
}
