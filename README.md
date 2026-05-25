# Shutter Studio

**AI-powered interactive installation for events, exhibitions, and parties.**

Users scan a QR code, enter their name and creative prompt (Arabic or English), and AI generates a high-quality artwork that appears instantly on their phone and on a giant live display wall.

---

## Features

- **Immersive Intro** — Cinematic logo animation with 3D particles, glassmorphism UI, ambient sound
- **Mobile QR Experience** — Name + prompt input, bilingual Arabic/English support, auto style detection
- **Live Display Wall** — Real-time floating artwork gallery with cinematic animations and spotlight reveals
- **AI Generation** — OpenAI `gpt-image-1` (primary) with Stability SDXL fallback
- **Content Moderation** — OpenAI Moderation API + local fallback for NSFW/hate content
- **Admin Dashboard** — Pin, hide, delete artworks; pause/resume queue; clear display wall
- **Realtime Sync** — Socket.IO for instant display updates across all connected screens
- **Production Ready** — Rate limiting, JWT admin auth, in-memory fallback when Supabase is unavailable

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, Vite, TypeScript, TailwindCSS, Framer Motion, GSAP, React Three Fiber |
| Backend | Node.js, Express |
| Database | Supabase (PostgreSQL) |
| Realtime | Socket.IO + Supabase Realtime |
| AI | OpenAI Images API, Stability AI SDXL |
| State | Zustand |

---

## Quick Start

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | **Recommended** | Google Gemini + Imagen (primary) |
| `OPENAI_API_KEY` | Optional | OpenAI image generation fallback |
| `STABILITY_API_KEY` | Optional | SDXL fallback |
| `SUPABASE_URL` | Optional | Database (works without it in demo mode) |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-side Supabase access |
| `POLLINATIONS_ENABLED` | Optional | Free real-image fallback when Gemini quota is exceeded (default: `true`) |
| `ADMIN_PASSWORD` | Yes | Admin panel login password |
| `JWT_SECRET` | Yes | Token signing secret |

### 3. Set up Supabase (optional but recommended for production)

1. Create a project at [supabase.com](https://supabase.com)
2. Run the SQL migration in `supabase/migrations/001_initial_schema.sql` via the SQL Editor
3. Add your Supabase URL and keys to `.env`

### 4. Run development servers

```bash
npm run dev
```

- **Frontend:** http://localhost:5173
- **Backend:** http://localhost:3001

---

## Routes

| Path | Screen | Description |
|------|--------|-------------|
| `/` | Intro | Landing page with cinematic animation |
| `/create` | User Experience | QR code destination — create artwork |
| `/display` | Display Wall | Giant live event screen |
| `/admin` | Admin Panel | Event management dashboard |

### QR Code Setup

Point your event QR code to:

```
https://your-domain.com/create
```

For the display screen, open:

```
https://your-domain.com/display
```

---

## Production Deployment

### Build

```bash
npm run build
```

### Start production server

```bash
npm start
```

The Express server serves the built frontend and API on port 3001.

### Environment checklist

- Set `NODE_ENV=production`
- Use strong `ADMIN_PASSWORD` and `JWT_SECRET`
- Configure Supabase for persistent storage
- Set `CLIENT_URL` to your production domain
- Add `OPENAI_API_KEY` for real AI generation

---

## Architecture

```
┌─────────────┐     WebSocket      ┌─────────────┐
│  User Phone │◄──────────────────►│   Express   │
│  /create    │      REST API      │   Server    │
└─────────────┘                    └──────┬──────┘
                                          │
┌─────────────┐     WebSocket             │
│ Display Wall│◄──────────────────────────┤
│  /display   │                           │
└─────────────┘                           ▼
                                   ┌─────────────┐
                                   │  Supabase   │
                                   │  PostgreSQL │
                                   └─────────────┘
                                          │
                                   ┌──────┴──────┐
                                   │   OpenAI    │
                                   │ Stability AI│
                                   └─────────────┘
```

### Generation Flow

1. User submits name + prompt on `/create`
2. Server moderates content
3. Job enters FIFO queue
4. AI generates image (OpenAI → SDXL fallback → placeholder)
5. Artwork saved to database
6. Socket.IO broadcasts to display wall instantly
7. User sees result on phone via WebSocket + polling fallback

---

## Admin Panel

Access at `/admin` with your `ADMIN_PASSWORD`.

**Capabilities:**
- View all artworks and queue
- Pin artworks to top of display
- Hide inappropriate content
- Delete individual artworks
- Pause/resume generation queue
- Clear entire display wall

---

## Browser Support

Chrome, Safari, Edge, Firefox — desktop and mobile (iOS/Android). Optimized for portrait phones, landscape tablets, and ultra-wide event displays.

---

## License

Private — Shutter Studio Interactive Installation
