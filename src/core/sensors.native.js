import { Accelerometer, Gyroscope } from "expo-sensors";

export const sensorsAvailable = () => Accelerometer.isAvailableAsync();

export async function requestPermission() {
  const r = await Accelerometer.requestPermissionsAsync();
  return r.status === "granted";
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
