import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit'
import { writeStoredCart } from '@/helpers/cart'
import { resetClientIdempotencyKey } from '@/helpers/checkoutStorage'
import {
  cartAdd,
  cartClear,
  cartItemsPurchased,
  cartQuantityAdd,
  cartQuantityRemove,
  cartQuantitySet,
  cartRemove,
} from './slices/cart'
import type { AppDispatch, RootState } from './store'

export const persistenceMiddleware = createListenerMiddleware()
const startListening = persistenceMiddleware.startListening.withTypes<
  RootState,
  AppDispatch
>()

startListening({
  matcher: isAnyOf(
    cartAdd,
    cartRemove,
    cartQuantityAdd,
    cartQuantityRemove,
    cartQuantitySet,
    cartClear,
    cartItemsPurchased,
  ),
  effect: (_action, api) => {
    const cartItems = api.getState().cart.cartItems

    if (api.getOriginalState().cart.cartItems === cartItems) {
      return
    }

    resetClientIdempotencyKey()
    writeStoredCart(cartItems)
  },
})
