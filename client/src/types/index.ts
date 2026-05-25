export interface Artwork {
  id: string;
  user_name: string;
  prompt: string;
  display_description?: string;
  prompt_language: string;
  detected_style: string;
  image_url: string;
  thumbnail_url?: string;
  status: 'pending' | 'generating' | 'completed' | 'failed' | 'moderated' | 'hidden';
  is_pinned: boolean;
  is_hidden: boolean;
  position_x: number;
  position_y: number;
  position_z: number;
  scale: number;
  created_at: string;
  updated_at?: string;
}

export interface QueueItem {
  id: string;
  artwork_id: string;
  user_name: string;
  prompt: string;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
  created_at: string;
}

export interface GenerateResponse {
  success: boolean;
  artworkId?: string;
  queueId?: string;
  language?: string;
  style?: string;
  displayDescription?: string;
  artwork?: Artwork;
  moderated?: boolean;
  message?: { en: string; ar: string };
  error?: string;
}

export interface ModerationMessage {
  en: string;
  ar: string;
}
