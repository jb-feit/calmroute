import { Accelerometer, Gyroscope } from "expo-sensors";
import * as Location from "expo-location";

export const sensorsAvailable = () => Accelerometer.isAvailableAsync();

export async function requestPermission() {
  try {
    const r = await Accelerometer.requestPermissionsAsync();
    if (r.status !== "granted") return false;
    await Location.requestForegroundPermissionsAsync(); // optional: only used to pin alerts on the map
    return true;
  } catch {
    return false;
  }
}

export async function startSensors(hz, onSample) {
  Accelerometer.setUpdateInterval(1000 / hz);
  Gyroscope.setUpdateInterval(1000 / hz);
  let g = { x: 0, y: 0, z: 0 };
  const gs = Gyroscope.addListener((d) => (g = d));
  const as = Accelerometer.addListener((a) =>
    onSample({ t: Date.now(), ax: a.x, ay: a.y, az: a.z, gx: g.x, gy: g.y, gz: g.z })
  );
  return () => { as.remove(); gs.remove(); };
}

export async function getPosition() {
  try {
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const sp = p.coords.speed;
    return { latitude: p.coords.latitude, longitude: p.coords.longitude, speed: sp != null && sp >= 0 ? sp : null };
  } catch {
    return null;
  }
}
