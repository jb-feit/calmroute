// Road-segment features for the trained road model. MUST stay identical to backend/ml/road_risk.py (road_vec).
const MANEUVERS = ["roundabout", "uturn", "ramp", "fork", "turn-sharp"];

export function roadVec(f) {
  const length = Math.max(f.lengthM || 1, 1);
  const turn = f.totalTurnDeg || 0;
  const speed = f.speedKph == null ? 40 : f.speedKph;
  const v = speed / 3.6;
  const man = f.maneuver || "";
  return [
    Math.min((turn / length) * 100, 120), // winding: degrees turned per 100 m
    Math.min((v * v * ((turn * Math.PI) / 180)) / length, 8), // sideways acceleration m/s^2
    Math.min(f.maxTurnDeg || 0, 180),
    Math.min(Math.abs(f.gradePct || 0), 15),
    Math.min(speed, 130),
    f.construction ? 1 : 0,
    ...MANEUVERS.map((m) => (man.startsWith(m) ? 1 : 0)),
  ];
}
