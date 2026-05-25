import { Router } from 'express';
import { authenticateAdmin, loginAdmin } from '../middleware/auth.js';
import {
  getArtworks,
  deleteArtwork,
  updateArtworkAdmin,
  clearDisplayWall,
  updateSetting,
  getSettings,
  getQueueStatus,
  getActivityLog,
  logActivity,
} from '../services/queue.js';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { password } = req.body;
    const result = await loginAdmin(password);
    res.json(result);
  } catch {
    res.status(401).json({ error: 'Invalid credentials' });
  }
});

router.use(authenticateAdmin);

router.get('/artworks', async (_req, res) => {
  try {
    const artworks = await getArtworks({ includeHidden: true, limit: 500 });
    res.json(artworks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/artworks/:id', async (req, res) => {
  try {
    await deleteArtwork(req.params.id);
    await logActivity('delete', 'artwork', req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/artworks/:id', async (req, res) => {
  try {
    const allowed = ['is_pinned', 'is_hidden', 'status'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    const artwork = await updateArtworkAdmin(req.params.id, updates);
    await logActivity('update', 'artwork', req.params.id, updates);
    res.json(artwork);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/display/clear', async (_req, res) => {
  try {
    await clearDisplayWall();
    await logActivity('clear', 'display', null);
    res.json({ success: true });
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

router.get('/settings', async (_req, res) => {
  try {
    const settings = await getSettings();
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/settings', async (req, res) => {
  try {
    const { key, value } = req.body;
    await updateSetting(key, value);
    await logActivity('update', 'setting', null, { key, value });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/generations/pause', async (_req, res) => {
  try {
    await updateSetting('generations_paused', true);
    await logActivity('pause', 'generations', null);
    res.json({ success: true, paused: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/generations/resume', async (_req, res) => {
  try {
    await updateSetting('generations_paused', false);
    await logActivity('resume', 'generations', null);
    res.json({ success: true, paused: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/activity', async (_req, res) => {
  try {
    const log = await getActivityLog();
    res.json(log);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
