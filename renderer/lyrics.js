// lyrics.js — LRC parser + karaoke sync renderer

class LyricsManager {
  constructor() {
    this.lines = []; // { time: ms, text: string, words: [{time, text}] }
    this.currentLineIndex = -1;
    this.currentWordIndex = -1;
    this.available = false;
  }

  async fetchLyrics(trackName, artistName, durationSeconds) {
    this.lines = [];
    this.currentLineIndex = -1;
    this.currentWordIndex = -1;
    this.available = false;

    try {
      const params = new URLSearchParams({
        track_name: trackName,
        artist_name: artistName
      });
      if (durationSeconds) {
        params.set('duration', Math.round(durationSeconds));
      }

      const response = await fetch(`https://lrclib.net/api/get?${params.toString()}`);
      if (!response.ok) return false;

      const data = await response.json();
      const lrc = data.syncedLyrics;
      if (!lrc) return false;

      this.lines = this.parseLRC(lrc);
      this.available = this.lines.length > 0;
      return this.available;
    } catch (err) {
      console.error('Lyrics fetch error:', err);
      return false;
    }
  }

  parseLRC(lrcText) {
    const lines = [];
    const regex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]\s*(.*)/;

    for (const line of lrcText.split('\n')) {
      const match = line.match(regex);
      if (!match) continue;

      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      let centiseconds = parseInt(match[3], 10);
      if (match[3].length === 2) centiseconds *= 10;

      const timeMs = (minutes * 60 + seconds) * 1000 + centiseconds;
      const text = match[4].trim();

      if (text.length === 0) continue;

      // Split into words for word-level highlighting
      const words = text.split(/\s+/);
      lines.push({ time: timeMs, text, words });
    }

    return lines;
  }

  getCurrentLine(progressMs) {
    if (!this.available || this.lines.length === 0) return null;

    let idx = -1;
    for (let i = 0; i < this.lines.length; i++) {
      if (this.lines[i].time <= progressMs) {
        idx = i;
      } else {
        break;
      }
    }

    this.currentLineIndex = idx;

    if (idx === -1) return null;

    // Estimate word-level timing: distribute evenly across the line duration
    const line = this.lines[idx];
    const nextTime = idx + 1 < this.lines.length ? this.lines[idx + 1].time : line.time + 5000;
    const lineDuration = nextTime - line.time;
    const elapsed = progressMs - line.time;
    const wordCount = line.words.length;

    if (wordCount > 0) {
      const wordDuration = lineDuration / wordCount;
      this.currentWordIndex = Math.min(Math.floor(elapsed / wordDuration), wordCount - 1);
    } else {
      this.currentWordIndex = -1;
    }

    return {
      prev: idx > 0 ? this.lines[idx - 1].text : '',
      current: line,
      next: idx + 1 < this.lines.length ? this.lines[idx + 1].text : '',
      wordIndex: this.currentWordIndex
    };
  }

  renderToDOM(progressMs, elements) {
    const result = this.getCurrentLine(progressMs);

    if (!result) {
      elements.prev.textContent = '';
      elements.current.innerHTML = '';
      elements.next.textContent = '';
      return;
    }

    elements.prev.textContent = result.prev;
    elements.next.textContent = result.next;

    // Build word-level HTML
    const wordsHtml = result.current.words.map((word, i) => {
      const cls = i <= result.wordIndex ? 'lyric-word highlight' : 'lyric-word';
      return `<span class="${cls}">${escapeHtml(word)} </span>`;
    }).join('');

    elements.current.innerHTML = wordsHtml;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

window.LyricsManager = LyricsManager;
