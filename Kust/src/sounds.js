// Процедурные звуки (WebAudio, без внешних ассетов — ничего чужого не используется).
// Синтезированные эффекты без аудиофайлов: удары, крафт, интерфейс и шум работающего Recycler.

export class Sounds {
  constructor() {
    this.ctx = null;
    this.master = null;
    this._noiseBuf = null;
    this._recyclerLoop = null;
    this.recyclerActive = false;
    this._unlock = () => this._init();
    window.addEventListener('pointerdown', this._unlock);
    window.addEventListener('keydown', this._unlock);
  }

  _init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (this.recyclerActive) this._startRecyclerLoop();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      // общий буфер белого шума
      const len = this.ctx.sampleRate * 0.5;
      this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this._noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      window.removeEventListener('pointerdown', this._unlock);
      window.removeEventListener('keydown', this._unlock);
      if (this.recyclerActive) this._startRecyclerLoop();
    } catch { /* без звука — не страшно; следующий жест повторит попытку */ }
  }

  _noise({ dur = 0.15, freq = 800, q = 1, gain = 0.5, type = 'bandpass', decay = true }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    if (decay) g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + dur + 0.02);
  }

  _tone({ f0 = 440, f1 = null, dur = 0.15, gain = 0.25, type = 'sine', delay = 0 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  setRecyclerActive(active) {
    this.recyclerActive = !!active;
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.recyclerActive) this._startRecyclerLoop();
    else this._stopRecyclerLoop();
  }

  _startRecyclerLoop() {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this._noiseBuf || this._recyclerLoop) return;
    const nodes = [];
    const sources = [];
    const makeGain = (value) => {
      const node = ctx.createGain();
      nodes.push(node);
      node.gain.value = value;
      return node;
    };
    try {
      const output = makeGain(0);
      output.gain.setValueAtTime(0, ctx.currentTime);
      output.gain.linearRampToValueAtTime(0.36, ctx.currentTime + 0.18);
      output.connect(this.master);

      const motor = ctx.createOscillator();
      nodes.push(motor);
      sources.push(motor);
      motor.type = 'triangle';
      motor.frequency.value = 58;
      const motorFilter = ctx.createBiquadFilter();
      nodes.push(motorFilter);
      motorFilter.type = 'lowpass';
      motorFilter.frequency.value = 170;
      motorFilter.Q.value = 0.8;
      const motorGain = makeGain(0.12);
      motor.connect(motorFilter);
      motorFilter.connect(motorGain);
      motorGain.connect(output);
      motor.start();

      const grind = ctx.createBufferSource();
      nodes.push(grind);
      sources.push(grind);
      grind.buffer = this._noiseBuf;
      grind.loop = true;
      const grindFilter = ctx.createBiquadFilter();
      nodes.push(grindFilter);
      grindFilter.type = 'bandpass';
      grindFilter.frequency.value = 620;
      grindFilter.Q.value = 0.7;
      const grindGain = makeGain(0.32);
      grind.connect(grindFilter);
      grindFilter.connect(grindGain);
      grindGain.connect(output);
      grind.start();

      const wobble = ctx.createOscillator();
      nodes.push(wobble);
      sources.push(wobble);
      wobble.frequency.value = 1.7;
      const wobbleDepth = makeGain(125);
      wobble.connect(wobbleDepth);
      wobbleDepth.connect(grindFilter.frequency);
      wobble.start();

      this._recyclerLoop = { output, nodes, sources };
    } catch {
      for (const source of sources) {
        try { source.stop(); } catch {}
      }
      for (const node of nodes) {
        try { node.disconnect(); } catch {}
      }
    }
  }

  _stopRecyclerLoop() {
    const loop = this._recyclerLoop;
    if (!loop) return;
    this._recyclerLoop = null;
    const ctx = this.ctx;
    const stopAt = (ctx?.currentTime || 0) + 0.14;
    try {
      loop.output.gain.cancelScheduledValues(ctx.currentTime);
      loop.output.gain.setValueAtTime(loop.output.gain.value, ctx.currentTime);
      loop.output.gain.linearRampToValueAtTime(0.0001, stopAt);
    } catch {}

    let remaining = loop.sources.length;
    const disconnect = () => {
      for (const node of loop.nodes) {
        try { node.disconnect(); } catch {}
      }
    };
    for (const source of loop.sources) {
      source.onended = () => {
        source.onended = null;
        remaining--;
        if (remaining <= 0) disconnect();
      };
      try { source.stop(stopAt); }
      catch {
        remaining--;
      }
    }
    if (remaining <= 0) disconnect();
  }

  // удар в дерево — глухой «чок»
  chop() {
    this._noise({ dur: 0.13, freq: 420, q: 1.2, gain: 0.7 });
    this._tone({ f0: 130, f1: 70, dur: 0.1, gain: 0.3, type: 'triangle' });
  }

  // удар в камень — звонкий щелчок
  tick() {
    this._noise({ dur: 0.07, freq: 2400, q: 3, gain: 0.45, type: 'highpass' });
    this._tone({ f0: 950, f1: 600, dur: 0.07, gain: 0.16, type: 'square' });
  }

  // сбор ягод — мягкий шорох
  pluck() {
    this._noise({ dur: 0.1, freq: 1500, q: 1, gain: 0.3 });
    this._tone({ f0: 520, f1: 760, dur: 0.09, gain: 0.12 });
  }

  craft() {
    this._tone({ f0: 520, dur: 0.08, gain: 0.2 });
    this._tone({ f0: 780, dur: 0.1, gain: 0.2, delay: 0.07 });
  }

  place() {
    this._noise({ dur: 0.16, freq: 300, q: 0.8, gain: 0.6, type: 'lowpass' });
    this._tone({ f0: 110, f1: 60, dur: 0.14, gain: 0.35, type: 'triangle' });
  }

  eat() {
    this._noise({ dur: 0.07, freq: 1800, q: 1.5, gain: 0.4 });
    this._noise({ dur: 0.07, freq: 1400, q: 1.5, gain: 0.35 });
    this._noise({ dur: 0.09, freq: 1100, q: 1.5, gain: 0.3 });
  }

  swing() {
    this._noise({ dur: 0.12, freq: 900, q: 0.6, gain: 0.22, type: 'bandpass' });
  }

  metalHit() {
    this._noise({ dur: 0.09, freq: 2600, q: 4, gain: 0.38, type: 'highpass' });
    this._tone({ f0: 680, f1: 310, dur: 0.13, gain: 0.18, type: 'triangle' });
  }

  pickup() {
    this._tone({ f0: 540, f1: 880, dur: 0.08, gain: 0.17, type: 'sine' });
    this._tone({ f0: 760, f1: 1040, dur: 0.07, gain: 0.12, type: 'triangle', delay: 0.045 });
  }

  hurt() {
    this._tone({ f0: 220, f1: 110, dur: 0.22, gain: 0.3, type: 'sawtooth' });
    this._noise({ dur: 0.12, freq: 600, q: 1, gain: 0.3 });
  }

  death() {
    this._tone({ f0: 320, f1: 70, dur: 0.9, gain: 0.3, type: 'sawtooth' });
    this._tone({ f0: 160, f1: 45, dur: 1.1, gain: 0.25, type: 'triangle', delay: 0.1 });
  }

  bow() {
    // натяжение и щелчок тетивы
    this._noise({ dur: 0.07, freq: 2400, q: 2.2, gain: 0.28, type: 'bandpass' });
    this._tone({ f0: 540, f1: 170, dur: 0.13, gain: 0.16, type: 'triangle' });
  }

  rifle() {
    // сухой щелок + звук выстрела (своя синтезировка, чужие записи не используются)
    this._noise({ dur: 0.03, freq: 3200, q: 1.4, gain: 0.22, type: 'bandpass' });
    this._noise({ dur: 0.16, freq: 900, q: 0.6, gain: 0.4, type: 'lowpass' });
    this._tone({ f0: 220, f1: 60, dur: 0.22, gain: 0.24, type: 'square' });
  }

  shipHorn() {
    // Низкий многоголосый туманный гудок: одинаково слышен по всему острову.
    this._tone({ f0: 110, f1: 96, dur: 2.8, gain: 0.28, type: 'sawtooth' });
    this._tone({ f0: 146.8, f1: 130, dur: 2.8, gain: 0.2, type: 'triangle', delay: 0.06 });
    this._tone({ f0: 73.4, f1: 68, dur: 2.6, gain: 0.16, type: 'sine', delay: 0.03 });
    this._tone({ f0: 220, f1: 180, dur: 1.55, gain: 0.055, type: 'triangle', delay: 0.12 });
  }

  ui() {
    this._tone({ f0: 660, f1: 520, dur: 0.05, gain: 0.14, type: 'square' });
  }
}
