// app.js — Main renderer entry point

(async function main() {
  const spotify = new SpotifyClient();
  const lyrics = new LyricsManager();
  const canvas = document.getElementById('visualizer-canvas');
  const visualizer = new Visualizer(canvas);

  const authScreen = document.getElementById('auth-screen');
  const authBtn = document.getElementById('auth-btn');
  const clientIdInput = document.getElementById('client-id-input');
  const trackNameEl = document.getElementById('track-name');
  const trackArtistEl = document.getElementById('track-artist');
  const idleMessage = document.getElementById('idle-message');

  const lyricsElements = {
    prev: document.getElementById('lyrics-prev'),
    current: document.getElementById('lyrics-current'),
    next: document.getElementById('lyrics-next')
  };

  let lyricsVisible = true;
  let lastProgressMs = 0;
  let lastPollTimestamp = Date.now();
  let interpolatedProgress = 0;

  // --- Mouse hover events for click-through ---
  document.body.addEventListener('mouseenter', () => window.electronAPI.mouseEnter());
  document.body.addEventListener('mouseleave', () => window.electronAPI.mouseLeave());

  // --- Toggle lyrics from context menu ---
  window.electronAPI.onToggleLyrics(() => {
    lyricsVisible = !lyricsVisible;
    document.getElementById('lyrics-container').classList.toggle('hidden', !lyricsVisible);
  });

  // --- Noise texture generation ---
  function generateNoiseTexture() {
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = 128;
    noiseCanvas.height = 128;
    const nctx = noiseCanvas.getContext('2d');
    const imageData = nctx.createImageData(128, 128);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const v = Math.random() * 255;
      imageData.data[i] = v;
      imageData.data[i + 1] = v;
      imageData.data[i + 2] = v;
      imageData.data[i + 3] = 255;
    }
    nctx.putImageData(imageData, 0, 0);
    document.getElementById('noise').style.backgroundImage = `url(${noiseCanvas.toDataURL()})`;
  }
  generateNoiseTexture();

  // --- Check auth state ---
  const isAuthed = await spotify.init();

  if (!isAuthed) {
    // Show auth screen
    authScreen.classList.remove('hidden');

    // Pre-fill client ID if saved
    const savedId = await window.electronAPI.getClientId();
    if (savedId) clientIdInput.value = savedId;

    authBtn.addEventListener('click', async () => {
      const clientId = clientIdInput.value.trim();
      if (!clientId) return;

      authBtn.textContent = 'WAITING...';
      authBtn.disabled = true;

      try {
        await spotify.authenticate(clientId);
        authScreen.classList.add('hidden');
        startApp();
      } catch (err) {
        authBtn.textContent = 'RETRY';
        authBtn.disabled = false;
        console.error('Auth failed:', err);
      }
    });
  } else {
    authScreen.classList.add('hidden');
    startApp();
  }

  function startApp() {
    visualizer.start();

    spotify.onTrackChange = async (track) => {
      // Update track info
      trackNameEl.textContent = track.name;
      trackArtistEl.textContent = track.artist;

      // Show main UI
      idleMessage.classList.add('hidden');
      visualizer.setIdle(false);

      // Fetch audio features for real BPM
      const features = await spotify.fetchAudioFeatures(track.id);
      if (features && features.tempo) {
        visualizer.bpm = features.tempo;
        visualizer.beatPhase = 0;
        console.log(`Track BPM: ${features.tempo}`);
      }

      // Fetch lyrics
      const durationSec = Math.round(track.durationMs / 1000);
      const found = await lyrics.fetchLyrics(track.name, track.artist, durationSec);
      if (!found) {
        lyricsElements.prev.textContent = '';
        lyricsElements.current.innerHTML = '<span class="lyric-word dim">No lyrics available</span>';
        lyricsElements.next.textContent = '';
      }
    };

    spotify.onPlaybackUpdate = ({ progressMs, durationMs }) => {
      lastProgressMs = progressMs;
      lastPollTimestamp = Date.now();
    };

    spotify.onPlaybackStopped = () => {
      trackNameEl.textContent = '';
      trackArtistEl.textContent = '';
      idleMessage.classList.remove('hidden');
      visualizer.setIdle(true);

      lyricsElements.prev.textContent = '';
      lyricsElements.current.innerHTML = '';
      lyricsElements.next.textContent = '';
    };

    // Start polling Spotify
    spotify.startPolling(1500);

    // Lyrics sync loop — interpolates progress between polls
    function syncLyrics() {
      if (lyrics.available && lyricsVisible) {
        const elapsed = Date.now() - lastPollTimestamp;
        interpolatedProgress = lastProgressMs + elapsed;
        lyrics.renderToDOM(interpolatedProgress, lyricsElements);
      }
      requestAnimationFrame(syncLyrics);
    }
    syncLyrics();
  }
})();
