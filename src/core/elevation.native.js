import { GOOGLE_KEY } from "../config";

// Returns elevations (m) for each point, or null if the Elevation API is unavailable.
export async function fetchElevations(points) {
  const out = [];
  for (let i = 0; i < points.length; i += 200) {
    const locs = points.slice(i, i + 200).map((p) => `${p.latitude},${p.longitude}`).join("|");
    const url = `https://maps.googleapis.com/maps/api/elevation/json?locations=${encodeURIComponent(locs)}&key=${GOOGLE_KEY}`;
    const d = await (await fetch(url)).json();
    if (d.status !== "OK") return null;
    out.push(...d.results.map((r) => r.elevation));
  }
  return out;
}
