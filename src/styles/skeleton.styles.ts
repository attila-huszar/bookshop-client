import { css, keyframes } from 'styled-components'

const wave = keyframes`
  0% {
    transform: translateX(-100%);
  }

  100% {
    transform: translateX(100%);
  }
`

/** MUI-style wave shimmer for loading skeletons. */
export const skeletonWave = css`
  position: relative;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.2),
      transparent
    );
  }

  @media (prefers-reduced-motion: no-preference) {
    &::after {
      animation: ${wave} 1.6s linear infinite;
    }
  }
`
