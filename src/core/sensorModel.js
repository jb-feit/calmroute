// Live sensing entry points. The model itself is trained in backend/ml and shipped as JSON (src/models).
import { createScorer } from "./sensorFeatures";
import { getModel } from "./modelStore";

// One scorer per ride: it remembers the last minute and the running dose, which is what predicts sickness.
export const newScorer = () => createScorer(() => getModel("sensor"));

// Stateless convenience: scores ONE window with no ride context. Prefer newScorer() for real use.
export async function predictFromSensors(window, sens = 1) {
  return { score: newScorer().score(window, sens).score };
}
