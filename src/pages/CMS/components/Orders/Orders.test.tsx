import { Provider } from 'react-redux'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ky from 'ky'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as privateApi from '@/api/authRequest'
import { bookshopApi } from '@/store/api/bookshopApi'
import { ordersApi } from '@/store/api/ordersApi'
import { setCmsCurrentPage } from '@/store/slices/cms'
import { createAppStore } from '@/store/store'
import {
  type CmsOrder,
  type CMSOutletContext,
  CmsTab,
  type EmailOutboxEntry,
} from '@/types'
import { Orders } from './Orders'

const order: CmsOrder = {
  id: 1,
  paymentId: 'pi_test',
  paymentStatus: 'succeeded',
  total: 10,
  currency: 'USD',
  items: [],
  firstName: 'Reader',
  lastName: 'One',
  email: 'reader@example.com',
  shipping: null,
  paidAt: '2026-10-07T12:00:00Z',
  createdAt: '2026-10-07T11:00:00Z',
  updatedAt: '2026-10-07T12:00:00Z',
  deletedAt: null,
}
const email: EmailOutboxEntry = {
  id: 'confirmation',
  type: 'orderConfirmation',
  recipient: 'receipt@example.com',
  notificationType: null,
  failureReason: null,
  paymentId: 'pi_test',
  status: 'sent',
  queueAttempts: 1,
  deliveryAttempts: 1,
  createdAt: order.createdAt,
  processedAt: order.paidAt,
  deliveryUpdatedAt: order.paidAt,
  nextAttemptAt: null,
  lastError: null,
}
let store: ReturnType<typeof createAppStore>
let emailStatus: EmailOutboxEntry['status']
let cmsOrders: CmsOrder[]
const context: CMSOutletContext = {
  showDeletedOrders: false,
  showDeletedUsers: false,
  selectedItems: { orders: [], books: [], authors: [], users: [] },
  setSelectedItems: vi.fn(),
  setIsDialogOpen: vi.fn(),
  setIsEditing: vi.fn(),
  setEditedItem: vi.fn(),
}

beforeEach(async () => {
  store = createAppStore()
  emailStatus = 'sent'
  cmsOrders = [
    order,
    {
      ...order,
      id: 2,
      paymentId: 'pi_test_extra',
      firstName: 'Ágnes',
      lastName: 'Nagy',
      email: 'agnes@example.com',
      total: 2,
    },
    {
      ...order,
      id: 3,
      paymentId: null,
      paidAt: null,
      paymentStatus: 'processing',
      createdAt: '2026-10-08T11:00:00Z',
      total: 20,
    },
    {
      ...order,
      id: 4,
      paymentId: 'pi_deleted',
      deletedAt: '2026-10-08T12:00:00Z',
    },
  ]
  await store.dispatch(
    ordersApi.util.upsertQueryData('cmsOrders', undefined, cmsOrders),
  )
  vi.spyOn(privateApi, 'authRequest').mockImplementation((url, options) => {
    if (url === 'cms/orders') {
      return ky.get('https://bookshop.test/mock', {
        retry: 0,
        fetch: () => Promise.resolve(Response.json(cmsOrders)),
      })
    }

    const paymentId = (options?.searchParams as { paymentId: string }).paymentId
    const entry =
      paymentId === 'pi_test'
        ? { ...email, status: emailStatus }
        : {
            ...email,
            id: 'other-confirmation',
            paymentId,
            recipient: 'other-receipt@example.com',
          }

    return ky.get('https://bookshop.test/mock', {
      retry: 0,
      fetch: () =>
        Promise.resolve(
          new Response(
            JSON.stringify({ entries: [entry], total: 1, page: 1, limit: 25 }),
            { headers: { 'content-type': 'application/json' } },
          ),
        ),
    })
  })
})

afterEach(() => {
  act(() => {
    store.dispatch(bookshopApi.util.resetApiState())
  })
  vi.restoreAllMocks()
})

const renderOrders = (showDeletedOrders = false) =>
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/cms/orders']}>
        <Routes>
          <Route
            path="/cms/orders"
            element={<Outlet context={{ ...context, showDeletedOrders }} />}>
            <Route index element={<Orders />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  )

const visibleOrderIds = () =>
  screen
    .getAllByRole('checkbox', { name: /^Select order #/ })
    .map((checkbox) =>
      Number(checkbox.getAttribute('aria-label')?.split('#')[1]),
    )

async function openColumnControl(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) {
  await user.click(screen.getByRole('button', { name }))

  return screen.getByRole('dialog', { name })
}

describe('CMS order sorting', () => {
  it('sorts from the headers and announces the active order', async () => {
    const user = userEvent.setup()
    renderOrders()

    const createdAt = screen.getByRole('columnheader', { name: 'Created At' })
    const id = screen.getByRole('columnheader', { name: 'ID' })
    const total = screen.getByRole('columnheader', { name: 'Total' })
    const paymentStatus = screen.getByRole('columnheader', {
      name: 'Payment Status',
    })
    const totalButton = within(total).getByRole('button', { name: 'Total' })

    expect(visibleOrderIds()).toEqual([3, 2, 1])
    expect(createdAt).toHaveAttribute('aria-sort', 'descending')
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    totalButton.focus()
    await user.keyboard('{Enter}')
    expect(visibleOrderIds()).toEqual([2, 1, 3])
    expect(total).toHaveAttribute('aria-sort', 'ascending')
    expect(createdAt).not.toHaveAttribute('aria-sort')
    expect(totalButton).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Sorted by Total, ascending.',
    )

    await user.keyboard(' ')
    expect(visibleOrderIds()).toEqual([3, 1, 2])
    expect(total).toHaveAttribute('aria-sort', 'descending')

    expect(paymentStatus).not.toHaveAttribute('aria-sort')
    expect(
      within(paymentStatus).getByRole('button', {
        name: 'Filter Payment Status',
      }),
    ).toBeInTheDocument()
    await user.click(within(id).getByRole('button'))
    expect(visibleOrderIds()).toEqual([1, 2, 3])
    expect(id).toHaveAttribute('aria-sort', 'ascending')
    expect(total).not.toHaveAttribute('aria-sort')

    await user.click(within(id).getByRole('button'))
    expect(visibleOrderIds()).toEqual([3, 2, 1])
    expect(id).toHaveAttribute('aria-sort', 'descending')

    await user.click(within(createdAt).getByRole('button'))
    expect(visibleOrderIds()).toEqual([2, 1, 3])
    expect(createdAt).toHaveAttribute('aria-sort', 'ascending')
  })

  it('sorts and searches across pages without changing cached orders', async () => {
    const user = userEvent.setup()
    cmsOrders = Array.from({ length: 12 }, (_, index) => ({
      ...order,
      id: index + 1,
      total: index + 1,
      email: `reader${index + 1}@example.com`,
    }))
    await store.dispatch(
      ordersApi.util.upsertQueryData('cmsOrders', undefined, cmsOrders),
    )
    store.dispatch(setCmsCurrentPage({ tab: CmsTab.Orders, page: 2 }))
    renderOrders()

    expect(visibleOrderIds()).toEqual([2, 1])
    await user.click(screen.getByRole('button', { name: 'Total' }))
    expect(visibleOrderIds()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(store.getState().cms.currentPages[CmsTab.Orders]).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Total' }))
    expect(visibleOrderIds()).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3])
    expect(
      ordersApi.endpoints.cmsOrders.select()(store.getState()).data,
    ).toEqual(cmsOrders)

    act(() => {
      store.dispatch(setCmsCurrentPage({ tab: CmsTab.Orders, page: 2 }))
    })
    const email = await openColumnControl(user, 'Search Email')
    const search = within(email).getByRole('searchbox', {
      name: 'Search Email',
    })
    await user.type(search, 'READER12@EXAMPLE.COM')
    expect(visibleOrderIds()).toEqual([12])
    expect(store.getState().cms.currentPages[CmsTab.Orders]).toBe(1)
  })
})

describe('CMS order filters', () => {
  it('combines selected payment statuses and searches the chosen columns', async () => {
    const user = userEvent.setup()
    renderOrders()

    const statuses = await openColumnControl(user, 'Filter Payment Status')
    const succeeded = within(statuses).getByRole('checkbox', {
      name: 'Succeeded',
    })
    const processing = within(statuses).getByRole('checkbox', {
      name: 'Processing',
    })
    const clearAll = within(statuses).getByRole('button', {
      name: 'Clear all filters',
    })
    expect(clearAll).toBeDisabled()

    await user.click(succeeded)
    expect(visibleOrderIds()).toEqual([2, 1])
    await user.click(processing)
    expect(visibleOrderIds()).toEqual([3, 2, 1])
    expect(succeeded).toBeChecked()
    expect(processing).toBeChecked()
    await user.click(within(statuses).getByRole('button', { name: 'Close' }))
    expect(
      screen.getByRole('button', { name: 'Filter Payment Status' }),
    ).toHaveFocus()

    const name = await openColumnControl(user, 'Search Name')
    await user.type(within(name).getByRole('searchbox'), 'NAGY AGNES')
    expect(visibleOrderIds()).toEqual([2])
    await user.keyboard('{Escape}')
    expect(name).not.toBeVisible()
    expect(visibleOrderIds()).toEqual([2])
    expect(screen.getByRole('button', { name: 'Search Name' })).toHaveFocus()

    const paymentId = await openColumnControl(user, 'Search Payment ID')
    await user.type(within(paymentId).getByRole('searchbox'), 'PI_TEST_EXTRA')
    expect(visibleOrderIds()).toEqual([2])
    await user.click(within(paymentId).getByRole('button', { name: 'Close' }))

    const email = await openColumnControl(user, 'Search Email')
    const emailSearch = within(email).getByRole('searchbox')
    await user.type(emailSearch, 'PI_TEST_EXTRA')
    expect(
      screen.getByText('No orders match your filters.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeDisabled()
    await user.click(within(email).getByRole('button', { name: 'Clear' }))
    expect(visibleOrderIds()).toEqual([2])
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeEnabled()
    expect(emailSearch).toHaveValue('')
    expect(emailSearch).toHaveFocus()
    expect(
      within(email).queryByRole('button', { name: 'Clear' }),
    ).not.toBeInTheDocument()

    await user.type(emailSearch, 'PI_TEST_EXTRA')
    await user.keyboard('{Escape}')
    const statusTrigger = screen.getByRole('button', {
      name: 'Filter Payment Status',
    })
    await user.click(statusTrigger)
    await user.click(clearAll)

    expect(visibleOrderIds()).toEqual([3, 2, 1])
    expect(statuses).not.toBeVisible()
    expect(statusTrigger).toHaveFocus()

    await user.click(statusTrigger)
    expect(succeeded).not.toBeChecked()
    expect(processing).not.toBeChecked()
    expect(clearAll).toBeDisabled()
  })
})

describe('CMS order email history', () => {
  it.each([false, true])(
    'filters the shared order cache for deleted view %s',
    (showDeletedOrders) => {
      renderOrders(showDeletedOrders)
      expect(
        screen.getByRole('checkbox', {
          name: `Select order #${showDeletedOrders ? 4 : 1}`,
        }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('checkbox', {
          name: `Select order #${showDeletedOrders ? 1 : 4}`,
        }),
      ).not.toBeInTheDocument()
    },
  )

  it('fetches email history only when expanded, without opening the order editor', async () => {
    const user = userEvent.setup()
    renderOrders()
    expect(privateApi.authRequest).not.toHaveBeenCalledWith(
      'cms/email-outbox',
      expect.anything(),
    )
    const button = screen.getByRole('button', {
      name: 'Show emails for order #1',
    })

    await user.click(button)
    const history = screen.getByRole('region', {
      name: 'Emails for payment pi_test',
    })

    expect(
      await within(history).findByText('receipt@example.com'),
    ).toBeInTheDocument()
    expect(
      within(history).getByText('Sent', { selector: 'span' }),
    ).toBeInTheDocument()
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(privateApi.authRequest).toHaveBeenCalledWith(
      'cms/email-outbox',
      expect.objectContaining({
        searchParams: { paymentId: 'pi_test', page: 1, limit: 25 },
      }),
    )
    expect(context.setIsDialogOpen).not.toHaveBeenCalled()
    expect(context.setSelectedItems).not.toHaveBeenCalled()
    expect(context.setEditedItem).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('button', { name: 'Show emails for order #3' }),
    ).not.toBeInTheDocument()
    expect(
      within(history).queryByRole('option', { name: 'Verification' }),
    ).not.toBeInTheDocument()
    expect(
      within(history).queryByRole('option', { name: 'Password reset' }),
    ).not.toBeInTheDocument()
  })

  it('switches to another order without mixing similar payment IDs or history', async () => {
    const user = userEvent.setup()
    renderOrders()
    await user.click(
      screen.getByRole('button', { name: 'Show emails for order #1' }),
    )
    await screen.findByText('receipt@example.com')
    await user.click(
      screen.getByRole('button', { name: 'Show emails for order #2' }),
    )

    expect(
      await screen.findByText('other-receipt@example.com'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Emails for payment pi_test' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('receipt@example.com')).not.toBeInTheDocument()
    expect(privateApi.authRequest).toHaveBeenLastCalledWith(
      'cms/email-outbox',
      expect.objectContaining({
        searchParams: { paymentId: 'pi_test_extra', page: 1, limit: 25 },
      }),
    )
  })

  it('refreshes the history on reopening and leaves order selection working', async () => {
    const user = userEvent.setup()
    renderOrders()
    await user.click(
      screen.getByRole('button', { name: 'Show emails for order #1' }),
    )
    await screen.findByText('receipt@example.com')
    await user.click(
      screen.getByRole('button', { name: 'Hide emails for order #1' }),
    )
    emailStatus = 'failed'
    await user.click(
      screen.getByRole('button', { name: 'Show emails for order #1' }),
    )
    const history = screen.getByRole('region', {
      name: 'Emails for payment pi_test',
    })

    await waitFor(() =>
      expect(
        within(history).getByText('Failed', { selector: 'span' }),
      ).toBeInTheDocument(),
    )
    expect(privateApi.authRequest).toHaveBeenCalledTimes(3)
    await user.click(screen.getByRole('checkbox', { name: 'Select order #1' }))
    expect(context.setSelectedItems).toHaveBeenCalled()
    expect(context.setIsDialogOpen).not.toHaveBeenCalled()
  })
})
