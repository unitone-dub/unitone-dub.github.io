class UnitoneGate extends AudioWorkletProcessor{
  constructor(){
    super();
    this.env=0; this.open=0;
    this.threshold=0.010; this.floor=0.12;
    this.attack=0.02; this.release=0.0007; this.decay=0.9994;
  }
  process(inputs,outputs){
    const input=inputs[0], output=outputs[0];
    if(!input||!input.length||!output||!output.length) return true;
    const x=input[0], y=output[0];
    if(!x||!y) return true;
    for(let n=0;n<x.length;n++){
      const v=x[n];
      const a=v<0?-v:v;
      this.env = a>this.env ? a : this.env*this.decay + a*0.0006;
      const target = this.env>this.threshold ? 1 : this.floor;
      this.open += (target-this.open) * (target>this.open?this.attack:this.release);
      y[n]=v*this.open;
    }
    return true;
  }
}
registerProcessor('unitone-gate',UnitoneGate);
