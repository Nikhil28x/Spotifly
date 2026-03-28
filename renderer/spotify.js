// spotify.js — Spotify API polling + OAuth token management

class SpotifyClient {
  constructor() {
    this.accessToken = null;
    this.refreshToken = null;
    this.expiresAt = 0;
    this.clientId = null;
    this.currentTrackId = null;
    this.pollInterval = null;
    this.onTrackChange = null;
    this.onPlaybackUpdate = null;
    this.onPlaybackStopped = null;
  }

  async init() {
    const tokens = await window.electronAPI.getTokens();
    this.accessToken = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;
    this.expiresAt = tokens.expiresAt;
    this.clientId = tokens.clientId;
    return !!this.accessToken;
  }

  isAuthenticated() {
    return !!this.accessToken;
  }

  async ensureToken() {
    if (Date.now() > this.expiresAt - 60000) {
      const result = await window.electronAPI.refreshToken();
      if (result) {
        this.accessToken = result.accessToken;
        this.refreshToken = result.refreshToken || this.refreshToken;
        this.expiresAt = result.expiresAt;
      }
    }
  }

  async fetchCurrentlyPlaying() {
    await this.ensureToken();

    const response = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers: { 'Authorization': `Bearer ${this.accessToken}` }
    });

    if (response.status === 204 || response.status === 202) {
      return null; // Not playing
    }

    if (response.status === 401) {
      // Token expired, try refresh
      const result = await window.electronAPI.refreshToken();
      if (result) {
        this.accessToken = result.accessToken;
        return this.fetchCurrentlyPlaying();
      }
      return null;
    }

    if (!response.ok) return null;

    return response.json();
  }

  startPolling(intervalMs = 1500) {
    if (this.pollInterval) clearInterval(this.pollInterval);

    const poll = async () => {
      try {
        const data = await this.fetchCurrentlyPlaying();

        if (!data || !data.item || !data.is_playing) {
          if (this.onPlaybackStopped) this.onPlaybackStopped();
          return;
        }

        const track = data.item;
        const trackId = track.id;
        const progressMs = data.progress_ms;

        if (trackId !== this.currentTrackId) {
          this.currentTrackId = trackId;
          if (this.onTrackChange) {
            this.onTrackChange({
              id: trackId,
              name: track.name,
              artist: track.artists.map(a => a.name).join(', '),
              album: track.album.name,
              albumArt: track.album.images[0]?.url,
              durationMs: track.duration_ms
            });
          }
        }

        if (this.onPlaybackUpdate) {
          this.onPlaybackUpdate({ progressMs, durationMs: track.duration_ms });
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    };

    poll();
    this.pollInterval = setInterval(poll, intervalMs);
  }

  async fetchAudioFeatures(trackId) {
    try {
      await this.ensureToken();
      const response = await fetch(`https://api.spotify.com/v1/audio-features/${trackId}`, {
        headers: { 'Authorization': `Bearer ${this.accessToken}` }
      });
      if (!response.ok) return null;
      return response.json();
    } catch (e) {
      console.error('Audio features fetch failed:', e);
      return null;
    }
  }

  stopPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  async authenticate(clientId) {
    const tokens = await window.electronAPI.startAuth(clientId);
    this.accessToken = tokens.accessToken;
    this.refreshToken = tokens.refreshToken;
    this.expiresAt = tokens.expiresAt;
    this.clientId = clientId;
    return tokens;
  }
}

window.SpotifyClient = SpotifyClient;
