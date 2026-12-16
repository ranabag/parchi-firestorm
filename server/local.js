"use strict";
const voice = (() => {
  let ctx,
    source = null,
    liveStream = null,
    worklet;
  function unlock() {
    if (!ctx) ctx = new AudioContext({ latencyHint: "interactive" });
    if (ctx.state === "suspended") return ctx.resume();
    return Promise.resolve();
  }
  const cleanup = () => {
    liveStream?.getTracks().forEach((t) => t.stop());
    liveStream = null;
  };
  function packWav(chunks, n, sr) {
    const raw = new Float32Array(n);
    let i = 0;
    for (const chunk of chunks) {
      raw.set(chunk, i);
      i += chunk.length;
    }
    const count = Math.floor((n * 16000) / sr),
      buf = new ArrayBuffer(44 + count * 2),
      v = new DataView(buf);
    const string = (off, s) => [...s].forEach((c, j) => v.setUint8(off + j, c.charCodeAt(0)));
    const uint = (off, k) => v.setUint32(off, k, true),
      short = (off, k) => v.setUint16(off, k, true);
    string(0, "RIFF");
    uint(4, buf.byteLength - 8);
    string(8, "WAVEfmt ");
    uint(16, 16);
    short(20, 1);
    short(22, 1);
    uint(24, 16000);
    uint(28, 32000);
    short(32, 2);
    short(34, 16);
    string(36, "data");
    uint(40, 2 * count);
    for (let j = 0; j < count; j++) {
      let a = Math.floor((j * sr) / 16000),
        b = Math.min(n, Math.max(a + 1, Math.floor(((j + 1) * sr) / 16000))),
        sum = 0;
      for (let k = a; k < b; k++) sum += raw[k];
      v.setInt16(44 + j * 2, Math.max(-1, Math.min(1, sum / (b - a))) * 32767, true);
    }
    return buf;
  }
  async function record(signal, listening) {
    await unlock();
    if (!navigator.mediaDevices?.getUserMedia || !ctx.audioWorklet) throw Error("permission");
    worklet ??= ctx.audioWorklet.addModule("/recorder.js");
    await worklet;
    signal.throwIfAborted();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    if (signal.aborted) {
      stream.getTracks().forEach((t) => t.stop());
      signal.throwIfAborted();
    }
    liveStream = stream;
    return new Promise((resolve, reject) => {
      let input,
        node,
        timer,
        total = 0,
        voiced = 0,
        last = 0,
        done = false,
        floor = 0.003;
      const chunks = [],
        sr = ctx.sampleRate;
      function finish(reason) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        if (node) node.port.onmessage = null;
        input?.disconnect();
        node?.disconnect();
        stream.getTracks().forEach((t) => t.stop());
        if (stream === liveStream) liveStream = null;
        if (reason) reject(Error(reason));
        else if (voiced < 0.125 * sr) reject(Error("silence"));
        else resolve(packWav(chunks, total, sr));
      }
      const abort = () => finish("stopped");
      signal.addEventListener("abort", abort, { once: true });
      try {
        input = ctx.createMediaStreamSource(stream);
        node = new AudioWorkletNode(ctx, "parchi-recorder", {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [1],
        });
        node.port.onmessage = (e) => {
          const samples = e.data;
          chunks.push(samples);
          total += samples.length;
          let sum = 0;
          for (let x of samples) sum += x * x;
          const rms = Math.sqrt(sum / samples.length);
          if (total < sr * 0.16) floor = Math.min(0.013, floor * 0.84 + 0.16 * rms);
          if (rms > Math.max(0.006, floor * 2.25)) {
            voiced += samples.length;
            last = total;
          }
          if ((voiced > sr * 0.125 && total - last > sr * 1.12) || total >= sr * 18) finish();
          else if (!last && total > sr * 7) finish("silence");
        };
        input.connect(node);
        node.connect(ctx.destination);
        timer = setTimeout(() => finish(), 19500);
        listening(() => finish());
      } catch {
        finish("permission");
      }
    });
  }
  async function post(path, data, lang, signal) {
    const response = await fetch("/api/" + path, {
      method: "POST",
      body: data,
      signal,
      headers: { "X-Parchi": "1", "X-Language": lang },
    });
    if (!response.ok) throw Error("service");
    return path === "say" ? response.arrayBuffer() : response.json();
  }
  async function play(bytes, signal) {
    await unlock();
    const buffer = await ctx.decodeAudioData(bytes.slice(0));
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const sound = ctx.createBufferSource();
      source = sound;
      sound.buffer = buffer;
      sound.connect(ctx.destination);
      const abort = () => {
        sound.stop();
        reject(Error("stopped"));
      };
      sound.onended = () => {
        signal.removeEventListener("abort", abort);
        sound.disconnect();
        if (source === sound) source = null;
        resolve();
      };
      signal.addEventListener("abort", abort, { once: true });
      sound.start();
    });
  }
  return {
    record,
    unlock,
    cleanup,
    play,
    hear: (b, l, s) => post("hear", b, l, s),
    say: (t, l, s) => post("say", t, l, s),
  };
})();
