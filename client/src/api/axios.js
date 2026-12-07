import axios from 'axios';
import { normalizeApiBaseUrl } from './normalizeApiBaseUrl';

const configuredApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: normalizeApiBaseUrl(configuredApiUrl),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) {
    return 'Unable to connect to the server. Check your connection and try again.';
  }

  return err.response.data?.error || fallback;
}

export default api;
