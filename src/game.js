import { InputHandler } from "./input.js";
import { Player } from "./entities/Player.js";
import { Projectile } from "./entities/Projectile.js";
import { Target } from "./entities/Target.js";
import { Particle } from "./entities/Particle.js";
import { Hud } from "./ui/Hud.js";
import { AudioManager } from "./audio/AudioManager.js";

const LEVELS = [
  { level: 1, goal: 10, timeLimit: 45, targetCount: 5, targetSpeed: 0, color: "#f59e0b" },
  { level: 2, goal: 14, timeLimit: 42, targetCount: 6, targetSpeed: 85, color: "#10b981" },
  { level: 3, goal: 18, timeLimit: 40, targetCount: 7, targetSpeed: 125, color: "#a855f7" },
  { level: 4, goal: 22, timeLimit: 38, targetCount: 8, targetSpeed: 165, color: "#ec4899" },
  { level: 5, goal: 26, timeLimit: 38, targetCount: 9, targetSpeed: 205, color: "#ef4444" },
];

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

    this.width = 960;
    this.height = 600;
    this.hudHeight = 48;
    this.playfield = {
      left: 16,
      top: this.hudHeight + 8,
      right: this.width - 16,
      bottom: this.height - 16,
    };

    this.resizeCanvas = this.resizeCanvas.bind(this);
    this.resizeCanvas();
    window.addEventListener("resize", this.resizeCanvas);

    this.input = new InputHandler(canvas, this.width, this.height);
    this.hud = new Hud(this.width, this.hudHeight);
    this.audio = new AudioManager();
    this.player = new Player(this.width / 2, (this.playfield.top + this.playfield.bottom) / 2);

    this.projectiles = [];
    this.targets = [];
    this.particles = [];
    this.scorePopups = [];
    this.fireCooldown = 0;
    this.score = 0;
    this.level = 1;
    this.targetsHit = 0;
    this.levelGoal = 10;
    this.timeRemaining = 45;
    this.transitionTimer = 0;
    this.shakeTimer = 0;
    this.showHowToPlay = false;

    this.stars = Array.from({ length: 28 }, () => ({
      x: Math.random() * this.width,
      y: this.hudHeight + Math.random() * (this.height - this.hudHeight),
      size: 1 + Math.random() * 1.5,
      speed: 8 + Math.random() * 14,
      alpha: 0.2 + Math.random() * 0.4,
    }));

    this.bgGradient = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      40,
      this.width / 2,
      this.height / 2,
      this.width * 0.65
    );
    this.bgGradient.addColorStop(0, "#111c33");
    this.bgGradient.addColorStop(1, "#070b14");

    this.state = "title"; // "title" | "playing" | "paused" | "transition" | "won" | "lost"
    this.isRunning = false;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this.animationFrameId = null;

    this.loop = this.loop.bind(this);
  }

  /**
   * Scales the canvas backing store for high-DPI displays while keeping logical 960x600 coordinates.
   */
  resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
    window.removeEventListener("resize", this.resizeCanvas);
    this.input.destroy();
    this.audio.stopMusic();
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
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    for (const s of this.stars) {
      s.y += s.speed * dt;
      if (s.y > this.height) {
        s.y = this.hudHeight;
        s.x = Math.random() * this.width;
      }
    }

    if (this.state === "transition") {
      this.transitionTimer -= dt;
      for (const pt of this.particles) pt.update(dt);
      for (const pop of this.scorePopups) {
        pop.y -= 36 * dt;
        pop.life -= dt;
        if (pop.life <= 0) pop.active = false;
      }
      this.compactActive(this.particles);
      this.compactActive(this.scorePopups);
      if (this.transitionTimer <= 0) {
        this.startLevel(this.level + 1, true);
      }
      return;
    }

    if (this.state === "title") {
      this.handleTitleMenuInput();
      return;
    }

    if (this.state === "paused") {
      this.handlePauseMenuInput();
      return;
    }

    if (this.state === "won" || this.state === "lost") {
      this.handleEndMenuInput();
      return;
    }

    // Check pause trigger (Escape, P, or HUD Pause button)
    if (
      this.input.wasKeyPressed("Escape") ||
      this.input.wasKeyPressed("KeyP") ||
      (this.input.mouse.justPressed && this.isPointInRect(this.input.mouse.x, this.input.mouse.y, this.hud.pauseButton))
    ) {
      this.state = "paused";
      return;
    }

    // Countdown timer
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.state = "lost";
      this.audio.stopMusic();
      this.audio.playGameOver();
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
    for (const t of this.targets) t.update(dt, this.elapsedTime, this.playfield);
    for (const pt of this.particles) pt.update(dt);
    for (const pop of this.scorePopups) {
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) pop.active = false;
    }

    this.handleCollisions();

    // Clean up inactive entities in-place (zero allocations)
    this.compactActive(this.projectiles);
    this.compactActive(this.targets);
    this.compactActive(this.particles);
    this.compactActive(this.scorePopups);

    const config = LEVELS[this.level - 1];
    while (this.targets.length < config.targetCount) {
      this.spawnTarget(config.targetSpeed, config.color);
    }
  }

  getTitleButtons() {
    const cx = this.width / 2;
    const cy = this.height / 2;
    return [
      { id: "play", label: "PLAY GAME", x: cx - 110, y: cy + 16, w: 220, h: 42 },
      { id: "howto", label: this.showHowToPlay ? "HIDE CONTROLS" : "HOW TO PLAY", x: cx - 110, y: cy + 70, w: 220, h: 38 },
      { id: "sound", label: `SOUND: ${this.audio.isMuted ? "OFF" : "ON"}`, x: cx - 110, y: cy + 120, w: 220, h: 38 },
    ];
  }

  getPauseButtons() {
    const cx = this.width / 2;
    const cy = this.height / 2;
    return [
      { id: "resume", label: "RESUME", x: cx - 110, y: cy + 16, w: 220, h: 42 },
      { id: "menu", label: "MAIN MENU", x: cx - 110, y: cy + 70, w: 220, h: 38 },
    ];
  }

  handlePauseMenuInput() {
    if (
      this.input.wasKeyPressed("Escape") ||
      this.input.wasKeyPressed("KeyP") ||
      this.input.wasKeyPressed("Space") ||
      this.input.wasKeyPressed("Enter")
    ) {
      this.state = "playing";
      return;
    }
    if (this.input.mouse.justPressed) {
      const { x, y } = this.input.mouse;
      for (const btn of this.getPauseButtons()) {
        if (this.isPointInRect(x, y, btn)) {
          if (btn.id === "resume") {
            this.state = "playing";
          } else if (btn.id === "menu") {
            this.audio.stopMusic();
            this.state = "title";
          }
          break;
        }
      }
    }
  }

  getEndButtons() {
    const cx = this.width / 2;
    const cy = this.height / 2;
    return [
      { id: "retry", label: this.state === "won" ? "PLAY AGAIN" : "RETRY LEVEL", x: cx - 110, y: cy + 48, w: 220, h: 42 },
      { id: "menu", label: "MAIN MENU", x: cx - 110, y: cy + 102, w: 220, h: 38 },
    ];
  }

  isPointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  handleTitleMenuInput() {
    if (this.input.wasKeyPressed("Space") || this.input.wasKeyPressed("Enter")) {
      this.showHowToPlay = false;
      this.startLevel(1, false);
      return;
    }
    if (this.input.mouse.justPressed) {
      const { x, y } = this.input.mouse;
      for (const btn of this.getTitleButtons()) {
        if (this.isPointInRect(x, y, btn)) {
          if (btn.id === "play") {
            this.showHowToPlay = false;
            this.startLevel(1, false);
          } else if (btn.id === "howto") {
            this.showHowToPlay = !this.showHowToPlay;
          } else if (btn.id === "sound") {
            this.audio.unlock();
            this.audio.isMuted = !this.audio.isMuted;
          }
          break;
        }
      }
    }
  }

  handleEndMenuInput() {
    if (this.input.wasKeyPressed("Space") || this.input.wasKeyPressed("Enter")) {
      if (this.state === "lost") {
        this.startLevel(this.level, false);
      } else {
        this.startLevel(1, false);
      }
      return;
    }
    if (this.input.mouse.justPressed) {
      const { x, y } = this.input.mouse;
      for (const btn of this.getEndButtons()) {
        if (this.isPointInRect(x, y, btn)) {
          if (btn.id === "retry") {
            if (this.state === "lost") {
              this.startLevel(this.level, false);
            } else {
              this.startLevel(1, false);
            }
          } else if (btn.id === "menu") {
            this.audio.stopMusic();
            this.state = "title";
          }
          break;
        }
      }
    }
  }

  /**
   * @param {number} levelNumber
   * @param {boolean} keepScore
   */
  startLevel(levelNumber, keepScore) {
    this.audio.startMusic();
    const config = LEVELS[levelNumber - 1];
    this.state = "playing";
    if (!keepScore) {
      this.score = 0;
    }
    this.level = config.level;
    this.targetsHit = 0;
    this.levelGoal = config.goal;
    this.timeRemaining = config.timeLimit;
    this.projectiles = [];
    this.particles = [];
    this.scorePopups = [];
    this.player.x = this.width / 2;
    this.player.y = (this.playfield.top + this.playfield.bottom) / 2;
    this.spawnInitialTargets(config.targetCount, config.targetSpeed, config.color);
  }

  spawnInitialTargets(count, speed, color) {
    this.targets = [];
    for (let i = 0; i < count; i++) {
      this.spawnTarget(speed, color);
    }
  }

  spawnTarget(speed = 0, color = "#f59e0b") {
    const margin = 48;
    const x =
      this.playfield.left +
      margin +
      Math.random() * (this.playfield.right - this.playfield.left - margin * 2);
    const y =
      this.playfield.top +
      margin +
      Math.random() * (this.playfield.bottom - this.playfield.top - margin * 2);
    this.targets.push(new Target(x, y, speed, color));
  }

  fireProjectile() {
    const muzzleX = this.player.x + Math.cos(this.player.angle) * (this.player.radius + 6);
    const muzzleY = this.player.y + Math.sin(this.player.angle) * (this.player.radius + 6);
    this.projectiles.push(new Projectile(muzzleX, muzzleY, this.player.angle));
    this.audio.playShoot();
  }

  handleCollisions() {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      for (const t of this.targets) {
        if (!t.active) continue;
        const dist = this.pointToSegmentDistance(t.x, t.y, p.prevX, p.prevY, p.x, p.y);
        if (dist <= p.radius + t.radius) {
          p.active = false;
          t.active = false;
          this.score += 100;
          this.targetsHit += 1;
          this.shakeTimer = 0.08;
          this.audio.playHit();
          this.scorePopups.push({
            x: t.x,
            y: t.y - 10,
            text: "+100",
            color: t.color,
            life: 0.6,
            maxLife: 0.6,
            active: true,
          });
          for (let i = 0; i < 12; i++) {
            this.particles.push(new Particle(t.x, t.y, t.color));
          }
          if (this.targetsHit >= this.levelGoal) {
            this.audio.playLevelComplete();
            if (this.level < LEVELS.length) {
              this.state = "transition";
              this.transitionTimer = 1.6;
            } else {
              this.state = "won";
              this.audio.stopMusic();
            }
          }
          break;
        }
      }
    }
  }

  /**
   * Compacts an entity array in-place, removing inactive items without allocating.
   * @param {Array<{ active: boolean }>} list
   */
  compactActive(list) {
    let write = 0;
    for (let read = 0; read < list.length; read++) {
      if (list[read].active) {
        list[write++] = list[read];
      }
    }
    list.length = write;
  }

  /**
   * Computes shortest distance from point (px, py) to segment (x1, y1)-(x2, y2).
   */
  pointToSegmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  /**
   * Renders the current game screen.
   */
  render() {
    const { ctx, width, height } = this;
    this.canvas.style.cursor = this.state === "playing" ? "none" : "default";

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = (this.shakeTimer / 0.08) * 2.5;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Deep-space radial background (cached)
    ctx.fillStyle = this.bgGradient;
    ctx.fillRect(0, 0, width, height);

    this.renderStars(ctx);
    this.renderGrid(ctx, width, height);

    if (this.state === "title") {
      this.renderTitleScreen(ctx, width, height);
      ctx.restore();
      return;
    }

    this.renderLayout(ctx);
    for (const t of this.targets) t.render(ctx);
    for (const p of this.projectiles) p.render(ctx);
    for (const pt of this.particles) pt.render(ctx);
    this.renderScorePopups(ctx);
    this.player.render(ctx);
    this.renderCrosshair(ctx);

    if (this.state === "paused") {
      this.renderPauseOverlay(ctx, width, height);
    } else if (this.state === "transition") {
      this.renderTransitionOverlay(ctx, width, height);
    } else if (this.state === "won" || this.state === "lost") {
      this.renderEndOverlay(ctx, width, height);
    }

    ctx.restore();
  }

  /**
   * Draws floating +100 score popups.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderScorePopups(ctx) {
    ctx.save();
    ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const pop of this.scorePopups) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }

  /**
   * Draws subtle drifting background stars.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderStars(ctx) {
    ctx.save();
    for (const s of this.stars) {
      ctx.fillStyle = `rgba(148, 163, 184, ${s.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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

  renderButton(ctx, btn, isPrimary = false) {
    const hovered = this.isPointInRect(this.input.mouse.x, this.input.mouse.y, btn);
    ctx.save();
    ctx.fillStyle = isPrimary
      ? hovered
        ? "#0284c7"
        : "#0369a1"
      : hovered
        ? "rgba(30, 58, 95, 0.9)"
        : "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = hovered ? "#7dd3fc" : "#38bdf8";
    ctx.lineWidth = isPrimary ? 2 : 1.5;
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = isPrimary ? "bold 15px system-ui, -apple-system, sans-serif" : "600 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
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
    ctx.fillText("COBALT QUADRUPOLE", width / 2, height / 2 - 80);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "16px system-ui, -apple-system, sans-serif";
    ctx.fillText("5-Level Arcade Target Challenge", width / 2, height / 2 - 34);

    for (const btn of this.getTitleButtons()) {
      this.renderButton(ctx, btn, btn.id === "play");
    }

    if (this.showHowToPlay) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = "#1e3a5f";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(width / 2 - 240, height / 2 + 174, 480, 74, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "13px system-ui, -apple-system, sans-serif";
      ctx.fillText("Move: WASD or Arrow Keys   •   Aim: Mouse   •   Fire: Click or Space", width / 2, height / 2 + 198);
      ctx.fillStyle = "#94a3b8";
      ctx.fillText("Destroy all targets before the timer runs out to advance!", width / 2, height / 2 + 224);
    }

    ctx.restore();
  }

  /**
   * Draws the top HUD bar and playfield border.
   * @param {CanvasRenderingContext2D} ctx
   */
  renderLayout(ctx) {
    const { playfield } = this;

    this.hud.render(ctx, {
      score: this.score,
      level: this.level,
      targetsHit: this.targetsHit,
      levelGoal: this.levelGoal,
      timeRemaining: this.timeRemaining,
    });

    ctx.save();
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
   * Draws the pause overlay with Resume and Main Menu buttons.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  renderPauseOverlay(ctx, width, height) {
    ctx.save();
    ctx.fillStyle = "rgba(7, 11, 20, 0.72)";
    ctx.fillRect(0, this.hudHeight, width, height - this.hudHeight);

    const cardW = 360;
    const cardH = 210;
    const cardX = width / 2 - cardW / 2;
    const cardY = height / 2 - cardH / 2 + 12;

    ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 32px system-ui, -apple-system, sans-serif";
    ctx.fillText("PAUSED", width / 2, cardY + 46);

    for (const btn of this.getPauseButtons()) {
      this.renderButton(ctx, btn, btn.id === "resume");
    }

    ctx.restore();
  }

  /**
   * Draws a brief, smooth transition banner between levels.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  renderTransitionOverlay(ctx, width, height) {
    const progress = 1 - Math.max(0, this.transitionTimer) / 1.6;
    const alpha = Math.sin(progress * Math.PI);

    ctx.save();
    ctx.globalAlpha = Math.max(0.15, alpha);
    ctx.fillStyle = "rgba(7, 11, 20, 0.65)";
    ctx.fillRect(0, this.hudHeight, width, height - this.hudHeight);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 36px system-ui, -apple-system, sans-serif";
    ctx.fillText(`LEVEL ${this.level} COMPLETE`, width / 2, height / 2 - 24);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "18px system-ui, -apple-system, sans-serif";
    ctx.fillText(`Starting Level ${this.level + 1}...`, width / 2, height / 2 + 16);

    // Subtle transition progress bar
    const barW = 180;
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(width / 2 - barW / 2, height / 2 + 46, barW, 6, 3);
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(width / 2 - barW / 2, height / 2 + 46, barW * progress, 6, 3);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Draws the win or loss overlay.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  renderEndOverlay(ctx, width, height) {
    const isWin = this.state === "won";
    ctx.save();

    ctx.fillStyle = "rgba(7, 11, 20, 0.8)";
    ctx.fillRect(0, this.hudHeight, width, height - this.hudHeight);

    // Centered card
    const cardW = 460;
    const cardH = 250;
    const cardX = width / 2 - cardW / 2;
    const cardY = height / 2 - cardH / 2 + 12;

    ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
    ctx.strokeStyle = isWin ? "#38bdf8" : "#f87171";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const hasNextLevel = this.level < LEVELS.length;
    ctx.fillStyle = isWin ? "#38bdf8" : "#f87171";
    ctx.font = "bold 34px system-ui, -apple-system, sans-serif";
    const heading = isWin
      ? hasNextLevel
        ? `LEVEL ${this.level} COMPLETE`
        : "VICTORY!"
      : "TIME'S UP";
    ctx.fillText(heading, width / 2, cardY + 46);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "15px system-ui, -apple-system, sans-serif";
    const subheading = isWin ? "All 5 Levels Complete" : `Stopped at Level ${this.level}`;
    ctx.fillText(subheading, width / 2, cardY + 78);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 17px system-ui, -apple-system, sans-serif";
    const summary = isWin
      ? `Final Score: ${this.score}  •  Time Left: ${Math.ceil(this.timeRemaining)}s`
      : `Score: ${this.score}  •  Targets: ${this.targetsHit}/${this.levelGoal}`;
    ctx.fillText(summary, width / 2, cardY + 112);

    for (const btn of this.getEndButtons()) {
      this.renderButton(ctx, btn, btn.id === "retry");
    }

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
