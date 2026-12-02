import { type ReactElement, useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigation } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Book, News } from '@/types'
import { ChevronLeftIcon } from '@/assets/svg'
import { SwiperArrow } from './SwiperComponent.style'
import { keepArrowFocus } from './SwiperComponent.utils'
import 'swiper/css'

type Props = {
  children: ReactElement<Book | News>[]
}

export function SwiperComponent({ children }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const previousId = `${id}-previous`
  const nextId = `${id}-next`

  return (
    <Swiper
      modules={[Navigation]}
      navigation={{
        prevEl: `[id="${previousId}"]`,
        nextEl: `[id="${nextId}"]`,
        addIcons: false,
      }}
      onReachBeginning={keepArrowFocus}
      onReachEnd={keepArrowFocus}
      slidesPerView={'auto'}
      spaceBetween={50}>
      <SwiperArrow
        slot="container-start"
        id={previousId}
        type="button"
        aria-label={t('common.actions.previous')}>
        <ChevronLeftIcon aria-hidden="true" />
      </SwiperArrow>
      <SwiperArrow
        slot="container-start"
        id={nextId}
        type="button"
        data-direction="next"
        aria-label={t('common.actions.next')}
        $flipH>
        <ChevronLeftIcon aria-hidden="true" />
      </SwiperArrow>
      {children.map((child, idx) => (
        <SwiperSlide key={idx}>{child}</SwiperSlide>
      ))}
    </Swiper>
  )
}
