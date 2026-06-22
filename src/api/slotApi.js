import axiosInstance from './axiosInstance';

const slotApi = {
  getSlots: async (params) => {
    // Format parameters dynamically
    const cleanParams = {};
    if (params.page) cleanParams.page = params.page;
    if (params.limit) cleanParams.limit = params.limit;
    if (params.status) cleanParams.status = params.status;
    if (params.startDate) cleanParams.startDate = params.startDate;
    if (params.endDate) cleanParams.endDate = params.endDate;

    const response = await axiosInstance.get('/slots', { params: cleanParams });
    return response.data.data;
  },
};

export default slotApi;
