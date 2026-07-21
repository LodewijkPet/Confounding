import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("exposes explicit motion, glossary and teacher controls", async () => {
  const [game, styles] = await Promise.all([
    readFile(new URL("../app/ConfoundingGame.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(game, /aria-pressed=\{reducedMotion\}/);
  assert.match(game, /aria-modal="true"[\s\S]*role="dialog"/);
  assert.match(game, /Rustige modus/);
  assert.match(game, /Docentmodus/);
  assert.match(game, /Begrippenlijst/);
  assert.match(styles, /\.motion-reduced[\s\S]*animation-duration/);
});

test("provides keyboard follow-up and visible chart data tables", async () => {
  const game = await readFile(
    new URL("../app/ConfoundingGame.tsx", import.meta.url),
    "utf8",
  );

  assert.match(game, /event\.code === "Space"/);
  assert.match(game, /event\.key === "ArrowUp"/);
  assert.match(game, /event\.key === "End"/);
  assert.match(game, /Ruwe Kaplan-Meieroverleving en aantal nog in leven/);
  assert.match(game, /Modelgestandaardiseerde overleving per exposurewaarde/);
  assert.match(game, /aria-expanded=\{tableVisible\}/);
});
