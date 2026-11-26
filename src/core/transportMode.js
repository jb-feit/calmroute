// Rough mode detection from GPS speed + motion texture. Placeholder rules:
// swap for a trained classifier once you have labeled rides. Users can always override.
export const MODES = [
  { key: "road", label: "Car / bus" },
  { key: "train", label: "Train" },
  { key: "boat", label: "Boat" },
  { key: "plane", label: "Plane" },
];
// Alerts fire a little earlier where slow rolling or turbulence is the main trigger.
export const MODE_ADJUST = { boat: -0.1, plane: -0.05 };

export function detectMode({ speedKph, accelStd, gyroMean }) {
  if (speedKph == null) return { mode: "unknown" };
  if (speedKph > 250) return { mode: "plane" };
  if (speedKph < 5) return { mode: "still" };
  if (speedKph >= 80 && accelStd < 0.012 && gyroMean < 0.04) return { mode: "train" }; // very smooth, fast
  if (speedKph < 70 && gyroMean > 0.12 && accelStd < 0.03) return { mode: "boat" }; // rolling, little vibration
  return { mode: "road" };
}
