import 'i18next'
import type en from '../../public/locales/en.json'
import type hu from '../../public/locales/hu.json'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: typeof en & typeof hu }
  }
}
