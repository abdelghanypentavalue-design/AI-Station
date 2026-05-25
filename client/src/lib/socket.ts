import { io, Socket } from 'socket.io-client';
import type { Artwork } from '@/types';

/** Backend URL for Socket.IO — must not point at the Vite dev server (5173). */
const WS_URL =
  import.meta.env.VITE_WS_URL?.trim() ||
  (import.meta.env.DEV ? 'http://localhost:3001' : undefined);

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(WS_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function connectDisplay(onArtwork: (artwork: Artwork) => void) {
  const s = getSocket();
  s.emit('join:display');
  s.on('artwork:created', onArtwork);
  s.on('artwork:updated', onArtwork);
  s.on('artwork:deleted', ({ id }: { id: string }) => {
    window.dispatchEvent(new CustomEvent('artwork:deleted', { detail: { id } }));
  });
  s.on('display:cleared', () => {
    window.dispatchEvent(new CustomEvent('display:cleared'));
  });
  return () => {
    s.off('artwork:created');
    s.off('artwork:updated');
    s.off('artwork:deleted');
    s.off('display:cleared');
  };
}

export function connectUser(
  artworkId: string,
  callbacks: {
    onStarted?: () => void;
    onCaption?: (caption: string, style: string, language: string) => void;
    onPreview?: (artwork: Artwork) => void;
    onCompleted?: (artwork: Artwork) => void;
    onFailed?: (error: string) => void;
  }
) {
  const s = getSocket();
  s.emit('join:user');

  const onStarted = ({ artworkId: id }: { artworkId: string }) => {
    if (id === artworkId) callbacks.onStarted?.();
  };
  const onCaption = ({
    artworkId: id,
    displayDescription,
    style,
    language,
  }: {
    artworkId: string;
    displayDescription: string;
    style: string;
    language: string;
  }) => {
    if (id === artworkId) callbacks.onCaption?.(displayDescription, style, language);
  };
  const onPreview = ({ artworkId: id, artwork }: { artworkId: string; artwork: Artwork }) => {
    if (id === artworkId) callbacks.onPreview?.(artwork);
  };
  const onCompleted = ({ artworkId: id, artwork }: { artworkId: string; artwork: Artwork }) => {
    if (id === artworkId) callbacks.onCompleted?.(artwork);
  };
  const onFailed = ({ artworkId: id, error }: { artworkId: string; error: string }) => {
    if (id === artworkId) callbacks.onFailed?.(error);
  };

  s.on('generation:started', onStarted);
  s.on('generation:caption', onCaption);
  s.on('generation:preview', onPreview);
  s.on('generation:completed', onCompleted);
  s.on('generation:failed', onFailed);

  return () => {
    s.off('generation:started', onStarted);
    s.off('generation:caption', onCaption);
    s.off('generation:preview', onPreview);
    s.off('generation:completed', onCompleted);
    s.off('generation:failed', onFailed);
  };
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
