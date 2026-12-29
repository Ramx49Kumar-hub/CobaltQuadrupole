/**
 * Renders the top game HUD with title, score, wave progress bar, and controls hint.
 */
export class Hud {
  /**
   * @param {number} width
   * @param {number} height
   */
  constructor(width, height = 48) {
    this.width = width;
    this.height = height;
    this.pauseButton = {
      x: width - 175,
      y: height / 2 - 14,
      w: 72,
      h: 28,
    };
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ score: number, level: number, targetsHit: number, levelGoal: number, timeRemaining: number }} state
   */
  render(ctx, state) {
    const { width, height } = this;
    const { score, level, targetsHit, levelGoal, timeRemaining } = state;
    const progress = levelGoal > 0 ? Math.min(1, targetsHit / levelGoal) : 0;

    ctx.save();

    // HUD background
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = "#1e3a5f";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(width, height);
    ctx.stroke();

    // Left: Title & Score pill
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 15px system-ui, -apple-system, sans-serif";
    ctx.fillText("COBALT QUADRUPOLE", 20, height / 2);

    const scoreText = `SCORE  ${score.toLocaleString()}`;
    ctx.font = "bold 13px system-ui, -apple-system, sans-serif";
    const scoreW = Math.max(104, ctx.measureText(scoreText).width + 22);
    ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
    ctx.strokeStyle = "#1e3a5f";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(195, height / 2 - 14, scoreW, 28, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.fillText(scoreText, 195 + scoreW / 2, height / 2);

    // Center: Level & Progress Bar
    const barWidth = 140;
    const barHeight = 8;
    const barX = width / 2 - barWidth / 2 + 24;
    const barY = height / 2 - barHeight / 2;

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`LVL ${level}`, barX - 10, height / 2);

    // Progress bar track
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barWidth, barHeight, 4);
    ctx.fill();

    // Progress bar fill
    if (progress > 0) {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(barX, barY, Math.max(8, barWidth * progress), barHeight, 4);
      ctx.fill();
    }

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${targetsHit}/${levelGoal}`, barX + barWidth + 10, height / 2);

    // Pause button
    const pb = this.pauseButton;
    ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(pb.x, pb.y, pb.w, pb.h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PAUSE", pb.x + pb.w / 2, pb.y + pb.h / 2);

    // Right: Timer
    const seconds = Math.ceil(Math.max(0, timeRemaining));
    ctx.fillStyle = seconds <= 10 ? "#f87171" : "#e2e8f0";
    ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`TIME: ${seconds}s`, width - 20, height / 2);

    ctx.restore();
  }
}
