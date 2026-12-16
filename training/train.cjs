"use strict";
// Offline multiclass passive-aggressive training. One combined classifier for all three input styles.
const fs = require("node:fs"),
  crypto = require("node:crypto"),
  engine = require("../public/intent.js");
process.chdir(require("node:path").resolve(__dirname, ".."));
const styles = ["English", "Hindi", "Hinglish"];
const seen = new Map();
function read(name) {
  const result = [];
  for (const [row, line] of fs
    .readFileSync("training/" + name + ".txt", "utf8")
    .split(/\r?\n/)
    .entries()) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [label, ...questions] = line
      .trim()
      .split("|")
      .map((x) => x.trim());
    if (!/^[a-z_]+$/.test(label) || questions.length !== 3 || questions.some((q) => !q))
      throw Error(name + " line " + (row + 1));
    for (const [i, text] of questions.entries()) {
      const key = engine.clean(text);
      if (seen.has(key))
        throw Error("Duplicate " + key + " in " + seen.get(key) + " and " + name + " " + (row + 1));
      seen.set(key, name + " " + (row + 1));
      result.push({ label, text, style: styles[i] });
    }
  }
  return result;
}
const data = read("questions");
const labels = [...new Set(data.map((row) => row.label))].sort();
const df = new Map();
for (const row of data) {
  row.f = engine.features(row.text);
  for (const key of row.f.keys()) df.set(key, (df.get(key) || 0) + 1);
}
const terms = [...df.keys()].filter((k) => df.get(k) > 1).sort();
const idf = new Map(
  terms.map((k, i) => [k, [i, Math.log((data.length + 1) / (df.get(k) + 1)) + 1]]),
);
for (const row of data) {
  row.y = labels.indexOf(row.label);
  const v = [];
  for (const [k, a] of row.f)
    if (idf.has(k)) {
      const [j, w] = idf.get(k);
      v.push([j, w * a]);
    }
  const norm = Math.sqrt(v.reduce((n, [, w]) => n + w * w, 0));
  if (!norm) throw Error("No supported features in " + row.text);
  row.v = v.map(([j, a]) => [j, a / norm]);
}
const checksum = crypto
  .createHash("sha256")
  .update(data.map((d) => d.label + "|" + d.text).join("\n"))
  .digest("hex");
const weights = labels.map(() => new Float64Array(terms.length));
let seed = 8743;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
for (let epoch = 0; epoch < 32; epoch++) {
  for (let i = data.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [data[i], data[j]] = [data[j], data[i]];
  }
  for (const { v, y } of data) {
    const score = weights.map((w) => v.reduce((n, [i, x]) => n + x * w[i], 0));
    let runner = y === 0 ? 1 : 0;
    for (let i = 0; i < labels.length; i++) if (i !== y && score[i] > score[runner]) runner = i;
    const step = Math.min(0.35, (1 - score[y] + score[runner]) / 2);
    if (step <= 0) continue;
    for (const [i, x] of v) {
      weights[y][i] += step * x;
      weights[runner][i] -= step * x;
    }
  }
}
const model = {
  algorithm: "multiclass PA-I",
  examples: data.length,
  checksum,
  labels,
  threshold: { score: 0.32, gap: 0.12, coverage: 0.18 },
  index: Object.create(null),
};
for (const [k, [i, factor]] of idf) {
  const record = [+factor.toFixed(5)];
  weights.forEach((w, j) => {
    const val = Math.round(1e4 * w[i]);
    if (Math.abs(val) >= 3) record.push(j, val);
  });
  model.index[k] = record;
}
const evaluation = read("evaluation");
if (evaluation.some((row) => !labels.includes(row.label)))
  throw Error("Untrained evaluation label");
const output = {
  algorithm: model.algorithm,
  checksum,
  labels,
  trainExamples: data.length,
  features: terms.length,
  perTopic: {},
  evaluationExamples: evaluation.length,
  byLanguage: {},
  errors: [],
};
const metrics = () => ({ total: 0, correct: 0, clarify: 0, incorrect: 0 });
for (const label of labels)
  output.perTopic[label] = { training: data.filter((r) => r.label === label).length, ...metrics() };
for (const s of styles) output.byLanguage[s] = metrics();
const totals = metrics();
for (const { label, text, style } of evaluation) {
  const prediction = engine.predict(model, text);
  const outcome = !prediction.label
    ? "clarify"
    : prediction.label === label
      ? "correct"
      : "incorrect";
  for (const counter of [output.byLanguage[style], output.perTopic[label], totals]) {
    counter.total++;
    counter[outcome]++;
  }
  if (outcome !== "correct")
    output.errors.push({
      text,
      expected: label,
      actual: prediction.label,
      top: prediction.top,
      score: +prediction.score.toFixed(2),
      gap: +prediction.gap.toFixed(2),
    });
}
output.overall = totals;
const holdout = read("holdout");
output.holdout = { ...metrics(), byLanguage: {}, errors: [] };
for (const style of styles) output.holdout.byLanguage[style] = metrics();
for (const { label, text, style } of holdout) {
  if (!labels.includes(label)) throw Error("Untrained holdout label");
  const p = engine.predict(model, text);
  const outcome = !p.label ? "clarify" : p.label === label ? "correct" : "incorrect";
  for (const counter of [output.holdout, output.holdout.byLanguage[style]]) {
    counter.total++;
    counter[outcome]++;
  }
  if (outcome !== "correct") output.holdout.errors.push({ text, expected: label, actual: p.label });
}
console.log("Final holdout", output.holdout);
console.log(data.length, "questions", labels.length, "topics", terms.length, "features");
console.table(output.byLanguage);
console.log(totals);
console.table(output.errors);
fs.writeFileSync(
  "public/trained.js",
  "// Generated by node training/train.cjs from training/questions.txt\nconst ParchiWeights=" +
    JSON.stringify(model) +
    ";\n",
);
fs.writeFileSync("training/report.json", JSON.stringify(output, null, 2) + "\n");
