import { GOOGLE_KEY } from "../config";

let promise;
export function loadGoogle() {
  if (!promise) {
    promise = new Promise((resolve, reject) => {
      if (window.google?.maps) return resolve(window.google);
      window.__gmReady = () => resolve(window.google);
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_KEY}&callback=__gmReady`;
      s.async = true;
      s.onerror = () => reject(new Error("Google Maps failed to load. Check the API key."));
      document.head.appendChild(s);
    });
  }
  return promise;
}
