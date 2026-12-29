/**
 * Manages keyboard and mouse input state for the game.
 */
export class InputHandler {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = {
      x: canvas.width / 2,
      y: canvas.height / 2,
      isDown: false,
      justPressed: false,
    };

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.onBlur = this.onBlur.bind(this);

    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    canvas.addEventListener("mousemove", this.onMouseMove);
    canvas.addEventListener("mousedown", this.onMouseDown);
    window.addEventListener("mouseup", this.onMouseUp);
  }

  onBlur() {
    this.keys.clear();
    this.mouse.isDown = false;
  }

  /**
   * @param {KeyboardEvent} e
   */
  onKeyDown(e) {
    const code = e.code;
    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
  }

  /**
   * @param {KeyboardEvent} e
   */
  onKeyUp(e) {
    this.keys.delete(e.code);
  }

  /**
   * Converts client coordinates to canvas-space coordinates.
   * @param {MouseEvent} e
   */
  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.mouse.x = (e.clientX - rect.left) * scaleX;
    this.mouse.y = (e.clientY - rect.top) * scaleY;
  }

  /**
   * @param {MouseEvent} e
   */
  onMouseDown(e) {
    if (e.button === 0) {
      this.mouse.isDown = true;
      this.mouse.justPressed = true;
    }
  }

  /**
   * @param {MouseEvent} e
   */
  onMouseUp(e) {
    if (e.button === 0) {
      this.mouse.isDown = false;
    }
  }

  /**
   * @param {string} code
   * @returns {boolean}
   */
  isKeyDown(code) {
    return this.keys.has(code);
  }

  /**
   * Clears single-frame input flags at the end of an update tick.
   */
  endFrame() {
    this.mouse.justPressed = false;
  }

  /**
   * Removes all attached event listeners.
   */
  destroy() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.canvas.removeEventListener("mousemove", this.onMouseMove);
    this.canvas.removeEventListener("mousedown", this.onMouseDown);
    window.removeEventListener("mouseup", this.onMouseUp);
  }
}
