/**
 * Web Audio API Arcade & Card Sound Synthesizer + Android Haptics
 * Zero external audio assets required; crisp low-latency SFX on Android 10-16.
 */
window.SFX = (() => {
  let ctx = null;
  let muted = false;
  let volume = 0.75;
  let haptics = true;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function configure({ isMuted, vol, useHaptics }) {
    if (typeof isMuted === 'boolean') muted = isMuted;
    if (typeof vol === 'number') volume = Math.max(0, Math.min(1, vol));
    if (typeof useHaptics === 'boolean') haptics = useHaptics;
  }

  function vibe(ms = 12) {
    if (!haptics) return;
    try {
      if (window.Android && typeof window.Android.vibrate === 'function') {
        window.Android.vibrate(ms);
      } else if (navigator.vibrate) {
        navigator.vibrate(ms);
      }
    } catch (_) {}
  }

  function playNoiseBurst(duration, filterFreq, gainScale = 0.25, delay = 0) {
    if (muted || volume <= 0) return;
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * duration));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.value = 1.2;
    const g = c.createGain();
    g.gain.setValueAtTime(gainScale * volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start(t);
  }

  function playTone(freq, endFreq, duration, type = 'triangle', gainScale = 0.2, delay = 0) {
    if (muted || volume <= 0) return;
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    }
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gainScale * volume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  return {
    unlock() {
      ensureCtx();
    },
    configure,
    vibe,
    click() {
      playTone(680, 420, 0.05, 'sine', 0.14);
      vibe(8);
    },
    cardSelect() {
      playTone(520, 760, 0.055, 'triangle', 0.14);
      vibe(10);
    },
    cardPlay() {
      playNoiseBurst(0.075, 1900, 0.28);
      playTone(220, 110, 0.07, 'triangle', 0.18);
      vibe(14);
    },
    cardDeal() {
      playNoiseBurst(0.055, 2400, 0.2);
      playTone(420, 620, 0.04, 'sine', 0.08);
    },
    cardFlip() {
      playNoiseBurst(0.06, 2800, 0.22);
      playTone(320, 640, 0.06, 'sine', 0.12);
      vibe(10);
    },
    shuffle() {
      for (let i = 0; i < 6; i++) {
        playNoiseBurst(0.035, 1800 + i * 160, 0.16, i * 0.045);
      }
      vibe(20);
    },
    trickWin() {
      playTone(440, 554, 0.1, 'triangle', 0.18, 0);
      playTone(554, 659, 0.12, 'triangle', 0.2, 0.08);
      playTone(659, 880, 0.18, 'triangle', 0.22, 0.16);
      vibe(18);
    },
    unoShout() {
      playTone(587.33, 587.33, 0.12, 'sawtooth', 0.2, 0);
      playTone(880, 1046.5, 0.26, 'triangle', 0.26, 0.1);
      vibe(40);
    },
    penalty() {
      playTone(240, 150, 0.18, 'sawtooth', 0.22, 0);
      playTone(170, 110, 0.24, 'sawtooth', 0.22, 0.16);
      vibe(55);
    },
    turnNotify() {
      playTone(523.25, 659.25, 0.12, 'sine', 0.15, 0);
      playTone(659.25, 783.99, 0.14, 'sine', 0.15, 0.09);
    },
    winFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((n, idx) => {
        playTone(n, n * 1.01, 0.22, 'triangle', 0.22, idx * 0.09);
      });
      vibe(60);
    }
  };
})();
