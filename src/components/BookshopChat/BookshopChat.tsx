import { useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { matchPath, useLocation } from 'react-router'
import {
  AssistantModalPrimitive,
  AssistantRuntimeProvider,
  ComposerPrimitive,
  type DataMessagePart,
  makeAssistantDataUI,
  MessagePrimitive,
  ThreadPrimitive,
  useAuiState,
  useLocalRuntime,
} from '@assistant-ui/react'
import {
  type CatalogueBook,
  catalogueDataName,
  type CatalogueReply,
  chatModel,
  ChatReplyKind,
} from '@/api/chatModel'
import { cataloguePaths, ROUTE } from '@/routes/route'
import { IconButton } from '@/components/Button'
import { formatCurrencyAmount } from '@/helpers/formatting'
import { showBookCoverPlaceholder } from '@/helpers/images'
import { defaultCurrency } from '@/constants/defaultValues'
import { validationLimits } from '@/constants/validation'
import { CommentDotsIcon, SpinnerIcon, XIcon } from '@/assets/svg'
import {
  BookLink,
  BookResults,
  ChatAnchor,
  ChatComposer,
  ChatHeader,
  ChatInput,
  ChatMessage,
  ChatPanel,
  ChatPending,
  ChatToggle,
  ChatTranscript,
  ChatWelcome,
} from './BookshopChat.style'

export function CatalogueResults({ data }: DataMessagePart<CatalogueReply>) {
  const { t } = useTranslation()

  if (data.kind === ChatReplyKind.Comparison) {
    return (
      <ChatBookCards
        caption={t(`chat.comparison.${data.metric}`)}
        books={data.books}
      />
    )
  }

  if (data.kind !== ChatReplyKind.Results) {
    return <p>{t(`chat.${data.kind}`)}</p>
  }

  if (!data.total) {
    if (data.alternatives?.length) {
      return (
        <ChatBookCards
          caption={t('chat.priceAlternatives')}
          books={data.alternatives}
        />
      )
    }

    return <p>{t('chat.noMatches')}</p>
  }

  return (
    <ChatBookCards
      caption={
        data.total > data.books.length
          ? t('chat.showing', { shown: data.books.length, total: data.total })
          : t('catalogue.matchingBooks', { count: data.total })
      }
      books={data.books}
    />
  )
}

const CatalogueReplyUI = makeAssistantDataUI<CatalogueReply>({
  name: catalogueDataName,
  render: CatalogueResults,
})

function ChatBookCards({
  caption,
  books,
}: {
  caption: string
  books: CatalogueBook[]
}) {
  const { t } = useTranslation()
  const captionId = useId()

  return (
    <>
      <p id={captionId}>{caption}</p>
      <BookResults as="ol" role="list" aria-labelledby={captionId}>
        {books.map((book) => (
          <li key={book.id}>
            <BookLink to={`/${ROUTE.BOOK}?id=${book.id}`}>
              <img
                src={book.imgUrl}
                alt=""
                loading="lazy"
                onError={showBookCoverPlaceholder}
              />
              <span>
                <strong>{book.title}</strong>
                {book.author && <small>{book.author}</small>}
                <small>
                  {formatCurrencyAmount(book.discountPrice, defaultCurrency)}
                  {' · '}
                  {t('chat.rating', { rating: book.rating })}
                </small>
              </span>
            </BookLink>
          </li>
        ))}
      </BookResults>
    </>
  )
}

function UserMessage() {
  return (
    <ChatMessage $user>
      <MessagePrimitive.Parts />
    </ChatMessage>
  )
}

function AssistantMessage() {
  const { t } = useTranslation()
  const waitingForReply = useAuiState(
    (s) => s.message.status?.type === 'running' && s.message.parts.length === 0,
  )

  return (
    <ChatMessage>
      {waitingForReply ? (
        <ChatPending>
          <SpinnerIcon aria-hidden="true" />
          {t('chat.thinking')}
        </ChatPending>
      ) : (
        <MessagePrimitive.Parts />
      )}
    </ChatMessage>
  )
}

const messages = { UserMessage, AssistantMessage }

export default function BookshopChat() {
  const { t } = useTranslation()
  const runtime = useLocalRuntime(chatModel)
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const titleId = useId()
  const { pathname } = useLocation()
  const isCatalogue = cataloguePaths.some((path) => matchPath(path, pathname))

  // Stays mounted across routes so the runtime keeps the conversation;
  // only the panel itself is hidden outside catalogue routes.
  if (!isCatalogue) {
    return null
  }

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <CatalogueReplyUI />
      <AssistantModalPrimitive.Root open={open} onOpenChange={setOpen}>
        <ChatAnchor>
          <ChatToggle aria-label={t('chat.title')}>
            <CommentDotsIcon aria-hidden="true" />
            <span aria-hidden="true">
              <span>{t('chat.title')}</span>
            </span>
          </ChatToggle>
        </ChatAnchor>
        <ChatPanel
          aria-labelledby={titleId}
          sideOffset={10}
          collisionPadding={12}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            inputRef.current?.focus({ preventScroll: true })
          }}
          dissmissOnInteractOutside>
          <ChatHeader>
            <h2 id={titleId}>{t('chat.title')}</h2>
            <IconButton
              type="button"
              aria-label={t('chat.close')}
              title={t('chat.close')}
              icon={<XIcon aria-hidden="true" />}
              onClick={() => setOpen(false)}
            />
          </ChatHeader>
          <ThreadPrimitive.Root className="chat-thread">
            <ChatTranscript role="log" aria-label={t('chat.conversation')}>
              <ThreadPrimitive.Empty>
                <ChatWelcome>
                  <CommentDotsIcon aria-hidden="true" />
                  <p>{t('chat.welcome')}</p>
                </ChatWelcome>
              </ThreadPrimitive.Empty>
              <ThreadPrimitive.Messages components={messages} />
            </ChatTranscript>
            <ChatComposer>
              <div>
                <ChatInput
                  ref={inputRef}
                  aria-label={t('chat.question')}
                  maxLength={validationLimits.chat.userMessageMaxLength}
                  rows={1}
                />
                <ThreadPrimitive.If running={false}>
                  <ComposerPrimitive.Send>
                    {t('chat.send')}
                  </ComposerPrimitive.Send>
                </ThreadPrimitive.If>
                <ThreadPrimitive.If running>
                  <ComposerPrimitive.Cancel>
                    {t('chat.stop')}
                  </ComposerPrimitive.Cancel>
                </ThreadPrimitive.If>
              </div>
            </ChatComposer>
          </ThreadPrimitive.Root>
        </ChatPanel>
      </AssistantModalPrimitive.Root>
    </AssistantRuntimeProvider>
  )
}
