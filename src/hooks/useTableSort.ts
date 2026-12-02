import { useState } from 'react'

type TableSort<Column extends string> = {
  column: Column
  direction: 'ascending' | 'descending'
}

type CompareRows<Row> = (first: Row, second: Row) => number

export type TableSortOptions<Row, Column extends string> = {
  rows: readonly Row[]
  initialSort: TableSort<Column>
  compareByColumn: Record<Column, CompareRows<Row>>
  filterRow?: (row: Row) => boolean
  compareTies?: CompareRows<Row>
}

export function useTableSort<Row, Column extends string>({
  rows,
  initialSort,
  compareByColumn,
  filterRow,
  compareTies,
}: TableSortOptions<Row, Column>) {
  const [sort, setSort] = useState(initialSort)

  const sortedRows = filterRow ? rows.filter(filterRow) : rows.slice()
  const compareRows = compareByColumn[sort.column]
  const directionFactor = sort.direction === 'ascending' ? 1 : -1

  sortedRows.sort(
    (first, second) =>
      directionFactor * compareRows(first, second) ||
      (compareTies?.(first, second) ?? 0),
  )

  const sortBy = (column: Column) => {
    const direction =
      sort.column === column && sort.direction === 'ascending'
        ? 'descending'
        : 'ascending'

    setSort({ column, direction })

    return direction
  }

  return { sort, sortBy, sortedRows }
}
