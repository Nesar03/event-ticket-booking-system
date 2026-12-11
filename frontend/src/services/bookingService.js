import api from './api.js';

export const bookingService = {
  async bookTickets(eventId, tickets) {
    const { data } = await api.post(`/events/${eventId}/book`, { tickets });
    return data.data;
  },

  async getMyBookings() {
    const { data } = await api.get('/bookings/me');
    return data.data.bookings;
  },

  async cancelBooking(bookingId) {
    const { data } = await api.post(`/bookings/${bookingId}/cancel`);
    return data.data;
  },
};
