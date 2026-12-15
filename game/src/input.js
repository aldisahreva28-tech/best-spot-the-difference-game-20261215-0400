// Mouse and keyboard for Twin Lanterns. Clicks land in logical canvas
// coordinates (1280x800) whatever the window size; a click inside either
// picture marks that point in panel space, and the keyboard magnifier is
// mirrored on both pictures so Enter can mark from the keyboard alone.

import { SCENES } from "./differences.js";
import { BUTTONS, VIEW, advanceToNextScene, attemptMark, goToMenu, menuCardRect, startScene, useHint } from "./state.js";
import { pointInRect } from "./render.js";
import { playClick, unlockAudio } from "./audio.js";
import { clamp } from "./rng.js";

const CURSOR_STEP = 26;
const CURSOR_FINE_STEP = 7;

export function attachInput(canvas, game) {
  canvas.addEventListener("pointermove", (event) => {
    const point = toLogical(canvas, event);
    game.mouse.x = point.x;
    game.mouse.y = point.y;
  });

  canvas.addEventListener("pointerdown", (event) => {
    unlockAudio();
    canvas.focus();
    const point = toLogical(canvas, event);
    game.mouse.x = point.x;
    game.mouse.y = point.y;
    handleClick(game, point.x, point.y);
  });

  canvas.addEventListener("pointerleave", () => {
    game.mouse.x = -100;
    game.mouse.y = -100;
  });

  window.addEventListener("keydown", (event) => {
    unlockAudio();
    if (handleKey(game, event)) event.preventDefault();
  });
}

function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

function handleClick(game, x, y) {
  if (game.mode === "menu") {
    for (let i = 0; i < SCENES.length; i++) {
      if (pointInRect(x, y, menuCardRect(i))) {
        playClick();
        startScene(game, i);
        return;
      }
    }
    return;
  }

  // HUD buttons work in every in-scene mode.
  if (pointInRect(x, y, BUTTONS.hint)) {
    if (game.mode === "play") useHint(game);
    return;
  }
  if (pointInRect(x, y, BUTTONS.pause)) {
    togglePause(game);
    return;
  }

  if (game.mode === "play") {
    const panel = panelAt(x, y);
    if (panel) attemptMark(game, panel.index, panel.x, panel.y);
    return;
  }
  if (game.mode === "paused") {
    if (pointInRect(x, y, BUTTONS.resume)) togglePause(game);
    else if (pointInRect(x, y, BUTTONS.menuFromPause)) goToMenu(game);
    return;
  }
  if (game.mode === "complete" || game.mode === "victory") {
    if (pointInRect(x, y, BUTTONS.next)) {
      playClick();
      advanceToNextScene(game);
    } else if (game.mode === "complete" && pointInRect(x, y, BUTTONS.menuFromOverlay)) {
      playClick();
      goToMenu(game);
    }
    return;
  }
  if (game.mode === "gameover") {
    if (pointInRect(x, y, BUTTONS.retry)) {
      playClick();
      startScene(game, game.sceneIndex);
    } else if (pointInRect(x, y, BUTTONS.menuFromOverlay)) {
      playClick();
      goToMenu(game);
    }
  }
}

/** Which picture a logical point falls in, and where inside it. */
function panelAt(x, y) {
  if (y < VIEW.panelY || y > VIEW.panelY + VIEW.panelH) return null;
  if (x >= VIEW.leftX && x <= VIEW.leftX + VIEW.panelW) {
    return { index: 0, x: x - VIEW.leftX, y: y - VIEW.panelY };
  }
  if (x >= VIEW.rightX && x <= VIEW.rightX + VIEW.panelW) {
    return { index: 1, x: x - VIEW.rightX, y: y - VIEW.panelY };
  }
  return null;
}

function togglePause(game) {
  if (game.mode === "play") {
    game.mode = "paused";
    playClick();
  } else if (game.mode === "paused") {
    game.mode = "play";
    playClick();
  }
}

/** Returns true when the key was consumed. */
function handleKey(game, event) {
  const key = event.key;
  const lower = key.toLowerCase();

  if (game.mode === "menu") {
    const digit = Number.parseInt(key, 10);
    if (digit >= 1 && digit <= SCENES.length) {
      playClick();
      startScene(game, digit - 1);
      return true;
    }
    if (key === "Enter" || key === " ") {
      playClick();
      startScene(game, 0);
      return true;
    }
    return false;
  }

  if (lower === "p" || key === "Escape") {
    if (game.mode === "play" || game.mode === "paused") {
      togglePause(game);
      return true;
    }
    return false;
  }
  if (lower === "m") {
    goToMenu(game);
    return true;
  }
  if (lower === "r" && game.mode !== "complete" && game.mode !== "victory") {
    playClick();
    startScene(game, game.sceneIndex);
    return true;
  }
  if ((key === "Enter" || key === " ") && (game.mode === "complete" || game.mode === "victory")) {
    playClick();
    advanceToNextScene(game);
    return true;
  }
  if (game.mode !== "play") return false;

  if (lower === "h") {
    useHint(game);
    return true;
  }
  const step = event.shiftKey ? CURSOR_FINE_STEP : CURSOR_STEP;
  const moves = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
    a: [-step, 0],
    d: [step, 0],
    w: [0, -step],
    s: [0, step],
  };
  const move = moves[key] || moves[lower];
  if (move) {
    game.cursor.visible = true;
    game.cursor.x = clamp(game.cursor.x + move[0], 8, VIEW.panelW - 8);
    game.cursor.y = clamp(game.cursor.y + move[1], 8, VIEW.panelH - 8);
    return true;
  }
  if (key === "Enter" || key === " ") {
    game.cursor.visible = true;
    attemptMark(game, 0, game.cursor.x, game.cursor.y);
    return true;
  }
  return false;
}
