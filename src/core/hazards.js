// Roadworks / rough-road reports. Google has no roadworks feed, so reports come from
// riders (stored on device for 30 days) plus an optional incident feed you can plug in.
import { load, save } from "./storage";
import { distance } from "./geo";
import { api, signedIn } from "./api";

const KEY = "calmroute.hazards";
const MONTH = 30 * 24 * 3600 * 1000;

// center (optional): also include reports from other riders within 50 km when signed in.
export async function loadHazards(center) {
  const all = await load(KEY, []);
  const local = all.filter((h) => Date.now() - h.time < MONTH);
  if (center && signedIn()) {
    try { return [...local, ...(await api.getHazards(center.latitude, center.longitude, 50))]; } catch { /* offline */ }
  }
  return local;
}
export async function reportHazard(position, type = "roadworks") {
  const all = await loadHazards();
  all.push({ position: { latitude: position.latitude, longitude: position.longitude }, type, time: Date.now() });
  await save(KEY, all.slice(-200));
  if (signedIn()) { try { await api.reportHazard(position, type); } catch { /* offline: stays local */ } }
}

// PLUG-IN: fetch live incidents (TomTom Traffic Incidents, HERE, your state's 511 feed...)
// and return [{ position: {latitude, longitude}, type: "roadworks" }].
export async function fetchIncidents(/* bbox */) {
  return [];
}

export function markHazards(segs, hazards) {
  if (!hazards.length) return;
  for (const s of segs) {
    const m = s.coords[Math.floor(s.coords.length / 2)];
    s.features.construction = hazards.some((h) => distance(m, h.position) < 100);
  }
}
