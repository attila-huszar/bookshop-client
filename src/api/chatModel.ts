import type {
  ChatModelAdapter,
  ChatModelRunResult,
  DataMessagePart,
  ThreadMessage,
} from '@assistant-ui/react'
import {
  asAsyncIterableStream,
  type SSEEvent,
  SSEEventDecoder,
} from 'assistant-stream/utils'
import { isHTTPError } from 'ky'
import { getApiError } from '@/helpers/errors'
import { httpPolicy } from '@/constants/time'
import { validationLimits } from '@/constants/validation'
import { type Book, HttpErrorCode } from '@/types'
import { baseRequest } from './baseRequest'
import { PATH } from './path'

export const catalogueDataName = 'catalogue'

export const enum ChatReplyKind {
  Answer = 'answer',
  Results = 'results',
  Comparison = 'comparison',
  Clarify = 'clarify',
  Unsupported = 'unsupported',
  Limited = 'limited',
  Error = 'error',
}

export type CatalogueBook = Pick<
  Book,
  'id' | 'title' | 'author' | 'imgUrl' | 'rating' | 'discountPrice'
>

export type CatalogueReply =
  | {
      kind: ChatReplyKind.Results
      books: CatalogueBook[]
      total: number
      alternatives?: CatalogueBook[]
    }
  | {
      kind: ChatReplyKind.Comparison
      metric: 'price' | 'rating' | 'both'
      books: CatalogueBook[]
    }
  | {
      kind: Exclude<
        ChatReplyKind,
        ChatReplyKind.Answer | ChatReplyKind.Results | ChatReplyKind.Comparison
      >
    }

type ChatReply = CatalogueReply | { kind: ChatReplyKind.Answer; text: string }

export const chatModel: ChatModelAdapter = {
  async *run({ messages, abortSignal }) {
    try {
      const response = await baseRequest.post(PATH.chat, {
        json: getChatRequest(messages),
        headers: { Accept: 'text/event-stream' },
        signal: abortSignal,
        retry: 0,
        credentials: 'omit',
        timeout: httpPolicy.chatRequestTimeoutMs,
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
  const catalogueBookIds = new Set<number>()
  let token: string | undefined
  let tokenIndex = -1

  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i]
    if (!isChatHistoryMessage(message)) {
      continue
    }

    for (const id of readCatalogueBookIds(message.content)) {
      catalogueBookIds.add(id)
    }

    if (
      tokenIndex === -1 &&
      message.role === 'assistant' &&
      typeof message.metadata.custom.chatContinuation === 'string'
    ) {
      token = message.metadata.custom.chatContinuation
      tokenIndex = i
    }
  }

  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i]
    if (!isChatHistoryMessage(message) || (tokenIndex >= 0 && i < tokenIndex)) {
      continue
    }

    const { text, hasCatalogueData } = readHistoryContent(message.content)
    if (i === tokenIndex) {
      // Gemini already has this turn's answer. A token message with catalogue
      // data stays in the slice because its results were rendered locally.
      if (hasCatalogueData && text) {
        history.push({ role: message.role, text })
      }
      continue
    }

    if (!text) {
      continue
    }

    const previous = history[history.length - 1]
    const isRepeatedUserMessage =
      message.role === 'user' &&
      previous?.role === 'user' &&
      previous.text === text
    if (!isRepeatedUserMessage) {
      history.push({ role: message.role, text })
    }
  }

  return {
    messages: history.reverse(),
    ...(token && { continuation: token }),
    ...(catalogueBookIds.size && { catalogueBookIds: [...catalogueBookIds] }),
  }
}

type ChatHistoryMessage = ThreadMessage & { role: 'user' | 'assistant' }

function isChatHistoryMessage(
  message: ThreadMessage | undefined,
): message is ChatHistoryMessage {
  return Boolean(
    message &&
    message.role !== 'system' &&
    (message.role !== 'assistant' ||
      (message.status.type === 'complete' && message.status.reason === 'stop')),
  )
}

function isCatalogueReplyPart(
  part: ThreadMessage['content'][number],
): part is DataMessagePart<CatalogueReply> {
  return part.type === 'data' && part.name === catalogueDataName
}

function readCatalogueBookIds(content: ThreadMessage['content']) {
  const bookIds: number[] = []

  for (const part of content) {
    if (!isCatalogueReplyPart(part)) {
      continue
    }

    const reply = part.data
    if (
      reply.kind !== ChatReplyKind.Results &&
      reply.kind !== ChatReplyKind.Comparison
    ) {
      continue
    }

    const books =
      reply.kind === ChatReplyKind.Results && !reply.books.length
        ? (reply.alternatives ?? [])
        : reply.books
    for (const book of books) {
      bookIds.push(book.id)
    }
  }

  return bookIds
}

function readHistoryContent(content: ThreadMessage['content']) {
  let hasCatalogueData = false
  const bookIds: number[] = []
  const parts: string[] = []
  for (const part of content) {
    if (part.type === 'text') {
      parts.push(part.text)
      continue
    }

    if (!isCatalogueReplyPart(part)) {
      continue
    }

    hasCatalogueData = true
    const reply = part.data
    if (
      reply.kind !== ChatReplyKind.Results &&
      reply.kind !== ChatReplyKind.Comparison
    ) {
      continue
    }

    const books =
      reply.kind === ChatReplyKind.Results && !reply.books.length
        ? (reply.alternatives ?? [])
        : reply.books
    if (!books.length) {
      parts.push('The catalogue search returned no matches.')
      continue
    }

    const heading = reply.books.length
      ? 'Catalogue cards in displayed order:'
      : 'No exact matches. Alternatives outside the price range:'
    const lineLimit = Math.floor(
      (validationLimits.chat.assistantMessageMaxLength -
        heading.length -
        books.length) /
        books.length,
    )
    parts.push(heading)

    for (const [index, book] of books.entries()) {
      parts.push(formatHistoryCard(book, index + 1, lineLimit))
      bookIds.push(book.id)
    }
  }

  return { text: parts.join('\n').trim(), hasCatalogueData, bookIds }
}

function formatHistoryCard(
  book: CatalogueBook,
  position: number,
  lineLimit: number,
) {
  const prefix = `${position}. #${book.id} `
  const facts = ` ($${book.discountPrice}, ${book.rating}/5)`
  const name = book.author ? `${book.title} by ${book.author}` : book.title
  const nameLimit = lineLimit - prefix.length - facts.length
  const label =
    name.length > nameLimit
      ? `${name.slice(0, nameLimit - 1).replace(/\p{Surrogate}$/u, '')}…`
      : name

  return `${prefix}${label}${facts}`
}

async function* readChatEvents(response: Response): AsyncGenerator<SSEEvent> {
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
