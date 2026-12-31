import { styled } from 'styled-components'

export const StyledSkeletonBlock = styled.span<{
  $blockSize: string
  $inlineSize: string
  $blockMargin: string
}>`
  display: block;
  flex-shrink: 0;
  inline-size: ${({ $inlineSize }) => $inlineSize};
  block-size: ${({ $blockSize }) => $blockSize};
  margin-block-end: ${({ $blockMargin }) => $blockMargin};
  border-radius: var(--border-radius);
  background-color: var(--color-surface-container);
`
