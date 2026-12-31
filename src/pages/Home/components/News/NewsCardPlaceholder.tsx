import { SkeletonBlock } from '@/components/SkeletonBlock'
import { Details, SkeletonImageWrap, StyledNewsCard } from './NewsCard.style'

/** Loading skeleton mirroring the news card geometry to reserve section space. */
export function NewsCardPlaceholder() {
  return (
    <StyledNewsCard aria-hidden="true">
      <Details>
        <SkeletonBlock blockSize="1.5rem" inlineSize="70%" blockMargin="1rem" />
        <SkeletonBlock blockSize="3px" inlineSize="64px" blockMargin="1rem" />
        <SkeletonBlock blockSize="6rem" />
      </Details>
      <SkeletonImageWrap />
    </StyledNewsCard>
  )
}
