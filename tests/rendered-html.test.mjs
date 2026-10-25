import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Grijs Gebied introduction", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="nl">/i);
  assert.match(html, /<title>Grijs Gebied — zie confounding ontstaan<\/title>/i);
  assert.match(html, /Is grijs haar dodelijk\?/i);
  assert.match(html, /Alle personen en gebeurtenissen zijn/i);
  assert.match(html, /Bouw de studie/i);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
});

test("server-renders the open-cohort learning route", async () => {
  const response = await render("/open-cohort");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Wanneer begint iemands tijd\?/i);
  assert.match(html, /delayed entry/i);
  assert.match(html, /Open cohort/i);
});

test("server-renders the competing-risks learning route", async () => {
  const response = await render("/competing-risks");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Niet elk overlijden is hetzelfde event/i);
  assert.match(html, /competing risks/i);
  assert.match(html, /cumulatieve incidentie/i);
});

test("server-renders the time-varying exposure learning route", async () => {
  const response = await render("/time-varying-exposure");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Een baselinefoto is geen film/i);
  assert.match(html, /tijdsafhankelijke exposure/i);
  assert.match(html, /immortal-time bias/i);
});

test("keeps simulation, observation and presentation separated", async () => {
  const [simulation, game, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/simulation.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/ConfoundingGame.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(simulation, /export function generateSourcePopulation/);
  assert.match(simulation, /export function kaplanMeier/);
  const mortalityFunction = simulation.match(
    /function timeToDeathYears[\s\S]*?\r?\n}\r?\n/,
  )?.[0];
  assert.ok(mortalityFunction);
  assert.doesNotMatch(mortalityFunction, /grey|hair|group/i);
  assert.match(game, /PersonObserved|gemeten kenmerken|synthetische deelnemer/i);
  assert.match(game, /protocol\s+vast/i);
  assert.match(layout, /lang="nl"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await assert.rejects(
    access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)),
  );
});
