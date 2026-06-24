export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  // Always fetch from /api
  const url = `/api${path.startsWith('/') ? path : `/${path}`}`;

  const headers = new Headers(options?.headers || {});
  headers.set('Content-Type', 'application/json');

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = 'An error occurred while fetching the data.';
    try {
      const errorData = await response.json();
      message = errorData.message || message;
    } catch {
      // Body is not JSON
      message = response.statusText || message;
    }
    
    // In NextAuth, if token expires, we might get a 401. Handled by client/middleware.
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json();
  if (data && typeof data === 'object' && 'success' in data && 'data' in data) {
    return data.data as T;
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestInit, 'method'>) => apiFetch<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: any, options?: Omit<RequestInit, 'method' | 'body'>) => apiFetch<T>(path, { ...options, method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body?: any, options?: Omit<RequestInit, 'method' | 'body'>) => apiFetch<T>(path, { ...options, method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body?: any, options?: Omit<RequestInit, 'method' | 'body'>) => apiFetch<T>(path, { ...options, method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string, options?: Omit<RequestInit, 'method'>) => apiFetch<T>(path, { ...options, method: 'DELETE' }),
};
