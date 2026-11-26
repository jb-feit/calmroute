// Learn from real rides: log rated moments, train a tiny on-device model,
// and discover the person's own triggers.
import { load, save } from "./storage";
import { distance } from "./geo";

const EX = "calmroute.examples";
const MODEL = "calmroute.model";
let model = null;

export async function initLearning() { model = await load(MODEL, null); }
export const loadExamples = () => load(EX, []);

// label: "sick" | "fine" | "ok_weak" (quiet stretch, no alert: weak negative)
export async function logExample(ex) {
  const all = await load(EX, []);
  all.push({ ...ex, time: ex.time || Date.now() });
  await save(EX, all.slice(-1000));
}

const ROUGH = /^(roundabout|uturn|turn-sharp|ramp|fork)/;
const aLatOf = (f) => {
  const v = (f.speedKph ?? 40) / 3.6;
  return (v * v * ((f.totalTurnDeg * Math.PI) / 180)) / Math.max(f.lengthM, 1);
};

export function tagsOf(f) {
  const t = [];
  if ((f.totalTurnDeg / Math.max(f.lengthM, 1)) * 100 > 20) t.push("winding");
  if (ROUGH.test(f.maneuver)) t.push("turns");
  if (Math.abs(f.gradePct || 0) > 6) t.push("hills");
  if (aLatOf(f) > 1.5) t.push("fast");
  if (f.construction) t.push("roadworks");
  return t;
}

const vec = (f) => [
  Math.min(1, (f.totalTurnDeg / Math.max(f.lengthM, 1)) * (100 / 45)),
  Math.min(1, aLatOf(f) / 3),
  Math.min(1, Math.abs(f.gradePct || 0) / 10),
  ROUGH.test(f.maneuver) ? 1 : 0,
  f.construction ? 1 : 0,
];
const sig = (z) => 1 / (1 + Math.exp(-z));
const dot = (m, x) => m.b + m.w.reduce((a, wi, i) => a + wi * x[i], 0);

// Logistic regression by SGD. Needs a few rated examples of each kind.
export async function retrain() {
  const ex = (await load(EX, [])).filter((e) => e.features && ["sick", "fine", "ok_weak"].includes(e.label));
  const pos = ex.filter((e) => e.label === "sick").length;
  if (pos < 3 || ex.length - pos < 3) return null;
  const m = { w: [0, 0, 0, 0, 0], b: -1, n: ex.length };
  for (let ep = 0; ep < 300; ep++) {
    for (const e of ex) {
      const x = vec(e.features);
      const err = (sig(dot(m, x)) - (e.label === "sick" ? 1 : 0)) * (e.label === "ok_weak" ? 0.3 : 1);
      m.w = m.w.map((wi, i) => wi - 0.05 * err * x[i]);
      m.b -= 0.05 * err;
    }
  }
  model = m;
  await save(MODEL, m);
  return m;
}

// Blend the base score with what this person's rides taught the model (up to 60% at 50 examples).
export function adjust(score, f) {
  if (!model) return score;
  const mix = Math.min(0.6, (model.n / 50) * 0.6);
  return score * (1 - mix) + sig(dot(model, vec(f))) * mix;
}

// Match a GPS fix to the nearest segment of the route being ridden.
export function featuresAt(route, pos) {
  if (!route || !pos) return null;
  let best = null, d = 80;
  for (const s of route.segments) {
    const dd = distance(s.coords[Math.floor(s.coords.length / 2)], pos);
    if (dd < d) { d = dd; best = s; }
  }
  return best ? { ...best.features } : null;
}

// Which road traits are over-represented in the moments you felt sick?
export async function discoverTriggers() {
  const ex = (await load(EX, [])).filter((e) => e.features && (e.label === "sick" || e.label === "fine"));
  const out = [];
  for (const tag of ["winding", "turns", "hills", "fast", "roadworks"]) {
    let a = 0, as = 0, b = 0, bs = 0;
    for (const e of ex) {
      const has = tagsOf(e.features).includes(tag), sick = e.label === "sick";
      if (has) { a++; if (sick) as++; } else { b++; if (sick) bs++; }
    }
    if (a >= 3 && b >= 3 && as / a >= bs / b + 0.3) out.push({ tag, a, as, b, bs, lift: as / a - bs / b });
  }
  return out.sort((x, y) => y.lift - x.lift);
}
