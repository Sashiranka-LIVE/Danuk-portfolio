// The project stage: five devices on a ring, each showing its project's real screen.
import * as T from './three.min.js';
import { image } from './load.js';

const round = (w, h, r) => { const s = new T.Shape(), x = -w/2, y = -h/2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI/2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI/2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI/2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI*1.5); return s; };
const slab = (w, h, d, r, b = .02) => { const g = new T.ExtrudeGeometry(round(w - 2*b, h - 2*b, r), { depth: d - 2*b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, b - d/2); return g; };
const pane = (w, h, r) => { const g = new T.ShapeGeometry(round(w, h, r), 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i)/w + .5, p.getY(i)/h + .5); return g; };

export function createDevices(canvas, projects, { calm, game, onPick, onPlay }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 60);
  scene.add(new T.HemisphereLight('#fff6ea', '#2a2622', 1.5));
  const key = new T.DirectionalLight('#ffffff', 2.4); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new T.PointLight('#ff4226', 90, 14); rim.position.set(3.2, 2.6, -2.6); scene.add(rim);
  const rim2 = new T.PointLight('#ff4226', 40, 12); rim2.position.set(-4, -.6, -2); scene.add(rim2);
  const shell = new T.MeshStandardMaterial({ color: '#46433e', roughness: .5, metalness: .35 });
  const dark = new T.MeshStandardMaterial({ color: '#151413', roughness: .65 });
  const hits = [];

  const screenMat = p => {
    const m = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    if (p.game) { const t = new T.CanvasTexture(game.canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; m.map = t; game.loaded.then(() => { t.needsUpdate = true; dirty = true; }); }
    else image(p.image).then(i => { const t = new T.Texture(i); t.needsUpdate = true; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const want = p.kind === 'phone' ? 600/1290 : 1.6, show = Math.min(1, t.image.width/want/t.image.height); t.repeat.y = show; t.offset.y = 1 - show; m.map = t; m.needsUpdate = true; m.userData.room = 1 - show; dirty = true; });
    return m;
  };
  function laptop(mat) {
    const g = new T.Group(), base = new T.Mesh(slab(3.5, 2.35, .13, .14), shell); base.rotation.x = -Math.PI/2; g.add(base);
    const deck = new T.Mesh(pane(3.1, 1.02, .05), dark); deck.rotation.x = -Math.PI/2; deck.position.set(0, .068, -.42); g.add(deck);
    const keys = new T.InstancedMesh(new T.BoxGeometry(.195, .02, .165), new T.MeshStandardMaterial({ color: '#2f2c29', roughness: .7 }), 70), m = new T.Matrix4();
    for (let i = 0; i < 70; i++) keys.setMatrixAt(i, m.makeTranslation((i % 14 - 6.5)*.215, .08, -.42 + (Math.floor(i/14) - 2)*.19)); g.add(keys);
    const pad = new T.Mesh(pane(1.15, .72, .05), new T.MeshStandardMaterial({ color: '#3b3834', roughness: .45 })); pad.rotation.x = -Math.PI/2; pad.position.set(0, .068, .62); g.add(pad);
    const lid = new T.Group(); lid.position.set(0, .06, -1.13); lid.rotation.x = -.2; g.add(lid);
    const cover = new T.Mesh(slab(3.5, 2.28, .08, .14), shell); cover.position.y = 1.16; lid.add(cover);
    const bezel = new T.Mesh(pane(3.42, 2.2, .11), new T.MeshBasicMaterial({ color: '#050505' })); bezel.position.set(0, 1.16, .0415); lid.add(bezel);
    const glass = new T.Mesh(pane(3.24, 2.025, .04), mat); glass.position.set(0, 1.18, .044); lid.add(glass);
    g.userData.glass = glass; g.userData.drop = -1.05; return g;
  }
  function phone(mat) {
    const g = new T.Group(); g.add(new T.Mesh(slab(1.42, 2.95, .15, .2, .035), shell));
    const bezel = new T.Mesh(pane(1.38, 2.91, .19), new T.MeshBasicMaterial({ color: '#050505' })); bezel.position.z = .0765; g.add(bezel);
    const glass = new T.Mesh(pane(1.3, 2.81, .15), mat); glass.position.z = .079; g.add(glass);
    const lens = new T.Mesh(slab(.5, .5, .05, .12), dark); lens.position.set(-.38, 1.1, -.09); g.add(lens);
    const mark = new T.Mesh(pane(.16, .16, .08), new T.MeshBasicMaterial({ color: '#ff4226' })); mark.rotation.y = Math.PI; mark.position.z = -.0765; g.add(mark);
    g.userData.glass = glass; g.userData.drop = 0; return g;
  }
  const items = projects.map((p, i) => { const mat = screenMat(p), body = p.kind === 'phone' ? phone(mat) : laptop(mat), g = new T.Group(); g.add(body); body.position.y = body.userData.drop; scene.add(g); body.traverse(o => { if (o.isMesh) { o.userData.i = i; hits.push(o); } }); return { g, mat, body, p, at: i, pan: 0 }; });

  let now = 0, W = 0, H = 0, zoom = 1, dirty = true, spin = 0, tilt = 0, playing = false, down = null, turnT = 0;
  const vel = { s: 0 }, ray = new T.Raycaster(), v2 = new T.Vector2();
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === W && h === H)) return; W = w; H = h; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 3)); renderer.setSize(w, h, false); camera.aspect = w/h; const fit = Math.max(8.2, 4.75/2/Math.tan(Math.PI/12)/camera.aspect); zoom = Math.min(1.65, 2*fit*Math.tan(Math.PI/12)*.9/2.95); camera.position.set(0, .5, fit); camera.lookAt(0, .02, 0); camera.updateProjectionMatrix(); dirty = true; }
  const cast = e => { const b = canvas.getBoundingClientRect(); v2.set((e.clientX - b.left)/b.width*2 - 1, -((e.clientY - b.top)/b.height*2 - 1)); ray.setFromCamera(v2, camera); return ray.intersectObjects(hits)[0]; };
  const slide = e => { const h = cast(e); if (h && h.object === items[now].body.userData.glass) game.to(h.uv.x); };
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, x0: e.clientX, at: e.timeStamp, far: 0 }; if (playing) slide(e); });
  addEventListener('pointermove', e => {
    if (playing) { if (e.target === canvas) slide(e); return; }
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y; down.x = e.clientX; down.y = e.clientY; down.far += Math.abs(dx) + Math.abs(dy);
    spin += dx*.0085; vel.s = dx*.0085; if (e.pointerType === 'mouse') tilt = Math.max(-.5, Math.min(.6, tilt + dy*.005)); dirty = true;
  });
  addEventListener('pointerup', e => {
    const far = down ? e.clientX - down.x0 : 0;
    // a quick swipe brings the next one forward; a slow drag turns the one in front
    if (down && !playing && e.timeStamp - down.at < 320 && Math.abs(far) > 45) { down = null; onPick(now - Math.sign(far)); return; }
    if (down && down.far < 7 && e.target === canvas) { const h = cast(e); if (h) { const i = h.object.userData.i; if (i !== now) onPick(i); else if (projects[i].game && !playing) onPlay(); } } down = null; });
  addEventListener('pointercancel', () => { down = null; });

  const damp = (a, b, k, dt) => a + (b - a)*(calm ? 1 : 1 - Math.exp(-k*dt));
  return {
    size, turn(a) { spin += a; dirty = true; },
    pick(i) { now = i; spin = 0; tilt = 0; vel.s = 0; turnT = 0; dirty = true; },
    play(on) { playing = on; if (on) { spin = tilt = 0; } canvas.style.touchAction = on ? 'none' : ''; dirty = true; },
    frame(dt) {
      if (playing && items[now].mat.map) items[now].mat.map.needsUpdate = true;
      const n = items.length; let moving = playing || !!down; turnT += dt;
      if (!down) { spin += vel.s; vel.s *= Math.exp(-dt*4); if (Math.abs(vel.s) > 1e-4) moving = true; }
      for (let i = 0; i < n; i++) {
        const it = items[i]; let off = i - now; if (off > n/2) off -= n; if (off < -n/2) off += n;
        const before = it.at; if (Math.abs(off - it.at) > n/2) it.at += off > it.at ? n : -n; it.at = damp(it.at, off, 5.5, dt); if (Math.abs(it.at - before) > 1e-4) moving = true;
        const a = it.at, d = Math.min(1, Math.abs(a)), lap = it.p.kind === 'laptop';
        it.g.position.set(Math.sign(a)*(d*3.1 + Math.max(0, Math.abs(a) - 1)*1.6), -d*.1, -d*4.4 - Math.max(0, Math.abs(a) - 1)*2);
        const rest = lap ? -.42 : -.5, wantY = i === now ? (playing ? 0 : rest + spin) : -Math.sign(a)*.5, wantX = i === now ? (playing ? 0 : .16 + tilt) : .1;
        const y0 = it.g.rotation.y; it.g.rotation.y = damp(y0, wantY, 9, dt); it.g.rotation.x = damp(it.g.rotation.x, wantX, 9, dt); if (Math.abs(it.g.rotation.y - y0) > 1e-4) moving = true;
        const sc = i === now && !lap ? zoom : 1; it.g.scale.setScalar(damp(it.g.scale.x, sc, 6, dt));
        it.mat.color.setScalar(1 - d*.72); it.g.visible = Math.abs(a) < 1.9;
        // a long page scrolls down its screen once when it comes to the front
        const room = it.mat.userData.room; if (room && it.mat.map) { const t = i === now && !calm ? Math.max(0, Math.min(1, (turnT - 1.2)/9)) : 0, k = Math.sin(t*Math.PI)**2; if (t > 0 && t < 1) moving = true; it.mat.map.offset.y = room*(1 - k); }
      }
      if (moving || dirty) { renderer.render(scene, camera); dirty = moving; }
    },
  };
}
