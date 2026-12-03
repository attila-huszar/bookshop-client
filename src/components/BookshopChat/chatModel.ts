import type { ChatModelAdapter } from '@assistant-ui/react'
import { isHTTPError } from 'ky'
import { baseRequest } from '@/api/baseRequest'
import { PATH } from '@/api/path'

type ChatBook = {
  id: number
  title: string
  author: string | null
  imgUrl: string
  rating: number
  discountPrice: number
}

export type ChatReply =
  | { kind: 'results'; books: ChatBook[]; total: number }
  | { kind: 'clarify' | 'unsupported' | 'limited' | 'error' }

export const chatModel: ChatModelAdapter = {
  async run({ messages, abortSignal }) {
    const questions = messages
      .filter((message) => message.role === 'user')
      .slice(-6)
      .map((message) =>
        message.content
          .flatMap((part) => (part.type === 'text' ? [part.text] : []))
          .join('\n')
          .trim(),
      )
      .filter(Boolean)

    let data: ChatReply

    try {
      data = await baseRequest
        .post(PATH.chat, {
          json: { questions },
          signal: abortSignal,
          retry: 0,
          credentials: 'omit',
        })
        .json<ChatReply>()
    } catch (error) {
      if (abortSignal.aborted) {
        throw error
      }

      data = {
        kind:
          isHTTPError(error) && error.response.status === 429
            ? 'limited'
            : 'error',
      }
    }

    return { content: [{ type: 'data', name: 'catalogue', data }] }
  },
}
