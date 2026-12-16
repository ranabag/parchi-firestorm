// Run with node tests/run.cjs. Reads the actual page and audio files without a browser.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const path = require("node:path");
const { createApp, root } = require("../tools/context.cjs");
const recordings = require("./speech.json");

async function webTest(recognition) {
  let count = 0;
  class AudioContext {
    async decodeAudioData(data) {
      assert.ok(data.byteLength > 500);
      return data;
    }
    createBufferSource() {
      return {
        connect() {},
        disconnect() {},
        start() {
          count++;
          this.onended();
        },
      };
    }
  }
  class SpeechRecognition {
    start() {
      this.onstart();
      this.onresult({
        resultIndex: 0,
        results: [
          [{ transcript: "Last year the site froze and my scholarship form did not go through." }],
        ],
      });
    }
    abort() {}
  }
  const window = { isSecureContext: true, AudioContext, scrollTo() {}, addEventListener() {} };
  if (recognition) window.SpeechRecognition = SpeechRecognition;
  async function fetch(url) {
    assert.match(url, /^(?:\.\/clips\/[a-z0-9-]+\.mp3|\/samples\/(en|hi)-[0-5]\.wav)$/);
    const data = fs.readFileSync(path.join(root, "public", url));
    return { ok: true, arrayBuffer: async () => Uint8Array.from(data).buffer };
  }
  await createApp({ web: true, assert, window, fetch, played: () => count })("tests/web.js");
}

async function main() {
  const flow = createApp({ assert });
  flow("tests/cases.js");
  flow("tests/flow.js");
  createApp({ assert, recordings })("tests/questions.js");
  await createApp({ assert })("tests/ui.js");
  await webTest(false);
  await webTest(true);
  console.log("Web audio demos, typing, consent and simulated speech passed.");
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
