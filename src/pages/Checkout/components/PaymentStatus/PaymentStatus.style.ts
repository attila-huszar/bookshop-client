import { styled } from 'styled-components'
import { CheckoutPanel } from '../../Checkout.style'

export const StyledPaymentStatus = styled(CheckoutPanel)`
  justify-self: center;
  justify-items: center;
  width: min(100%, 36rem);
  padding: clamp(1.25rem, 4vw, 2.5rem);

  p {
    font-size: clamp(1rem, 2.5vw, 1.25rem);
    font-weight: 650;
    text-align: center;
    text-wrap: pretty;
    overflow-wrap: anywhere;
  }

  > button {
    max-width: 24rem;
  }
`

export const StatusGraphic = styled.div`
  display: grid;
  place-items: center;
  width: clamp(6rem, 20vw, 9rem);
  aspect-ratio: 1;
  font-size: 4rem;

  > div {
    width: 100%;
  }
`
