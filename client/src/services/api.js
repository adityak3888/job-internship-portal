import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

export const TOKEN_KEY = 'portal_token';

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentToken = error.config?.headers?.Authorization;
    const status = error.response?.status;
    const suspended = status === 403 && /suspended/i.test(error.response?.data?.message || '');
    if (sentToken && (status === 401 || suspended)) window.dispatchEvent(new Event('auth:expired'));
    return Promise.reject(error);
  }
);

export const errorMessage = (error) =>
  error.response?.data?.message || 'Could not reach the server. Check your connection and try again.';

export default api;
