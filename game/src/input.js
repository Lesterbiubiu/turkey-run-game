/* Don't Be Dinner! — keyboard, mouse and touch input, queued for the game loop. */
'use strict';

/* Input: one queue per action so a fast double-tap is never lost between frames. */
const Input = {
  jumpQueue: 0,
  slideQueue: 0,
  pausePressed: false,
  restartPressed: false,
  mutePressed: false,
  anyPressed: false,
  touchMode: false,

  pressJump() {
    this.jumpQueue += 1;
    this.anyPressed = true;
    SoundFX.ensure();
  },

  pressSlide() {
    this.slideQueue += 1;
    this.anyPressed = true;
    SoundFX.ensure();
  },

  consumeJump() {
    if (this.jumpQueue > 0) {
      this.jumpQueue -= 1;
      return true;
    }
    return false;
  },

  consumeSlide() {
    if (this.slideQueue > 0) {
      this.slideQueue -= 1;
      return true;
    }
    return false;
  },

  consumePause() {
    const pressed = this.pausePressed;
    this.pausePressed = false;
    return pressed;
  },

  consumeRestart() {
    const pressed = this.restartPressed;
    this.restartPressed = false;
    return pressed;
  },

  consumeMute() {
    const pressed = this.mutePressed;
    this.mutePressed = false;
    return pressed;
  },

  consumeAny() {
    const pressed = this.anyPressed;
    this.anyPressed = false;
    return pressed;
  },

  /* wire every listener once the page is ready */
  init(canvas) {
    const self = this;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const code = event.code;
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        event.preventDefault();
        self.pressJump();
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        event.preventDefault();
        self.pressSlide();
      } else if (code === 'KeyP' || code === 'Escape') {
        self.pausePressed = true;
        self.anyPressed = true;
      } else if (code === 'KeyR') {
        self.restartPressed = true;
        self.anyPressed = true;
      } else if (code === 'KeyM') {
        self.mutePressed = true;
      } else if (code === 'Enter') {
        self.anyPressed = true;
      }
    });

    /* click / tap on the canvas means jump; the game decides what a tap does */
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      self.touchMode = event.pointerType === 'touch';
      self.pressJump();
    });

    /* big on-screen buttons for phones and tablets */
    const jumpButton = $('btn-jump');
    const slideButton = $('btn-slide');
    if (jumpButton) {
      jumpButton.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        self.touchMode = true;
        self.pressJump();
      });
    }
    if (slideButton) {
      slideButton.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        event.stopPropagation();
        self.touchMode = true;
        self.pressSlide();
      });
    }

    window.addEventListener('touchstart', () => {
      self.touchMode = true;
    }, { passive: true });
  },
};
