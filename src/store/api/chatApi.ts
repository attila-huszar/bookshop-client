import { PATH } from '@/api/path'
import { bookshopApi } from './bookshopApi'

export const chatApi = bookshopApi.injectEndpoints({
  endpoints: (build) => ({
    chatAvailability: build.query<{ enabled: boolean }, void>({
      query: () => ({ url: PATH.chat }),
    }),
  }),
})

export const { useChatAvailabilityQuery } = chatApi
