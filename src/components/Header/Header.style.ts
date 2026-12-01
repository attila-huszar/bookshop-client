import { css, styled } from 'styled-components'
import { StyledIconButton } from '@/components/Button/IconButton.style'
import { buttonHeight } from '@/styles/button.styles'
import { media } from '@/styles/media.breakpoints'

const headerSurface = css`
  background-color: color-mix(
    in srgb,
    var(--color-surface-bright) 85%,
    transparent
  );
  backdrop-filter: blur(10px);
`

export const StyledHeader = styled.header<{ $fadeBottom: boolean }>`
  --header-action-gap: 1.25rem;
  --header-edge-fade: 2rem;

  position: sticky;
  top: 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--header-action-gap);
  height: 6rem;
  width: 100%;
  max-width: var(--max-width);
  padding: 0 6.25rem;
  ${headerSurface}
  z-index: 3;

  ${media.up('sm')`
    ${StyledIconButton} {
      --icon-button-size: ${buttonHeight.smMd};
    }
  `}

  ${media.down('md')`
    padding-inline: 1.5rem;
  `}

  ${media.down('sm')`
    --header-action-gap: 0.75rem;
    --header-edge-fade: 1rem;

    top: 1rem;
    height: 4rem;
    padding: 0 0.75rem;
  `}

  ${({ $fadeBottom }) =>
    $fadeBottom &&
    css`
      @supports (mask-image: linear-gradient(black, transparent)) {
        background-color: transparent;
        backdrop-filter: none;

        &::before {
          content: '';
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          ${headerSurface}
          mask-image: linear-gradient(
            to bottom,
            black calc(100% - var(--header-edge-fade)),
            transparent
          );
        }
      }
    `}
`
