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
    ctx.fillStyle = "#38bdf8";
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
