// Alley Kickabout — every sound is synthesised in the browser with WebAudio: a
// referee's whistle, the thump of a kick, a goal cheer and the crowd's murmur.
// No audio files, no network, and nothing plays until the first user gesture.
export class Sounds {
  constructor() {
    this.ctx = null;
    this.crowd = null;
    this.enabled = true;
  }

  /** Created lazily on the first gesture, so autoplay rules never block the game. */
  ensure() {
    if (this.ctx) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(frequency, seconds, type, gainValue, when = 0) {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  noise(seconds, gainValue, lowpass = 1200, when = 0) {
    if (!this.ctx || !this.enabled) return;
    const start = this.ctx.currentTime + when;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start(start);
    source.stop(start + seconds);
  }

  /** Two short blasts: kickoff and full time. */
  whistle(long = false) {
    this.tone(2350, long ? 0.9 : 0.35, 'square', 0.05);
    this.tone(2480, long ? 0.9 : 0.35, 'square', 0.03);
    if (long) this.tone(2350, 0.9, 'square', 0.05, 1.0);
  }

  kick() {
    this.noise(0.09, 0.22, 500);
    this.tone(110, 0.1, 'sine', 0.25);
  }

  /** A rising cheer: crowd noise plus three bright notes. */
  goal() {
    this.noise(1.6, 0.16, 1800);
    this.tone(523, 0.5, 'triangle', 0.12);
    this.tone(659, 0.5, 'triangle', 0.12, 0.12);
    this.tone(784, 0.9, 'triangle', 0.14, 0.24);
  }

  click() {
    this.tone(660, 0.06, 'sine', 0.08);
  }

  /** A soft looped murmur under play; started once, kept quiet. */
  startCrowd() {
    if (!this.ctx || this.crowd) return;
    const length = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.5;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.02;
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start();
    this.crowd = source;
  }
}
