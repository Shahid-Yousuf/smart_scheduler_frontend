import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import slotsReducer from '../features/slots/slotsSlice';
import appointmentsReducer from '../features/appointments/appointmentsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    slots: slotsReducer,
    appointments: appointmentsReducer,
  },
});

export default store;
