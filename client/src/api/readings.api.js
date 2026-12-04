import api from './axios';

export async function fetchReadings(date) {
  const params = date ? { date } : undefined;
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
