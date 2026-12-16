"use strict";
// Standalone mobile/desktop adapter. No API endpoints, telemetry or persistent session data.
const voice = (() => {
  const Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canRecord = Boolean(Recognizer && window.isSecureContext);
  let context,
    active,
    consented = false;
  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw Error("playback");
    context ??= new Context();
    return context.state === "suspended" ? context.resume() : Promise.resolve();
  }
  function cleanup() {
    if (active) active.abort();
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel();
  }
  function requestConsent(lang, next) {
    if (consented) {
      next();
      return;
    }
    const dialog = document.getElementById("speechConsent");
    const hi = lang === "hi";
    document.getElementById("voiceTitle").textContent = hi
      ? "माइक इस्तेमाल करें?"
      : "Use browser speech recognition?";
    document.getElementById("voiceInfo").textContent = hi
      ? "आपका ब्राउज़र आवाज़ को शब्दों में बदलने के लिए ऑडियो ऑनलाइन सेवा को भेज सकता है। कोई निजी जानकारी न बोलें। आप बिना माइक के भी लिख सकती हैं।"
      : "Your browser may send audio to its speech service for transcription. Use a practice example without names, ID numbers or financial details. Typing and the demo need no microphone.";
    document.getElementById("skipVoice").textContent = hi ? "लिखकर पूछें" : "Type instead";
    document.getElementById("allowVoice").textContent = hi ? "आवाज़ से पूछें" : "Continue with voice";
    document.getElementById("allowVoice").onclick = () => {
      dialog.close();
      consented = true;
      next();
    };
    document.getElementById("skipVoice").onclick = () => {
      dialog.close();
      enterWorkspace(true);
      document.getElementById("typed").focus();
    };
    dialog.showModal();
  }
  function record(signal, listening, lang) {
    return new Promise((resolve, reject) => {
      if (!canRecord || !consented) {
        reject(Error("permission"));
        return;
      }
      const r = new Recognizer();
      active = r;
      r.continuous = false;
      r.interimResults = false;
      r.maxAlternatives = 1;
      r.lang = lang === "hi" ? "hi-IN" : "en-IN";
      let finished = false,
        timer,
        started = performance.now();
      const finish = (err, result) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        r.onstart = r.onresult = r.onend = r.onerror = null;
        try {
          r.abort();
        } catch {}
        if (active === r) active = null;
        if (err) reject(Error(err));
        else resolve(result);
      };
      const abort = () => finish("stopped");
      if (signal.aborted) {
        abort();
        return;
      }
      signal.addEventListener("abort", abort, { once: true });
      r.onstart = () => {
        started = performance.now();
        listening(() => {
          try {
            r.stop();
          } catch {
            finish("silence");
          }
        });
      };
      r.onresult = (e) => {
        const text = e.results[e.resultIndex]?.[0]?.transcript?.trim();
        const elapsed = performance.now() - started;
        finish(text ? null : "silence", {
          text,
          uncertain: !text,
          seconds: elapsed / 1000,
          lang,
          ms: 0,
          browser: true,
        });
      };
      r.onend = () => finish("silence");
      r.onerror = (e) =>
        finish(
          ["not-allowed", "audio-capture", "service-not-allowed"].includes(e.error)
            ? "permission"
            : e.error === "no-speech"
              ? "silence"
              : "browser",
        );
      timer = setTimeout(() => finish("silence"), 24000);
      try {
        r.start();
      } catch {
        finish("browser");
      }
    });
  }
  const path = (text, lang) =>
    Object.hasOwn(speechPack.clips[lang], text) ? speechPack.clips[lang][text] : null;
  async function say(text, lang, signal) {
    const file = path(text, lang);
    if (file) {
      const response = await fetch("./clips/" + file, { signal });
      if (response.ok) return response.arrayBuffer();
    }
    if (!window.speechSynthesis) throw Error("noVoice");
    const available = window.speechSynthesis
      .getVoices()
      .filter((v) => v.localService && v.lang.toLowerCase().startsWith(lang));
    const preferred =
      available.find(
        (v) =>
          /heera|neerja|veena|lekha|kalpana|swara|priya|female/i.test(v.name) &&
          /[-_]in$/i.test(v.lang),
      ) ||
      available.find((v) => /[-_]in$/i.test(v.lang)) ||
      available[0];
    if (!preferred) throw Error("noVoice");
    return { text, voice: preferred };
  }
  async function play(data, signal) {
    signal.throwIfAborted();
    if (data.text) {
      const u = new SpeechSynthesisUtterance(data.text);
      u.lang = data.voice.lang;
      u.voice = data.voice;
      return new Promise((resolve, reject) => {
        const cancel = () => {
          speechSynthesis.cancel();
          reject(Error("stopped"));
        };
        signal.addEventListener("abort", cancel, { once: true });
        u.onend = () => {
          signal.removeEventListener("abort", cancel);
          resolve();
        };
        u.onerror = () => {
          signal.removeEventListener("abort", cancel);
          reject(Error("noVoice"));
        };
        speechSynthesis.speak(u);
      });
    }
    await unlock();
    const buffer = await context.decodeAudioData(data.slice(0));
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const audio = context.createBufferSource();
      audio.buffer = buffer;
      audio.connect(context.destination);
      const cancel = () => {
        audio.stop();
        reject(Error("stopped"));
      };
      signal.addEventListener("abort", cancel, { once: true });
      audio.onended = () => {
        signal.removeEventListener("abort", cancel);
        audio.disconnect();
        resolve();
      };
      audio.start();
    });
  }
  return {
    browser: true,
    canRecord,
    requestConsent,
    unlock,
    record,
    cleanup,
    say,
    play,
    canSave: (t, l) => !!path(t, l),
    hear: async (data) => data,
    example: (lang, i) => ({
      text: speechPack.examples[lang][i],
      uncertain: false,
      scripted: true,
    }),
  };
})();
