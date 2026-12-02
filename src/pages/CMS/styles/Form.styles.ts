import { styled } from 'styled-components'
import { dropdownSurfaceStyles } from '@/styles/dropdown.styles'

const compactEditor = '@container cms-editor (inline-size < 40rem)'

export const StyledEditDialog = styled.dialog`
  position: fixed;
  inset: 0;
  margin: auto;
  container: cms-editor / inline-size;
  inline-size: clamp(40rem, 80%, 100rem);
  max-inline-size: calc(100% - 2rem);
  block-size: fit-content;
  max-block-size: 80dvb;
  padding: 0;
  overflow: hidden;
  overscroll-behavior: contain;
  border: none;
  border-radius: 10px;
  background: var(--color-surface-container-high);
  box-shadow: var(--shadow);

  &[open] {
    display: flex;
    flex-direction: column;
  }

  &::backdrop {
    overflow: hidden;
    overscroll-behavior: contain;
  }

  > div {
    overscroll-behavior: contain;
  }

  ${compactEditor} {
    > header,
    > div {
      padding-inline: 1rem;
    }
  }

  fieldset {
    min-width: 0;
    padding: 0;
    border: 0;
  }
`

export const DefaultRow = styled.div`
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;

  > div {
    min-inline-size: 0;
  }

  ${compactEditor} {
    flex-direction: column;
  }
`

export const Row = styled(DefaultRow)`
  > div {
    flex: 1 1 50%;
  }
`

export const FullRow = styled(DefaultRow)`
  > div {
    flex: 1;
  }
`

export const UserRoleRow = styled(DefaultRow)`
  flex-wrap: wrap;

  > div:first-child {
    flex: 1;
  }

  > div.sign-in-methods {
    flex: 2;
  }

  > div.centered-checkbox {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  ${compactEditor} {
    > div.centered-checkbox {
      align-items: flex-start;
    }
  }
`

export const SignInMethods = styled.output`
  display: flex;
  align-items: center;
  min-height: 3rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-outline-variant);
  border-radius: var(--border-radius);
  background-color: var(--color-surface-container);
  color: var(--color-on-surface);
`

export const OrderItemRow = styled(DefaultRow)`
  > div:not(:first-child) {
    flex-grow: 1;
  }

  > div:first-child {
    width: 5rem;
  }
`

export const FormButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: flex-end;
`

export const AddressBlock = styled.div`
  padding: 0.25rem 0.5rem 0;
  border: 1px solid var(--color-outline-variant);
  border-radius: var(--border-radius);
  margin-bottom: 1rem;

  > p {
    margin-bottom: 0.5rem;
  }
`

export const OrderItemBlock = styled.div`
  padding: 0.25rem 0.5rem 0;
  border: 1px solid var(--color-outline-variant);
  border-radius: var(--border-radius);
  margin-bottom: 1rem;

  > p {
    margin-bottom: 0.5rem;
  }

  > div:not(:last-child) {
    margin-bottom: 0.5rem;
    border-bottom: 1px solid var(--color-outline-variant);
  }
`

export const SectionHeader = styled.h3`
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-on-surface-variant);
  margin: 1rem 0 0.75rem 0;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid var(--color-outline-variant);
`

export const MetadataBlock = styled.div`
  padding: 0.75rem;
  background: var(--color-surface-container);
  border-radius: var(--border-radius);
  margin-bottom: 1rem;

  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
  gap: 1rem;

  > div {
    > p {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--color-on-surface-variant);
      margin-bottom: 0.25rem;
    }

    > span {
      font-size: 0.875rem;
      color: var(--color-on-surface);
      word-break: break-all;
    }
  }
`

export const BookTitleRow = styled(DefaultRow)`
  > div:not(:nth-child(3)) {
    flex-grow: 1;
  }

  input[name='publishYear'] {
    width: 5rem;
  }
`

export const BookGenreRow = styled(DefaultRow)`
  > div:first-child {
    flex-grow: 1;
  }

  input[name='rating'] {
    width: 5rem;
  }
`

export const BookSettingsRow = styled(DefaultRow)`
  > div:first-child {
    flex-grow: 1;
  }

  > div:nth-child(2) {
    display: flex;
    align-self: flex-start;
    gap: 0.25rem;
    margin-block-start: 1.75rem;

    > button {
      &:hover:not(:disabled):not(:active) {
        background-color: var(--color-surface-container-highest);
      }
    }
  }

  > div:nth-child(3),
  > div:nth-child(4) {
    text-align: center;

    input {
      transform: translateY(0.75rem) scale(1.5);
    }
  }

  ${compactEditor} {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > div:nth-child(-n + 2) {
      grid-column: 1 / -1;
    }

    > div:nth-child(2) {
      margin-block-start: 0;
    }

    > div:nth-child(3),
    > div:nth-child(4) {
      text-align: start;

      input {
        inline-size: 1.5rem;
        block-size: 1.5rem;
        transform: none;
      }
    }
  }
`

export const StyledBookCoverPreview = styled.dialog`
  ${dropdownSurfaceStyles}
  position: fixed;
  inset: 0;
  inline-size: max-content;
  block-size: fit-content;
  margin: auto;
  padding: 0.5rem;

  &[popover]:popover-open {
    display: block;
  }

  > button {
    margin-inline-start: auto;
    margin-block-end: 0.25rem;
  }

  > img {
    display: block;
    max-inline-size: min(14rem, calc(100vi - 3rem));
    max-block-size: min(20rem, 55dvb);
    object-fit: contain;
  }

  @supports (position-area: block-end span-inline-end) and
    (position-try-fallbacks: flip-block, span-all) {
    &[popover] {
      inset: auto;
      margin: 0.375rem;
      position-area: block-end span-inline-end;
      position-try-fallbacks:
        flip-block,
        flip-inline,
        flip-block flip-inline,
        span-all;
    }
  }
`
