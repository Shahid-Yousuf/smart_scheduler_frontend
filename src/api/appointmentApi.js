import axiosInstance from './axiosInstance';

const appointmentApi = {
  getMyAppointments: async () => {
    const response = await axiosInstance.get('/appointments/my');
    return response.data.data;
  },

  bookAppointment: async (slotId) => {
    const response = await axiosInstance.post('/appointments/book', { slotId });
    return response.data.data;
  },

  cancelAppointment: async (appointmentId) => {
    const response = await axiosInstance.post(`/appointments/cancel/${appointmentId}`);
    return response.data.data;
  },
};

export default appointmentApi;
