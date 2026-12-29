/**
 * Energy projectile fired by the player.
 */
export class Projectile {
  /**
   * @param {number} x
   * @param {number} y
   * @param {number} angle
   */
  constructor(x, y, angle) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.speed = 560;
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    this.radius = 4;
    this.active = true;
  }

  /**
   * @param {number} dt
   * @param {{ left: number, top: number, right: number, bottom: number }} bounds
   */
  update(dt, bounds) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (
      this.x < bounds.left - this.radius ||
      this.x > bounds.right + this.radius ||
      this.y < bounds.top - this.radius ||
      this.y > bounds.bottom + this.radius
    ) {
      this.active = false;
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();

    // Motion trail
    const trailX = this.x - this.vx * 0.025;
    const trailY = this.y - this.vy * 0.025;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(trailX, trailY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    // Projectile head
    ctx.fillStyle = "#38bdf8";
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
