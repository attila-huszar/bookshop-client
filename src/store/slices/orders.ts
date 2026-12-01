import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { clampPageToResults } from '@/helpers/pagination'
import { paginationDefaults } from '@/constants/pagination'
import { bookshopApi } from '../api/bookshopApi'
import { ordersApi } from '../api/ordersApi'

const initialState = {
  currentPage: 1,
  itemsPerPage: paginationDefaults.orderItemsPerPage,
}

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    setOrdersCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload
    },
  },
  extraReducers: (builder) => {
    builder.addCase(bookshopApi.util.resetApiState, () => initialState)
    builder.addMatcher(
      ordersApi.endpoints.userOrders.matchFulfilled,
      (state, action) => {
        state.currentPage = clampPageToResults(
          state.currentPage,
          action.payload.length,
          state.itemsPerPage,
        )
      },
    )
  },
})

export const ordersReducer = ordersSlice.reducer
export const { setOrdersCurrentPage } = ordersSlice.actions
