// Alley Kickabout — the match itself: players, the ball, the clock and the rules.
// Everything here is plain arithmetic on a flat pitch, stepped at a fixed 60 Hz so a
// staged screenshot scene replays bit-for-bit from its seed.
import { BALL, FIELD, GOAL_CELEBRATION_SECONDS, KICKOFF_SECONDS, MATCH_SECONDS, PLAYER, STEP, TEAMS } from './config.js';
import { mulberry32 } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_KICKOFF = 'kickoff';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

export const EVENT_GOAL = 1;
export const EVENT_OVER = 2;
export const EVENT_KICKOFF = 4;

// Home spots, as fractions of the pitch, for a 5-a-side shape: one keeper, two at
// the back, two up front. Team 1's shape is the mirror of team 0's.
const FORMATION = [
  { x: 0.06, y: 0.5 }, // keeper
  { x: 0.28, y: 0.24 },
  { x: 0.28, y: 0.76 },
  { x: 0.52, y: 0.3 },
  { x: 0.52, y: 0.7 },
];

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Where a player stands when the whistle blows for kickoff. */
export function homePosition(team, index, random) {
  const spot = FORMATION[index];
  const x = team === 0 ? spot.x : 1 - spot.x;
  const jitter = index === 0 ? 0 : (random() - 0.5) * 0.02;
  return {
    x: FIELD.margin + x * (FIELD.width - FIELD.margin * 2),
    y: FIELD.margin + (spot.y + jitter) * (FIELD.height - FIELD.margin * 2),
  };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.random = mulberry32(seed);
    this.state = null;
    this.reset();
  }

  reset() {
    this.random = mulberry32(this.seed);
    const players = [];
    for (let team = 0; team < 2; team += 1) {
      for (let index = 0; index < 5; index += 1) {
        const home = homePosition(team, index, this.random);
        players.push({
          team,
          index,
          number: index + 1,
          keeper: index === 0,
          x: home.x,
          y: home.y,
          homeX: home.x,
          homeY: home.y,
          vx: 0,
          vy: 0,
          hasBall: false,
          dive: 0,
          cooldown: 0, // seconds until this player may shoot again
          stamina: 1,
        });
      }
    }
    this.state = {
      players,
      ball: { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, lastTouch: -1, noCollect: 0 },
      score: [0, 0],
      clock: MATCH_SECONDS,
      phase: PHASE_TITLE,
      phaseTime: 0,
      goalTeam: -1,
      scorer: null,
      controlled: 3, // the Fox the human drives; the ring marks them on screen
      message: '',
      shots: [0, 0],
      possession: -1,
    };
  }

  /** Back to the centre circle after a goal, the conceding side kicking off. */
  kickoff(concededTeam) {
    const { state } = this;
    for (const player of state.players) {
      const home = { x: player.homeX, y: player.homeY };
      player.x = home.x;
      player.y = home.y;
      player.vx = 0;
      player.vy = 0;
      player.hasBall = false;
      player.dive = 0;
    }
    state.ball.x = FIELD.width / 2;
    state.ball.y = FIELD.height / 2;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.lastTouch = -1;
    state.ball.noCollect = 0;
    state.phase = PHASE_KICKOFF;
    state.phaseTime = 0;
    state.goalTeam = -1;
    state.scorer = null;
    state.message = concededTeam === 0 ? 'Gulls to kick off' : 'Foxes to kick off';
    // The kickoff taker is the striker nearest the spot; the ball starts at their feet.
    const taker = state.players.find((p) => p.team === concededTeam && p.index === 3);
    if (taker) {
      taker.x = FIELD.width / 2 - (concededTeam === 0 ? 24 : -24);
      taker.y = FIELD.height / 2;
      taker.hasBall = true;
      state.possession = concededTeam;
    }
  }

  startMatch() {
    this.reset();
    this.state.phase = PHASE_KICKOFF;
    this.state.phaseTime = 0;
    this.state.message = 'Ember Foxes to kick off';
    const taker = this.state.players.find((p) => p.team === 0 && p.index === 3);
    if (taker) {
      taker.x = FIELD.width / 2 - 24;
      taker.y = FIELD.height / 2;
      taker.hasBall = true;
      this.state.possession = 0;
    }
  }
}

// ---- the step: input, AI, ball, goals, clock ----

/** One fixed step of the match. `input` is {x, y, shoot, sprint} for the human's Fox. */
World.prototype.step = function step(dt, input, autopilot) {
  const { state } = this;
  const events = 0;
  state.phaseTime += dt;

  if (state.phase === PHASE_TITLE || state.phase === PHASE_FULLTIME) return events;
  if (state.phase === PHASE_GOAL) {
    if (state.phaseTime >= GOAL_CELEBRATION_SECONDS) this.kickoff(1 - state.goalTeam);
    return events;
  }
  if (state.phase === PHASE_KICKOFF) {
    if (state.phaseTime >= KICKOFF_SECONDS) {
      state.phase = PHASE_PLAY;
      state.phaseTime = 0;
      state.message = '';
    }
    return events;
  }

  // The clock runs only while the ball is live.
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = PHASE_FULLTIME;
    state.phaseTime = 0;
    state.message = state.score[0] === state.score[1]
      ? 'Full time — all square'
      : `Full time — ${TEAMS[state.score[0] > state.score[1] ? 0 : 1].name} take it`;
    return EVENT_OVER;
  }

  // Human control: the ringed Fox runs where the keys point, sprint on Shift.
  // (Staged scenes may hand the ring to the AI instead, for a neutral match.)
  const controlled = state.players[state.controlled];
  if (controlled && state.aiControls) {
    this.stepAI(controlled, dt);
  } else if (controlled) {
    const speed = input.sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    const len = Math.hypot(input.x, input.y) || 1;
    controlled.vx = (input.x / len) * speed * (input.x || input.y ? 1 : 0);
    controlled.vy = (input.y / len) * speed * (input.x || input.y ? 1 : 0);
    if (input.shoot && controlled.hasBall && controlled.cooldown <= 0) this.shoot(controlled);
  }

  // Everyone else plays their role: chase the ball when closest, hold shape otherwise.
  for (const player of state.players) {
    if (player === controlled) continue;
    this.stepAI(player, dt);
  }

  for (const player of state.players) {
    player.x = clamp(player.x + player.vx * dt, FIELD.margin - 10, FIELD.width - FIELD.margin + 10);
    player.y = clamp(player.y + player.vy * dt, FIELD.margin - 6, FIELD.height - FIELD.margin + 6);
    if (player.dive > 0) player.dive -= dt;
    if (player.cooldown > 0) player.cooldown -= dt;
  }

  // Nobody stands inside anyone else: push overlapping players apart so a
  // tackle reads as two bodies, not one blob.
  for (let i = 0; i < state.players.length; i += 1) {
    for (let j = i + 1; j < state.players.length; j += 1) {
      const a = state.players[i];
      const b = state.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER.radius * 2 - 4;
      if (dist > 0.01 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }

  this.stepBall(dt);
  return this.checkGoal();
};

/** A shot from the controlled Fox: hard, low, at the far goal. */
World.prototype.shoot = function shoot(player) {
  const { state } = this;
  const goalX = player.team === 0 ? FIELD.width : 0;
  const goalY = FIELD.height / 2 + (this.random() - 0.5) * FIELD.goalWidth * 0.6;
  const dx = goalX - state.ball.x;
  const dy = goalY - state.ball.y;
  const len = Math.hypot(dx, dy) || 1;
  state.ball.vx = (dx / len) * BALL.shootPower;
  state.ball.vy = (dy / len) * BALL.shootPower;
  state.ball.lastTouch = player.team;
  // A struck ball leaves the foot: nobody, not even the shooter, may pick it
  // straight back up again — it must travel first.
  state.ball.noCollect = 0.4;
  state.shots[player.team] += 1;
  player.hasBall = false;
  player.cooldown = 1.2; // one real attempt, then the shooter must earn the ball back
  state.possession = -1;
};

/** Simple, honest AI: nearest outfield player presses, the rest hold their shape. */
World.prototype.stepAI = function stepAI(player, dt) {
  const { state } = this;
  const ball = state.ball;
  const ownGoalX = player.team === 0 ? 0 : FIELD.width;
  const goalY = FIELD.height / 2;

  if (player.keeper) {
    // A keeper with the ball does not sit on it: after a beat, punt it upfield
    // to a teammate so play restarts instead of stalling at their feet.
    if (player.hasBall) {
      player.vx = 0;
      player.vy = 0;
      const mate = state.players.find((p) => p.team === player.team && p.index === 3);
      const target = mate ?? { x: FIELD.width / 2, y: FIELD.height / 2 };
      const dx = target.x - ball.x;
      const dy = target.y - ball.y;
      const len = Math.hypot(dx, dy) || 1;
      ball.vx = (dx / len) * 380;
      ball.vy = (dy / len) * 380;
      ball.lastTouch = player.team;
      ball.noCollect = 0.4; // the punt must travel before anyone collects it
      player.hasBall = false;
      state.possession = -1;
      return;
    }
    // The keeper shuffles along the goal line with the ball and dives at close shots.
    const targetX = ownGoalX + (player.team === 0 ? 26 : -26);
    const targetY = clamp(ball.y, goalY - FIELD.goalWidth / 2, goalY + FIELD.goalWidth / 2);
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(PLAYER.walkSpeed * 1.15, dist * 8);
    player.vx = (dx / dist) * speed;
    player.vy = (dy / dist) * speed;
    const ballDist = distance(player.x, player.y, ball.x, ball.y);
    if (ballDist < 170 && Math.abs(ball.vx) > 80) {
      // Dive across the mouth toward the ball's line, not out of the goal.
      player.dive = 0.45;
      player.vy = clamp((ball.y - player.y) * 6, -320, 320);
      player.vx = clamp(ball.vx * 0.15, -80, 80);
    }
    return;
  }

  // Who on this team is nearest the ball? Only they press; the rest hold shape.
  const mates = state.players.filter((p) => p.team === player.team && !p.keeper);
  let nearest = mates[0];
  for (const mate of mates) {
    if (distance(mate.x, mate.y, ball.x, ball.y) < distance(nearest.x, nearest.y, ball.x, ball.y)) nearest = mate;
  }
  let tx;
  let ty;
  if (player === nearest) {
    tx = ball.x;
    ty = ball.y;
  } else if (player.hasBall) {
    tx = player.team === 0 ? FIELD.width : 0;
    ty = goalY;
  } else {
    // Hold a shifted home spot: upfield when we have it, back when we don't.
    const shift = state.possession === player.team ? 0.12 : -0.06;
    const dir = player.team === 0 ? 1 : -1;
    tx = player.homeX + shift * FIELD.width * dir;
    ty = player.homeY;
  }
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = player === nearest ? PLAYER.walkSpeed * 0.92 : PLAYER.walkSpeed * 0.7;
  const arrive = Math.min(speed, dist * 6);
  player.vx = (dx / dist) * arrive;
  player.vy = (dy / dist) * arrive;

  // An AI player with the ball dribbles upfield and shoots when the goal is open.
  if (player.hasBall && player.cooldown <= 0) {
    const goalDist = Math.abs((player.team === 0 ? FIELD.width : 0) - player.x);
    if (goalDist < 260 && Math.abs(player.y - goalY) < 120) {
      this.shoot(player);
    }
  }
};

/** Ball rolls, slows, bounces off the boards, and sticks to a dribbler's feet. */
World.prototype.stepBall = function stepBall(dt) {
  const { state } = this;
  const ball = state.ball;
  const carrier = state.players.find((p) => p.hasBall);
  if (carrier) {
    ball.x = carrier.x + (carrier.team === 0 ? 20 : -20);
    ball.y = carrier.y + 6;
    ball.vx = 0;
    ball.vy = 0;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.vx *= BALL.friction;
  ball.vy *= BALL.friction;
  if (Math.hypot(ball.vx, ball.vy) < BALL.minKickSpeed) {
    ball.vx = 0;
    ball.vy = 0;
  }
  const top = FIELD.margin;
  const bottom = FIELD.height - FIELD.margin;
  if (ball.y - BALL.radius < top) {
    ball.y = top + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.7;
  }
  if (ball.y + BALL.radius > bottom) {
    ball.y = bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.7;
  }
  // Behind the goal lines the ball is still live until it crosses inside the mouth.
  const left = FIELD.margin;
  const right = FIELD.width - FIELD.margin;
  const inMouth = Math.abs(ball.y - FIELD.height / 2) < FIELD.goalWidth / 2;
  if (ball.x - BALL.radius < left && !inMouth) {
    ball.x = left + BALL.radius;
    ball.vx = Math.abs(ball.vx) * 0.7;
  }
  if (ball.x + BALL.radius > right && !inMouth) {
    ball.x = right - BALL.radius;
    ball.vx = -Math.abs(ball.vx) * 0.7;
  }
  // A loose ball is won by the first player who reaches it — unless it was just
  // struck, in which case it must travel before anyone may collect it.
  if (ball.noCollect > 0) ball.noCollect -= dt;
  else {
    for (const player of state.players) {
      // A diving keeper covers more ground: their reach is a full body length.
      const reach = player.keeper && player.dive > 0
        ? PLAYER.radius + BALL.radius + 16
        : PLAYER.radius + BALL.radius + 2;
      if (distance(player.x, player.y, ball.x, ball.y) < reach) {
        player.hasBall = true;
        state.possession = player.team;
        ball.lastTouch = player.team;
        break;
      }
    }
  }
};

/** A goal is a ball fully past the line inside the mouth; then celebrate. */
World.prototype.checkGoal = function checkGoal() {
  const { state } = this;
  const ball = state.ball;
  const inMouth = Math.abs(ball.y - FIELD.height / 2) < FIELD.goalWidth / 2 - 4;
  if (!inMouth) return 0;
  let scorer = -1;
  if (ball.x < FIELD.margin - BALL.radius) scorer = 1;
  if (ball.x > FIELD.width - FIELD.margin + BALL.radius) scorer = 0;
  if (scorer < 0) return 0;
  state.score[scorer] += 1;
  state.goalTeam = scorer;
  state.scorer = state.players.find((p) => p.team === scorer && p.hasBall) ?? null;
  state.phase = PHASE_GOAL;
  state.phaseTime = 0;
  state.message = `GOAL — ${TEAMS[scorer].name}!`;
  for (const player of state.players) player.hasBall = false;
  return EVENT_GOAL;
};

export { STEP };
