import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '');

export interface ApiErrorResponse {
  detail?: string;
  message?: string;
  errors?: Record<string, string>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

let activeAccessToken: string | null = null;

interface TokenRefreshResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  userId: number;
  userName: string;
  email: string;
  role: string;
}

type RetryableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };
let refreshRequest: Promise<TokenRefreshResponse> | null = null;

const sessionKeys = ['accessToken', 'refreshToken', 'accessTokenExpiresAt', 'refreshTokenExpiresAt', 'currentUser'] as const;

function sessionStorageWithRefreshToken(): Storage | null {
  if (typeof window === 'undefined') return null;
  if (localStorage.getItem('refreshToken')) return localStorage;
  if (sessionStorage.getItem('refreshToken')) return sessionStorage;
  return null;
}

function saveRefreshedSession(data: TokenRefreshResponse, storage: Storage): void {
  storage.setItem('accessToken', data.accessToken);
  storage.setItem('refreshToken', data.refreshToken);
  storage.setItem('accessTokenExpiresAt', data.expiresAt);
  storage.setItem('refreshTokenExpiresAt', data.refreshTokenExpiresAt);
  storage.setItem('currentUser', JSON.stringify({
    userId: data.userId,
    userName: data.userName,
    email: data.email,
    role: data.role,
  }));
  setActiveAccessToken(data.accessToken);
}

function expireSession(): void {
  if (typeof window === 'undefined') return;
  for (const key of sessionKeys) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
  setActiveAccessToken(null);
  if (window.location.pathname !== '/login') window.location.replace('/login');
}

async function refreshTokens(refreshToken: string): Promise<TokenRefreshResponse> {
  if (!baseURL) throw new ApiError('NEXT_PUBLIC_API_BASE_URL is not configured', 0);
  const { data } = await axios.post<TokenRefreshResponse>(`${baseURL}/api/auth/refresh`, { refreshToken }, {
    headers: { 'Content-Type': 'application/json' },
  });
  return data;
}

export function setActiveAccessToken(accessToken: string | null): void {
  activeAccessToken = accessToken?.trim().replace(/^Bearer\s+/i, '') || null;

  if (activeAccessToken) {
    api.defaults.headers.common.Authorization = `Bearer ${activeAccessToken}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function getBearerAuthorization(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const latestToken = activeAccessToken
    ?? localStorage.getItem('accessToken')
    ?? sessionStorage.getItem('accessToken');
  if (!latestToken) return undefined;

  const token = latestToken.trim().replace(/^Bearer\s+/i, '');
  return token ? `Bearer ${token}` : undefined;
}

const publicApiPaths = new Set([
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/portal-auth/verify-otp',
  '/api/portal-auth/refresh',
]);

api.interceptors.request.use((config) => {
  if (!baseURL) {
    throw new ApiError('NEXT_PUBLIC_API_BASE_URL is not configured', 0);
  }

  const requestPath = config.url ? new URL(config.url, baseURL).pathname : '';

  if (publicApiPaths.has(requestPath)) {
    delete config.headers.Authorization;
  } else {
    const authorization = getBearerAuthorization();
    if (authorization) config.headers.Authorization = authorization;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const status = error.response?.status ?? 0;
    const request = error.config as RetryableRequestConfig | undefined;
    const requestPath = request?.url && baseURL ? new URL(request.url, baseURL).pathname : '';

    if (status === 401 && request && !request._retry && !publicApiPaths.has(requestPath)) {
      const storage = sessionStorageWithRefreshToken();
      const refreshToken = storage?.getItem('refreshToken');
      if (!storage || !refreshToken) {
        expireSession();
      } else {
        request._retry = true;
        const pendingRefresh = refreshRequest ??= refreshTokens(refreshToken);
        try {
          const refreshed = await pendingRefresh;
          saveRefreshedSession(refreshed, storage);
          request.headers.Authorization = `Bearer ${refreshed.accessToken}`;
          return api.request(request);
        } catch {
          expireSession();
        } finally {
          if (refreshRequest === pendingRefresh) refreshRequest = null;
        }
      }
    }

    const data = error.response?.data;
    const message = data?.detail ?? data?.message ?? (status === 0 ? 'Unable to connect to the server.' : error.message);
    return Promise.reject(new ApiError(message, status, data?.errors));
  },
);
