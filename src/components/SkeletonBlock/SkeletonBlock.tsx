import { StyledSkeletonBlock } from './SkeletonBlock.style'

/** Block used to build loading skeletons that mirror real content geometry. */
export function SkeletonBlock({
  blockSize,
  inlineSize = '100%',
  blockMargin = '0',
}: {
  blockSize: string
  inlineSize?: string
  blockMargin?: string
}) {
  return (
    <StyledSkeletonBlock
      $blockSize={blockSize}
      $inlineSize={inlineSize}
      $blockMargin={blockMargin}
    />
  )
}
