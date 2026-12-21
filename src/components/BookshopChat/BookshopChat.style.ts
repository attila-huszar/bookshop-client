import { Link } from 'react-router'
import {
  AssistantModalPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
} from '@assistant-ui/react'
import { keyframes, styled } from 'styled-components'
import { buttonInteractionStyles } from '@/styles/button.styles'
import { media } from '@/styles/media.breakpoints'

const chatTogglePulse = keyframes`
  0% {
    opacity: 0.6;
    transform: scale(1);
  }

  100% {
    opacity: 0;
    transform: scale(1.4);
  }
`

const chatPanelOpen = keyframes`
  from {
    opacity: 0;
    transform: translateY(0.5rem) scale(0.96);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`

export const ChatAnchor = styled(AssistantModalPrimitive.Anchor)`
  --chat-page-gutter: 1.5rem;
  --chat-toggle-inset: 0.75rem;
  --chat-page-inset: calc(var(--chat-page-gutter) + var(--chat-toggle-inset));

  position: fixed;
  inset-inline-end: max(
    var(--chat-page-inset),
    calc((100vw - var(--max-width)) / 2 + var(--chat-toggle-inset)),
    env(safe-area-inset-right)
  );
  inset-block-end: max(var(--chat-page-inset), env(safe-area-inset-bottom));
  z-index: 4;

  ${media.down('sm')`
    --chat-page-gutter: 1rem;
  `}
`

export const ChatToggle = styled(AssistantModalPrimitive.Trigger)`
  --chat-toggle-size: 3.25rem;
  --chat-toggle-icon-size: 1.75rem;

  ${buttonInteractionStyles}
  display: inline-flex;
  position: relative;
  align-items: center;
  block-size: var(--chat-toggle-size);
  min-inline-size: var(--chat-toggle-size);
  padding-inline: calc(
    (var(--chat-toggle-size) - var(--chat-toggle-icon-size)) / 2
  );
  border: 0;
  border-radius: 2rem;
  background: var(--color-primary);
  color: var(--color-on-primary);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;

  &::before,
  &::after {
    content: '';
    position: absolute;
    inset: -0.25rem;
    border: 2px solid var(--color-primary);
    border-radius: inherit;
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    &::before,
    &::after {
      animation: ${chatTogglePulse} 1.6s ease-out forwards;
    }

    &::after {
      animation-delay: 650ms;
    }
  }

  > svg {
    inline-size: var(--chat-toggle-icon-size);
    block-size: var(--chat-toggle-icon-size);
    flex-shrink: 0;
  }

  > span {
    display: grid;
    grid-template-columns: minmax(0, 0fr);
    opacity: 0;

    > span {
      overflow: hidden;
      white-space: nowrap;
    }
  }

  &:focus-visible > span {
    grid-template-columns: minmax(0, 1fr);
    margin-inline-start: 0.375rem;
    opacity: 1;
  }

  @media (hover: hover) {
    &:hover > span {
      grid-template-columns: minmax(0, 1fr);
      margin-inline-start: 0.375rem;
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    > span {
      transition:
        grid-template-columns 180ms cubic-bezier(0.22, 0.61, 0.36, 1),
        margin-inline-start 180ms cubic-bezier(0.22, 0.61, 0.36, 1),
        opacity 120ms ease-out;
    }
  }
`

export const ChatPanel = styled(AssistantModalPrimitive.Content)`
  display: flex;
  flex-direction: column;
  inline-size: min(24rem, calc(100vw - 1.5rem));
  block-size: min(34rem, var(--radix-popover-content-available-height, 75dvh));
  border: 1px solid var(--color-outline-variant);
  border-radius: 0.875rem;
  background: var(--color-surface-container-lowest);
  color: var(--color-on-surface);
  box-shadow: var(--shadow-page);
  transform-origin: var(--radix-popover-content-transform-origin, 100% 100%);

  @media (prefers-reduced-motion: no-preference) {
    animation: ${chatPanelOpen} 180ms ease-out;
  }

  .chat-thread {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-block-size: 0;
  }
`

export const ChatHeader = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.75rem 1rem 0.5rem;
  border-block-end: 1px solid var(--color-outline-variant);

  h2 {
    margin: 0;
    font-size: 1.125rem;
  }
`

export const ChatPending = styled.p`
  display: flex;
  align-items: center;
  gap: 0.5rem;

  svg {
    inline-size: 1.125rem;
    block-size: 1.125rem;
    flex-shrink: 0;
  }
`

export const ChatTranscript = styled(ThreadPrimitive.Viewport)`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.75rem;
  min-block-size: 0;
  padding: 0.75rem 1rem;
  overflow: auto;
  overscroll-behavior: contain;
  background-color: var(--color-surface-container-low);
  background-image: radial-gradient(
    ellipse at center in oklab,
    var(--color-surface-container-lowest),
    var(--color-surface-container-low) 45%,
    var(--color-primary-container)
  );

  p {
    margin: 0;
    overflow-wrap: anywhere;
  }
`

export const ChatWelcome = styled.div`
  display: grid;
  flex: 1;
  align-content: center;
  justify-items: center;
  gap: 1rem;
  padding: 1rem 2rem;
  text-align: center;
  text-wrap: balance;

  p {
    font-weight: 600;
  }

  svg {
    inline-size: 3rem;
    block-size: 3rem;
  }
`

export const ChatMessage = styled(MessagePrimitive.Root)<{ $user?: boolean }>`
  align-self: ${({ $user }) => ($user ? 'flex-end' : 'stretch')};
  max-inline-size: 100%;
  padding: 0.625rem 0.75rem;
  border: 1px solid var(--color-outline-variant);
  border-radius: 0.75rem;
  background: ${({ $user }) =>
    $user
      ? 'var(--color-tertiary-container)'
      : 'var(--color-surface-container-lowest)'};
  overflow-wrap: anywhere;
`

export const BookResults = styled.ul`
  display: grid;
  gap: 0.5rem;
  margin: 0.5rem 0 0;
  padding: 0;
  list-style: none;
`

export const BookLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem;
  border-radius: 0.375rem;
  background: var(--color-surface-container-low);
  color: inherit;

  img {
    inline-size: 2rem;
    block-size: 2.75rem;
    object-fit: cover;
  }

  span {
    display: grid;
  }
`

export const ChatComposer = styled(ComposerPrimitive.Root)`
  padding: 0.875rem 1rem 0.875rem;
  border-block-start: 1px solid var(--color-outline-variant);

  div {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
  }

  button {
    ${buttonInteractionStyles}
    min-block-size: 2.75rem;
    padding-inline: 0.75rem;
    border: 0;
    border-radius: 0.5rem;
    background: var(--color-primary);
    color: var(--color-on-primary);
    font: inherit;
  }

  button:disabled {
    opacity: 0.5;
  }
`

export const ChatInput = styled(ComposerPrimitive.Input)`
  flex: 1;
  min-inline-size: 0;
  min-block-size: 2.75rem;
  max-block-size: 6rem;
  padding: 0.5rem;
  resize: none;
  border: 1px solid var(--color-outline);
  border-radius: 0.5rem;
  background: var(--color-surface-container-lowest);
  color: inherit;
  font: inherit;
`
