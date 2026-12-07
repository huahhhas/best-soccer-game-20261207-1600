// Boot + game loop for Harbour Cup. Wires input, teams, ball, match and crowd
// together: you control one Gull, the AI runs the other nine players, and the
// match owns the score, the clock and the restarts.
import { Ball } from './ball.js';
import { Crowd } from './crowd.js';
import { Input } from './input.js';
import { Match } from './match.js';
import { PHYSICS, PITCH, VIEW_H, VIEW_W } from './config.js';
import { drawPitch } from './pitch.js';
import { applyShotState } from './shots.js';
import { buildTeams, pickPassTarget, tryTackles, tryTrap, updateAI } from './teams.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const input = new Input(canvas);
const crowd = new Crowd();
const ball = new Ball();
const teams = buildTeams();
const match = new Match(teams, ball);

const world = { canvas, ctx, input, crowd, ball, teams, match, time: 0 };
window.__game = world; // handy for play-testing from the console

let controlled = teams[0][3]; // Gulls midfielder takes the kick-off
controlled.controlled = true;

function setControlled(p) {
  if (!p || p === controlled) return;
  controlled.controlled = false;
  controlled = p;
  controlled.controlled = true;
}

// --- actions ---------------------------------------------------------------

function passBall() {
  if (ball.owner !== controlled) return;
  const m = input.mouse;
  let dx;
  let dy;
  if (input.mouse.clicked) {
    dx = m.clickX - controlled.x;
    dy = m.clickY - controlled.y;
  } else {
    const mv = input.moveVector();
    dx = mv.x;
    dy = mv.y;
    if (dx === 0 && dy === 0) {
      dx = controlled.team.attackDir;
      dy = 0;
    }
  }
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  const target = pickPassTarget(teams[0], controlled, dx, dy);
  if (!target) return;
  // Lead the receiver: aim where they will be, not where they stand.
  const lead = 0.28;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const adx = tx - ball.x;
  const ady = ty - ball.y;
  const dist = Math.hypot(adx, ady) || 1;
  const speed = Math.min(PHYSICS.passSpeed, 380 + dist * 0.55);
  ball.kick((adx / dist) * speed, (ady / dist) * speed, 0, 0);
  crowd.kick(0.7);
  setControlled(target);
}

function shootBall() {
  if (ball.owner !== controlled) return;
  const cy = PITCH.y + PITCH.h / 2;
  const goalX = controlled.team.attackDir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  // Aim across the goal mouth: mouse height steers it, keys nudge it.
  let aimY = cy;
  if (input.mouse.rightClicked || input.mouse.clicked) {
    aimY = Math.max(cy - 62, Math.min(cy + 62, input.mouse.clickY));
  } else {
    const mv = input.moveVector();
    aimY = cy + mv.y * 55;
  }
  const dx = goalX - ball.x;
  const dy = aimY - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  // Longer shots rise more — a shot that rises reads as a shot.
  const vz = 90 + Math.min(140, dist * 0.16);
  ball.kick((dx / dist) * PHYSICS.shootSpeed, (dy / dist) * PHYSICS.shootSpeed, vz, 0);
  crowd.kick(1);
  match.log('Shot! Gulls test the keeper.');
}

// --- frame -----------------------------------------------------------------

function update(dt) {
  world.time += dt;
  crowd.update(dt);

  if (match.state === 'title') {
    if (input.wasPressed('Enter', 'Space') || input.mouse.clicked) {
      crowd.ensureAudio();
      match.startMatch();
      setControlled(teams[0][3]);
    }
    input.endFrame();
    return;
  }

  if (match.state === 'fulltime') {
    if (input.wasPressed('KeyR', 'Enter', 'Space')) {
      match.startMatch();
      setControlled(teams[0][3]);
    }
    ball.update(dt);
    input.endFrame();
    return;
  }

  if (input.wasPressed('KeyM')) crowd.muted = !crowd.muted;
  if (input.wasPressed('KeyR')) {
    match.startMatch();
    setControlled(teams[0][3]);
    input.endFrame();
    return;
  }

  if (match.state === 'goal') {
    ball.update(dt);
    match.update(dt, crowd);
    input.endFrame();
    return;
  }

  // Live play.
  crowd.ensureAudio();
  const mv = input.moveVector();
  const sprint = input.held('ShiftLeft', 'ShiftRight');
  if (mv.x !== 0 || mv.y !== 0) {
    controlled.steer(
      controlled.x + mv.x * 60,
      controlled.y + mv.y * 60,
      dt,
      sprint,
    );
  } else {
    controlled.applyFriction(dt);
  }

  if (input.wasPressed('KeyJ') || input.mouse.clicked) passBall();
  if (input.wasPressed('KeyK') || input.mouse.rightClicked) shootBall();
  if (input.wasPressed('Tab')) {
    const sorted = [...teams[0]].sort(
      (a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y),
    );
    setControlled(sorted[0]);
  }

  updateAI(teams, ball, controlled, dt);
  ball.update(dt);
  tryTrap(teams, ball);
  tryTackles(teams, ball);
  // If your team wins the ball, you take over the player who has it.
  if (ball.owner && ball.owner.team.id === 0) setControlled(ball.owner);
  match.update(dt, crowd);
  input.endFrame();
}

function render() {
  const t = world.time;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  // Stands behind everything.
  ctx.fillStyle = '#0b3d2c';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  crowd.draw(ctx, t);
  drawPitch(ctx, t);
  // Players, furthest up the pitch first so nearer ones overlap correctly.
  const all = [...teams[0], ...teams[1]].sort((a, b) => a.y - b.y);
  for (const p of all) p.draw(ctx, t);
  ball.draw(ctx);
  match.drawHUD(ctx, controlled);
}

// --- boot ------------------------------------------------------------------

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  // Deterministic screenshot state: one fixed frame, no clock running.
  applyShotState(world, shot, Number(params.get('seed') || 1));
  // In the play shot the ring belongs on the forward driving at goal.
  if (shot === 'play') setControlled(teams[0][4]);
  world.time = 1.2;
  render();
} else {
  match.state = 'title';
  match.resetPositions(0);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
