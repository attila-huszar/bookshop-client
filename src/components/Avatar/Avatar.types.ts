import type { ComponentPropsWithRef } from 'react'

export type AvatarTypes = ComponentPropsWithRef<'button'> & {
  imgUrl?: string
  $size?: number
  $hoverControls?: boolean
}
