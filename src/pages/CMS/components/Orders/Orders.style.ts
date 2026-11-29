import { styled } from 'styled-components'
import { visuallyHidden } from '@/styles/accessibility.styles'
import { StyledTable } from '../../styles/CMS.style'

export const OrderSortStatus = styled.p`
  ${visuallyHidden}
`

export const OrdersTable = styled(StyledTable)`
  table th.sortable {
    padding: 0;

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

    span {
      flex-shrink: 0;
      inline-size: 1em;
      text-align: center;
      font-size: 1rem;

      &::before {
        content: '↕';
      }
    }

    &[aria-sort='ascending'] span::before {
      content: '↑';
    }

    &[aria-sort='descending'] span::before {
      content: '↓';
    }
  }

  table tbody tr.email-history {
    cursor: default;

    &:not(.selected):hover {
      background: var(--color-surface-container);
    }
  }

  table td.email-history-cell {
    padding: 1rem;
    text-align: left;
  }
`
