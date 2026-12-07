// Alley Kickabout — the page's entry point: canvas, loop, screens and the ?shot=
// scene mode the screenshots are staged from. The game runs at a fixed 60 Hz
// step with rendering decoupled, so play and staged scenes share one simulation.
import { FIELD, STEP } from './config.js';
import { Sounds } from './audio.js';
import { Input } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_GOAL, EVENT_OVER, PHASE_FULLTIME, PHASE_GOAL, PHASE_KICKOFF, PHASE_PLAY, PHASE_TITLE, World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

const world = new World(seed);
const input = new Input(canvas);
const sounds = new Sounds();
let lastStatus = '';

function announce(text) {
  if (text === lastStatus) return;
  lastStatus = text;
  status.textContent = text;
}

/** Swap the ring to the nearest other Fox, so the human is never stranded. */
function swapControlled() {
  const { state } = world;
  const foxes = state.players.filter((p) => p.team === 0 && !p.keeper);
  let best = foxes[0];
  for (const fox of foxes) {
    const dBest = Math.hypot(best.x - state.ball.x, best.y - state.ball.y);
    const dFox = Math.hypot(fox.x - state.ball.x, fox.y - state.ball.y);
    if (dFox < dBest) best = fox;
  }
  state.controlled = state.players.indexOf(best);
}

function describeState() {
  const { state } = world;
  if (state.phase === PHASE_TITLE) return 'Alley Kickabout. Press Enter to kick off.';
  if (state.phase === PHASE_FULLTIME) return `${state.message}. Press R to play again.`;
  return `${state.score[0]} Foxes, ${state.score[1]} Gulls, ${Math.ceil(state.clock)} seconds left. ${state.message}`;
}

let accumulator = 0;
let lastTime = performance.now();
let lastBallSpeed = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  const keys = input.read();
  const { state } = world;

  if (keys.start && state.phase === PHASE_TITLE) {
    sounds.resume();
    sounds.startCrowd();
    sounds.whistle();
    sounds.click();
    world.startMatch();
  } else if (keys.restart && state.phase === PHASE_FULLTIME) {
    sounds.resume();
    sounds.whistle();
    world.startMatch();
  } else if (keys.swap && state.phase === PHASE_PLAY) {
    swapControlled();
  }

  if (state.phase === PHASE_PLAY || state.phase === PHASE_KICKOFF || state.phase === PHASE_GOAL) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const before = state.phase;
      const events = world.step(STEP, keys);
      if (events & EVENT_GOAL) sounds.goal();
      if (events & EVENT_OVER) sounds.whistle(true);
      if (before === PHASE_KICKOFF && state.phase === PHASE_PLAY) sounds.whistle();
      // A kick lands with a thump: the ball's speed jumps when a foot meets it.
      const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
      if (ballSpeed - lastBallSpeed > 200) sounds.kick();
      lastBallSpeed = ballSpeed;
    }
  }

  render(ctx, world);
  announce(describeState());
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: stage the named scene once, draw it, and stop. No loop, no
  // audio, no input — the frame is exactly what the simulation produced.
  stageShot(shot, world);
  render(ctx, world);
  announce(describeState());
  document.title = `Alley Kickabout — ${shot}`;
} else {
  world.reset();
  render(ctx, world);
  requestAnimationFrame(frame);
}
