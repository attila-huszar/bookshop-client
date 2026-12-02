import { SpinnerIcon } from '@/assets/svg'
import { StyledButton } from './Button.style'
import type { ButtonTypes } from './Button.types'

export function Button({
  onClick,
  children,
  title,
  $color = 'primary',
  $icon,
  $iconPos = 'left',
  loading,
  ...props
}: ButtonTypes) {
  const iconPosition = loading ? 'left' : $iconPos
  const icon = loading ? <SpinnerIcon aria-hidden="true" /> : $icon
  const iconElement = icon ? (
    <span role="img" aria-hidden={loading}>
      {icon}
    </span>
  ) : null

  return (
    <StyledButton
      onClick={onClick}
      title={title}
      $color={$color}
      {...props}
      disabled={loading === true || props.disabled}
      aria-busy={loading ?? props['aria-busy']}>
      {iconPosition === 'left' && iconElement}
      {children}
      {iconPosition === 'right' && iconElement}
    </StyledButton>
  )
}
