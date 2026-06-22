import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import appointmentApi from '../../api/appointmentApi';

const initialState = {
  appointments: [],
  isLoading: false,
  error: null,
};

// Async Thunks
export const fetchAppointments = createAsyncThunk(
  'appointments/fetchAppointments',
  async (_, { rejectWithValue }) => {
    try {
      const data = await appointmentApi.getMyAppointments();
      return data; // returns list of appointments
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch appointments');
    }
  }
);

export const bookSlot = createAsyncThunk(
  'appointments/bookSlot',
  async (slotId, { rejectWithValue }) => {
    try {
      const data = await appointmentApi.bookAppointment(slotId);
      return data; // returns the new appointment
    } catch (error) {
      // Pass the raw error message to rejectWithValue
      return rejectWithValue(error.message || 'Booking failed');
    }
  }
);

export const cancelBooking = createAsyncThunk(
  'appointments/cancelBooking',
  async (appointmentId, { rejectWithValue }) => {
    try {
      const data = await appointmentApi.cancelAppointment(appointmentId);
      return data; // returns updated appointment
    } catch (error) {
      return rejectWithValue(error.message || 'Cancellation failed');
    }
  }
);

const appointmentsSlice = createSlice({
  name: 'appointments',
  initialState,
  reducers: {
    clearAppointmentsError: (state) => {
      state.error = null;
    },
    // Reducer for Optimistic UI updates on cancellation
    setAppointmentStatusOptimistic: (state, action) => {
      const { appointmentId, status } = action.payload;
      const appointment = state.appointments.find((a) => a._id === appointmentId);
      if (appointment) {
        appointment.status = status;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Appointments
      .addCase(fetchAppointments.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAppointments.fulfilled, (state, action) => {
        state.isLoading = false;
        state.appointments = action.payload;
      })
      .addCase(fetchAppointments.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Book Slot
      .addCase(bookSlot.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(bookSlot.fulfilled, (state, action) => {
        state.isLoading = false;
        // Append newly created appointment
        state.appointments.push(action.payload);
      })
      .addCase(bookSlot.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })

      // Cancel Booking
      .addCase(cancelBooking.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(cancelBooking.fulfilled, (state, action) => {
        state.isLoading = false;
        // Replace existing with updated cancelled appointment from backend
        const index = state.appointments.findIndex((a) => a._id === action.payload._id);
        if (index !== -1) {
          state.appointments[index] = action.payload;
        }
      })
      .addCase(cancelBooking.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { clearAppointmentsError, setAppointmentStatusOptimistic } = appointmentsSlice.actions;
export default appointmentsSlice.reducer;
