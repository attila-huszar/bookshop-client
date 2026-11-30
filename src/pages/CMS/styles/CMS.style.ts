import { styled } from 'styled-components'
import { visuallyHidden } from '@/styles/accessibility.styles'
import { iconButtonTouchArea } from '@/styles/button.styles'
import { dropdownSurfaceStyles } from '@/styles/dropdown.styles'
import { Input, InputWrapper } from '@/styles/form.styles'
import { media } from '@/styles/media.breakpoints'

export const StyledCMS = styled.section`
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  max-width: var(--max-width);
  margin: 0 auto;
`

export const MainContainer = styled.main`
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 1.5rem;
  border-radius: 20px;
  background: var(--color-surface-container-low);
  box-shadow: var(--shadow);

  ${media.down('sm')`
    padding: 0.75rem;
  `}
`

export const LoadingContainer = styled.div`
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
`

export const MenuButtons = styled.div`
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 1.5rem;
`

export const StyledTabs = styled.div`
  display: flex;
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  border-bottom: 1px solid var(--color-outline-variant);

  a {
    flex: 1;
    padding: 0.5rem;
    background-color: var(--color-surface-container-lowest);
    font-weight: 600;
    text-align: center;
    color: var(--color-on-surface-variant);
    border-radius: 10px 10px 0 0;
    transition:
      color 0.2s ease-out,
      background-color 0.2s ease-out;
  }

  a.active {
    color: var(--color-on-tertiary);
    background-color: var(--color-tertiary);
    border-bottom: 2px solid var(--color-tertiary);
  }

  a:not(.active):hover {
    color: var(--color-on-surface);
    background-color: var(--color-surface-container-high);
  }
`

export const TableActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
`

export const TableSortStatus = styled.p`
  ${visuallyHidden}
`

export const FilterColumnHeading = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font: inherit;

  > span {
    font: inherit;
  }

  > button {
    --icon-button-size: 1.75rem;

    position: relative;
    flex-shrink: 0;
    ${iconButtonTouchArea}

    &[data-active]:not(:disabled) {
      color: var(--color-surface-container-high);
      background-color: var(--color-on-surface-variant);

      @media (hover: hover) {
        &:hover {
          background-color: color-mix(
            in srgb,
            var(--color-on-surface-variant) 80%,
            var(--color-on-surface)
          );
        }
      }

      &:active {
        background-color: var(--color-on-surface);
      }
    }
  }
`

export const FilterPopover = styled.dialog<{ $compact?: boolean }>`
  ${dropdownSurfaceStyles}
  position: fixed;
  inset: 0;
  inline-size: min(
    ${({ $compact }) => ($compact ? '16rem' : '17rem')},
    calc(100vi - 1.5rem)
  );
  block-size: fit-content;
  max-block-size: min(22rem, calc(100dvb - 1.5rem));
  margin: auto;
  padding: ${({ $compact }) => ($compact ? '0.5rem' : '0.75rem')};
  overflow: auto;
  font-size: 0.875rem;
  font-weight: 400;
  text-align: start;

  &[popover]:popover-open {
    display: block;
  }

  > label,
  legend {
    display: block;
    margin-block-end: ${({ $compact }) => ($compact ? '0.25rem' : '0.625rem')};
    padding-inline-end: 2rem;
    font-weight: 600;
  }

  fieldset {
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  > button {
    position: absolute;
    inset-block-start: 0.25rem;
    inset-inline-end: 0.25rem;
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

export const FilterPopoverActions = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-block-start: 0.25rem;
  padding-block-start: 0.375rem;
  border-block-start: 1px solid var(--color-outline-variant);

  > button {
    width: auto;
  }
`

export const TableColumnSearchInput = styled(Input)`
  display: block;
  height: 2.25rem;
  padding-inline-end: 2.25rem;

  &::-webkit-search-cancel-button {
    display: none;
  }
`

export const TableColumnSearchField = styled(InputWrapper)`
  > button {
    position: absolute;
    inset-block-start: 50%;
    inset-inline-end: 0.375rem;
    transform: translateY(-50%);
  }
`

export const FilterCheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-block-size: 2rem;
  padding-inline: 0.375rem;
  border-radius: var(--button-radius);
  cursor: pointer;

  @media (pointer: coarse) {
    min-block-size: 2.75rem;
  }

  &:hover {
    background-color: var(--color-surface-container-high);
  }

  input {
    flex-shrink: 0;
    accent-color: var(--color-primary);
  }
`

export const SortableColumn = styled.th`
  > button {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    inline-size: 100%;
    min-block-size: 3rem;
    padding: 0.25rem 0.75rem;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;

    &:hover {
      background-color: var(--color-surface-container-highest);
    }

    &:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: -2px;
    }
  }

  > button > svg {
    flex-shrink: 0;
    inline-size: 1rem;
    block-size: 1rem;
    color: var(--color-on-surface-variant);
  }

  &[aria-sort] > button > svg {
    color: var(--color-on-primary-container);
  }
`

export const StyledTable = styled.div.attrs({ role: 'region', tabIndex: 0 })`
  max-width: 100%;
  overflow-x: auto;
  background: var(--color-surface-container);
  box-shadow: var(--shadow);

  &:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }

  table {
    width: 100%;
    border-collapse: collapse;

    > caption {
      ${visuallyHidden}
    }

    tr {
      height: 3rem;
    }

    tbody tr {
      cursor: pointer;
      transition: background-color 0.2s ease-out;
    }

    tbody tr.selected {
      background-color: var(--color-secondary-container);
      color: var(--color-on-secondary-container);
    }

    tbody tr:not(.selected):hover {
      background: var(--color-surface-container-low);
    }

    th,
    td {
      padding: 0.25rem 0.75rem;
      border-bottom: 1px solid var(--color-outline-variant);
    }

    th:first-child,
    td:first-child {
      text-align: center;
    }

    th.actions,
    td.actions {
      width: 5rem;
      min-width: 5rem;
      padding: 0;
      text-align: center;
      white-space: nowrap;
    }

    th {
      background: var(--color-surface-container-high);
      font-size: 0.75rem;
      font-weight: 600;
      text-align: left;
    }

    ${SortableColumn} {
      padding: 0;
    }

    td {
      font-size: 0.875rem;
    }

    tr:last-child td {
      border-bottom: none;
    }
  }
`
