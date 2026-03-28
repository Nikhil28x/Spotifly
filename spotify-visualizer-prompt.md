# 🎵 Spotify Visualizer — Build Prompt

## Overview
Build a **terminal-launched, always-on-top transparent desktop overlay** that reads what's currently playing on Spotify and renders:
1. A **real-time audio visualizer** with a particles/fluid + retro CRT aesthetic
2. **Karaoke-style synced lyrics** where the current word lights up as it's sung

The app should feel like a living, breathing HUD sitting quietly on the side of your screen while you work — transparent background, minimal chrome, never stealing focus.

---

## Tech Stack

- **Runtime**: Node.js (Electron for the transparent always-on-top overlay window)
- **Frontend**: HTML + Canvas (or WebGL via Three.js for particle simulation)
- **Spotify Integration**: Spotify Web API (OAuth 2.0 PKCE flow) — for track metadata, playback state, and progress
- **Lyrics**: Spotify's internal lyrics endpoint (via unofficial `spclient` API, accessed through a token from the Spotify desktop client) OR `lrclib.net` (free, open-source synced lyrics API, no auth needed)
- **Styling**: Retro CRT aesthetic — scanline overlays, green/amber phosphor glow, VHS grain noise, RGB chromatic aberration on text

---

## Core Features

### 1. Transparent Always-On-Top Window
- Launched via `npm start` or `node index.js` from terminal
- Electron `BrowserWindow` with:
  - `transparent: true`
  - `alwaysOnTop: true`
  - `frame: false`
  - `backgroundColor: '#00000000'`
  - Resizable and draggable by the user
- Default size: ~380px wide × 220px tall (compact sidebar size)
- Click-through when not hovered (so it doesn't intercept your mouse while working)

### 2. Particle / Fluid Visualizer
- Reads audio in one of two ways (in priority order):
  1. **System audio capture** using `node-audio-capture` or Electron's `desktopCapturer` (loopback audio from speakers)
  2. **Fallback**: Beat simulation using Spotify's `progress_ms` + BPM data from the API (no mic needed)
- **Visual style**:
  - 200–400 particles floating and orbiting a central attractor
  - Particle speed, size, and spread react to bass/mid/treble frequency bands
  - Colors shift through a phosphor palette (green → amber → white) based on energy
  - Fluid-like movement using a simplified Verlet integration or curl noise field
  - **CRT overlay**: CSS scanlines, subtle screen curvature vignette, RGB pixel grid pattern at low opacity, occasional glitch flicker

### 3. Karaoke Lyrics Display
- Fetches time-synced lyrics (LRC format) for the current track
- Parses LRC timestamps and maps them to lyrics lines + individual words
- Renders lyrics below the visualizer canvas:
  - **Current line**: bright phosphor green, full brightness
  - **Current word**: highlighted with a glow pulse
  - **Previous/next lines**: dimmed, smaller font
  - Font: monospace (`Courier New`, `Share Tech Mono`, or `VT323`)
  - Text appears with a CRT "type-in" animation

### 4. Spotify Polling / Now Playing
- Uses `GET /me/player/currently-playing` every ~1–2 seconds
- Displays track name, artist, album art (glitched/dithered to fit the CRT aesthetic)
- On track change: fetches new lyrics, resets visualizer state
- Handles paused/stopped state gracefully (dims the overlay, shows idle animation)

---

## File Structure

```
spotify-visualizer/
├── main.js                  # Electron main process — creates overlay window
├── preload.js               # Exposes safe IPC bridges to renderer
├── renderer/
│   ├── index.html           # Overlay HTML shell
│   ├── visualizer.js        # Canvas particle system + audio analyzer
│   ├── lyrics.js            # LRC parser + karaoke renderer
│   ├── spotify.js           # Spotify API polling + OAuth token management
│   └── crt.css              # CRT scanlines, glow, grain effects
├── auth/
│   └── server.js            # Local Express server for OAuth callback (port 8888)
├── config.json              # Stores Spotify client_id, redirect_uri, saved token
├── package.json
└── README.md
```

---

## Setup Flow (from terminal)

```bash
git clone <repo>
cd spotify-visualizer
npm install
# First run: opens browser for Spotify OAuth login
npm start
```

1. On first run, opens a browser tab to Spotify OAuth consent screen
2. After authorization, token is saved locally to `config.json`
3. Electron window launches — transparent overlay appears
4. User can drag it to their preferred screen position
5. App remembers window position between sessions

---

## Spotify API Scopes Required

```
user-read-currently-playing
user-read-playback-state
user-read-private
```

---

## Visual Reference

- **Color palette**: `#00ff41` (matrix green), `#ff8c00` (amber), `#ffffff` (hot white), `#0a0a0a` (near-black bg)
- **Aesthetic refs**: old-school oscilloscope, 1980s CRT terminal, Winamp visualizer, Fallout terminal UI
- **Particle behavior**: think a mix between a lava lamp and a star field — slow and hypnotic at low energy, explosive at drops/beats

---

## Stretch Goals (post-MVP)

- [ ] Album art rendered as ASCII/dithered pixel art in the corner
- [ ] Beat detection triggers a "screen glitch" flash effect
- [ ] Hotkey to toggle lyrics on/off without touching the window
- [ ] Multiple themes (Matrix green, Amber terminal, Blue neon, Full RGB)
- [ ] Mini mode — shrinks to just a pulsing waveform bar at the top of screen
- [ ] Export a GIF/screenshot of the current visual state

---

## Notes for the AI / Developer

- Do NOT use `tidalcycles` or native audio SDKs — keep it cross-platform (Windows + macOS)
- Prefer `lrclib.net` for lyrics (free, no key needed) over Musixmatch (paywalled)
- The visual loop should target 60fps; use `requestAnimationFrame` in the renderer
- Use `electron-store` for persistent config storage instead of raw JSON reads/writes
- Window should be mouse-transparent by default; right-click on it to bring up a small context menu (Quit / Resize / Settings)
