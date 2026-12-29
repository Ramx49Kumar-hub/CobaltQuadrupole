/**
 * Floating quadrupole target node.
 */
export class Target {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} speed
   * @param {string} color
   */
  constructor(x, y, speed = 0, color = "#f59e0b") {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.radius = 18;
    this.color = color;
    this.angle = Math.random() * Math.PI * 2;
    this.phase = Math.random() * Math.PI * 2;
    this.spawnScale = 0;
    this.active = true;

    const moveAngle = Math.random() * Math.PI * 2;
    this.vx = Math.cos(moveAngle) * speed;
    this.vy = Math.sin(moveAngle) * speed;
  }

  /**
   * @param {number} dt
   * @param {number} elapsedTime
   * @param {{ left: number, top: number, right: number, bottom: number }} [bounds]
   */
  update(dt, elapsedTime, bounds) {
    this.angle += 1.4 * dt;
    if (this.spawnScale < 1) {
      this.spawnScale = Math.min(1, this.spawnScale + dt * 4);
    }

    if (this.vx !== 0 || this.vy !== 0) {
      this.x += this.vx * dt;
      this.baseY += this.vy * dt;

      if (bounds) {
        if (this.x - this.radius < bounds.left) {
          this.x = bounds.left + this.radius;
          this.vx = Math.abs(this.vx);
        } else if (this.x + this.radius > bounds.right) {
          this.x = bounds.right - this.radius;
          this.vx = -Math.abs(this.vx);
        }

        if (this.baseY - this.radius < bounds.top) {
          this.baseY = bounds.top + this.radius;
          this.vy = Math.abs(this.vy);
        } else if (this.baseY + this.radius > bounds.bottom) {
          this.baseY = bounds.bottom - this.radius;
          this.vy = -Math.abs(this.vy);
        }
      }
    }

    this.y = this.baseY + Math.sin(elapsedTime * 2.5 + this.phase) * 6;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.spawnScale, this.spawnScale);
    ctx.rotate(this.angle);

    // Outer diamond
    ctx.strokeStyle = this.color;
    ctx.fillStyle = `${this.color}2e`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -this.radius);
    ctx.lineTo(this.radius, 0);
    ctx.lineTo(0, this.radius);
    ctx.lineTo(-this.radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner core
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
