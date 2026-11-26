// What the rider has agreed to share. Everything is OFF until they turn it on.
//   backup   : back up profile + rated moments to their account
//   features : share anonymous motion features (9 numbers per 5 s, no raw sensor data, no location) to improve the model
//   location : include GPS position with their feedback
import { load, save } from "./storage";
import { api, signedIn } from "./api";

const KEY = "calmroute.consent";
let c = { backup: false, features: false, location: false };

export async function initConsent() {
  c = { ...c, ...(await load(KEY, {})) };
  return c;
}
export const getConsent = () => c;

export async function setConsent(patch) {
  c = { ...c, ...patch };
  await save(KEY, c);
  if (signedIn()) {
    try { await api.setShare({ share_location: c.location, share_features: c.features }); } catch { /* retried next time */ }
  }
  return c;
}
