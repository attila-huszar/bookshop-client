import ky from 'ky'
import { httpPolicy } from '@/constants/time'
import { apiBaseUrl } from './path'

/** Log uploads use this transport without the application's error logging hook. */
export const transport = ky.create({
  prefix: apiBaseUrl,
  headers: __SKIP_NGROK_BROWSER_WARNING__
    ? { 'ngrok-skip-browser-warning': 'true' }
    : undefined,
  timeout: httpPolicy.requestTimeoutMs,
  retry: {
    limit: httpPolicy.retryLimit,
    statusCodes: [408, 413, 500, 502, 503, 504],
  },
})
