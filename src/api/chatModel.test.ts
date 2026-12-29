import type { ThreadAssistantMessage, ThreadMessage } from '@assistant-ui/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { chatModel, ChatReplyKind } from './chatModel'

const { post } = await vi.hoisted(async () => {
  const { ReadableStream, TextDecoderStream, TransformStream } =
    await vi.importActual<
      Pick<
        typeof globalThis,
        'ReadableStream' | 'TextDecoderStream' | 'TransformStream'
      >
    >('node:stream/web')
  vi.stubGlobal('ReadableStream', ReadableStream)
  vi.stubGlobal('TextDecoderStream', TextDecoderStream)
  vi.stubGlobal('TransformStream', TransformStream)

  return {
    post: vi.fn<
      (
        path: string,
        options: {
          json: unknown
          signal: AbortSignal
          timeout?: number | false
        },
      ) => Promise<Response>
    >(),
  }
})

vi.mock('@/api/baseRequest', () => ({ baseRequest: { post } }))

const createdAt = new Date(0)
const question: ThreadMessage = {
  id: 'question',
  createdAt,
  role: 'user',
  content: [{ type: 'text', text: 'What is the second one about?' }],
  attachments: [],
  metadata: { custom: {} },
}

const assistantMetadata: ThreadAssistantMessage['metadata'] = {
  unstable_state: null,
  unstable_annotations: [],
  unstable_data: [],
  steps: [],
  custom: {},
}

const failedAssistant: ThreadAssistantMessage = {
  id: 'failed',
  createdAt,
  role: 'assistant',
  content: [{ type: 'text', text: 'Partial answer' }],
  status: { type: 'incomplete', reason: 'error' },
  metadata: assistantMetadata,
}

function runChat(
  messages: readonly ThreadMessage[] = [question],
  abortSignal: AbortSignal = new AbortController().signal,
) {
  const updates = chatModel.run({
    messages,
    abortSignal,
    context: {},
    runConfig: {},
    unstable_getMessage: () => question,
  })

  if (!('next' in updates)) {
    throw new Error('Expected chat to yield streamed updates')
  }

  return updates
}

const encode = (text: string) => new TextEncoder().encode(text)
const eventStream = (body: ReadableStream<Uint8Array>) =>
  new Response(body, { headers: { 'Content-Type': 'text/event-stream' } })

function respondWith(...chunks: Uint8Array[]) {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk)
      }

      controller.close()
    },
  })

  post.mockResolvedValue(eventStream(body))
}

afterEach(() => {
  post.mockReset()
})

describe('Bookshop SSE chat', () => {
  it('decodes split UTF-8 bytes and marks only the final reply complete', async () => {
    const bytes = encode(
      'event: text\ndata: "Á"\n\nevent: text\ndata: "lom"\n\n' +
        'event: reply\ndata: {"kind":"answer","text":"Álom","continuation":"signed-next"}\n\n',
    )
    const split = bytes.indexOf(0xc3) + 1
    respondWith(bytes.slice(0, split), bytes.slice(split))

    const updates = runChat()
    expect((await updates.next()).value).toEqual({
      content: [{ type: 'text', text: 'Á' }],
    })
    expect((await updates.next()).value).toEqual({
      content: [{ type: 'text', text: 'Álom' }],
    })
    expect((await updates.next()).value).toEqual({
      content: [{ type: 'text', text: 'Álom' }],
      metadata: { custom: { chatContinuation: 'signed-next' } },
      status: { type: 'complete', reason: 'stop' },
    })
    expect((await updates.next()).done).toBe(true)
  })

  it('includes displayed catalogue cards in the next Gemini interaction', async () => {
    const catalogue: ThreadAssistantMessage = {
      id: 'catalogue',
      createdAt,
      role: 'assistant',
      content: [
        {
          type: 'data',
          name: 'catalogue',
          data: {
            kind: ChatReplyKind.Results,
            total: 2,
            books: [
              {
                id: 17,
                title: 'Crime and Punishment',
                author: 'Dostoevsky',
                discountPrice: 18,
                rating: 4.7,
              },
              {
                id: 18,
                title: 'The Brothers Karamazov',
                author: 'Dostoevsky',
                discountPrice: 27,
                rating: 4.8,
              },
            ],
          },
        },
      ],
      status: { type: 'complete', reason: 'stop' },
      metadata: {
        ...assistantMetadata,
        custom: { chatContinuation: 'signed-catalogue-turn' },
      },
    }
    const unfinished: ThreadAssistantMessage = {
      id: 'preview',
      createdAt,
      role: 'assistant',
      content: [{ type: 'text', text: 'An unfinished preview' }],
      status: { type: 'incomplete', reason: 'cancelled' },
      metadata: assistantMetadata,
    }
    respondWith(
      encode('event: reply\ndata: {"kind":"answer","text":"Family drama"}\n\n'),
    )

    const updates = runChat([catalogue, unfinished, question])
    await updates.next()
    expect((await updates.next()).done).toBe(true)

    expect(post.mock.lastCall?.[1].json).toEqual({
      continuation: 'signed-catalogue-turn',
      catalogueBookIds: [17, 18],
      messages: [
        {
          role: 'assistant',
          text:
            'Catalogue cards in displayed order:\n1. #17 Crime and Punishment by Dostoevsky ($18, 4.7/5)\n' +
            '2. #18 The Brothers Karamazov by Dostoevsky ($27, 4.8/5)',
        },
        { role: 'user', text: 'What is the second one about?' },
      ],
    })
  })

  it('keeps all displayed IDs and prices within the history text limit', async () => {
    const books = Array.from({ length: 5 }, (_, index) => ({
      id: Number.MAX_SAFE_INTEGER - index,
      title: '📖'.repeat(50),
      author: 'A'.repeat(50),
      discountPrice: 1234567.89,
      rating: 4.123456789012345,
    }))
    const catalogue: ThreadAssistantMessage = {
      id: 'catalogue',
      createdAt,
      role: 'assistant',
      content: [
        {
          type: 'data',
          name: 'catalogue',
          data: { kind: ChatReplyKind.Results, total: books.length, books },
        },
      ],
      status: { type: 'complete', reason: 'stop' },
      metadata: assistantMetadata,
    }
    respondWith(
      encode('event: reply\ndata: {"kind":"answer","text":"A reply"}\n\n'),
    )

    const updates = runChat([catalogue, question])
    await updates.next()
    const { messages } = post.mock.lastCall?.[1].json as {
      messages: { text: string }[]
    }
    const snapshot = messages[0]!.text
    expect(snapshot.length).toBeLessThanOrEqual(1_000)
    expect(snapshot).not.toMatch(/\p{Surrogate}/u)
    for (const book of books) {
      expect(snapshot).toContain(`#${book.id}`)
    }
    expect(snapshot.match(/\$1234567\.89/g)).toHaveLength(5)
    expect((await updates.next()).done).toBe(true)
  })

  it('counts only new messages after a continued text reply', async () => {
    const answer: ThreadAssistantMessage = {
      id: 'answer',
      createdAt,
      role: 'assistant',
      content: [{ type: 'text', text: 'I recommend Great Expectations.' }],
      status: { type: 'complete', reason: 'stop' },
      metadata: {
        ...assistantMetadata,
        custom: { chatContinuation: 'signed-answer-turn' },
      },
    }
    respondWith(
      encode(
        'event: reply\ndata: {"kind":"answer","text":"Family drama","continuation":"signed-next"}\n\n',
      ),
    )

    const updates = runChat([answer, question])
    await updates.next()
    expect((await updates.next()).done).toBe(true)
    expect(post.mock.lastCall?.[1].json).toEqual({
      continuation: 'signed-answer-turn',
      messages: [{ role: 'user', text: 'What is the second one about?' }],
    })
  })

  it('keeps catalogue book ids from older turns without their text', async () => {
    const olderCatalogue: ThreadAssistantMessage = {
      id: 'older-catalogue',
      createdAt,
      role: 'assistant',
      content: [
        {
          type: 'data',
          name: 'catalogue',
          data: {
            kind: ChatReplyKind.Results,
            total: 1,
            books: [
              {
                id: 17,
                title: 'Dune',
                author: 'Herbert',
                discountPrice: 10,
                rating: 4.5,
              },
            ],
          },
        },
      ],
      status: { type: 'complete', reason: 'stop' },
      metadata: {
        ...assistantMetadata,
        custom: { chatContinuation: 'signed-older' },
      },
    }
    const latestAnswer: ThreadAssistantMessage = {
      id: 'latest-answer',
      createdAt,
      role: 'assistant',
      content: [{ type: 'text', text: 'I recommend Great Expectations.' }],
      status: { type: 'complete', reason: 'stop' },
      metadata: {
        ...assistantMetadata,
        custom: { chatContinuation: 'signed-latest' },
      },
    }
    const followUp: ThreadMessage = { ...question, id: 'question-2' }
    respondWith(
      encode('event: reply\ndata: {"kind":"answer","text":"Hello"}\n\n'),
    )

    const updates = runChat([olderCatalogue, question, latestAnswer, followUp])
    await updates.next()

    expect(post.mock.lastCall?.[1].json).toEqual({
      continuation: 'signed-latest',
      catalogueBookIds: [17],
      messages: [{ role: 'user', text: 'What is the second one about?' }],
    })
    expect((await updates.next()).done).toBe(true)
  })

  it.each([
    [
      'a rate limit',
      'event: error\ndata: {"code":"RATE_LIMITED"}\n\n',
      ChatReplyKind.Limited,
    ],
    ['an unexpected close', '', ChatReplyKind.Error],
  ])(
    'replaces preview text with a notice for %s',
    async (_, terminal, kind) => {
      respondWith(encode('event: text\ndata: "Partial answer"\n\n' + terminal))
      const updates = runChat()

      expect((await updates.next()).value).toEqual({
        content: [{ type: 'text', text: 'Partial answer' }],
      })
      expect((await updates.next()).value).toEqual({
        content: [{ type: 'data', name: 'catalogue', data: { kind } }],
        status: { type: 'incomplete', reason: 'error' },
      })
      expect((await updates.next()).done).toBe(true)
    },
  )

  it('passes the assistant-ui signal and the chat timeout to ky', async () => {
    respondWith(
      encode('event: reply\ndata: {"kind":"answer","text":"Hello"}\n\n'),
    )
    const abortSignal = new AbortController().signal
    const updates = runChat([question], abortSignal)
    await updates.next()

    expect(post.mock.lastCall?.[1].signal).toBe(abortSignal)
    expect(post.mock.lastCall?.[1].timeout).toBe(20_000)
    expect((await updates.next()).done).toBe(true)
  })

  it('replaces preview text with a notice when the stream fails mid-way', async () => {
    post.mockImplementationOnce(() =>
      Promise.resolve(
        eventStream(
          new ReadableStream({
            start(controller) {
              controller.enqueue(
                encode('event: text\ndata: "Partial answer"\n\n'),
              )
            },
            pull(controller) {
              controller.error(new Error('Socket closed'))
            },
          }),
        ),
      ),
    )
    const updates = runChat()

    expect((await updates.next()).value).toEqual({
      content: [{ type: 'text', text: 'Partial answer' }],
    })
    expect((await updates.next()).value).toEqual({
      content: [
        {
          type: 'data',
          name: 'catalogue',
          data: { kind: ChatReplyKind.Error },
        },
      ],
      status: { type: 'incomplete', reason: 'error' },
    })
    expect((await updates.next()).done).toBe(true)
  })

  it('collapses repeated user messages left by failed turns', async () => {
    const repeatedQuestion: ThreadMessage = { ...question, id: 'question-2' }
    respondWith(
      encode('event: reply\ndata: {"kind":"answer","text":"Hello"}\n\n'),
    )

    const updates = runChat([question, failedAssistant, repeatedQuestion])
    await updates.next()

    expect(post.mock.lastCall?.[1].json).toEqual({
      messages: [{ role: 'user', text: 'What is the second one about?' }],
    })
    expect((await updates.next()).done).toBe(true)
  })

  it('keeps distinct user messages around failed turns', async () => {
    const followUp: ThreadMessage = {
      ...question,
      id: 'follow-up',
      content: [{ type: 'text', text: 'And the most expensive one?' }],
    }
    respondWith(
      encode('event: reply\ndata: {"kind":"answer","text":"Hello"}\n\n'),
    )

    const updates = runChat([question, failedAssistant, followUp])
    await updates.next()

    expect(post.mock.lastCall?.[1].json).toEqual({
      messages: [
        { role: 'user', text: 'What is the second one about?' },
        { role: 'user', text: 'And the most expensive one?' },
      ],
    })
    expect((await updates.next()).done).toBe(true)
  })
})
