/**
 * ============================================
 * SOUND MANAGER (sounds.js)
 * ============================================
 * Same sound effects as the original website.
 * Sounds are synthesized with the Web Audio API (no audio files needed).
 */

class SoundManager {
  constructor() {
    this.audioContext = null;
    this.enabled = true;
  }

  /** Create the AudioContext (browsers require a user interaction first) */
  init() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  /**
   * Play a single synthesized tone
   * @param {number} frequency - Hz
   * @param {number} duration - seconds
   * @param {OscillatorType} type - sine | square | triangle | sawtooth
   * @param {number} volume - 0..1
   */
  playTone(frequency, duration, type = 'sine', volume = 0.3) {
    if (!this.enabled || !this.audioContext) return;

    const ctx = this.audioContext;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = type;

    gainNode.gain.setValueAtTime(volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  }

  /** Correct answer: ascending C5 - E5 - G5 */
  playCorrect() {
    this.playTone(523.25, 0.1, 'sine', 0.3);
    setTimeout(() => this.playTone(659.25, 0.1, 'sine', 0.3), 100);
    setTimeout(() => this.playTone(783.99, 0.15, 'sine', 0.3), 200);
  }

  /** Wrong answer: low buzz */
  playWrong() {
    this.playTone(200, 0.3, 'sawtooth', 0.2);
  }

  /** Timer tick */
  playTick() {
    this.playTone(800, 0.05, 'square', 0.1);
  }

  /** Timer warning beep (last seconds) */
  playWarning() {
    this.playTone(600, 0.1, 'square', 0.2);
  }

  /** Time's up: two descending buzzes */
  playTimeUp() {
    this.playTone(300, 0.2, 'sawtooth', 0.3);
    setTimeout(() => this.playTone(200, 0.3, 'sawtooth', 0.3), 200);
  }

  /** Quiz complete fanfare: C5 - E5 - G5 - C6 */
  playComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.2, 'sine', 0.3), i * 150);
    });
  }

  /** Toggle sound on/off */
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
}

// Single shared instance
export const soundManager = new SoundManager();
