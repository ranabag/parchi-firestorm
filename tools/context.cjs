// Minimal controls for the controller checks and for collecting pre-recorded prompts.
class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.value = "";
    this.textContent = "";
    this.classList = { toggle() {} };
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes) {
    this.children = nodes;
  }
  setAttribute(name, value) {
    this[name] = value;
  }
  focus() {}
  showModal() {
    this.open = true;
  }
  close() {
    this.open = false;
  }
  select() {}
}

function controls() {
  const ids = new Map();
  const element = (id) => {
    if (!ids.has(id)) ids.set(id, new Element(id));
    return ids.get(id);
  };
  const doc = {
    body: { dataset: {} },
    documentElement: {},
    querySelectorAll: () => [],
    getElementById: element,
    createElement: (tag) => new Element(tag),
    addEventListener() {},
  };
  const windowStub = {
    addEventListener() {},
    scrollTo() {},
    print() {
      this.printed = JSON.stringify(element("printout").children);
    },
  };
  return { doc, windowStub };
}

// Run the classic browser scripts in their HTML order. Each case gets its own globals.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const scripts = Array.from(
  read("public/index.html").matchAll(/<script\s+src="([^"]+)"/g),
  (match) => match[1],
);

function createApp({ web = false, ...extra } = {}) {
  const { doc, windowStub } = controls();
  const context = vm.createContext({
    document: doc,
    window: windowStub,
    console,
    performance,
    AbortController,
    ArrayBuffer,
    Blob,
    setTimeout: () => 0,
    clearTimeout: () => {},
    demo: require("../tests/demo.json"),
    ...extra,
  });
  if (!web) {
    context.voice = {
      cleanup() {},
      async say(t, l) {
        this.last = { t, l };
        return new ArrayBuffer(4);
      },
    };
    context.fetch = async () => ({ json: async () => ({ state: "ready" }) });
  }
  function run(file) {
    return vm.runInContext(read(file), context, { filename: file });
  }
  for (const file of scripts) {
    if (!web && ["clips.js", "audio.js"].includes(file)) continue;
    run("public/" + file);
  }
  return run;
}
module.exports = { createApp, root };
if (require.main === module) process.stdout.write(JSON.stringify(createApp()("tools/phrases.js")));
