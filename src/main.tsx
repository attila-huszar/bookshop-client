import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { log } from '@/api/logs'
import { store } from '@/store/store'
import { listenForSessionChanges } from '@/store/thunks/auth'
import { listenForCheckoutChanges } from '@/store/thunks/checkout'
import App from './App.tsx'
import { listenForLanguageChanges } from './i18n'

listenForSessionChanges(store)
listenForCheckoutChanges(store)
listenForLanguageChanges()

const container = document.getElementById('root')!

const root = createRoot(container, {
  onUncaughtError: (error, errorInfo) =>
    log.error('Uncaught React error', { error, errorInfo }),
  onRecoverableError: (error, errorInfo) =>
    log.error('Recoverable React error', { error, errorInfo }),
})

root.render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
