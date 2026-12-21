// ─── NEXORA ACADEMY · Звук NEXORA RAIL (полностью синтезированный) ──────────
// Никаких аудиофайлов: Web Audio синтезирует гудки, стук колёс, двери,
// амбиент (дождь, ветер, птицы) и гул мотора. Контекст создаётся только
// после жеста пользователя. Объявления станций — русская речь speechSynthesis.

export class RailAudio {
  /**
   * @param {() => object} getSettings — провайдер настроек rail-store
   */
  constructor(getSettings) {
    this.getSettings = getSettings || (() => ({}));
    this.ctx = null;
    this.master = null;
    this.trainBus = null;
    this.worldBus = null;
    this.noiseBuf = null;
    this.motor = null;
    this.ambience = { rainGain: null, windGain: null, birdTimer: null };
    this.unlocked = false;
    this._lastClick = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.trainBus = ctx.createGain(); this.trainBus.connect(this.master);
    this.worldBus = ctx.createGain(); this.worldBus.connect(this.master);
    // буфер белого шума (2 секунды)
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    // гул мотора (всегда готов, громкость от скорости)
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 42;
    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.value = 84;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 320;
    const g = ctx.createGain(); g.gain.value = 0;
    osc.connect(lp); osc2.connect(lp); lp.connect(g); g.connect(this.trainBus);
    osc.start(); osc2.start();
    this.motor = { osc, osc2, gain: g, level: 0 };
    this.unlocked = true;
    this.applySettings();
    this._startAmbienceLoops();
  }

  settings() {
    try { return this.getSettings() || {}; } catch { return {}; }
  }

  applySettings() {
    if (!this.ctx) return;
    const s = this.settings();
    const master = s.muted ? 0 : (s.masterVolume ?? 0.8);
    this.master.gain.setTargetAtTime(master, this.ctx.currentTime, 0.05);
    this.trainBus.gain.setTargetAtTime(s.trainVolume ?? 0.8, this.ctx.currentTime, 0.05);
    this.worldBus.gain.setTargetAtTime(s.worldVolume ?? 0.7, this.ctx.currentTime, 0.05);
  }

  _noiseSrc() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    return src;
  }

  _startAmbienceLoops() {
    const ctx = this.ctx;
    // дождь: белый шум через bandpass
    const rain = this._noiseSrc();
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.5;
    const rg = ctx.createGain(); rg.gain.value = 0;
    rain.connect(bp); bp.connect(rg); rg.connect(this.worldBus);
    rain.start();
    // ветер: шум через lowpass с медленным LFO
    const wind = this._noiseSrc();
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const wg = ctx.createGain(); wg.gain.value = 0;
    wind.connect(lp); lp.connect(wg); wg.connect(this.worldBus);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoG = ctx.createGain(); lfoG.gain.value = 120;
    lfo.connect(lfoG); lfoG.connect(lp.frequency);
    wind.start(); lfo.start();
    this.ambience.rainGain = rg;
    this.ambience.windGain = wg;
  }

  /** Амбиент по погоде/времени/месту: дождь, ветер, птицы днём в лесу. */
  setAmbience({ weather = 'sunny', time = 'day', location = 'station' } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rainLvl = weather === 'rain' ? 0.16 : 0;
    const windLvl = weather === 'snow' ? 0.10 : weather === 'fog' ? 0.04 : 0.02;
    this.ambience.rainGain?.gain.setTargetAtTime(rainLvl, t, 0.8);
    this.ambience.windGain?.gain.setTargetAtTime(windLvl, t, 0.8);
    if (this.ambience.birdTimer) { clearTimeout(this.ambience.birdTimer); this.ambience.birdTimer = null; }
    const birdsOn = (weather === 'sunny') && (time === 'day' || time === 'morning') && (location === 'forest' || location === 'station');
    if (birdsOn) {
      const chirp = () => {
        this._birdChirp();
        this.ambience.birdTimer = setTimeout(chirp, 3500 + Math.random() * 5000);
      };
      this.ambience.birdTimer = setTimeout(chirp, 1200);
    }
  }

  _birdChirp() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine';
    const g = ctx.createGain(); g.gain.value = 0;
    const base = 2400 + Math.random() * 1200;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const ts = t + i * 0.14;
      o.frequency.setValueAtTime(base, ts);
      o.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.3), ts + 0.07);
      g.gain.setValueAtTime(0, ts);
      g.gain.linearRampToValueAtTime(0.05, ts + 0.02);
      g.gain.linearRampToValueAtTime(0, ts + 0.11);
    }
    o.connect(g); g.connect(this.worldBus);
    o.start(t); o.stop(t + n * 0.14 + 0.05);
  }

  /** Гул мотора: level 0..1 от скорости. */
  setMotor(level) {
    if (!this.ctx || !this.motor) return;
    const s = this.settings();
    const vol = s.muted ? 0 : Math.min(0.22, Math.max(0, level) * 0.22);
    const t = this.ctx.currentTime;
    this.motor.gain.gain.setTargetAtTime(vol, t, 0.12);
    const f = 42 + Math.max(0, level) * 90;
    this.motor.osc.frequency.setTargetAtTime(f, t, 0.12);
    this.motor.osc2.frequency.setTargetAtTime(f * 2.02, t, 0.12);
  }

  _tone({ freq, freqEnd, type = 'sine', dur = 0.3, vol = 0.2, when = 0, bus = null, vibrato = 0 }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    if (vibrato > 0) {
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.5;
      const lg = ctx.createGain(); lg.gain.value = vibrato;
      lfo.connect(lg); lg.connect(o.frequency);
      lfo.start(t); lfo.stop(t + dur);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.18);
    o.connect(g); g.connect(bus || this.trainBus);
    o.start(t); o.stop(t + dur + 0.15);
  }

  _noiseHit({ dur = 0.1, vol = 0.15, type = 'bandpass', freq = 800, q = 1, when = 0, bus = null }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const src = this._noiseSrc();
    src.playbackRate.value = 0.7 + Math.random() * 0.5;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.setTargetAtTime(0.0001, t + dur * 0.4, dur * 0.3);
    src.connect(f); f.connect(g); g.connect(bus || this.trainBus);
    src.start(t, Math.random()); src.stop(t + dur + 0.2);
  }

  horn(variant = 'electric') {
    if (!this.ctx) return;
    if (variant === 'steam') {
      // свисток паровоза: скользящий тон с вибрато
      this._tone({ freq: 660, freqEnd: 820, type: 'sine', dur: 0.9, vol: 0.16, vibrato: 6 });
      this._tone({ freq: 990, freqEnd: 1180, type: 'sine', dur: 0.9, vol: 0.08, vibrato: 6 });
    } else if (variant === 'diesel') {
      this._tone({ freq: 311, type: 'sawtooth', dur: 0.85, vol: 0.2 });
      this._tone({ freq: 415, type: 'sawtooth', dur: 0.85, vol: 0.16 });
      this._tone({ freq: 622, type: 'sawtooth', dur: 0.85, vol: 0.08 });
    } else {
      // двухтональный электрогудок
      this._tone({ freq: 392, type: 'triangle', dur: 0.8, vol: 0.22 });
      this._tone({ freq: 494, type: 'triangle', dur: 0.8, vol: 0.2 });
    }
  }

  click() {
    if (!this.ctx) return;
    const now = performance.now();
    if (now - this._lastClick < 60) return;
    this._lastClick = now;
    this._noiseHit({ dur: 0.05, vol: 0.10, freq: 2400, q: 1.2 });
    this._noiseHit({ dur: 0.04, vol: 0.07, freq: 1400, when: 0.012 });
  }

  doors() {
    // писк открытия/закрытия + шипение пневматики
    this._tone({ freq: 880, type: 'square', dur: 0.09, vol: 0.06 });
    this._tone({ freq: 880, type: 'square', dur: 0.09, vol: 0.06, when: 0.16 });
    this._noiseHit({ dur: 0.35, vol: 0.08, freq: 3200, type: 'highpass' });
  }

  depart() {
    this._bell(1567, 0.35, 0.12);
    this._bell(1567, 0.35, 0.12, 0.22);
    this._noiseHit({ dur: 0.4, vol: 0.06, freq: 500, type: 'lowpass' });
  }

  stop() {
    this._noiseHit({ dur: 0.7, vol: 0.1, freq: 2600, type: 'highpass' });
    this._tone({ freq: 90, freqEnd: 55, type: 'sine', dur: 0.4, vol: 0.12 });
  }

  couple() {
    this._tone({ freq: 180, type: 'square', dur: 0.12, vol: 0.12 });
    this._noiseHit({ dur: 0.09, vol: 0.14, freq: 900, q: 2 });
    this._tone({ freq: 1244, type: 'sine', dur: 0.18, vol: 0.05, when: 0.03 });
  }

  denied() {
    this._tone({ freq: 138, type: 'sawtooth', dur: 0.22, vol: 0.14 });
  }

  board() {
    // мягкий шум голосов: несколько коротких всплесков
    for (let i = 0; i < 3; i++) this._noiseHit({ dur: 0.18, vol: 0.05, freq: 700 + i * 250, q: 2, when: i * 0.12 });
  }

  dropoff() {
    for (let i = 0; i < 2; i++) this._noiseHit({ dur: 0.16, vol: 0.045, freq: 560 + i * 200, q: 2, when: i * 0.14 });
  }

  _bell(freq, dur, vol, when = 0) {
    this._tone({ freq, type: 'sine', dur, vol, when });
    this._tone({ freq: freq * 2.76, type: 'sine', dur: dur * 0.4, vol: vol * 0.25, when });
  }

  achievement() {
    [523, 659, 784, 1046].forEach((f, i) => this._bell(f, 0.5, 0.12, i * 0.11));
  }

  weatherCue(value) {
    if (value === 'rain') this._noiseHit({ dur: 0.8, vol: 0.05, freq: 1600, q: 0.6, bus: this.worldBus });
    else if (value === 'snow') this._noiseHit({ dur: 0.8, vol: 0.04, freq: 500, type: 'lowpass', bus: this.worldBus });
  }

  // ── Речь (объявления станций) ────────────────────────────────────────────
  speak(text) {
    const s = this.settings();
    if (s.muted || s.announceVoice === false) return;
    if (!('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(String(text).slice(0, 220));
      u.lang = 'ru-RU';
      u.rate = 0.98;
      u.volume = Math.max(0, Math.min(1, s.announceVolume ?? 0.9));
      const voices = window.speechSynthesis.getVoices?.() || [];
      const ru = voices.find(v => /^ru/i.test(v.lang));
      if (ru) u.voice = ru;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch { /* речь недоступна — не критично */ }
  }

  stopSpeaking() {
    try { window.speechSynthesis?.cancel(); } catch { /* noop */ }
  }
}

export function createRailAudio(getSettings) {
  return new RailAudio(getSettings);
}
