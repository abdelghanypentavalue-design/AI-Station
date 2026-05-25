import './load-env.js';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { config } from './config/index.js';
import { isSupabaseConfigured } from './config/supabase.js';
import { isGeminiConfigured } from './services/gemini.js';
import { isPollinationsEnabled } from './services/pollinations.js';
import { setSocketIO, initSessionStore } from './services/queue.js';
import apiRoutes from './routes/api.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const allowedOrigins = [
  config.clientUrl,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
});

setSocketIO(io);

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  socket.on('join:display', () => socket.join('display'));
  socket.on('join:user', () => socket.join('user'));
  socket.on('disconnect', () => console.log(`Client disconnected: ${socket.id}`));
});

app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) callback(null, true);
      else callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

app.use('/api', apiRoutes);
app.use('/api/admin', adminRoutes);

const clientDist = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) next();
  });
});

httpServer.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n✗ Port ${config.port} is already in use.`);
    console.error('  Run: npm run predev');
    console.error('  Or:  netstat -ano | findstr :3001  then  taskkill /PID <pid> /F\n');
    process.exit(1);
  }
  throw err;
});

await initSessionStore();

httpServer.listen(config.port, () => {
  const providers = [
    config.geminiApiKey && 'Google Imagen 4',
    config.openaiApiKey && 'OpenAI',
    config.stabilityApiKey && 'Stability SDXL',
  ].filter(Boolean);
  const storage = isSupabaseConfigured() ? 'Supabase' : 'In-memory (demo)';
  const imageProviders = [
    isGeminiConfigured() && 'Gemini/Imagen',
    config.openaiApiKey && 'OpenAI',
    config.stabilityApiKey && 'Stability',
    isPollinationsEnabled() && 'Pollinations',
  ].filter(Boolean);

  console.log(`
  ╔══════════════════════════════════════════╗
  ║       SHUTTER STUDIO — Server            ║
  ║       Port: ${config.port}                        ║
  ║       Env:  ${config.nodeEnv.padEnd(28)}║
  ║       AI:   ${(providers.join(', ') || 'Demo mode').padEnd(28)}║
  ║       Img:  ${(imageProviders.join(', ') || 'None').padEnd(28)}║
  ║       Perf: ${(config.fastMode ? 'FAST event mode' : 'Standard').padEnd(28)}║
  ║       DB:   ${storage.padEnd(28)}║
  ╚══════════════════════════════════════════╝
  `);
});
