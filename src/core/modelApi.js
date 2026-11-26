const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");

async function post(path, body) {
  if (!API_BASE_URL) {
    throw new Error("Set EXPO_PUBLIC_API_URL in the app .env file to reach the model API.");
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    const detail = typeof result.detail === "string" ? result.detail : "Model API request failed.";
    throw new Error(`${detail} (HTTP ${response.status})`);
  }
  return result;
}

export async function predictRoadRisks(segments) {
  const result = await post("/predict/road", { segments });
  if (
    !Array.isArray(result.scores) ||
    result.scores.length !== segments.length ||
    result.scores.some((score) => !Number.isFinite(score) || score < 0 || score > 1)
  ) {
    throw new Error("Model API returned invalid route scores.");
  }
  return result.scores;
}

export async function predictMotionWindow(window, state) {
  const samples = window.map((s) => [s.ax, s.ay, s.az, s.gx, s.gy, s.gz]);
  const result = await post("/predict/sensor", { samples, state });
  if (
    !Number.isFinite(result.score) ||
    result.score < 0 ||
    result.score > 1 ||
    !result.state ||
    !Array.isArray(result.state.history)
  ) {
    throw new Error("Model API returned an invalid motion prediction.");
  }
  return result;
}
