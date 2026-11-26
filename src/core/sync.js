// Background sync between the on-device stores (AsyncStorage) and the backend. Respects the rider's consent.
import { load, save } from "./storage";
import { api, signedIn } from "./api";
import { loadExamples } from "./learning";
import { getConsent } from "./consent";

const SYNCED = "calmroute.syncedUpTo";
const safe = async (fn) => { try { return await fn(); } catch { return null; } };
const on = () => signedIn() && getConsent().backup;

export const pushProfile = (profile) => (on() ? safe(() => api.putProfile(profile)) : null);

// On a fresh install the server copy of the profile is used.
export async function pullProfile() {
  if (!signedIn()) return null;
  const p = await safe(() => api.getProfile());
  return p && p.onboarded ? p : null;
}

// Send rated moments the server has not seen yet. Safe to call often: the server de-duplicates.
export async function syncExamples() {
  if (!on()) return null;
  const upTo = await load(SYNCED, 0);
  const fresh = (await loadExamples()).filter((e) => (e.time || 0) > upTo && e.label);
  if (!fresh.length) return { inserted: 0 };
  const items = fresh.map((e) => ({
    time: e.time, label: e.label, score: e.score ?? null, level: e.level ?? null, mode: e.mode ?? null,
    manual: !!e.manual, features: e.features ?? null,
    position: getConsent().location ? e.position ?? null : null, // the server also drops it without opt-in
  }));
  const r = await safe(() => api.postExamples(items));
  if (r) await save(SYNCED, Math.max(...fresh.map((e) => e.time)));
  return r;
}

// Upload a finished ride (e.g. from the web logger): sensors CSV, ratings CSV and trip JSON.
export async function uploadRide({ startedMs, meta, files }) {
  if (!on()) return null;
  return safe(async () => {
    const { id } = await api.createRide(startedMs, meta);
    for (const [name, text] of files) await api.uploadRideFile(id, name, text);
    return id;
  });
}
