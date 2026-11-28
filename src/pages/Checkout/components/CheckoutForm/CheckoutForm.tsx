import { type PropsWithChildren, useEffect, useRef, useState } from 'react'
import { Trans } from 'react-i18next'
import { useNavigate } from 'react-router'
import {
  LinkAuthenticationElement,
  PaymentElement,
} from '@stripe/react-stripe-js'
import { ROUTE } from '@/routes/route'
import { usePaymentTermsQuery } from '@/store/api/paymentsApi'
import { userSelector } from '@/store/selectors'
import { cancelCheckout } from '@/store/thunks/checkout'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { useLanguage } from '@/hooks/useLanguage'
import { usePaymentSubmit } from '@/hooks/usePaymentSubmit'
import { areCartItemsEqual } from '@/helpers/cart'
import { getApiError, getErrorMessage } from '@/helpers/errors'
import { calculatePriceCents } from '@/helpers/pricing'
import { defaultCurrency } from '@/constants/defaultValues'
import type { ApiError, StripePaymentElementOptions } from '@/types'
import { SpinnerIcon } from '@/assets/svg'
import {
  CheckoutActions,
  CheckoutButton,
  CheckoutFields,
  CheckoutLayout,
  CheckoutPanel,
  CheckoutSummary,
} from '../../Checkout.style'

const paymentElementOptions: StripePaymentElementOptions = {
  layout: 'accordion',
  business: {
    name: 'Bookshop',
  },
  fields: {
    billingDetails: {
      email: 'never',
    },
  },
}

export function CheckoutForm({ children }: PropsWithChildren) {
  const { t, language, formatAmount } = useLanguage()
  const { userData } = useAppSelector(userSelector)
  const payment = useAppSelector((state) => state.payment.payment)
  const cartItems = useAppSelector((state) => state.cart.cartItems)
  const [linkEmail, setLinkEmail] = useState('')
  const [cancelError, setCancelError] = useState<
    ApiError | { message: string } | null
  >(null)
  const [isCanceling, setIsCanceling] = useState(false)
  const [acceptedTermsKey, setAcceptedTermsKey] = useState<string | null>(null)
  const {
    currentData: review,
    isFetching: isTermsLoading,
    isError: hasTermsError,
    refetch: refetchTerms,
  } = usePaymentTermsQuery(payment?.paymentId ?? '', {
    skip: !payment?.paymentId,
    refetchOnMountOrArgChange: true,
    refetchOnFocus: false,
    refetchOnReconnect: false,
  })
  const order = review?.order
  const terms = hasTermsError || isTermsLoading ? null : (review?.terms ?? null)
  const termsKey = terms
    ? JSON.stringify([payment?.paymentId, terms.version, language])
    : null
  const termsAccepted = termsKey !== null && acceptedTermsKey === termsKey
  const hasCartChanged =
    order !== undefined && !areCartItemsEqual(order.items, cartItems)
  const receiptEmail = (userData?.email ?? linkEmail).trim()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const lifecycleRef = useRef<{ active: boolean } | null>(null)

  useEffect(() => {
    const lifecycle = { active: true }
    lifecycleRef.current = lifecycle

    return () => {
      lifecycle.active = false
    }
  }, [])

  const {
    handleSubmit,
    canRetry,
    error,
    clearError,
    isLoading,
    isStripeReady,
  } = usePaymentSubmit({
    email: receiptEmail,
    paymentId: payment?.paymentId ?? '',
    orderItems: order?.items ?? [],
    terms,
    termsAccepted,
  })

  if (!payment) {
    return null
  }

  const paymentId = payment.paymentId

  const amount = formatAmount(payment.amount / 100)
  const currency = order?.currency ?? defaultCurrency
  const orderButtonLabel = t(
    canRetry ? 'terms.retryButton' : 'terms.orderButton',
    {
      amount,
      currency,
    },
  )
  const isPaymentBusy = isLoading || isCanceling
  const canSubmit = isStripeReady && termsAccepted && !hasCartChanged

  const handleCancel = async () => {
    const lifecycle = lifecycleRef.current

    if (!lifecycle?.active || isPaymentBusy) {
      return
    }

    setCancelError(null)

    setIsCanceling(true)

    try {
      await dispatch(
        cancelCheckout(paymentId, () => {
          if (lifecycle.active) {
            void navigate(`/${ROUTE.CART}`, { replace: true })
          }
        }),
      )
    } catch (error) {
      if (!lifecycle.active) {
        return
      }

      setCancelError(
        getApiError(error) ?? { message: getErrorMessage(error, '') },
      )
    } finally {
      if (lifecycle.active) {
        setIsCanceling(false)
      }
    }
  }

  return (
    <CheckoutLayout
      aria-label={t('checkout.title')}
      onSubmit={(e) => {
        setCancelError(null)
        void handleSubmit(e)
      }}>
      <CheckoutFields>
        {children}
        <CheckoutPanel aria-labelledby="checkout-payment-title">
          <h3 id="checkout-payment-title">{t('checkout.paymentDetails')}</h3>
          {!userData?.email && (
            <LinkAuthenticationElement
              options={{ defaultValues: { email: linkEmail } }}
              onChange={(e) => {
                setLinkEmail(e.value.email)
                clearError()
                setCancelError(null)
              }}
            />
          )}
          <PaymentElement
            id="payment-element"
            options={paymentElementOptions}
            onChange={() => {
              clearError()
              setCancelError(null)
            }}
          />
        </CheckoutPanel>
      </CheckoutFields>
      <CheckoutSummary aria-labelledby="checkout-summary-title" lang={language}>
        <h3 id="checkout-summary-title">{t('checkout.summary')}</h3>
        {order && (
          <div className="checkout-review">
            <ul>
              {order.items.map((item) => (
                <li key={item.id}>
                  <span>
                    {item.title}
                    {item.author ? ` — ${item.author}` : ''} × {item.quantity}
                  </span>
                  <span>
                    {formatAmount(
                      calculatePriceCents(
                        item.price,
                        item.discount,
                        item.quantity,
                      ) / 100,
                    )}{' '}
                    {currency}
                  </span>
                </li>
              ))}
            </ul>
            <p>{t('checkout.total', { amount, currency })}</p>
          </div>
        )}
        <div className="checkout-terms">
          {terms ? (
            <div className="checkout-terms-acceptance">
              <input
                id="checkout-terms-accepted"
                name="termsAccepted"
                aria-labelledby="checkout-terms-label"
                type="checkbox"
                required
                checked={termsAccepted}
                disabled={isPaymentBusy}
                onChange={(event) => {
                  setAcceptedTermsKey(event.target.checked ? termsKey : null)
                  clearError()
                }}
              />
              <span id="checkout-terms-label">
                <Trans
                  i18nKey="terms.acceptance"
                  components={{
                    label: <label htmlFor="checkout-terms-accepted" />,
                    termsLink: (
                      <a
                        href={terms.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={t('terms.open')}
                      />
                    ),
                  }}
                />
              </span>
            </div>
          ) : (
            <p role="status">
              {isTermsLoading && (
                <SpinnerIcon width={20} height={20} aria-hidden="true" />
              )}
              <span>
                {isTermsLoading
                  ? t('terms.loading')
                  : hasTermsError
                    ? t('terms.loadError')
                    : t('terms.unavailable')}
              </span>
            </p>
          )}
          {hasTermsError && (
            <CheckoutButton
              type="button"
              $color="neutral"
              $inverted
              onClick={() => void refetchTerms()}>
              {t('terms.reload')}
            </CheckoutButton>
          )}
        </div>
        <CheckoutButton
          type="submit"
          disabled={isPaymentBusy || !canSubmit}
          aria-busy={isLoading}
          $shadow
          id="submit">
          {isLoading ? (
            <span className="payment-submit-status">
              <span className="spinner" aria-hidden="true" />
              {t('checkout.submittingPayment')}
            </span>
          ) : (
            orderButtonLabel
          )}
        </CheckoutButton>
        {hasCartChanged && <p role="status">{t('checkout.basketChanged')}</p>}
        <CheckoutActions>
          <CheckoutButton
            type="button"
            onClick={() => void navigate(`/${ROUTE.CART}`)}
            disabled={isPaymentBusy}
            $color="neutral"
            $textSize="md"
            $inverted>
            {t('common.actions.backToCart')}
          </CheckoutButton>
          <CheckoutButton
            type="button"
            onClick={() => void handleCancel()}
            disabled={isPaymentBusy}
            $color="neutral"
            $textSize="md">
            {isCanceling
              ? t('checkout.canceling')
              : cancelError
                ? t('checkout.cancelRetry')
                : t('checkout.cancel')}
          </CheckoutButton>
        </CheckoutActions>
        {cancelError && (
          <div id="cancel-message" role="alert">
            {getErrorMessage(cancelError, t('checkout.cancelError'))}
          </div>
        )}
        {error && (
          <div id="payment-message" role="alert">
            {error}
          </div>
        )}
      </CheckoutSummary>
    </CheckoutLayout>
  )
}
