export type ApiResponse<T> = {
  success: boolean;
  message: string;
  msg?: string;
  code?: string | number;
  data: T;
};

export async function apiGet<T>(path: string): Promise<T> {
  return readApi<T>(await fetch(apiUrl(path)));
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return readApi<T>(await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }));
}

export async function apiPostForm<T>(path: string, body: FormData): Promise<T> {
  return readApi<T>(await fetch(apiUrl(path), {
    method: 'POST',
    body,
  }));
}

export async function apiDelete(path: string): Promise<void> {
  await readApi(await fetch(apiUrl(path), { method: 'DELETE' }));
}

function apiUrl(path: string) {
  if (!path.startsWith('/api')) return path;
  const env = (import.meta as unknown as { env?: Record<string, string> }).env;
  return `${env?.VITE_API_BASE_URL || (env?.DEV ? 'http://127.0.0.1:8080' : '')}${path}`;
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
