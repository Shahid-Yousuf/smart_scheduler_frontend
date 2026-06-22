import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import slotApi from '../../api/slotApi';

const initialState = {
  slots: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
  isLoading: false,
  error: null,
};

// Async Thunk for loading slots
export const fetchSlots = createAsyncThunk(
  'slots/fetchSlots',
  async (filters, { rejectWithValue }) => {
    try {
      const data = await slotApi.getSlots(filters);
      return data; // returns { slots, total, page, limit, totalPages }
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to load slots');
    }
  }
);

const slotsSlice = createSlice({
  name: 'slots',
  initialState,
  reducers: {
    // Reducer for Optimistic UI updates on booking/cancellation release
    setSlotStatusOptimistic: (state, action) => {
      const { slotId, status } = action.payload;
      const slot = state.slots.find((s) => s._id === slotId);
      if (slot) {
        slot.status = status;
      }
    },
    clearSlotsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSlots.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchSlots.fulfilled, (state, action) => {
        state.isLoading = false;
        state.slots = action.payload.slots;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.limit = action.payload.limit;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(fetchSlots.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { setSlotStatusOptimistic, clearSlotsError } = slotsSlice.actions;
export default slotsSlice.reducer;
