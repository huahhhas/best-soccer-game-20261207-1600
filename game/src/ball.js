// The ball: position, velocity and height (z). A shot rises — z climbs, the
// shadow stays on the grass and the ball draws bigger — then gravity brings it
// back down. Rolling friction slows it on the ground; air drag slows it in flight.
import { BALL_R, CROSSBAR_Z, GOAL_DEPTH, GOAL_MOUTH, PHYSICS, PITCH } from './config.js';

export class Ball {
  constructor() {
    this.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    this.owner = null; // player currently dribbling, or null when loose
    this.lastTouch = null; // team id that last touched it (for throw-ins)
    this.spin = 0;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.z = 0;
    this.vz = 0;
    this.owner = null;
    this.spin = 0;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  kick(vx, vy, vz, team) {
    this.vx = vx;
    this.vy = vy;
    this.vz = vz || 0;
    this.owner = null;
    this.lastTouch = team;
  }

  update(dt) {
    if (this.owner) {
      // Dribble: glued just ahead of the carrier's feet.
      const o = this.owner;
      const dir = Math.hypot(o.vx, o.vy) > 20
        ? { x: o.vx / Math.hypot(o.vx, o.vy), y: o.vy / Math.hypot(o.vx, o.vy) }
        : { x: o.team.attackDir, y: 0 };
      this.x = o.x + dir.x * PHYSICS.dribbleOffset;
      this.y = o.y + dir.y * PHYSICS.dribbleOffset;
      this.z = 0;
      this.vx = o.vx;
      this.vy = o.vy;
      return;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.z += this.vz * dt;
    if (this.z > 0) {
      this.vz -= 420 * dt; // gravity
      const drag = Math.exp(-PHYSICS.ballAirDrag * dt);
      this.vx *= drag;
      this.vy *= drag;
      if (this.z <= 0) {
        this.z = 0;
        // A bouncing ball loses some of its vertical kick each landing.
        this.vz = -this.vz * 0.42;
        if (Math.abs(this.vz) < 40) this.vz = 0;
      }
    } else {
      const drag = Math.exp(-PHYSICS.ballFriction * dt);
      this.vx *= drag;
      this.vy *= drag;
      if (this.speed < 4) {
        this.vx = 0;
        this.vy = 0;
      }
    }
    this.spin += this.speed * dt * 0.02;

    // Keep the ball on the pitch, except through a goal mouth or inside a goal.
    // A ball over the bar (z above the crossbar) rattles off the woodwork
    // instead of dropping into the net and counting once it falls.
    const inMouth = Math.abs(this.y - (PITCH.y + PITCH.h / 2)) < GOAL_MOUTH / 2;
    const overBar = this.z > CROSSBAR_Z;
    const leftGoal = this.x < PITCH.x + BALL_R && inMouth && !overBar;
    const rightGoal = this.x > PITCH.x + PITCH.w - BALL_R && inMouth && !overBar;
    if (!leftGoal && this.x < PITCH.x + BALL_R) {
      this.x = PITCH.x + BALL_R;
      this.vx = Math.abs(this.vx) * 0.4;
    }
    if (!rightGoal && this.x > PITCH.x + PITCH.w - BALL_R) {
      this.x = PITCH.x + PITCH.w - BALL_R;
      this.vx = -Math.abs(this.vx) * 0.4;
    }
    if (this.y < PITCH.y + BALL_R) {
      this.y = PITCH.y + BALL_R;
      this.vy = Math.abs(this.vy) * 0.4;
    }
    if (this.y > PITCH.y + PITCH.h - BALL_R) {
      this.y = PITCH.y + PITCH.h - BALL_R;
      this.vy = -Math.abs(this.vy) * 0.4;
    }
    // Inside a goal the net stops it.
    if (this.x < PITCH.x - GOAL_DEPTH + BALL_R) {
      this.x = PITCH.x - GOAL_DEPTH + BALL_R;
      this.vx = 0;
    }
    if (this.x > PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R) {
      this.x = PITCH.x + PITCH.w + GOAL_DEPTH - BALL_R;
      this.vx = 0;
    }
  }

  // True when the ball has fully crossed a goal line inside the mouth, low
  // enough to be under the bar. Returns the scoring team id, or -1.
  goalCheck() {
    const cy = PITCH.y + PITCH.h / 2;
    const inMouth = Math.abs(this.y - cy) < GOAL_MOUTH / 2 - 2;
    if (!inMouth || this.z > CROSSBAR_Z) return -1;
    if (this.x < PITCH.x - 2) return 1; // Foxes' goal (left) -> Gulls score
    if (this.x > PITCH.x + PITCH.w + 2) return 0; // Gulls' goal (right) -> Foxes score
    return -1;
  }

  draw(ctx) {
    const scale = 1 + this.z / 220;
    const r = BALL_R * scale;
    // Shadow stays on the grass and shrinks as the ball climbs.
    ctx.save();
    ctx.globalAlpha = Math.max(0.12, 0.35 - this.z / 260);
    ctx.fillStyle = '#06281f';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const by = this.y - this.z;
    ctx.save();
    ctx.translate(this.x, by);
    ctx.rotate(this.spin);
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Classic pentagon patches, so the ball reads at speed.
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Motion trail when it is really flying.
    if (this.speed > 420 && !this.owner) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(this.x - this.vx * 0.045, by - this.vy * 0.045);
      ctx.lineTo(this.x, by);
      ctx.stroke();
      ctx.restore();
    }
  }
}
