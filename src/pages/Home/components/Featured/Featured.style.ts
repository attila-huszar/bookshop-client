import { Link } from 'react-router'
import { styled } from 'styled-components'
import { media } from '@/styles/media.breakpoints'
import { skeletonWave } from '@/styles/skeleton.styles'

export const StyledFeatured = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  gap: clamp(1.75rem, 4vi, 4rem);
  inline-size: 100%;
  max-inline-size: var(--max-width);
  padding: 3rem clamp(1.5rem, 6vi, 6.25rem) 2.5rem;
  overflow-x: clip;

  @media (width >= 48rem) {
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  }

  ${media.down('sm')`
    padding-inline: 1.5rem;
  `}
`

export const Welcome = styled.div`
  position: relative;
  z-index: 1;

  h2,
  p {
    margin-block-end: clamp(1.25rem, 3vi, 2rem);
  }

  p {
    font-size: 1rem;
  }

  ${media.down('sm')`
    > button {
      inline-size: 100%;
    }
  `}
`

export const FeaturedBooks = styled.ul`
  display: flex;
  align-items: center;
  justify-content: center;
  justify-self: center;
  isolation: isolate;
  list-style: none;
  inline-size: min(100%, 37rem);
  padding-block: 0.75rem;

  ${media.down('sm')`
    --featured-book-gap: 0.75rem;

    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-items: start;
    gap: var(--featured-book-gap);
    padding-block: 0.5rem 0;
  `}
`

export const FeaturedBook = styled.li`
  position: relative;
  min-inline-size: 0;

  &:focus-within {
    z-index: 2;
  }

  ${media.up('sm')`
    flex: 0 1 min(41%, 13.5rem);

    &:not(:first-child) {
      margin-inline-start: -8%;
    }

    &:where(:first-child:not(:only-child)) {
      transform: translateY(0.75rem) rotate(-8deg) scale(0.9);
    }

    &:where(:last-child:not(:only-child)) {
      transform: translateY(0.75rem) rotate(8deg) scale(0.9);
    }

    &:where(:nth-child(2):not(:last-child)) {
      z-index: 1;
      transform: translateY(-0.4rem);
    }

    @media (hover: hover) {
      &:hover {
        z-index: 2;
      }
    }

    @media (hover: hover) and (prefers-reduced-motion: no-preference) {
      transition: transform 200ms ease-out;

      &:hover {
        transform: translateY(-0.6rem) scale(1.05);
      }
    }
  `}
`

export const FeaturedLink = styled(Link)`
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  color: inherit;
  border-radius: var(--border-radius);

  &:focus-visible {
    outline: 3px solid var(--color-primary);
    outline-offset: 0.375rem;
  }
`

export const FeaturedCover = styled.span`
  position: relative;
  isolation: isolate;
  display: block;
  aspect-ratio: 2 / 3;

  /* Same image URL as the cover, so no extra request; kept smaller than the
     cover so the cover remains the LCP candidate. */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background-image: var(--cover-glow);
    background-position: center;
    background-size: cover;
    border-radius: var(--border-radius);
    filter: blur(clamp(0.7rem, 2vi, 1.75rem)) saturate(1.4);
    transform: translateY(6%) scale(0.96);
    opacity: 0.7;
    pointer-events: none;

    ${media.down('sm')`
      filter: blur(0.2rem) saturate(1.4);
      opacity: 0.5;
    `}
  }
`

export const SkeletonCover = styled(FeaturedCover)`
  background-color: var(--color-surface-container);
  ${skeletonWave}
`

export const CoverImage = styled.img`
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  border-radius: var(--border-radius);
  box-shadow: var(--shadow-raised);
`

export const FeaturedTitle = styled.span`
  display: none;
  position: relative;
  color: var(--color-on-surface-variant);
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.2;
  text-align: center;
  hyphens: auto;
  overflow-wrap: anywhere;

  ${media.down('sm')`
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    line-clamp: 2;
    overflow: hidden;
  `}
`
