const utterances = {};
for (const l of ["en", "hi"]) {
  lang = l;
  const lines = new Set();
  const collect = () => {
    lines.add(replyText());
    const n = notes();
    if (n?.home) lines.add(n.home);
    if (n?.desk) lines.add(n.desk);
  };
  state = fresh();
  collect();
  const demos = demo[l];
  for (const { text } of demos.slice(0, 6)) {
    state = turn(state, text);
    collect();
  }
  const cases = [
    ["Last year the site froze and my form did not go through", "no"],
    ["Last year the site froze and my form did not go through", "yes"],
    ["Last year the site froze and my form did not go through", "not sure"],
    ["I submitted my application and it's pending"],
    ["My friend's details appeared in my form"],
    ["My friend's details appeared in my form", "not sure"],
    ...["Two forms got mixed up", "Last year two forms got mixed up"].flatMap((statement) =>
      ["", "yes", "no", "not sure"].map((reply) => (reply ? [statement, reply] : [statement])),
    ),
    ...quickTopics.map((pair) => [pair[0]]),
    ["scholarship", "yes", "I have my marksheet", "I have my receipt", "yes"],
  ];
  for (const list of cases) {
    state = fresh();
    for (const t of list) state = turn(state, t);
    collect();
  }
  state = turn(fresh(), "Last year the site froze and my form did not go through");
  collect();
  utterances[l] = Array.from(lines);
}

utterances;
