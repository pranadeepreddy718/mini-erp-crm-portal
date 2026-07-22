const API_BASE = '/api';

export const getAuthToken = (): string | null => {
  return localStorage.getItem('erp_token');
};

export const setAuthToken = (token: string) => {
  localStorage.setItem('erp_token', token);
};

export const clearAuthToken = () => {
  localStorage.removeItem('erp_token');
  localStorage.removeItem('erp_user');
};

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>)
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok) {
    const errorMsg = data.message || data.error || 'An error occurred during API request.';
    const error = new Error(errorMsg) as any;
    error.status = response.status;
    error.details = data.details;
    throw error;
  }

  return data as T;
}
