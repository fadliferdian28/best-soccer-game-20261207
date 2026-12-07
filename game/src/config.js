// Alley Kickabout — configuration: one place for every number the game tunes by.
// A 5-a-side street match: 90 seconds on the clock, first whistle to full time.
export const FIELD = {
  width: 960,
  height: 600,
  margin: 28, // space between the touchline and the canvas edge
  goalDepth: 26,
  goalWidth: 170,
  centreCircle: 78,
};

export const MATCH_SECONDS = 90;
export const GOAL_CELEBRATION_SECONDS = 3;
export const KICKOFF_SECONDS = 1.2;

export const BALL = {
  radius: 9,
  friction: 0.978, // kept per step at 60 steps a second
  maxSpeed: 620,
  kickPower: 430,
  shootPower: 560,
  minKickSpeed: 60,
};

export const PLAYER = {
  radius: 16,
  walkSpeed: 235,
  sprintSpeed: 315,
  accel: 2100,
  keeperRadius: 18,
};

// Team colours are chosen to read apart at a glance when the screenshots shrink:
// ember orange against deep teal, on a green striped pitch.
export const TEAMS = [
  {
    name: 'Ember Foxes',
    short: 'FOX',
    shirt: '#f97316',
    trim: '#fff7ed',
    shorts: '#7c2d12',
    keeperShirt: '#facc15',
  },
  {
    name: 'Harbor Gulls',
    short: 'GUL',
    shirt: '#0d9488',
    trim: '#ecfeff',
    shorts: '#134e4a',
    keeperShirt: '#e879f9',
  },
];

export const STEP = 1 / 60;
