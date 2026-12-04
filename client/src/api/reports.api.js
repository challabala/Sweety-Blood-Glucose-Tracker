import api from './axios';

export async function fetchReports(date) {
  const params = date ? { date } : undefined;
  const { data } = await api.get('/reports', { params });
  return data;
}
