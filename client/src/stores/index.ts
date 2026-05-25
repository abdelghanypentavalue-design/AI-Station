import { create } from 'zustand';
import type { Artwork } from '@/types';

interface AppState {
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  soundEnabled: true,
  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
}));

interface ArtworkState {
  artworks: Artwork[];
  setArtworks: (artworks: Artwork[]) => void;
  addArtwork: (artwork: Artwork) => void;
  updateArtwork: (artwork: Artwork) => void;
  removeArtwork: (id: string) => void;
  clearArtworks: () => void;
}

export const useArtworkStore = create<ArtworkState>((set) => ({
  artworks: [],
  setArtworks: (artworks) => set({ artworks }),
  addArtwork: (artwork) =>
    set((state) => ({
      artworks: state.artworks.some((a) => a.id === artwork.id)
        ? state.artworks.map((a) => (a.id === artwork.id ? artwork : a))
        : [artwork, ...state.artworks],
    })),
  updateArtwork: (artwork) =>
    set((state) => ({
      artworks: state.artworks.map((a) => (a.id === artwork.id ? artwork : a)),
    })),
  removeArtwork: (id) =>
    set((state) => ({
      artworks: state.artworks.filter((a) => a.id !== id),
    })),
  clearArtworks: () => set({ artworks: [] }),
}));

interface AdminState {
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string) => void;
  logout: () => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  token: localStorage.getItem('ss_admin_token'),
  isAuthenticated: !!localStorage.getItem('ss_admin_token'),
  login: (token) => {
    localStorage.setItem('ss_admin_token', token);
    set({ token, isAuthenticated: true });
  },
  logout: () => {
    localStorage.removeItem('ss_admin_token');
    set({ token: null, isAuthenticated: false });
  },
}));

interface GenerationState {
  status: 'idle' | 'submitting' | 'queued' | 'generating' | 'completed' | 'failed' | 'moderated';
  artworkId: string | null;
  artwork: Artwork | null;
  error: string | null;
  moderationMessage: { en: string; ar: string } | null;
  setStatus: (status: GenerationState['status']) => void;
  setArtworkId: (id: string | null) => void;
  setArtwork: (artwork: Artwork | null) => void;
  setError: (error: string | null) => void;
  setModerationMessage: (msg: { en: string; ar: string } | null) => void;
  reset: () => void;
}

export const useGenerationStore = create<GenerationState>((set) => ({
  status: 'idle',
  artworkId: null,
  artwork: null,
  error: null,
  moderationMessage: null,
  setStatus: (status) => set({ status }),
  setArtworkId: (artworkId) => set({ artworkId }),
  setArtwork: (artwork) => set({ artwork }),
  setError: (error) => set({ error }),
  setModerationMessage: (moderationMessage) => set({ moderationMessage }),
  reset: () =>
    set({
      status: 'idle',
      artworkId: null,
      artwork: null,
      error: null,
      moderationMessage: null,
    }),
}));
