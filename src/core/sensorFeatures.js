// Live motion-sickness sensing, step 1: turn a 5 s window of phone motion into numbers.
// MUST stay identical to backend/ml/features.py (scripts/parity.mjs checks it).
//
// window = array of { ax, ay, az, gx, gy, gz }: accel in g (with gravity), gyro in rad/s, ~50 Hz.
// Features are orientation-invariant: gravity (the mean accel vector) defines "up", so it does not matter
// how the phone is held, in a pocket, a holder or on a lap.
import { predictTrees } from "./treeModel";

export const HZ = 50;
export const WIN_S = 5;
export const CTX_N = 12; // ride context = last 12 windows (about 1 minute)
const YAW_DEAD = 0.03; // rad/s dead-zone when counting left/right reversals
const YAW_SMOOTH = 25; // 0.5 s boxcar smoothing, ignores hand tremor

export function windowFeatures(w) {
  const n = w.length;
  let gx = 0, gy = 0, gz = 0;
  for (const s of w) { gx += s.ax; gy += s.ay; gz += s.az; }
  gx /= n; gy /= n; gz /= n;
  const gn = Math.hypot(gx, gy, gz);
  const ux = gn > 1e-6 ? gx / gn : 0, uy = gn > 1e-6 ? gy / gn : 0, uz = gn > 1e-6 ? gz / gn : 1;

  let h2 = 0, hmax = 0, v2 = 0, y2 = 0, ysum = 0, rest2 = 0, j2 = 0;
  let px = 0, py = 0, pz = 0;
  const yaw = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const s = w[i];
    const lx = s.ax - gx, ly = s.ay - gy, lz = s.az - gz; // linear acceleration
    const v = lx * ux + ly * uy + lz * uz; // vertical part
    const hm = Math.hypot(lx - v * ux, ly - v * uy, lz - v * uz); // horizontal magnitude
    h2 += hm * hm; if (hm > hmax) hmax = hm; v2 += v * v;
    const yw = s.gx * ux + s.gy * uy + s.gz * uz; // turning rate about the vertical
    yaw[i] = yw; y2 += yw * yw; ysum += yw;
    const rx = s.gx - yw * ux, ry = s.gy - yw * uy, rz = s.gz - yw * uz; // rotation of the phone itself
    rest2 += rx * rx + ry * ry + rz * rz;
    if (i > 0) {
      const dx = (lx - px) * HZ, dy = (ly - py) * HZ, dz = (lz - pz) * HZ;
      j2 += dx * dx + dy * dy + dz * dz;
    }
    px = lx; py = ly; pz = lz;
  }

  let rev = 0, state = 0;
  if (n >= YAW_SMOOTH) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += yaw[i];
      if (i >= YAW_SMOOTH) sum -= yaw[i - YAW_SMOOTH];
      if (i >= YAW_SMOOTH - 1) {
        const y = sum / YAW_SMOOTH;
        const sg = y > YAW_DEAD ? 1 : y < -YAW_DEAD ? -1 : 0;
        if (sg !== 0) { if (state !== 0 && sg !== state) rev++; state = sg; }
      }
    }
  }
  const tilt = gn > 1e-6 ? (Math.acos(Math.min(1, Math.abs(gz) / gn)) * 180) / Math.PI / 90 : 0;
  return [
    Math.sqrt(h2 / n), hmax, Math.sqrt(v2 / n), Math.sqrt(y2 / n), Math.abs(ysum / n), rev,
    Math.sqrt(rest2 / n), Math.sqrt(j2 / Math.max(n - 1, 1)), tilt,
  ];
}

// Fallback when no model is available: how much is the phone being shaken and turned.
const heuristic = (b) => Math.min(1, (b[0] / 0.12) * 0.6 + (b[3] / 0.15) * 0.4);

// A scorer keeps the ride context (last minute + running dose). Make a new one per ride.
// getModel: () => exported tree model | null
export function createScorer(getModel) {
  let hist = [], dose2 = 0, n = 0;
  return {
    reset() { hist = []; dose2 = 0; n = 0; },
    // sens: profile sensitivity (0.6 rarely .. 2 almost always). Returns { score 0..1, base, x }.
    score(w, sens = 1) {
      const base = windowFeatures(w);
      n++;
      hist.push([base[0], base[3], base[5]]);
      if (hist.length > CTX_N) hist.shift();
      dose2 += (base[0] * base[0] + base[2] * base[2]) * WIN_S;
      const k = hist.length;
      let a = 0, b = 0, c = 0;
      for (const h of hist) { a += h[0]; b += h[1]; c += h[2]; }
      const x = [...base, a / k, b / k, c, Math.sqrt(dose2), (n * WIN_S) / 60, sens];
      const m = getModel && getModel();
      const raw = m ? predictTrees(m, x) : heuristic(base);
      return { score: Math.min(1, Math.max(0, raw)), base, x };
    },
  };
}
