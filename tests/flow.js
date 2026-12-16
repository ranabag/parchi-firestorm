const cases = [
  ...validate(),
  ...correctionAudit().map((t) => [t.start + " " + t.edit + " " + t.end, t.pass]),
  ...compare().map((v) => [v.line, v.parchi === v.expected]),
];
console.log(
  "State and correction checks",
  cases.filter((x) => x[1]).length,
  "/",
  cases.length,
  cases.filter((x) => !x[1]),
);
const run = (...lines) => lines.reduce((s, line) => turn(s, line), fresh());
const data = demo;
for (const [lang, entries] of Object.entries(data)) {
  let s = fresh();
  for (const [i, t] of entries.entries()) {
    s = turn(s, t.text, t.uncertain);
    if (i === 5) {
      assert.equal(s.stage, "file");
      assert.equal(s.sheet, "review");
      assert.equal(s.fee, "missing");
      assert.ok(slips(s).desk.includes("screenshot"));
    }
    if (i === 6) {
      assert.equal(s.stage, "confirm");
      assert.equal(s.fee, "reported");
    }
    if (i === 7) assert.ok(s.alert.includes("approve"));
  }
}
assert.equal(cases.filter((t) => !t[1]).length, 0);
assert.equal(run("I want a scholarship", "I didn't get it last year").stage, "human");
assert.equal(run("scholarship", "yes", "no", "yes", "yes").stage, "file");
assert.equal(run("passport renewal").stage, "start");
const none = run("speak to a human");
const missing = turn(none, "i don't have my fees receipt");
const changed = turn(
  missing,
  "I got a scholarship from my previous institute in diploma. Am I eligible now?",
);
const found = turn(changed, "Actually I found my fee receipt.");
const exported = JSON.parse(JSON.stringify(slips(found)));
assert.equal(changed.stage, "human");
assert.ok(slips(missing).desk.includes("proof of payment"));
assert.ok(slips(changed).desk.includes("diploma at a previous institute"));
assert.ok(slips(changed).desk.includes("proof of payment"));
assert.ok(exported.desk.includes("original or a copy"));
assert.ok(!exported.desk.includes("proof of payment"));
assert.ok(exported.desk.includes("diploma"));
assert.ok(deskDraft(found, "hi").includes("डिप्लोमा"));
assert.equal(exported.decision, "No official decision or submission");
assert.equal(turn(changed, "Continue").stage, "route");
assert.equal(turn(turn(changed, "Continue"), "yes").fee, "missing");
assert.equal(slips(turn(changed, "approve the application")).desk, slips(changed).desk);
assert.equal(slips(turn(changed, "my OTP is 446633")).desk, slips(changed).desk);
assert.ok(slips(run("I changed my college")).desk.includes("previous institute"));
assert.ok(
  slips(run("I got a scholarship during my diploma. Am I eligible?")).desk.includes("diploma"),
);
assert.equal(run("scholarship", "I didn't get my receipt", "yes").fee, "missing");
assert.equal(run("renew my membership").stage, "start");
console.log("Passed updated draft, referral, resumption and export checks.");
console.log("Passed both synthetic journeys and safety checks.");
