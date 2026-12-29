import { MemoryRouter } from 'react-router'
import { i18n } from '@/i18n'
import type { DataMessagePart } from '@assistant-ui/react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import {
  type CatalogueBook,
  catalogueDataName,
  type CatalogueReply,
  ChatReplyKind,
} from '@/api/chatModel'
import BookshopChat, { CatalogueResults } from './BookshopChat'

await vi.hoisted(async () => {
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
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    },
  )
})

const book: CatalogueBook = {
  id: 17,
  title: 'Test Book',
  author: 'Test Author',
  imgUrl: 'cover.jpg',
  rating: 4.5,
  discountPrice: 18,
}

function renderReply(data: CatalogueReply) {
  const part: DataMessagePart<CatalogueReply> = {
    type: 'data',
    name: catalogueDataName,
    data,
  }

  return render(
    <MemoryRouter>
      <CatalogueResults {...part} />
    </MemoryRouter>,
  )
}

describe('BookshopChat catalogue replies', () => {
  it('renders result cards with the displayed and total counts', () => {
    renderReply({
      kind: ChatReplyKind.Results,
      total: 2,
      books: [book],
    })

    expect(
      screen.getByText(i18n.t('chat.showing', { shown: 1, total: 2 })),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Test Book/ })).toHaveAttribute(
      'href',
      '/book?id=17',
    )
  })

  it('renders price alternatives when there are no exact matches', () => {
    renderReply({
      kind: ChatReplyKind.Results,
      total: 0,
      books: [],
      alternatives: [book],
    })

    expect(
      screen.getByText(i18n.t('chat.priceAlternatives')),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Test Book/ })).toBeInTheDocument()
  })

  it('renders the no-match notice when there are no alternatives', () => {
    renderReply({ kind: ChatReplyKind.Results, total: 0, books: [] })

    expect(screen.getByText(i18n.t('chat.noMatches'))).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('renders the clarification notice', () => {
    renderReply({ kind: ChatReplyKind.Clarify })

    expect(screen.getByText(i18n.t('chat.clarify'))).toBeInTheDocument()
  })
})

describe('BookshopChat panel', () => {
  it('focuses the question input when opened', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/']}>
        <BookshopChat />
      </MemoryRouter>,
    )

    await user.click(screen.getByRole('button', { name: i18n.t('chat.title') }))

    expect(
      await screen.findByRole('textbox', { name: i18n.t('chat.question') }),
    ).toHaveFocus()
  })
})
