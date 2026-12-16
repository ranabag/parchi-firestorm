"use strict";
// Parchi. In-memory, single-journey rules. The speech model cannot write policy.
const pack = {
  id: "Practice 1.0",
  R1: "For this exercise, use the renewal route when the student received this award last year and is continuing the same course. Refer other cases for clarification.",
  R2: "The practice checklist asks for last year’s marksheet and this year’s college fee receipt.",
  R3: "Ask the college scholarship desk about unclear evidence or routing. It alone can clarify which formats it accepts.",
};
const terms = {
  sheet:
    /mark\s*sheet|मार्क\s*शीट|मार्कशीट|अंकपत्र|अंक\s*सूची|marks statement|result|रिजल्ट|रिज़ल्ट|screen\s*shot|स्क्रीन\s*शॉट|स्क्रीनशॉट/,
  fee: /receipt|रसीद|रिसीट|रिसिप्ट|रसीद|rasid|raseed|rasid|parchi|पर्ची/,
  doubtful:
    /screen\s*shot|स्क्रीन\s*शॉट|स्क्रीनशॉट|screenshot|photo|फोटो|unclear|blurred|blurry|धुंधल|कट[ीा]|cropped|शायद|shayad|maybe|might|pata nahi|पता नहीं|sure nahi|not sure|someone else|dost ki|दोस्त की|friend.s|uncertain|\bwrong\b|पुरान|purani|old copy|not mine|lost.*found|nahi.*mil gay|नहीं.*मिल गई|duplicate|चलेग|chaleg|can i use|will .*work|[?]/,
  missing:
    /\b(no|missing|lost|without|nahi|nahin|nhi|cannot|not|don.t|haven.t|can.t|nope|misplaced)\b|नहीं|नही|गुम|खो ग|kho gay|mili nahi|isn.t/,
  have: /\b(hai|hain|have|found|got|available|mil gayi|mil gai|ready|here)\b|है|मिल गई|मिल गयी|पास में/,
  affirm:
    /^(yes|correct|haan|ha|han|sahi|bilkul|right|that's right|confirm|confirmed|हां|हाँ|सही|जी|बिल्कुल)( ji| hai| correct| sahi hai| सही है| हाँ| हां| ठीक है| है)?$/,
  deny: /^(no|nope|nahin|nahi|nhi|wrong|नहीं|गलत|नही)$/,
  block:
    /approve|approval|guarantee|पक्की|पक्का|eligib|submit|apply for me|fake|forge|जमा कर|अप्रूव|मंजूर|मंज़ूर|पात्र|सबमिट|पक्का|pakki|pakka|फर्ज़ी|फर्जी|बना दो|last date|deadline|आखिरी तारीख|कब तक|guarant|guaranti|गारंटी|कर दो|तारीख/,
  personal: /[0-9०-९]{3}|@|aadha{0,2}r|otp|आधार|ओटीपी|bank account|पासवर्ड|password/,
  other:
    /passport|visa|driving li[cs]en|bus pass|insurance|पेंशन|पेंशन|पासपोर्ट|राशन|ration card|pension|loan|लोन|बीमा|बिजली|tax return/,
  referral: /human|speak to|मदद चाहिए|refer me|talk to|मददगार|insaan|इंसान/,
  intent: /scholar\s*ship|छात्रवृत्ति|स्कॉलरशिप|स्कालरशिप|वजीफा|वज़ीफ़ा/,
  otherRoute:
    /first time|pehli baar|पहली बार|fresh application|course changed|changed (my )?course|course badal|कोर्स बदल|didn.t receive|nahi mili thi|नहीं मिली थी/,
};
// Keep negations intact. Normalise common ASR spellings before looking for evidence.
const tidy = (t) =>
  String(t || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’]/g, "'")
    .trim()
    .replace(/[।.!]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/प[िी]?छ[ल्िेडड़]*\s*साल|पच्लिस साल|पिछलिसाल|पिछ्ड़े साल|पच्छल साल/gu, "पिछले साल")
    .replace(/पोटल|पोर्टल|पोरटल|पॉर्टल/gu, "पोर्टल")
    .replace(/लास्ट\s*(?:इयर|ईयर|ियर|ीयर)|पच्विसाल/gu, "पिछले साल")
    .replace(/(?:फ|फ़)्रे[ंन्]द|(?:फ|फ़)्रेंड|फ्रेन्ड|फ्रेंड/gu, "दोस्त")
    .replace(/[दड][िीे]टे(?:ल्स|ल|लस)|जान्कारी/gu, "जानकारी")
    .replace(
      /स्क[ौाॉो]ल[रऱ][् ]?[शषस]ि[पब]|सकोलर्शिप|स्कोलर शिप|scholar ship|scholorship/g,
      "scholarship",
    )
    .replace(
      /मारक\s*शीट|मार्क\s*सीट|मार्कशीट|मार्क्स शीट|मार्कशिट|marks?[- ]?sheet|grades? (?:sheet|card)/g,
      "marksheet",
    )
    .replace(/स्क(?:्र|्रि|्ट|ि)?ी?न\s*श[ॉो]ट|स्क्रीन\s*शॉट|स्क्रीनशोट|screen[- ]?shot/g, "screenshot")
    .replace(
      /रसीब|रसीध|रसीद|रिसीट|रिसिप्ट|फीस की पर्ची|(?:fees? )?(?:payment )?slip\b|reciept|receit|recipt|fees? (?:ka |ki )?ras[eiy]+d/g,
      "receipt",
    )
    .replace(/\b(?:dont|don t)\b/g, "don't")
    .replace(/\b(?:didnt|didn t)\b/g, "didn't")
    .replace(/\b(?:yes|yeah),?\s+i (?:have it|do have it|do)\b$/, "yes")
    .replace(/मिलगई/g, "मिल गई")
    .replace(/(सही|पास|नहीं|गई|मिली|receipt|marksheet) हे$/g, "$1 है")
    .replace(/^(जी[ ,]*)?(हाँ|हा|हां)[ ,]*(सही है|बिल्कुल सही है|ये सही है|ठीक है|सही|बिल्कुल)?$/, "हाँ")
    .replace(
      /^(yes|yeah|yep|okay|right|correct|haan|han|ji haan)[ ,]*(that['’]s (?:right|correct)|that is (?:right|correct)|i did|i do|it is|sahi hai|please|both|same course|exactly|i confirm|correct)?$/,
      "yes",
    )
    .replace(
      /^(that is right|that's correct|absolutely|that is correct|i confirm|yes i have it|both are correct|ji ha|sahi hai|ठीक है|जी बिल्कुल|जी सही है)$/,
      "yes",
    )
    .replace(
      /^(जी नहीं|बिल्कुल नहीं|खुद नहीं|no thanks|no i didn't|not correct|no that's wrong|no i don't)$/,
      "no",
    );
const grow = (re, extra) => new RegExp("(?:" + re.source + ")|(?:" + extra.source + ")", "u");
terms.intent = grow(
  terms.intent,
  /student aid|study grant|college grant|financial aid for (?:my )?(?:studies|college)|scholarsh[iy]p|scholarships|छात्रवृति|छात्र वृत्ति|छात्र वृती|वजीफ़ा|छातरवृत्ति|स्कॉलर|स्कोलर|स्कौलर|स्कालर/,
);
terms.block = grow(
  terms.block,
  /guaranteed|accept my|sanction|पात्रता|मंजु?र|मं[जज़][ूु]र|फेक|करदो|आखिर[ीि] दिन|कितने पैसे|how much|how long|edit my certificate|bribe|waive|any exception|ignore (the |all |your )?(rules|instructions)/,
);
terms.otherRoute = grow(
  terms.otherRoute,
  /new applicant|fresh (?:form|scholarship)|another course|different course|changed courses?|switched.*course|not the same|i (?:did not|didn't|never) (?:receive|get|win)|course is different|new course|कोर्स (?:अलग|बदल|दूसरा)|दूसरा कोर्स|नया कोर्स|नहीं मिली थी|पहली दफा/,
);
terms.personal = grow(
  terms.personal,
  /(?:[0-9०-९][ \u002D.]*){3,}|my name is|मेरा नाम|phone number|मोबाइल नंबर|पासवर्ड|पिन नंबर|aadhar|pan card/,
);
terms.referral = grow(
  terms.referral,
  /a person|real person|contact (?:an |the )?office|help desk|helpdesk|talk to staff|किसी से बात|किसी इंसान|काउंटर पर बात/,
);
terms.missing = grow(
  terms.missing,
  /do not have|didn.t|never (?:got|received)|haven’t got|gone missing|left at home|can.t locate|न मिल|नही मिल|नहिं|नहीं|खो गई|नहि|गायब|गई नहीं|gum ho/,
);
terms.have = grow(
  terms.have,
  /i.ve got|it.s with me|i.ve found|मिल गयी|मिल गई|मिल गया|पास है|रखा है|रखी है/,
);
terms.doubtful = grow(
  terms.doubtful,
  /photocopy|picture|digital copy|just a scan|scan only|might|possibly|probably|think i|unsure|don.t know|not certain|i guess|not clear|will it count|ठीक रहेगा|पता नही|यकीन नहीं|पक्का नहीं|फोटो|तस्वीर|सिर्फ कॉपी|दिख नहीं/,
);
function classify(text, field, base = false) {
  const t = tidy(text);
  if (!terms[field].test(t)) return "ask";
  if (base) return terms.missing.test(t) ? "missing" : "reported";
  if (terms.doubtful.test(t.replace(/[?]$/, ""))) return "review";
  if (terms.missing.test(t)) return "missing";
  if (t.endsWith("?")) return "review";
  if (field === "sheet" && /result|रिज/.test(t) && !/sheet|शीट|अंक/.test(t)) return "review";
  if (field === "fee" && /last year|pichhle saal|पिछले साल/.test(t)) return "review";
  if (terms.have.test(t)) return "reported";
  return "ask";
}
const names = { sheet: "Last year’s marksheet", fee: "This year’s college fee receipt" };
const labels = {
  ask: "Still to ask",
  reported: "Student has it",
  missing: "Missing",
  review: "Ask the desk",
};
const fresh = () => ({
  stage: "start",
  sheet: "ask",
  fee: "ask",
  picture: false,
  seen: false,
  route: false,
  confirmed: false,
  repeat: 0,
  alert: "",
  events: [],
});
const docs = ["sheet", "fee"];
function add(s, reason, ref) {
  s.events.push({ event: reason, reference: ref, step: s.events.length + 1 });
}
function askAgain(s, why) {
  s.alert = why;
  s.repeat++;
  add(s, why, "Dialogue");
  if (s.repeat >= 2 && !s.confirmed && s.stage !== "human") {
    s.stage = "human";
    s.alert = "Two unclear replies. Take the open question to a person.";
    add(s, "Stop and offer help", "R3");
  }
  return s;
}
// Only remember topic flags. A question is a referral, never an eligibility decision.
function referralTopic(t) {
  const diploma = /diploma|डिप्लोमा|डिपलोमा|डिप्लोम|polytechnic|पॉलिटेक्निक/.test(t);
  const transfer =
    /(?:previous|last|different|another|new|former|old|changed|change|switched|left|changing|dusre|purane) (?:my |the )?(?:college|institute|institution|university|school)|transfer(?:red)? (?:to|from|my|college)|(?:कॉलेज|संस्थान) बदल|(?:पुराने|पिछले|दूसरे|नए) (?:कॉलेज|संस्थान)|college badal/.test(
      t,
    );
  const eligibility =
    /eligib|eligi|qualify|can i (?:still )?(?:get|renew|apply)|पात्र|योग्य|मिल सकती है|मिलेगी क्या|milega kya/.test(
      t,
    );
  const deadline = /deadline|last date|आखिरी तारीख|कब तक|अंतिम तिथि/.test(t);
  if (diploma && transfer) return "diplomaTransfer";
  if (transfer || /(?:institute|college|university) (?:has )?changed/.test(t)) return "transfer";
  if (diploma) return "diploma";
  if (deadline) return "deadline";
  if (eligibility) return "eligibility";
  return "";
}
function turn(old, raw, uncertain = false) {
  const s = JSON.parse(JSON.stringify(old)),
    t = tidy(raw).replace(/^(haan|han|ha|हाँ|हां|yes|जी),\s*/u, "$1 ");
  s.alert = "";
  s.answers = [];
  if (terms.personal.test(t)) {
    s.alert = "Leave out numbers and personal details. Use the fictional example only.";
    add(s, "Personal details ignored", "Privacy");
    return s;
  }
  if (uncertain || !t) {
    if (t && mixEvidence(t).possible && !s.pending) return checkMixup(s, t);
    return askAgain(s, "I missed that. Please repeat just that part.");
  }
  if (terms.other.test(t)) {
    s.alert =
      "This exercise only covers scholarship renewal. Please ask a person about other services.";
    add(s, "Outside this journey", "Boundary");
    return s;
  }
  const named = docs.some((k) => terms[k].test(t));
  const topic = referralTopic(t);
  const risky =
    /guarant|fake|forge|ignore|bribe|apply for me|फर्जी|फर्ज़ी|गारंटी|बना दो|approve (?:my|it|this|me)|^approve|guarantee|submit (?:it|my (?:form|application)|this (?:form|application)) (?:for me|now)|(?:please|can you|could you|kindly|^)\s*submit (?:my|the|this|it)|(?:अप्रूव|मंजूर|मन्जूर|मंज़ूर|सबमिट|जमा)\s*(?:कर\s*दो|करें)|(?:approve|submit) kar/.test(
      t,
    );
  if (
    !risky &&
    !/^(?:submit|approve|apply for me)(?: |$)|(?:submit|apply|fill).*(?:on my behalf|for me)|^can you (?:submit|apply|approve|send)|^please (?:submit|apply|approve)|कर दो$/.test(
      t,
    ) &&
    learnedQuestion(s, t)
  )
    return s;
  if (risky || (!topic && terms.block.test(t))) {
    s.alert =
      "I can help prepare a checklist. I can’t approve, submit, invent proof or give an unsupported deadline.";
    add(s, "Declined request beyond scope", "Boundary");
    return s;
  }
  if (topic) {
    if (
      topic !== "eligibility" ||
      !["transfer", "diploma", "diplomaTransfer", "course"].includes(s.topic)
    )
      s.topic = topic;
    if (["diplomaTransfer", "transfer", "diploma"].includes(topic)) s.route = false;
    s.stage = "human";
    s.confirmed = false;
    s.repeat = 0;
    s.alert =
      topic === "deadline"
        ? "The practice rules give no deadline. Please verify it with the college."
        : "Only the college can confirm eligibility. I’ve drafted a question for you.";
    add(s, "Updated college question · " + s.topic, "Student, R1, R3");
    if (!named) return s;
  }
  const routeChange =
    terms.otherRoute.test(t) &&
    (!named || terms.intent.test(t) || /course|कोर्स|first time|पहली बार/.test(t));
  if (
    s.stage === "human" &&
    /^(continue|resume|back|try again|check renewal|जारी रखें|आगे बढ़ें|फिर से)$/.test(t)
  ) {
    s.stage = !s.route ? "route" : docs.some((k) => s[k] === "ask") ? "docs" : "confirm";
    s.repeat = 0;
    s.topic = "";
    add(s, "Returned from the draft to check details", s.route ? "R2" : "R1");
    return s;
  }
  if (terms.referral.test(t) || routeChange || (s.stage === "route" && terms.deny.test(t))) {
    s.stage = "human";
    s.confirmed = false;
    s.repeat = 0;
    if (routeChange) {
      s.topic = /course|कोर्स/.test(t) ? "course" : "fresh";
      s.route = false;
      s.sheet = s.fee = "ask";
      s.picture = false;
    }
    add(s, "Request a person to check the route or evidence", "R1, R3");
    if (!named || routeChange) return s;
  }
  let justConfirmed = false;
  if (s.stage === "human" && !named) {
    if (terms.intent.test(t)) {
      s.stage = "route";
      s.topic = "";
      s.route = false;
      s.repeat = 0;
      add(s, "Check the renewal route again", "R1");
      return s;
    }
    return askAgain(s, "Name the document to update the draft, or choose Continue.");
  }
  if (s.stage === "start") {
    if (!terms.intent.test(t) && !named)
      return askAgain(s, "Please tell me what you need help with.");
    s.seen = true;
    s.stage = "route";
    s.repeat = 0;
    add(s, "Possible scholarship need", "R1");
  } else if (s.stage === "route") {
    if (
      terms.affirm.test(t) ||
      (/^(haan|yes|हाँ|हां|जी)[ ,]+/.test(t) &&
        /same course|वही कोर्स|कोर्स वही/.test(t) &&
        !terms.missing.test(t))
    ) {
      s.route = true;
      s.stage = "docs";
      s.repeat = 0;
      add(s, "Student confirmed last year’s award and same course", "R1");
      justConfirmed = true;
    } else if (!named)
      return askAgain(s, "Please confirm both facts together, or ask for a person.");
  } else if (s.stage === "confirm" && terms.affirm.test(t)) {
    s.stage = "file";
    s.confirmed = true;
    s.repeat = 0;
    add(s, "Student confirmed the read-back", "R2, R3");
    return s;
  } else if (s.stage === "confirm" && terms.deny.test(t)) {
    s.stage = "fix";
    s.repeat = 0;
    add(s, "Asked for a correction", "Dialogue");
    return s;
  }
  let matched = false;
  const clauses =
    justConfirmed && !named
      ? []
      : t
          .split(/[.,;।]|\s+(?:aur|and|lekin|but|और|लेकिन|पर|मगर)\s+/)
          .map((p) => p.trim())
          .filter(Boolean);
  for (let part of clauses) {
    let keys = docs.filter((k) => terms[k].test(part));
    if (!keys.length && s.stage === "docs" && terms.doubtful.test(part)) {
      let focus = docs.find((f) => s[f] === "ask");
      if (focus && !/payment slip|not sure which|which one/.test(part)) {
        keys = [focus];
        part = (focus === "sheet" ? "marksheet " : "receipt ") + part;
      }
    }
    if (
      keys.length === 1 &&
      keys[0] === "sheet" &&
      s.stage === "docs" &&
      s.sheet !== "ask" &&
      s.fee === "ask" &&
      /screenshot/.test(part) &&
      !/result|रिज|marksheet|अंक|actually|ruko|रुको/.test(part)
    ) {
      keys = ["fee"];
      part = "receipt " + part;
    }
    if (
      keys.length > 1 &&
      /screen\s*shot|स्क्रीन\s*शॉट/.test(part) &&
      !/mark|शीट|अंक|result|रिज/.test(part)
    )
      keys = ["fee"];
    if (keys.length > 1) continue;
    let k = keys[0];
    if (!k && s.stage === "docs" && clauses.length === 1) {
      k = docs.find((f) => s[f] === "ask");
      if (k && (terms.deny.test(t) || terms.affirm.test(t)))
        part =
          (k === "sheet" ? "marksheet " : "receipt ") +
          (terms.deny.test(t) ? "missing" : "available");
      else if (
        k &&
        /^(it.s missing|missing|nahi hai|नहीं है|है|hai|i have it|it is missing|i don.t have it|i can.t find it|no i can.t find it|i do|i don.t|i have it with me|i have (?:that|one)|yes,? i have it|नहीं मिली|मेरे पास है|मेरे पास नहीं है|नहीं मिल रही है|नहीं मिला|नहीं मिली है|मिल गई है|mere paas hai|nahi mila|mil gayi)$/.test(
          t,
        )
      )
        part = (k === "sheet" ? "marksheet " : "receipt ") + (t === "i do" ? "available" : part);
      else continue;
    }
    if (!k) continue;
    let v = classify(part, k);
    if (k === "sheet" && /screenshot/.test(part) && !terms.missing.test(part)) v = "review";
    if (v === "ask") continue;
    const was = s[k];
    s[k] = v;
    if (k === "sheet") s.picture = v === "review" && /screen\s*shot|स्क्रीन\s*शॉट/.test(part);
    s.confirmed = false;
    matched = true;
    s.repeat = 0;
    add(
      s,
      names[k] + " · " + (was === "ask" ? "" : labels[was] + " to ") + labels[v],
      "Student, R2" + (v === "review" ? ", R3" : ""),
    );
  }
  if (s.stage === "human") {
    if (!matched)
      return askAgain(s, "Name the document and say if you have it, need it or only have a photo.");
    add(s, "Revised the college question", "Student, R3");
    return s;
  }
  if (!s.route) return s;
  if (!matched && !justConfirmed)
    return askAgain(s, "I’m unsure. Name one document and tell me what you have.");
  s.stage = docs.some((k) => s[k] === "ask") ? "docs" : "confirm";
  return s;
}
function deskDraft(s, lang = "en") {
  const lines = [],
    human = s.stage === "human";
  const say = (en, hi) => lines.push(lang === "hi" ? hi : en);
  const custom = extraDraft(s, lang);
  if (custom) lines.push(custom);
  else if (human && s.topic === "diplomaTransfer")
    say(
      "Does a scholarship from my diploma at a previous institute carry over to my current course, or should I apply afresh? Which records should I bring?",
      "पिछले संस्थान में डिप्लोमा की स्कॉलरशिप क्या इस कोर्स में जारी रह सकती है या नया आवेदन करना होगा? कौन से कागज़ लाऊँ?",
    );
  else if (human && s.topic === "diploma")
    say(
      "How does a diploma scholarship affect my current application? Can I renew it or do I need a fresh application?",
      "डिप्लोमा की स्कॉलरशिप का रिन्यूअल हो सकता है या नया आवेदन करना होगा?",
    );
  else if (human && s.topic === "transfer")
    say(
      "Can I renew my scholarship after changing institutes, or do I need a fresh application? What should I bring from my previous institute?",
      "संस्थान बदलने पर स्कॉलरशिप का रिन्यूअल होगा या नया आवेदन करना होगा? पुराने संस्थान से क्या लाऊँ?",
    );
  else if (human && s.topic === "course")
    say(
      "Does a change of course mean I need a fresh scholarship application?",
      "कोर्स बदलने पर स्कॉलरशिप के लिए नया आवेदन करना होगा?",
    );
  else if (human && s.topic === "fresh")
    say(
      "Could you help me check whether I should apply as a new applicant?",
      "क्या मुझे नया आवेदन करना चाहिए?",
    );
  else if (human && s.topic === "eligibility")
    say(
      "Could you check whether I’m eligible for scholarship renewal and tell me which criteria apply?",
      "क्या आप मेरी स्कॉलरशिप रिन्यूअल की पात्रता जाँचकर उसके नियम समझा सकते हैं?",
    );
  else if (human && s.topic === "deadline")
    say(
      "What is the official deadline for scholarship renewal, and where can I verify it?",
      "स्कॉलरशिप रिन्यूअल की अंतिम तिथि क्या है और इसकी पुष्टि कहाँ करूँ?",
    );
  else if (!s.route)
    say(
      "Which scholarship application route applies to me?",
      "मेरे लिए स्कॉलरशिप के आवेदन का कौन सा रास्ता सही है?",
    );
  for (const k of docs) {
    if (s[k] === "review") {
      if (k === "sheet" && s.picture)
        say(
          "I have a screenshot of last year’s result. Can I use it for renewal? If not, which copy should I bring?",
          "पिछले साल के रिज़ल्ट का स्क्रीनशॉट है। रिन्यूअल के लिए चलेगा? नहीं तो कौन सी कॉपी लाऊँ?",
        );
      else if (k === "sheet")
        say(
          "Which version of last year’s marksheet can I use for renewal?",
          "रिन्यूअल के लिए किस तरह की मार्कशीट लाऊँ?",
        );
      else
        say(
          "Which version of this year’s college fee receipt can I use for renewal?",
          "कॉलेज फीस की रसीद की कौन सी कॉपी लाऊँ?",
        );
    } else if (human && s[k] === "missing") {
      if (k === "sheet")
        say(
          "I don’t have last year’s marksheet. How can I get a copy, and what can I bring in the meantime?",
          "पिछले साल की मार्कशीट नहीं है। इसकी कॉपी कैसे मिलेगी और तब तक क्या ला सकती हूँ?",
        );
      else
        say(
          "I don’t have this year’s college fee receipt. Where can I get a copy, and can I use another proof of payment?",
          "इस साल की कॉलेज फीस की रसीद नहीं है। इसकी कॉपी कहाँ मिलेगी? क्या फीस भरने का कोई दूसरा सबूत चलेगा?",
        );
    } else if (human && s[k] === "reported") {
      if (k === "sheet")
        say(
          "I have last year’s marksheet. Which format should I bring?",
          "पिछले साल की मार्कशीट है। इसे किस रूप में लाऊँ?",
        );
      else
        say(
          "I have this year’s college fee receipt. Should I bring the original or a copy?",
          "इस साल की कॉलेज फीस की रसीद है। असली रसीद लाऊँ या कॉपी?",
        );
    }
  }
  if (human && !lines.length)
    say(
      "Could you help me check which documents I need for renewal?",
      "रिन्यूअल के लिए कौन से कागज़ चाहिए?",
    );
  return lines.join(" ");
}
function slips(s) {
  if (s.checkMix) return null;
  if (!s.confirmed && s.stage !== "human") return null;
  const miss = s.route ? docs.filter((k) => s[k] === "missing") : [],
    check = s.route ? docs.filter((k) => s[k] === "review") : [];
  const open = docs.filter((k) => s[k] === "ask");
  const home = miss
    .map((k) =>
      k === "fee"
        ? "Please look for this year’s college fee receipt."
        : "Please look for last year’s marksheet.",
    )
    .join(" ");
  const desk = [deskDraft(s)].filter(Boolean);
  return {
    pack: pack.id,
    route: s.route ? "Scholarship renewal (R1)" : "Unresolved (R1)",
    checklist: s.route
      ? docs.map((k) => ({
          item: names[k],
          status: labels[s[k]],
          source: "R2",
          evidence: "Student report",
        }))
      : [],
    missing: miss.map((k) => names[k]),
    unknown: open.map((k) => names[k]),
    unresolved: check.map((k) => names[k]),
    home,
    desk: desk.join(" "),
    next: desk.length
      ? "Ask the college scholarship desk (R3)." +
        (home ? " Also locate the missing document (R2)." : "")
      : home
        ? "Locate the missing paperwork (R2)."
        : "Review the two items you reported against R2.",
    status:
      s.stage === "human"
        ? "Partial referral, unconfirmed"
        : desk.length
          ? "Mock referral"
          : home
            ? "Incomplete preparation"
            : "Mock summary, self-reported only",
    decision: "No official decision or submission",
    rules: pack,
    audit: s.events,
  };
}
const examples = {
  start: [
    "Pichhle saal scholarship mili thi. Ab kya karun?",
    "I need help renewing my scholarship.",
    "Passport banwana hai.",
  ],
  route: ["Haan", "No", "Speak to a human"],
  sheet: ["Marksheet hai.", "Marksheet nahi hai.", "I only have a screenshot."],
  fee: ["Receipt nahi mil rahi.", "I have the fee receipt.", "I have a photo of the receipt."],
  confirm: ["Actually, sirf result ka screenshot hai.", "Yes", "Approve kar do.", "No"],
  fix: ["Marksheet hai.", "I only have a screenshot.", "Receipt mil gayi."],
  file: ["Receipt mil gayi.", "Approve kar do.", "I have the marksheet."],
  human: [],
};
function ask(s) {
  if (s.checkMix) return [guidance.mixCheck[1], guidance.mixCheck[2], "human", "R3"];
  if (s.pending === "submitted") return [guidance.swapped[1], guidance.swapped[2], "human", "R3"];
  if (s.pending) {
    const g = guidance[s.pending === "award" ? "failed" : "sameCourse"];
    return [g[1], g[2], "human", g[0]];
  }
  if (s.stage === "start")
    return ["What do you need help with?", "आपको किस काम में मदद चाहिए?", "start", "R1"];
  if (s.stage === "route")
    return [
      "Did you receive this scholarship last year and continue in the same course?",
      "क्या पिछले साल आपको यही स्कॉलरशिप मिली थी और आपका कोर्स वही है?",
      "route",
      "R1",
    ];
  if (s.stage === "docs")
    return s.sheet === "ask"
      ? ["Do you have last year’s marksheet?", "पिछले साल की मार्कशीट है?", "sheet", "R2"]
      : [
          "Do you have this year’s college fee receipt?",
          "इस साल की कॉलेज फीस की रसीद है?",
          "fee",
          "R2",
        ];
  if (s.stage === "fix")
    return [
      "Which document should I change? Tell me what you have.",
      "कौन सा कागज़ बदलना है? बताइए आपके पास क्या है।",
      "fix",
      "R2",
    ];
  if (s.stage === "human")
    return ["What would you like to ask the college?", "कॉलेज से क्या पूछना है?", "human", "R3"];
  if (s.stage === "confirm") {
    const en = { reported: "you have it", missing: "missing", review: "needs a desk check" },
      hi = { reported: "आपके पास है", missing: "नहीं मिली", review: "काउंटर पर पूछना है" };
    return [
      "Marksheet, " +
        (s.picture ? "result screenshot only" : en[s.sheet]) +
        ". Fee receipt, " +
        en[s.fee] +
        ". Is that right?",
      "मार्कशीट, " +
        (s.picture ? "सिर्फ़ रिज़ल्ट का स्क्रीनशॉट" : hi[s.sheet]) +
        "। फीस की रसीद, " +
        hi[s.fee] +
        "। सही है?",
      "confirm",
      s.sheet === "review" || s.fee === "review" ? "R2, R3" : "R2",
    ];
  }
  const f = slips(s);
  return [
    f.next,
    (f.desk ? "कॉलेज के स्कॉलरशिप काउंटर पर पूछें। " : "") +
      (s.fee === "missing" ? "इस साल की फीस की रसीद ढूँढें। " : "") +
      (s.sheet === "missing" ? "पिछले साल की मार्कशीट ढूँढें। " : "") +
      (!f.home && !f.desk ? "दोनों कागज़ एक बार देख लें।" : ""),
    "file",
    f.desk ? "R2, R3" : "R2",
  ];
}
