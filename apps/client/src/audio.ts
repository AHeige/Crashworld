import type { AudioState } from "../../../packages/shared/src";

const createNoiseBuffer = (context: AudioContext): AudioBuffer => {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
};

export class AudioDirector {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private windGain: GainNode | null = null;
  private hullGain: GainNode | null = null;
  private electricalGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private threatGain: GainNode | null = null;
  private recentCueAt = new Set<number>();

  async init(): Promise<void> {
    if (this.context) {
      return;
    }

    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.18;
    this.master.connect(this.context.destination);

    const windNoise = this.context.createBufferSource();
    windNoise.buffer = createNoiseBuffer(this.context);
    windNoise.loop = true;
    const windFilter = this.context.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 420;
    windFilter.Q.value = 0.6;
    this.windGain = this.context.createGain();
    this.windGain.gain.value = 0.0001;
    windNoise.connect(windFilter).connect(this.windGain).connect(this.master);
    windNoise.start();

    const hull = this.context.createOscillator();
    hull.type = "sine";
    hull.frequency.value = 46;
    const hullFilter = this.context.createBiquadFilter();
    hullFilter.type = "lowpass";
    hullFilter.frequency.value = 120;
    this.hullGain = this.context.createGain();
    this.hullGain.gain.value = 0.0001;
    hull.connect(hullFilter).connect(this.hullGain).connect(this.master);
    hull.start();

    const electricalNoise = this.context.createBufferSource();
    electricalNoise.buffer = createNoiseBuffer(this.context);
    electricalNoise.loop = true;
    const electricalFilter = this.context.createBiquadFilter();
    electricalFilter.type = "highpass";
    electricalFilter.frequency.value = 1800;
    this.electricalGain = this.context.createGain();
    this.electricalGain.gain.value = 0.0001;
    electricalNoise.connect(electricalFilter).connect(this.electricalGain).connect(this.master);
    electricalNoise.start();

    const music = this.context.createOscillator();
    music.type = "triangle";
    music.frequency.value = 160;
    const musicFilter = this.context.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.value = 240;
    this.musicGain = this.context.createGain();
    this.musicGain.gain.value = 0.0001;
    music.connect(musicFilter).connect(this.musicGain).connect(this.master);
    music.start();

    const threat = this.context.createOscillator();
    threat.type = "sine";
    threat.frequency.value = 92;
    const threatFilter = this.context.createBiquadFilter();
    threatFilter.type = "bandpass";
    threatFilter.frequency.value = 260;
    threatFilter.Q.value = 1;
    this.threatGain = this.context.createGain();
    this.threatGain.gain.value = 0.0001;
    threat.connect(threatFilter).connect(this.threatGain).connect(this.master);
    threat.start();
  }

  async update(state: AudioState): Promise<void> {
    if (!this.context) {
      return;
    }

    const t = this.context.currentTime;
    const muffledFactor = state.muffled ? 0.55 : 1;
    this.windGain?.gain.linearRampToValueAtTime(0.004 + state.windLevel * 0.028 * muffledFactor, t + 0.12);
    this.hullGain?.gain.linearRampToValueAtTime(0.001 + state.hullStressLevel * 0.022, t + 0.18);
    this.electricalGain?.gain.linearRampToValueAtTime(0.0004 + state.electricalLevel * 0.02 * muffledFactor, t + 0.1);
    this.musicGain?.gain.linearRampToValueAtTime(0.0001 + state.musicLevel * 0.015, t + 0.24);
    this.threatGain?.gain.linearRampToValueAtTime(0.0001 + state.threatLevel * 0.018, t + 0.12);

    for (const cue of state.lastCues) {
      if (this.recentCueAt.has(cue.at)) {
        continue;
      }
      this.recentCueAt.add(cue.at);
      this.playCue(cue.id);
    }

    if (this.recentCueAt.size > 40) {
      this.recentCueAt = new Set([...this.recentCueAt].slice(-24));
    }
  }

  private playCue(id: AudioState["lastCues"][number]["id"]): void {
    if (!this.context || !this.master) {
      return;
    }

    const osc = this.context.createOscillator();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();

    if (id === "hatch" || id === "crank") {
      osc.type = "sawtooth";
      osc.frequency.value = id === "hatch" ? 104 : 136;
      filter.type = "bandpass";
      filter.frequency.value = id === "hatch" ? 145 : 180;
    } else if (id === "breaker" || id === "battery") {
      osc.type = "triangle";
      osc.frequency.value = id === "breaker" ? 180 : 240;
      filter.type = "bandpass";
      filter.frequency.value = id === "breaker" ? 280 : 340;
    } else if (id === "cut" || id === "coolant") {
      osc.type = id === "cut" ? "square" : "sine";
      osc.frequency.value = id === "cut" ? 420 : 210;
      filter.type = id === "cut" ? "highpass" : "lowpass";
      filter.frequency.value = id === "cut" ? 800 : 320;
    } else if (id === "first_step" || id === "signal_hook") {
      osc.type = "sine";
      osc.frequency.value = id === "first_step" ? 320 : 260;
      filter.type = "lowpass";
      filter.frequency.value = 460;
    } else if (id === "machine_alert" || id === "machine_hit") {
      osc.type = "triangle";
      osc.frequency.value = id === "machine_alert" ? 420 : 220;
      filter.type = "highpass";
      filter.frequency.value = 300;
    } else {
      osc.type = "sine";
      osc.frequency.value = 520;
      filter.type = "highpass";
      filter.frequency.value = 380;
    }

    gain.gain.value = 0.0001;
    osc.connect(filter).connect(gain).connect(this.master);
    const start = this.context.currentTime;
    const peak =
      id === "first_step" || id === "signal_hook"
        ? 0.03
        : id === "hatch"
          ? 0.034
          : id === "cut" || id === "coolant"
            ? 0.024
        : id === "machine_alert"
          ? 0.024
          : id === "machine_hit"
            ? 0.016
            : 0.012;
    const sustain =
      id === "hatch"
        ? 0.46
        : id === "coolant"
          ? 0.24
          : id === "first_step" || id === "signal_hook"
            ? 0.52
            : id === "machine_alert"
              ? 0.26
              : 0.14;
    gain.gain.linearRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + sustain);
    osc.start(start);
    osc.stop(start + sustain + 0.04);
  }
}
