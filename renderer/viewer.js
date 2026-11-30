// Majster — widok 3D: scena three.js, kamera, nawigacja i płyta drukarki. Milimetry, oś Z w górę.
// Rysuje tylko wtedy, gdy coś się zmieniło (redraw). Tabela ruchów jest w ARCHITEKTURA.md.
import * as THREE from './vendor/three.module.js';
import { razy, przesun, obrocZ } from './macierze.js';

export const BED = 256;          // płyta Bambu Lab P1S
const FOV = 35, ROT = 0.006, LIM = 1.55, NEAREST = 8;   // NEAREST: najbliżej, jak kamera podjeżdża do celu (mm)
const PAD_ROT = 0.6, WHEEL = 0.0018, PINCH = 0.0072;    // czułość gładzika, kółka i szczypania jak w Modo
// kolory z makiety; „x…” to wypełnienie przekroju
const COL = {
  light: { paper: '#efede8', bed: '#e3e0d8', line: '#cbc7bd', polowka: '#e4e1d8', polowka2: '#cbc7bb', docisk: '#7fb0a3', folia: '#f08a2c', klosz: '#9a978e',
    edge: '#3a3935', xpolowka: '#8d887a', xpolowka2: '#777264', xdocisk: '#12806a', xfolia: '#f08a2c', xklosz: '#9a978e' },
  dark: { paper: '#1d1d1c', bed: '#2a2a28', line: '#3d3d3a', polowka: '#a9a69d', polowka2: '#88857c', docisk: '#4f8f80', folia: '#f08a2c', klosz: '#8d8d89',
    edge: '#0f0f0e', xpolowka: '#dedacf', xpolowka2: '#c4c0b4', xdocisk: '#7fd0bd', xfolia: '#f08a2c', xklosz: '#8d8d89' },
};
export const kolor = (motyw, nazwa) => COL[motyw][nazwa];
const CZAS = 420;   // rozsuwanie części (ms)

export class Viewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.localClippingEnabled = true;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 1, 5000);
    this.cam.up.set(0, 0, 1);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d4c8, 1.7));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(0.45, -0.55, 0.8); this.scene.add(sun);
    this.content = new THREE.Group(); this.scene.add(this.content);   // części przepisu i kontekst
    this.caps = new THREE.Group(); this.scene.add(this.caps);          // wypełnienie przekroju (kursor go nie trafia)
    this.egz = []; this.zasoby = []; this.tryb = 'zlozone'; this.ex = 0; this.exTo = 0; this.anim = 0;
    this.ciecie = { on: false, kat: 30, odl: 0, strona: 1 }; this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.bed = this.makeBed(); this.scene.add(this.bed);
    this.ray = new THREE.Raycaster();
    this.pending = false; this.frames = 0; this.fitted = false; this.moved = false; this.zoomAim = null;
    this.bed.visible = false; this.motyw = 'light'; this.theme('light');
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
    const c = COL[name]; this.motyw = name;
    for (const m of this.zasoby) if (m.isMaterial && m.userData.kolor) m.color.set(c[m.userData.kolor]);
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

  /* ---------- części, widoki i przekrój ---------- */
  macierz(e, ex) {
    if (this.tryb === 'stol' && !e.kontekst) return razy(e.s.plyta, e.druk);
    const [x, y, z] = e.s.rozsun;
    return razy(przesun(x * ex, y * ex, z * ex), e.s.zlozone, obrocZ((e.s.obrocRozlozone || 0) * ex));
  }
  // w — wynik z geometria.js; stare siatki i materiały zwalniamy
  ustaw(w) {
    for (const x of this.zasoby) x.dispose();
    this.zasoby = []; this.egz = []; this.content.clear(); this.caps.clear(); this._box = null; this.zoomAim = null;
    const C = COL[this.motyw], mat = (K, k, o = {}) => { const m = new K({ color: C[k], ...o }); m.userData.kolor = k; this.zasoby.push(m); return m; };
    const capGeo = new THREE.PlaneGeometry(2000, 2000); this.zasoby.push(capGeo);
    const dodaj = (c, s, k, kontekst) => {
      const i = this.egz.length + 1;
      const mesh = new THREE.Mesh(c.geo, mat(THREE.MeshLambertMaterial, k, kontekst
        ? { flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: c.krycie, depthWrite: false }
        : { flatShading: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      const el = [mesh];
      if (c.lin) el.push(new THREE.LineSegments(c.lin, mat(THREE.LineBasicMaterial, 'edge', { transparent: true, opacity: 0.42 })));
      if (kontekst) mesh.renderOrder = 100;
      // przekrój: tylne ścianki dodają, przednie odejmują; gdzie wynik jest różny od zera, płaszczyzna tnie bryłę
      const licz = (side, op) => { const m = new THREE.MeshBasicMaterial({ side, depthWrite: false, depthTest: false, colorWrite: false, stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });
        this.zasoby.push(m); const x = new THREE.Mesh(c.geo, m); x.renderOrder = i; return x; };
      const st = [licz(THREE.BackSide, THREE.IncrementWrapStencilOp), licz(THREE.FrontSide, THREE.DecrementWrapStencilOp)];
      const cap = new THREE.Mesh(capGeo, mat(THREE.MeshBasicMaterial, 'x' + k, { side: THREE.DoubleSide, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
        stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp }));
      for (const x of [...st, cap]) x.frustumCulled = false;   // pominięcie jednego z nich zepsułoby wypełnienie następnej części
      cap.renderOrder = i + 0.5; cap.onAfterRender = rr => rr.clearStencil();
      for (const x of [...el, ...st]) x.matrixAutoUpdate = false;
      this.content.add(...el); this.caps.add(...st, cap);
      this.egz.push({ s, druk: c.druk, geo: c.geo, kontekst, mesh, el, st, cap });
    };
    const geo = c => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c.v, 3)); g.setIndex(new THREE.BufferAttribute(c.t, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); this.zasoby.push(g); return g; };
    for (const c of w.czesci) {
      const lin = new THREE.BufferGeometry(); lin.setAttribute('position', new THREE.BufferAttribute(c.linie, 3)); this.zasoby.push(lin);
      const o = { geo: geo(c), lin, druk: c.druk };
      c.sztuki.forEach((s, i) => dodaj(o, s, c.kolor[i % c.kolor.length], false));
    }
    for (const c of w.kontekst) dodaj({ geo: geo(c), krycie: c.krycie }, c, c.kolor, true);
    this.przekroj({}); this.polozenia();
  }
  polozenia() {
    for (const e of this.egz) {
      const m = this.macierz(e, this.ex);
      for (const x of [...e.el, ...e.st]) { x.matrix.fromArray(m); x.matrixWorldNeedsUpdate = true; }
      e.mesh.visible = !e.kontekst || this.tryb !== 'stol';
      for (const x of [...e.st, e.cap]) x.visible = this.ciecie.on && e.mesh.visible;
    }
    this.redraw();
  }
  widok(tryb) {
    const zStolu = this.tryb === 'stol' || tryb === 'stol';
    this.tryb = tryb; this.exTo = tryb === 'rozlozone' ? 1 : 0; this.bed.visible = tryb === 'stol'; this._box = null;
    cancelAnimationFrame(this.anim);
    if (zStolu || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.ex = this.exTo; this.polozenia(); }
    else {
      const od = this.ex, t0 = performance.now();
      const krok = t => { const k = Math.min(1, Math.max(0, (t - t0) / CZAS)); this.ex = od + (this.exTo - od) * (1 - (1 - k) ** 3); this.polozenia(); if (k < 1) this.anim = requestAnimationFrame(krok); };
      this.anim = requestAnimationFrame(krok);
    }
    this.fit();
  }
  // zmiana: { on, kat (stopnie), odl (mm), strona (1 albo -1) }
  przekroj(zmiana) {
    const c = Object.assign(this.ciecie, zmiana), a = c.kat * Math.PI / 180, n = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(c.strona);
    this.plane.normal.copy(n); this.plane.constant = -c.odl * c.strona;
    const tnij = c.on ? [this.plane] : null;
    for (const e of this.egz) {
      for (const x of [...e.el, ...e.st]) x.material.clippingPlanes = tnij;
      e.cap.position.copy(n).multiplyScalar(c.odl * c.strona); e.cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    }
    this.zoomAim = null; this.polozenia();
  }

  /* ---------- kamera ---------- */
  bounds() {
    if (!this._box) this._box = this.liczBox();
    return this._box;
  }
  liczBox() {
    const h = BED / 2;
    if (this.tryb === 'stol' || !this.egz.length) return new THREE.Box3(new THREE.Vector3(-h, -h, 0), new THREE.Vector3(h, h, 0));
    const czesci = new THREE.Box3(), tlo = new THREE.Box3(), m = new THREE.Matrix4();
    for (const e of this.egz) (e.kontekst ? tlo : czesci).union(e.geo.boundingBox.clone().applyMatrix4(m.fromArray(this.macierz(e, this.exTo))));
    // z kontekstu (klosza) bierzemy do kadru tylko kawałek, żeby części były duże
    if (!tlo.isEmpty() && tlo.min.z < czesci.min.z) czesci.min.z += 0.35 * (tlo.min.z - czesci.min.z);
    return czesci;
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
    const cel = this.egz.filter(e => !e.kontekst).map(e => e.mesh); if (this.bed.visible) cel.push(this.plate);
    if (this.ciecie.on) {   // patrząc od strony przekroju, celujemy w jego płaszczyznę
      const q = this.plane.distanceToPoint(this.cam.position) < 0 && this.ray.ray.intersectPlane(this.plane, new THREE.Vector3());
      if (q && this.bounds().clone().expandByScalar(8).containsPoint(q)) return q;
    }
    const hit = this.ray.intersectObjects(cel, false).find(h => !this.ciecie.on || h.object === this.plate || this.plane.distanceToPoint(h.point) >= 0);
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
