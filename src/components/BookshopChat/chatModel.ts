import type { ChatModelAdapter, DataMessagePart } from '@assistant-ui/react'
import { isHTTPError } from 'ky'
import { baseRequest } from '@/api/baseRequest'
import { PATH } from '@/api/path'
import type { Book } from '@/types'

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
  async run({ messages, abortSignal }) {
    const history: { role: 'user' | 'assistant'; text: string }[] = []

    for (
      let index = messages.length - 1;
      index >= 0 && history.length < 11;
      index--
    ) {
      const message = messages[index]
      if (!message || message.role === 'system') {
        continue
      }

      const parts = message.content.flatMap((part) =>
        part.type === 'text' ? [part.text] : [],
      )
      const catalogueContext = message.metadata.custom.catalogueContext

      if (
        message.role === 'assistant' &&
        typeof catalogueContext === 'string'
      ) {
        parts.push(catalogueContext)
      }

      const text = parts.join('\n').trim()
      if (text) {
        history.push({ role: message.role, text })
      }
    }

    history.reverse()

    let data: ChatReply

    try {
      data = await baseRequest
        .post(PATH.chat, {
          json: { messages: history },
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
            ? ChatReplyKind.Limited
            : ChatReplyKind.Error,
      }
    }

    if (data.kind === ChatReplyKind.Answer) {
      return { content: [{ type: 'text', text: data.text }] }
    }

    const content: DataMessagePart<CatalogueReply>[] = [
      { type: 'data', name: 'catalogue', data },
    ]
    if (data.kind !== ChatReplyKind.Results) {
      return { content }
    }

    const titles = data.books.map(
      (book, index) =>
        `${index + 1}. ${book.title}${book.author ? ` by ${book.author}` : ''}`,
    )
    const catalogueContext = titles.length
      ? `Catalogue results in displayed order:\n${titles.join('\n')}`
      : 'The catalogue search returned no matches.'

    return { content, metadata: { custom: { catalogueContext } } }
  },
}
