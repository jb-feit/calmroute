// Thin client for the CalmRoute backend. Offline-first: every sync helper swallows network errors,
// so the app keeps working without a connection or without signing in.
import { load, save } from "./storage";

export const API_URL = process.env.EXPO_PUBLIC_API_URL; // e.g. https://api.yourdomain.com
const TOKEN_KEY = "calmroute.token";
let token = null;

export async function initAuth() {
  token = await load(TOKEN_KEY, null);
  return !!token;
}
export const signedIn = () => !!token;

export async function signInWithGoogle(idToken) {
  const r = await request("/auth/google", { method: "POST", body: { id_token: idToken }, auth: false });
  token = r.token;
  await save(TOKEN_KEY, token);
  return r;
}
export async function signOut() {
  token = null;
  await save(TOKEN_KEY, null);
}

async function request(path, { method = "GET", body, auth = true, text } = {}) {
  if (!API_URL) throw new Error("EXPO_PUBLIC_API_URL is not set");
  const headers = {};
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (text !== undefined) headers["Content-Type"] = "text/plain";
  const res = await fetch(API_URL + path, {
    method, headers, body: text !== undefined ? text : body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && auth) await signOut(); // expired token
  if (!res.ok) throw new Error(`${method} ${path} failed (${res.status})`);
  return res.status === 204 ? null : res.json();
}

export const api = {
  getProfile: () => request("/profile"),
  putProfile: (p) => request("/profile", { method: "PUT", body: p }),
  setShare: (flags) => request("/me", { method: "PATCH", body: flags }),
  getModel: (name) => request(`/models/${name}`),
  postWindows: (items) => request("/windows/batch", { method: "POST", body: { items } }),
  deleteAccount: async () => { await request("/me", { method: "DELETE" }); await signOut(); },
  postExamples: (items) => request("/examples/batch", { method: "POST", body: { items } }),
  createRide: (started_ms, meta) => request("/rides", { method: "POST", body: { started_ms, meta } }),
  uploadRideFile: (rideId, name, text) => request(`/rides/${rideId}/files/${name}`, { method: "PUT", text }),
  reportHazard: (p, type = "roadworks") =>
    request("/hazards", { method: "POST", body: { latitude: p.latitude, longitude: p.longitude, type } }),
  getHazards: (lat, lon, radiusKm = 25) => request(`/hazards?lat=${lat}&lon=${lon}&radius_km=${radiusKm}`),
  predictSensors: (window) => request("/predict/sensors", { method: "POST", body: { window } }),
};
