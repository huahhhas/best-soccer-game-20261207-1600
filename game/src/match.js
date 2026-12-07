// The match: score, clock, kickoffs, goals, restarts and the end of the game.
// States: 'title' -> 'play' -> 'goal' (celebration) -> 'play' ... -> 'fulltime'.
import { BALL_R, GOAL_MOUTH, MATCH_SECONDS, PITCH, TEAMS } from './config.js';

export class Match {
  constructor(teams, ball) {
    this.teams = teams; // [gulls[], foxes[]]
    this.ball = ball;
    this.state = 'title';
    this.score = [0, 0];
    this.clock = MATCH_SECONDS; // seconds remaining
    this.stateTimer = 0; // time spent in the current state
    this.banner = '';
    this.bannerSub = '';
    this.lastEvent = 'Kick off when you are ready.';
    this.goalScorer = null;
    this.kickoffTeam = 0;
    this.events = []; // short commentary log, newest first
  }

  get elapsed() {
    return MATCH_SECONDS - this.clock;
  }

  allPlayers() {
    return [...this.teams[0], ...this.teams[1]];
  }

  resetPositions(kickoffTeam) {
    for (const teamPlayers of this.teams) {
      for (const p of teamPlayers) p.placeAtHome();
    }
    const kicker = this.teams[kickoffTeam][3]; // midfielder takes kickoff
    this.ball.reset(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    this.ball.owner = kicker;
    this.ball.lastTouch = kickoffTeam;
    this.kickoffTeam = kickoffTeam;
  }

  startMatch() {
    this.score = [0, 0];
    this.clock = MATCH_SECONDS;
    this.events = [];
    this.resetPositions(0);
    this.state = 'play';
    this.stateTimer = 0;
    this.banner = 'KICK OFF';
    this.bannerSub = 'Harbor Gulls get us underway';
    this.log('Kick off — Harbor Gulls vs Ember Foxes.');
  }

  log(text) {
    this.events.unshift(text);
    if (this.events.length > 4) this.events.pop();
    this.lastEvent = text;
  }

  // Called every frame while the match is live.
  update(dt, crowd) {
    this.stateTimer += dt;
    if (this.state === 'play') {
      this.clock = Math.max(0, this.clock - dt);
      const scorer = this.ball.goalCheck();
      if (scorer >= 0) this.onGoal(scorer, crowd);
      else this.checkOutOfBounds();
      if (this.clock <= 0) this.onFullTime(crowd);
    } else if (this.state === 'goal') {
      if (this.stateTimer > 2.6) {
        this.resetPositions(1 - this.goalScorer);
        this.state = 'play';
        this.stateTimer = 0;
        this.banner = '';
        if (this.clock <= 0) this.onFullTime(crowd);
      }
    }
  }

  onGoal(scorer, crowd) {
    this.score[scorer] += 1;
    this.goalScorer = scorer;
    this.state = 'goal';
    this.stateTimer = 0;
    const name = TEAMS[scorer].name;
    this.banner = 'GOAL!';
    this.bannerSub = `${name} score — ${this.score[0]} : ${this.score[1]}`;
    this.log(`GOAL! ${name} make it ${this.score[0]}-${this.score[1]}.`);
    if (crowd) crowd.celebrate();
  }

  onFullTime(crowd) {
    this.state = 'fulltime';
    this.stateTimer = 0;
    const [a, b] = this.score;
    this.banner = 'FULL TIME';
    this.bannerSub = a === b
      ? `Honours even — ${a} : ${b}`
      : `${TEAMS[a > b ? 0 : 1].name} win it ${a} : ${b}`;
    this.log(`Full time: Harbor Gulls ${a} - ${b} Ember Foxes.`);
    if (crowd) crowd.whistleFullTime();
  }

  checkOutOfBounds() {
    const b = this.ball;
    if (b.owner) return;
    const cy = PITCH.y + PITCH.h / 2;
    const inMouth = Math.abs(b.y - cy) < GOAL_MOUTH / 2;
    // The ball is clamped to the line, so "touching the line" is the test.
    // Over the goal line but outside the mouth: goal kick or corner.
    if ((b.x <= PITCH.x + BALL_R + 1 || b.x >= PITCH.x + PITCH.w - BALL_R - 1) && !inMouth) {
      const leftEnd = b.x < PITCH.x + PITCH.w / 2;
      const defending = leftEnd ? 0 : 1;
      const attacking = 1 - defending;
      if (b.lastTouch === defending) {
        const cx = leftEnd ? PITCH.x + 22 : PITCH.x + PITCH.w - 22;
        this.restart('Corner!', attacking, cx, b.y < cy ? PITCH.y + 16 : PITCH.y + PITCH.h - 16);
      } else {
        this.restart('Goal kick', defending, defending === 0 ? PITCH.x + 120 : PITCH.x + PITCH.w - 120, cy);
      }
      return;
    }
    // Over a touchline: throw-in to the other team.
    if (b.y <= PITCH.y + BALL_R + 1 || b.y >= PITCH.y + PITCH.h - BALL_R - 1) {
      const taker = 1 - (b.lastTouch ?? 0);
      const tx = Math.max(PITCH.x + 40, Math.min(PITCH.x + PITCH.w - 40, b.x));
      const ty = b.y <= PITCH.y + PITCH.h / 2 ? PITCH.y + 26 : PITCH.y + PITCH.h - 26;
      this.restart('Throw-in', taker, tx, ty);
    }
  }

  restart(label, team, x, y) {
    // Place the ball with the nearest outfield player of the taking team.
    const candidates = this.teams[team].filter((p) => p.role !== 'GK');
    let best = candidates[0];
    let bestD = Infinity;
    for (const p of candidates) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    best.x = x;
    best.y = y;
    best.vx = 0;
    best.vy = 0;
    this.ball.reset(x, y);
    this.ball.owner = best;
    this.ball.lastTouch = team;
    this.banner = label;
    this.bannerSub = `${TEAMS[team].name} to restart`;
    this.log(`${label} — ${TEAMS[team].name}.`);
    this.restartTimer = 1.1;
  }

  formatClock() {
    const s = Math.ceil(this.clock);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // Scoreboard + clock + banner, drawn on the canvas so screenshots show them.
  drawHUD(ctx, controlled) {
    const W = ctx.canvas.width;
    // Top bar.
    ctx.save();
    ctx.fillStyle = 'rgba(6, 24, 18, 0.88)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 300, 10, 600, 52, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText('HARBOR GULLS', W / 2 - 205, 30);
    ctx.fillText('EMBER FOXES', W / 2 + 205, 30);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`${this.score[0]}  –  ${this.score[1]}`, W / 2, 31);

    // Clock pill.
    ctx.fillStyle = this.clock <= 15 && this.state === 'play' ? '#ef4444' : '#facc15';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 34, 42, 68, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 13px system-ui, monospace';
    ctx.fillText(this.formatClock(), W / 2, 51);
    ctx.restore();

    // Full-time panel: dim the pitch, but draw it BEFORE the banner so the
    // FULL TIME text stays bright on top.
    if (this.state === 'fulltime') {
      ctx.save();
      ctx.fillStyle = 'rgba(4, 20, 14, 0.55)';
      ctx.fillRect(0, 0, W, ctx.canvas.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('Press R to play again', W / 2, 410);
      ctx.restore();
    }

    // Goal / kick-off / full-time banner.
    if (this.banner && (this.state === 'goal' || this.state === 'fulltime' || this.stateTimer < 1.6)) {
      const big = this.state === 'fulltime';
      ctx.save();
      ctx.globalAlpha = this.state === 'goal' ? Math.min(1, this.stateTimer * 3) : 1;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = this.state === 'goal' ? '#facc15' : '#ffffff';
      ctx.font = `bold ${big ? 64 : 58}px system-ui, sans-serif`;
      ctx.fillText(this.banner, W / 2, 300);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(this.bannerSub, W / 2, 348);
      ctx.restore();
    }

    // Bottom hint bar: controls + stamina of the player you control.
    ctx.save();
    ctx.fillStyle = 'rgba(6, 24, 18, 0.72)';
    ctx.beginPath();
    ctx.roundRect(14, ctx.canvas.height - 34, 560, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#d1fae5';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WASD move · Shift sprint · J / click pass · K / right-click shoot · Tab switch · R restart · M mute', 24, ctx.canvas.height - 22);
    ctx.restore();

    // Commentary line, bottom right.
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'italic 14px system-ui, sans-serif';
    ctx.fillText(this.lastEvent, W - 18, ctx.canvas.height - 22);
    ctx.restore();

    // Title screen.
    if (this.state === 'title') {
      ctx.save();
      ctx.fillStyle = 'rgba(4, 20, 14, 0.62)';
      ctx.fillRect(0, 0, W, ctx.canvas.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 66px system-ui, sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 20;
      ctx.fillText('HARBOUR CUP', W / 2, 250);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.fillText('Harbor Gulls  vs  Ember Foxes', W / 2, 300);
      ctx.font = '17px system-ui, sans-serif';
      ctx.fillStyle = '#d1fae5';
      ctx.fillText('A two-minute five-a-side match. Pass, press, shoot — and mind your stamina.', W / 2, 336);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('Press ENTER or click to kick off', W / 2, 392);
      ctx.restore();
    }
    void controlled;
  }
}
