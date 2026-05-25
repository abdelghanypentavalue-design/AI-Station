/** Backend API base URL — empty only works when Vite proxies /api to port 3001. */
const API_URL =
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? 'http://localhost:3001' : '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  generate: async (userName: string, prompt: string) => {
    const res = await fetch(`${API_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName, prompt }),
    });
    const data = await res.json();
    if (res.status === 422) return data as import('@/types').GenerateResponse;
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data as import('@/types').GenerateResponse;
  },

  getArtworks: (limit = 200) =>
    request<import('@/types').Artwork[]>(`/api/artworks?limit=${limit}`),

  getArtwork: (id: string) =>
    request<import('@/types').Artwork>(`/api/artworks/${id}`),

  getQueue: () =>
    request<import('@/types').QueueItem[]>('/api/queue'),

  getPublicSettings: () =>
    request<{ generations_paused: boolean; ambient_sound_enabled: boolean }>(
      '/api/settings/public'
    ),

  health: () => request<{ status: string }>('/api/health'),
};

export const adminApi = {
  login: (password: string) =>
    request<{ token: string; expiresIn: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  getArtworks: (token: string) =>
    request<import('@/types').Artwork[]>('/api/admin/artworks', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  deleteArtwork: (token: string, id: string) =>
    request<{ success: boolean }>(`/api/admin/artworks/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),

  updateArtwork: (token: string, id: string, updates: Partial<import('@/types').Artwork>) =>
    request<import('@/types').Artwork>(`/api/admin/artworks/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(updates),
    }),

  clearDisplay: (token: string) =>
    request<{ success: boolean }>('/api/admin/display/clear', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),

  getQueue: (token: string) =>
    request<import('@/types').QueueItem[]>('/api/admin/queue', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  getSettings: (token: string) =>
    request<Record<string, unknown>>('/api/admin/settings', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  updateSetting: (token: string, key: string, value: unknown) =>
    request<{ success: boolean }>('/api/admin/settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ key, value }),
    }),

  pauseGenerations: (token: string) =>
    request<{ success: boolean }>('/api/admin/generations/pause', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),

  resumeGenerations: (token: string) =>
    request<{ success: boolean }>('/api/admin/generations/resume', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),

  getActivity: (token: string) =>
    request<unknown[]>('/api/admin/activity', {
      headers: { Authorization: `Bearer ${token}` },
    }),
};
