export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options?.headers,
  };
  const response = await fetch(url, { ...options, headers });
  const text = await response.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (response.ok) {
        throw new Error(`Phản hồi không hợp lệ từ máy chủ (${url})`);
      }
    }
  }
  if (!response.ok) {
    throw new Error((data as { error?: string }).error || `Yêu cầu thất bại (${response.status})`);
  }
  return data as T;
}
