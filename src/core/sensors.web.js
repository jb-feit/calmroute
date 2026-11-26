// Browser motion API. Needs HTTPS and a phone; desktops usually report no data.
export const sensorsAvailable = async () => typeof window !== "undefined" && "DeviceMotionEvent" in window;

export async function requestPermission() {
  const D = window.DeviceMotionEvent;
  if (D && typeof D.requestPermission === "function") { // iOS Safari
    try { return (await D.requestPermission()) === "granted"; } catch { return false; }
  }
  return true;
}

export async function startSensors(hz, onSample) {
  let last = 0;
  const k = Math.PI / 180;
  const h = (e) => {
    const now = Date.now();
    if (now - last < 1000 / hz) return;
    last = now;
    const a = e.accelerationIncludingGravity || {};
    const r = e.rotationRate || {};
    onSample({
      t: now, ax: (a.x || 0) / 9.81, ay: (a.y || 0) / 9.81, az: (a.z || 0) / 9.81,
      gx: (r.beta || 0) * k, gy: (r.gamma || 0) * k, gz: (r.alpha || 0) * k,
    });
  };
  window.addEventListener("devicemotion", h);
  return () => window.removeEventListener("devicemotion", h);
}

export const getPosition = () =>
  new Promise((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition(
      (p) => res({ latitude: p.coords.latitude, longitude: p.coords.longitude, speed: p.coords.speed }),
      () => res(null),
      { maximumAge: 30000 }
    );
  });
