// Deliver short mono PCM buffers, never route microphone sound to speakers.
class YacktailMicrophone extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples=new Float32Array(4096);
    this.used=0;
    this.port.onmessage=()=>{this.flush();this.port.postMessage(null);};
  }
  flush() {
    if (!this.used) return;
    const data=this.samples.slice(0,this.used);
    this.port.postMessage(data,[data.buffer]);
    this.used=0;
  }
  process(inputs) {
    const input=inputs[0]?.[0];
    if (input) for (const sample of input) {
      this.samples[this.used++]=sample;
      if (this.used===this.samples.length) this.flush();
    }
    return true;
  }
}
registerProcessor('yacktail-microphone',YacktailMicrophone);
