import { styled } from 'styled-components'
import { StyledIconButton } from '@/components/Button/IconButton.style'

export const SwiperArrow = styled(StyledIconButton).attrs({
  $color: 'var(--color-primary)',
})`
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: 0.5rem;
  z-index: 2;
  transform: translateY(-50%);

  &[data-direction='next'] {
    inset-inline: auto 0.5rem;
  }

  &:is(:hover, :active):not(:disabled) {
    background-color: transparent;
  }

  svg {
    height: 2.125rem;
    pointer-events: none;
    paint-order: stroke;
    stroke: var(--color-surface-bright);
    stroke-linejoin: round;
    stroke-width: 40;
  }

  .swiper-rtl & svg {
    scale: -1 1;
  }

  &:disabled {
    opacity: 0.65;
    /* Keep the disabled button as the hit target over the card. */
    pointer-events: auto;
  }

  &.swiper-button-lock {
    display: none;
  }
`
