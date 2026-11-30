// Majster — widok 3D: scena three.js, kamera, nawigacja i płyta drukarki. Milimetry, oś Z w górę.
// Rysuje tylko wtedy, gdy coś się zmieniło (redraw). Tabela ruchów jest w ARCHITEKTURA.md.
import * as THREE from './vendor/three.module.js';

export const BED = 256;          // płyta Bambu Lab P1S
const FOV = 35, ROT = 0.006, LIM = 1.55, NEAREST = 8;   // NEAREST: najbliżej, jak kamera podjeżdża do celu (mm)
const PAD_ROT = 0.6, WHEEL = 0.0018, PINCH = 0.0072;    // czułość gładzika, kółka i szczypania jak w Modo
const COL = {
  light: { paper: '#efede8', bed: '#e3e0d8', line: '#cbc7bd' },
  dark: { paper: '#1d1d1c', bed: '#2a2a28', line: '#3d3d3a' },
};

export class Viewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 1, 5000);
    this.cam.up.set(0, 0, 1);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4c8, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(0.45, -0.55, 0.8); this.scene.add(sun);
    this.content = new THREE.Group(); this.scene.add(this.content);   // tu trafią części przepisu
    this.bed = this.makeBed(); this.scene.add(this.bed);
    this.ray = new THREE.Raycaster();
    this.pending = false; this.frames = 0; this.fitted = false; this.moved = false; this.zoomAim = null;
    this.theme('light');
    this.bindInput();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    // zmiana gęstości pikseli (inny ekran, skala systemu) nie zmienia rozmiaru widoku, więc ResizeObserver jej nie widzi
    const watch = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { this.resize(); watch(); }, { once: true });
    watch();
    canvas.addEventListener('webglcontextrestored', () => this.redraw());   // three.js odtwarza kontekst, ale sam nie rysuje
  }

  makeBed() {
    const g = new THREE.Group(), h = BED / 2, pts = [];
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(BED, BED), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    for (let i = -h; i <= h; i += 32) pts.push(i, -h, 0, i, h, 0, -h, i, 0, h, i, 0);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial());
    g.add(plate, lines); g.position.z = -0.05;   // tuż pod częściami, żeby ich spód nie migotał
    this.plate = plate; this.lines = lines;
    return g;
  }

  theme(name) {
    const c = COL[name];
    this.scene.background = new THREE.Color(c.paper); this.plate.material.color.set(c.bed); this.lines.material.color.set(c.line);
    this.redraw();
  }

  resize() {
    const w = this.canvas.parentElement.clientWidth, h = this.canvas.parentElement.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    // dopóki nikt nie ruszył kamery, całość zostaje w kadrze
    if (!this.moved) this.fit(!this.fitted);
    this.fitted = true;
    this.draw();   // setSize czyści obraz; rysujemy od razu, żeby nie mignęła pusta klatka
  }
  draw() { this.frames++; this.renderer.render(this.scene, this.cam); }

  redraw() {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => { this.pending = false; this.draw(); });
  }

  /* ---------- kamera ---------- */
  bounds() {
    const b = new THREE.Box3().setFromObject(this.content);
    return b.isEmpty() ? new THREE.Box3().setFromObject(this.bed) : b;
  }
  axes() {
    this.cam.updateMatrixWorld();
    const m = this.cam.matrixWorld;
    return { r: new THREE.Vector3().setFromMatrixColumn(m, 0), u: new THREE.Vector3().setFromMatrixColumn(m, 1), f: this.cam.getWorldDirection(new THREE.Vector3()) };
  }
  look(f) { this.cam.lookAt(this.cam.position.clone().add(f)); this.cam.updateMatrixWorld(); }
  // Pokaż wszystko: kierunek patrzenia zostaje, chyba że iso = true (start, z ukosa)
  fit(iso) {
    const b = this.bounds(), c = b.getCenter(new THREE.Vector3());
    if (iso) this.look(new THREE.Vector3(-1, 1, -0.82).normalize());
    const { r, u, f } = this.axes(), t = Math.tan(FOV * Math.PI / 360);
    let d = 1;
    for (let i = 0; i < 8; i++) {
      const q = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).sub(c);
      d = Math.max(d, Math.abs(q.dot(u)) / t - q.dot(f), Math.abs(q.dot(r)) / (t * this.cam.aspect) - q.dot(f));
    }
    this.cam.position.copy(c).addScaledVector(f, -d * 1.06);
    this.cam.updateMatrixWorld();
    this.moved = false; this.zoomAim = null; this.redraw();
  }
  orbit(dx, dy) {
    const pivot = this.bounds().getCenter(new THREE.Vector3()), { r, f } = this.axes();
    const now = Math.asin(Math.max(-1, Math.min(1, f.z)));
    const pitch = Math.max(-LIM, Math.min(LIM, now - dy * ROT)) - now;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -dx * ROT)
      .multiply(new THREE.Quaternion().setFromAxisAngle(r, pitch));
    this.cam.position.sub(pivot).applyQuaternion(q).add(pivot);
    this.look(f.applyQuaternion(q));
    this.moved = true; this.zoomAim = null; this.redraw();
  }
  // p — chwycony punkt (bez niego punkt na środku widoku); na jego głębokości widok idzie równo z kursorem
  pan(dx, dy, p = this.pointAt(this.w / 2, this.h / 2)) {
    const { r, u, f } = this.axes(), d = Math.max(1, p.clone().sub(this.cam.position).dot(f));
    const s = 2 * d * Math.tan(FOV * Math.PI / 360) / this.h;
    this.cam.position.addScaledVector(r, -dx * s).addScaledVector(u, dy * s);
    this.cam.updateMatrixWorld();
    this.moved = true; this.zoomAim = null; this.redraw();
  }
  // Punkt sceny pod miejscem (x, y) widoku; w pustym miejscu — na głębokości środka modelu
  pointAt(x, y) {
    this.cam.updateMatrixWorld();
    this.ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam);
    const hit = this.ray.intersectObjects([this.content, this.plate], true)[0];
    if (hit) return hit.point;
    const f = this.cam.getWorldDirection(new THREE.Vector3());
    const d = Math.max(NEAREST, this.bounds().getCenter(new THREE.Vector3()).sub(this.cam.position).dot(f));
    return this.ray.ray.at(d / this.ray.ray.direction.dot(f), new THREE.Vector3());
  }
  // k > 1 przybliża. Cel jest wspólny dla jednego ruchu kółkiem, żeby widok nie przeskakiwał między powierzchniami.
  zoom(x, y, k) {
    const now = performance.now(), a = this.zoomAim;
    if (!a || now - a.t > 250 || a.x !== x || a.y !== y) this.zoomAim = { x, y, p: this.pointAt(x, y) };
    this.zoomAim.t = now;
    const to = this.zoomAim.p.clone().sub(this.cam.position), d = to.length();
    const left = Math.min(4000, d / k);
    if (k > 1 && left < NEAREST) { if (d <= NEAREST) return; this.cam.position.addScaledVector(to, 1 - NEAREST / d); }
    else this.cam.position.addScaledVector(to, 1 - left / d);
    this.cam.updateMatrixWorld();
    this.moved = true; this.redraw();
  }

  /* ---------- mysz i gładzik ---------- */
  // Kółko myszy skacze po 120 jednostek i nie rusza się w bok. Gładzik wysyła drobne ruchy, ale czasem trafi dokładnie
  // w wielokrotność 120, dlatego w trakcie jednego ruchu na gładziku takie zdarzenie nadal należy do gładzika.
  wheel(e, x, y, now) {
    const line = e.deltaMode === 1 ? 33 : 1;
    if (e.ctrlKey) {   // szczypanie (przeglądarka zgłasza je z Ctrl) albo Ctrl + kółko; ograniczenie, żeby kółko nie skakało
      this.zoom(x, y, Math.exp(-Math.max(-40, Math.min(40, e.deltaY * line)) * PINCH));
      return;
    }
    const looks = e.deltaMode !== 0 || (e.deltaX === 0 && !!e.wheelDeltaY && Math.abs(e.wheelDeltaY) % 120 === 0);
    const last = this.wheelLast, mouse = looks && !(e.deltaMode === 0 && last && !last.mouse && now - last.t < 250);
    this.wheelLast = { mouse, t: now };
    if (mouse) this.zoom(x, y, Math.exp(-(e.deltaY || e.deltaX) * line * WHEEL));
    else if (e.shiftKey) this.pan(-e.deltaX, -e.deltaY);
    else this.orbit(-e.deltaX * PAD_ROT, -e.deltaY * PAD_ROT);
  }
  bindInput() {
    const el = this.canvas;
    const at = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('wheel', e => {
      e.preventDefault();
      const [x, y] = at(e);
      this.wheel(e, x, y, performance.now());
    }, { passive: false });
    let drag = null;
    el.addEventListener('pointerdown', e => {
      if (drag || e.button > 2) return;
      e.preventDefault();   // środkowy przycisk nie włącza przewijania na Windows
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, pan: e.button === 2, p: this.pointAt(...at(e)) };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      if (!dx && !dy) return;
      if (drag.pan || e.shiftKey) this.pan(dx, dy, drag.p); else this.orbit(dx, dy);
    });
    const end = e => { if (drag && e.pointerId === drag.id) drag = null; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
}
