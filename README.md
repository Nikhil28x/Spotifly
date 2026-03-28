# Spotifly — CRT Spotify Visualizer Overlay

A retro CRT-aesthetic desktop overlay that shows a particle visualizer and karaoke-style synced lyrics for your currently playing Spotify track.

![aesthetic](https://img.shields.io/badge/aesthetic-CRT%20retro-00ff41?style=flat-square) ![platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-blue?style=flat-square)

## Features

- **Transparent overlay** — sits on top of all windows without stealing focus
- **Particle visualizer** — 300 particles react to audio (system capture) or BPM-simulated beats
- **Karaoke lyrics** — time-synced word-by-word highlighting from lrclib.net
- **CRT effects** — scanlines, vignette, noise grain, chromatic aberration, glitch flicker
- **Draggable & resizable** — position persists between sessions
- **Right-click menu** — toggle lyrics, click-through mode, quit

## Prerequisites

- **Node.js** 18+ and npm
- A **Spotify account** (free or premium)
- A **Spotify Developer App** — create one at [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard)
  - Set the Redirect URI to `http://127.0.0.1:8888/callback`
  - Copy your **Client ID**

## Setup

```bash
git clone <repo-url>
cd Spotifly
npm install
npm start
```

On first launch, paste your Spotify Client ID into the overlay and click **AUTHENTICATE**. A browser tab will open for Spotify OAuth. After approval, the token is saved locally and the visualizer starts.

## Controls

| Action | How |
|--------|-----|
| Move window | Click and drag |
| Resize | Drag edges/corners |
| Toggle lyrics | Right-click → Toggle Lyrics |
| Click-through | Right-click → Enable Click-Through |
| Quit | Right-click → Quit |

## Architecture

```
main.js              Electron main process (window, IPC, auth)
preload.js           Secure IPC bridge
auth/server.js       Local OAuth callback server (port 8888)
renderer/
  index.html         Overlay shell
  app.js             Main renderer logic
  visualizer.js      Canvas particle system
  lyrics.js          LRC parser + karaoke sync
  spotify.js         Spotify API polling
  crt.css            Scanlines, glow, grain effects
```

## License

MIT
