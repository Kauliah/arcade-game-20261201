// EMBER DRIFT — input: keyboard + mouse, polled every frame so controls
// answer in the same frame the key is down. "Pressed" edges are queued
// by events and consumed once per frame, so a tap is never lost between
// frames.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressedQueue = [];
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this._onKeyDown = (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      this.pressedQueue.push(event.code);
      // Keep the page from scrolling on game keys.
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    };
    this._onKeyUp = (event) => {
      this.keys.delete(event.code);
    };
    this._onMouseMove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
    };
    this._onMouseDown = (event) => {
      this._onMouseMove(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
    };
    this._onMouseUp = () => {
      this.mouse.down = false;
    };
    this._onBlur = () => {
      this.keys.clear();
      this.mouse.down = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  /** Movement axis from WASD or arrows, normalised to length 1. */
  moveAxis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  /** True once for each key press since the last frame was consumed. */
  wasPressed(code) {
    const i = this.pressedQueue.indexOf(code);
    if (i === -1) return false;
    this.pressedQueue.splice(i, 1);
    return true;
  }

  /** True if the mouse was clicked since the last frame was consumed. */
  wasClicked() {
    const clicked = this.mouse.clicked;
    this.mouse.clicked = false;
    return clicked;
  }

  /** Drop this frame's leftover edges (call once per frame, at the end). */
  endFrame() {
    this.pressedQueue.length = 0;
    this.mouse.clicked = false;
  }
}
