// Alley Kickabout — keyboard and mouse: the human's half of the match.
// WASD or arrows run, Space shoots, Shift sprints, Tab swaps the ring to another
// Fox, R restarts after full time, Enter starts from the title screen.
const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'shoot',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  Tab: 'swap',
  KeyR: 'restart',
  Enter: 'start',
};

export class Input {
  constructor(canvas) {
    this.pressed = new Set();
    this.justPressed = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this.canvas = canvas;
    this.onKeyDown = (event) => {
      const action = KEYMAP[event.code];
      if (!action) return;
      event.preventDefault();
      if (!this.pressed.has(action)) this.justPressed.add(action);
      this.pressed.add(action);
    };
    this.onKeyUp = (event) => {
      const action = KEYMAP[event.code];
      if (action) this.pressed.delete(action);
    };
    this.onMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
    };
    this.onMouseDown = (event) => {
      this.onMouseMove(event);
      this.mouse.down = true;
      this.mouse.clicked = true;
    };
    this.onMouseUp = () => {
      this.mouse.down = false;
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
  }

  /** The run vector for this frame: -1..1 on each axis, from keys or mouse drag. */
  vector() {
    let x = 0;
    let y = 0;
    if (this.pressed.has('left')) x -= 1;
    if (this.pressed.has('right')) x += 1;
    if (this.pressed.has('up')) y -= 1;
    if (this.pressed.has('down')) y += 1;
    if (x === 0 && y === 0 && this.mouse.down) {
      // Dragging steers the ringed Fox toward the pointer, like a joystick.
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const px = this.mouse.x * scaleX;
      const py = this.mouse.y * scaleY;
      const dx = px - this.canvas.width / 2;
      const dy = py - this.canvas.height / 2;
      const len = Math.hypot(dx, dy);
      if (len > 24) {
        x = dx / len;
        y = dy / len;
      }
    }
    return { x, y };
  }

  read() {
    const vector = this.vector();
    const state = {
      x: vector.x,
      y: vector.y,
      shoot: this.pressed.has('shoot') || this.mouse.clicked,
      sprint: this.pressed.has('sprint'),
      swap: this.justPressed.has('swap'),
      restart: this.justPressed.has('restart'),
      start: this.justPressed.has('start') || this.mouse.clicked,
    };
    this.justPressed.clear();
    this.mouse.clicked = false;
    return state;
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
  }
}
