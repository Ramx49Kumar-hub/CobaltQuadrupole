/**
 * Floating quadrupole target node.
 */
export class Target {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.radius = 18;
    this.angle = Math.random() * Math.PI * 2;
    this.phase = Math.random() * Math.PI * 2;
    this.active = true;
  }

  /**
   * @param {number} dt
   * @param {number} elapsedTime
   */
  update(dt, elapsedTime) {
    this.angle += 1.4 * dt;
    this.y = this.baseY + Math.sin(elapsedTime * 2.5 + this.phase) * 6;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Outer diamond
    ctx.strokeStyle = "#f59e0b";
    ctx.fillStyle = "rgba(245, 158, 11, 0.18)";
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
