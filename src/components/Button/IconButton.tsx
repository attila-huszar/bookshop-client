import { SpinnerIcon } from '@/assets/svg'
import { StyledIconButton } from './IconButton.style'
import type { IconButtonTypes } from './IconButton.types'

export function IconButton({
  onClick,
  icon,
  title,
  loading,
  ...props
}: IconButtonTypes) {
  return (
    <StyledIconButton
      onClick={onClick}
      title={title}
      {...props}
      disabled={loading === true || props.disabled}
      aria-busy={loading ?? props['aria-busy']}>
      {loading ? <SpinnerIcon aria-hidden="true" /> : icon}
    </StyledIconButton>
  )
}
