import type { Swiper as SwiperInstance } from 'swiper'

export function keepArrowFocus({ isBeginning, navigation }: SwiperInstance) {
  const { prevEl, nextEl } = navigation
  const [leaving, remaining] = isBeginning ? [prevEl, nextEl] : [nextEl, prevEl]

  if (leaving?.matches(':focus-visible')) {
    // Swiper updates both buttons' disabled state after the edge event.
    queueMicrotask(() => remaining?.focus({ preventScroll: true }))
  }
}
