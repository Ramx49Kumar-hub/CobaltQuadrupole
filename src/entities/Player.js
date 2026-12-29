/**
 * Player-controlled quadrupole craft.
 */
export class Player {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.speed = 280;
    this.angle = 0;
    this.pulseTimer = 0;
    this.isMoving = false;
  }

  /**
   * Updates player position, aim angle, and action state.
   * @param {number} dt
   * @param {import("../input.js").InputHandler} input
   * @param {{ left: number, top: number, right: number, bottom: number }} bounds
   */
  update(dt, input, bounds) {
    let moveX = 0;
    let moveY = 0;

    if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) moveY -= 1;
    if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) moveY += 1;
    if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) moveX -= 1;
    if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) moveX += 1;

    this.isMoving = moveX !== 0 || moveY !== 0;
    if (this.isMoving) {
      const length = Math.hypot(moveX, moveY);
      moveX /= length;
      moveY /= length;
      this.x += moveX * this.speed * dt;
      this.y += moveY * this.speed * dt;
    }

    // Clamp to playfield bounds
    this.x = Math.max(bounds.left + this.radius, Math.min(bounds.right - this.radius, this.x));
    this.y = Math.max(bounds.top + this.radius, Math.min(bounds.bottom - this.radius, this.y));

    // Smoothly rotate toward mouse cursor
    const targetAngle = Math.atan2(input.mouse.y - this.y, input.mouse.x - this.x);
    let diff = targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * Math.min(1, 18 * dt);

    // Trigger visual pulse on click or Space
    if (input.mouse.justPressed || input.isKeyDown("Space")) {
      this.pulseTimer = 0.2;
    } else if (this.pulseTimer > 0) {
      this.pulseTimer = Math.max(0, this.pulseTimer - dt);
    }
  }

  /**
   * Renders the player craft and aim indicator.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Pulse ring on action
    if (this.pulseTimer > 0) {
      const alpha = this.pulseTimer / 0.2;
      ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + (1 - alpha) * 18, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Thruster glow when moving
    if (this.isMoving) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
      ctx.beginPath();
      ctx.arc(-this.radius * 0.75, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Craft body
    ctx.fillStyle = "#1e40af";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.radius + 4, 0);
    ctx.lineTo(-this.radius * 0.8, -this.radius * 0.75);
    ctx.lineTo(-this.radius * 0.4, 0);
    ctx.lineTo(-this.radius * 0.8, this.radius * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Core
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
