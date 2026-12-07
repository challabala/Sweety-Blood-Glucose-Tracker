import api from './axios';

export async function fetchReports(date) {
  const params = date ? { date } : undefined;
  const { data } = await api.get('/reports', { params });
  return data;
}

export async function fetchMonthlyTrend(month) {
  const { data } = await api.get('/reports/monthly-trend', { params: { month } });
  return data;
}
