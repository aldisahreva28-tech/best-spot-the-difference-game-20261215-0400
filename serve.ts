// A tiny static server for playing Twin Lanterns locally:
//   node serve.ts            (then open the printed address)
//   PORT=9000 node serve.ts  (pick another port)
// It serves only the game/ folder beside this file, with no dependencies.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const gameDir = join(fileURLToPath(new URL(".", import.meta.url)), "game");
const port = Number(process.env.PORT ?? 8080);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  const requested = url.pathname === "/" ? "/index.html" : url.pathname;
  // Resolve inside game/ and refuse anything that climbs out of it.
  const filePath = normalize(join(gameDir, requested));
  if (!filePath.startsWith(gameDir)) {
    response.writeHead(403, { "content-type": "text/plain" });
    response.end("forbidden");
    return;
  }
  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      "content-type": MIME[extname(filePath)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/plain" });
    response.end("not found: " + requested);
  }
});

server.listen(port, () => {
  console.log("Twin Lanterns is lit at http://localhost:" + port + "/");
  console.log("Screenshot states: /?shot=cover  /?shot=play  /?shot=hint  /?shot=complete");
});
