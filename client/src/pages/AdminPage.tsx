import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import GlassCard from '@/components/GlassCard';
import Button from '@/components/Button';
import { adminApi } from '@/lib/api';
import { useAdminStore } from '@/stores';
import { formatRelativeTime } from '@/utils';
import { getArtworkCaption } from '@/utils/artwork';
import type { Artwork } from '@/types';

export default function AdminPage() {
  const navigate = useNavigate();
  const { token, isAuthenticated, login, logout } = useAdminStore();
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [queue, setQueue] = useState<unknown[]>([]);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'artworks' | 'queue' | 'settings'>('artworks');

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [arts, q, settings] = await Promise.all([
        adminApi.getArtworks(token),
        adminApi.getQueue(token),
        adminApi.getSettings(token),
      ]);
      setArtworks(arts);
      setQueue(q);
      setPaused(settings.generations_paused === true || settings.generations_paused === 'true');
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    if (isAuthenticated) loadData();
    const interval = setInterval(() => {
      if (isAuthenticated) loadData();
    }, 5000);
    return () => clearInterval(interval);
  }, [isAuthenticated, loadData]);

  const handleLogin = async () => {
    try {
      const result = await adminApi.login(password);
      login(result.token);
      setLoginError('');
    } catch {
      setLoginError('Invalid password');
    }
  };

  const handleDelete = async (id: string) => {
    if (!token || !confirm('Delete this artwork?')) return;
    await adminApi.deleteArtwork(token, id);
    loadData();
  };

  const handleTogglePin = async (artwork: Artwork) => {
    if (!token) return;
    await adminApi.updateArtwork(token, artwork.id, { is_pinned: !artwork.is_pinned });
    loadData();
  };

  const handleToggleHide = async (artwork: Artwork) => {
    if (!token) return;
    await adminApi.updateArtwork(token, artwork.id, { is_hidden: !artwork.is_hidden });
    loadData();
  };

  const handleClearWall = async () => {
    if (!token || !confirm('Clear entire display wall? This cannot be undone.')) return;
    await adminApi.clearDisplay(token);
    loadData();
  };

  const handleTogglePause = async () => {
    if (!token) return;
    if (paused) {
      await adminApi.resumeGenerations(token);
    } else {
      await adminApi.pauseGenerations(token);
    }
    setPaused(!paused);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-dvh flex items-center justify-center px-6">
        <GlassCard className="p-8 w-full max-w-md" strong>
          <button onClick={() => navigate('/')} className="text-purple-400 text-sm mb-6 hover:text-white transition-colors">
            ← Back
          </button>
          <h1 className="font-display text-2xl tracking-wider mb-2">Admin Panel</h1>
          <p className="text-purple-300/60 text-sm mb-8">Shutter Studio Control Center</p>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="Admin password"
            className="input-field mb-4"
          />

          {loginError && <p className="text-red-400 text-sm mb-4">{loginError}</p>}

          <Button onClick={handleLogin} className="w-full" disabled={!password}>
            Login
          </Button>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-dvh p-6 max-w-7xl mx-auto">
      <header className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl tracking-wider glow-text">Admin Panel</h1>
          <p className="text-purple-400/60 text-sm mt-1">Event Control Center</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" size="sm" onClick={() => navigate('/display')}>
            View Wall
          </Button>
          <Button variant="ghost" size="sm" onClick={logout}>
            Logout
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Artworks', value: artworks.filter((a) => a.status === 'completed').length },
          { label: 'In Queue', value: queue.length },
          { label: 'Pinned', value: artworks.filter((a) => a.is_pinned).length },
          { label: 'Status', value: paused ? 'Paused' : 'Active' },
        ].map((stat) => (
          <GlassCard key={stat.label} className="p-4 text-center" animate={false}>
            <p className="text-purple-400/60 text-xs uppercase tracking-wider">{stat.label}</p>
            <p className="font-display text-2xl mt-1 text-purple-100">{stat.value}</p>
          </GlassCard>
        ))}
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto">
        {(['artworks', 'queue', 'settings'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl text-sm font-display tracking-wider uppercase transition-all ${
              activeTab === tab
                ? 'bg-purple-600/30 text-purple-200 border border-purple-500/30'
                : 'text-purple-400/60 hover:text-purple-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading && (
        <div className="text-purple-400/40 text-sm mb-4">Refreshing...</div>
      )}

      {activeTab === 'artworks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {artworks.map((artwork) => (
            <motion.div
              key={artwork.id}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <GlassCard className="overflow-hidden" animate={false}>
                {artwork.image_url && (
                  <img
                    src={artwork.image_url}
                    alt={artwork.prompt}
                    className="w-full aspect-square object-cover"
                  />
                )}
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-sm text-purple-200">{artwork.user_name}</p>
                    <span className="text-purple-400/40 text-xs">{formatRelativeTime(artwork.created_at)}</span>
                  </div>
                  <p className="text-purple-300/60 text-xs line-clamp-2">{getArtworkCaption(artwork)}</p>
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => handleTogglePin(artwork)}
                      className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                        artwork.is_pinned ? 'bg-purple-500/30 text-purple-200' : 'bg-white/5 text-purple-400'
                      }`}
                    >
                      {artwork.is_pinned ? 'Unpin' : 'Pin'}
                    </button>
                    <button
                      onClick={() => handleToggleHide(artwork)}
                      className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                        artwork.is_hidden ? 'bg-yellow-500/20 text-yellow-300' : 'bg-white/5 text-purple-400'
                      }`}
                    >
                      {artwork.is_hidden ? 'Show' : 'Hide'}
                    </button>
                    <button
                      onClick={() => handleDelete(artwork.id)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors ml-auto"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}

      {activeTab === 'queue' && (
        <GlassCard className="p-6" animate={false}>
          {queue.length === 0 ? (
            <p className="text-purple-400/40 text-center py-8">Queue is empty</p>
          ) : (
            <div className="space-y-3">
              {queue.map((item: unknown) => {
                const q = item as { id: string; user_name: string; prompt: string; status: string; created_at: string };
                return (
                  <div key={q.id} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03]">
                    <div>
                      <p className="text-purple-200 text-sm">{q.user_name}</p>
                      <p className="text-purple-400/60 text-xs truncate max-w-md">{q.prompt}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      q.status === 'processing' ? 'bg-purple-500/20 text-purple-300' : 'bg-white/5 text-purple-400'
                    }`}>
                      {q.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      )}

      {activeTab === 'settings' && (
        <GlassCard className="p-6 space-y-6" animate={false}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-200 font-display tracking-wider">Generation Queue</p>
              <p className="text-purple-400/60 text-sm mt-1">
                {paused ? 'Generations are paused' : 'Generations are active'}
              </p>
            </div>
            <Button variant={paused ? 'primary' : 'secondary'} size="sm" onClick={handleTogglePause}>
              {paused ? 'Resume' : 'Pause'}
            </Button>
          </div>

          <hr className="border-white/5" />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-200 font-display tracking-wider">Display Wall</p>
              <p className="text-purple-400/60 text-sm mt-1">Remove all artworks from the wall</p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleClearWall}>
              Clear Wall
            </Button>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
