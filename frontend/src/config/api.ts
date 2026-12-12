import { rememberLoginReturn } from "../loginReturn";
/// <reference types="vite/client" />

// API 基础配置
// 开发环境直接连接后端，生产环境通过 Nginx 转发
const isDev = import.meta.env?.DEV ?? true;
export const API_BASE_URL = import.meta.env.VITE_API_URL || (isDev ? 'http://localhost:8000/api/v1' : '/api/v1');
export const APP_BASE_PATH = import.meta.env.BASE_URL;
export const OAUTH_STATE_KEY = 'vestoria_fund_oauth_state';
export const CSRF_COOKIE_NAME = 'vestoria_fund_csrf';

export const AUTH_SERVICE_URL = import.meta.env.VITE_AUTH_SERVICE_URL || 'http://localhost:20263';
export const AUTH_CLIENT_ID = import.meta.env.VITE_AUTH_CLIENT_ID || 'vestoria';

// 构建完整的 API URL
export function apiUrl(path: string): string {
  // 确保 path 以 / 开头
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${cleanPath}`;
}

function getCookie(name: string): string {
  const prefix = `${encodeURIComponent(name)}=`;
  const item = document.cookie.split('; ').find((cookie) => cookie.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : '';
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  const method = (options.method || 'GET').toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCookie(CSRF_COOKIE_NAME);
    if (csrf) headers.set('X-CSRF-Token', csrf);
  }
  const response = await fetch(apiUrl(path), {
    ...options,
    headers,
    credentials: 'include',
  });
  if (response.status === 401 && !path.startsWith('/auth/')) {
    rememberLoginReturn();
    location.assign(APP_BASE_PATH + 'login');
  }
  return response;
}

export function getRedirectUri(): string {
  return `${window.location.origin}${APP_BASE_PATH}auth/callback`;
}

export function redirectToAuthLogin() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const state = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  sessionStorage.setItem(OAUTH_STATE_KEY, state);
  const params = new URLSearchParams({
    client_id: AUTH_CLIENT_ID,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    state,
  });
  window.location.href = `${AUTH_SERVICE_URL}/oauth/authorize?${params.toString()}`;
}

export function redirectToGlobalLogout() {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = `${AUTH_SERVICE_URL}/auth/logout`;
  const returnTo = document.createElement('input');
  returnTo.type = 'hidden';
  returnTo.name = 'return_to';
  returnTo.value = `${window.location.origin}${APP_BASE_PATH}login?logged_out=1`;
  form.appendChild(returnTo);
  document.body.appendChild(form);
  form.submit();
}
