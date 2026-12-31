import { SkeletonBlock } from '@/components/SkeletonBlock'
import { Details, SkeletonImage, StyledCard } from './Card.style'

/** Loading skeleton mirroring the book card geometry to reserve section space. */
export function CardPlaceholder() {
  return (
    <StyledCard aria-hidden="true">
      <SkeletonImage as="div" />
      <Details>
        <SkeletonBlock blockSize="1.75rem" inlineSize="60%" />
        <SkeletonBlock blockSize="3rem" />
        <SkeletonBlock blockSize="1.5rem" inlineSize="30%" />
        <SkeletonBlock blockSize="2.5rem" />
      </Details>
    </StyledCard>
  )
}
