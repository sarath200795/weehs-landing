import * as THREE from '../vendor/three.module.js';

const MODULES = [
  { id: 'fm', label: 'FM', fill: '#E23B2F', accent: '#FFD2CC' },
  { id: 'he', label: 'LO', fill: '#1D1B17', accent: '#FFCC1A' },
  { id: 'pw', label: 'PT', fill: '#F97316', accent: '#FFE0C2' },
  { id: 'ia', label: 'ISO', fill: '#2563EB', accent: '#D6E4FF' },
  { id: 'hr', label: 'HI', fill: '#4338CA', accent: '#DDD6FE' },
  { id: 'os', label: 'OHS', fill: '#111111', accent: '#FD4E25' }
];

function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function beveledTile(size, depth, radius) {
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(size, size, radius), {
    depth,
    bevelEnabled: true,
    bevelThickness: radius * 0.35,
    bevelSize: radius * 0.28,
    bevelSegments: 4,
    curveSegments: 10
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeLabelTexture(label, fill, accent) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(8, 8, 240, 240, 52);
  g.fill();
  g.fillStyle = accent;
  g.font = '700 72px Inter, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 128, 132);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeCubeTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(256, 78);
  g.lineTo(404, 162);
  g.lineTo(256, 246);
  g.lineTo(108, 162);
  g.closePath();
  g.fill();
  g.fillStyle = '#fff4ef';
  g.beginPath();
  g.moveTo(108, 162);
  g.lineTo(256, 246);
  g.lineTo(256, 414);
  g.lineTo(108, 330);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffd8cc';
  g.beginPath();
  g.moveTo(404, 162);
  g.lineTo(256, 246);
  g.lineTo(256, 414);
  g.lineTo(404, 330);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function curvePoints(side, index, total) {
  const y = THREE.MathUtils.lerp(-1.55, 1.55, index / (total - 1));
  const z = Math.sin(index * 0.9) * 0.35;
  if (side < 0) {
    return [
      new THREE.Vector3(-7.4, y * 1.35, z - 0.4),
      new THREE.Vector3(-3.6, y * 0.7, z),
      new THREE.Vector3(-1.3, y * 0.18, 0.05),
      new THREE.Vector3(0, 0, 0.12)
    ];
  }
  return [
    new THREE.Vector3(0, 0, 0.12),
    new THREE.Vector3(1.3, y * 0.18, 0.05),
    new THREE.Vector3(3.6, y * 0.7, z),
    new THREE.Vector3(7.4, y * 1.35, z - 0.4)
  ];
}

export function initHero3D(canvas, options = {}) {
  const reduced = !!options.reducedMotion;
  const hero = canvas.closest('.hero');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    return null;
  }
  if (!renderer.getContext()) return null;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.set(0, 0.05, 10.2);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(3.2, 4.4, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffd2c4, 0.55);
  fill.position.set(-4, -1.2, 3);
  scene.add(fill);
  const rim = new THREE.PointLight(0xfd4e25, 8, 16);
  rim.position.set(0, 0.2, 2.4);
  scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);

  const cubeMat = new THREE.MeshPhysicalMaterial({
    color: 0xfd4e25,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.7,
    clearcoatRoughness: 0.22
  });
  const cube = new THREE.Mesh(beveledTile(1.55, 0.42, 0.28), cubeMat);
  root.add(cube);

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 1.22),
    new THREE.MeshBasicMaterial({
      map: makeCubeTexture(),
      transparent: true,
      depthTest: false
    })
  );
  badge.position.z = 0.42;
  badge.renderOrder = 2;
  cube.add(badge);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 24, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfd4e25,
      transparent: true,
      opacity: 0.12
    })
  );
  root.add(glow);

  const curveMat = new THREE.MeshBasicMaterial({
    color: 0xfd4e25,
    transparent: true,
    opacity: 0.78
  });
  for (let i = 0; i < 9; i += 1) {
    [-1, 1].forEach((side) => {
      const curve = new THREE.CatmullRomCurve3(curvePoints(side, i, 9));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.012, 6, false), curveMat);
      root.add(tube);
    });
  }

  const tiles = MODULES.map((mod, i) => {
    const group = new THREE.Group();
    const fill = new THREE.Color(mod.fill);
    const body = new THREE.Mesh(
      beveledTile(0.86, 0.18, 0.18),
      new THREE.MeshPhysicalMaterial({
        color: fill,
        roughness: 0.32,
        metalness: 0.06,
        clearcoat: 0.55,
        clearcoatRoughness: 0.28
      })
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({
        map: makeLabelTexture(mod.label, mod.fill, mod.accent),
        transparent: true
      })
    );
    face.position.z = 0.2;
    group.add(body);
    group.add(face);
    const angle = (i / MODULES.length) * Math.PI * 2;
    group.userData = {
      angle,
      radius: 3.15 + (i % 2) * 0.22,
      y: Math.sin(angle) * 0.85,
      speed: 0.18 + (i % 3) * 0.04,
      bob: 0.08 + (i % 2) * 0.04
    };
    root.add(group);
    return group;
  });

  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let scrollDepth = 0;
  let raf = 0;
  let running = true;

  function resize() {
    const parent = canvas.parentElement;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  }

  function onPointer(e) {
    const r = canvas.getBoundingClientRect();
    target.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    target.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  }

  function onScroll() {
    const max = Math.max(window.innerHeight, 1);
    scrollDepth = Math.min(window.scrollY / max, 1.2);
  }

  function placeTiles(t) {
    tiles.forEach((tile, i) => {
      const d = tile.userData;
      const a = d.angle + (reduced ? 0 : t * d.speed);
      tile.position.set(
        Math.cos(a) * d.radius,
        d.y + Math.sin(t * 1.1 + i) * (reduced ? 0 : d.bob),
        Math.sin(a) * 0.55
      );
      tile.rotation.y = -a * 0.25;
      tile.rotation.x = Math.sin(t + i) * (reduced ? 0 : 0.08);
    });
  }

  function frame(now) {
    if (!running) return;
    const t = now * 0.001;
    pointer.x += (target.x - pointer.x) * 0.06;
    pointer.y += (target.y - pointer.y) * 0.06;
    if (!reduced) {
      cube.rotation.y = Math.sin(t * 0.45) * 0.16;
      cube.rotation.x = Math.sin(t * 0.32) * 0.05;
      cube.position.y = Math.sin(t * 0.9) * 0.05;
      glow.scale.setScalar(1 + Math.sin(t * 1.4) * 0.04);
    }
    placeTiles(t);
    root.rotation.y = pointer.x * 0.18;
    root.rotation.x = -pointer.y * 0.1;
    camera.position.z = 10.2 + scrollDepth * 1.1;
    camera.position.y = 0.15 - scrollDepth * 0.25;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }

  resize();
  placeTiles(0);
  renderer.render(scene, camera);
  hero && hero.classList.add('is-webgl');

  window.addEventListener('resize', resize);
  window.addEventListener('scroll', onScroll, { passive: true });
  canvas.addEventListener('pointermove', onPointer);
  onScroll();

  if (reduced) {
    renderer.render(scene, camera);
  } else {
    raf = requestAnimationFrame(frame);
  }

  return {
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      renderer.dispose();
    }
  };
}

function boot() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const api = initHero3D(canvas, { reducedMotion });
  if (!api) {
    canvas.remove();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
