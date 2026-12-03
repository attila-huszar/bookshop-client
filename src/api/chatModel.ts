import type {
  ChatModelAdapter,
  ChatModelRunResult,
  ThreadMessage,
} from '@assistant-ui/react'
import { asAsyncIterableStream, SSEEventDecoder } from 'assistant-stream/utils'
import { isHTTPError } from 'ky'
import { getApiError } from '@/helpers/errors'
import { httpPolicy } from '@/constants/time'
import { type Book, HttpErrorCode } from '@/types'
import { baseRequest } from './baseRequest'
import { PATH } from './path'

export const catalogueDataName = 'catalogue'

export const enum ChatReplyKind {
  Answer = 'answer',
  Results = 'results',
  Clarify = 'clarify',
  Unsupported = 'unsupported',
  Limited = 'limited',
  Error = 'error',
}

export type CatalogueReply =
  | {
      kind: ChatReplyKind.Results
      books: Pick<
        Book,
        'id' | 'title' | 'author' | 'imgUrl' | 'rating' | 'discountPrice'
      >[]
      total: number
    }
  | {
      kind: Exclude<ChatReplyKind, ChatReplyKind.Answer | ChatReplyKind.Results>
    }

type ChatReply = CatalogueReply | { kind: ChatReplyKind.Answer; text: string }

export const chatModel: ChatModelAdapter = {
  async *run({ messages, abortSignal }) {
    const signal = AbortSignal.any([
      abortSignal,
      AbortSignal.timeout(httpPolicy.requestTimeoutMs),
    ])

    try {
      const response = await baseRequest.post(PATH.chat, {
        json: getChatRequest(messages),
        headers: { Accept: 'text/event-stream' },
        signal,
        retry: 0,
        credentials: 'omit',
      })

      let text = ''
      for await (const { event, data } of readChatEvents(response)) {
        switch (event) {
          case 'text': {
            const delta: unknown = JSON.parse(data)
            if (typeof delta !== 'string') {
              throw new Error('Invalid chat text event')
            }

            text += delta
            yield { content: [{ type: 'text', text }] }
            break
          }
          case 'reply': {
            const { continuation, ...reply } = JSON.parse(data) as ChatReply & {
              continuation: string
            }
            yield toChatResult(reply, continuation)

            return
          }
          case 'error': {
            const error = getApiError(JSON.parse(data))
            yield toChatFailure(error?.code === HttpErrorCode.RateLimited)

            return
          }
        }
      }

      throw new Error('Chat stream closed before the final reply')
    } catch (error) {
      if (abortSignal.aborted) {
        throw error
      }

      yield toChatFailure(isHTTPError(error) && error.response.status === 429)
    }
  },
}

function getChatRequest(messages: readonly ThreadMessage[]) {
  const history: { role: 'user' | 'assistant'; text: string }[] = []
  let continuation: { token: string; newMessageCount: number } | undefined

  for (
    let index = messages.length - 1;
    index >= 0 && history.length < 11;
    index--
  ) {
    const message = messages[index]
    if (
      !message ||
      message.role === 'system' ||
      (message.role === 'assistant' &&
        (message.status.type !== 'complete' ||
          message.status.reason !== 'stop'))
    ) {
      continue
    }

    const newMessageCount = history.length
    const { text, hasCatalogueData } = readHistoryContent(message.content)
    if (text) {
      history.push({ role: message.role, text })
    }

    const token = message.metadata.custom.chatContinuation
    if (
      !continuation &&
      message.role === 'assistant' &&
      typeof token === 'string'
    ) {
      // Gemini already has this turn's answer. Database results were rendered locally.
      continuation = {
        token,
        newMessageCount: hasCatalogueData ? history.length : newMessageCount,
      }
    }
  }

  return { messages: history.reverse(), continuation }
}

function readHistoryContent(content: ThreadMessage['content']) {
  let hasCatalogueData = false
  const parts = content.flatMap((part) => {
    if (part.type === 'text') {
      return part.text
    }

    if (part.type !== 'data' || part.name !== catalogueDataName) {
      return []
    }

    hasCatalogueData = true
    const reply = part.data as CatalogueReply
    if (reply.kind !== ChatReplyKind.Results) {
      return []
    }

    const titles = reply.books.map(
      (book, index) =>
        `${index + 1}. ${book.title}${book.author ? ` by ${book.author}` : ''}`,
    )

    return titles.length
      ? `Catalogue results in displayed order:\n${titles.join('\n')}`
      : 'The catalogue search returned no matches.'
  })

  return { text: parts.join('\n').trim(), hasCatalogueData }
}

async function* readChatEvents(response: Response) {
  if (
    !response.body ||
    !response.headers.get('Content-Type')?.startsWith('text/event-stream')
  ) {
    throw new Error('Expected a chat event stream')
  }

  const decoder = new SSEEventDecoder()
  const chunks = asAsyncIterableStream(
    response.body.pipeThrough(new TextDecoderStream()),
  )
  for await (const chunk of chunks) {
    yield* decoder.push(chunk)
  }
}

function toChatResult(
  data: ChatReply,
  continuation?: string,
): ChatModelRunResult {
  return {
    content:
      data.kind === ChatReplyKind.Answer
        ? [{ type: 'text', text: data.text }]
        : [{ type: 'data', name: catalogueDataName, data }],
    ...(continuation && {
      metadata: { custom: { chatContinuation: continuation } },
    }),
    status:
      data.kind === ChatReplyKind.Error || data.kind === ChatReplyKind.Limited
        ? { type: 'incomplete', reason: 'error' }
        : { type: 'complete', reason: 'stop' },
  }
}

function toChatFailure(rateLimited: boolean) {
  return toChatResult({
    kind: rateLimited ? ChatReplyKind.Limited : ChatReplyKind.Error,
  })
}
