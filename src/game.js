/**
 * Core Game class managing the HTML5 Canvas loop, timing, and screen rendering.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("2D canvas context is not supported.");
    }
    this.ctx = ctx;

    this.width = canvas.width;
    this.height = canvas.height;

    this.isRunning = false;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this.animationFrameId = null;

    this.loop = this.loop.bind(this);
  }

  /**
   * Starts the game loop.
   */
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTimestamp = performance.now();
    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  /**
   * Stops the game loop.
   */
  stop() {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Main animation frame loop.
   * @param {DOMHighResTimeStamp} timestamp
   */
  loop(timestamp) {
    if (!this.isRunning) return;

    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.1);
    this.lastTimestamp = timestamp;

    this.update(dt);
    this.render();

    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  /**
   * Updates game state.
   * @param {number} dt - Delta time in seconds.
   */
  update(dt) {
    this.elapsedTime += dt;
  }

  /**
   * Renders the current game screen.
   */
  render() {
    const { ctx, width, height } = this;

    // Clear background
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, width, height);

    this.renderGrid(ctx, width, height);
    this.renderTitleScreen(ctx, width, height);
  }

  /**
   * Draws a subtle background grid.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  renderGrid(ctx, width, height) {
    const gridSize = 40;
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = 0; x <= width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws the basic game screen (title and status).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  renderTitleScreen(ctx, width, height) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Title
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 48px system-ui, -apple-system, sans-serif";
    ctx.fillText("COBALT QUADRUPOLE", width / 2, height / 2 - 40);

    // Subtitle
    ctx.fillStyle = "#94a3b8";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText("HTML5 Canvas Engine Initialized", width / 2, height / 2 + 12);

    // Subtle pulsing prompt
    const pulse = 0.55 + 0.45 * Math.sin(this.elapsedTime * 3);
    ctx.fillStyle = `rgba(226, 232, 240, ${pulse.toFixed(2)})`;
    ctx.font = "16px system-ui, -apple-system, sans-serif";
    ctx.fillText("Ready for Phase 2", width / 2, height / 2 + 64);

    ctx.restore();
  }
}
