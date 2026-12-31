export const enum TimeMs {
  TwoHundredMilliseconds = 200,
  ThreeHundredMilliseconds = 300,
  OneSecond = 1_000,
  TwoSeconds = 2 * OneSecond,
  ThreeSeconds = 3 * OneSecond,
  FiveSeconds = 5 * OneSecond,
  TenSeconds = 10 * OneSecond,
  TwentySeconds = 20 * OneSecond,
  ThirtySeconds = 30 * OneSecond,
  FortySeconds = 40 * OneSecond,
}

/** RTK Query durations in seconds for retention, refetching, and prefetching. */
export const enum CacheTime {
  None = 0,
  FiveMinutes = 5 * 60,
  FifteenMinutes = 15 * 60,
  OneHour = 60 * 60,
  OneWeek = 7 * 24 * 60 * 60,
}

export const timeZone = 'Europe/Budapest'

export const uiTiming = {
  toastDurationMs: TimeMs.ThreeSeconds,
  defaultDebounceMs: TimeMs.ThreeHundredMilliseconds,
  prefetchDelayMs: TimeMs.TwoHundredMilliseconds,
  countrySearchResetMs: TimeMs.TwoHundredMilliseconds,
  checkoutRedirectMs: TimeMs.TwoSeconds,
} as const

export const httpPolicy = {
  retryLimit: 3,
  requestTimeoutMs: TimeMs.TenSeconds,
  chatRequestTimeoutMs: TimeMs.FortySeconds,
} as const

export const sessionRetryPolicy = {
  initialDelayMs: TimeMs.OneSecond,
  maxAttempts: 4,
  multiplier: 2,
} as const

export const paymentStatusPolicy = {
  maxAttempts: 3,
  retryDelayMs: TimeMs.FiveSeconds,
  timeoutMs: TimeMs.ThirtySeconds,
  retryMultiplier: 2,
} as const

export const checkoutRetryPolicy = {
  maxAttempts: 3,
  delayMs: 500,
} as const
