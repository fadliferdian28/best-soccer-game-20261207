// Alley Kickabout — everything the eye sees: striped pitch, goals, players, ball,
// scoreboard, clock and the title, goal and full-time screens. Drawn on one canvas
// at the logical pitch size, scaled to the window by CSS.
import { BALL, FIELD, MATCH_SECONDS, PLAYER, TEAMS } from './config.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_KICKOFF, PHASE_PLAY, PHASE_TITLE } from './world.js';

const STRIPES = ['#2f9e44', '#2b8a3e'];
const LINE = 'rgba(255, 255, 255, 0.9)';

function clockText(seconds) {
  const left = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(left / 60);
  const secs = left % 60;
  return `${minutes}:${String(secs).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx, state) {
  const { margin } = FIELD;
  const left = margin;
  const top = margin;
  const right = FIELD.width - margin;
  const bottom = FIELD.height - margin;
  const width = right - left;
  const height = bottom - top;

  // Mown stripes across the whole canvas, then the pitch rectangle.
  for (let i = 0; i < 10; i += 1) {
    ctx.fillStyle = STRIPES[i % 2];
    ctx.fillRect((FIELD.width / 10) * i, 0, FIELD.width / 10 + 1, FIELD.height);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 3;
  ctx.strokeRect(left, top, width, height);
  ctx.beginPath();
  ctx.moveTo(FIELD.width / 2, top);
  ctx.lineTo(FIELD.width / 2, bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD.width / 2, FIELD.height / 2, FIELD.centreCircle, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(FIELD.width / 2, FIELD.height / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = LINE;
  ctx.fill();

  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x = side === 0 ? left : right;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? left : right - 130, FIELD.height / 2 - 110, 130, 220);
    ctx.strokeRect(side === 0 ? left : right - 56, FIELD.height / 2 - 62, 56, 124);
    void dir;
    void x;
  }
  // Corner arcs.
  for (const [cx, cy] of [[left, top], [right, top], [left, bottom], [right, bottom]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The crowd: a dotted stand along the top and bottom edges.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  for (let x = 12; x < FIELD.width - 12; x += 18) {
    for (const y of [8, 18]) ctx.fillRect(x, y, 6, 6);
    for (const y of [FIELD.height - 24, FIELD.height - 14]) ctx.fillRect(x, y, 6, 6);
  }
  void state;
}

function drawGoals(ctx) {
  const { margin } = FIELD;
  const top = FIELD.height / 2 - FIELD.goalWidth / 2;
  for (const side of [0, 1]) {
    const x = side === 0 ? margin - FIELD.goalDepth : FIELD.width - margin;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x, top, FIELD.goalDepth, FIELD.goalWidth);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, top, FIELD.goalDepth, FIELD.goalWidth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    for (let gy = top + 12; gy < top + FIELD.goalWidth; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + FIELD.goalDepth, gy);
      ctx.stroke();
    }
    for (let gx = x + 8; gx < x + FIELD.goalDepth; gx += 8) {
      ctx.beginPath();
      ctx.moveTo(gx, top);
      ctx.lineTo(gx, top + FIELD.goalWidth);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, player, controlled) {
  const team = TEAMS[player.team];
  const shirt = player.keeper ? team.keeperShirt : team.shirt;
  // Soft shadow, then the body, then the number.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(player.x + 3, player.y + PLAYER.radius - 2, PLAYER.radius, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (controlled) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    // A small marker above the ringed Fox so the eye finds them instantly.
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - PLAYER.radius - 16);
    ctx.lineTo(player.x - 6, player.y - PLAYER.radius - 26);
    ctx.lineTo(player.x + 6, player.y - PLAYER.radius - 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = shirt;
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(player.x, player.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = player.keeper ? '#1f2937' : '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), player.x, player.y + 1);
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 5, BALL.radius, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 6.5, ball.y + Math.sin(a) * 6.5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScoreboard(ctx, state) {
  const w = 460;
  const h = 64;
  const x = (FIELD.width - w) / 2;
  const y = 6;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].shirt;
  ctx.textAlign = 'left';
  ctx.fillText('FOX', x + 18, y + 22);
  ctx.fillStyle = TEAMS[1].shirt;
  ctx.textAlign = 'right';
  ctx.fillText('GUL', x + w - 18, y + 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score[0]}  :  ${state.score[1]}`, FIELD.width / 2, y + 22);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.fillText(clockText(state.clock), FIELD.width / 2, y + 47);
  // Thin progress bar under the clock: the match draining away.
  const played = 1 - state.clock / MATCH_SECONDS;
  ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
  ctx.fillRect(x + 14, y + h - 4, (w - 28) * played, 2);
}

function drawBanner(ctx, title, sub) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, FIELD.height / 2 - 74, FIELD.width, 148);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, FIELD.width / 2, FIELD.height / 2 - 22);
  if (sub) {
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(sub, FIELD.width / 2, FIELD.height / 2 + 34);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 20, 12, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('EMBER STREET LEAGUE', FIELD.width / 2, 132);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px system-ui, sans-serif';
  ctx.fillText('ALLEY KICKABOUT', FIELD.width / 2, 200);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Ember Foxes vs Harbor Gulls  ·  5-a-side  ·  90 seconds', FIELD.width / 2, 252);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.fillText('Press Enter or click to kick off', FIELD.width / 2, 330);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('WASD / arrows to run  ·  Space to shoot  ·  Shift to sprint  ·  Tab to swap Fox', FIELD.width / 2, 372);
  ctx.fillText('Drag with the mouse to steer  ·  R restarts after full time', FIELD.width / 2, 400);
  void state;
}

function drawFulltime(ctx, state) {
  ctx.fillStyle = 'rgba(10, 20, 12, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const winner = state.score[0] === state.score[1] ? null : state.score[0] > state.score[1] ? 0 : 1;
  drawBanner(
    ctx,
    'FULL TIME',
    winner === null
      ? `${state.score[0]} – ${state.score[1]} · honours even`
      : `${TEAMS[winner].name} win ${state.score[0]} – ${state.score[1]}`,
  );
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.fillText(`Shots — Foxes ${state.shots[0]} · Gulls ${state.shots[1]}`, FIELD.width / 2, FIELD.height / 2 + 96);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R to play again', FIELD.width / 2, FIELD.height / 2 + 132);
}

function drawHint(ctx, state) {
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const hint = state.phase === PHASE_PLAY
    ? 'WASD / arrows run · Space shoots · Shift sprints · Tab swaps Fox'
    : 'Alley Kickabout — Ember Foxes vs Harbor Gulls';
  ctx.fillText(hint, 16, FIELD.height - 16);
}

/** Draw one frame of the match for the given world state. */
export function render(ctx, world) {
  const { state } = world;
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawPitch(ctx, state);
  drawGoals(ctx);
  for (const player of state.players) {
    const controlled = state.phase === PHASE_PLAY && player.team === 0 && state.players.indexOf(player) === state.controlled;
    drawPlayer(ctx, player, controlled);
  }
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
  if (state.phase === PHASE_TITLE) {
    drawTitle(ctx, state);
  } else if (state.phase === PHASE_KICKOFF) {
    drawBanner(ctx, 'KICK OFF', state.message);
  } else if (state.phase === PHASE_GOAL) {
    drawBanner(ctx, 'GOAL!', `${state.message}  ·  ${state.score[0]} – ${state.score[1]}`);
  } else if (state.phase === PHASE_FULLTIME) {
    drawFulltime(ctx, state);
  } else {
    drawHint(ctx, state);
  }
}
