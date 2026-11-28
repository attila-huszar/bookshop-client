import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { type NavigateOptions, useNavigate } from 'react-router'
import { LottieLight } from 'lottie-react'
import { ROUTE } from '@/routes/route'
import {
  completeCheckout,
  getCheckoutPaymentId,
  resetCheckout,
} from '@/store/thunks/checkout'
import { useAppDispatch, useAppSelector } from '@/hooks/redux'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { usePaymentStatus } from '@/hooks/usePaymentStatus'
import {
  isSuccessPaymentIntentStatus,
  paymentStatusEmoji,
} from '@/helpers/checkout'
import checkmarkAnim from '@/assets/animations/checkmark.json'
import clockAnim from '@/assets/animations/clock_loop.json'
import exclamationAnim from '@/assets/animations/exclamation.json'
import logo from '@/assets/image/logo.png'
import { CheckoutButton } from '../../Checkout.style'
import { Logo, StatusGraphic, StyledPaymentStatus } from './PaymentStatus.style'

export function PaymentStatus() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const canAnimate = useMediaQuery('(prefers-reduced-motion: no-preference)')

  const payment = useAppSelector((state) => state.payment.payment)
  const paymentId = payment?.paymentId
  const { status, retry } = usePaymentStatus(payment?.paymentToken)
  const { type } = status

  const handledPaymentId = useRef<string | null>(null)
  const isStripeSuccess = isSuccessPaymentIntentStatus(type)

  useEffect(() => {
    if (
      !isStripeSuccess ||
      !paymentId ||
      handledPaymentId.current === paymentId
    ) {
      return
    }

    handledPaymentId.current = paymentId

    void dispatch(completeCheckout(paymentId))
  }, [dispatch, isStripeSuccess, paymentId])

  const leaveCheckout = (path: string, options?: NavigateOptions) => {
    if (type === 'canceled' && getCheckoutPaymentId() === paymentId) {
      dispatch(resetCheckout())
    }

    void navigate(path, options)
  }

  const canReturnToCart =
    type === 'requires_payment_method' || type === 'canceled'
  const canRetryStatus = type === 'failure' || type === 'timeout'
  const canReturnToCheckout =
    type === 'requires_action' || type === 'requires_confirmation'
  const isPending = !isStripeSuccess && !canReturnToCart && !canReturnToCheckout

  const messageKey = isStripeSuccess
    ? 'paymentReceived'
    : type === 'failure'
      ? 'fetchFailed'
      : type

  const primaryLine = t(
    `payment.status.${messageKey}`,
    status.type === 'failure'
      ? { details: status.details || t('common.unknownError') }
      : status,
  )

  const animation = isStripeSuccess
    ? checkmarkAnim
    : isPending
      ? clockAnim
      : exclamationAnim

  return (
    <StyledPaymentStatus>
      <Logo>
        <img src={logo} alt="Bookshop" />
        <h1>Bookshop</h1>
      </Logo>
      <StatusGraphic aria-hidden="true">
        {canAnimate ? (
          <LottieLight src={animation} autoplay loop={isPending} />
        ) : (
          paymentStatusEmoji[type]
        )}
      </StatusGraphic>
      <p>
        {canAnimate && (
          <span aria-hidden="true">{paymentStatusEmoji[type]} </span>
        )}
        {primaryLine}
      </p>
      {canRetryStatus && (
        <CheckoutButton onClick={retry} type="button">
          {t('payment.actions.checkAgain')}
        </CheckoutButton>
      )}
      {canReturnToCheckout && (
        <CheckoutButton
          onClick={() => void navigate(`/${ROUTE.CHECKOUT}`, { replace: true })}
          type="button">
          {t('payment.actions.returnToCheckout')}
        </CheckoutButton>
      )}
      {canReturnToCart && (
        <CheckoutButton
          onClick={() => leaveCheckout(`/${ROUTE.CART}`, { replace: true })}
          type="button">
          {t('common.actions.backToCart')}
        </CheckoutButton>
      )}
      {(canReturnToCart || isStripeSuccess) && (
        <CheckoutButton
          onClick={() => leaveCheckout('/')}
          type="button"
          $inverted={canReturnToCart}>
          {t('common.actions.backToShop')}
        </CheckoutButton>
      )}
    </StyledPaymentStatus>
  )
}
