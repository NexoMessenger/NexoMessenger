// Управление: виртуальный джойстик (левая часть экрана), обзор (правая),
// кнопки, клавиатура для ПК. Всё на Pointer Events — работает и тач, и мышь.

export class Controls {
  constructor({ layer, joystick, knob, btnAction, btnJump }) {
    this.move = { x: 0, y: 0 };
    this.lookDX = 0; this.lookDY = 0;
    this.jumpQueued = false;
    this.actionHeld = false;
    this.actionCanceled = false;
    this.sprint = false;
    this.joystickSprint = false;
    this.keys = new Set();

    this.joyPointer = null;
    this.lookPointer = null;
    this.joyOrigin = { x: 0, y: 0 };
    this.lastLook = { x: 0, y: 0 };

    // --- джойстик / обзор ---
    layer.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const zone = window.innerWidth * 0.42;
      if (e.clientX < zone && this.joyPointer === null) {
        this.joyPointer = e.pointerId;
        this.joyOrigin = { x: e.clientX, y: e.clientY };
        joystick.style.left = (e.clientX - 65) + 'px';
        joystick.style.top = (e.clientY - 65) + 'px';
        joystick.classList.add('on');
        knob.style.transform = 'translate(0px,0px)';
      } else if (this.lookPointer === null) {
        this.lookPointer = e.pointerId;
        this.lastLook = { x: e.clientX, y: e.clientY };
      }
      try { layer.setPointerCapture(e.pointerId); } catch {}
      e.preventDefault();
    });

    layer.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.joyPointer) {
        let dx = e.clientX - this.joyOrigin.x;
        let dy = e.clientY - this.joyOrigin.y;
        const len = Math.hypot(dx, dy);
        const max = 55;
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        knob.style.transform = `translate(${dx}px,${dy}px)`;
        this.move.x = dx / max;
        this.move.y = -dy / max;
        this.joystickSprint = Math.hypot(dx, dy) / max > 0.85;
        this.sprint = this.joystickSprint;
      } else if (e.pointerId === this.lookPointer) {
        this.lookDX += e.clientX - this.lastLook.x;
        this.lookDY += e.clientY - this.lastLook.y;
        this.lastLook = { x: e.clientX, y: e.clientY };
      }
    });

    const release = (e) => {
      if (e.pointerId === this.joyPointer) {
        this.joyPointer = null;
        this.move.x = 0; this.move.y = 0; this.sprint = false; this.joystickSprint = false;
        joystick.classList.remove('on');
      }
      if (e.pointerId === this.lookPointer) this.lookPointer = null;
    };
    layer.addEventListener('pointerup', release);
    layer.addEventListener('pointercancel', release);

    // --- кнопка действия (удержание) ---
    const actionDown = (e) => {
      e.preventDefault(); e.stopPropagation();
      this.actionCanceled = false;
      this.actionHeld = true;
      try { btnAction.setPointerCapture(e.pointerId); } catch {}
    };
    const actionUp = (e) => {
      e.preventDefault(); e.stopPropagation();
      if (e.type === 'pointercancel') this.actionCanceled = true;
      this.actionHeld = false;
    };
    btnAction.addEventListener('pointerdown', actionDown);
    btnAction.addEventListener('pointerup', actionUp);
    btnAction.addEventListener('pointercancel', actionUp);

    btnJump.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.jumpQueued = true;
      try { btnJump.setPointerCapture(e.pointerId); } catch {}
    });

    // --- клавиатура (ПК / тесты) ---
    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      this.keys.add(e.code);
      if (e.code === 'Space') { this.jumpQueued = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      if (this.actionHeld || this.isActionKey()) this.actionCanceled = true;
      this.keys.clear();
      this.actionHeld = false;
    });
  }

  // движение: клавиатура поверх джойстика
  getMove() {
    let x = this.move.x, y = this.move.y;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y = 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y = -1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x = -1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x = 1;
    const keyboardSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this.sprint = this.joystickSprint || keyboardSprint;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  consumeLook() {
    const v = { dx: this.lookDX, dy: this.lookDY };
    this.lookDX = 0; this.lookDY = 0;
    return v;
  }

  takeJump() { const j = this.jumpQueued; this.jumpQueued = false; return j; }

  isActionKey() { return this.keys.has('KeyF') || this.keys.has('KeyE'); }
}
