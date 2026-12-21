// ─── NEXORA ACADEMY · Гид NEX ───────────────────────────────────────────────
// Оригинальный робот-наставник: SVG-маскот с состояниями, стеклянная карточка
// поверх редактора, спотлайт-подсветка цели, пошаговый тур, подсказки по
// уровням и озвучка на русском (Web Speech API, только по действию ученика).
// Гид НЕ пишет код за ученика: объяснение → попытка → подсказка → ещё
// подсказка → готовый пример только по явному запросу.

import { icon, esc, getSettings, updateSettings } from './core-academy.js';

export const NEX_STATES = ['calm', 'talking', 'thinking', 'joyful', 'explaining', 'pointing', 'congratulating', 'error'];

function nexSvg() {
  return `
  <svg class="nex-svg" viewBox="0 0 120 130" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="nexBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#22352B"/><stop offset=".5" stop-color="#0B120E"/><stop offset="1" stop-color="#16241C"/>
      </linearGradient>
      <linearGradient id="nexFace" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0E2A1D"/><stop offset="1" stop-color="#06110B"/>
      </linearGradient>
      <radialGradient id="nexGlow" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#00FF88" stop-opacity=".55"/><stop offset="1" stop-color="#00FF88" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="60" cy="118" rx="30" ry="7" fill="#00FF88" opacity=".18"/>
    <circle cx="60" cy="60" r="52" fill="url(#nexGlow)"/>
    <path class="nex-arm nex-arm-l" d="M18 78 q-8 14 2 22" stroke="#2E4A3A" stroke-width="7" stroke-linecap="round" fill="none"/>
    <path class="nex-arm nex-arm-r" d="M102 78 q8 14 -2 22" stroke="#2E4A3A" stroke-width="7" stroke-linecap="round" fill="none"/>
    <rect x="34" y="86" width="52" height="30" rx="14" fill="url(#nexBody)" stroke="#35503F" stroke-width="1.5"/>
    <circle cx="60" cy="101" r="6" fill="#00FF88" class="nex-core"/>
    <rect x="57" y="16" width="6" height="12" rx="3" fill="#35503F"/>
    <circle cx="60" cy="13" r="5" fill="#8AFFCB" class="nex-antenna"/>
    <rect x="22" y="26" width="76" height="58" rx="24" fill="url(#nexBody)" stroke="#3D5C49" stroke-width="1.5"/>
    <rect x="30" y="34" width="60" height="42" rx="17" fill="url(#nexFace)" stroke="rgba(0,255,136,.35)"/>
    <g class="nex-eyes">
      <circle class="nex-eye nex-eye-l" cx="47" cy="52" r="6" fill="#00FF88"/>
      <circle class="nex-eye nex-eye-r" cx="73" cy="52" r="6" fill="#00FF88"/>
      <circle class="nex-pupil nex-pupil-l" cx="47" cy="52" r="2.4" fill="#03210F"/>
      <circle class="nex-pupil nex-pupil-r" cx="73" cy="52" r="2.4" fill="#03210F"/>
    </g>
    <rect class="nex-mouth" x="52" y="66" width="16" height="4" rx="2" fill="#8AFFCB"/>
    <rect x="30" y="30" width="26" height="10" rx="5" fill="#FFFFFF" opacity=".10"/>
    <path class="nex-ear nex-ear-l" d="M22 48 h-5 v14 h5" fill="#2E4A3A"/>
    <path class="nex-ear nex-ear-r" d="M98 48 h5 v14 h-5" fill="#2E4A3A"/>
  </svg>`;
}

function simpleText(step) {
  if (step.simple) return step.simple;
  const sentences = String(step.text || '').split(/(?<=[.!?])\s+/).filter(Boolean);
  return sentences.length > 1 ? sentences[0] : step.text;
}

export class NexGuide {
  constructor({ lesson, container, hints = () => [], solution = '', onDisable = null, onEvent = null } = {}) {
    this.lesson = lesson;
    this.container = container;
    this.getHints = hints;
    this.solution = solution;
    this.onDisable = onDisable;
    this.onEvent = onEvent;
    this.steps = lesson?.guide || [];
    this.index = 0;
    this.hintLevel = 0;
    this.waitingFor = null;
    this.enabled = getSettings().guide !== false;
    this.typing = null;
    this.speaking = false;
    this.active = false;
    this.collapsed = false;
    this._build();
    this._reposition = () => this._placeSpotlight();
    window.addEventListener('resize', this._reposition);
    window.addEventListener('scroll', this._reposition, true);
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'nex-wrap';
    wrap.innerHTML = `
      <div class="nex-spot" hidden></div>
      <div class="nex-arrow" hidden></div>
      <button type="button" class="nex-fab" hidden aria-label="Показать помощника NEX">${nexSvg()}</button>
      <div class="nex-card glass" hidden>
        <div class="nex-card-head">
          <div class="nex-mascot" data-state="calm">${nexSvg()}</div>
          <div class="nex-head-text">
            <strong>NEX</strong>
            <span class="nex-state-label">Твой наставник</span>
          </div>
          <button type="button" class="nex-icon-btn" data-act="collapse" title="Свернуть">${icon('chevronDown', 16)}</button>
        </div>
        <p class="nex-text"></p>
        <div class="nex-hint-zone" hidden></div>
        <div class="nex-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-act="back">${icon('arrowLeft', 14)} Назад</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="simpler">Объясни проще</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="hint">Ещё подсказка</button>
          <button type="button" class="btn btn-primary btn-sm" data-act="next">Далее ${icon('arrowRight', 14)}</button>
        </div>
        <div class="nex-actions nex-actions-sub">
          <button type="button" class="nex-text-btn" data-act="voice">${icon('volume', 14)} <span>Озвучить</span></button>
          <button type="button" class="nex-text-btn" data-act="understood">Я понял</button>
          <button type="button" class="nex-text-btn" data-act="skip">Пропустить тур</button>
          <button type="button" class="nex-text-btn danger" data-act="disable">Отключить гида</button>
        </div>
        <div class="nex-progress"></div>
      </div>`;
    this.container.appendChild(wrap);
    this.root = wrap;
    this.spot = wrap.querySelector('.nex-spot');
    this.arrow = wrap.querySelector('.nex-arrow');
    this.card = wrap.querySelector('.nex-card');
    this.fab = wrap.querySelector('.nex-fab');
    this.mascot = wrap.querySelector('.nex-mascot');
    this.textEl = wrap.querySelector('.nex-text');
    this.hintZone = wrap.querySelector('.nex-hint-zone');
    this.progressEl = wrap.querySelector('.nex-progress');
    this.nextBtn = wrap.querySelector('[data-act="next"]');
    this.backBtn = wrap.querySelector('[data-act="back"]');

    wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (this.fab.contains(e.target)) { this.expand(); return; }
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'next' || act === 'understood') this._advance();
      else if (act === 'back') this.showStep(this.index - 1);
      else if (act === 'simpler') { this.stopVoice(); this._typeText(simpleText(this.steps[this.index] || {})); this._setState('explaining'); }
      else if (act === 'hint') this._showHint();
      else if (act === 'voice') this._toggleVoice(btn);
      else if (act === 'collapse') this.collapse();
      else if (act === 'skip') this.finishTour();
      else if (act === 'disable') this.disable();
    });
    this.textEl.addEventListener('click', () => this._finishTyping());
  }

  setState(state) { this._setState(state); }
  _setState(state) {
    if (!this.mascot) return;
    this.mascot.dataset.state = state;
    const labels = {
      calm: 'Твой наставник', talking: 'Рассказываю…', thinking: 'Думаю…', joyful: 'Отлично!',
      explaining: 'Объясняю проще', pointing: 'Смотри сюда', congratulating: 'Задание выполнено!', error: 'Разберём ошибку'
    };
    const lab = this.mascot.closest('.nex-card')?.querySelector('.nex-state-label');
    if (lab) lab.textContent = labels[state] || labels.calm;
  }

  start() {
    if (!this.enabled || !this.steps.length) return;
    this.active = true;
    this.card.hidden = false;
    this.fab.hidden = true;
    this.showStep(0);
  }

  showStep(i) {
    if (i < 0 || i >= this.steps.length) { this.finishTour(); return; }
    this.index = i;
    this.hintLevel = 0;
    this.hintZone.hidden = true;
    this.hintZone.innerHTML = '';
    const step = this.steps[i];
    this.waitingFor = step.wait || null;
    this._typeText(step.text || '');
    this._setState(step.target === 'run-button' || step.target === 'terminal' || step.target === 'result' ? 'pointing' : 'talking');
    this.backBtn.disabled = i === 0;
    this.nextBtn.disabled = !!step.wait;
    this.nextBtn.innerHTML = step.wait ? 'Жду от тебя действие…' : `Далее ${icon('arrowRight', 14)}`;
    this.progressEl.textContent = `Шаг ${i + 1} из ${this.steps.length}`;
    this._spotlight(step.target);
    if (getSettings().voice) this.speak(step.text || '');
    this.onEvent?.('step', { index: i, step });
  }

  _advance() {
    if (this.waitingFor) return;
    this.showStep(this.index + 1);
  }

  notify(kind) {
    if (!this.active) return;
    const step = this.steps[this.index];
    if (!step?.wait) return;
    const matches =
      (step.wait === 'code' && kind === 'code') ||
      (step.wait === 'run' && (kind === 'run' || kind === 'run-ok')) ||
      (step.wait === 'check' && kind === 'check-ok');
    if (!matches) return;
    this.waitingFor = null;
    this.nextBtn.disabled = false;
    this.nextBtn.innerHTML = `Далее ${icon('arrowRight', 14)}`;
    this._setState('joyful');
    setTimeout(() => { if (this.active && !this.waitingFor) this._advance(); }, 900);
  }

  reactSuccess(text = 'Задание выполнено! Отличная работа — урок засчитан, XP начислен.') {
    if (!this.enabled) return;
    this.active = true;
    this.card.hidden = false;
    this.fab.hidden = true;
    this.clearSpotlight();
    this._setState('congratulating');
    this._typeText(text);
    this.progressEl.textContent = 'Успех!';
    this.nextBtn.disabled = false;
    this.nextBtn.innerHTML = 'Продолжить';
    this.waitingFor = null;
    if (getSettings().voice) this.speak(text);
  }

  reactError(text) {
    if (!this.enabled) return;
    this.active = true;
    this.card.hidden = false;
    this.fab.hidden = true;
    this._setState('error');
    this._typeText(text);
    this.progressEl.textContent = 'Не сдавайся — разберёмся вместе.';
  }

  finishTour() {
    this.active = false;
    this.waitingFor = null;
    this.card.hidden = true;
    this.fab.hidden = false;
    this.clearSpotlight();
    this.stopVoice();
    this._setState('calm');
  }

  collapse() {
    this.card.hidden = true;
    this.fab.hidden = false;
    this.collapsed = true;
  }
  expand() {
    this.collapsed = false;
    this.fab.hidden = true;
    this.card.hidden = false;
    this._placeSpotlight();
  }

  disable() {
    updateSettings({ guide: false });
    this.enabled = false;
    this.root.hidden = true;
    this.clearSpotlight();
    this.stopVoice();
    this.onDisable?.();
  }

  enable() {
    updateSettings({ guide: true });
    this.enabled = true;
    this.root.hidden = false;
    this.fab.hidden = false;
    this.card.hidden = true;
  }

  _showHint() {
    const hints = this.getHints() || [];
    const zone = this.hintZone;
    zone.hidden = false;
    if (this.hintLevel < hints.length) {
      const text = hints[this.hintLevel];
      this.hintLevel++;
      zone.innerHTML = `<div class="nex-hint">${icon('lightbulb', 14)} <span>${esc(text)}</span></div>`;
      this._setState('thinking');
      if (getSettings().voice) this.speak(text);
      return;
    }
    // Все подсказки исчерпаны — готовый пример только по явному запросу.
    if (this.solution) {
      zone.innerHTML = `<div class="nex-hint nex-solution">
        <span>Вот готовый пример решения:</span>
        <pre>${esc(this.solution)}</pre>
        <button type="button" class="btn btn-ghost btn-sm" data-apply-solution>Вставить в редактор</button>
      </div>`;
      const btn = zone.querySelector('[data-apply-solution]');
      if (btn) btn.addEventListener('click', () => {
        this.onEvent?.('apply-solution', { solution: this.solution });
      });
      this._setState('explaining');
    } else {
      zone.innerHTML = `<div class="nex-hint">${icon('lightbulb', 14)} <span>Попробуй ещё раз — ошибка подскажет, где остановиться.</span></div>`;
    }
  }

  _typeText(text) {
    this._finishTyping();
    const full = String(text || '');
    let i = 0;
    this.textEl.textContent = '';
    this.typing = setInterval(() => {
      i += 2;
      this.textEl.textContent = full.slice(0, i);
      if (i >= full.length) this._finishTyping();
    }, 14);
    this._fullText = full;
  }
  _finishTyping() {
    if (this.typing) { clearInterval(this.typing); this.typing = null; if (this._fullText) this.textEl.textContent = this._fullText; }
  }

  _targetEl(target) {
    if (!target) return null;
    return document.querySelector(`[data-guide="${target}"]`);
  }

  _spotlight(target) {
    const el = this._targetEl(target);
    if (!el) { this.clearSpotlight(); return; }
    this._litEl = el;
    el.classList.add('guide-lit');
    this.spot.hidden = false;
    this.arrow.hidden = false;
    requestAnimationFrame(() => this._placeSpotlight());
  }

  _placeSpotlight() {
    if (!this._litEl || this.spot.hidden) return;
    const r = this._litEl.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const pad = 6;
    Object.assign(this.spot.style, {
      left: `${r.left - pad}px`, top: `${r.top - pad}px`,
      width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px`
    });
    Object.assign(this.arrow.style, {
      left: `${Math.min(r.left + r.width / 2, window.innerWidth - 30) - 11}px`,
      top: `${Math.max(8, r.top - 30)}px`
    });
  }

  clearSpotlight() {
    this.spot.hidden = true;
    this.arrow.hidden = true;
    if (this._litEl) this._litEl.classList.remove('guide-lit');
    this._litEl = null;
  }

  // ─── Озвучка (Web Speech API, русский) ────────────────────────────────────
  _russianVoice() {
    const voices = window.speechSynthesis?.getVoices() || [];
    return voices.find(v => v.lang?.toLowerCase().startsWith('ru')) || null;
  }

  _toggleVoice(btn) {
    if (this.speaking) { this.stopVoice(); return; }
    const settings = getSettings();
    if (!settings.voice) updateSettings({ voice: true });
    const text = this.textEl.textContent || this._fullText || '';
    this.speak(text);
    const label = btn.querySelector('span');
    if (label) label.textContent = 'Стоп';
    setTimeout(() => { if (label && !this.speaking) label.textContent = 'Озвучить'; }, 300);
  }

  speak(text) {
    if (!('speechSynthesis' in window) || !text) return;
    this.stopVoice();
    const settings = getSettings();
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = 'ru-RU';
    const voice = this._russianVoice();
    if (voice) u.voice = voice;
    u.rate = settings.voiceRate || 0.98;
    u.pitch = 1.05;
    u.volume = 0.9;
    u.onstart = () => { this.speaking = true; this.mascot?.classList.add('speaking'); this._setState('talking'); };
    const done = () => { this.speaking = false; this.mascot?.classList.remove('speaking'); };
    u.onend = done; u.onerror = done;
    try { window.speechSynthesis.speak(u); } catch {}
  }

  stopVoice() {
    if ('speechSynthesis' in window) { try { window.speechSynthesis.cancel(); } catch {} }
    this.speaking = false;
    this.mascot?.classList.remove('speaking');
  }

  destroy() {
    this.clearSpotlight();
    this.stopVoice();
    this._finishTyping();
    window.removeEventListener('resize', this._reposition);
    window.removeEventListener('scroll', this._reposition, true);
    this.root?.remove();
  }
}
