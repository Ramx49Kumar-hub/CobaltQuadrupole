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
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ score: number, wave: number, waveTargetsHit: number, waveGoal: number }} state
   */
  render(ctx, state) {
    const { width, height } = this;
    const { score, wave, waveTargetsHit, waveGoal } = state;
    const progress = waveGoal > 0 ? Math.min(1, waveTargetsHit / waveGoal) : 0;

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

    // Left: Title & Score
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 15px system-ui, -apple-system, sans-serif";
    ctx.fillText("COBALT QUADRUPOLE", 20, height / 2);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(`SCORE: ${score}`, 205, height / 2);

    // Center: Wave & Progress Bar
    const barWidth = 140;
    const barHeight = 8;
    const barX = width / 2 - barWidth / 2 + 24;
    const barY = height / 2 - barHeight / 2;

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 13px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`WAVE ${wave}`, barX - 10, height / 2);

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
    ctx.fillText(`${waveTargetsHit}/${waveGoal}`, barX + barWidth + 10, height / 2);

    // Right: Controls hint
    ctx.fillStyle = "#64748b";
    ctx.font = "12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("WASD: Move  •  Mouse: Aim  •  Click/Space: Fire", width - 20, height / 2);

    ctx.restore();
  }
}
