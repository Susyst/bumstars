import type { Vec3 } from "@bumstars/shared";
import type { Assets } from "../core/assets.ts";

const NAMES = ["boom", "cast", "chop", "craft", "cube", "dig", "hit", "horn", "lose", "music", "pickup", "shoot", "super", "swing", "win"];
const MOST_AT_ONCE = 24;

/** Plays sounds, with those in the world coming from where they happen. Browsers only allow sound after the first click. */
export class GameAudio {
  private context?: AudioContext;
  private effects?: GainNode;
  private music?: GainNode;
  private readonly buffers = new Map<string, AudioBuffer>();
  private playing = 0;
  private volumes = { effects: 0.8, music: 0.35 };

  constructor(private readonly assets: Assets) {}

  async unlock(): Promise<void> {
    if (this.context) return void this.context.resume();
    const context = (this.context = new AudioContext());
    const limiter = context.createDynamicsCompressor();
    limiter.connect(context.destination);
    this.effects = context.createGain();
    this.music = context.createGain();
    this.effects.connect(limiter);
    this.music.connect(limiter);
    this.setVolumes(this.volumes.effects, this.volumes.music);
    await Promise.all(NAMES.map(async (name) => { this.buffers.set(name, await context.decodeAudioData(this.assets.sound(name).slice(0))); }));
    const song = context.createBufferSource();
    song.buffer = this.buffers.get("music")!;
    song.loop = true;
    song.connect(this.music);
    song.start();
  }

  setVolumes(effects: number, music: number): void {
    this.volumes = { effects, music };
    if (this.effects) this.effects.gain.value = effects * effects;
    if (this.music) this.music.gain.value = music * music * 0.7;
  }

  /** Ears are where the camera is. */
  listen(at: Vec3, forward: Vec3): void {
    const ears = this.context?.listener;
    if (!ears) return;
    if (ears.positionX) {
      for (const [way, value] of [[ears.positionX, at.x], [ears.positionY, at.y], [ears.positionZ, at.z], [ears.forwardX, forward.x], [ears.forwardY, forward.y], [ears.forwardZ, forward.z]] as const) way.value = value;
    } else {
      ears.setPosition(at.x, at.y, at.z);
      ears.setOrientation(forward.x, forward.y, forward.z, 0, 1, 0);
    }
  }

  play(name: string, at?: Vec3, volume = 1): void {
    const buffer = this.buffers.get(name), { context } = this;
    if (!buffer || !context || this.playing >= MOST_AT_ONCE) return;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = at ? 0.93 + Math.random() * 0.14 : 1;
    gain.gain.value = volume;
    source.connect(gain);
    if (at) {
      const place = new PannerNode(context, { panningModel: "equalpower", distanceModel: "inverse", refDistance: 7, maxDistance: 80, positionX: at.x, positionY: at.y, positionZ: at.z });
      gain.connect(place).connect(this.effects!);
    } else gain.connect(this.effects!);
    this.playing += 1;
    source.onended = () => { this.playing -= 1; };
    source.start();
  }
}
