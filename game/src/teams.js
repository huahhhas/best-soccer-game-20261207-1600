// The two teams: players, formations, stamina, and the AI that runs the
// nine players you do not control — pressing, marking, supporting runs and
// goalkeeping. You control one Gull at a time; pass to switch control.
import { FORMATION, GOAL_MOUTH, PHYSICS, PITCH, PLAYER_R, TEAMS } from './config.js';

export class Player {
  constructor(team, spot, index) {
    this.team = team; // team object from TEAMS
    this.index = index;
    this.role = spot.role;
    this.speed = spot.speed;
    this.homeX = spot.x; // formation spot, as a fraction along the attack
    this.homeY = spot.y;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.stamina = 100;
    this.tired = false;
    this.stealTimer = 0; // cooldown after a tackle attempt
    this.number = [1, 4, 5, 8, 9][index];
    this.controlled = false;
    this.placeAtHome();
  }

  placeAtHome() {
    // homeX runs along the team's attack direction from its own goal.
    const fx = this.team.attackDir === 1 ? this.homeX : 1 - this.homeX;
    this.x = PITCH.x + PITCH.w * fx;
    this.y = PITCH.y + PITCH.h * this.homeY;
    this.vx = 0;
    this.vy = 0;
  }

  // Where this player wants to stand right now, given the ball.
  desiredSpot(ball, hasBall) {
    const dir = this.team.attackDir;
    const fx = dir === 1 ? this.homeX : 1 - this.homeX;
    let sx = PITCH.x + PITCH.w * fx;
    let sy = PITCH.y + PITCH.h * this.homeY;
    // The whole shape shifts toward the ball: teams compress when defending
    // and stretch when attacking, so a move has shape instead of a chase.
    const ballLean = (ball.x - (PITCH.x + PITCH.w / 2)) / PITCH.w;
    const push = hasBall ? 0.16 : -0.06;
    sx += ballLean * PITCH.w * 0.22 + dir * PITCH.w * push * this.homeX;
    sy += (ball.y - (PITCH.y + PITCH.h / 2)) * 0.28;
    // Forwards make runs beyond the ball when their team has it.
    if (hasBall && this.role === 'FW') sx += dir * 90;
    if (hasBall && this.role === 'MF') sx += dir * 40;
    return { x: sx, y: sy };
  }

  // Steer toward a point with acceleration and friction; sprint costs stamina.
  steer(tx, ty, dt, sprint) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      this.applyFriction(dt);
      return;
    }
    const wantSprint = sprint && this.stamina > 1 && !this.tired;
    const max = wantSprint ? PHYSICS.sprintMax : this.speed;
    const ax = (dx / dist) * PHYSICS.playerAccel;
    const ay = (dy / dist) * PHYSICS.playerAccel;
    this.vx += ax * dt;
    this.vy += ay * dt;
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > max) {
      this.vx = (this.vx / sp) * max;
      this.vy = (this.vy / sp) * max;
    }
    if (wantSprint && sp > this.speed) {
      this.stamina = Math.max(0, this.stamina - 26 * dt);
      if (this.stamina <= 0) this.tired = true;
    } else {
      this.stamina = Math.min(100, this.stamina + (sp < 60 ? 14 : 7) * dt);
      if (this.stamina > 35) this.tired = false;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.clampToField();
  }

  applyFriction(dt) {
    const f = Math.exp(-PHYSICS.playerFriction * dt);
    this.vx *= f;
    this.vy *= f;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.stamina = Math.min(100, this.stamina + 14 * dt);
    if (this.stamina > 35) this.tired = false;
    this.clampToField();
  }

  clampToField() {
    const pad = PLAYER_R;
    // Players may step just past the line to fetch a loose ball, never far.
    this.x = Math.max(PITCH.x - 26, Math.min(PITCH.x + PITCH.w + 26, this.x));
    this.y = Math.max(PITCH.y - 20, Math.min(PITCH.y + PITCH.h + 20, this.y));
    void pad;
  }

  draw(ctx, time) {
    const t = this.team;
    const bob = Math.hypot(this.vx, this.vy) > 40 ? Math.sin(time * 14 + this.index) * 1.5 : 0;
    // Shadow.
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#06281f';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + PLAYER_R * 0.85, PLAYER_R * 0.9, PLAYER_R * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Body: shirt circle, shorts, head, kit number.
    ctx.save();
    ctx.translate(this.x, this.y + bob * 0.3);
    ctx.fillStyle = t.shirtDark;
    ctx.beginPath();
    ctx.arc(0, 3, PLAYER_R * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = t.shirt;
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2);
    ctx.fill();
    // Skin-tone head.
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(0, -PLAYER_R * 0.55, PLAYER_R * 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Hair.
    ctx.fillStyle = this.team.id === 0 ? '#1e293b' : '#7c2d12';
    ctx.beginPath();
    ctx.arc(0, -PLAYER_R * 0.72, PLAYER_R * 0.42, Math.PI, Math.PI * 2);
    ctx.fill();
    // Number on the shirt.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(PLAYER_R * 0.95)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(this.number), 0, 1);
    ctx.restore();

    // Controlled player: bright ring + stamina arc.
    if (this.controlled) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, PLAYER_R + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      // Stamina arc under the player: green to red as it drains.
      ctx.strokeStyle = this.tired ? '#ef4444' : this.stamina < 40 ? '#f59e0b' : '#4ade80';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(this.x, this.y, PLAYER_R + 11, -Math.PI / 2, -Math.PI / 2 + (this.stamina / 100) * Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function buildTeams() {
  return TEAMS.map((team) => FORMATION.map((spot, i) => new Player(team, spot, i)));
}

// Pick the best receiver for a pass in direction (dx, dy) from the passer.
export function pickPassTarget(players, passer, dx, dy) {
  let best = null;
  let bestScore = -Infinity;
  for (const p of players) {
    if (p === passer) continue;
    const rx = p.x - passer.x;
    const ry = p.y - passer.y;
    const dist = Math.hypot(rx, ry);
    if (dist < 30) continue;
    const align = (rx * dx + ry * dy) / dist; // 1 = dead ahead
    const ahead = p.x * passer.team.attackDir > passer.x * passer.team.attackDir ? 0.25 : 0;
    const score = align * 2 + ahead - dist / 900;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

// One AI tick for every player except the controlled one.
export function updateAI(allPlayers, ball, controlled, dt) {
  const gulls = allPlayers[0];
  const foxes = allPlayers[1];
  const owner = ball.owner;
  const ownerTeam = owner ? owner.team.id : ball.lastTouch;

  for (const teamPlayers of allPlayers) {
    for (const p of teamPlayers) {
      if (p === controlled) continue;
      p.stealTimer = Math.max(0, p.stealTimer - dt);

      if (p.role === 'GK') {
        updateGoalkeeper(p, ball, dt);
        continue;
      }
      const myTeamHasBall = ownerTeam === p.team.id;
      if (owner && owner.team.id !== p.team.id) {
        // Defending: the two nearest outfielders press, the rest hold shape.
        const d = Math.hypot(p.x - ball.x, p.y - ball.y);
        const mates = teamPlayers.filter((m) => m.role !== 'GK' && m !== controlled);
        const sorted = [...mates].sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
        if (sorted[0] === p || sorted[1] === p) {
          p.steer(ball.x, ball.y, dt, d > 120);
        } else {
          const spot = p.desiredSpot(ball, false);
          p.steer(spot.x, spot.y, dt, false);
        }
      } else if (!owner) {
        // Loose ball: nearest player on each side chases it.
        const mates = teamPlayers.filter((m) => m.role !== 'GK' && m !== controlled);
        const nearest = [...mates].sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))[0];
        if (nearest === p) p.steer(ball.x, ball.y, dt, true);
        else {
          const spot = p.desiredSpot(ball, false);
          p.steer(spot.x, spot.y, dt, false);
        }
      } else {
        // Attacking: hold the shape, forwards run beyond the ball.
        const spot = p.desiredSpot(ball, true);
        p.steer(spot.x, spot.y, dt, false);
      }
      void myTeamHasBall;
    }
  }
  void gulls;
  void foxes;
}

function updateGoalkeeper(p, ball, dt) {
  const cy = PITCH.y + PITCH.h / 2;
  // Own goal line x: Gulls guard the left goal, Foxes the right.
  const goalX = p.team.attackDir === 1 ? PITCH.x + 14 : PITCH.x + PITCH.w - 14;
  // Track the ball's height on the line, staying a step off it.
  const targetY = cy + (ball.y - cy) * 0.55;
  const danger = ball.x * p.team.attackDir > (PITCH.x + PITCH.w / 2) * p.team.attackDir
    ? 0
    : Math.abs(ball.x - goalX);
  const rush = !ball.owner && ball.speed > 380 && danger < 320;
  if (rush) {
    // Dive out to smother a fast shot.
    p.steer(ball.x, ball.y, dt, true);
  } else {
    const stepOut = Math.max(0, 60 - Math.abs(ball.x - goalX) * 0.18);
    p.steer(goalX + (p.team.attackDir === 1 ? stepOut : -stepOut), targetY, dt, false);
  }
  // Clamp the keeper near its own goal.
  const gx = p.team.attackDir === 1 ? PITCH.x : PITCH.x + PITCH.w;
  if (Math.abs(p.x - gx) > 190) p.x = gx + (p.x > gx ? 190 : -190);
  p.y = Math.max(cy - GOAL_MOUTH, Math.min(cy + GOAL_MOUTH, p.y));
}

// A pressing defender near the carrier can win the ball; a short cooldown
// stops the same duel flipping every frame.
export function tryTackles(allPlayers, ball) {
  if (!ball.owner) return;
  const carrier = ball.owner;
  for (const teamPlayers of allPlayers) {
    for (const p of teamPlayers) {
      if (p.team.id === carrier.team.id || p.stealTimer > 0) continue;
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < PHYSICS.tackleRange + 4) {
        p.stealTimer = PHYSICS.stealCooldown;
        carrier.stealTimer = PHYSICS.stealCooldown;
        ball.owner = p;
        ball.lastTouch = p.team.id;
        ball.vx = p.vx * 0.4;
        ball.vy = p.vy * 0.4;
        return;
      }
    }
  }
}

// Anyone close to a slow loose ball traps it.
export function tryTrap(allPlayers, ball) {
  if (ball.owner || ball.speed > 260 || ball.z > 24) return;
  let best = null;
  let bestD = 26;
  for (const teamPlayers of allPlayers) {
    for (const p of teamPlayers) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
  }
  if (best) {
    ball.owner = best;
    ball.lastTouch = best.team.id;
    ball.vx = 0;
    ball.vy = 0;
  }
}
