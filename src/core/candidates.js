// Builds a route pool with at most three Directions requests.
// The first asks Google for alternatives; two more try avoiding highways and tolls.
import { fetchRoutes } from "./routes";
import { scoreRoutes } from "./riskModel";

function routeKey(r) {
  const pts = r.segments.flatMap((s) => s.coords);
  return [1, 2, 3, 4, 5, 6, 7]
    .map((k) => {
      const p = pts[Math.floor((pts.length * k) / 8)];
      return `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}`;
    })
    .join("|");
}

const isDuplicate = (a, b) =>
  routeKey(a) === routeKey(b) ||
  (Math.abs(a.distanceM - b.distanceM) < 30 && Math.abs(a.durationSec - b.durationSec) < 5);

const tryFetch = (from, to, opts) => fetchRoutes(from, to, opts).catch(() => []);

export async function findCandidates(from, to, { onStatus = () => {} } = {}) {
  onStatus("Finding routes…");
  const first = await fetchRoutes(from, to, { alternatives: true }); // throws on bad input
  onStatus("Scoring routes with the ML model…");
  const pool = await scoreRoutes(first);
  if (!pool.length) return pool;
  const baseSec = pool[0].durationSec;

  const add = async (raw) => {
    for (const r of await scoreRoutes(raw)) {
      if (r.durationSec > baseSec * 1.75) continue; // too slow to be useful
      if (!pool.some((p) => isDuplicate(p, r))) pool.push(r);
    }
  };

  onStatus("Trying highway-free and toll-free options…");
  const variants = [{ avoid: "highways" }, { avoid: "tolls" }];
  for (const raw of await Promise.all(variants.map((v) => tryFetch(from, to, v)))) await add(raw);

  return pool;
}
