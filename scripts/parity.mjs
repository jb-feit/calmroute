// Checks that the phone's JavaScript produces the same features and scores as the Python training code.
//   node scripts/parity.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "parity-"));
for (const f of ["treeModel", "sensorFeatures", "roadFeatures"]) {
  const src = fs.readFileSync(path.join(root, "src/core", f + ".js"), "utf8").replace(/from "\.\/(\w+)"/g, 'from "./$1.mjs"');
  fs.writeFileSync(path.join(tmp, f + ".mjs"), src);
}
const load = (n) => import(pathToFileURL(path.join(tmp, n + ".mjs")).href);
const { createScorer, windowFeatures } = await load("sensorFeatures");
const { roadVec } = await load("roadFeatures");
const { predictTrees } = await load("treeModel");
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const sensor = readJson("src/models/sensor_model.json"), road = readJson("src/models/road_model.json");
const fx = readJson("scripts/fixtures/parity.json");

let bad = 0, worst = 0;
const close = (a, b, what, tol = 1e-6) => {
  const d = Math.abs(a - b) / Math.max(1, Math.abs(b));
  worst = Math.max(worst, d);
  if (!(d <= tol)) { bad++; console.log(`MISMATCH ${what}: js ${a} vs python ${b}`); }
};

const scorer = createScorer(() => sensor);
fx.windows.forEach((w, i) => {
  const win = w.map(([ax, ay, az, gx, gy, gz]) => ({ ax, ay, az, gx, gy, gz }));
  const base = windowFeatures(win);
  base.forEach((v, k) => close(v, fx.sensor[i].base[k], `window ${i} base[${k}]`));
  const r = scorer.score(win, fx.sens);
  r.x.forEach((v, k) => close(v, fx.sensor[i].x[k], `window ${i} x[${k}]`));
  close(r.score, fx.sensor[i].score, `window ${i} score`);
});
fx.road.forEach((c, i) => {
  const v = roadVec(c.f);
  v.forEach((x, k) => close(x, c.vec[k], `road ${i} vec[${k}]`));
  close(Math.min(1, Math.max(0, predictTrees(road, v))), c.score, `road ${i} score`);
});
console.log(bad ? `FAILED: ${bad} mismatches` : `OK: ${fx.windows.length} windows and ${fx.road.length} road cases match Python (worst relative diff ${worst.toExponential(1)})`);
process.exit(bad ? 1 : 0);
