import { styled } from 'styled-components'
import { StyledButton } from '@/components/Button/Button.style'
import { media } from '@/styles/media.breakpoints'

export const CheckoutButton = styled(StyledButton).attrs({
  $size: 'lg',
  $textSize: 'lg',
})`
  width: 100%;
`

export const StyledCheckout = styled.section`
  display: grid;
  gap: 1.5rem;
  max-width: 70rem;
  margin-inline: auto;
  padding: 0.5rem clamp(0.75rem, 3vw, 2rem) 3rem;

  > h2 {
    font-size: clamp(1.5rem, 3vw, 2rem);
    font-weight: 700;
    text-wrap: balance;
  }
`

export const CheckoutLayout = styled.form`
  --checkout-gap: clamp(1rem, 2.5vw, 1.75rem);

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--checkout-gap);

  ${media.up('md')`
    grid-template-columns: minmax(0, 1fr) minmax(18rem, 22rem);
  `}
`

export const CheckoutFields = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--checkout-gap);
  min-inline-size: 0;
`

export const CheckoutPanel = styled.section`
  display: grid;
  min-width: 0;
  gap: 1rem;
  padding: clamp(1rem, 3vw, 1.75rem);
  border: 1px solid var(--color-outline-variant);
  border-radius: var(--corner-cut);
  background: var(--color-surface-container-lowest);
  box-shadow: var(--shadow-page);

  > h3 {
    font-size: 1.125rem;
    font-weight: 700;
  }
`

export const CheckoutActions = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr));
  gap: 0.75rem;
`

export const CheckoutSummary = styled(CheckoutPanel)`
  background: var(--color-surface-container-low);

  ${media.up('md')`
    position: sticky;
    inset-block-start: calc(var(--storefront-header-height, 0px) + 1rem);
  `}

  #payment-message,
  #cancel-message {
    padding: 0.625rem 1rem;
    color: var(--color-error-hover);
    background-color: var(--color-error-container);
    border: 1px solid var(--color-error);
    border-radius: var(--border-radius);
    overflow-wrap: anywhere;
  }

  .checkout-review {
    font-size: 0.875rem;

    p {
      padding-block-start: 0.75rem;
      border-block-start: 1px solid var(--color-outline-variant);
      font-size: 1rem;
      font-weight: 700;
    }

    ul {
      display: grid;
      gap: 0.375rem;
      margin-bottom: 0.75rem;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.75rem;
      overflow-wrap: anywhere;

      > :last-child {
        white-space: nowrap;
      }
    }
  }

  .checkout-terms {
    padding-block-start: 1rem;
    border-block-start: 1px solid var(--color-outline-variant);

    .checkout-terms-acceptance {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      line-height: 1.5;
    }

    label {
      cursor: pointer;
    }

    input {
      flex-shrink: 0;
      width: 1.125rem;
      height: 1.125rem;
      margin-top: 0.2rem;
      accent-color: var(--color-primary);
    }

    p {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0;
      line-height: 1.5;
      overflow-wrap: anywhere;

      svg {
        flex-shrink: 0;
      }
    }

    a {
      color: var(--color-primary);
      text-decoration: underline;
    }

    ${media.down('sm')`
      .checkout-terms-acceptance label {
        line-height: 1.6;
      }
    `}
  }

  .payment-submit-status {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }

  .spinner {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    border: 2px solid currentColor;
    border-radius: 50%;

    @media (prefers-reduced-motion: no-preference) {
      border-inline-end-color: transparent;
      animation: loading 0.8s linear infinite;
    }
  }

  @keyframes loading {
    to {
      transform: rotate(1turn);
    }
  }
`
