((app) => {
  'use strict';

  const PREVENT_DEFAULT_CODES = new Set([
    'Space',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
  ]);

  function isMobileEnvironment() {
    const coarseNoHover =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const mobileUa =
      typeof navigator !== 'undefined' &&
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent || ''
      );
    const touchTablet =
      typeof navigator !== 'undefined' &&
      navigator.maxTouchPoints > 1 &&
      window.innerWidth <= 1024;

    return Boolean(coarseNoHover || mobileUa || touchTablet);
  }

  class InputManager {
    constructor(canvas, onUserGesture) {
      this.canvas = canvas;
      this.onUserGesture = onUserGesture;

      this.held = new Set();
      this.virtualHeld = new Set();
      this.pressed = new Set();
      this.released = new Set();
      this.clicks = [];

      this._resetVirtualControls = null;
      this._mobileEnabled = false;

      this._onKeyDown = (e) => {
        if (PREVENT_DEFAULT_CODES.has(e.code)) {
          e.preventDefault();
        }
        this.onUserGesture?.();
        const wasDown = this.held.has(e.code) || this.virtualHeld.has(e.code);
        if (!e.repeat && !wasDown) {
          this.pressed.add(e.code);
        }
        this.held.add(e.code);
      };

      this._onKeyUp = (e) => {
        const wasDown = this.held.has(e.code) || this.virtualHeld.has(e.code);
        this.held.delete(e.code);
        const isNowDown = this.virtualHeld.has(e.code);
        if (wasDown && !isNowDown) {
          this.released.add(e.code);
        }
      };

      this._onBlur = () => {
        this.held.clear();
        this.virtualHeld.clear();
        this.pressed.clear();
        this.released.clear();
        this._resetVirtualControls?.();
      };

      this._onPointerDown = (e) => {
        if (e.pointerType === 'touch') {
          this._enableMobileMode();
        }
        this.onUserGesture?.();
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const x = ((e.clientX - rect.left) / rect.width) * app.CANVAS_WIDTH;
        const y = ((e.clientY - rect.top) / rect.height) * app.CANVAS_HEIGHT;
        this.clicks.push({ x, y });
      };

      this._onWindowTouchStart = () => {
        this._enableMobileMode();
      };

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
      window.addEventListener('touchstart', this._onWindowTouchStart, {
        passive: true,
        once: true,
      });
      this.canvas.addEventListener('pointerdown', this._onPointerDown);

      this._setupMobileControls();
    }

    _enableMobileMode() {
      if (this._mobileEnabled) return;
      this._mobileEnabled = true;
      document.documentElement.classList.add('is-mobile');
      const container = document.getElementById('mobileControls');
      if (container) {
        container.setAttribute('aria-hidden', 'false');
      }
    }

    setVirtualKey(code, active) {
      const wasDown = this.held.has(code) || this.virtualHeld.has(code);
      if (active) {
        this.virtualHeld.add(code);
        if (!wasDown) {
          this.pressed.add(code);
        }
      } else {
        this.virtualHeld.delete(code);
        const isNowDown = this.held.has(code);
        if (wasDown && !isNowDown) {
          this.released.add(code);
        }
      }
    }

    _setupMobileControls() {
      if (isMobileEnvironment()) {
        this._enableMobileMode();
      }

      const stick = document.getElementById('virtualStick');
      const knob = document.getElementById('virtualStickKnob');
      const buttons = Array.from(
        document.querySelectorAll('#mobileControls [data-key]')
      );

      let stickPointerId = null;
      const buttonPointers = new Map();

      const resetStick = () => {
        stickPointerId = null;
        this.setVirtualKey('ArrowLeft', false);
        this.setVirtualKey('ArrowRight', false);
        if (stick) {
          stick.classList.remove('is-active', 'dir-left', 'dir-right');
        }
        if (knob) {
          knob.style.transform = 'translate3d(0px, 0px, 0)';
        }
      };

      const updateStickFromEvent = (e) => {
        if (!stick) return;
        const rect = stick.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const maxRadius = Math.max(24, rect.width * 0.34);
        const deadzone = Math.max(10, maxRadius * 0.28);

        let dx = e.clientX - centerX;
        let dy = e.clientY - centerY;
        const dist = Math.hypot(dx, dy);
        if (dist > maxRadius && dist > 0) {
          const scale = maxRadius / dist;
          dx *= scale;
          dy *= scale;
        }

        if (knob) {
          knob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        }

        const leftActive = dx < -deadzone;
        const rightActive = dx > deadzone;
        this.setVirtualKey('ArrowLeft', leftActive);
        this.setVirtualKey('ArrowRight', rightActive);

        stick.classList.toggle('dir-left', leftActive);
        stick.classList.toggle('dir-right', rightActive);
      };

      if (stick) {
        stick.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this._enableMobileMode();
          this.onUserGesture?.();
          if (stickPointerId !== null) return;
          stickPointerId = e.pointerId;
          stick.classList.add('is-active');
          try {
            stick.setPointerCapture(e.pointerId);
          } catch (_) {
            // 未対応環境向けフォールバック
          }
          updateStickFromEvent(e);
        });

        stick.addEventListener('pointermove', (e) => {
          if (e.pointerId !== stickPointerId) return;
          e.preventDefault();
          updateStickFromEvent(e);
        });

        const endStick = (e) => {
          if (e.pointerId !== stickPointerId) return;
          e.preventDefault();
          resetStick();
        };

        stick.addEventListener('pointerup', endStick);
        stick.addEventListener('pointercancel', endStick);
        stick.addEventListener('lostpointercapture', endStick);
      }

      for (const btn of buttons) {
        const keyCode = btn.dataset.key;
        if (!keyCode) continue;
        const activeIds = new Set();
        buttonPointers.set(btn, activeIds);

        const syncButtonState = () => {
          const pressed = activeIds.size > 0;
          btn.classList.toggle('is-pressed', pressed);
          this.setVirtualKey(keyCode, pressed);
        };

        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this._enableMobileMode();
          this.onUserGesture?.();
          activeIds.add(e.pointerId);
          try {
            btn.setPointerCapture(e.pointerId);
          } catch (_) {
            // 未対応環境向けフォールバック
          }
          syncButtonState();
        });

        const releaseBtn = (e) => {
          if (!activeIds.has(e.pointerId)) return;
          e.preventDefault();
          activeIds.delete(e.pointerId);
          syncButtonState();
        };

        btn.addEventListener('pointerup', releaseBtn);
        btn.addEventListener('pointercancel', releaseBtn);
        btn.addEventListener('lostpointercapture', releaseBtn);
      }

      this._resetVirtualControls = () => {
        resetStick();
        for (const [btn, activeIds] of buttonPointers.entries()) {
          activeIds.clear();
          btn.classList.remove('is-pressed');
        }
      };
    }

    isDown(codes) {
      return codes.some(
        (code) => this.held.has(code) || this.virtualHeld.has(code)
      );
    }

    wasPressed(codes) {
      return codes.some((code) => this.pressed.has(code));
    }

    wasReleased(codes) {
      return codes.some((code) => this.released.has(code));
    }

    consumeClicks() {
      if (this.clicks.length === 0) return [];
      const copy = this.clicks;
      this.clicks = [];
      return copy;
    }

    endFrame() {
      this.pressed.clear();
      this.released.clear();
      this.clicks.length = 0;
    }
  }

  app.isMobileEnvironment = isMobileEnvironment;
  app.InputManager = InputManager;
  app.KEY_GROUPS = {
    LEFT: ['ArrowLeft', 'KeyA'],
    RIGHT: ['ArrowRight', 'KeyD'],
    JUMP: ['Space', 'ArrowUp', 'KeyW'],
    PAUSE: ['Escape', 'KeyP'],
    CONFIRM: ['Space', 'Enter'],
    RETRY: ['KeyR'],
    TITLE: ['KeyT'],
    MUTE: ['KeyM'],
  };
})(window.BananaDash = window.BananaDash || {});
