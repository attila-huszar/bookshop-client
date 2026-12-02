import {
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type SVGProps,
  useId,
  useRef,
} from 'react'
import { useTranslation } from 'react-i18next'
import { Button, IconButton } from '@/components/Button'
import {
  FilterCircleXmarkIcon,
  FilterIcon,
  SearchIcon,
  SortDownIcon,
  SortIcon,
  SortUpIcon,
  XIcon,
  XMarkIcon,
} from '@/assets/svg'
import {
  FilterCheckboxLabel,
  FilterColumnHeading,
  FilterPopover,
  FilterPopoverActions,
  SortableColumn,
  TableColumnSearchField,
  TableColumnSearchInput,
} from '../styles/CMS.style'

const sortIcons = {
  ascending: SortUpIcon,
  descending: SortDownIcon,
}

export function CmsSortableHeader({
  label,
  direction,
  onSort,
}: {
  label: string
  direction: keyof typeof sortIcons | undefined
  onSort: () => void
}) {
  const Icon = direction ? sortIcons[direction] : SortIcon

  return (
    <SortableColumn scope="col" aria-sort={direction}>
      <button type="button" onClick={onSort}>
        {label}
        <Icon aria-hidden="true" />
      </button>
    </SortableColumn>
  )
}

const supportsPopover =
  typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype

type ClearFiltersAction = {
  disabled: boolean
  onClear: () => void
}

function CmsFilterHeader({
  label,
  actionLabel,
  active,
  icon,
  compact,
  clearFilters,
  children,
}: {
  label: string
  actionLabel: string
  active: boolean
  icon: ReactElement<SVGProps<SVGSVGElement>>
  compact?: boolean
  clearFilters?: ClearFiltersAction
  children: ReactNode
}) {
  const { t } = useTranslation()
  const panelId = useId()
  const labelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDialogElement>(null)
  const closeLabel = t('common.actions.close')

  const closePanel = () => {
    if (supportsPopover) {
      panelRef.current?.hidePopover()
    } else {
      panelRef.current?.close()
    }

    triggerRef.current?.focus()
  }

  return (
    <th scope="col" aria-labelledby={labelId}>
      <FilterColumnHeading>
        <span id={labelId}>{label}</span>
        <IconButton
          ref={triggerRef}
          type="button"
          title={actionLabel}
          aria-label={actionLabel}
          aria-haspopup="dialog"
          aria-controls={panelId}
          data-active={active ? '' : undefined}
          popoverTarget={supportsPopover ? panelId : undefined}
          onClick={
            supportsPopover ? undefined : () => panelRef.current?.showModal()
          }
          icon={icon}
          $size="sm"
        />
      </FilterColumnHeading>
      <FilterPopover
        ref={panelRef}
        id={panelId}
        $compact={compact}
        popover={supportsPopover ? 'auto' : undefined}
        aria-label={actionLabel}
        onKeyDown={(event: KeyboardEvent<HTMLDialogElement>) => {
          // A native search input can consume Escape and clear its value.
          if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
            event.preventDefault()
            closePanel()
          }
        }}>
        {children}
        {clearFilters && (
          <FilterPopoverActions>
            <Button
              type="button"
              $size="xs"
              $textSize="sm"
              $color="neutral"
              $inverted
              $icon={<FilterCircleXmarkIcon aria-hidden="true" />}
              disabled={clearFilters.disabled}
              onClick={() => {
                clearFilters.onClear()
                closePanel()
              }}>
              {t('common.actions.clearAllFilters')}
            </Button>
          </FilterPopoverActions>
        )}
        <IconButton
          type="button"
          title={closeLabel}
          aria-label={closeLabel}
          icon={<XIcon aria-hidden="true" />}
          $size="sm"
          onClick={closePanel}
        />
      </FilterPopover>
    </th>
  )
}

export function CmsSearchHeader({
  label,
  value,
  onSearch,
}: {
  label: string
  value: string
  onSearch: (value: string) => void
}) {
  const { t } = useTranslation()
  const inputId = useId()
  const searchRef = useRef<HTMLInputElement>(null)
  const actionLabel = t('cms.searchColumn', { column: label })
  const clearLabel = t('common.actions.clear')

  return (
    <CmsFilterHeader
      label={label}
      actionLabel={actionLabel}
      active={Boolean(value.trim())}
      icon={<SearchIcon aria-hidden="true" />}>
      <label htmlFor={inputId}>{actionLabel}</label>
      <TableColumnSearchField>
        <TableColumnSearchInput
          ref={searchRef}
          id={inputId}
          type="search"
          value={value}
          onChange={(event) => onSearch(event.currentTarget.value)}
        />
        {value && (
          <IconButton
            type="button"
            title={clearLabel}
            aria-label={clearLabel}
            icon={<XMarkIcon aria-hidden="true" />}
            $size="xs"
            onClick={() => {
              onSearch('')
              searchRef.current?.focus()
            }}
          />
        )}
      </TableColumnSearchField>
    </CmsFilterHeader>
  )
}

export function CmsMultiSelectHeader<Value extends string>({
  label,
  options,
  selectedValues,
  onToggle,
  clearFilters,
}: {
  label: string
  options: readonly { value: Value; label: string }[]
  selectedValues: readonly Value[]
  onToggle: (value: Value) => void
  clearFilters?: ClearFiltersAction
}) {
  const { t } = useTranslation()
  const actionLabel = t('cms.filterColumn', { column: label })

  return (
    <CmsFilterHeader
      label={label}
      actionLabel={actionLabel}
      active={selectedValues.length > 0}
      compact
      clearFilters={clearFilters}
      icon={<FilterIcon aria-hidden="true" />}>
      <fieldset>
        <legend>{label}</legend>
        {options.map((option) => (
          <FilterCheckboxLabel key={option.value}>
            <input
              type="checkbox"
              checked={selectedValues.includes(option.value)}
              onChange={() => onToggle(option.value)}
            />
            {option.label}
          </FilterCheckboxLabel>
        ))}
      </fieldset>
    </CmsFilterHeader>
  )
}
