import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const html = read("../../index.html");
const start = html.indexOf(
  "const features={",
  html.indexOf("const nexoArtBase="),
);
const end = html.indexOf("const seed=()=>", start);
assert(start > 0 && end > start);
const parse = runInNewContext(
  html.slice(start, end) +
    "\nconst nexoArtBase={features,times,colors};\n" +
    read("legacy.js") +
    "\n" +
    read("plan.js") +
    "\nplan",
  {
    crypto: webcrypto,
    uid: () => webcrypto.randomUUID(),
    tidy: (q) => q.toLowerCase().replaceAll("ё", "е").trim(),
    response: (mode, text, short, data) => data,
  },
);
const ask = (q, last) => parse(q, last)?.scene;
for (const word of [
  "освещение",
  "помещение",
  "смущение",
  "песок",
  "компас",
  "dogma",
]) {
  assert(!ask("Нарисуй замок и " + word).dog, word);
}
for (const word of [
  "щенка",
  "щенок",
  "щенков",
  "щенят",
  "собаку",
  "собачку",
  "пса",
  "пёсика",
  "пёс",
  "dog",
  "puppy",
]) {
  assert(ask("Нарисуй " + word)?.dog, word);
}
const scene = ask(
  "Нарисуй в 3D гигантского золотого дракона на острове посреди океана. Рядом стоит средневековый замок, а над ним парит фиолетовая планета с кольцами. На небе северное сияние, вокруг летят светлячки. Сделай кинематографическое освещение.",
);
const obj = Object.fromEntries(scene.nodes.map((n) => [n.type, n]));
assert(!obj.dog);
assert.equal(obj.dragon.scale, 1.6);
assert.equal(obj.dragon.material, "gold");
assert.equal(obj.planet.color, "#9265e8");
for (const n of [obj.castle, obj.planet, obj.island]) {
  assert.equal(n.scale, 1);
  assert.equal(n.material, "matte");
}
assert(obj.planet.position[1] > obj.castle.position[1]);
assert(obj.castle.position[0] < 0 && obj.dragon.position[0] > 0);
const edit = ask("Замени дракона на синего робота", { scene });
assert(!edit.objects.dragon);
assert.equal(edit.nodes.find((n) => n.type === "robot").color, "#5086eb");
assert.equal(edit.nodes.find((n) => n.type === "planet").color, "#9265e8");
for (const q of [
  "Нарисуй красного робота и синего дракона",
  "Нарисуй синего дракона и красного робота",
]) {
  const nodes = ask(q).nodes;
  assert.equal(nodes.find((n) => n.type === "robot").color, "#ea5342");
  assert.equal(nodes.find((n) => n.type === "dragon").color, "#5086eb");
}
console.log("Scene parsing checks passed");
