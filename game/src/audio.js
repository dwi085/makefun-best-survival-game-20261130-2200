// Ember Isle — audio.js
// One clear job: every sound the game makes, synthesized live with the
// Web Audio API — no audio files, no network. Short oscillator blips for
// chops, pickups and crafting, a low growl for wolves, a soft crackle loop
// near a campfire. Mute toggles everything.
export function makeAudio() {
  const audio = {
    ctx: null,
    muted: false,
    fireGain: null,
    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.fireGain = this.ctx.createGain();
        this.fireGain.gain.value = 0;
        this.fireGain.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
      }
    },
    blip(freq, dur, type, vol, slideTo) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },
    chop() { this.blip(180, 0.09, 'square', 0.10, 90); },
    pickup() { this.blip(660, 0.12, 'sine', 0.12, 990); },
    craft() { this.blip(330, 0.15, 'triangle', 0.14, 520); this.blip(520, 0.2, 'triangle', 0.10, 780); },
    eat() { this.blip(420, 0.1, 'sine', 0.12, 300); },
    hurt() { this.blip(140, 0.25, 'sawtooth', 0.16, 70); },
    growl() { this.blip(75, 0.5, 'sawtooth', 0.10, 55); },
    wolfDown() { this.blip(220, 0.3, 'square', 0.12, 60); },
    dawn() { this.blip(523, 0.25, 'sine', 0.10, 784); this.blip(784, 0.3, 'sine', 0.08, 1046); },
    dusk() { this.blip(392, 0.3, 'sine', 0.10, 262); },
    // Fire crackle: called every frame near a campfire; volume follows distance.
    setFireLevel(level) {
      if (!this.ctx || !this.fireGain) return;
      const target = this.muted ? 0 : Math.min(0.05, level * 0.05);
      this.fireGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.1);
      if (level > 0.05 && Math.random() < 0.06) {
        const t = this.ctx.currentTime;
        const bufferSize = 2205;
        const buffer = this.ctx.createBuffer(1, bufferSize, 44100);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.fireGain);
        src.start(t);
      }
    },
  };
  return audio;
}
