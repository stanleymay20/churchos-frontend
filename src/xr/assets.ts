import * as THREE from 'three';

const base = `${process.env.PUBLIC_URL || ''}/textures/`;
export type Textures = Record<'sandColor' | 'sandNormal' | 'linenColor' | 'linenNormal' | 'goatColor' | 'goatNormal' | 'embroideryColor'
| 'embroideryNormal' | 'hammeredNormal' | 'metalRough' | 'terrainColor' | 'terrainNormal' | 'rockColor' | 'rockNormal' | 'smoke', THREE.Texture>;
const FILES: [keyof Textures, string][] = [
  ['sandColor', 'sand_color'], ['sandNormal', 'sand_normal'], ['linenColor', 'linen_color'], ['linenNormal', 'linen_normal'],
  ['goatColor', 'goat_color'], ['goatNormal', 'goat_normal'], ['embroideryColor', 'embroidery_color'], ['embroideryNormal', 'embroidery_normal'],
  ['hammeredNormal', 'hammered_normal'], ['metalRough', 'metal_rough'], ['terrainColor', 'terrain_color'], ['terrainNormal', 'terrain_normal'],
  ['rockColor', 'rock_color'], ['rockNormal', 'rock_normal'], ['smoke', 'smoke'],
];
export const TERRAIN = { cells: 181, size: 1500 };

export const loadEnvironment = async (): Promise<{ textures: Textures; heights: Int16Array }> => {
  const loader = new THREE.TextureLoader();
  const textures = {} as Textures;
  const [heights] = await Promise.all([
    fetch(`${base}terrain_height.bin`).then(r => { if (!r.ok) throw new Error('terrain'); return r.arrayBuffer(); }).then(b => new Int16Array(b)),
    ...FILES.map(async ([key, file]) => {
      const t = await loader.loadAsync(`${base}${file}.webp`);
      if (/Color$|smoke/.test(key)) t.colorSpace = THREE.SRGBColorSpace;
      if (!/terrain|smoke/.test(key)) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 8; textures[key] = t;
    }),
  ]);
  return { textures, heights: heights as Int16Array };
};
/** A copy that shares the image but tiles at its own rate. */
export const tiled = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
