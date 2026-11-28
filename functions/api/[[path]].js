/* global fetch, Headers, Request, Response, URL */

const apiCookies = new Set([
  'refresh_token',
  'payment_session',
  'google_auth_session',
])

export async function onRequest({ request, env }) {
  if (!env.VITE_SERVER_URL) {
    return new Response(null, { status: 404 })
  }

  const upstream = new URL(env.VITE_SERVER_URL)
  const { pathname, search } = new URL(request.url)
  upstream.pathname = pathname
  upstream.search = search

  const headers = new Headers(request.headers)
  headers.delete('Host')

  const cookies = headers
    .get('Cookie')
    ?.split(';')
    .map((cookie) => cookie.trim())
    .filter((cookie) => apiCookies.has(cookie.split('=', 1)[0]))

  if (cookies?.length) {
    headers.set('Cookie', cookies.join('; '))
  } else {
    headers.delete('Cookie')
  }

  return fetch(new Request(upstream, request), {
    headers,
    redirect: 'manual',
    cache: 'no-store',
  })
}
