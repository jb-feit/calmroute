// Collects the 9 anonymous numbers per 5 s window and uploads them in batches, only if the rider opted in.
import { api, signedIn } from "./api";
import { getConsent } from "./consent";

let buf = [];
const r6 = (x) => Math.round(x * 1e6) / 1e6;

export function logWindow(session, base, sens) {
  if (!getConsent().features) return;
  buf.push({ session, time: Date.now(), base: base.map(r6), sens });
  if (buf.length >= 24) flushWindows();
}

export async function flushWindows() {
  if (buf.length > 1500) buf = buf.slice(-1500);
  if (!buf.length || !signedIn() || !getConsent().features) return;
  const items = buf.splice(0, 500);
  try { await api.postWindows(items); } catch { buf = [...items, ...buf].slice(-1500); }
}
