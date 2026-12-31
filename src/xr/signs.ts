import * as THREE from 'three';

/** Words and choices for someone wearing a headset: a caption that stays in view, and boards at hand height to point at. */
export const createSigns = (scene: THREE.Object3D, camera: THREE.Camera) => {
  const board = (w: number, h: number, px: number) => { const e = document.createElement('canvas'); e.width = px; e.height = Math.round(px * h / w); const map = new THREE.CanvasTexture(e), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, toneMapped: false })); mesh.renderOrder = 9; mesh.visible = false; return { mesh, map, e }; };
  const paint = (b: ReturnType<typeof board>, text: string, size: number, edge: boolean) => { const c = b.e.getContext('2d'); if (!c) return; const { width: w, height: h } = b.e; c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(20,14,10,.88)'; c.beginPath(); c.roundRect(2, 2, w - 4, h - 4, 26); c.fill(); if (edge) { c.strokeStyle = '#ffb866'; c.lineWidth = 4; c.stroke(); } c.fillStyle = '#f7ecd9'; c.font = `${size}px Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const rows: string[] = ['']; text.split(' ').forEach(q => { const next = `${rows[rows.length - 1]} ${q}`.trim(); if (c.measureText(next).width > w * 0.9) rows.push(q); else rows[rows.length - 1] = next; }); rows.forEach((r, i) => c.fillText(r, w / 2, h / 2 + (i - (rows.length - 1) / 2) * size * 1.25)); b.map.needsUpdate = true; };
  const words = board(1.1, 0.3, 1024); words.mesh.position.set(0, -0.42, -1.5); words.mesh.raycast = () => undefined; camera.add(words.mesh);
  const group = new THREE.Group(), boards = [0, 1, 2, 3, 4].map(() => board(0.62, 0.16, 768)); boards.forEach(b => group.add(b.mesh)); scene.add(group); let last = '', now: [string, string][] = [], said = '';
  return {
    show: (items: [string, string][], x: number, z: number, yaw: number) => { now = items.slice(0, 5); const k = JSON.stringify(now); if (k === last) return; last = k; group.position.set(x - Math.sin(yaw) * 1.15, 1.02, z - Math.cos(yaw) * 1.15); group.rotation.set(-0.35, yaw, 0, 'YXZ'); boards.forEach((b, i) => { b.mesh.visible = i < now.length; b.mesh.position.y = (now.length - 1 - i) * 0.19; b.mesh.userData.sign = now[i]?.[0]; if (now[i]) paint(b, now[i][1], 46, true); }); },
    caption: (text: string) => { if (text === said) return; said = text; words.mesh.visible = Boolean(text); if (text) paint(words, text, 42, false); },
    hit: (q: THREE.Object3D): string | null => (q.userData.sign as string | undefined) || null, list: () => now.map(i => i[0]),
    press: (id: string, tapped: (h: THREE.Intersection) => boolean) => { const b = boards.find(q => q.mesh.visible && q.mesh.userData.sign === id); if (b) tapped({ object: b.mesh, distance: 1, point: new THREE.Vector3() } as THREE.Intersection); },
  };
};
