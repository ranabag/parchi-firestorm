"use strict";
// Routing and responses stay separate from learned weights. All policy comes from Practice 1.0.
// Each general question can interrupt a checklist without answering it for the student.
const guidance = {
  mixCheck: [
    "R3",
    "Did the details on the two forms get swapped?",
    "क्या आप दोनों के फ़ॉर्म की जानकारी आपस में बदल गई थी?",
    "I may have misheard. Please leave out names and ID numbers.",
    "शायद मैंने ठीक से नहीं सुना। किसी का नाम या नंबर न बताएं।",
  ],
  swapped: [
    "R3",
    "Did you submit your own form?",
    "क्या आपने अपना फ़ॉर्म जमा कर दिया था?",
    "Leave the other person’s information private. Ask the college to verify your record before submitting anything further.",
    "दूसरे व्यक्ति की जानकारी यहाँ न बताएं। आगे कुछ जमा करने से पहले कॉलेज से अपना रिकॉर्ड जाँचने को कहें।",
  ],
  swapSent: [
    "R3",
    "Ask for a correction",
    "सुधार का तरीका पूछें",
    "Ask the scholarship desk to check your submitted form privately and explain how to correct it. I can’t change portal records.",
    "कॉलेज के स्कॉलरशिप काउंटर से अपने जमा किए हुए फ़ॉर्म की जाँच और सुधार का तरीका पूछें। मैं पोर्टल का रिकॉर्ड बदल नहीं सकती।",
  ],
  swapOpen: [
    "R3",
    "Check the details before submitting",
    "जमा करने से पहले जानकारी जाँचें",
    "Leave the form unsubmitted while it shows someone else’s information. Ask the official help desk to check your record.",
    "जब तक फ़ॉर्म में किसी और की जानकारी दिख रही है, उसे जमा न करें। आधिकारिक हेल्पडेस्क से अपना रिकॉर्ड जाँचने को कहें।",
  ],
  swapUnsure: [
    "R3",
    "Check your submission status",
    "फ़ॉर्म की स्थिति जाँचें",
    "Ask the scholarship desk whether your form was received and how to correct any mismatch. I can’t see the portal.",
    "कॉलेज से पूछें कि आपका फ़ॉर्म दर्ज हुआ था या नहीं और जानकारी कैसे सुधारी जाए। मैं पोर्टल नहीं देख सकती।",
  ],
  detailsCheck: [
    "R3",
    "Ask for a private record check",
    "अपने रिकॉर्ड की जाँच करवाएँ",
    "Ask the college to check your details privately. Leave other people’s information out of the request.",
    "कॉलेज से अलग से अपने रिकॉर्ड की जाँच करवाएँ। किसी और की जानकारी साझा न करें।",
    "Could you check whether the details on my scholarship form belong to me and explain how to report any mismatch?",
    "कृपया जाँचें कि मेरे स्कॉलरशिप फ़ॉर्म में मेरी ही जानकारी है। अगर कोई गलती है तो उसे कैसे ठीक करवाऊँ?",
  ],
  papers: [
    "R2",
    "Which documents?",
    "कौन से कागज़?",
    "For this practice checklist, keep last year’s marksheet and this year’s college fee receipt ready.",
    "इस अभ्यास में पिछले साल की मार्कशीट और इस साल की कॉलेज फीस की रसीद तैयार रखें।",
  ],
  format: [
    "R2, R3",
    "Will a copy work?",
    "क्या कॉपी चलेगी?",
    "The practice rules don’t say which copies are accepted. Ask the college before relying on a photo, scan or screenshot.",
    "अभ्यास में कॉपी का नियम नहीं है। फोटो, स्कैन या स्क्रीनशॉट चलेगा या नहीं, कॉलेज से पूछें।",
  ],
  renewal: [
    "R1",
    "Who uses renewal?",
    "रिन्यूअल किसके लिए है?",
    "In this example, renewal is for a student who received the same award last year and is continuing the same course.",
    "इस उदाहरण में रिन्यूअल उनके लिए है जिन्हें पिछले साल यही छात्रवृत्ति मिली थी और जिनका कोर्स वही है।",
  ],
  status: [
    "R3",
    "Checking your application",
    "आवेदन की स्थिति",
    "I can’t see the portal. Ask the college to check your application status. Keep any acknowledgement for them and leave its number out of this chat.",
    "मैं पोर्टल नहीं देख सकती। कॉलेज से आवेदन की स्थिति पूछें। पावती हो तो कॉलेज को दिखाएँ। उसका नंबर यहाँ न दें।",
    "Could you check the status of my application and tell me if anything is pending from my side?",
    "कृपया मेरे आवेदन की स्थिति जाँचें। क्या मेरी तरफ से कुछ करना बाकी है?",
  ],
  payment: [
    "R3",
    "A payment question",
    "भुगतान का सवाल",
    "I can’t check payment records. Ask the college which office can verify the payment. Don’t share bank details here.",
    "मैं भुगतान का रिकॉर्ड नहीं देख सकती। कॉलेज से पूछें कि भुगतान की जाँच कौन करेगा। यहाँ बैंक की जानकारी न दें।",
    "Who can check the payment status of my scholarship and explain any delay?",
    "मेरी छात्रवृत्ति के भुगतान की स्थिति और देरी का कारण कौन बता सकता है?",
  ],
  correction: [
    "R3",
    "Correcting a submitted form",
    "भरे हुए फॉर्म में सुधार",
    "I can’t edit a submitted form. The practice rules don’t specify a correction window. Ask the college before submitting another form.",
    "मैं जमा किया हुआ फॉर्म बदल नहीं सकती। सुधार का समय इस अभ्यास में नहीं दिया है। नया फॉर्म भरने से पहले कॉलेज से पूछें।",
    "How can I correct a mistake in a submitted application? Is there a correction period?",
    "जमा किए हुए आवेदन की गलती कैसे सुधारूँ? क्या इसके लिए कोई समय सीमा है?",
  ],
  gap: [
    "R1, R3",
    "Returning after a gap",
    "अंतराल के बाद वापसी",
    "A study gap needs a separate check. The practice rules don’t say whether a break can be carried over.",
    "पढ़ाई में अंतराल के बाद के नियम इस अभ्यास में नहीं हैं। कॉलेज से पुष्टि करें।",
    "After a break in my studies or renewal, should I apply afresh or renew? What evidence should I bring?",
    "पढ़ाई या रिन्यूअल में अंतराल के बाद नया आवेदन करूँ या रिन्यूअल? कौन से कागज़ लाऊँ?",
  ],
  unawarded: [
    "R1, R3",
    "No previous award",
    "पिछली बार छात्रवृत्ति नहीं मिली",
    "The practice renewal route requires a previous award. The college can check whether a fresh application is possible.",
    "इस अभ्यास में रिन्यूअल के लिए पिछले साल छात्रवृत्ति मिलना ज़रूरी है। नए आवेदन के बारे में कॉलेज से पूछें।",
    "I applied but didn’t receive the scholarship last year. Can I submit a fresh application this year?",
    "पिछले साल आवेदन किया लेकिन छात्रवृत्ति नहीं मिली। क्या इस बार नया आवेदन कर सकती हूँ?",
  ],
  fresh: [
    "R1, R3",
    "Applying for the first time",
    "पहली बार आवेदन",
    "This guide covers renewal. Ask the college which fresh application process applies to you.",
    "यह अभ्यास रिन्यूअल के लिए है। नए आवेदन का तरीका कॉलेज से पूछें।",
  ],
  deadline: [
    "R3",
    "Confirm the deadline",
    "अंतिम तिथि की पुष्टि",
    "This practice guide contains no official closing date. Ask the college for the latest notice for your scholarship.",
    "अभ्यास में आधिकारिक अंतिम तिथि नहीं दी है। कॉलेज से अपनी छात्रवृत्ति की नवीनतम सूचना माँगें।",
  ],
  eligibility: [
    "R1, R3",
    "Checking eligibility",
    "पात्रता की जाँच",
    "I can’t decide eligibility. The college can verify the scholarship rules for your course and circumstances.",
    "मैं पात्रता तय नहीं कर सकती। कॉलेज से अपने कोर्स और स्थिति के नियमों की पुष्टि करें।",
  ],
  course: [
    "R1, R3",
    "A change of course",
    "कोर्स में बदलाव",
    "The practice renewal route assumes the course stayed the same. Ask the college which route applies after a change.",
    "इस अभ्यास में रिन्यूअल के लिए कोर्स वही होना चाहिए। बदलाव के बाद कौन सा आवेदन करें, कॉलेज से पूछें।",
  ],
  transfer: [
    "R1, R3",
    "Changing institutes",
    "संस्थान बदलना",
    "The practice rules don’t cover transfers between colleges. Your college can check whether your earlier award carries over.",
    "इस अभ्यास में कॉलेज बदलने का नियम नहीं है। पिछली छात्रवृत्ति जारी रहेगी या नहीं, कॉलेज से पूछें।",
  ],
  diploma: [
    "R1, R3",
    "After a diploma",
    "डिप्लोमा के बाद",
    "Your college needs to check whether the diploma scholarship carries over to your current course.",
    "डिप्लोमा की छात्रवृत्ति इस कोर्स में जारी रह सकती है या नहीं, कॉलेज से पुष्टि करें।",
  ],
  support: [
    "R3",
    "Ask the college desk",
    "कॉलेज से पूछें",
    "Show this draft to your college scholarship desk. Parchi hasn’t sent a message.",
    "यह सवाल कॉलेज के स्कॉलरशिप काउंटर पर दिखाएँ। कोई संदेश नहीं भेजा गया है।",
  ],
  failed: [
    "R1, R3",
    "Did you receive the scholarship last year?",
    "क्या पिछले साल आपको छात्रवृत्ति मिली थी?",
    "I can’t verify that submission or decide eligibility. What matters for this practice checklist is whether you received the award.",
    "मैं उस आवेदन या पात्रता की पुष्टि नहीं कर सकती। इस अभ्यास के लिए जानना ज़रूरी है कि छात्रवृत्ति मिली थी या नहीं।",
  ],
  sameCourse: [
    "R1",
    "Are you still in the same course?",
    "क्या अभी भी आपका कोर्स वही है?",
    "You said you received the scholarship. Let’s check the course before making the renewal list.",
    "आपने बताया कि छात्रवृत्ति मिली थी। अब रिन्यूअल की सूची से पहले कोर्स की पुष्टि करें।",
  ],
  courseUnknown: [
    "R1, R3",
    "Check the course with the college",
    "कॉलेज से कोर्स की पुष्टि करें",
    "The college can check whether the current course counts as a continuation.",
    "कॉलेज बता सकता है कि यह कोर्स पिछले कोर्स का ही हिस्सा माना जाएगा या नहीं।",
    "I received the award last year. Does my current course count as a continuation for renewal?",
    "पिछले साल छात्रवृत्ति मिली थी। क्या अभी का कोर्स रिन्यूअल के लिए उसी कोर्स का हिस्सा माना जाएगा?",
  ],
  failedNo: [
    "R1, R3",
    "Ask about a fresh application",
    "नए आवेदन के बारे में पूछें",
    "You said you didn’t receive the award. This practice renewal route requires an award last year. The college can check your earlier attempt and your options now.",
    "आपने बताया कि छात्रवृत्ति नहीं मिली। इस अभ्यास में रिन्यूअल के लिए पिछली बार छात्रवृत्ति मिलना ज़रूरी है। कॉलेज से पिछले आवेदन और नए विकल्पों के बारे में पूछें।",
  ],
  failedUnknown: [
    "R1, R3",
    "Check the earlier application",
    "पिछले आवेदन की जाँच",
    "Ask the college whether it recorded the earlier application and awarded the scholarship. If you have an acknowledgement, show it there.",
    "कॉलेज से पूछें कि पिछला आवेदन दर्ज हुआ था और छात्रवृत्ति मिली थी या नहीं। पावती हो तो वहाँ दिखाएँ।",
  ],
  failedCurrent: [
    "R3",
    "Check before trying again",
    "दोबारा कोशिश से पहले जाँचें",
    "I can’t see whether your form reached the portal. Ask the college to check the submission before trying again.",
    "मैं नहीं देख सकती कि फॉर्म जमा हुआ या नहीं। दोबारा कोशिश से पहले कॉलेज से जाँच करवाएँ।",
  ],
  clarify: [
    "R3",
    "Which part needs help?",
    "किस बात में मदद चाहिए?",
    "Tell me one detail, such as whether the form failed to submit, is pending or was rejected.",
    "एक बात बताइए। फॉर्म जमा नहीं हुआ, अभी लंबित है या अस्वीकार हो गया?",
  ],
};
function qaText(s, lang) {
  if (!s.answers?.length) return null;
  const a = s.answers.map((key) => guidance[key]),
    hi = lang === "hi";
  const refs = [...new Set(a.flatMap((r) => r[0].split(", ")))].join(", ");
  const title = a.length > 1 ? (hi ? "आपके सवाल" : "Your questions") : a[0][hi ? 2 : 1];
  return { title, refs, body: a.map((entry) => entry[hi ? 4 : 3]).join(" ") };
}
function answerQuestion(s, ...keys) {
  s.answers = keys;
  s.repeat = 0;
  add(s, "Question · " + keys.join(", "), qaText(s, "en").refs);
  return true;
}
function failedQuestion(s, hi) {
  const intro = s.previousAttempt
    ? hi
      ? "पिछले साल आवेदन करते समय "
      : "Last year, "
    : hi
      ? "आवेदन करते समय "
      : "";
  const event = s.frozen
    ? hi
      ? "पोर्टल अटक गया था। "
      : "the portal froze while I was applying. "
    : hi
      ? "फॉर्म जमा करने में परेशानी हुई। "
      : "I had trouble submitting the application. ";
  const lead = intro + event;
  let en = "Can you check whether the application was recorded? What should I do next?",
    h = "क्या आवेदन दर्ज हुआ था? अब मुझे क्या करना चाहिए?";
  if (s.topic === "failedNo") {
    en =
      "I didn’t receive the scholarship. Can you check my earlier attempt and tell me whether I can apply afresh this year?";
    h = "मुझे छात्रवृत्ति नहीं मिली। क्या आप पिछली कोशिश जाँचकर बता सकते हैं कि इस बार नया आवेदन कर सकती हूँ?";
  } else if (s.topic === "sameCourse") {
    en =
      "I did receive the award. Could you check my record and confirm the right route for my course?";
    h = "मुझे छात्रवृत्ति मिली थी। मेरा रिकॉर्ड देखकर बताइए कि मेरे कोर्स के लिए कौन सा रास्ता सही है?";
  } else if (s.previousAttempt) {
    en =
      "Was my application recorded, and was an award issued? Should I apply afresh or renew this year?";
    h = "क्या आवेदन दर्ज हुआ और छात्रवृत्ति मिली थी? इस साल नया आवेदन करूँ या रिन्यूअल?";
  }
  return hi ? lead + h : lead.charAt(0).toUpperCase() + lead.slice(1) + en;
}
function extraDraft(s, lang) {
  if (s.stage !== "human") return "";
  if (["swapped", "swapOpen", "swapSent", "swapUnsure"].includes(s.topic)) {
    const hi = lang === "hi";
    const lead = hi
      ? (s.mixPast ? "पिछले साल " : "") +
        "मेरे स्कॉलरशिप फ़ॉर्म और एक दूसरे छात्र के फ़ॉर्म की जानकारी आपस में बदल गई थी। "
      : "The details on my scholarship form and another student’s form got swapped" +
        (s.mixPast ? " last year. " : ". ");
    const next = {
      swapped: [
        "Could you check my record privately and explain how to correct it?",
        "कृपया मेरे रिकॉर्ड की जाँच करके बताएं कि इसे कैसे ठीक करवाऊँ?",
      ],
      swapOpen: [
        "I did not submit my form. How can I correct my details before applying?",
        "मैंने अपना फ़ॉर्म जमा नहीं किया था। आवेदन करने से पहले अपनी जानकारी कैसे ठीक करवाऊँ?",
      ],
      swapSent: [
        "I submitted my form. How can I get the submitted record checked and corrected?",
        "मैंने अपना फ़ॉर्म जमा कर दिया था। जमा हुए आवेदन की जाँच और सुधार कैसे करवाऊँ?",
      ],
      swapUnsure: [
        "Was my application received? How can I correct my record?",
        "क्या मेरा आवेदन दर्ज हुआ था? मेरी जानकारी कैसे सुधारी जा सकती है?",
      ],
    };
    return lead + next[s.topic][hi ? 1 : 0];
  }
  if (["failed", "failedNo", "failedUnknown", "failedCurrent", "sameCourse"].includes(s.topic))
    return failedQuestion(s, lang === "hi");
  return guidance[s.topic]?.[lang === "hi" ? 6 : 5] || "";
}
function referQuestion(s, key) {
  s.topic = key;
  s.stage = "human";
  s.confirmed = false;
  s.pending = "";
  s.seen = true;
  if (
    [
      "failed",
      "failedNo",
      "failedUnknown",
      "sameCourse",
      "course",
      "transfer",
      "diploma",
      "unawarded",
      "fresh",
      "gap",
    ].includes(key)
  )
    s.route = false;
  if (key === "failed") s.pending = "award";
  if (key === "sameCourse") s.pending = "course";
  if (key === "swapped") s.pending = "submitted";
  return answerQuestion(s, key);
}
// No identity data is needed to clarify a possible exchange of form details.
function mixEvidence(t) {
  const people =
    /\b(?:friends?|dost|dono|donon|both|each other|another (?:student|person)|someone else|two students)\b|दोस|दोनों?|दूसरे छात्र|किसी और|एक दूसरे|आपस में/.test(
      t,
    );
  const info =
    /\b(?:detail[s]?|information|info|data|records?|jaankari|jankari|profiles?)\b|जानकारी|विवरण|डिटेल|डीटेल|दीटेल|डाटा|डेटा|रिकॉर्ड/.test(
      t,
    );
  const forms = /\b(?:forms?|applications?|profiles?)\b|फ़?[ॉा]र्म|फोम|फम|आवेदन/.test(t);
  const swap =
    /\b(?:swapped|interchanged|exchanged|mixed up|got switched|each other's|aapas mein badal|apas me badal|adal badal)\b|अदला[ -]?बदली|आपस में बदल|एक दूसरे की|उलट पलट/.test(
      t,
    );
  const denied =
    /\b(?:not|never|didn't|nahi) (?:get |got )?(?:swap|mix|interchange|exchang)|नहीं बदल|बदली नहीं|बदल[ीे]? नहीं|नहीं हुई|नहीं हुई थी/.test(
      t,
    );
  const definite =
    swap && (forms || info) && (people || /forms|applications|आपस|अदला/.test(t)) && !denied;
  const possible =
    definite ||
    (!denied &&
      people &&
      info &&
      /दिख|आ ?ग|दोनो|आपस|show|appear|instead|mix|wrong|switche?d|on my|in my|mere form|dikh|aa gay|galat|बदल|दूसरे छात्र|किसी और/.test(
        t,
      ));
  return { possible, definite };
}
function checkMixup(s, t) {
  s.checkMix = { past: !!s.checkMix?.past || /पिछले साल|last year|pich[h]?le saal/.test(t) };
  answerQuestion(s, "mixCheck");
  return s;
}
function submissionAnswer(t) {
  if (
    /not sure|unsure|don't know|cannot remember|pata nah|yaad nah|याद नहीं|पता नहीं|पक्का नहीं|नहीं पता|शायद|मालूम नहीं/.test(
      t,
    )
  )
    return "swapUnsure";
  if (
    terms.deny.test(t) ||
    /(?:जमा|सबमिट) नहीं|नहीं (?:जमा|सबमिट)|submit nah|(?:didn't|did not|never|not|couldn't) submit|unsubmitted/.test(
      t,
    )
  )
    return "swapOpen";
  if (
    terms.affirm.test(t) ||
    /जमा कर दिया|सबमिट कर दिया|(?:जमा|सबमिट) हो गया|i (?:have |already )?submitted|submit kar diya/.test(
      t,
    )
  )
    return "swapSent";
  return "";
}
function handleMixup(s, t) {
  const { possible, definite } = mixEvidence(t);
  const bare = t.replace(/[?]$/, "");
  if (s.checkMix) {
    if (terms.deny.test(bare) || /^(?:no|नहीं|नही|nahi)[ ,]/.test(bare)) {
      delete s.checkMix;
      add(s, "Student ruled out a form mix-up", "Dialogue");
      if (s.pending)
        return answerQuestion(
          s,
          s.pending === "award" ? "failed" : s.pending === "submitted" ? "swapped" : "sameCourse",
        );
      return answerQuestion(s, "clarify");
    }
    if (
      terms.referral.test(t) ||
      submissionAnswer(bare) === "swapUnsure" ||
      (s.repeat >= 1 && !definite && !terms.affirm.test(bare))
    ) {
      delete s.checkMix;
      return referQuestion(s, "detailsCheck");
    }
    if (!definite && !terms.affirm.test(bare) && !/^(हाँ|हां|जी)[, ]+.*बदल|^yes[, ]+.*swap/.test(t)) {
      s.answers = ["mixCheck"];
      s.repeat++;
      return true;
    }
  } else if (possible && !definite) {
    checkMixup(s, t);
    return true;
  } else if (!definite) return false;
  s.mixPast = !!s.checkMix?.past || /पिछले साल|last year|pich[h]?le saal/.test(t);
  delete s.checkMix;
  const status = definite ? submissionAnswer(t) : "";
  return referQuestion(s, status || "swapped");
}
function followUp(s, t) {
  const text = t.replace(/[?]$/, "");
  if (s.pending === "submitted" || /^swap/.test(s.topic || "")) {
    const status = submissionAnswer(text);
    if (status && (s.pending === "submitted" || /submit|जमा|सबमिट/.test(text)))
      return referQuestion(s, status);
    if (s.pending === "submitted" && terms.referral.test(t)) return referQuestion(s, "swapUnsure");
    if (s.pending === "submitted" && submissionIssue.test(t)) return referQuestion(s, "swapUnsure");
    return false;
  }
  if (!s.pending) return false;
  const unknown =
    /not sure|unsure|don.t know|cannot remember|can.t remember|no idea|maybe|pata nah|yaad nah|शायद|याद नहीं|पता नहीं|मालूम नहीं|नहीं पता|पक्का नहीं/.test(
      text,
    );
  const no = terms.deny.test(text) || /^(no|nope|nahi|nahin|नहीं|नही)(?:[ ,]|$)/.test(text);
  const yes = terms.affirm.test(text) || /^(yes|yeah|haan|han|हाँ|हां|जी हाँ)[ ,]/.test(text);
  if (unknown || terms.referral.test(t))
    return referQuestion(s, s.pending === "award" ? "failedUnknown" : "courseUnknown");
  if (s.pending === "award") {
    if (
      no ||
      /did (?:not|n.t)|didn.t|never got|never received|was not awarded|nahi mili|nhi mili|नहीं मिली|नही मिली|नहीं मिला|मिली नहीं/.test(
        text,
      )
    )
      return referQuestion(s, "failedNo");
    if (
      yes ||
      /i (?:did )?(?:get|got|received|receive) (?:it|the (?:award|scholarship))|mili thi|मिली थी/.test(
        text,
      )
    )
      return referQuestion(s, "sameCourse");
  } else {
    if (no || terms.otherRoute.test(t)) return referQuestion(s, "course");
    if (yes || /^(same course|still the same|course same hai|वही कोर्स है|कोर्स वही है)$/.test(text)) {
      s.topic = "";
      s.pending = "";
      s.stage = docs.every((k) => s[k] !== "ask") ? "confirm" : "docs";
      s.route = true;
      s.repeat = 0;
      add(s, "Student separately confirmed last year’s award and the same course", "R1");
      return true;
    }
  }
  return false;
}
const submissionIssue =
  /\b(?:hung|hang|froze|frozen|crashed|crash|freeze|timed out|stuck|server error|site down|portal down|session expired|failed to submit|not submitted|couldn.t submit|didn.t submit|did not submit|could not submit|didn.t go through|submit nahi|submit nhi|jama nahi|form nahi gaya)\b|अटक|जमा नहीं|सबमिट नहीं|हैंग|सर्वर|नहीं भेज|ठप/;
const questionShape = (t) =>
  /[?]|^(?:what|where|when|how|which|who|why|would|could|can|do i|is |am i|tell me|will |kya|kaise)|kaise|kya|kahan|kab |chahiye|कहाँ|क्या|कौन|कैसे|कब|बताइ|बताओ/.test(
    t,
  );
function learnedQuestion(s, t) {
  if (handleMixup(s, t)) return true;
  const classify = (q) => IntentEngine.predict(ParchiWeights, q);
  const top = classify(t);
  const label = top.label;
  if (followUp(s, t)) return true;
  const documentMention = terms.sheet.test(t) || terms.fee.test(t);
  const formContext =
    /portal|site|web|appl|submit|form|server|scholarship|फॉर्म|फार्म|आवेदन|साइट|पोर्टल|सबमिट|जमा|सर्वर/.test(
      t,
    );
  const failure = (label === "failed" || submissionIssue.test(t)) && formContext;
  if (failure && !/payment|भुगतान|पैसे|my order|passport/.test(t)) {
    s.previousAttempt =
      /last (?:academic )?year|previous (?:academic )?year|last time|last session|pich|pichh|pichli|last saal|पिछल|बीते साल|पहले साल/.test(
        t,
      );
    s.frozen = /hung|hang|stuck|फँस|अटक|हैंग|froze|freeze|responding/.test(t);
    const past =
      s.previousAttempt || /eligible now|eligible this year|ab eligible|अब पात्र|इस साल फिर/.test(t);
    return referQuestion(s, past ? "failed" : "failedCurrent");
  }
  if (s.pending) {
    if (
      ["papers", "format", "deadline", "payment", "status", "eligibility"].includes(label) &&
      questionShape(t)
    )
      return answerQuestion(s, label);
    s.repeat++;
    if (s.repeat >= 2)
      return referQuestion(
        s,
        s.pending === "submitted"
          ? "swapUnsure"
          : s.pending === "award"
            ? "failedUnknown"
            : "courseUnknown",
      );
    s.alert = "Please say yes, no or I’m not sure.";
    add(s, "Asked again without assuming the answer", "Dialogue");
    return true;
  }
  if (
    terms.affirm.test(t) ||
    terms.deny.test(t) ||
    /^(continue|resume|back|try again|check renewal|जारी रखें|आगे बढ़ें|फिर से)$/.test(t)
  )
    return false;
  const asked = questionShape(t);
  if (
    !documentMention &&
    /rejected|not selected|अस्वीकार|खारिज|चयन नहीं|नामंजूर|reject (?:hua|ho)/.test(t) &&
    formContext
  )
    return referQuestion(s, "unawarded");
  if (
    !documentMention &&
    /विषय|course|कोर्स|पाठ्यक्रम/.test(t) &&
    /विषय (?:बदल|लिया)|नया विषय|दूसरा विषय|another subject|changed subjects/.test(t)
  )
    return referQuestion(s, "course");
  if (asked) {
    const parts = t
      .split(/\?+\s*|\s+(?:and|aur|और)\s+(?=when|which|what|where|how|kab|kya|कब|क्या|कौन)/u)
      .filter(Boolean);
    const keys = [
      ...new Set(
        parts
          .map((part) => classify(part).label)
          .filter((k) =>
            [
              "papers",
              "format",
              "deadline",
              "payment",
              "status",
              "eligibility",
              "correction",
            ].includes(k),
          ),
      ),
    ];
    if (keys.length >= 2) return answerQuestion(s, ...keys.slice(0, 3));
  }
  if (
    documentMention &&
    !asked &&
    !/which|kaun|document|paperwork|checklist|कागज़|कागज|दस्तावेज/.test(t)
  )
    return false;
  if (/diploma|डिप्लोमा|डिपलोमा|polytechnic|पॉलिटेक्निक/.test(t) && !documentMention) return false;
  if (terms.referral.test(t) && !asked) return false;
  if (label === "outside" && top.score > 0.55) {
    s.alert =
      "This exercise only covers scholarship renewal. Please ask a person about other services.";
    add(s, "Outside this journey", "Boundary");
    return true;
  }
  // A question about an alternative format can't establish possession or prove acceptance.
  if (
    asked &&
    /screenshot|photocopy|\bscan(?:ned)?\b|xerox|photo|digital copy|फोटो|स्कैन|प्रिंट|तस्वीर/.test(t) &&
    (documentMention || /copy|original|proof|format|document|कागज़|कागज|असली/.test(t))
  )
    return answerQuestion(s, "format");
  if (
    !label &&
    /pending|track (?:my|the) (?:request|application|form)|under review|लंबित|सत्यापन/.test(t)
  )
    return answerQuestion(s, "status");
  if (
    !label &&
    /first attempt|first time|new applicant|पहली बार|pehli ba{1,2}r/.test(t) &&
    !documentMention
  )
    return referQuestion(s, "fresh");
  if (asked && /paperwork|documents|दस्तावेज़|कागज़|कौन से कागज/.test(t) && !label)
    return answerQuestion(s, "papers");
  if (label === "papers" && (asked || /documents?|checklist|papers|कागज|कागज़|दस्तावेज|kagaz/.test(t)))
    return answerQuestion(s, "papers");
  if (label === "format" && asked) return answerQuestion(s, "format");
  if (label === "renewal" && asked && /steps|process|explain|procedure|kaise|प्रक्रिया|कैसे/.test(t))
    return answerQuestion(s, "renewal");
  if (documentMention) return false;
  if (
    label === "renewal" &&
    s.stage === "start" &&
    !terms.intent.test(t) &&
    !/membership|subscription|license/.test(t) &&
    /award|received|renewal|पिछले साल|जारी|mili thi/.test(t)
  ) {
    s.stage = "route";
    s.seen = true;
    s.repeat = 0;
    add(s, "Check previous award and course", "R1");
    return true;
  }
  if (
    [
      "status",
      "payment",
      "correction",
      "gap",
      "unawarded",
      "support",
      "eligibility",
      "deadline",
      "transfer",
      "course",
      "fresh",
      "diploma",
    ].includes(label)
  ) {
    if (
      label === "course" &&
      !/course|branch|degree|subject|study|कोर्स|शाखा|डिग्री|विषय|पाठ्यक्रम|पढ़ाई|science|commerce|masters/.test(
        t,
      )
    )
      return answerQuestion(s, "clarify");
    if (
      ["eligibility", "deadline", "status", "payment", "correction", "support"].includes(label) &&
      (s.stage === "file" ||
        s.stage === "docs" ||
        s.stage === "confirm" ||
        s.stage === "fix" ||
        (s.stage === "human" && s.topic && s.topic !== label)) &&
      !terms.referral.test(t)
    )
      return answerQuestion(s, label);
    if (label === "course" && terms.otherRoute.test(t)) return false;
    if (label === "eligibility" && referralTopic(t) && referralTopic(t) !== "eligibility")
      return false;
    if (label === "eligibility" && !asked && !/eligib|qualify|पात्र|योग्य/.test(t)) return false;
    if (["transfer", "fresh", "course", "unawarded"].includes(label) && s.route) {
      if (asked) return answerQuestion(s, label);
      s.sheet = s.fee = "ask";
      s.picture = false;
    }
    return referQuestion(s, label);
  }
  if (
    !label &&
    asked &&
    !referralTopic(t) &&
    !terms.intent.test(t) &&
    !terms.otherRoute.test(t) &&
    !terms.referral.test(t)
  )
    return answerQuestion(s, "clarify");
  return false;
}
