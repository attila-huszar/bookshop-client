import { type SyntheticEvent, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { IconButton } from '@/components/Button'
import { EyeIcon, XIcon } from '@/assets/svg'
import { StyledBookCoverPreview } from '../../styles'

const supportsPopover =
  typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype

export function BookCoverPreview({ imageUrl }: { imageUrl: string }) {
  const { t } = useTranslation()
  const id = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const previewRef = useRef<HTMLDialogElement>(null)
  const src = imageUrl.trim()
  const label = t('cms.bookCover')

  const closePreview = () => {
    if (supportsPopover) {
      previewRef.current?.hidePopover()
    } else {
      previewRef.current?.close()
    }

    triggerRef.current?.focus()
  }

  return (
    <>
      <IconButton
        ref={triggerRef}
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup="dialog"
        aria-controls={src ? id : undefined}
        disabled={!src}
        icon={<EyeIcon aria-hidden="true" />}
        popoverTarget={supportsPopover && src ? id : undefined}
        onClick={
          supportsPopover ? undefined : () => previewRef.current?.showModal()
        }
      />
      {src && (
        <StyledBookCoverPreview
          id={id}
          ref={previewRef}
          popover={supportsPopover ? 'auto' : undefined}
          aria-label={label}
          onCancel={(event: SyntheticEvent<HTMLDialogElement>) =>
            event.stopPropagation()
          }>
          <IconButton
            type="button"
            title={t('common.actions.close')}
            aria-label={t('common.actions.close')}
            icon={<XIcon aria-hidden="true" />}
            onClick={closePreview}
          />
          <img src={src} alt={label} loading="lazy" />
        </StyledBookCoverPreview>
      )}
    </>
  )
}
