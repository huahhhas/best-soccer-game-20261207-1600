// Shared constants for Harbor Gulls vs Ember Foxes — a 5-a-side soccer game.
// Every number lives here so pitch, teams, ball and match all agree on it.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The pitch sits inside the stands; goals stick out past each end line.
export const PITCH = { x: 100, y: 96, w: 1080, h: 528 };
export const GOAL_MOUTH = 150; // goal mouth height, centred on the pitch
export const GOAL_DEPTH = 34;
export const CROSSBAR_Z = 30; // a shot higher than this over the bar sails over

export const MATCH_SECONDS = 120; // a short 2-minute match, so a match can end

export const TEAMS = [
  {
    id: 0,
    name: 'Harbor Gulls',
    short: 'GUL',
    shirt: '#14b8a6',
    shirtDark: '#0f766e',
    shorts: '#f8fafc',
    socks: '#14b8a6',
    attackDir: 1, // attacks the right-hand goal
    home: '#0e7490',
  },
  {
    id: 1,
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#f97316',
    shirtDark: '#9a3412',
    shorts: '#1e293b',
    socks: '#f97316',
    attackDir: -1, // attacks the left-hand goal
    home: '#b45309',
  },
];

// Formation spots, as fractions of the pitch (x along the attack direction).
// Each team: goalkeeper, two defenders, a midfielder, a forward.
export const FORMATION = [
  { role: 'GK', x: 0.04, y: 0.5, speed: 250 },
  { role: 'DF', x: 0.26, y: 0.28, speed: 265 },
  { role: 'DF', x: 0.26, y: 0.72, speed: 265 },
  { role: 'MF', x: 0.5, y: 0.5, speed: 285 },
  { role: 'FW', x: 0.72, y: 0.5, speed: 300 },
];

export const PLAYER_R = 13;
export const BALL_R = 7;

export const PHYSICS = {
  playerAccel: 2400,
  playerMax: 300,
  sprintMax: 380,
  playerFriction: 6.5,
  ballFriction: 1.15, // per second, rolling drag
  ballAirDrag: 0.55,
  passSpeed: 560,
  shootSpeed: 780,
  dribbleOffset: 18,
  tackleRange: 15,
  stealCooldown: 0.9,
};

// Small deterministic RNG (mulberry32) so ?shot= states render the same every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
