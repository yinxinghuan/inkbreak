class InkbreakAudio {
  constructor() {
    this.context = null;
    this.muted = new URLSearchParams(location.search).get("mute") === "1";
  }

  unlock() {
    if (this.muted) return;
    try {
      this.context ||= new (window.AudioContext || window.webkitAudioContext)();
      if (this.context.state === "suspended") this.context.resume();
    } catch {
      this.muted = true;
    }
  }

  tone({ from, to = from, duration = 0.1, volume = 0.08, type = "sine", delay = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  launch() {
    this.tone({ from: 240, to: 360, duration: 0.09, volume: 0.11 });
  }

  paddle() {
    this.tone({ from: 170, to: 230, duration: 0.07, volume: 0.08, type: "triangle" });
  }

  wet() {
    this.tone({ from: 124, to: 105, duration: 0.12, volume: 0.07, type: "sine" });
  }

  hit(flow = 1) {
    const shift = (flow - 1) * 35;
    this.tone({ from: 260 + shift, to: 420 + shift, duration: 0.15, volume: 0.11, type: "triangle" });
  }

  flow(level) {
    const base = 280 + level * 34;
    this.tone({ from: base, duration: 0.08, volume: 0.065 });
    this.tone({ from: base * 1.25, duration: 0.08, volume: 0.065, delay: 0.045 });
  }

  bleed() {
    [220, 330, 495].forEach((frequency, index) => {
      this.tone({ from: frequency, to: frequency * 1.03, duration: 0.16, volume: 0.09, delay: index * 0.09 });
    });
  }

  lost() {
    this.tone({ from: 180, to: 70, duration: 0.26, volume: 0.11, type: "sawtooth" });
  }

  tick() {
    this.tone({ from: 95, duration: 0.045, volume: 0.055 });
  }

  finish(won) {
    const notes = won ? [260, 330, 410, 520] : [190, 118];
    notes.forEach((frequency, index) => {
      this.tone({ from: frequency, duration: won ? 0.18 : 0.22, volume: 0.09, delay: index * 0.09 });
    });
  }
}

export const inkbreakAudio = new InkbreakAudio();
