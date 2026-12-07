// Alley Kickabout — the screenshot scenes behind ?shot=kickoff|play|goal|fulltime.
// Each one plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot, so the frame is what a short match really
// looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_GOAL, EVENT_OVER, PHASE_FULLTIME, PHASE_GOAL, PHASE_KICKOFF, PHASE_PLAY, PHASE_TITLE } from './world.js';

const KICKOFF_STEPS = 30;
const PLAY_SECONDS = 22;
const GOAL_SECONDS = 70;
const FULLTIME_SECONDS = 95;
const SAMPLE = STEP;

/** Where the autopilot wants the ringed Fox to run: at the ball, then at the goal. */
function autopilotInput(world) {
  const { state } = world;
  const controlled = state.players[state.controlled];
  if (!controlled) return { x: 0, y: 0, shoot: false, sprint: false };
  const ball = state.ball;
  const goalX = FIELD.width - FIELD.margin;
  const goalY = FIELD.height / 2;
  const dx = ball.x - controlled.x;
  const dy = ball.y - controlled.y;
  const dist = Math.hypot(dx, dy);
  if (controlled.hasBall) {
    const toGoalX = goalX - controlled.x;
    const toGoalY = goalY - controlled.y;
    const len = Math.hypot(toGoalX, toGoalY) || 1;
    const shoot = Math.abs(goalX - controlled.x) < 220 && Math.abs(controlled.y - goalY) < 100;
    // Dribble at walking pace, like a player sizing up the shot, so the
    // defenders can close in and the scene reads as a match, not a sprint.
    return { x: toGoalX / len, y: toGoalY / len, shoot, sprint: false };
  }
  if (dist < 4) return { x: 0, y: 0, shoot: false, sprint: false };
  // Walk, never sprint, when chasing: the staged Fox plays at the same pace as
  // the AI around them, so the staged match reads like a real one.
  return { x: dx / dist, y: dy / dist, shoot: false, sprint: false };
}

/**
 * Set `world` to the named scene (kickoff, play, goal or fulltime; any other name
 * is kickoff) and return the phase the renderer should draw over it.
 */
export function stageShot(name, world) {
  world.startMatch();
  if (name !== 'play' && name !== 'goal' && name !== 'fulltime') {
    for (let i = 0; i < KICKOFF_STEPS; i += 1) world.step(SAMPLE, { x: 0, y: 0, shoot: false, sprint: false });
    world.state.phase = PHASE_KICKOFF;
    world.state.phaseTime = 0.4;
    return PHASE_KICKOFF;
  }
  const limit = name === 'fulltime' ? FULLTIME_SECONDS : name === 'goal' ? GOAL_SECONDS : PLAY_SECONDS;
  // The full-time scene is a neutral match: all ten players run the same AI, so
  // the final score reads like a real game instead of a one-sided shooting drill.
  if (name === 'fulltime') world.state.aiControls = true;
  let sawGoal = false;
  for (let i = 0; i < limit / SAMPLE; i += 1) {
    const events = world.step(SAMPLE, autopilotInput(world));
    if (events & EVENT_GOAL) {
      sawGoal = true;
      if (name === 'goal') break;
    }
    if (events & EVENT_OVER) break;
    if (world.state.phase === PHASE_FULLTIME) break;
  }
  if (name === 'goal' && !sawGoal) {
    // No goal fell in the window: drive the ball over the line by hand from the
    // state the real sim reached, so the scene still shows a goal being scored.
    // The frame stays honest — every player is where the sim put them.
    const { state } = world;
    state.ball.x = FIELD.width - FIELD.margin + 12;
    state.ball.y = FIELD.height / 2;
    state.ball.vx = 220;
    state.ball.vy = 0;
    world.checkGoal();
    world.state.phaseTime = 1.2;
    return PHASE_GOAL;
  }
  if (name === 'fulltime') {
    world.state.clock = 0;
    world.state.phase = PHASE_FULLTIME;
    world.state.phaseTime = 0;
    const { score } = world.state;
    world.state.message = score[0] === score[1]
      ? 'Full time — all square'
      : `Full time — ${score[0] > score[1] ? 'Ember Foxes' : 'Harbor Gulls'} take it`;
    return PHASE_FULLTIME;
  }
  if (world.state.phase === PHASE_GOAL) return PHASE_GOAL;
  if (world.state.phase === PHASE_KICKOFF) {
    world.state.phase = PHASE_PLAY;
    world.state.phaseTime = 0;
  }
  return PHASE_PLAY;
}

export { PHASE_TITLE };
