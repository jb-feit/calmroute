// Evaluates a gradient-boosted tree model exported by backend/ml/treejson.py.
// Pure JS, no dependencies. Features are cast to float32 first so the result matches scikit-learn exactly.
export function predictTrees(m, x) {
  let s = m.init;
  for (const t of m.trees) {
    let i = 0;
    while (t.left[i] !== -1) i = Math.fround(x[t.feature[i]]) <= t.threshold[i] ? t.left[i] : t.right[i];
    s += m.lr * t.value[i];
  }
  return s;
}
