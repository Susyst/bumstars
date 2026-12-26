import { type AnimationClip, type BufferGeometry, type Mesh, type Object3D, RepeatWrapping, type Texture, TextureLoader } from "three";
import { type GLTF, GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const FILES = import.meta.glob("../../assets/**/*.{glb,png,wav,ttf}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

/** Every model, picture and sound, loaded once at the start. */
export class Assets {
  private readonly models = new Map<string, GLTF>();
  private readonly sounds = new Map<string, ArrayBuffer>();
  readonly textures = new Map<string, Texture>();

  /** Tells after each file how far it is, from 0 to 1. */
  async load(progress: (share: number) => void): Promise<void> {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const names = Object.keys(FILES);
    let done = 0;
    await Promise.all(names.map(async (path) => {
      const name = path.replace(/^.*\/assets\//, ""), url = FILES[path];
      if (name.endsWith(".glb")) this.models.set(name.slice(0, -4), await loader.loadAsync(url));
      else if (name.endsWith(".png")) this.textures.set(name.slice(name.lastIndexOf("/") + 1, -4), this.repeated(await new TextureLoader().loadAsync(url)));
      else if (name.endsWith(".wav")) this.sounds.set(name.slice(4, -4), await (await fetch(url)).arrayBuffer());
      else await this.loadFont(url);
      progress(++done / names.length);
    }));
  }

  model(name: string): Object3D { return this.find(name).scene; }
  clips(name: string): AnimationClip[] { return this.find(name).animations; }
  has(name: string): boolean { return this.models.has(name); }
  sound(name: string): ArrayBuffer { return this.sounds.get(name)!; }

  /** The shape of a model that is made of one mesh. */
  geometry(name: string): BufferGeometry {
    let found: BufferGeometry | undefined;
    this.model(name).traverse((node) => { if ((node as Mesh).isMesh) found ??= (node as Mesh).geometry; });
    return found!;
  }

  private find(name: string): GLTF {
    const model = this.models.get(name);
    if (!model) throw new Error(`No such model: ${name}`);
    return model;
  }

  private repeated(texture: Texture): Texture {
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }

  private async loadFont(url: string): Promise<void> {
    const font = new FontFace("Russo", `url(${url})`);
    document.fonts.add(await font.load());
  }
}
