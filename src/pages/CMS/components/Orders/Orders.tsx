import { Fragment, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useOutletContext } from 'react-router'
import { useCmsOrdersQuery } from '@/store/api/ordersApi'
import { Alert } from '@/components/Alert'
import { IconButton } from '@/components/Button'
import { Loading } from '@/components/Loading'
import { Pagination } from '@/components/Pagination'
import { useCmsPagination } from '@/hooks/useCmsPagination'
import { useTableSort } from '@/hooks/useTableSort'
import { formatPaymentStatus, getPaymentStatusLabel } from '@/helpers/checkout'
import { formatDate, getPaidAtStatus } from '@/helpers/formatDate'
import { type CmsOrder, type CMSOutletContext, CmsTab } from '@/types'
import { EditIcon, EnvelopeIcon } from '@/assets/svg'
import { LoadingContainer, TableActions } from '../../styles/CMS.style'
import { OrderEmails } from './OrderEmails'
import { OrderSortStatus, OrdersTable } from './Orders.style'

const sortColumnLabels = {
  paymentStatus: 'common.fields.paymentStatus',
  total: 'common.fields.total',
  createdAt: 'common.fields.createdAt',
} as const

type SortColumn = keyof typeof sortColumnLabels

function compareCreatedAt(a: CmsOrder, b: CmsOrder) {
  return Date.parse(a.createdAt) - Date.parse(b.createdAt)
}

export const Orders = () => {
  const { t, i18n } = useTranslation()
  const captionId = useId()
  const resultsRef = useRef<HTMLDivElement>(null)

  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null)
  const [sortAnnouncement, setSortAnnouncement] = useState('')
  const {
    data: allOrders = [],
    isLoading: ordersLoading,
    error: ordersError,
  } = useCmsOrdersQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  })
  const {
    showDeletedOrders,
    selectedItems,
    setSelectedItems,
    setIsDialogOpen,
    setIsEditing,
    setEditedItem,
  } = useOutletContext<CMSOutletContext>()
  const collator = new Intl.Collator(i18n.resolvedLanguage, {
    numeric: true,
    sensitivity: 'base',
  })
  const {
    sort,
    sortBy,
    sortedRows: orders,
  } = useTableSort<CmsOrder, SortColumn>({
    rows: allOrders,
    initialSort: { column: 'createdAt', direction: 'descending' },
    filterRow: (order) => Boolean(order.deletedAt) === showDeletedOrders,
    compareByColumn: {
      createdAt: compareCreatedAt,
      total: (a, b) => a.total - b.total,
      paymentStatus: (a, b) =>
        collator.compare(
          getPaymentStatusLabel(a.paymentStatus),
          getPaymentStatusLabel(b.paymentStatus),
        ),
    },
    compareTies: (a, b) => compareCreatedAt(b, a) || b.id - a.id,
  })
  const { currentPage, itemsPerPage, pageStart, onPageChange } =
    useCmsPagination(CmsTab.Orders, orders.length)

  if (ordersLoading) {
    return (
      <LoadingContainer>
        <Loading message={t('cms.ordersLoading')} />
      </LoadingContainer>
    )
  }

  if (ordersError) {
    return <Alert message={t('cms.ordersError')} error={ordersError} />
  }

  if (orders.length === 0) {
    return (
      <Alert
        type="info"
        message={
          showDeletedOrders ? t('cms.ordersRemovedEmpty') : t('cms.ordersEmpty')
        }
      />
    )
  }

  const visibleOrders = orders.slice(pageStart, pageStart + itemsPerPage)
  const allSelected = visibleOrders.every((order) =>
    selectedItems.orders.includes(order.id),
  )

  const changePage = (page: number) => {
    setExpandedOrderId(null)
    onPageChange(page)
  }

  const changeSort = (column: SortColumn) => {
    const direction = sortBy(column)

    changePage(1)
    setSortAnnouncement(
      t('cms.sort.announcement', {
        column: t(sortColumnLabels[column]),
        direction: t(`cms.sort.${direction}`),
      }),
    )
  }

  const sortHeader = (column: SortColumn) => (
    <th
      scope="col"
      className="sortable"
      aria-sort={sort.column === column ? sort.direction : undefined}>
      <button type="button" onClick={() => changeSort(column)}>
        {t(sortColumnLabels[column])}
        <span aria-hidden="true" />
      </button>
    </th>
  )

  return (
    <>
      <OrderSortStatus role="status">{sortAnnouncement}</OrderSortStatus>
      <OrdersTable ref={resultsRef} aria-labelledby={captionId}>
        <table>
          <caption id={captionId}>
            {t('cms.entities.order', { count: 2 })}
          </caption>
          <thead>
            <tr>
              <th scope="col">
                <input
                  type="checkbox"
                  aria-label={t('common.selectAll')}
                  checked={allSelected}
                  onChange={() =>
                    allSelected
                      ? setSelectedItems({
                          ...selectedItems,
                          orders: [],
                        })
                      : setSelectedItems({
                          ...selectedItems,
                          orders: visibleOrders.map((order) => order.id),
                        })
                  }
                />
              </th>
              <th scope="col">{t('common.fields.id')}</th>
              <th scope="col">{t('common.fields.paymentId')}</th>
              {sortHeader('paymentStatus')}
              <th scope="col">{t('common.fields.name')}</th>
              <th scope="col">{t('common.fields.email')}</th>
              {sortHeader('total')}
              {sortHeader('createdAt')}
              <th scope="col">{t('common.fields.paidAt')}</th>
              <th scope="col" className="actions">
                {t('common.fields.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleOrders.map((order) => {
              return (
                <Fragment key={order.id}>
                  <tr
                    onClick={() => {
                      setIsEditing(false)
                      setEditedItem(order)
                      setIsDialogOpen(true)
                    }}
                    className={
                      selectedItems.orders.includes(order.id) ? 'selected' : ''
                    }>
                    <td
                      style={{ textAlign: 'center' }}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedItems((prev) => ({
                          ...prev,
                          orders: prev.orders.includes(order.id)
                            ? prev.orders.filter((id) => id !== order.id)
                            : [...prev.orders, order.id],
                        }))
                      }}>
                      <input
                        type="checkbox"
                        aria-label={t('cms.selectRecord', {
                          entity: t('common.fields.order').toLocaleLowerCase(),
                          id: order.id,
                        })}
                        checked={selectedItems.orders.includes(order.id)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => {
                          setSelectedItems((prev) => ({
                            ...prev,
                            orders: prev.orders.includes(order.id)
                              ? prev.orders.filter((id) => id !== order.id)
                              : [...prev.orders, order.id],
                          }))
                        }}
                      />
                    </td>
                    <td>{order.id}</td>
                    <td>
                      <p style={{ width: 96, wordWrap: 'break-word' }}>
                        {order.paymentId ?? t('orders.draft')}
                      </p>
                    </td>
                    <td>{formatPaymentStatus(order.paymentStatus)}</td>
                    <td>
                      {[order.firstName, order.lastName]
                        .filter(Boolean)
                        .join(' ')}
                    </td>
                    <td>{order.email}</td>
                    <td>{order.total}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>{getPaidAtStatus(order)}</td>
                    <td className="actions">
                      <TableActions>
                        <IconButton
                          type="button"
                          title={t('cms.edit', {
                            entity: t(
                              'common.fields.order',
                            ).toLocaleLowerCase(),
                          })}
                          aria-label={t('cms.editRecord', {
                            entity: t(
                              'common.fields.order',
                            ).toLocaleLowerCase(),
                            id: order.id,
                          })}
                          disabled={!order.paymentId}
                          onClick={(e) => {
                            e.stopPropagation()
                            setIsEditing(true)
                            setIsDialogOpen(true)
                            setEditedItem(order)
                          }}
                          icon={<EditIcon aria-hidden="true" />}
                          $size="sm"
                        />
                        {order.paymentId && (
                          <IconButton
                            type="button"
                            $size="sm"
                            icon={<EnvelopeIcon aria-hidden="true" />}
                            title={t(
                              expandedOrderId === order.id
                                ? 'cms.hideEmails'
                                : 'cms.showEmails',
                            )}
                            aria-label={t('cms.orderEmails', {
                              action: t(
                                expandedOrderId === order.id
                                  ? 'cms.hideEmails'
                                  : 'cms.showEmails',
                              ),
                              id: order.id,
                            })}
                            aria-expanded={expandedOrderId === order.id}
                            aria-controls={`order-${order.id}-emails`}
                            onClick={(event) => {
                              event.stopPropagation()
                              setExpandedOrderId(
                                expandedOrderId === order.id ? null : order.id,
                              )
                            }}
                          />
                        )}
                      </TableActions>
                    </td>
                  </tr>
                  {expandedOrderId === order.id && order.paymentId && (
                    <tr
                      className="email-history"
                      id={`order-${order.id}-emails`}>
                      <td colSpan={10} className="email-history-cell">
                        <h3>{t('cms.emailsForOrder', { id: order.id })}</h3>
                        <OrderEmails paymentId={order.paymentId} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </OrdersTable>
      <Pagination
        total={orders.length}
        currentPage={currentPage}
        itemsPerPage={itemsPerPage}
        resultsRef={resultsRef}
        onPageChange={changePage}
      />
    </>
  )
}
