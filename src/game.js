import { InputHandler } from "./input.js";
import { Player } from "./entities/Player.js";
import { Projectile } from "./entities/Projectile.js";
import { Target } from "./entities/Target.js";
import { Particle } from "./entities/Particle.js";

/**
 * Core Game class managing the HTML5 Canvas loop, layout, input, and rendering.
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
    this.hudHeight = 48;
    this.playfield = {
      left: 16,
      top: this.hudHeight + 8,
      right: this.width - 16,
      bottom: this.height - 16,
    };

    this.input = new InputHandler(canvas);
    this.player = new Player(this.width / 2, (this.playfield.top + this.playfield.bottom) / 2);

    this.projectiles = [];
    this.targets = [];
    this.particles = [];
    this.fireCooldown = 0;
    this.score = 0;

    this.state = "title"; // "title" | "playing"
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
   * Stops the game loop and cleans up input listeners.
   */
  stop() {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.input.destroy();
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
    this.input.endFrame();

    this.animationFrameId = requestAnimationFrame(this.loop);
  }

  /**
   * Updates game state.
   * @param {number} dt - Delta time in seconds.
   */
  update(dt) {
    this.elapsedTime += dt;

    if (this.state === "title") {
      if (
        this.input.mouse.justPressed ||
        this.input.isKeyDown("Space") ||
        this.input.isKeyDown("Enter")
      ) {
        this.state = "playing";
        this.spawnInitialTargets();
      }
      return;
    }

    this.player.update(dt, this.input, this.playfield);

    // Handle firing projectiles
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if ((this.input.mouse.isDown || this.input.isKeyDown("Space")) && this.fireCooldown === 0) {
      this.fireProjectile();
      this.fireCooldown = 0.18;
    }

    // Update entities
    for (const p of this.projectiles) p.update(dt, this.playfield);
    for (const t of this.targets) t.update(dt, this.elapsedTime);
    for (const pt of this.particles) pt.update(dt);

    this.handleCollisions();

    // Clean up inactive entities
    this.projectiles = this.projectiles.filter((p) => p.active);
    this.targets = this.targets.filter((t) => t.active);
    this.particles = this.particles.filter((pt) => pt.active);

    // Keep 5 targets active in the playfield
    while (this.targets.length < 5) {
      this.spawnTarget();
    }
  }

  spawnInitialTargets() {
    this.targets = [];
    for (let i = 0; i < 5; i++) {
      this.spawnTarget();
    }
  }

  spawnTarget() {
    const margin = 48;
    const x =
      this.playfield.left +
      margin +
      Math.random() * (this.playfield.right - this.playfield.left - margin * 2);
    const y =
      this.playfield.top +
      margin +
      Math.random() * (this.playfield.bottom - this.playfield.top - margin * 2);
    this.targets.push(new Target(x, y));
  }

  fireProjectile() {
    const muzzleX = this.player.x + Math.cos(this.player.angle) * (this.player.radius + 6);
    const muzzleY = this.player.y + Math.sin(this.player.angle) * (this.player.radius + 6);
    this.projectiles.push(new Projectile(muzzleX, muzzleY, this.player.angle));
  }

  handleCollisions() {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      for (const t of this.targets) {
        if (!t.active) continue;
        const dist = Math.hypot(p.x - t.x, p.y - t.y);
        if (dist <= p.radius + t.radius) {
          p.active = false;
          t.active = false;
          this.score += 100;
          for (let i = 0; i < 12; i++) {
            this.particles.push(new Particle(t.x, t.y, "#f59e0b"));
          }
          break;
        }
      }
    }
  }

  /**
   * Renders the current game screen.
   */
  render() {
    const { ctx, width, height } = this;

    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, width, height);

    this.renderGrid(ctx, width, height);

    if (this.state === "title") {
      this.renderTitleScreen(ctx, width, height);
      return;
    }

    this.renderLayout(ctx);
    for (const t of this.targets) t.render(ctx);
    for (const p of this.projectiles) p.render(ctx);
    for (const pt of this.particles) pt.render(ctx);
    this.player.render(ctx);
    this.renderCrosshair(ctx);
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
   * Draws the title screen.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  renderTitleScreen(ctx, width, height) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 48px system-ui, -apple-system, sans-serif";
    ctx.fillText("COBALT QUADRUPOLE", width / 2, height / 2 - 40);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText("WASD / Arrows to Move  •  Mouse to Aim  •  Click / Space to Pulse", width / 2, height / 2 + 12);

    const pulse = 0.55 + 0.45 * Math.sin(this.elapsedTime * 3);
    ctx.fillStyle = `rgba(226, 232, 240, ${pulse.toFixed(2)})`;
    ctx.font = "16px system-ui, -apple-system, sans-serif";
    ctx.fillText("Click or Press Space / Enter to Start", width / 2, height / 2 + 64);

    ctx.restore();
  }

  /**
   * Draws the top HUD bar and playfield border.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderLayout(ctx) {
    const { width, hudHeight, playfield } = this;

    ctx.save();

    // Top HUD bar
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillRect(0, 0, width, hudHeight);
    ctx.strokeStyle = "#1e3a5f";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, hudHeight);
    ctx.lineTo(width, hudHeight);
    ctx.stroke();

    // HUD Title & Score
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 16px system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(`COBALT QUADRUPOLE   •   SCORE: ${this.score}`, 20, hudHeight / 2);

    // HUD Controls hint
    ctx.fillStyle = "#94a3b8";
    ctx.font = "13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("WASD / Arrows: Move   |   Mouse: Aim   |   Click / Space: Pulse", width - 20, hudHeight / 2);

    // Playfield border
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      playfield.left,
      playfield.top,
      playfield.right - playfield.left,
      playfield.bottom - playfield.top
    );

    ctx.restore();
  }

  /**
   * Draws a subtle aiming reticle at the mouse cursor.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderCrosshair(ctx) {
    const { x, y } = this.input.mouse;
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y);
    ctx.lineTo(x + 12, y);
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x, y - 5);
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x, y + 12);
    ctx.stroke();

    ctx.restore();
  }
}
