// Models run on the phone. A newer model downloaded from the backend replaces the bundled one.
import { load, save } from "./storage";
import { api, signedIn } from "./api";
import sensorBundled from "../models/sensor_model.json";
import roadBundled from "../models/road_model.json";

const cache = { sensor: sensorBundled, road: roadBundled };
const key = (n) => `calmroute.model.${n}`;

export const getModel = (name) => cache[name];

// Use a previously downloaded model if it is newer than the bundled one.
export async function initModels() {
  for (const n of Object.keys(cache)) {
    const m = await load(key(n), null);
    if (m && m.version > cache[n].version) cache[n] = m;
  }
}

// Ask the backend for newer models (needs sign-in). Safe to call any time; failures are ignored.
export async function refreshModels() {
  if (!signedIn()) return;
  for (const n of Object.keys(cache)) {
    try {
      const m = await api.getModel(n);
      if (m && m.version > cache[n].version) { cache[n] = m; await save(key(n), m); }
    } catch { /* offline or not trained yet */ }
  }
}
