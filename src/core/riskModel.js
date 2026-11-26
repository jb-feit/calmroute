import { angleDiff, distance, heading } from "./geo";
import { predictRoadRisks } from "./modelApi";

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

export const riskLevel = (s) => (s < 0.35 ? "low" : s < 0.65 ? "medium" : "high");

// Comfort presets. lambda = minutes you'd trade to avoid 1 km of fully
// sickening road (see `discomfort` below). Tune these with real feedback.
export const PRESETS = {
  fast: { label: "Fastest", lambda: 0 },
  balanced: { label: "Balanced", lambda: 10 },
  calm: { label: "Calmest", lambda: 40 },
};

// Segment and score routes. A few severe stretches weigh more than many mild ones.
export async function scoreRoutes(rawRoutes) {
  const scored = [];
  for (const r of rawRoutes) {
    const segs = segmentRoute(r);
    if (!segs.length) continue;
    const scores = await predictRoadRisks(segs.map((s) => s.features));
    const segments = segs.map((s, i) => ({
      ...s, score: scores[i], reason: "ML-estimated risk", level: riskLevel(scores[i]),
    }));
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
