"use strict";
const $ = (id) => document.getElementById(id);
let state = fresh(),
  lang = "en",
  engine = "loading",
  current = "idle",
  last = "",
  sid = new AbortController(),
  finishMic = null,
  demoing = false,
  clearTimer,
  recognitions = [],
  editingBase = null;
const tr = (en, hi) => (lang === "hi" ? hi : en);
const hiLabels = {
  reset: "फिर से शुरू करें",
  title: "स्कॉलरशिप रिन्यूअल",
  scope: "यह अभ्यास के लिए है। अपना नाम, खाता या पहचान नंबर न बताएं।",
  play: "फिर से सुनें",
  auto: "बिना बटन दबाए",
  out: "जवाब सुनें",
  edit: "बदलें",
  send: "भेजें",
  help: "किसी से मदद लें",
  demo: "आवाज़ का डेमो",
  print: "प्रिंट / PDF",
  save: "फ़ाइल डाउनलोड",
  audit: "अब तक के बदलाव",
  privacy: "आवाज़ इसी कंप्यूटर पर रहती है। केस हटाने के लिए फिर से शुरू करें या टैब बंद करें।",
  clear: "केस हटाएँ?",
  lost: "आपकी सूची और बिना सेव किए नोट हट जाएंगे।",
  cancel: "वापस",
};
const labelsOnPage = [...document.querySelectorAll("[data-t]")].map((e) => [e, e.textContent]);
Object.assign(hiLabels, {
  how: "कैसे काम करता है",
  voiceGuide: "आपकी आवाज़ में मदद",
  lead: "स्कॉलरशिप का",
  accent: "रिन्यूअल?",
  pitch: "बताइए आप कहाँ अटके हैं। मैं कागज़ों की सूची और कॉलेज से पूछने वाला सवाल बनाने में मदद करूँगी।",
  typeInstead: "लिखकर पूछें",
  listenDemo: "बातचीत का उदाहरण सुनें",
  previewLink: "नमूना नोट देखें",
  common: "शुरुआत कहाँ से करें?",
  listLabel: "मेरी सूची बनाएँ",
  listHint: "क्या लेकर जाना है?",
  stuckLabel: "वेबसाइट अटक गई",
  stuckHint: "पिछले साल फ़ॉर्म जमा नहीं हुआ",
  pendingLabel: "अभी इंतज़ार है",
  pendingHint: "आवेदन जमा हो गया है",
  practice: "यह काल्पनिक नियमों वाला अभ्यास है। कोई आवेदन जमा नहीं होता। नाम या पहचान नंबर न बताएं।",
  previewLabel: "बातचीत का उदाहरण",
  introTitle: "एक सवाल से दो नोट",
  story: "“मेरे पास सिर्फ़ रिज़ल्ट का स्क्रीनशॉट है। इस साल की फीस की रसीद नहीं मिल रही है।”",
  dialogGuide: "पार्ची कुछ सवाल पूछेगी। जवाब जाँच लें और गलतियाँ सुधार दें। पुष्टि करने पर नोट बनेंगे।",
  homeTitle: "घर पर",
  homeExample: "इस साल की कॉलेज फीस की रसीद ढूँढें।",
  collegeTitle: "कॉलेज में",
  deskExample: "क्या पिछले साल के रिज़ल्ट का स्क्रीनशॉट चलेगा? नहीं तो कौन सी कॉपी लाऊँ?",
  dialogEnd: "नोट सेव करें, प्रिंट करें या सुनें। आप तय करते हैं क्या साझा करना है। पात्रता की पुष्टि कॉलेज ही करेगा।",
  tryList: "मेरी सूची बनाएँ",
});
let atHome = true,
  typing = false,
  expanded = false,
  spokenPreference = true;
const quickTopics = [
  ["What documents do I need?", "कौन से कागज़ चाहिए?"],
  ["I changed my college", "मैंने कॉलेज बदला है"],
  ["When is the deadline?", "आवेदन की अंतिम तिथि क्या है?"],
  ["I have a gap year", "मेरी पढ़ाई में एक साल का अंतराल आया है"],
  ["Can I use a screenshot of my result?", "क्या रिजल्ट का स्क्रीनशॉट चलेगा?"],
  ["How do I correct my submitted form?", "जमा किए फॉर्म में गलती कैसे सुधारूँ?"],
  ["Two forms got mixed up", "दो फ़ॉर्म की जानकारी आपस में बदल गई"],
];
function drawHome() {
  const ready = engine === "ready";
  $("welcome").hidden = !atHome;
  $("workspace").hidden = atHome;
  $("reset").hidden = atHome;
  $("walkthrough").hidden = !atHome;
  $("reset").title = tr("Start over", "फिर से शुरू करें");
  $("workspace").setAttribute("data-composing", typing ? "yes" : "no");
  $("beginText").textContent = ready
    ? tr("Start talking", "बोलना शुरू करें")
    : engine === "loading"
      ? tr("Loading voice…", "आवाज़ लोड हो रही है…")
      : tr("Voice offline", "आवाज़ बंद है");
  $("talkFirst").disabled = $("playIntro").disabled = !ready;
  $("homeStatus").hidden = engine !== "error";
  $("homeStatus").textContent = tr(
    "Voice is unavailable. You can type or pick a starting point below.",
    "आवाज़ उपलब्ध नहीं है। नीचे कोई सवाल चुनें या लिखें।",
  );
  $("showAll").textContent = expanded ? tr("Show less", "कम देखें") : tr("More questions", "और सवाल");
  $("showAll").setAttribute("aria-expanded", String(expanded));
  $("otherTopics").hidden = !expanded;
  $("otherTopics").replaceChildren();
  if (expanded)
    for (const pair of quickTopics)
      btn($("otherTopics"), tr(...pair), () => openCase(tr(...pair)), "");
  $("preview").setAttribute("aria-label", tr("Preview your notes", "नमूना नोट देखें"));
  $("closeIntro").setAttribute("aria-label", tr("Close", "बंद करें"));
  $("privacyText").textContent = atHome
    ? tr("Your voice stays on this computer.", "आपकी आवाज़ इसी कंप्यूटर पर रहती है।")
    : tr("Start over or close the tab to clear this case.", "केस हटाने के लिए फिर शुरू करें या टैब बंद करें।");
  if (voice.browser) {
    $("privacyText").textContent = tr(
      "Speech recognition may use your browser’s online service. Typing works without a microphone.",
      "आवाज़ पहचानने में ऑनलाइन सेवा लग सकती है। बिना माइक के भी लिखें।",
    );
    if (!voice.canRecord) {
      $("talkFirst").disabled = true;
      $("beginText").textContent = tr("Mic unavailable", "माइक उपलब्ध नहीं");
      $("homeStatus").hidden = false;
      $("homeStatus").textContent = tr(
        "This browser does not support voice input. Type or try the sample conversation.",
        "इस ब्राउज़र में माइक उपलब्ध नहीं है। लिखें या उदाहरण सुनें।",
      );
    }
  }
}
function enterWorkspace(useKeyboard = false) {
  atHome = false;
  typing = useKeyboard;
  $("out").checked = !typing && spokenPreference;
  $("auto").disabled = !$("out").checked;
  render();
  window.scrollTo(0, 0);
}
function openCase(t) {
  enterWorkspace(true);
  handleReply(t, false, true);
}
const hiRules = {
  R1: "इस उदाहरण में अगर पिछले साल यही स्कॉलरशिप मिली थी और कोर्स वही है, तो रिन्यूअल की सूची देखें। नहीं तो कॉलेज में पूछें।",
  R2: "इस अभ्यास की सूची में पिछले साल की मार्कशीट और इस साल की कॉलेज फीस की रसीद हैं।",
  R3: "अगर रास्ता या कागज़ का रूप स्पष्ट नहीं है तो कॉलेज के स्कॉलरशिप काउंटर पर पूछें।",
};
const hiDocs = { sheet: "पिछले साल की मार्कशीट", fee: "इस साल की फीस की रसीद" };
const hiStatuses = {
  ask: "अभी पूछना है",
  reported: "आपके पास है",
  review: "काउंटर पर पूछें",
  missing: "नहीं मिली",
};
const pageHints = {
  start: [
    "Tell me what you need in your own words. Try “I got a scholarship last year. What do I do now?”",
    "अपनी बात कहें। जैसे, “पिछले साल स्कॉलरशिप मिली थी। अब क्या करूँ?”",
  ],
  route: [
    "Say yes if both are true. Otherwise, say no or ask for a person.",
    "दोनों बातें सही हों तो हाँ कहें। वरना नहीं कहें या किसी से मदद लें।",
  ],
  sheet: [
    "If you only have a photo or screenshot, say so. No upload needed.",
    "अगर सिर्फ़ फोटो या स्क्रीनशॉट है तो बताएं। अपलोड करने की ज़रूरत नहीं।",
  ],
  fee: [
    "Say what you have or what is missing. No amounts or receipt numbers.",
    "रसीद है या नहीं, बस इतना बताएं। रकम या रसीद नंबर न बताएं।",
  ],
  confirm: [
    "Say yes to make your notes, or name the item to change.",
    "नोट बनाने के लिए हाँ कहें। कुछ बदलना है तो उस कागज़ के बारे में बताएं।",
  ],
  fix: [
    "For example, “Actually, I only have a screenshot of my result.”",
    "जैसे, “मेरे पास रिज़ल्ट का सिर्फ़ स्क्रीनशॉट है।”",
  ],
  file: [
    "Your notes are below. You can still say “I found my receipt” or ask to hear a note.",
    "नोट तैयार हैं। आप “मुझे रसीद मिल गई” कहकर बदलाव कर सकते हैं।",
  ],
  human: [
    "Say what changed, like “I lost my fee receipt.” Your draft updates here. Nothing is sent.",
    "बताएँ क्या बदला है, जैसे “मेरी रसीद खो गई है।” सवाल यहीं बदलेगा। कोई संदेश नहीं भेजा जाएगा।",
  ],
};
const phases = { start: 0, route: 0, sheet: 1, fee: 1, confirm: 2, fix: 2, file: 3, human: 3 };
for (const el of document.querySelectorAll(".waves"))
  for (let i = 0; i < 11; i++) el.append(document.createElement("i"));
function node(tag, text, cls = "") {
  const n = document.createElement(tag);
  n.textContent = text;
  n.className = cls;
  return n;
}
function btn(where, text, fn, cls = "text") {
  const b = node("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  where.append(b);
  return b;
}
function info(text = "") {
  $("notice").hidden = !text;
  $("notice").textContent = text;
}
function lalert() {
  if (!state.alert || lang === "en") return state.alert;
  const t = state.alert;
  if (t.includes("eligibility")) return "पात्रता की पुष्टि कॉलेज ही कर सकता है। आपका सवाल तैयार है।";
  if (t.includes("not sure")) return "हाँ, नहीं या पता नहीं कहें।";
  if (t.includes("no deadline")) return "इस अभ्यास में अंतिम तिथि नहीं है। कॉलेज से पुष्टि करें।";
  if (t.includes("approve")) return "मैं आवेदन जमा या मंजूर नहीं कर सकती। मैं सिर्फ़ तैयारी में मदद कर सकती हूँ।";
  if (t.includes("numbers")) return "कृपया निजी जानकारी या नंबर न बताएं।";
  if (t.includes("renewal")) return "यह अभ्यास सिर्फ़ स्कॉलरशिप रिन्यूअल के लिए है।";
  if (t.includes("unclear")) return "जवाब साफ़ नहीं मिला। कॉलेज में पूछें।";
  if (t.includes("document")) return "कागज़ का नाम बताकर कहें कि वह है, नहीं है या सिर्फ़ फोटो है।";
  return "मुझे बात समझ नहीं आई। कृपया फिर से कहें।";
}
function rulesText(id) {
  return lang === "hi" ? hiRules[id] : pack[id];
}
function notes() {
  const f = slips(state);
  if (!f) return null;
  if (lang === "en") return { ...f, desk: state.draft?.en || f.desk };
  const home = [];
  if (f.home) {
    if (state.sheet === "missing") home.push("पिछले साल की मार्कशीट ढूँढना।");
    if (state.fee === "missing") home.push("इस साल की कॉलेज फीस की रसीद ढूँढना।");
  }
  return { ...f, home: home.join(" "), desk: state.draft?.hi || deskDraft(state, lang) };
}
function question() {
  const [en, hi, key, refs] = ask(state);
  const text =
    key === "start" ? tr("How can I help you?", "मैं आपकी क्या मदद कर सकती हूँ?") : tr(en, hi);
  const qa = qaText(state, lang);
  if (qa) {
    const more =
      !!state.checkMix ||
      !!state.pending ||
      ["docs", "route", "confirm", "fix"].includes(state.stage);
    const same = qa.title === text;
    return {
      text: qa.title,
      key,
      refs: qa.refs,
      guide: qa.body + (more && !same ? " " + text : ""),
      spoken: qa.body + (more ? " " + text : ""),
    };
  }
  return { text, key, refs };
}
function refreshTime() {
  clearTimeout(clearTimer);
  if (state.events.length || last)
    clearTimer = setTimeout(
      () => {
        reset();
        info(tr("The inactive case was cleared.", "केस हटा दिया गया।"));
      },
      10 * 60 * 1000,
    );
}
function mode(value, detail) {
  current = value;
  document.body.dataset.mode = value;
  const ready = engine === "ready";
  let call = {
    idle: typing ? tr("Use microphone", "माइक इस्तेमाल करें") : tr("Start talking", "बोलना शुरू करें"),
    listen: tr("Listening… Tap to finish", "सुन रही हूँ। रोकने के लिए दबाएं"),
    play: tr("Stop playback", "आवाज़ रोकें"),
    wait: tr("Cancel", "रद्द करें"),
  }[value];
  if (!ready)
    call =
      engine === "error"
        ? tr("Voice unavailable", "आवाज़ उपलब्ध नहीं")
        : tr("Getting ready…", "तैयारी हो रही है…");
  if (demoing) call = tr("Stop demo", "डेमो रोकें");
  if (voice.browser && !voice.canRecord && value === "idle")
    call = tr("Mic unavailable", "माइक उपलब्ध नहीं");
  $("mic").disabled = $("action").disabled =
    !ready || !!(voice.browser && !voice.canRecord && value === "idle");
  $("mic").setAttribute("aria-label", call);
  $("action").textContent = call;
  $("activity").textContent =
    detail ||
    (ready
      ? tr("Speak in English, or switch to हिन्दी for Hinglish.", "हिन्दी या हिंग्लिश में बोलें।")
      : "");
  $("demo").disabled = $("speakback").disabled = !ready || demoing;
}
function stop() {
  sid.abort();
  voice.cleanup();
  sid = new AbortController();
  finishMic = null;
  demoing = false;
  mode("idle");
}
function render() {
  drawHome();
  const { text, key, refs } = question(),
    idx = phases[key],
    f = notes();
  document.documentElement.lang = tr("en-IN", "hi");
  for (const [el, base] of labelsOnPage) el.textContent = tr(base, hiLabels[el.dataset.t]);
  for (const l of ["en", "hi"]) $(l).setAttribute("aria-pressed", l === lang);
  $("typed").placeholder =
    key === "start"
      ? tr("Ask a scholarship question…", "स्कॉलरशिप के बारे में पूछें…")
      : typing
        ? tr("Type your answer…", "अपना जवाब लिखें…")
        : tr("Or type your answer", "या अपना जवाब लिखें");
  const step = state.pending || state.checkMix ? 0 : idx;
  $("phase").textContent =
    step +
    1 +
    " / 4   " +
    tr(
      ["Your situation", "Documents", "Check your answers", "Your notes"][step],
      ["आपकी बात", "कागज़", "पुष्टि", "आपके नोट"][step],
    );
  [...$("progress").children].forEach((n, i) => n.classList.toggle("on", i <= step));
  $("prompt").textContent = text;
  $("guide").textContent = question().guide || tr(...pageHints[key]);
  $("review").hidden = !last;
  $("reviewText").textContent = tr("Your words “", "आपकी बात “") + last + "”";
  $("edit").hidden = demoing || !editingBase;
  $("demo").hidden = state.stage !== "start" || demoing || !!state.answers?.length;
  $("suggestions").hidden = state.stage !== "start" || demoing || !!state.checkMix;
  $("suggestions").replaceChildren();
  if (!$("suggestions").hidden) {
    const examples = [
      [
        "The site froze",
        "पोर्टल अटक गया",
        "Last year the site froze and my application didn’t submit. Am I eligible now?",
        "पिछले साल वेबसाइट अटक गई और फॉर्म जमा नहीं हुआ। अब क्या करूँ?",
      ],
      [
        "Required papers",
        "ज़रूरी कागज़",
        "Which documents do I need for renewal?",
        "नवीनीकरण के लिए कौन से कागज़ चाहिए?",
      ],
      [
        "Pending form",
        "लंबित आवेदन",
        "My submitted application is still pending. How do I check it?",
        "आवेदन जमा हो गया लेकिन अभी तक लंबित है। क्या करूँ?",
      ],
    ];
    for (const [en, hi, q, h] of examples)
      btn($("suggestions"), tr(en, hi), () => manual(tr(q, h)), "");
  }
  $("help").hidden = key === "human" || demoing;
  $("shortcuts").replaceChildren();
  let options = [];
  if (key === "route")
    options = [
      ["Yes, both", "हाँ", "yes"],
      ["No", "नहीं", "no"],
    ];
  if (key === "sheet" || key === "fee") {
    const word = key === "sheet" ? "marksheet" : "fee receipt";
    options = [
      ["I have it", "मेरे पास है", "I have my " + word],
      ["Missing", "नहीं है", "I lost my " + word],
      ["Photo only", "सिर्फ़ फोटो", "I have a photo of my " + word],
    ];
  }
  if (key === "confirm")
    options = [
      ["Yes, make my notes", "हाँ, नोट बनाएं", "yes"],
      ["Change an answer", "जवाब बदलें", "no"],
    ];
  if (key === "file") options = [["Update a document", "कागज़ बदलें", "edit"]];
  if (key === "human")
    options = [
      ["Missing fee receipt", "रसीद नहीं है", "I lost my fee receipt"],
      ["Changed college", "कॉलेज बदला है", "I changed college"],
      ["Continue checklist", "सूची जारी रखें", "continue"],
    ];
  if (state.pending)
    options = [
      ["Yes", "हाँ", "yes"],
      ["No", "नहीं", "no"],
      ["I’m not sure", "पता नहीं", "not sure"],
      ["Ask a person", "किसी से पूछें", "speak to a human"],
    ];
  if (state.pending === "submitted")
    options = [
      ["I submitted it", "जमा किया था", "yes"],
      ["I didn’t submit it", "जमा नहीं किया", "no"],
      ["Not sure", "याद नहीं", "not sure"],
    ];
  if (state.checkMix)
    options = [
      ["Yes, swapped", "हाँ, बदल गई थी", "yes"],
      ["No", "नहीं", "no"],
      ["Not sure", "पता नहीं", "not sure"],
    ];
  if (!demoing)
    for (const [a, b, c] of options)
      btn($("shortcuts"), tr(a, b), () => (c === "edit" ? beginFix() : manual(c, true)), "");
  $("art").hidden = !!state.route || !!f || state.stage === "route";
  $("liveFolder").hidden = !$("art").hidden;
  $("liveFolder").setAttribute(
    "data-count",
    String(f ? 2 : docs.filter((k) => state[k] !== "ask").length),
  );
  $("jumpNotes").hidden = !state.route && !f;
  $("jumpNotes").textContent = f
    ? key === "human"
      ? tr("View college question ↓", "कॉलेज का सवाल देखें ↓")
      : tr("View my notes ↓", "मेरे नोट देखें ↓")
    : tr("View checklist ↓", "मेरी सूची देखें ↓");
  $("paperTitle").textContent =
    state.route && !f
      ? docs.filter((k) => state[k] !== "ask").length + tr(" of 2 items checked", " / 2 कागज़ देखे")
      : tr("Practice 1.0", "अभ्यास 1.0");
  $("caseTitle").textContent = f
    ? key === "human"
      ? tr("Ask the college desk", "कॉलेज में पूछें")
      : tr("Your renewal notes", "रिन्यूअल के नोट")
    : tr("Your checklist", "आपकी सूची");
  const list = $("checklist");
  list.replaceChildren();
  if (!state.route)
    list.append(
      node(
        "p",
        f
          ? tr("The renewal route is unconfirmed.", "रिन्यूअल का रास्ता तय नहीं है।")
          : state.seen
            ? tr(
                "First, confirm last year’s award and your current course.",
                "पहले पिछले साल की स्कॉलरशिप और इस साल के कोर्स की पुष्टि करें।",
              )
            : tr(
                "Tell Parchi what you need. Your list will update as you speak.",
                "अपनी बात बताएं। जवाब के साथ आपकी सूची बनती जाएगी।",
              ),
      ),
    );
  else {
    for (const k of docs) {
      const row = node("div", "", "item"),
        item = node("span", tr(names[k], hiDocs[k]));
      const source = state[k] === "review" ? "R2, R3" : "R2";
      item.append(
        node(
          "small",
          source +
            (state.picture && k === "sheet" ? tr(" · Screenshot only", " · सिर्फ़ स्क्रीनशॉट") : ""),
        ),
      );
      row.append(item, node("b", tr(labels[state[k]], hiStatuses[state[k]]), state[k]));
      list.append(row);
    }
  }
  const box = $("summary");
  box.replaceChildren();
  if (!f && state.route && state.stage === "confirm") {
    const draft = deskDraft(state, lang);
    if (draft) {
      const preview = node("div", "", "note desk");
      preview.append(
        node("span", tr("Draft question · Confirm to save", "सवाल का मसौदा · पुष्टि करें"), "eyebrow"),
        node("p", draft),
      );
      box.append(preview);
    }
  }
  if (f) {
    box.append(
      node(
        "p",
        tr(
          "Based on your answers. No approval or submission.",
          "यह आपके जवाबों पर आधारित है। कोई आवेदन जमा या मंजूर नहीं हुआ है।",
        ),
      ),
    );
    for (const k of ["home", "desk"])
      if (f[k]) {
        const d = node("div", "", "note " + k);
        d.append(
          node(
            "span",
            k === "home"
              ? tr("At home · R2", "घर पर · R2")
              : key === "human"
                ? tr("Draft question · R3", "सवाल का मसौदा · R3")
                : tr("At the college · R3", "कॉलेज में · R3"),
            "eyebrow",
          ),
          node("p", f[k]),
        );
        btn(d, tr("Play note", "सुनें"), () => readOnly(f[k])).disabled = engine !== "ready";
        if (k === "desk") btn(d, tr("Edit question", "सवाल बदलें"), () => editQuestion(d, f[k]));
        if (!voice.browser || voice.canSave(f[k], lang))
          btn(d, tr("Save audio", "आवाज़ सेव करें"), () => saveNote(f[k], k)).disabled =
            engine !== "ready";
        box.append(d);
      }
  }
  $("export").hidden = !f;
  $("sourceLabel").textContent = tr("Why we ask", "यह क्यों पूछा") + "   ·   " + refs;
  $("sourcesBody").replaceChildren(
    node(
      "small",
      tr("Fictional practice rules, for this example only.", "ये नियम सिर्फ़ इस अभ्यास के लिए हैं।"),
    ),
  );
  for (const id of ["R1", "R2", "R3"])
    $("sourcesBody").append(
      node("p", id + "   " + rulesText(id), refs.includes(id) ? "relevant" : ""),
    );
  $("log").replaceChildren();
  if (!state.events.length)
    $("log").append(node("p", tr("No answers yet.", "अभी तक कोई जवाब नहीं।")));
  for (const ev of state.events) {
    const li = node("li", ev.event);
    li.append(node("small", ev.reference));
    $("log").append(li);
  }
  if (recognitions.length)
    $("log").append(
      node(
        "small",
        tr("Recognition time in seconds", "आवाज़ पहचानने का समय (सेकंड)") +
          " · " +
          recognitions.map((r) => (r.ms / 1000).toFixed(1)).join(", "),
      ),
    );
  if (!demoing) mode(current);
  info(lalert());
}
function editQuestion(panel, value) {
  stop();
  const title = node(
    "label",
    tr("Your question for the college", "कॉलेज के लिए आपका सवाल"),
    "eyebrow",
  );
  const field = node("textarea", "");
  field.value = value;
  field.id = "draftText";
  field.maxLength = 550;
  field.rows = 6;
  title.htmlFor = field.id;
  const tip = node(
    "small",
    tr(
      "Use your own words. Leave out names and numbers. Changing the facts will rebuild this draft.",
      "नाम या नंबर न लिखें। जानकारी बदलने पर सवाल फिर से बनेगा।",
    ),
  );
  panel.replaceChildren(title, field, tip, node("br", ""));
  $("export").hidden = true;
  btn(
    panel,
    tr("Save question", "सवाल सेव करें"),
    () => {
      const t = field.value.trim();
      if (!t || terms.personal.test(tidy(t)) || t.length > 550) {
        tip.textContent = tr(
          "Enter a short question without personal details.",
          "बिना निजी जानकारी के एक छोटा सवाल लिखें।",
        );
        field.focus();
        return;
      }
      state.draft = { ...state.draft, [lang]: t };
      state.alert = "";
      last = "";
      editingBase = null;
      add(state, "Student edited the wording of the college question", "Student");
      render();
      refreshTime();
    },
    "solid",
  );
  btn(panel, tr("Cancel", "वापस"), render);
  field.focus();
  field.select();
}
function beginFix() {
  stop();
  state = turn({ ...state, stage: "confirm", confirmed: false }, "no");
  last = "";
  editingBase = null;
  render();
  refreshTime();
  $("typed").focus();
}
function handleReply(raw, uncertain = false, shortcut = false) {
  const clean = tidy(raw);
  const privateInput = terms.personal.test(clean);
  editingBase = privateInput || shortcut || !clean ? null : state;
  last = editingBase ? raw.trim() : "";
  const previous = state;
  state = turn(state, raw, uncertain);
  if (
    ["stage", "sheet", "fee", "topic", "route", "picture", "previousAttempt", "frozen"].some(
      (k) => state[k] !== previous[k],
    )
  )
    delete state.draft;
  render();
  refreshTime();
}
function reset() {
  stop();
  clearTimeout(clearTimer);
  atHome = true;
  typing = false;
  expanded = false;
  state = fresh();
  last = "";
  editingBase = null;
  recognitions = [];
  $("typed").value = "";
  $("log").replaceChildren();
  $("printout").replaceChildren();
  $("history").open = $("sources").open = false;
  render();
  window.scrollTo(0, 0);
}
function download(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
function safeError(e) {
  if (e.message === "noVoice")
    return tr(
      "This reply is available as text. No matching local voice is installed.",
      "जवाब स्क्रीन पर पढ़ें। इस भाषा की आवाज़ उपलब्ध नहीं है।",
    );
  if (e.message === "browser" || (voice.browser && !["permission", "silence"].includes(e.message)))
    return tr(
      "Browser audio paused. Try the microphone again or type your answer.",
      "आवाज़ रुक गई। माइक फिर दबाएँ या लिखें।",
    );
  if (
    e.name === "NotAllowedError" ||
    e.name === "NotFoundError" ||
    e.name === "NotReadableError" ||
    e.message === "permission"
  )
    return tr(
      "Microphone unavailable. Allow it for this page or type your answer.",
      "माइक नहीं मिला। अनुमति दें या जवाब लिखें।",
    );
  if (e.message === "silence")
    return tr(
      "I didn’t hear a reply. Tap the microphone to try again.",
      "आवाज़ नहीं मिली। माइक दबाकर फिर बोलें।",
    );
  return tr(
    "Voice paused. Check that the Parchi window is running, or use the keyboard.",
    "आवाज़ रुक गई। पार्ची की विंडो देखें या जवाब लिखें।",
  );
}
async function task(fn) {
  stop();
  info(lalert());
  const sig = sid.signal;
  try {
    await fn(sig);
  } catch (e) {
    if (!sig.aborted) info(safeError(e));
  } finally {
    if (!sig.aborted) {
      const interrupted = demoing;
      demoing = false;
      mode("idle");
      if (interrupted) {
        const message = $("notice").textContent;
        render();
        info(message);
      }
    }
  }
}
async function say(t, s, what) {
  if (!t) return;
  mode("wait", tr("Preparing audio…", "आवाज़ तैयार हो रही है…"));
  const bytes = await voice.say(t, lang, s);
  s.throwIfAborted();
  mode("play", what || tr("Parchi is speaking", "पार्ची बोल रही है"));
  await voice.play(bytes, s);
  s.throwIfAborted();
}
function replyText() {
  const f = notes();
  const p = question().text;
  const a = lalert();
  if (question().spoken) return [a, question().spoken].filter(Boolean).join(" ");
  if (state.pending) return [a, p].filter(Boolean).join(" ");
  if (state.stage === "human" && f?.desk)
    return [a, tr("Your draft question.", "आपका सवाल।"), f.desk].filter(Boolean).join(" ");
  return [
    a,
    p,
    f && f.home && f.desk
      ? tr(
          "You have a note for home and a question for the desk.",
          "घर के लिए एक नोट और कॉलेज के लिए एक सवाल है।",
        )
      : "",
  ]
    .filter(Boolean)
    .join(" ");
}
function readOnly(t) {
  return task(async (s) => {
    await voice.unlock();
    await say(t, s);
  });
}
async function saveNote(t, k) {
  await task(async (s) => {
    mode("wait", tr("Creating your audio file…", "आवाज़ सेव हो रही है…"));
    const b = await voice.say(t, lang, s);
    s.throwIfAborted();
    if (!(b instanceof ArrayBuffer)) throw Error("noVoice");
    download(
      new Blob([b], { type: voice.browser ? "audio/mpeg" : "audio/wav" }),
      "Parchi-" + k + "-" + lang + (voice.browser ? ".mp3" : ".wav"),
    );
  });
}
function manual(t, shortcut = false) {
  if (!t.trim()) return;
  stop();
  handleReply(t, false, shortcut);
  if ($("out").checked && engine === "ready") readOnly(replyText());
}
function command(t) {
  const u = tidy(t);
  if (/^(stop|pause|stop listening|cancel|रुको|रुक जाओ|बस|बंद करो|रुकिए)$/.test(u)) return "stop";
  if (
    /^(repeat|repeat please|say (?:it|that) again|again|दोहराओ|फिर से|फिर से बोलो|दोबारा बोलो)$/.test(
      u,
    )
  )
    return replyText();
  if (/^(why|source|why do you ask|what is the rule|नियम|क्यों|स्रोत)[?]?$/.test(u)) {
    $("sources").open = true;
    return question().refs.split(", ").map(rulesText).join(" ");
  }
  const f = notes();
  if (f && /^(?:play |hear |read )?(?:home note|home reminder|घर का नोट|घर का नोट सुनाओ)$/.test(u))
    return f.home || tr("There is no home reminder.", "घर का कोई नोट नहीं है।");
  if (
    f &&
    /^(?:play |hear |read )?(?:desk question|college note|desk note|कॉलेज का नोट|कॉलेज का सवाल)$/.test(
      u,
    )
  )
    return f.desk || tr("There is no desk question.", "कोई सवाल नहीं है।");
  return "";
}
async function processRecording(data, s) {
  mode("wait", tr("Understanding your answer…", "आपका जवाब समझ रही हूँ…"));
  const r = await voice.hear(data, lang, s);
  s.throwIfAborted();
  if (!voice.browser)
    recognitions.push({ lang, seconds: r.seconds, ms: r.ms || 0, uncertain: r.uncertain });
  const control = r.uncertain ? "" : command(r.text);
  if (control === "stop") return false;
  if (control) {
    await say(control, s);
    return true;
  }
  handleReply(r.text, r.uncertain);
  if ($("out").checked) await say(replyText(), s);
  return (
    (Boolean(state.pending || state.checkMix) || !["human", "file"].includes(state.stage)) &&
    !state.alert.includes("numbers")
  );
}
async function converse(s) {
  await voice.unlock();
  do {
    mode("wait", tr("Opening your microphone…", "माइक चालू कर रही हूँ…"));
    const data = await voice.record(
      s,
      (fn) => {
        finishMic = fn;
        mode(
          "listen",
          tr(
            "Pause when you finish. Say “stop” to end.",
            "बात पूरी होने पर रुकें। बंद करने के लिए “बस” बोलें।",
          ),
        );
      },
      lang,
    );
    finishMic = null;
    s.throwIfAborted();
    if (!(await processRecording(data, s))) return;
    await new Promise((r) => setTimeout(r, 320));
    s.throwIfAborted();
  } while ($("auto").checked && $("out").checked && !document.hidden);
}
async function runDemo(s) {
  demoing = true;
  await voice.unlock();
  const total = 6;
  for (let i = 0; i < total; i++) {
    if (!demoing || s.aborted) return;
    mode("wait", tr("Preparing a sample voice…", "डेमो शुरू हो रहा है…"));
    const response = await fetch("/samples/" + lang + "-" + i + ".wav", { signal: s });
    if (!response.ok) throw Error("sample");
    const data = await response.arrayBuffer();
    s.throwIfAborted();
    mode("play", tr("Synthetic student", "उदाहरण की आवाज़") + "  " + (i + 1) + " / " + total);
    await voice.play(data, s);
    s.throwIfAborted();
    await processRecording(voice.browser ? voice.example(lang, i) : data, s);
    s.throwIfAborted();
    if (state.stage === "human" || state.stage === "file" || state.alert) break;
  }
  demoing = false;
  render();
  if (!state.confirmed)
    info(
      tr(
        "The sample needs clarification. Continue with your voice or keyboard.",
        "उदाहरण की पुष्टि करें। अपनी आवाज़ या कीबोर्ड का उपयोग करें।",
      ),
    );
}
$("mic").onclick = $("action").onclick = () => {
  if (current === "listen" && finishMic) {
    finishMic();
    return;
  }
  if (current !== "idle" || demoing) {
    stop();
    render();
    return;
  }
  const start = () => {
    if (atHome) enterWorkspace();
    if (typing) {
      $("out").checked = spokenPreference;
      $("auto").disabled = !spokenPreference;
    }
    typing = false;
    $("workspace").setAttribute("data-composing", "no");
    task(converse);
  };
  if (voice.browser) voice.requestConsent(lang, start);
  else start();
};
$("demo").onclick = () => {
  typing = false;
  $("out").checked = true;
  $("auto").disabled = false;
  render();
  task(runDemo);
};
$("jumpNotes").onclick = () => {
  $("paper").focus({ preventScroll: true });
  $("paper").scrollIntoView({ block: "start" });
};
$("talkFirst").onclick = () => $("mic").onclick();
$("typeFirst").onclick = () => {
  enterWorkspace(true);
  $("typed").focus();
};
$("playIntro").onclick = () => {
  enterWorkspace();
  $("demo").onclick();
};
$("buildList").onclick = () =>
  openCase(tr("I need help renewing my scholarship.", "मुझे स्कॉलरशिप का रिन्यूअल करना है।"));
$("stuck").onclick = () =>
  openCase(
    tr(
      "The site froze last year and my scholarship form did not go through. Am I eligible now?",
      "पिछले साल पोर्टल अटक गया और फॉर्म जमा नहीं हुआ। अब क्या करूँ?",
    ),
  );
$("pending").onclick = () =>
  openCase(
    tr(
      "My submitted scholarship application is still pending.",
      "मेरा आवेदन जमा हो गया लेकिन अभी भी लंबित है।",
    ),
  );
$("showAll").onclick = () => {
  expanded = !expanded;
  drawHome();
};
$("walkthrough").onclick = $("preview").onclick = () => $("introDialog").showModal();
$("closeIntro").onclick = () => $("introDialog").close();
$("tryList").onclick = () => {
  $("introDialog").close();
  $("buildList").onclick();
};
$("speakback").onclick = () => readOnly(replyText());
$("entry").onsubmit = (e) => {
  e.preventDefault();
  const t = $("typed").value;
  $("typed").value = "";
  manual(t);
};
$("help").onclick = () => manual("speak to a human", true);
$("edit").onclick = () => {
  if (!editingBase) return;
  stop();
  state = editingBase;
  editingBase = null;
  $("typed").value = last;
  last = "";
  render();
  $("typed").focus();
  $("typed").select();
};
$("reset").onclick = () => {
  stop();
  render();
  if (state.events.length || $("typed").value) {
    $("restart").returnValue = "";
    $("restart").showModal();
  } else reset();
};
$("restart").onclose = () => {
  if ($("restart").returnValue === "ok") reset();
};
$("out").onchange = () => {
  spokenPreference = $("out").checked;
  if (!spokenPreference) {
    stop();
    render();
  }
  $("auto").disabled = !spokenPreference;
};
function status() {
  $("connection").className = engine;
  $("engine").textContent =
    engine === "ready"
      ? tr("Indian English · Voice ready", "हिन्दी · आवाज़ तैयार है")
      : engine === "loading"
        ? tr("Loading local voice…", "आवाज़ तैयार हो रही है…")
        : tr("Text mode · Voice offline", "केवल लिखकर जवाब दें");
  if (voice.browser)
    $("engine").textContent = voice.canRecord
      ? tr("Browser voice", "ब्राउज़र की आवाज़")
      : tr("Text and audio demo", "लिखें या डेमो सुनें");
}
for (const l of ["en", "hi"])
  $(l).onclick = () => {
    stop();
    lang = l;
    render();
    status();
  };
$("save").onclick = () => {
  const result = notes();
  if (!result) return;
  download(
    new Blob(
      [
        JSON.stringify(
          { ...result, language: lang, measurements: recognitions, example: true },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
    "Parchi-practice-case.json",
  );
};
$("print").onclick = () => {
  const result = notes();
  if (!result) return;
  stop();
  const p = $("printout");
  p.replaceChildren(
    node("h1", "Parchi  /  " + pack.id),
    node(
      "p",
      tr(
        "Fictional exercise. No official decision or submission.",
        "सिर्फ़ अभ्यास। कोई आधिकारिक निर्णय या आवेदन नहीं।",
      ),
    ),
    node("h2", $("caseTitle").textContent),
    node("p", result.route),
  );
  if (state.route)
    for (const k of docs)
      p.append(
        node(
          "p",
          tr(names[k], hiDocs[k]) + " • " + tr(labels[state[k]], hiStatuses[state[k]]) + " (R2)",
        ),
      );
  for (const id of ["home", "desk"])
    if (result[id])
      p.append(
        node("h2", id === "home" ? tr("At home", "घर पर") : tr("College desk", "कॉलेज में")),
        node("p", result[id]),
      );
  p.append(
    node("h2", tr("Next step", "अगला कदम")),
    node("p", question().spoken || question().text),
  );
  for (const id of ["R1", "R2", "R3"]) p.append(node("p", id + "  " + rulesText(id)));
  window.print();
  p.replaceChildren();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && current !== "idle") {
    stop();
    render();
  }
});
window.addEventListener("pagehide", () => reset());
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && current !== "idle") {
    stop();
    render();
  }
});
async function init() {
  if (voice.browser) {
    engine = "ready";
    status();
    render();
    return;
  }
  try {
    const r = await fetch("/api/status");
    const st = await r.json();
    engine = st.state;
  } catch {
    engine = "error";
  }
  status();
  render();
  if (engine === "loading") setTimeout(init, 1200);
  if (engine === "error")
    info(
      tr(
        "Voice setup could not load. Restart the local Parchi window. You can continue by typing.",
        "आवाज़ उपलब्ध नहीं है। ऐप फिर से शुरू करें या जवाब लिखें।",
      ),
    );
}
render();
init();
