import { useTranslation } from 'react-i18next'
import { AddressElement } from '@stripe/react-stripe-js'
import { userSelector } from '@/store/selectors'
import { useAppSelector } from '@/hooks/redux'
import { defaultCountry } from '@/constants/defaultValues'
import { googleMapsKey } from '@/constants/envConfig'
import type { StripeAddressElementOptions } from '@/types'
import { CheckoutPanel } from '../../Checkout.style'

export function AddressForm() {
  const { t } = useTranslation()
  const { userData } = useAppSelector(userSelector)

  const addressOptions: StripeAddressElementOptions = {
    mode: 'shipping',
    fields: { phone: 'always' },
    ...(userData && {
      defaultValues: {
        name: `${userData.firstName} ${userData.lastName}`,
        phone: userData.phone,
        address: {
          line1: userData.address?.line1,
          line2: userData.address?.line2,
          city: userData.address?.city,
          state: userData.address?.state,
          postal_code: userData.address?.postal_code,
          country: userData.address?.country ?? defaultCountry,
        },
      },
    }),
  }

  if (googleMapsKey) {
    addressOptions.autocomplete = {
      mode: 'google_maps_api',
      apiKey: googleMapsKey,
    }
  } else {
    addressOptions.autocomplete = {
      mode: 'automatic',
    }
  }

  return (
    <CheckoutPanel aria-labelledby="checkout-shipping-title">
      <h3 id="checkout-shipping-title">{t('checkout.shippingAddress')}</h3>
      <AddressElement options={addressOptions} />
    </CheckoutPanel>
  )
}
