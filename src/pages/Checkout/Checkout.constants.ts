import type {
  StripeElementsOptions,
  StripePaymentElementOptions,
} from '@/types'
import { storefrontTheme } from '@/styles/storefrontTheme'

export const checkoutAppearance = {
  theme: 'stripe',
  labels: 'above',
  variables: {
    fontFamily: 'system-ui, sans-serif',
    fontSizeBase: '16px',
    labelFontWeight: '500',
    colorPrimary: storefrontTheme.primary,
    colorBackground: storefrontTheme.surfaceLowest,
    colorText: storefrontTheme.onSurface,
    colorTextSecondary: storefrontTheme.onSurfaceVariant,
    colorDanger: storefrontTheme.error,
    borderRadius: storefrontTheme.borderRadius,
    buttonBorderRadius: storefrontTheme.buttonRadius,
    inputColorBorder: storefrontTheme.outline,
    inputBoxShadow: 'none',
    inputFocusColorBorder: storefrontTheme.primary,
    inputFocusBoxShadow: `0 0 0 3px ${storefrontTheme.primaryContainer}`,
  },
  rules: {
    '.AccordionItem': { borderColor: storefrontTheme.outlineVariant },
    '.AccordionItem--selected': { borderColor: storefrontTheme.primary },
  },
} satisfies NonNullable<StripeElementsOptions['appearance']>

export const paymentElementOptions = {
  layout: 'accordion',
  business: {
    name: 'Bookshop',
  },
  fields: {
    billingDetails: {
      email: 'never',
    },
  },
} satisfies StripePaymentElementOptions
