export type ApiResponse<T> = {
  success: boolean;
  message: string;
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

export async function apiDelete(path: string): Promise<void> {
  await readApi(await fetch(apiUrl(path), { method: 'DELETE' }));
}

function apiUrl(path: string) {
  if (!path.startsWith('/api')) return path;
  const env = (import.meta as unknown as { env?: Record<string, string> }).env;
  return `${env?.VITE_API_BASE_URL || 'http://localhost:18080'}${path}`;
}

async function readApi<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!text.trim()) {
    throw new Error(response.ok ? '接口返回为空' : `接口请求失败：${response.status}`);
  }
  let payload: ApiResponse<T>;
  try {
    payload = JSON.parse(text) as ApiResponse<T>;
  } catch {
    throw new Error(`接口返回格式不是 JSON：${text.slice(0, 80)}`);
  }
  if (!response.ok || !payload.success) {
    throw new Error(payload.message || '请求失败');
  }
  return payload.data;
}
