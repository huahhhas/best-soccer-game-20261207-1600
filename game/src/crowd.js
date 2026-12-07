// The crowd: dots in the stands that bounce when the excitement spikes, and
// all the sound — cheers, whistles and boot-on-ball thumps — synthesised with
// WebAudio. No audio files, nothing fetched; silence until the first gesture.
import { PITCH, mulberry32 } from './config.js';

export class Crowd {
  constructor() {
    this.excitement = 0.25; // 0 calm .. 1 roaring
    this.muted = false;
    this.audio = null; // AudioContext, created lazily on first user gesture
    this.fans = [];
    const rng = mulberry32(20261207);
    // Fans ring the pitch in the stands, denser behind each goal.
    for (let i = 0; i < 520; i++) {
      const side = Math.floor(rng() * 4);
      let x;
      let y;
      if (side === 0) { // top stand
        x = 40 + rng() * 1200;
        y = 14 + rng() * 66;
      } else if (side === 1) { // bottom stand
        x = 40 + rng() * 1200;
        y = 648 + rng() * 58;
      } else if (side === 2) { // left stand
        x = 12 + rng() * 62;
        y = 100 + rng() * 520;
      } else { // right stand
        x = 1206 + rng() * 62;
        y = 100 + rng() * 520;
      }
      this.fans.push({
        x, y,
        hue: Math.floor(rng() * 360),
        phase: rng() * Math.PI * 2,
        jump: rng(),
      });
    }
  }

  ensureAudio() {
    if (this.audio || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.audio = new AC();
    } catch {
      this.audio = null;
    }
  }

  celebrate() {
    this.excitement = 1;
    this.cheer(1.6);
    this.whistle(0.4);
  }

  whistleFullTime() {
    this.excitement = 0.7;
    this.whistle(1.1);
    this.cheer(0.8);
  }

  // A short roar: shaped white noise through a band-pass filter.
  cheer(seconds) {
    if (!this.audio || this.muted) return;
    try {
      const ctx = this.audio;
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.min(1, i / (ctx.sampleRate * 0.12)) * (1 - i / len);
        data[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
    } catch {
      /* sound is decoration; a failure never stops the game */
    }
  }

  // A referee's whistle: two quick peeps, or one long blast.
  whistle(seconds) {
    if (!this.audio || this.muted) return;
    try {
      const ctx = this.audio;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 2350;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.03);
      gain.gain.setValueAtTime(0.12, ctx.currentTime + seconds - 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      /* ignore */
    }
  }

  // Boot on ball: a low thump.
  kick(power) {
    if (!this.audio || this.muted) return;
    try {
      const ctx = this.audio;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.09);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.25 * power, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.11);
    } catch {
      /* ignore */
    }
  }

  update(dt) {
    this.excitement = Math.max(0.18, this.excitement - dt * 0.25);
  }

  draw(ctx, time) {
    const exc = this.excitement;
    for (const f of this.fans) {
      // Excited fans jump; calm ones sway gently.
      const jump = exc > 0.55 ? Math.abs(Math.sin(time * 9 + f.phase)) * 7 * f.jump * exc : Math.sin(time * 1.4 + f.phase) * 0.8;
      ctx.fillStyle = `hsl(${f.hue} 65% ${exc > 0.55 ? 62 : 52}%)`;
      ctx.beginPath();
      ctx.arc(f.x, f.y - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mexican wave: a bright band travelling around the stands after a goal.
    if (exc > 0.6) {
      const waveX = ((time * 260) % 1400) - 60;
      ctx.save();
      ctx.globalAlpha = (exc - 0.6) * 0.9;
      ctx.fillStyle = '#facc15';
      for (const f of this.fans) {
        if (Math.abs(f.x - waveX) < 26) {
          ctx.beginPath();
          ctx.arc(f.x, f.y - 8, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    void PITCH;
  }
}
