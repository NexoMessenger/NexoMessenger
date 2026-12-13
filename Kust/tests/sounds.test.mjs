import test from 'node:test';
import assert from 'node:assert/strict';
import { Sounds } from '../src/sounds.js';

class FakeAudioParam {
  constructor() { this.value = 0; this.events = []; }
  setValueAtTime(value, time) { this.value = value; this.events.push(['set', value, time]); }
  linearRampToValueAtTime(value, time) { this.value = value; this.events.push(['linear', value, time]); }
  exponentialRampToValueAtTime(value, time) { this.value = value; this.events.push(['exponential', value, time]); }
  cancelScheduledValues(time) { this.events.push(['cancel', time]); }
}

class FakeAudioNode {
  constructor() { this.connections = []; this.disconnected = false; }
  connect(destination) { this.connections.push(destination); return destination; }
  disconnect() { this.disconnected = true; }
}

class FakeAudioSource extends FakeAudioNode {
  constructor() { super(); this.frequency = new FakeAudioParam(); this.started = false; this.stopTime = null; }
  start() { this.started = true; }
  stop(time) { this.stopTime = time; }
}

class FakeAudioContext {
  constructor() {
    this.state = 'running';
    this.currentTime = 10;
    this.sampleRate = 8000;
    this.destination = new FakeAudioNode();
    this.sources = [];
  }
  createGain() {
    const node = new FakeAudioNode();
    node.gain = new FakeAudioParam();
    return node;
  }
  createBiquadFilter() {
    const node = new FakeAudioNode();
    node.frequency = new FakeAudioParam();
    node.Q = new FakeAudioParam();
    return node;
  }
  createOscillator() {
    const source = new FakeAudioSource();
    this.sources.push(source);
    return source;
  }
  createBufferSource() {
    const source = new FakeAudioSource();
    this.sources.push(source);
    return source;
  }
  createBuffer(_channels, length) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
  resume() { this.state = 'running'; return Promise.resolve(); }
}

test('Recycler grinding loop starts idempotently after audio unlock and fades out on stop', (t) => {
  const previousWindow = globalThis.window;
  const listeners = new Map();
  globalThis.window = {
    AudioContext: FakeAudioContext,
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: (type, listener) => {
      if (listeners.get(type) === listener) listeners.delete(type);
    },
  };
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });

  const sounds = new Sounds();
  sounds.setRecyclerActive(true);
  assert.equal(sounds._recyclerLoop, null, 'audio waits for a user gesture instead of violating autoplay policy');
  listeners.get('pointerdown')();

  const loop = sounds._recyclerLoop;
  assert.ok(loop, 'the active state starts a persistent machine sound after the context is unlocked');
  assert.equal(loop.sources.length, 3, 'one loop uses one motor, one noise bed, and one slow grind modulation');
  assert.ok(loop.sources.every(source => source.started));
  assert.equal(loop.output.gain.value, 0.36, 'the continuous loop fades in instead of clicking on');
  assert.strictEqual(sounds._recyclerLoop, loop);

  sounds.setRecyclerActive(true);
  assert.strictEqual(sounds._recyclerLoop, loop, 'duplicate active snapshots do not create overlapping loops');
  sounds.setRecyclerActive(false);
  assert.equal(sounds._recyclerLoop, null);
  assert.ok(loop.sources.every(source => source.stopTime === 10.14), 'all loop sources stop after the short fade-out');
  assert.equal(loop.output.gain.value, 0.0001);
});
