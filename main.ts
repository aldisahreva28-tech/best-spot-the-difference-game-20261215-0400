// Twin Lanterns hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ — open game/index.html in a
// desktop browser, or run `node serve.ts` and visit the printed address.
// This program copies game/ and screenshots/ beside itself into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes
// dossier.json there with the vendored make.fun library, so the judge reads
// exactly the screenshots and source that ship in this repository.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's caps: 160 KiB of dossier text, at most four screenshots of
// 256 KiB, and game/ within 993 entries / 48 MiB / 1000-byte paths.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(root, "game"), join(outputDir, "game"), { recursive: true });
mkdirSync(join(outputDir, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(outputDir, "screenshots"), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error("main.ts: no dossier.json written: " + error.message);
  process.exitCode = 1;
}
