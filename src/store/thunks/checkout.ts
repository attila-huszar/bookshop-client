import type { Dispatch } from '@reduxjs/toolkit'
import { ValidationError } from 'yup'
import { paymentsApi } from '@/store/api/paymentsApi'
import { cartItemsPurchased, cartRestored } from '@/store/slices/cart'
import {
  checkoutAborted,
  checkoutFailed,
  checkoutReady,
  checkoutReset,
  checkoutStarted,
  checkoutSuperseded,
} from '@/store/slices/payment'
import type { AppDispatch, RootState } from '@/store/store'
import { refreshCartPrices } from '@/store/thunks/cart'
import { areCartItemsEqual, readStoredCart } from '@/helpers/cart'
import {
  clearCheckoutStorage,
  clearClientIdempotencyKey,
  getClientIdempotencyKey,
  isCurrentClientIdempotencyKey,
  readCheckoutPaymentId,
  writeCheckoutPaymentId,
} from '@/helpers/checkoutStorage'
import { getApiError, getApiErrorStatus, toAppError } from '@/helpers/errors'
import { isPaymentProcessingOrSuccessful } from '@/helpers/paymentStatus'
import { paymentSessionSchema } from '@/validation/paymentSchemas'
import { cartKey, paymentIdKey } from '@/constants/keys'
import { checkoutRetryPolicy } from '@/constants/time'
import type {
  PaymentIntentRequest,
  PaymentIntentStatus,
  PaymentSession,
} from '@/types'
import { HttpErrorCode, PaymentErrorCode } from '@/types/ApiError'

type CheckoutCommand =
  | { type: 'creating'; payment: PaymentIntentRequest }
  | {
      type: 'restoring'
      paymentId: string
      signal?: AbortSignal
      reuseExisting?: boolean
    }
  | { type: 'canceling'; paymentId: string; onCanceled?: () => void }

export type CheckoutResult =
  | {
      type: 'ready'
      payment: PaymentSession
      status?: PaymentIntentStatus
    }
  | { type: 'existing'; paymentId: string }
  | { type: 'cleared' }
  | { type: 'stale' }

const checkoutLock = 'bookshop-checkout'

const withCheckoutLock = async <T>(callback: () => T) =>
  navigator.locks?.request
    ? navigator.locks.request(checkoutLock, callback)
    : callback()

// The current session lacks access, or the saved checkout is missing or gone.
const unavailableCheckoutStatuses = [401, 403, 404, 410]

const isCheckoutUnavailable = (status: number | undefined) =>
  status !== undefined && unavailableCheckoutStatuses.includes(status)

const readCheckoutOrder = async (dispatch: AppDispatch, paymentId: string) => {
  const review = await dispatch(
    paymentsApi.endpoints.paymentTerms.initiate(paymentId, {
      subscribe: false,
    }),
  ).unwrap()

  return review.order
}

/** Read current shared state, since a queued event can describe an older write. */
export function listenForCheckoutChanges(store: {
  dispatch: AppDispatch
  getState: () => RootState
}) {
  const synchronize = () => {
    const cartItems = readStoredCart()
    const state = store.getState()

    if (!areCartItemsEqual(state.cart.cartItems, cartItems)) {
      store.dispatch(cartRestored(cartItems))
    }

    if (
      state.payment.payment &&
      state.payment.payment.paymentId !== readCheckoutPaymentId()
    ) {
      // Do not remove the other tab's current ID or rotate its retry key.
      store.dispatch(checkoutSuperseded())
    }
  }

  const onStorage = (event: StorageEvent) => {
    if (
      event.storageArea === localStorage &&
      (event.key === null ||
        event.key === cartKey ||
        event.key === paymentIdKey)
    ) {
      synchronize()
    }
  }

  window.addEventListener('storage', onStorage)
  window.addEventListener('focus', synchronize)
  window.addEventListener('pageshow', synchronize)
  document.addEventListener('visibilitychange', synchronize)

  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('focus', synchronize)
    window.removeEventListener('pageshow', synchronize)
    document.removeEventListener('visibilitychange', synchronize)
  }
}

/** Clear shared checkout identity before resetting this tab's payment state. */
export const resetCheckout =
  (onCleared?: () => void) => (dispatch: Dispatch) => {
    clearCheckoutStorage()

    try {
      // Navigation sees cleared storage before resetting state unmounts the form.
      onCleared?.()
    } finally {
      dispatch(checkoutReset())
    }
  }

/** Adopt a Stripe return before navigation strips its query parameters. */
export const recoverCheckout =
  (stripePaymentId: string | null) => (dispatch: AppDispatch) => {
    const stored = readCheckoutPaymentId()

    if (stripePaymentId && stripePaymentId !== stored) {
      dispatch(resetCheckout())
      writeCheckoutPaymentId(stripePaymentId)

      return stripePaymentId
    }

    return stored
  }

async function requestCheckout(
  command: CheckoutCommand,
  dispatch: AppDispatch,
  clientIdempotencyKey?: string,
): Promise<CheckoutResult> {
  switch (command.type) {
    case 'creating': {
      if (!clientIdempotencyKey) {
        throw new TypeError('Missing checkout retry key')
      }

      const request = dispatch(
        paymentsApi.endpoints.createPayment.initiate({
          payment: command.payment,
          clientIdempotencyKey,
        }),
      )

      try {
        return { type: 'ready', payment: await request.unwrap() }
      } finally {
        request.reset()
      }
    }

    case 'restoring': {
      // An aborted navigation must not cancel another caller's shared request.
      const running = dispatch(
        paymentsApi.util.getRunningQueryThunk('payment', command.paymentId),
      )

      if (running) {
        await running
      }

      command.signal?.throwIfAborted()
      const request = dispatch(
        paymentsApi.endpoints.payment.initiate(command.paymentId, {
          subscribe: false,
          forceRefetch: true,
        }),
      )
      const abort = () => request.abort()
      command.signal?.addEventListener('abort', abort, { once: true })

      if (command.signal?.aborted) {
        request.abort()
      }

      try {
        const payment = await request.unwrap()

        return payment.status === 'canceled'
          ? { type: 'cleared' }
          : { type: 'ready', payment, status: payment.status }
      } finally {
        command.signal?.removeEventListener('abort', abort)
      }
    }

    case 'canceling': {
      const request = dispatch(
        paymentsApi.endpoints.cancelPayment.initiate(command.paymentId),
      )

      try {
        await request.unwrap()
      } catch (error) {
        if (getApiError(error)?.code !== PaymentErrorCode.AlreadyCanceled) {
          throw error
        }
      } finally {
        request.reset()
      }

      return { type: 'cleared' }
    }
  }
}

const runCheckout =
  (command: CheckoutCommand) =>
  async (
    dispatch: AppDispatch,
    getState: () => RootState,
  ): Promise<CheckoutResult> => {
    const isCreating = command.type === 'creating'
    const isRestoring = command.type === 'restoring'
    const signal = isRestoring ? command.signal : undefined
    signal?.throwIfAborted()
    const storedPaymentId = readCheckoutPaymentId()

    if (!isCreating && storedPaymentId !== command.paymentId) {
      return { type: 'stale' }
    }

    const currentPayment = getState().payment.payment
    const canReusePayment =
      isRestoring &&
      command.reuseExisting &&
      currentPayment?.paymentId === command.paymentId

    if (canReusePayment && currentPayment.paymentToken) {
      return { type: 'ready', payment: currentPayment }
    }

    const operationId = crypto.randomUUID()
    const clientIdempotencyKey = isCreating
      ? getClientIdempotencyKey(command.payment)
      : undefined
    dispatch(checkoutStarted({ operationId, phase: command.type }))

    let expectedPaymentId = storedPaymentId
    const isCurrent = (resolvedPaymentId?: string) => {
      if (getState().payment.operationId !== operationId) {
        return false
      }

      const cartChanged =
        isCreating &&
        !areCartItemsEqual(command.payment.items, readStoredCart())

      if (cartChanged) {
        return false
      }

      const sharedPaymentId = readCheckoutPaymentId()

      // Another tab may already have accepted this same idempotent response.
      if (resolvedPaymentId && sharedPaymentId === resolvedPaymentId) {
        return true
      }

      if (sharedPaymentId !== expectedPaymentId) {
        return false
      }

      return (
        !clientIdempotencyKey ||
        isCurrentClientIdempotencyKey(clientIdempotencyKey)
      )
    }

    const discardStaleResult = (): CheckoutResult => {
      if (getState().payment.operationId === operationId) {
        dispatch(checkoutReset())
      }

      return { type: 'stale' }
    }

    try {
      let result: CheckoutResult

      for (let attempt = 1; ; attempt++) {
        try {
          result = await requestCheckout(
            command,
            dispatch,
            clientIdempotencyKey,
          )

          break
        } catch (error) {
          const canRetry =
            isCreating &&
            attempt < checkoutRetryPolicy.maxAttempts &&
            getApiError(error)?.code === PaymentErrorCode.CheckoutInProgress

          if (!canRetry) {
            throw error
          }

          if (!isCurrent()) {
            return discardStaleResult()
          }

          await new Promise<void>((resolve) => {
            setTimeout(resolve, checkoutRetryPolicy.delayMs * attempt)
          })

          if (!isCurrent()) {
            return discardStaleResult()
          }
        }
      }

      signal?.throwIfAborted()

      const resolvedPaymentId =
        result.type === 'ready' ? result.payment.paymentId : undefined

      if (!isCurrent(resolvedPaymentId)) {
        return discardStaleResult()
      }

      if (result.type === 'cleared') {
        dispatch(
          resetCheckout(
            command.type === 'canceling' ? command.onCanceled : undefined,
          ),
        )
      } else if (result.type === 'ready') {
        const { paymentId, paymentToken, amount } = isRestoring
          ? paymentSessionSchema.validateSync(result.payment)
          : result.payment

        writeCheckoutPaymentId(paymentId)
        expectedPaymentId = paymentId

        if (clientIdempotencyKey) {
          clearClientIdempotencyKey(clientIdempotencyKey)
        }

        dispatch(checkoutReady({ paymentId, paymentToken, amount }))
      }

      return result
    } catch (error) {
      if (signal?.aborted) {
        if (isCurrent()) {
          dispatch(checkoutAborted())
        }

        signal.throwIfAborted()
      }

      if (!isCurrent()) {
        return discardStaleResult()
      }

      const status = getApiErrorStatus(error)

      if (isRestoring && isCheckoutUnavailable(status)) {
        dispatch(resetCheckout())

        return { type: 'cleared' }
      }

      if (clientIdempotencyKey && status === 410) {
        clearClientIdempotencyKey(clientIdempotencyKey)
      }

      const failure = getApiError(error) ?? {
        code:
          isRestoring && error instanceof ValidationError
            ? HttpErrorCode.ResponseValidation
            : HttpErrorCode.UnknownResponse,
      }

      if (isCreating && failure.code === PaymentErrorCode.PriceConflict) {
        await dispatch(refreshCartPrices())

        if (!isCurrent()) {
          return discardStaleResult()
        }
      }

      dispatch(checkoutFailed(failure))

      throw toAppError(failure)
    }
  }

export const startCheckout =
  (payment: PaymentIntentRequest) => async (dispatch: AppDispatch) => {
    const createCheckout = (): CheckoutResult | Promise<CheckoutResult> => {
      const cartItems = readStoredCart()

      if (!areCartItemsEqual(payment.items, cartItems)) {
        dispatch(cartRestored(cartItems))

        return { type: 'stale' }
      }

      return dispatch(runCheckout({ type: 'creating', payment }))
    }

    const resumeCheckout = async (
      paymentId: string,
    ): Promise<CheckoutResult> => {
      const existingCheckout = { type: 'existing', paymentId } as const
      const cartMatchesRequest = () =>
        areCartItemsEqual(payment.items, readStoredCart())
      let order

      try {
        order = await readCheckoutOrder(dispatch, paymentId)
      } catch (error) {
        if (
          readCheckoutPaymentId() === paymentId &&
          isCheckoutUnavailable(getApiErrorStatus(error))
        ) {
          dispatch(resetCheckout())
        }

        throw error
      }

      if (readCheckoutPaymentId() !== paymentId || !cartMatchesRequest()) {
        return { type: 'stale' }
      }

      const orderMatchesRequest =
        areCartItemsEqual(payment.items, order.items) &&
        payment.expectedTotal === order.total

      if (orderMatchesRequest) {
        return existingCheckout
      }

      const existing = await dispatch(restoreCheckout(paymentId))

      if (existing.type === 'cleared') {
        return createCheckout()
      }

      if (existing.type !== 'ready') {
        return existing
      }

      const { status } = existing

      if (
        isPaymentProcessingOrSuccessful(status) ||
        status === 'requires_action'
      ) {
        return existingCheckout
      }

      if (!cartMatchesRequest()) {
        return { type: 'stale' }
      }

      const canceled = await dispatch(
        runCheckout({ type: 'canceling', paymentId }),
      )

      return canceled.type === 'cleared' ? createCheckout() : canceled
    }

    const selectCheckout = async () => {
      const paymentId = readCheckoutPaymentId()

      if (paymentId) {
        // Keep the lock through replacement so a second tab cannot cancel the
        // old intent and clear the new intent's cookie after it has been set.
        return { result: await resumeCheckout(paymentId) }
      }

      // Identical initial creates share an idempotency key outside the lock.
      return { result: createCheckout() }
    }

    // Without Web Locks, retain retries and shared identity on a best-effort basis.
    const { result } = await withCheckoutLock(selectCheckout)

    return result
  }

export const restoreCheckout = (
  paymentId: string,
  options: { signal?: AbortSignal; reuseExisting?: boolean } = {},
) => runCheckout({ type: 'restoring', paymentId, ...options })

export const cancelCheckout =
  (paymentId: string, onCanceled?: () => void) => (dispatch: AppDispatch) =>
    withCheckoutLock(() =>
      dispatch(runCheckout({ type: 'canceling', paymentId, onCanceled })),
    )

export const completeCheckout =
  (paymentId: string) =>
  async (dispatch: AppDispatch, getState: () => RootState) => {
    if (readCheckoutPaymentId() !== paymentId) {
      return
    }

    const order = await readCheckoutOrder(dispatch, paymentId).catch(() => null)

    if (!order) {
      return
    }

    const finish = () => {
      if (readCheckoutPaymentId() !== paymentId) {
        return
      }

      const cartItems = readStoredCart()

      if (!areCartItemsEqual(cartItems, getState().cart.cartItems)) {
        dispatch(cartRestored(cartItems))
      }

      dispatch(cartItemsPurchased(order.items))
      dispatch(resetCheckout())
    }

    await withCheckoutLock(finish)
  }
