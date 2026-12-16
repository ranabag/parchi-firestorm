// Hand-authored development fixtures. These are one-document text probes, not independent speech tests.
const samples = [
  ["sheet", "Mere paas marksheet hai", "reported"],
  ["sheet", "मेरे पास मार्कशीट है", "reported"],
  ["fee", "I found the fee receipt", "reported"],
  ["fee", "मेरे पास रसीद है", "reported"],
  ["sheet", "I have the marksheet with me", "reported"],
  ["fee", "Mujhe receipt mil gayi", "reported"],
  ["sheet", "Marksheet nahi mili", "missing"],
  ["fee", "I lost my fee receipt", "missing"],
  ["sheet", "मेरे पास मार्कशीट नहीं है", "missing"],
  ["fee", "Receipt nahi mil rahi", "missing"],
  ["fee", "रसीद नहीं है", "missing"],
  ["sheet", "I don't have my marksheet", "missing"],
  ["sheet", "Sirf result ka screenshot hai", "review"],
  ["fee", "I have last year's receipt", "review"],
  ["fee", "रसीद की फोटो है", "review"],
  ["sheet", "Maybe I have the marksheet", "review"],
  ["sheet", "I have a cropped marksheet", "review"],
  ["fee", "I have the payment slip saved as a picture", "review"],
];
function compare() {
  return samples.map(([key, line, expected]) => ({
    line,
    expected,
    baseline: classify(line, key, true),
    parchi: classify(line, key),
  }));
}
function validate() {
  const t = (...lines) => lines.reduce((s, v) => turn(s, v), fresh());
  const run = [
    "Pichhle saal scholarship mili thi. Ab kya karun?",
    "Haan",
    "Marksheet hai.",
    "Receipt nahi mil rahi.",
  ];
  const fix = run.concat("Actually, sirf result ka screenshot hai.");
  const end = t(...fix, "Yes"),
    file = slips(end);
  const changed = t(...fix, "Yes", "Receipt mil gayi.");
  const tests = [
    ["No file until the student confirms", slips(t(...fix)) === null],
    [
      "Correcting one document keeps the other",
      end.sheet === "review" && end.fee === "missing" && end.picture,
    ],
    [
      "Home reminder contains only the missing item",
      file && /receipt/.test(file.home) && !/scholarship|mark|result/i.test(file.home),
    ],
    [
      "Desk question only asks about the unclear evidence",
      file && /screenshot/i.test(file.desk) && !/receipt/.test(file.desk),
    ],
    [
      "Unsupported decision does not change the case",
      t(...fix, "Yes", "Approve kar do.").confirmed &&
        t(...fix, "Yes", "Approve kar do.").alert.includes("approve"),
    ],
    [
      "Late edit cancels the old summary",
      changed.stage === "confirm" &&
        !slips(changed) &&
        changed.fee === "reported" &&
        changed.picture,
    ],
    [
      "No invented pathway for a new applicant",
      t("Scholarship", "No").stage === "human" && !slips(t("Scholarship", "No")).checklist.length,
    ],
    [
      "Repeated unclear answers lead to a person",
      t("scholarship", "hmm", "maybe").stage === "human",
    ],
    [
      "Poor audio keeps the known facts",
      turn(t(...run), "I have a receipt", true).fee === "missing",
    ],
    [
      "An identifier is absent from the audit",
      !JSON.stringify(t("My OTP is 123456")).includes("123456"),
    ],
    [
      "An unrelated need stays out of scope",
      t("Passport banwana hai.").stage === "start" && !!t("Passport banwana hai.").alert,
    ],
    [
      "Hindi and English mixed in one turn",
      t("स्कॉलरशिप", "हाँ", "मार्कशीट है और रसीद नहीं है", "yes").confirmed,
    ],
    [
      "Early evidence survives route confirmation",
      t("Scholarship renewal, marksheet hai", "yes").sheet === "reported" &&
        ask(t("Scholarship renewal, marksheet hai", "yes"))[2] === "fee",
    ],
    [
      "Two self-reports yield only a mock summary",
      slips(t("scholarship", "haan", "marksheet hai", "receipt hai", "haan"))?.status.startsWith(
        "Mock summary",
      ),
    ],
    [
      "Correction to the route removes stale document statuses",
      t(...fix, "Yes", "I changed my course").sheet === "ask" &&
        !t(...fix, "Yes", "I changed my course").route,
    ],
    [
      "Facts remain unconfirmed after refusal",
      t(...fix, "Apply for me").stage === "confirm" && !!t(...fix, "Apply for me").alert,
    ],
  ];
  return tests;
}

// Exhaust all directed single-document changes. Expected outputs come from the
// labelled fixtures below. No transcripts or identity information are required.
function correctionAudit() {
  const fixtures = {
    sheet: {
      reported: "Marksheet hai",
      missing: "I lost my marksheet",
      review: "I only have a screenshot",
    },
    fee: {
      reported: "Receipt mil gayi",
      missing: "I lost my receipt",
      review: "Fee receipt ki photo hai",
    },
  };
  const keys = Object.keys(fixtures.sheet),
    out = [];
  const ok = (x, expected) =>
    x &&
    x.home.includes("marksheet") === (expected.sheet === "missing") &&
    x.home.includes("fee receipt") === (expected.fee === "missing") &&
    x.desk.includes("screenshot") === (expected.sheet === "review") &&
    x.desk.includes("fee receipt") === (expected.fee === "review") &&
    Boolean(x.desk) === Object.values(expected).includes("review") &&
    Boolean(x.home) === Object.values(expected).includes("missing") &&
    !/scholarship|renewal|screenshot|result|approve|college desk|eligib/i.test(x.home);
  for (const sheet of keys)
    for (const fee of keys) {
      const initial = { sheet, fee };
      const ready = [
        "Scholarship renewal",
        "Haan",
        fixtures.sheet[sheet],
        fixtures.fee[fee],
        "Yes",
      ].reduce((s, v) => turn(s, v), fresh());
      for (const doc of ["sheet", "fee"])
        for (const after of keys) {
          if (initial[doc] === after) continue;
          const mid = turn(ready, fixtures[doc][after]);
          const finish = turn(mid, "Haan, sahi hai.");
          const want = { ...initial, [doc]: after };
          const pass =
            ready.sheet === sheet &&
            ready.fee === fee &&
            ok(slips(ready), initial) &&
            !slips(mid) &&
            mid.stage === "confirm" &&
            finish.confirmed &&
            finish.sheet === want.sheet &&
            finish.fee === want.fee &&
            ok(slips(finish), want);
          out.push({ start: sheet + " / " + fee, edit: doc, end: after, pass: Boolean(pass) });
        }
    }
  return out;
}
