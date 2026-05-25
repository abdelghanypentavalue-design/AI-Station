import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config/index.js';
import {
  submitGeneration,
  getArtworks,
  getArtwork,
  getQueueStatus,
  getSettings,
} from '../services/queue.js';

const router = Router();

const generateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Too many generation requests. Please wait a moment.' },
});

router.post('/generate', generateLimiter, async (req, res) => {
  try {
    const { userName, prompt } = req.body;
    const result = await submitGeneration(userName, prompt);

    if (result.moderated) {
      return res.status(422).json(result);
    }

    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/artworks', async (req, res) => {
  try {
    const includeHidden = req.query.all === 'true';
    const limit = parseInt(req.query.limit || '200', 10);
    const artworks = await getArtworks({ includeHidden, limit });
    res.json(artworks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/artworks/:id', async (req, res) => {
  try {
    const artwork = await getArtwork(req.params.id);
    if (!artwork) return res.status(404).json({ error: 'Artwork not found' });
    res.json(artwork);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/queue', async (_req, res) => {
  try {
    const queue = await getQueueStatus();
    res.json(queue);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/settings/public', async (_req, res) => {
  try {
    const settings = await getSettings();
    res.json({
      generations_paused: settings.generations_paused,
      ambient_sound_enabled: settings.ambient_sound_enabled,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    ai: {
      google: Boolean(config.geminiApiKey),
      openai: Boolean(config.openaiApiKey),
      stability: Boolean(config.stabilityApiKey),
    },
  });
});

export default router;
