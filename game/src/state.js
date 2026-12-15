// Game state and rules for Twin Lanterns: the layout both panels share, the
// scene flow (menu, play, pause, complete, game over, victory), scoring,
// the hint lantern, and the particle bursts that celebrate a find.
// Rendering lives in render.js; this file never touches the canvas.

import { SCENES } from "./differences.js";
import { clamp, dist2 } from "./rng.js";
import { playComplete, playFind, playHint, playTick, playTimeUp, playWrong } from "./audio.js";

/** Logical canvas size and where everything sits inside it. */
export const VIEW = {
  width: 1280,
  height: 800,
  hudHeight: 104,
  panelY: 118,
  panelW: 604,
  panelH: 656,
  leftX: 24,
  rightX: 652,
};

/** Fixed button rectangles, shared by the renderer and the input handler. */
export const BUTTONS = {
  hint: { x: 1012, y: 24, w: 118, h: 52 },
  pause: { x: 1142, y: 24, w: 114, h: 52 },
  next: { x: 512, y: 556, w: 256, h: 58 },
  retry: { x: 512, y: 556, w: 256, h: 58 },
  resume: { x: 512, y: 452, w: 256, h: 60 },
  menuFromOverlay: { x: 548, y: 626, w: 184, h: 42 },
  menuFromPause: { x: 548, y: 528, w: 184, h: 46 },
};

/** Scene cards on the menu: three across, two down. */
export function menuCardRect(index) {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return { x: 92 + col * 380, y: 238 + row * 252, w: 336, h: 224 };
}

export const WRONG_TIME_PENALTY = 5;
export const WRONG_SCORE_PENALTY = 25;
export const HINT_SCORE_COST = 50;
export const HINT_COOLDOWN = 20;
export const HINT_PULSE_SECONDS = 2.6;

export function createGame() {
  return {
    mode: "menu", // menu | play | paused | complete | gameover | victory
    sceneIndex: 0,
    found: new Set(),
    mistakes: 0,
    hintsUsed: 0,
    score: 0,
    sceneStartScore: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: SCENES[0].seconds,
    totalTime: SCENES[0].seconds,
    lastWholeSecond: SCENES[0].seconds,
    hintReadyAt: 0,
    hintTarget: null, // { id, x, y, startedAt }
    particles: [],
    wrongMarks: [], // { panel, x, y, startedAt }
    ringBornAt: new Map(), // difference id -> time its ring appeared
    message: null, // { text, kind, until }
    cursor: { x: 302, y: 328, visible: false }, // keyboard magnifier, panel space
    mouse: { x: -100, y: -100 },
    shakeUntil: 0,
    stars: SCENES.map(() => 0),
    completed: SCENES.map(() => false),
    lastBonus: 0,
    lastSceneScore: 0,
    animTime: 0,
    shotMode: false,
  };
}

export function currentScene(game) {
  return SCENES[game.sceneIndex];
}

export function remainingCount(game) {
  return currentScene(game).differences.length - game.found.size;
}

/** Start (or restart) a scene. Score carries through the campaign. */
export function startScene(game, index) {
  game.sceneIndex = index;
  game.mode = "play";
  game.found = new Set();
  game.mistakes = 0;
  game.hintsUsed = 0;
  game.streak = 0;
  game.sceneStartScore = game.score;
  game.totalTime = SCENES[index].seconds;
  game.timeLeft = game.totalTime;
  game.lastWholeSecond = game.totalTime;
  game.hintReadyAt = 0;
  game.hintTarget = null;
  game.particles = [];
  game.wrongMarks = [];
  game.ringBornAt = new Map();
  game.message = {
    text: SCENES[index].name + " — find " + SCENES[index].differences.length + " differences",
    kind: "info",
    until: game.animTime + 3.2,
  };
  game.cursor = { x: 302, y: 328, visible: false };
}

export function goToMenu(game) {
  game.mode = "menu";
  game.hintTarget = null;
  game.message = null;
}

/**
 * Mark a point in panel space (either panel; the pictures mirror each other).
 * Returns "found", "already", "wrong" or "ignored".
 */
export function attemptMark(game, panel, x, y) {
  if (game.mode !== "play") return "ignored";
  const scene = currentScene(game);
  let nearest = null;
  let nearestDist = Infinity;
  for (const diff of scene.differences) {
    const d = dist2(x, y, diff.x, diff.y);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = diff;
    }
  }
  if (nearest && nearestDist <= nearest.r * nearest.r) {
    if (game.found.has(nearest.id)) return "already";
    game.found.add(nearest.id);
    game.ringBornAt.set(nearest.id, game.animTime);
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    const gained = 100 + (game.streak - 1) * 20;
    game.score += gained;
    burstParticles(game, panel, nearest.x, nearest.y);
    playFind(game.streak - 1);
    const left = remainingCount(game);
    game.message = {
      text: nearest.label + (left > 0 ? "  ·  " + left + " to go" : ""),
      kind: "found",
      until: game.animTime + 2.6,
    };
    if (game.hintTarget && game.hintTarget.id === nearest.id) game.hintTarget = null;
    if (left === 0) completeScene(game);
    return "found";
  }
  // A wrong mark: time and score penalties, streak reset, a shake and an X.
  game.mistakes += 1;
  game.streak = 0;
  game.score = Math.max(0, game.score - WRONG_SCORE_PENALTY);
  game.timeLeft = Math.max(0, game.timeLeft - WRONG_TIME_PENALTY);
  game.wrongMarks.push({ panel, x, y, startedAt: game.animTime });
  game.shakeUntil = game.animTime + 0.32;
  playWrong();
  game.message = {
    text: "Not there — minus " + WRONG_TIME_PENALTY + " seconds",
    kind: "wrong",
    until: game.animTime + 1.8,
  };
  if (game.timeLeft <= 0) timeUp(game);
  return "wrong";
}

/** Light the hint lantern over one unfound difference, if it has recharged. */
export function useHint(game) {
  if (game.mode !== "play") return false;
  if (game.animTime < game.hintReadyAt) return false;
  const unfound = currentScene(game).differences.filter((d) => !game.found.has(d.id));
  if (unfound.length === 0) return false;
  const target = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintTarget = { id: target.id, x: target.x, y: target.y, startedAt: game.animTime };
  game.hintReadyAt = game.animTime + HINT_COOLDOWN;
  game.hintsUsed += 1;
  game.score = Math.max(0, game.score - HINT_SCORE_COST);
  playHint();
  game.message = { text: "The lantern glows near one difference…", kind: "info", until: game.animTime + 2.2 };
  return true;
}

export function hintCooldownFraction(game) {
  const left = game.hintReadyAt - game.animTime;
  return left <= 0 ? 0 : clamp(left / HINT_COOLDOWN, 0, 1);
}

function completeScene(game) {
  const scene = currentScene(game);
  game.lastBonus = Math.round(game.timeLeft) * 5;
  game.score += game.lastBonus;
  game.lastSceneScore = game.score - game.sceneStartScore;
  const timeFraction = game.timeLeft / game.totalTime;
  let stars = 1;
  if (timeFraction > 0.22 && game.mistakes <= 4) stars = 2;
  if (timeFraction > 0.42 && game.mistakes <= 1 && game.hintsUsed === 0) stars = 3;
  game.stars[game.sceneIndex] = Math.max(game.stars[game.sceneIndex], stars);
  game.completed[game.sceneIndex] = true;
  game.mode = game.sceneIndex === SCENES.length - 1 ? "victory" : "complete";
  game.hintTarget = null;
  playComplete();
  // A celebratory shower across both panels.
  for (const diff of scene.differences) {
    burstParticles(game, 0, diff.x, diff.y);
    burstParticles(game, 1, diff.x, diff.y);
  }
}

function timeUp(game) {
  game.mode = "gameover";
  game.hintTarget = null;
  playTimeUp();
}

export function advanceToNextScene(game) {
  if (game.sceneIndex < SCENES.length - 1) startScene(game, game.sceneIndex + 1);
  else goToMenu(game);
}

const PARTICLE_COLORS = ["#ffd98a", "#ffb35c", "#fff3cf", "#a8e6c9", "#e87fa0"];

/** A ring of sparks where a difference was found. */
export function burstParticles(game, panel, x, y) {
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + Math.random() * 0.24;
    const speed = 60 + Math.random() * 150;
    game.particles.push({
      panel,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 46,
      bornAt: game.animTime,
      life: 0.75 + Math.random() * 0.5,
      size: 2.2 + Math.random() * 3.2,
      color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
    });
  }
}

/** Advance timers, particles and transient marks by dt seconds. */
export function updateGame(game, dt) {
  game.animTime += dt;
  if (game.mode === "play" && !game.shotMode) {
    game.timeLeft = Math.max(0, game.timeLeft - dt);
    const whole = Math.ceil(game.timeLeft);
    if (whole !== game.lastWholeSecond) {
      game.lastWholeSecond = whole;
      if (whole <= 5 && whole > 0) playTick();
    }
    if (game.timeLeft <= 0) timeUp(game);
  }
  if (game.hintTarget && game.animTime - game.hintTarget.startedAt > HINT_PULSE_SECONDS) {
    game.hintTarget = null;
  }
  game.wrongMarks = game.wrongMarks.filter((mark) => game.animTime - mark.startedAt < 0.9);
  for (const particle of game.particles) {
    const age = game.animTime - particle.bornAt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
    particle.alpha = clamp(1 - age / particle.life, 0, 1);
  }
  game.particles = game.particles.filter((p) => game.animTime - p.bornAt < p.life);
  if (game.message && game.animTime > game.message.until) game.message = null;
}
