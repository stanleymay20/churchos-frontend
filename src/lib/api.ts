import axios from 'axios';
import { API_URL } from './config';

let getToken: () => Promise<string | null> = async () => null;
export const setTokenSource = (source: typeof getToken) => { getToken = source; };

export const api = axios.create({ baseURL: `${API_URL}/api/v1`, timeout: 15000 });
api.interceptors.request.use(async config => {
  const token = await getToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

export const messageFor = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (error.response?.status === 422) return 'Some of the details are missing or not valid.';
    if (!error.response) return 'The ChurchOS server could not be reached. Nothing was saved.';
  }
  return 'Something went wrong. Nothing was saved.';
};
