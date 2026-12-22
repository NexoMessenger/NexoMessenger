// ─── Локальная модель NEX-агента: Transformers.js внутри Web Worker ───────
// Скачивается один раз на устройство ученика (с Hugging Face, кэш браузера),
// дальше работает без сети, без ключей и без серверов Академии.
// Используется, только когда все внешние бесплатные API недоступны.
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3/dist/transformers.min.js';

env.allowLocalModels = false;

var MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct-ONNX';
var generator = null;
var usedDevice = 'wasm';
var loading = null;

function ensureModel() {
  if (generator) return Promise.resolve(generator);
  if (!loading) {
    loading = (async function () {
      var baseOpts = {
        dtype: 'q4',
        progress_callback: function (p) { self.postMessage({ type: 'progress', progress: p }); }
      };
      try {
        // Сначала пробуем GPU (WebGPU) — в разы быстрее; нет GPU — WASM.
        generator = await pipeline('text-generation', MODEL_ID, Object.assign({ device: 'webgpu' }, baseOpts));
        usedDevice = 'webgpu';
      } catch (e) {
        generator = await pipeline('text-generation', MODEL_ID, baseOpts);
      }
      self.postMessage({ type: 'progress', progress: { status: 'ready' } });
      return generator;
    })();
  }
  return loading;
}

self.onmessage = async function (ev) {
  var data = ev.data || {};
  if (data.type !== 'generate') return;
  try {
    var gen = await ensureModel();
    var out = await gen(data.messages, {
      max_new_tokens: usedDevice === 'webgpu' ? 620 : 170,
      temperature: 0.6,
      top_p: 0.9,
      repetition_penalty: 1.08,
      do_sample: true
    });
    var text = out && out[0] && out[0].generated_text;
    var reply = '';
    if (typeof text === 'string') reply = text;
    else if (Array.isArray(text) && text.length) {
      var last = text[text.length - 1];
      reply = (last && last.content) || '';
    }
    self.postMessage({ type: 'done', id: data.id, text: String(reply || '').trim() });
  } catch (e) {
    self.postMessage({ type: 'error', id: data.id, message: String((e && e.message) || e) });
  }
};
