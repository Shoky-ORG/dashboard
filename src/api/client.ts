import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ApiResponse } from '@/types/api';

const DEFAULT_API_BASE_URL = import.meta.env.PROD
  ? 'https://v1.apishoky.tech/api/v1'
  : '/api/v1';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const pendingRefresh = new Map<string, Promise<string>>();

async function refreshAccessToken(refreshToken: string) {
  const { data } = await axios.post<ApiResponse<{accessToken: string}>>(
    API_BASE_URL + '/auth/refresh-token', {refreshToken}, {timeout: 20000}
  );
  if (localStorage.getItem('shoky_refresh_token') !== refreshToken) throw new Error('Session changed.');
  if (!data.data?.accessToken) throw new Error('The server did not return an access token.');
  localStorage.setItem('shoky_access_token', data.data.accessToken);
  return data.data.accessToken;
}

type SessionRequest = InternalAxiosRequestConfig & {sessionKey?: string | null; retried?: boolean};

apiClient.interceptors.request.use((config: SessionRequest) => {
  config.sessionKey = localStorage.getItem('shoky_refresh_token');
  const access = localStorage.getItem('shoky_access_token');
  if (access) config.headers.Authorization = 'Bearer ' + access;
  return config;
});

apiClient.interceptors.response.use(response => response, async (error: AxiosError) => {
  const config = error.config as SessionRequest | undefined;
  if (!config || config.retried || error.response?.status !== 401 || config.url === '/auth/login') {
    return Promise.reject(extractApiErrorMessage(error));
  }
  const session = config.sessionKey;
  if (!session || session !== localStorage.getItem('shoky_refresh_token')) {
    return Promise.reject(extractApiErrorMessage(error));
  }
  config.retried = true;
  if (config.headers.Authorization === 'Bearer ' + localStorage.getItem('shoky_access_token')) {
    let refresh = pendingRefresh.get(session);
    if (!refresh) {
      refresh = refreshAccessToken(session).finally(() => pendingRefresh.delete(session));
      pendingRefresh.set(session, refresh);
    }
    try { await refresh; }
    catch (failure) {
      if (axios.isAxiosError(failure) && [400,401,403].includes(failure.response?.status ?? 0)
          && session === localStorage.getItem('shoky_refresh_token')) handleLogout();
      return Promise.reject(extractApiErrorMessage(failure));
    }
  }
  if (session !== localStorage.getItem('shoky_refresh_token')) return Promise.reject('Session changed.');
  return apiClient(config);
});

export function handleLogout() {
  localStorage.removeItem('shoky_access_token');
  localStorage.removeItem('shoky_refresh_token');
  localStorage.removeItem('shoky_user');
  window.dispatchEvent(new Event('shoky-logout'));
}

export function extractApiErrorMessage(error: any): string {
  if (typeof error === 'string') return error;
  if (error?.response?.data?.message) {
    const msg = error.response.data.message;
    return Array.isArray(msg) ? msg.join(' ') : msg;
  }
  if (error?.message) return error.message;
  return 'An unexpected error occurred. Please try again.';
}
