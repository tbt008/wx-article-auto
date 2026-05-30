export type ApiResponse<T> = {
  success: boolean;
  message: string;
  msg?: string;
  code?: string | number;
  data: T;
};

export async function apiGet<T>(path: string): Promise<T> {
  return readApi<T>(await fetch(apiUrl(path), {
    headers: authHeaders(),
  }));
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return readApi<T>(await fetch(apiUrl(path), {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  }));
}

export async function apiPostForm<T>(path: string, body: FormData): Promise<T> {
  return readApi<T>(await fetch(apiUrl(path), {
    method: 'POST',
    headers: authHeaders(),
    body,
  }));
}

export async function apiDelete(path: string): Promise<void> {
  await readApi(await fetch(apiUrl(path), {
    method: 'DELETE',
    headers: authHeaders(),
  }));
}

export type AnnouncementType = 'default' | 'ongoing' | 'success' | 'warning' | 'error';

export type SystemAnnouncement = {
  id?: string;
  content: string;
  publishDate: string;
  type: AnnouncementType;
  extra?: string;
};

export type AnnouncementSettings = {
  enabled: boolean;
  announcements: SystemAnnouncement[];
};

export function getAnnouncements() {
  return apiGet<AnnouncementSettings>('/api/announcements');
}

export function getAnnouncementSettings() {
  return apiGet<AnnouncementSettings>('/api/announcements/settings');
}

export function saveAnnouncementSettings(payload: AnnouncementSettings) {
  return apiPost<AnnouncementSettings>('/api/announcements/settings', payload);
}

export function assetUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  const env = (import.meta as unknown as { env?: Record<string, string | boolean> }).env;
  const baseUrl = typeof env?.VITE_API_BASE_URL === 'string' ? env.VITE_API_BASE_URL : '';
  const devBaseUrl = env?.DEV ? 'http://127.0.0.1:8080' : '';
  return `${baseUrl || devBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function getApiErrorMessage(error: unknown, fallback = '请求失败') {
  if (error instanceof Error && error.message.trim()) return error.message;
  if (typeof error === 'string' && error.trim()) return error.trim();
  return fallback;
}

function apiUrl(path: string) {
  if (!path.startsWith('/api')) return path;
  const env = (import.meta as unknown as { env?: Record<string, string> }).env;
  return `${env?.VITE_API_BASE_URL || (env?.DEV ? 'http://127.0.0.1:8080' : '')}${path}`;
}

function authHeaders(extraHeaders: Record<string, string> = {}) {
  const token = typeof window === 'undefined' ? '' : window.localStorage.getItem('auth-token') || '';
  return token ? { ...extraHeaders, 'auth-token': token } : extraHeaders;
}

async function readApi<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text.trim()) {
    if (response.ok) return undefined as T;
    throw new Error(`接口请求失败：${response.status}`);
  }
  let payload: ApiResponse<T> | T;
  try {
    payload = JSON.parse(text) as ApiResponse<T> | T;
  } catch {
    throw new Error(`接口返回格式不是 JSON：${text.slice(0, 80)}`);
  }
  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem('auth-token');
      window.localStorage.removeItem('userInfo');
    }
    throw new Error(getPayloadMessage(payload) || `接口请求失败：${response.status}`);
  }
  if (isApiResponse<T>(payload)) {
    if (payload.success === false) {
      throw new Error(getPayloadMessage(payload) || '请求失败');
    }
    return payload.data;
  }
  return payload;
}

function isApiResponse<T>(payload: ApiResponse<T> | T): payload is ApiResponse<T> {
  return Boolean(payload && typeof payload === 'object' && ('success' in payload || 'data' in payload));
}

function getPayloadMessage(payload: unknown) {
  if (!payload || typeof payload !== 'object') return '';
  const source = payload as { message?: unknown; msg?: unknown; error?: unknown };
  return [source.message, source.msg, source.error].find((value): value is string => typeof value === 'string' && value.trim().length > 0)?.trim() || '';
}
