import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCmsTable } from '@/hooks/useCmsTable'
import { getPaymentStatusLabel } from '@/helpers/paymentStatus'
import { paymentIntentStatuses } from '@/constants/payment'
import { type CmsOrder, CmsTab, type PaymentIntentStatus } from '@/types'

const sortColumnLabels = {
  id: 'common.fields.id',
  total: 'common.fields.total',
  createdAt: 'common.fields.createdAt',
} as const

const searchColumns = [
  { key: 'paymentId', getValue: (order: CmsOrder) => order.paymentId },
  {
    key: 'name',
    getValue: (order: CmsOrder) => [order.firstName, order.lastName].join(' '),
  },
  { key: 'email', getValue: (order: CmsOrder) => order.email },
] as const

function compareCreatedAt(a: CmsOrder, b: CmsOrder) {
  return Date.parse(a.createdAt) - Date.parse(b.createdAt)
}

export function useOrdersTable(
  orders: readonly CmsOrder[],
  showDeletedOrders: boolean,
  onPageChange: () => void,
) {
  const { t } = useTranslation()
  const [selectedStatuses, setSelectedStatuses] = useState<
    PaymentIntentStatus[]
  >([])
  const table = useCmsTable<
    CmsOrder,
    keyof typeof sortColumnLabels,
    (typeof searchColumns)[number]['key']
  >({
    tab: CmsTab.Orders,
    sorting: {
      rows: orders,
      initialSort: { column: 'createdAt', direction: 'descending' },
      filterRow: (order) =>
        Boolean(order.deletedAt) === showDeletedOrders &&
        (selectedStatuses.length === 0 ||
          selectedStatuses.includes(order.paymentStatus)),
      compareByColumn: {
        id: (a, b) => a.id - b.id,
        createdAt: compareCreatedAt,
        total: (a, b) => a.total - b.total,
      },
      compareTies: (a, b) => compareCreatedAt(b, a) || b.id - a.id,
    },
    searchColumns,
    getColumnLabel: (column) => t(sortColumnLabels[column]),
    onPageChange,
  })
  const hasFilters = selectedStatuses.length > 0 || table.hasSearch

  return {
    ...table,
    hasFilters,
    paymentStatusFilter: {
      clearFilters: {
        disabled: !hasFilters,
        onClear: () => {
          setSelectedStatuses([])
          table.clearSearch()
        },
      },
      options: paymentIntentStatuses.map((status) => ({
        value: status,
        label: getPaymentStatusLabel(status),
      })),
      selectedValues: selectedStatuses,
      onToggle: (status: PaymentIntentStatus) => {
        setSelectedStatuses((previous) =>
          previous.includes(status)
            ? previous.filter((item) => item !== status)
            : [...previous, status],
        )
        table.changePage(1)
      },
    },
  }
}
