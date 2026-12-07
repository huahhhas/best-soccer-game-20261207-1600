// Deterministic screenshot states: ?shot=start | play | end (with &seed=N).
// Each builds the same scene every run, so the screenshots are reproducible
// renders of the game's own code, not staged by hand.
import { PITCH, mulberry32 } from './config.js';

export function applyShotState(world, shot, seed) {
  const { match, ball, crowd } = world;
  const rng = mulberry32(seed || 1);

  if (shot === 'start') {
    // Kick-off, undimmed: the cover shows the whole game at once — pitch,
    // goals, both teams, ball at the centre spot, scoreboard and clock.
    match.score = [0, 0];
    match.clock = 120;
    match.state = 'play';
    match.stateTimer = 0.5;
    match.banner = 'KICK OFF';
    match.bannerSub = 'Harbor Gulls get us underway';
    match.lastEvent = 'Kick off — Harbor Gulls vs Ember Foxes.';
    match.resetPositions(0);
    return;
  }

  if (shot === 'play') {
    match.startMatch();
    match.score = [1, 0];
    match.clock = 48; // 01:12 gone, 00:48 to play
    match.state = 'play';
    match.stateTimer = 0;
    match.banner = '';
    match.lastEvent = 'Gulls lead 1-0 — Foxes pressing for a way back.';
    // A live attack: the Gulls forward drives at the Foxes' goal, the ball
    // loose a stride ahead of him, defenders closing in.
    const gulls = world.teams[0];
    const foxes = world.teams[1];
    scatterMidfield(world, rng);
    const fw = gulls[4];
    fw.x = PITCH.x + PITCH.w * 0.72;
    fw.y = PITCH.y + PITCH.h * 0.42;
    fw.vx = 260;
    fw.vy = -40;
    ball.reset(fw.x + 34, fw.y - 8);
    ball.vx = 320;
    ball.vy = -60;
    ball.owner = null;
    ball.lastTouch = 0;
    const df = foxes[1];
    df.x = fw.x + 70;
    df.y = fw.y + 46;
    df.vx = -180;
    const df2 = foxes[2];
    df2.x = fw.x + 120;
    df2.y = fw.y - 60;
    const gk = foxes[0];
    gk.x = PITCH.x + PITCH.w - 26;
    gk.y = PITCH.y + PITCH.h * 0.44;
    crowd.excitement = 0.55;
    return;
  }

  if (shot === 'end') {
    match.score = [2, 1];
    match.clock = 0;
    match.state = 'fulltime';
    match.stateTimer = 0;
    match.banner = 'FULL TIME';
    match.bannerSub = 'Harbor Gulls win it 2 : 1';
    match.lastEvent = 'Full time: Harbor Gulls 2 - 1 Ember Foxes.';
    scatterMidfield(world, rng);
    // Gulls celebrate by the corner flag; the ball rests in the net.
    const gulls = world.teams[0];
    gulls[4].x = PITCH.x + PITCH.w - 120;
    gulls[4].y = PITCH.y + 60;
    gulls[3].x = PITCH.x + PITCH.w - 170;
    gulls[3].y = PITCH.y + 110;
    ball.reset(PITCH.x + PITCH.w + 18, PITCH.y + PITCH.h / 2 - 10);
    ball.owner = null;
    crowd.excitement = 0.85;
  }
}

// Spread both teams around midfield with a little seeded jitter, so the play
// and end shots look like a real moment of the match, not a formation photo.
function scatterMidfield(world, rng) {
  for (const teamPlayers of world.teams) {
    for (const p of teamPlayers) {
      if (p.role === 'GK') continue;
      p.placeAtHome();
      p.x += (rng() - 0.5) * 150;
      p.y += (rng() - 0.5) * 130;
      p.vx = (rng() - 0.5) * 120;
      p.vy = (rng() - 0.5) * 120;
      p.stamina = 45 + rng() * 55;
    }
  }
}
