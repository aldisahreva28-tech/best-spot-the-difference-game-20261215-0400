// Deterministic screenshot states, reached with ?shot=cover|play|hint|complete.
// Each one freezes the clock and the animation time at a composed moment —
// rings settled on found differences, several still hiding, the remaining
// counter mid-count — so the screenshots in screenshots/ are honest renders
// of the game itself, reproducible from shots.json.

import { SCENES } from "./differences.js";
import { startScene } from "./state.js";

const FROZEN_TIME = 42.5;

function markFound(game, ids) {
  const scene = SCENES[game.sceneIndex];
  for (const id of ids) {
    game.found.add(id);
    // Rings long settled, so the pop animation rests at full size.
    game.ringBornAt.set(id, FROZEN_TIME - 4);
  }
  void scene;
}

/** A still burst of sparks around a ring, as if it was just found. */
function frozenBurst(game, panel, x, y) {
  const colors = ["#ffd98a", "#ffb35c", "#fff3cf", "#a8e6c9", "#e87fa0"];
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const dist = 34 + (i % 5) * 11;
    game.particles.push({
      panel,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist * 0.82,
      vx: 0,
      vy: 0,
      bornAt: FROZEN_TIME - 0.3,
      life: 4,
      size: 2.6 + (i % 4),
      color: colors[i % colors.length],
      alpha: 0.95,
    });
  }
}

function freeze(game) {
  game.shotMode = true;
  game.animTime = FROZEN_TIME;
  game.mouse.x = -100;
  game.mouse.y = -100;
  game.cursor.visible = false;
}

/**
 * Apply a ?shot= state if present. Returns the shot name, or null for a
 * normal visit (the menu).
 */
export function applyShotFromUrl(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (!shot) return null;

  if (shot === "cover") {
    // Harbor Dawn mid-hunt: three rings placed, five still hiding.
    startScene(game, 0);
    game.score = 360;
    game.streak = 3;
    game.bestStreak = 3;
    game.timeLeft = 107;
    markFound(game, ["sun-rays", "sail-color", "window-lit"]);
    game.ringBornAt.set("sail-color", FROZEN_TIME - 0.42);
    frozenBurst(game, 0, 322, 492);
    frozenBurst(game, 1, 322, 492);
    game.message = { text: "The middle sail changed colour  ·  5 to go", kind: "found", until: FROZEN_TIME + 60 };
  } else if (shot === "play") {
    // Market Morning, half solved, magnifier hovering by the stalls.
    startScene(game, 1);
    game.score = 1240;
    game.streak = 2;
    game.bestStreak = 4;
    game.timeLeft = 83;
    markFound(game, ["awning-color", "apples", "tower-clock", "stall-sign"]);
    game.ringBornAt.set("stall-sign", FROZEN_TIME - 0.42);
    frozenBurst(game, 1, 488, 394);
    game.cursor = { x: 398, y: 242, visible: true };
    game.message = { text: "The sign's sun became a moon  ·  4 to go", kind: "found", until: FROZEN_TIME + 60 };
  } else if (shot === "hint") {
    // Night Festival with the hint lantern lit over one hiding difference.
    startScene(game, 4);
    game.score = 2180;
    game.streak = 3;
    game.bestStreak = 5;
    game.timeLeft = 64;
    game.hintsUsed = 1;
    markFound(game, ["cabin-color", "firework", "stall-stars"]);
    game.hintTarget = { id: "bulb-color", x: 456, y: 280, startedAt: FROZEN_TIME - 0.9 };
    game.hintReadyAt = FROZEN_TIME + 13;
    game.message = { text: "The lantern glows near one difference…", kind: "info", until: FROZEN_TIME + 60 };
  } else if (shot === "complete") {
    // Garden Cottage solved: every ring placed behind the celebration card.
    startScene(game, 2);
    game.score = 1690;
    game.timeLeft = 71;
    game.mistakes = 1;
    markFound(game, SCENES[2].differences.map((d) => d.id));
    game.lastBonus = 355;
    game.lastSceneScore = 1115;
    game.stars[2] = 3;
    game.completed[2] = true;
    game.mode = "complete";
    game.message = null;
  } else if (shot === "menu") {
    game.mode = "menu";
    game.stars = [3, 2, 0, 0, 0, 0];
    game.completed = [true, true, false, false, false, false];
    game.score = 1240;
  } else {
    return null;
  }

  freeze(game);
  return shot;
}
