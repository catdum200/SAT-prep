/**
 * The app's two three.js moments, each on its own small canvas:
 *
 *   mountSheet(host, data)  the answer sheet on Today: one bubble per lesson,
 *                           filled once it is learned, and a pencil at the next
 *   burst()                 filled bubbles tossed up when a set is finished
 *
 * Nothing imports this file up front. Pages import it once they have drawn,
 * so three.js never delays a page, and everything works without it: no
 * WebGL, or "reduce motion" switched on, just means no scene. A scene draws
 * only while something is moving, and stops when hidden or scrolled away.
 */

export function motionAllowed() {
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

let library = null;
const three = () => (library ||= import('./vendor/three.min.js').catch((error) => { library = null; throw error; }));

/** Runs when the browser has a spare moment, so the page itself comes first. */
const whenIdle = () => new Promise((resolve) => {
  if (window.requestIdleCallback) window.requestIdleCallback(resolve, { timeout: 1200 });
  else setTimeout(resolve, 200);
});

const small = () => window.matchMedia?.('(max-width: 620px)').matches;
const clamp = (x) => Math.min(1, Math.max(0, x));
const easeOut = (t) => 1 - (1 - clamp(t)) ** 3;
const easeInOut = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

const COLORS = {
  light: { paper: 0xfcfdfb, ring: 0x9db3a4, fill: 0x2b2d31, wood: 0xe2c79c, body: 0x4f7a64, band: 0xb9c2bb, eraser: 0xc98a80, sky: 0xffffff, ground: 0xc9d4cb },
  dark: { paper: 0x31363b, ring: 0x6f7f75, fill: 0xe8ece7, wood: 0xd9bd92, body: 0x7fae95, band: 0x8d968f, eraser: 0xc98a80, sky: 0xdfe8e2, ground: 0x23262a },
};
const palette = () => COLORS[document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'];

function makeRenderer(T, host, { shadows = false } = {}) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small() ? 1.5 : 2));
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);
  return renderer;
}

/** Frees everything on the graphics card, including the context itself. */
function destroy(renderer, scene) {
  scene.traverse((o) => {
    o.geometry?.dispose();
    if (o.material) o.material.dispose();
    o.dispose?.();
  });
  renderer.dispose();
  renderer.forceContextLoss();
  renderer.domElement.remove();
}

/* ------------------------------------------------------------- the sheet */

const ROWS = 8;
const STEP = 1;

/**
 * Where each bubble goes: one block of columns per section, a gap between.
 * `sections` is a list of lists of { learned }.
 */
export function sheetLayout(sections) {
  const spots = [];
  let x = 0;
  sections.forEach((list, s) => {
    if (s) x += 0.9;
    list.forEach((item, i) => {
      spots.push({ x: x + Math.floor(i / ROWS) * STEP, z: (i % ROWS) * STEP, learned: Boolean(item.learned), id: item.id });
    });
    x += Math.ceil(list.length / ROWS) * STEP;
  });
  const width = Math.max(0, x - STEP);
  for (const p of spots) { p.x -= width / 2; p.z -= ((ROWS - 1) * STEP) / 2; }
  return { spots, width, depth: (ROWS - 1) * STEP };
}

function buildPencil(T, c) {
  // Points down: the tip is at the origin, the pencil runs up the y axis.
  const mat = (color, roughness = 0.6) => new T.MeshStandardMaterial({ color, roughness, metalness: 0 });
  const part = (geometry, material, y) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.y = y;
    mesh.castShadow = true;
    return mesh;
  };
  const down = (g) => g.rotateX(Math.PI);
  const pencil = new T.Group();
  const parts = {
    tip: part(down(new T.ConeGeometry(0.13, 0.42, 12)), mat(0x2b2d31, 0.4), 0.21),
    wood: part(new T.CylinderGeometry(0.4, 0.13, 0.86, 12), mat(c.wood, 0.8), 0.85),
    body: part(new T.CylinderGeometry(0.42, 0.42, 3.4, 6), mat(c.body, 0.42), 2.98),
    band: part(new T.CylinderGeometry(0.43, 0.43, 0.55, 20), mat(c.band, 0.3), 4.95),
    eraser: part(new T.CylinderGeometry(0.4, 0.42, 0.6, 20), mat(c.eraser, 0.9), 5.5),
  };
  pencil.add(...Object.values(parts));
  return { pencil, parts };
}

async function sheetScene(host, { sections, nextId }, alive) {
  const T = await three();
  if (!alive()) return null;

  let c = palette();
  const { spots, width, depth } = sheetLayout(sections);
  const next = spots.find((p) => p.id === nextId) || spots.find((p) => !p.learned) || null;
  const learned = spots.filter((p) => p.learned);

  const renderer = makeRenderer(T, host, { shadows: true });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 2, 1, 120);
  const desk = new T.Group();
  scene.add(desk);

  const sky = new T.HemisphereLight(c.sky, c.ground, 2.1);
  const sun = new T.DirectionalLight(0xffffff, 2);
  sun.position.set(-9, 18, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small() ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 50 });
  sun.shadow.radius = 5;
  scene.add(sky, sun);

  const paper = new T.Mesh(new T.BoxGeometry(width + 2.6, 0.22, depth + 2.4),
    new T.MeshStandardMaterial({ color: c.paper, roughness: 0.95 }));
  paper.position.y = -0.11;
  paper.receiveShadow = true;
  desk.add(paper);

  const at = new T.Object3D();
  const place = (mesh, i, p, y, scale) => {
    at.position.set(p.x, y, p.z);
    at.scale.set(scale, scale, scale);
    at.updateMatrix();
    mesh.setMatrixAt(i, at.matrix);
  };
  const rings = new T.InstancedMesh(new T.TorusGeometry(0.34, 0.032, 6, 28).rotateX(Math.PI / 2),
    new T.MeshStandardMaterial({ color: c.ring, roughness: 0.9 }), spots.length);
  spots.forEach((p, i) => place(rings, i, p, 0.01, 1));
  const fills = new T.InstancedMesh(new T.SphereGeometry(0.35, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.26, 1),
    new T.MeshStandardMaterial({ color: c.fill, roughness: 0.45 }), Math.max(1, learned.length));
  fills.count = learned.length;
  fills.castShadow = true;
  desk.add(rings, fills);

  const { pencil, parts } = buildPencil(T, c);
  pencil.visible = Boolean(next);
  desk.add(pencil);

  /* ---------------- movement ---------------- */

  const INTRO = 1.7; // seconds
  let clock = 0;
  let last = 0;
  let frame = 0;
  let visible = true;
  const look = { x: 0, y: 0, toX: 0, toY: 0 };

  function pose(t) {
    const rise = easeOut(t / 0.9);
    desk.rotation.set(mix(0.5, 0, rise) + look.y * 0.05, mix(-0.3, -0.12, rise) + look.x * 0.09, 0);
    desk.position.y = mix(-2.4, 0, rise);

    // Learned bubbles fill in from left to right.
    learned.forEach((p, i) => {
      const start = 0.35 + (i / Math.max(1, learned.length)) * 0.7;
      place(fills, i, p, 0, Math.max(0.001, easeOut((t - start) / 0.3)));
    });
    fills.instanceMatrix.needsUpdate = true;

    if (next) {
      const land = easeInOut((t - 0.5) / 0.9);
      // Two small circles, as if starting to fill the bubble, then it lifts.
      const scribble = clamp((t - 1.4) / 0.9);
      const turn = scribble * Math.PI * 4;
      const reach = 0.14 * Math.sin(scribble * Math.PI);
      const lift = easeInOut((t - 2.3) / 0.6) * 0.5;
      pencil.position.set(
        next.x + mix(5, 0, land) + Math.cos(turn) * reach,
        mix(6, 0.06, land) + lift,
        next.z + mix(2, 0, land) + Math.sin(turn) * reach);
      pencil.rotation.set(-0.5, 0.2, -0.62);
    }
  }
  const END = next ? INTRO + 1.3 : INTRO;

  function draw(now) {
    frame = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    clock = Math.min(END, clock + dt);
    const ease = 1 - Math.exp(-dt * 7);
    look.x += (look.toX - look.x) * ease;
    look.y += (look.toY - look.y) * ease;
    pose(clock);
    renderer.render(scene, camera);
    const settling = Math.abs(look.toX - look.x) + Math.abs(look.toY - look.y) > 0.002;
    if (clock < END || settling) wake();
    else last = 0;
  }
  function wake() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // Far enough back for the sheet to fit whichever way is tighter.
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const far = Math.max((width + 6.6) / 2 / (tan * camera.aspect), (depth + 6) / 2 / tan * 0.9);
    camera.position.set(0, far * 0.78, far * 0.66);
    camera.lookAt(0, 0.9, 0);
    camera.updateProjectionMatrix();
    wake();
  }

  function recolor() {
    c = palette();
    paper.material.color.set(c.paper);
    rings.material.color.set(c.ring);
    fills.material.color.set(c.fill);
    for (const name of ['wood', 'body', 'band', 'eraser']) parts[name].material.color.set(c[name]);
    sky.color.set(c.sky);
    sky.groundColor.set(c.ground);
    wake();
  }

  const onMove = (event) => {
    if (event.pointerType === 'touch') return;
    look.toX = (event.clientX / window.innerWidth) * 2 - 1;
    look.toY = (event.clientY / window.innerHeight) * 2 - 1;
    wake();
  };
  const onVisible = () => { last = 0; wake(); };
  const sizes = new ResizeObserver(resize);
  const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = 0; wake(); });
  const theme = new MutationObserver(recolor);
  sizes.observe(host);
  sight.observe(host);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('visibilitychange', onVisible);
  resize();

  return () => {
    cancelAnimationFrame(frame);
    visible = false;
    sizes.disconnect();
    sight.disconnect();
    theme.disconnect();
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('visibilitychange', onVisible);
    destroy(renderer, scene);
  };
}

/**
 * Puts the answer sheet in `host` once the page is up. Returns a function that
 * removes it, safe to call at any time (pass it to ctx.onLeave).
 */
export function mountSheet(host, data) {
  let live = true;
  let stop = null;
  if (!motionAllowed()) { host.hidden = true; return () => {}; }
  whenIdle()
    .then(() => (live ? sheetScene(host, data, () => live) : null))
    .then((dispose) => {
      if (!dispose) return;
      if (live) { stop = dispose; host.classList.add('is-ready'); } else dispose();
    })
    .catch((error) => {
      console.info('No 3D here, carrying on without it:', error?.message || error);
      host.hidden = true;
    });
  return () => { live = false; stop?.(); stop = null; };
}

/* ------------------------------------------------------------- the burst */

const PIECES = 34;

/** A short toss of filled bubbles over the page. Never blocks a click. */
export async function burst() {
  if (!motionAllowed() || document.hidden) return;
  const host = document.createElement('div');
  host.className = 'burst';
  host.setAttribute('aria-hidden', 'true');
  try {
    const T = await three();
    document.body.appendChild(host);
    const c = palette();
    const renderer = makeRenderer(T, host);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 60);
    camera.position.z = 20;
    renderer.setSize(window.innerWidth, window.innerHeight);
    const light = new T.DirectionalLight(0xffffff, 2.4);
    light.position.set(-4, 8, 10);
    scene.add(new T.HemisphereLight(c.sky, c.ground, 1.8), light);

    const coin = new T.CylinderGeometry(0.34, 0.34, 0.1, 22).rotateX(Math.PI / 2);
    const mesh = new T.InstancedMesh(coin, new T.MeshStandardMaterial({ roughness: 0.45, transparent: true }), PIECES);
    const shades = [c.fill, c.fill, c.body, c.ring];
    const wide = Math.min(1, camera.aspect);
    const pieces = Array.from({ length: PIECES }, (_, i) => {
      mesh.setColorAt(i, new T.Color(shades[i % shades.length]));
      return {
        x: (Math.random() - 0.5) * 3 * wide, y: -7.5,
        vx: (Math.random() - 0.5) * 13 * wide, vy: 13 + Math.random() * 8,
        rx: Math.random() * 6, ry: Math.random() * 6, spin: 3 + Math.random() * 6,
        size: 0.7 + Math.random() * 0.7,
      };
    });
    scene.add(mesh);

    const at = new T.Object3D();
    const LIFE = 1.9;
    let start = 0;
    await new Promise((resolve) => {
      // If the tab is hidden, frames stop; don't leave the canvas behind.
      const giveUp = setTimeout(resolve, 5000);
      const draw = (now) => {
        start ||= now;
        const t = (now - start) / 1000;
        if (t >= LIFE) { clearTimeout(giveUp); resolve(); return; }
        pieces.forEach((p, i) => {
          at.position.set(p.x + p.vx * t, p.y + p.vy * t - 10.5 * t * t, 0);
          at.rotation.set(p.rx + p.spin * t, p.ry + p.spin * 0.7 * t, 0);
          at.scale.setScalar(p.size);
          at.updateMatrix();
          mesh.setMatrixAt(i, at.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.material.opacity = 1 - easeInOut((t - 1.3) / 0.6);
        renderer.render(scene, camera);
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    });
    destroy(renderer, scene);
  } catch (error) {
    console.info('No 3D here, carrying on without it:', error?.message || error);
  } finally {
    host.remove();
  }
}
