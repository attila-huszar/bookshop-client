const P = {
  books: 'books',
  authors: 'authors',
  news: 'news',
  searchOptions: 'search_opts',
  users: 'users',
  payments: 'payments',
  terms: 'terms',
  cms: 'cms',
  orders: 'orders',
  logs: 'logs',
  chat: 'chat',
} as const

export const apiBaseUrl = __API_BASE_URL__

export const PATH = {
  books: {
    root: P.books,
    search: `${P.books}/search`,
  },
  authors: P.authors,
  news: P.news,
  orders: P.orders,
  searchOptions: P.searchOptions,
  chat: P.chat,
  payments: {
    root: P.payments,
    byId: (paymentId: string) => `${P.payments}/${paymentId}`,
    terms: (paymentId: string) => `${P.payments}/${paymentId}/${P.terms}`,
  },
  terms: {
    root: P.terms,
    byVersion: (version: string) => `${P.terms}/${version}`,
  },
  users: {
    register: `${P.users}/register`,
    login: `${P.users}/login`,
    google: `${P.users}/google`,
    googleNonce: `${P.users}/google/nonce`,
    logout: `${P.users}/logout`,
    verification: `${P.users}/verification`,
    passwordResetRequest: `${P.users}/password-reset-request`,
    passwordResetToken: `${P.users}/password-reset-token`,
    passwordResetSubmit: `${P.users}/password-reset-submit`,
    profile: `${P.users}/profile`,
    refresh: `${P.users}/refresh`,
    avatar: `${P.users}/avatar`,
    country: `${P.users}/country`,
    countryCodes: `${P.users}/country-codes`,
  },
  cms: {
    terms: `${P.cms}/${P.terms}`,
    termsHistory: `${P.cms}/${P.terms}/history`,
    termsByVersion: (version: string) => `${P.cms}/${P.terms}/${version}`,
    orders: `${P.cms}/${P.orders}`,
    users: `${P.cms}/${P.users}`,
    restore: {
      orders: `${P.cms}/restore/${P.orders}`,
      users: `${P.cms}/restore/${P.users}`,
    },
    books: `${P.cms}/${P.books}`,
    authors: `${P.cms}/${P.authors}`,
    emailOutbox: `${P.cms}/email-outbox`,
    productImage: `${P.cms}/product-image`,
  },
  logs: P.logs,
} as const
