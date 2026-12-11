import api from './api.js';

export const eventService = {
  async listUpcoming(includePast = false) {
    const params = includePast ? { includePast: 'true' } : {};
    const { data } = await api.get('/events', { params });
    return data.data.events;
  },

  async searchEvents(filters = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/events/search', { params: cleanParams });
    return data.data.events;
  },

  async getEventById(id) {
    const { data } = await api.get(`/events/${id}`);
    return data.data.event;
  },

  async createEvent(payload) {
    const { data } = await api.post('/events', payload);
    return data.data.event;
  },

  async updateEvent(id, payload) {
    const { data } = await api.put(`/events/${id}`, payload);
    return data.data.event;
  },

  async deleteEvent(id) {
    const { data } = await api.delete(`/events/${id}`);
    return data.data.event;
  },

  async addSeats(id, seats) {
    const { data } = await api.post(`/events/${id}/add-seats`, { seats });
    return data.data.event;
  },
};
