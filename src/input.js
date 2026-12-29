/**
 * Manages keyboard and mouse input state for the game.
 */
export class InputHandler {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas, logicalWidth = canvas.width, logicalHeight = canvas.height) {
    this.canvas = canvas;
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;
    this.keys = new Set();
    this.justPressedKeys = new Set();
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
    this.onContextMenu = this.onContextMenu.bind(this);

    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    canvas.addEventListener("mousemove", this.onMouseMove);
    canvas.addEventListener("mousedown", this.onMouseDown);
    canvas.addEventListener("contextmenu", this.onContextMenu);
    window.addEventListener("mouseup", this.onMouseUp);
  }

  onContextMenu(e) {
    e.preventDefault();
  }

  onBlur() {
    this.keys.clear();
    this.justPressedKeys.clear();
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
    if (!this.keys.has(code)) {
      this.justPressedKeys.add(code);
    }
    this.keys.add(code);
  }

  /**
   * @param {KeyboardEvent} e
   */
  onKeyUp(e) {
    this.keys.delete(e.code);
  }

  updateMousePosition(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const scaleX = this.logicalWidth / rect.width;
    const scaleY = this.logicalHeight / rect.height;
    this.mouse.x = Math.max(0, Math.min(this.logicalWidth, (e.clientX - rect.left) * scaleX));
    this.mouse.y = Math.max(0, Math.min(this.logicalHeight, (e.clientY - rect.top) * scaleY));
  }

  /**
   * Converts client coordinates to canvas-space coordinates.
   * @param {MouseEvent} e
   */
  onMouseMove(e) {
    this.updateMousePosition(e);
  }

  /**
   * @param {MouseEvent} e
   */
  onMouseDown(e) {
    this.updateMousePosition(e);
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
   * @param {string} code
   * @returns {boolean}
   */
  wasKeyPressed(code) {
    return this.justPressedKeys.has(code);
  }

  /**
   * Clears single-frame input flags at the end of an update tick.
   */
  endFrame() {
    this.mouse.justPressed = false;
    this.justPressedKeys.clear();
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
    this.canvas.removeEventListener("contextmenu", this.onContextMenu);
    window.removeEventListener("mouseup", this.onMouseUp);
  }
}
