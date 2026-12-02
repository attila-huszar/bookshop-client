import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CmsTab } from '@/types'
import { useCmsPagination } from './useCmsPagination'
import { type TableSortOptions, useTableSort } from './useTableSort'

type Options<Row, SortColumn extends string, SearchColumn extends string> = {
  tab: CmsTab
  sorting: TableSortOptions<Row, SortColumn>
  searchColumns: readonly {
    key: SearchColumn
    getValue: (row: Row) => string | null | undefined
  }[]
  getColumnLabel: (column: SortColumn) => string
  onPageChange?: () => void
}

function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function useCmsTable<
  Row,
  SortColumn extends string,
  SearchColumn extends string,
>({
  tab,
  sorting,
  searchColumns,
  getColumnLabel,
  onPageChange,
}: Options<Row, SortColumn, SearchColumn>) {
  const { t } = useTranslation()
  const [queries, setQueries] = useState<Partial<Record<SearchColumn, string>>>(
    {},
  )
  const [sortAnnouncement, setSortAnnouncement] = useState('')
  const activeSearches = searchColumns.flatMap(({ key, getValue }) => {
    const terms = normalizeSearch(queries[key] ?? '').match(/\S+/g)

    return terms ? [{ getValue, terms }] : []
  })

  const { sort, sortBy, sortedRows } = useTableSort({
    ...sorting,
    filterRow: (row) => {
      if (sorting.filterRow && !sorting.filterRow(row)) {
        return false
      }

      return activeSearches.every(({ getValue, terms }) => {
        const searchableText = normalizeSearch(getValue(row) ?? '')

        return terms.every((term) => searchableText.includes(term))
      })
    },
  })
  const {
    currentPage,
    itemsPerPage,
    pageStart,
    onPageChange: setPage,
  } = useCmsPagination(tab, sortedRows.length)

  const changePage = (page: number) => {
    onPageChange?.()
    setPage(page)
  }

  const getSearchColumn = (column: SearchColumn) => ({
    value: queries[column] ?? '',
    onSearch: (value: string) => {
      setQueries((previous) => ({ ...previous, [column]: value }))
      changePage(1)
    },
  })

  const getSortColumn = (column: SortColumn) => {
    const label = getColumnLabel(column)

    return {
      label,
      direction: sort.column === column ? sort.direction : undefined,
      onSort: () => {
        const direction = sortBy(column)
        changePage(1)
        setSortAnnouncement(
          t('cms.sort.announcement', {
            column: label,
            direction: t(`cms.sort.${direction}`),
          }),
        )
      },
    }
  }

  return {
    changePage,
    clearSearch: () => {
      setQueries({})
      changePage(1)
    },
    currentPage,
    getSearchColumn,
    getSortColumn,
    hasSearch: activeSearches.length > 0,
    itemsPerPage,
    resultCount: sortedRows.length,
    sortAnnouncement,
    visibleRows: sortedRows.slice(pageStart, pageStart + itemsPerPage),
  }
}
