import api from './axios';

export async function fetchReadings(date, { page = 1, limit = 20 } = {}) {
  const params = { page, limit, ...(date ? { date } : {}) };
  const { data } = await api.get('/readings', { params });
  return data;
}

export async function fetchReadingById(id) {
  const { data } = await api.get(`/readings/${id}`);
  return data;
}

export async function createReading(payload) {
  const { data } = await api.post('/readings', payload);
  return data;
}

export async function updateReading(id, payload) {
  const { data } = await api.put(`/readings/${id}`, payload);
  return data;
}

export async function deleteReading(id) {
  const { data } = await api.delete(`/readings/${id}`);
  return data;
}
