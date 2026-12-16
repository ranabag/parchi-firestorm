// Emit short mono blocks for endpoint detection on the main thread.
class ParchiRecorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frames = new Float32Array(1024);
    this.used = 0;
  }
  process(inputs) {
    if (inputs[0]?.[0])
      for (const sample of inputs[0][0]) {
        this.frames[this.used++] = sample;
        if (this.used === this.frames.length) {
          this.port.postMessage(this.frames);
          this.used = 0;
        }
      }
    return true;
  }
}
registerProcessor("parchi-recorder", ParchiRecorder);
