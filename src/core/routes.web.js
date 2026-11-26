// Web: Maps JavaScript API DirectionsService (the REST API is blocked by CORS).
import { loadGoogle } from "../web/loadGoogle";

export async function fetchRoutes(from, to, { via = [], avoid = "", alternatives = false } = {}) {
  const g = await loadGoogle();
  const result = await new g.maps.DirectionsService().route({
    origin: from,
    destination: to,
    travelMode: g.maps.TravelMode.DRIVING,
    provideRouteAlternatives: alternatives,
    avoidHighways: avoid === "highways",
    avoidTolls: avoid === "tolls",
    waypoints: via.map((v) => ({ location: { lat: v.latitude, lng: v.longitude }, stopover: false })),
  });
  return result.routes.map((r) => {
    const sec = r.legs.reduce((a, l) => a + l.duration.value, 0);
    return {
      summary: r.summary,
      duration: sec < 3600 ? `${Math.round(sec / 60)} min` : r.legs[0].duration.text,
      durationSec: sec,
      distance: r.legs[0].distance.text,
      distanceM: r.legs.reduce((a, l) => a + l.distance.value, 0),
      steps: r.legs.flatMap((l) =>
        l.steps.map((s) => ({
          coords: s.path.map((p) => ({ latitude: p.lat(), longitude: p.lng() })),
          maneuver: s.maneuver,
          speedKph: (s.distance.value / Math.max(s.duration.value, 1)) * 3.6,
        }))
      ),
    };
  });
}
