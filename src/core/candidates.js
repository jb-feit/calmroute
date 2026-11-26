// Builds a pool of candidate routes, then hunts for calmer ones.
//  Step A: Google's own alternatives
//  Step B: variants (avoid highways / tolls, push route left / right of the straight line)
//  Step C: detours around the roughest spot on the current best route (up to 2 rounds)
// Worst case: 1 + 4 + 4 = 9 Directions calls per search. Cache if cost matters.
import { fetchRoutes } from "./routes";
import { scoreRoutes, rankRoutes } from "./riskModel";
import { destination, distance, heading, midpoint } from "./geo";
import { fetchIncidents, loadHazards } from "./hazards";

const last = (a) => a[a.length - 1];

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

export async function findCandidates(from, to, { lambda = 10, onStatus = () => {}, profile } = {}) {
  onStatus("Finding routes…");
  const first = await fetchRoutes(from, to, { alternatives: true }); // throws on bad input
  const center = first[0]?.steps?.[0]?.coords?.[0];
  const hazards = [...(await loadHazards(center)), ...(await fetchIncidents())];
  const pool = await scoreRoutes(first, profile, hazards);
  const baseSec = pool[0].durationSec;

  const add = async (raw) => {
    for (const r of await scoreRoutes(raw, profile, hazards)) {
      if (r.durationSec > baseSec * 1.75) continue; // too slow to be useful
      if (!pool.some((p) => isDuplicate(p, r))) pool.push(r);
    }
  };

  // ---- Step B: variants
  onStatus("Trying other road choices…");
  const a = pool[0].segments[0].coords[0];
  const b = last(last(pool[0].segments).coords);
  const bearing = heading(a, b);
  const offset = Math.min(Math.max(distance(a, b) * 0.15, 300), 5000);
  const mid = midpoint(a, b);
  const variants = [
    { avoid: "highways" },
    { avoid: "tolls" },
    { via: [destination(mid, bearing - 90, offset)] },
    { via: [destination(mid, bearing + 90, offset)] },
  ];
  for (const raw of await Promise.all(variants.map((v) => tryFetch(from, to, v)))) await add(raw);

  // ---- Step C: detour around the roughest spot
  const refineLambda = Math.max(lambda, 10); // always refine at least "Balanced"
  for (let round = 1; round <= 2; round++) {
    const best = rankRoutes(pool, refineLambda)[0];
    const worst = best.segments.reduce((m, s) => (s.score > m.score ? s : m));
    if (worst.score < 0.65) break; // nothing rough enough to dodge
    onStatus(`Avoiding a rough spot (${round}/2)…`);
    const spot = worst.coords[Math.floor(worst.coords.length / 2)];
    const h = heading(worst.coords[0], last(worst.coords));
    const before = pool.length;
    const detours = await Promise.all(
      [-90, 90].map((side) => tryFetch(from, to, { via: [destination(spot, h + side, 350)] }))
    );
    for (const raw of detours) await add(raw);
    if (pool.length === before) break; // no new routes, stop
  }
  return pool;
}
