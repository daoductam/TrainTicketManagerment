import api from '../lib/axios';

export const bookingAPI = {
  getByOrder: async (orderId) => (await api.get(`/bookings/order/${orderId}`)).data,
  getQr: async (bookingId) => (await api.get(`/bookings/${bookingId}/qr`)).data,
};
