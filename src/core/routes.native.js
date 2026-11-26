// iOS / Android: Directions REST API.
// opts: { via: [{latitude, longitude}], avoid: "highways" | "tolls", alternatives: bool }
import { GOOGLE_KEY } from "../config";
import { decodePolyline } from "./geo";

export async function fetchRoutes(from, to, { via = [], avoid = "", alternatives = false } = {}) {
  let url =
    "https://maps.googleapis.com/maps/api/directions/json" +
    `?origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}`;
  if (alternatives) url += "&alternatives=true";
  if (avoid) url += `&avoid=${avoid}`;
  // "via:" = pass through without stopping
  if (via.length) {
    url += "&waypoints=" + encodeURIComponent(via.map((v) => `via:${v.latitude},${v.longitude}`).join("|"));
  }
  url += `&key=${GOOGLE_KEY}`;

  const data = await (await fetch(url)).json();
  if (data.status !== "OK") throw new Error(data.error_message || data.status);
  return data.routes.map((r) => {
    const sec = r.legs.reduce((a, l) => a + l.duration.value, 0);
    return {
      summary: r.summary,
      duration: sec < 3600 ? `${Math.round(sec / 60)} min` : r.legs[0].duration.text,
      durationSec: sec,
      distance: r.legs[0].distance.text,
      distanceM: r.legs.reduce((a, l) => a + l.distance.value, 0),
      steps: r.legs.flatMap((l) =>
        l.steps.map((s) => ({
          coords: decodePolyline(s.polyline.points),
          maneuver: s.maneuver,
          speedKph: (s.distance.value / Math.max(s.duration.value, 1)) * 3.6,
        }))
      ),
    };
  });
}
