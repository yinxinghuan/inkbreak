class FractureAudio {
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

  tone({ from, to = from, duration = 0.1, volume = 0.07, type = "sine", delay = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  launch() {
    this.tone({ from: 260, to: 390, duration: 0.08, volume: 0.09 });
  }

  paddle() {
    this.tone({ from: 190, to: 250, duration: 0.065, volume: 0.07, type: "triangle" });
  }

  crack() {
    this.tone({ from: 620, to: 410, duration: 0.055, volume: 0.045, type: "square" });
  }

  chain(count = 1) {
    const lift = Math.min(7, count) * 28;
    this.tone({ from: 260 + lift, to: 620 + lift, duration: 0.12, volume: Math.min(0.11, 0.065 + count * 0.008), type: "triangle" });
  }

  tier() {
    [240, 360, 540].forEach((frequency, index) => {
      this.tone({ from: frequency, duration: 0.12, volume: 0.075, delay: index * 0.07 });
    });
  }

  prismCharge() {
    this.tone({ from: 330, duration: 0.12, volume: 0.08 });
    this.tone({ from: 495, duration: 0.14, volume: 0.08, delay: 0.07 });
  }

  prism() {
    [280, 420, 630].forEach((frequency, index) => {
      this.tone({ from: frequency, to: frequency * 1.04, duration: 0.14, volume: 0.085, delay: index * 0.075 });
    });
  }

  lost() {
    this.tone({ from: 170, to: 60, duration: 0.24, volume: 0.1, type: "sawtooth" });
  }

  tick() {
    this.tone({ from: 105, duration: 0.04, volume: 0.05 });
  }

  finish(won) {
    const notes = won ? [260, 390, 520, 780] : [180, 96];
    notes.forEach((frequency, index) => {
      this.tone({ from: frequency, duration: won ? 0.16 : 0.21, volume: 0.08, delay: index * 0.08 });
    });
  }
}

export const inkbreakAudio = new FractureAudio();
