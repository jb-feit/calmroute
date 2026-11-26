import { angleDiff, distance, heading } from "./geo";
import { personalize } from "./profile";
import { fetchElevations } from "./elevation";
import { markHazards } from "./hazards";
import { adjust } from "./learning";
import { predictTrees } from "./treeModel";
import { roadVec } from "./roadFeatures";
import { getModel } from "./modelStore";

// A "normalized route" (what routes.native.js / routes.web.js return):
// { summary, duration, distance, steps: [{ coords: [{latitude, longitude}], maneuver }] }

export function segmentRoute(route, targetM = 150) {
  const segments = [];
  for (const step of route.steps) {
    const pts = step.coords;
    if (pts.length < 2) continue;
    let cur = [pts[0]];
    let len = 0;
    let first = true;
    const flush = () => {
      if (cur.length < 2) return;
      let totalTurn = 0, maxTurn = 0;
      for (let k = 1; k < cur.length - 1; k++) {
        const d = Math.abs(angleDiff(heading(cur[k - 1], cur[k]), heading(cur[k], cur[k + 1])));
        totalTurn += d;
        maxTurn = Math.max(maxTurn, d);
      }
      segments.push({
        coords: cur,
        features: {
          lengthM: len,
          totalTurnDeg: totalTurn,
          maxTurnDeg: maxTurn,
          maneuver: first ? step.maneuver || "straight" : "straight",
          speedKph: step.speedKph,
        },
      });
      first = false;
    };
    for (let k = 1; k < pts.length; k++) {
      len += distance(pts[k - 1], pts[k]);
      cur.push(pts[k]);
      if (len >= targetM) {
        flush();
        cur = [pts[k]];
        len = 0;
      }
    }
    flush();
  }
  return segments;
}

// ---------------------------------------------------------------------------
// Road risk. Input: array of feature objects. Output: array of { score: 0..1, reason }, same order.
// Uses the trained model (backend/ml/road_risk.py, shipped as src/models/road_model.json, updated over the
// air after retraining). The hand-written rule below still supplies the human-readable reason and is the
// fallback if no model is available.
// ---------------------------------------------------------------------------
export async function predictRisk(featuresList) {
  const m = getModel("road");
  return featuresList.map((f) => {
    const h = heuristic(f);
    if (!m) return h;
    const score = Math.min(1, Math.max(0, predictTrees(m, roadVec(f))));
    return { score, reason: score < 0.2 ? "smooth" : h.reason };
  });
}

function heuristic(f) {
  const curvePer100m = (f.totalTurnDeg / Math.max(f.lengthM, 1)) * 100;
  // Sideways acceleration (m/s^2) = speed^2 * curvature: fast bends hurt, slow ones less so.
  const v = (f.speedKph ?? 40) / 3.6;
  const aLat = (v * v * ((f.totalTurnDeg * Math.PI) / 180)) / Math.max(f.lengthM, 1);
  let score = 0.8 * (0.4 * Math.min(1, curvePer100m / 45) + 0.6 * Math.min(1, aLat / 3));
  const reasons = [];
  if (curvePer100m > 20) reasons.push("winding road");
  if (aLat > 1.5) reasons.push("fast bend");
  else if (f.maxTurnDeg > 40) reasons.push("sharp bend");
  if (Math.abs(f.gradePct || 0) > 6) { score += 0.1; reasons.push("steep hill"); }
  if (f.construction) { score += 0.2; reasons.push("roadworks reported"); }

  const bonus = {
    "roundabout-left": 0.35, "roundabout-right": 0.35,
    "uturn-left": 0.4, "uturn-right": 0.4,
    "ramp-left": 0.25, "ramp-right": 0.25,
    "fork-left": 0.15, "fork-right": 0.15,
    "turn-sharp-left": 0.2, "turn-sharp-right": 0.2,
  }[f.maneuver];
  if (bonus) {
    score += bonus;
    reasons.push(f.maneuver.split("-")[0].replace("uturn", "U-turn"));
  }
  return { score: Math.min(1, score), reason: reasons.join(", ") || "smooth" };
}

export const riskLevel = (s) => (s < 0.35 ? "low" : s < 0.65 ? "medium" : "high");

// Comfort presets. lambda = minutes you'd trade to avoid 1 km of fully
// sickening road (see `discomfort` below). Tune these with real feedback.
export const PRESETS = {
  fast: { label: "Fastest", lambda: 0 },
  balanced: { label: "Balanced", lambda: 10 },
  calm: { label: "Calmest", lambda: 40 },
};

// Segment + score one route per entry. `discomfort` = sum(score^2 * km),
// squared so a few awful spots count more than lots of mild ones.
// Slope per segment from the Elevation API (skipped on very long routes or if unavailable).
async function addTerrain(segs) {
  if (segs.length > 480) return;
  const pts = [...segs.map((s) => s.coords[0]), segs[segs.length - 1].coords.slice(-1)[0]];
  const el = await fetchElevations(pts).catch(() => null);
  if (!el || el.length !== pts.length) return;
  segs.forEach((s, i) => { s.features.gradePct = ((el[i + 1] - el[i]) / Math.max(s.features.lengthM, 1)) * 100; });
}

export async function scoreRoutes(rawRoutes, profile, hazards = []) {
  const scored = [];
  for (const r of rawRoutes) {
    const segs = segmentRoute(r);
    if (!segs.length) continue;
    markHazards(segs, hazards);
    await addTerrain(segs);
    const preds = await predictRisk(segs.map((s) => s.features));
    const segments = segs.map((s, i) => {
      const p = personalize(adjust(preds[i].score, s.features), s.features, profile);
      return { ...s, score: p.score, reason: preds[i].reason + (p.note ? ` · ${p.note}` : ""), level: riskLevel(p.score) };
    });
    const total = segments.reduce((a, s) => a + s.features.lengthM, 0) || 1;
    scored.push({
      segments,
      summary: r.summary,
      duration: r.duration,
      distance: r.distance,
      durationSec: r.durationSec,
      distanceM: r.distanceM,
      avg: segments.reduce((a, s) => a + s.score * s.features.lengthM, 0) / total,
      discomfort: segments.reduce((a, s) => a + s.score ** 2 * (s.features.lengthM / 1000), 0),
      riskyM: segments.filter((s) => s.level === "high").reduce((a, s) => a + s.features.lengthM, 0),
    });
  }
  return scored;
}

export const cost = (r, lambda) => r.durationSec / 60 + lambda * r.discomfort;

// Sort by cost for the chosen comfort level and add tags. Instant, no API calls.
export function rankRoutes(pool, lambda) {
  if (!pool.length) return [];
  const ranked = [...pool].sort((a, b) => cost(a, lambda) - cost(b, lambda));
  const fastest = pool.reduce((a, b) => (b.durationSec < a.durationSec ? b : a));
  const calmest = pool.reduce((a, b) => (b.discomfort < a.discomfort ? b : a));
  return ranked.map((r, i) => ({
    ...r,
    tags: [i === 0 && "Best for you", r === fastest && "Fastest", r === calmest && "Calmest"].filter(Boolean),
  }));
}
