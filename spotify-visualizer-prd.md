# Product Requirements Document
## Spotify CRT Visualizer — Desktop Overlay

**Version**: 1.0
**Author**: Vayun V
**Date**: March 28, 2026
**Status**: Draft

---

## 1. Product Summary

Spotify CRT Visualizer is a lightweight desktop overlay application launched from the terminal. It renders a retro CRT-aesthetic music visualizer with karaoke-style synced lyrics, sitting transparently on top of all other windows so users can enjoy a visual music experience while working — without interrupting their workflow.

---

## 2. Problem Statement

People who work with music playing in the background have no ambient visual feedback for what they're listening to. Spotify's default UI requires switching windows and offers no immersive visualization. Existing visualizers are either full-screen (intrusive) or require expensive setups. There is no lightweight, always-visible, transparent overlay that combines music visuals with synced lyrics in a retro aesthetic.

---

## 3. Target User

- Developers, designers, and knowledge workers who listen to music while working
- People who enjoy a retro/nostalgic aesthetic (terminal UIs, CRT monitors, old-school computer vibes)
- Spotify desktop users on macOS or Windows

---

## 4. Goals

| # | Goal | Success Metric |
|---|------|----------------|
| G1 | Launch with a single terminal command | `npm start` opens overlay in < 5 seconds |
| G2 | Always-on-top transparent overlay | Window sits above all apps, background is fully transparent |
| G3 | Real-time audio visualization | Particles/fluid animation reacts to music within 100ms |
| G4 | Karaoke lyrics in sync | Current word highlighted within ±300ms of actual lyric timing |
| G5 | Non-intrusive UX | Window never steals focus; click-through when not hovered |
| G6 | Retro CRT aesthetic | Scanlines, phosphor glow, grain — recognizable aesthetic at a glance |

---

## 5. Non-Goals (v1.0)

- No mobile support
- No Linux support (macOS + Windows only for v1.0)
- No custom audio file playback (Spotify only)
- No cloud sync of settings or window position
- No lyrics editing or correction interface

---

## 6. Features & Requirements

### 6.1 Application Shell

| ID | Requirement | Priority |
|----|-------------|----------|
| F1.1 | Electron app launches via `npm start` from terminal | P0 |
| F1.2 | Window is transparent, frameless, always-on-top | P0 |
| F1.3 | Default window size: 380×220px, user-resizable | P0 |
| F1.4 | Window is click-through when mouse is not hovering | P1 |
| F1.5 | Right-click context menu: Quit / Toggle Lyrics / Settings | P1 |
| F1.6 | Window position persists between sessions | P2 |
| F1.7 | Window is draggable by clicking and dragging anywhere | P1 |

### 6.2 Spotify Integration

| ID | Requirement | Priority |
|----|-------------|----------|
| F2.1 | OAuth 2.0 PKCE flow; opens browser on first run | P0 |
| F2.2 | Token stored locally; auto-refresh on expiry | P0 |
| F2.3 | Poll `GET /me/player/currently-playing` every 1–2 seconds | P0 |
| F2.4 | Display track name, artist, and album art | P1 |
| F2.5 | Album art rendered with a CRT dither/glitch effect | P2 |
| F2.6 | Handle paused/stopped state with idle animation | P1 |
| F2.7 | Auto-detect track change and reload lyrics + visualizer | P0 |

### 6.3 Audio Visualizer

| ID | Requirement | Priority |
|----|-------------|----------|
| F3.1 | 200–400 particle system rendered on HTML Canvas | P0 |
| F3.2 | Particles react to bass, mid, and treble frequency bands | P0 |
| F3.3 | System audio capture via Electron `desktopCapturer` (loopback) | P0 |
| F3.4 | Fallback to BPM-driven beat simulation if audio capture unavailable | P1 |
| F3.5 | Particle color shifts through phosphor palette based on audio energy | P1 |
| F3.6 | Fluid/curl-noise movement for particle field | P1 |
| F3.7 | Visual targets 60fps via `requestAnimationFrame` | P0 |

### 6.4 CRT Visual Effects

| ID | Requirement | Priority |
|----|-------------|----------|
| F4.1 | CSS scanline overlay across the entire window | P0 |
| F4.2 | Vignette (screen edge darkening) | P1 |
| F4.3 | RGB chromatic aberration on text elements | P1 |
| F4.4 | Subtle screen grain / noise texture | P1 |
| F4.5 | Occasional random glitch flicker (1–3 second intervals) | P2 |
| F4.6 | Screen curvature simulation (barrel distortion) | P2 |

### 6.5 Karaoke Lyrics

| ID | Requirement | Priority |
|----|-------------|----------|
| F5.1 | Fetch time-synced lyrics from `lrclib.net` by track + artist | P0 |
| F5.2 | Parse LRC format into timestamped word/line segments | P0 |
| F5.3 | Highlight current word in sync with Spotify `progress_ms` | P0 |
| F5.4 | Show current line at full brightness; dim previous and next lines | P1 |
| F5.5 | Monospace font with phosphor green color and glow effect | P0 |
| F5.6 | Graceful fallback: show "No lyrics available" if not found | P1 |
| F5.7 | CRT "type-in" animation when a new line appears | P2 |

---

## 7. User Flow

```
Terminal: npm start
    │
    ▼
First run? ──Yes──▶ Open browser → Spotify OAuth → Token saved
    │ No
    ▼
Electron overlay appears (transparent, top-right of screen)
    │
    ├── Spotify playing? ──Yes──▶ Fetch track info + lyrics
    │                              │
    │                              ▼
    │                         Visualizer animates
    │                         Lyrics display + sync
    │
    └── Not playing? ──▶ Idle pulse animation, dimmed overlay
```

---

## 8. Technical Architecture

```
┌─────────────────────────────────────────┐
│              Electron Main Process       │
│  main.js — creates BrowserWindow        │
│  auth/server.js — OAuth callback server │
└────────────────┬────────────────────────┘
                 │ IPC
┌────────────────▼────────────────────────┐
│           Renderer Process               │
│  index.html                             │
│  ├── visualizer.js  (Canvas / WebAudio) │
│  ├── lyrics.js      (LRC parser + sync) │
│  ├── spotify.js     (API polling)       │
│  └── crt.css        (Visual effects)    │
└────────────────┬────────────────────────┘
                 │
    ┌────────────┴──────────────┐
    │                           │
    ▼                           ▼
Spotify Web API           lrclib.net API
(OAuth + polling)         (free lyrics)
```

---

## 9. Design Specifications

### Color Palette
| Token | Hex | Usage |
|-------|-----|-------|
| `--phosphor-green` | `#00ff41` | Primary text, active particles |
| `--phosphor-amber` | `#ff8c00` | High-energy particles, highlights |
| `--phosphor-white` | `#e8e8e8` | Current lyric word |
| `--bg-black` | `#080808` | Near-transparent background base |
| `--dim-green` | `#004d14` | Inactive lyric lines |

### Typography
- Primary font: `VT323` or `Share Tech Mono` (Google Fonts)
- Fallback: `Courier New`, monospace
- Current lyric line: 16px, `letter-spacing: 0.05em`
- Track info: 12px, dimmed

### Window Defaults
- Width: 380px | Height: 220px
- Position: top-right corner (20px from edges)
- Opacity: 92% (slightly translucent even for content)

---

## 10. Milestones

| Milestone | Scope | Target |
|-----------|-------|--------|
| M1 — Shell | Electron window launches, transparent, always-on-top, draggable | Week 1 |
| M2 — Spotify Auth | OAuth flow working, token stored, now-playing data fetched | Week 1 |
| M3 — Visualizer | Particle system on canvas, reacts to audio or BPM | Week 2 |
| M4 — Lyrics | LRC fetch, parse, and karaoke sync working | Week 2 |
| M5 — CRT Aesthetic | Scanlines, glow, grain, chromatic aberration applied | Week 3 |
| M6 — Polish | Click-through, context menu, position persistence, idle state | Week 3 |
| M7 — GitHub Release | README with GIF demo, install instructions, MIT license | Week 4 |

---

## 11. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Spotify API rate limits | Medium | High | Cache responses; only poll on tab focus or timer |
| System audio loopback unavailable on some OS | High | Medium | BPM simulation fallback; document setup steps |
| lrclib.net has no lyrics for niche tracks | Medium | Low | Show "No lyrics" gracefully; explore Musixmatch as backup |
| Electron app flagged as security risk on macOS | Medium | High | Sign the app; provide notarization instructions in README |
| Window click-through conflicts with window dragging | Low | Medium | Implement hover detection to toggle click-through |

---

## 12. Open Questions

- Should the visualizer use WebGL (via Three.js) for better particle performance, or is Canvas 2D sufficient at this window size?
- Is `lrclib.net` reliable enough for a default lyrics source, or should Spotify's internal lyrics endpoint be reverse-engineered as primary?
- Should the app support multiple monitors (launch on monitor 2 by default)?
- Should there be a settings UI panel, or is a config file sufficient for v1.0?

---

## 13. Success Criteria for v1.0

- [ ] Single `npm start` command launches the overlay with no additional setup (after first OAuth)
- [ ] Visualizer is visually reactive to music (not just a static idle animation)
- [ ] Lyrics sync within ±500ms of actual track timing
- [ ] No focus stealing — user can continue working normally with overlay visible
- [ ] README with a recorded GIF demo and clear setup instructions
- [ ] Published to GitHub with MIT license

---

*This PRD is intended as a living document. Update as the project evolves.*
