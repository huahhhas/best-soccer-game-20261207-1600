// The pitch: mown stripes, white markings, the two goals with nets, and the
// corner flags. Pure drawing — no game state lives here.
import { GOAL_DEPTH, GOAL_MOUTH, PITCH } from './config.js';

export function drawPitch(ctx, time) {
  const { x, y, w, h } = PITCH;
  const cx = x + w / 2;
  const cy = y + h / 2;

  // Grass: alternating mown stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#22a35c' : '#1d9450';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }

  // Soft vignette so the middle reads brighter than the edges.
  const glow = ctx.createRadialGradient(cx, cy, h * 0.2, cx, cy, w * 0.62);
  glow.addColorStop(0, 'rgba(255,255,255,0.07)');
  glow.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;

  // Boundary.
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.lineTo(cx, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? x : x + w - 150, cy - 150, 150, 300);
    ctx.strokeRect(side === 0 ? x : x + w - 62, cy - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(gx + dir * 106, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(gx + dir * 106, cy, 62, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [ccx, ccy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
    ctx.beginPath();
    ctx.arc(ccx, ccy, 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawGoal(ctx, 0, time);
  drawGoal(ctx, 1, time);
  drawCornerFlags(ctx);
}

function drawGoal(ctx, side, time) {
  const { x, y, h } = PITCH;
  const cy = y + h / 2;
  // side 0 = left goal (Foxes defend it), side 1 = right goal.
  const gx = side === 0 ? x : x + PITCH.w;
  const dir = side === 0 ? -1 : 1;
  const top = cy - GOAL_MOUTH / 2;
  const bottom = cy + GOAL_MOUTH / 2;

  // Net: faint mesh behind the mouth, gently rippling after a goal.
  const ripple = Math.sin(time * 2.2 + side * 2) * 1.5;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(Math.min(gx, gx + dir * GOAL_DEPTH), top, GOAL_DEPTH, GOAL_MOUTH);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 6; i++) {
    const ny = top + (GOAL_MOUTH / 6) * i;
    ctx.beginPath();
    ctx.moveTo(gx, ny);
    ctx.lineTo(gx + dir * GOAL_DEPTH, ny + ripple * (i % 2 === 0 ? 1 : -1));
    ctx.stroke();
  }
  for (let i = 0; i <= 4; i++) {
    const nx = gx + dir * (GOAL_DEPTH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(nx, top);
    ctx.lineTo(nx, bottom);
    ctx.stroke();
  }
  ctx.restore();

  // Posts and crossbar: thick white, with a soft shadow.
  ctx.save();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.moveTo(gx, top);
  ctx.lineTo(gx + dir * GOAL_DEPTH, top);
  ctx.lineTo(gx + dir * GOAL_DEPTH, bottom);
  ctx.lineTo(gx, bottom);
  ctx.stroke();
  ctx.restore();
}

function drawCornerFlags(ctx) {
  const { x, y, w, h } = PITCH;
  ctx.save();
  ctx.lineWidth = 2;
  for (const [fx, fy, wave] of [
    [x, y, 1], [x + w, y, -1], [x, y + h, 1], [x + w, y + h, -1],
  ]) {
    ctx.strokeStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy - 22);
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(fx, fy - 22);
    ctx.lineTo(fx + wave * 13, fy - 18);
    ctx.lineTo(fx, fy - 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
