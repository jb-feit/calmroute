import { loadGoogle } from "../web/loadGoogle";

export async function fetchElevations(points) {
  const g = await loadGoogle();
  const svc = new g.maps.ElevationService();
  const out = [];
  for (let i = 0; i < points.length; i += 200) {
    const r = await svc.getElevationForLocations({
      locations: points.slice(i, i + 200).map((p) => ({ lat: p.latitude, lng: p.longitude })),
    });
    out.push(...r.results.map((x) => x.elevation));
  }
  return out;
}
