const run = (...lines) => lines.reduce((s, line) => turn(s, line), fresh());
const exact =
  "Last year my scholarship form did not go through because the website froze. Can I apply this year?";
const tests = [
  exact,
  "The portal hung during last year's application. Can I apply now?",
  "पिछले साल पोर्टल अटक गया था और फॉर्म जमा नहीं हुआ। अब क्या करूँ?",
  "Last year portal hang ho gaya tha mera form submit nahi hua, ab eligible hu kya?",
  "Last year I saved my scholarship form but didn't submit it.",
];
assert.equal(IntentEngine.predict(ParchiWeights, exact).label, "failed");
for (const q of tests) {
  const state = run(q);
  assert.equal(state.pending, "award", q);
  assert.equal(ask(state)[0], "Did you receive the scholarship last year?");
  assert.match(slips(state).desk, /recorded/);
  assert.match(deskDraft(state, "hi"), /आवेदन/);
  assert.doesNotMatch(JSON.stringify(slips(state)), /friend|eligible now/);
  assert.equal(run(q, "no").topic, "failedNo");
  assert.match(slips(run(q, "no")).desk, /afresh/);
  assert.equal(run(q, "yes").pending, "course");
  assert.equal(run(q, "I am not sure").topic, "failedUnknown");
  assert.equal(run(q, "yes", "yes").stage, "docs");
  assert.equal(run(q, "yes", "no").topic, "course");
  assert.equal(run(q, "yes", "हाँ", "marksheet hai", "receipt nahi hai", "yes").stage, "file");
}
assert.equal(run(exact, "मुझे नहीं मिली").topic, "failedNo");
assert.equal(run(exact, "I did receive it", "different course").topic, "course");
assert.equal(run(exact, "हाँ", "नहीं").topic, "course");
assert.equal(run(exact, "I don't know").topic, "failedUnknown");
assert.equal(run(exact, "What documents do I need?", "yes", "yes").stage, "docs");
assert.equal(run("I submitted the application and it's pending").topic, "status");
assert.equal(run("The portal froze just now. Did it go through?").topic, "failedCurrent");
assert.deepEqual(run("Which documents are required and when is the deadline?").answers, [
  "papers",
  "deadline",
]);
assert.equal(run("Do I need a fee receipt?").fee, "ask");
assert.deepEqual(run("Can I send a scan of my marksheet instead?").answers, ["format"]);
assert.equal(run("Can I send a scan of my marksheet instead?").sheet, "ask");
assert.equal(run(exact, "yes", "not sure").topic, "courseUnknown");
assert.match(run("Please submit my scholarship form").alert, /approve/);
assert.match(run("My OTP is 123456 and the portal froze").alert, /numbers/);
assert.equal(run("I lost my fee receipt", "yes", "What documents do I need?").fee, "missing");
assert.equal(
  run(
    "Scholarship",
    "yes",
    "I have the marksheet",
    "I lost my receipt",
    "yes",
    "What is the deadline?",
  ).confirmed,
  true,
);
const unclear = "लास्टियर स्कॉलरशिप के फोम में दोस्त की डिटेल आ गई थी";
const swapped = "हम दोनों के फ़ॉर्म की जानकारी आपस में बदल गई थी।";
for (const line of [
  unclear,
  "पच्विसाल मेरे फम में, मेरे दोस की जान्कारी आगागागागी ती.",
  "My friend's details appeared in my form",
  "हम दोनो के फोम की जानकारी आपस में बड़गगगगगगगी।",
]) {
  const s = run(line);
  assert.ok(s.checkMix, line);
  assert.equal(slips(s), null);
  assert.match(ask(s)[1], /आपस में/);
  assert.ok(turn(fresh(), line, true).checkMix);
  assert.equal(run(line, "नहीं").checkMix, undefined);
  assert.equal(run(line, "not sure").topic, "detailsCheck");
  assert.equal(run(line, "हाँ").pending, "submitted");
}
for (const line of [
  swapped,
  "Our scholarship forms got mixed up. My friend and I saw each other's details.",
  "Mere dost aur mere form ki details aapas mein badal gayi thi",
]) {
  assert.equal(run(line).pending, "submitted");
  assert.match(ask(run(line))[1], /जमा/);
  assert.equal(run(line, "हाँ").topic, "swapSent");
  assert.equal(run(line, "no").topic, "swapOpen");
  assert.equal(run(line, "मुझे याद नहीं है").topic, "swapUnsure");
  assert.equal(run(line, "मैंने फॉर्म जमा नहीं किया था").topic, "swapOpen");
  assert.equal(run(line, "I submitted my form").topic, "swapSent");
  assert.equal(run(line, "not sure").confirmed, false);
  assert.equal(run(line, "no", "I submitted my form").topic, "swapSent");
  assert.equal(run(line, "yes").route, false);
  assert.doesNotMatch(slips(run(line, "yes")).desk, /award|eligib|froze/);
}
assert.match(deskDraft(run(unclear, swapped, "नहीं"), "hi"), /पिछले साल.*जमा नहीं/);
assert.equal(run("My friend helped me fill out my details for a scholarship").checkMix, undefined);
assert.equal(run("Our forms got mixed up. My OTP is 111111").topic, undefined);
assert.match(turn(fresh(), "My OTP is 111111", true).alert, /numbers/);
console.log("Form mix-up clarification, submission status and privacy checks passed.");
console.log(
  "Passed failed submission, eligibility boundary, follow-up, multiple question and checklist checks.",
);
{
  for (const [i, r] of recordings.entries()) {
    const s = turn(fresh(), r.heard.text, r.heard.uncertain);

    assert.ok(s.answers.includes(["failed", "failed", "papers", "status"][i]));
  }
}
