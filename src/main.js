import * as THREE from 'three';
import gsap from 'gsap';
import { PROJECTS } from './data/projects.js';
import { createProjectTexture, drawProjectArt } from './textures/proceduralTextures.js';
import { cardVertexShader, cardFragmentShader } from './shaders/cardShaders.js';
import { AmbientAudio } from './audio/ambientAudio.js';

// ─── Configuration & Live Controls State ──────────────────────────────────────
const COUNT = PROJECTS.length;
const CARD_WIDTH = 2.75;
const CARD_HEIGHT = 1.72;
const CARD_ASPECT = CARD_WIDTH / CARD_HEIGHT;

const DEFAULT_PARAMS = {
  cardSize: 0.94,
  curveStrength: 1.65,
  cornerRadius: 0.085,
  yStep: 0.80,
  spiralRadius: 4.35,
  turns: 1.54,
  speed: 1.0,
  smoothing: 0.08,
  fov: 42,
  bend: 1.0,
  blur: 1.0,
  autoSpin: true,
};

const params = { ...DEFAULT_PARAMS };

function getAngleStep() {
  return (params.turns * Math.PI * 2) / COUNT;
}

// ─── State ────────────────────────────────────────────────────────────────────
let viewMode = 'spiral'; // 'spiral' | 'list'
let isTransitioning = false;
let isMenuOpen = false;
let isControlsOpen = false;
let isModalOpen = false;
let activeModalIndex = 0;
let customMediaHandles = [];
let customObjectUrls = [];
const originalProjects = PROJECTS.map((p) => ({ ...p }));

// Spiral scroll state (infinite modulo loop)
let targetSpiralScroll = 0;
let currentSpiralScroll = 0;
let scrollVelocity = 0;

// List scroll state (bounded vertical scroll)
let targetListScroll = 0;
let currentListScroll = 0;

// Pointer / drag / raycast state
let isDragging = false;
let dragDistance = 0;
let pointerStartX = 0;
let pointerStartY = 0;
let lastPointerX = 0;
let lastPointerY = 0;
let hoveredIndex = -1;
let lastCaptionIndex = -1;

const mouseNDC = new THREE.Vector2(-99, -99);
const parallaxNDC = new THREE.Vector2(0, 0);
const pointerTarget = { x: 0, y: 0 };
const pointerSmooth = { x: 0, y: 0 };

// ─── DOM References ───────────────────────────────────────────────────────────
const canvas = document.getElementById('webgl-canvas');
const loaderEl = document.getElementById('loader');
const loaderPercentEl = document.getElementById('loader-percent');
const logoOrbBtn = document.getElementById('logo-orb');
const btnSpiral = document.getElementById('btn-spiral');
const btnList = document.getElementById('btn-list');
const menuBtn = document.getElementById('menu-btn');
const menuOverlay = document.getElementById('menu-overlay');
const menuBackdrop = document.getElementById('menu-backdrop');
const menuCloseBtn = document.getElementById('menu-close-btn');
const menuEmailBtn = document.getElementById('menu-email-btn');
const controlsBtn = document.getElementById('controls-btn');
const controlsDrawer = document.getElementById('controls-drawer');
const controlsCloseBtn = document.getElementById('controls-close');
const controlsResetBtn = document.getElementById('controls-reset');
const mediaUploadInput = document.getElementById('media-upload-input');
const uploadDropzone = document.getElementById('upload-dropzone');
const uploadStatusEl = document.getElementById('upload-status');
const restoreArtBtn = document.getElementById('restore-art-btn');
const soundBtn = document.getElementById('sound-btn');
const showreelBadge = document.getElementById('showreel-badge');
const showreelMiniCanvas = document.getElementById('showreel-mini-canvas');
const cardCaptionBtn = document.getElementById('card-caption');
const captionThumbCanvas = document.getElementById('caption-thumb-canvas');
const captionTitleEl = document.getElementById('caption-title');
const captionThumbCtx = captionThumbCanvas.getContext('2d');

const modalEl = document.getElementById('project-modal');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalCloseBtn = document.getElementById('modal-close');
const modalPreviewCanvas = document.getElementById('modal-preview-canvas');
const modalYearEl = document.getElementById('modal-year');
const modalCategoryEl = document.getElementById('modal-category');
const modalTitleEl = document.getElementById('modal-title');
const modalDescEl = document.getElementById('modal-desc');
const modalTagsEl = document.getElementById('modal-tags');
const modalPrevBtn = document.getElementById('modal-prev');
const modalNextBtn = document.getElementById('modal-next');

const cursorDot = document.getElementById('cursor-dot');
const cursorLabel = document.getElementById('cursor-label');

// ─── Audio ────────────────────────────────────────────────────────────────────
const audio = new AmbientAudio();

// ─── Three.js Scene Setup ─────────────────────────────────────────────────────
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0, 10.6);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const raycaster = new THREE.Raycaster();

// ─── Create Cards inside Helix Group (upright vertical axis) ──────────────────
const HELIX_TILT = { x: 0, y: 0, z: 0 };
const helixGroup = new THREE.Group();
helixGroup.rotation.set(HELIX_TILT.x, HELIX_TILT.y, HELIX_TILT.z);
scene.add(helixGroup);

const cardGeometry = new THREE.PlaneGeometry(CARD_WIDTH, CARD_HEIGHT, 32, 18);
const cards = [];
const textureHandles = [];

PROJECTS.forEach((project, i) => {
  const handle = createProjectTexture(project);
  textureHandles.push(handle);

  const material = new THREE.ShaderMaterial({
    vertexShader: cardVertexShader,
    fragmentShader: cardFragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: true,
    uniforms: {
      uTexture: { value: handle.texture },
      uRadius: { value: params.spiralRadius },
      uCurveAmount: { value: 1.0 },
      uCurveStrength: { value: params.curveStrength },
      uVelocity: { value: 0.0 },
      uBlur: { value: 0.0 },
      uCornerRadius: { value: params.cornerRadius },
      uAspect: { value: CARD_ASPECT },
      uOpacity: { value: 0.0 }, // animated in after loader
      uDim: { value: 0.0 },
      uHover: { value: 0.0 },
      uTime: { value: 0.0 },
    },
  });

  const mesh = new THREE.Mesh(cardGeometry, material);
  mesh.userData = {
    index: i,
    project,
    hoverTarget: 0,
    dimTarget: 0,
    baseScale: 1,
    offset: 0,
  };
  helixGroup.add(mesh);
  cards.push(mesh);
});

// ─── Layout Calculations ──────────────────────────────────────────────────────
function getWrappedOffset(index, scroll) {
  let offset = ((index - scroll) % COUNT + COUNT) % COUNT;
  if (offset > COUNT / 2) offset -= COUNT;
  return offset;
}

function getSpiralTransform(index, scroll) {
  const offset = getWrappedOffset(index, scroll);
  const theta = offset * getAngleStep();

  const x = Math.sin(theta) * params.spiralRadius;
  const z = Math.cos(theta) * params.spiralRadius;
  const y = -offset * params.yStep;

  // Focus peaks at 1.0 when offset == 0 (center front), falls off smoothly
  const focus = Math.max(0, 1 - Math.abs(offset) * 0.42);
  const scale = (0.84 + focus * 0.24) * params.cardSize;

  // Center card is razor-sharp; outer/rear cards get soft depth blur
  const depthBlur = Math.pow(1 - focus, 1.35) * 2.1 * params.blur;

  // Fade out cards far at the vertical extremes for seamless wrapping
  const edgeFade = 1.0 - THREE.MathUtils.smoothstep(Math.abs(offset), COUNT * 0.38, COUNT * 0.5);

  return { x, y, z, rotX: 0, rotY: theta, rotZ: 0, scale, focus, depthBlur, edgeFade, offset };
}

function getListMetrics() {
  const isNarrow = window.innerWidth < 760;
  const cols = isNarrow ? 2 : 3;
  const colGap = isNarrow ? 2.65 : 3.25;
  const rowGap = isNarrow ? 1.85 : 2.15;
  const cardScale = isNarrow ? 0.78 : 0.96;
  const rows = Math.ceil(COUNT / cols);
  const topY = 1.65;
  const totalHeight = Math.max(0, (rows - 1) * rowGap - 2.6);
  return { cols, colGap, rowGap, cardScale, rows, topY, maxScroll: totalHeight };
}

function getListTransform(index, listScroll) {
  const { cols, colGap, rowGap, cardScale, topY } = getListMetrics();
  const col = index % cols;
  const row = Math.floor(index / cols);

  const x = (col - (cols - 1) / 2) * colGap;
  const y = topY - row * rowGap + listScroll;
  const z = 0;

  return { x, y, z, rotX: 0, rotY: 0, rotZ: 0, scale: cardScale * params.cardSize };
}

// ─── Mode Switching (Spiral <-> List) with Transition Guard ───────────────────
function setViewMode(nextMode) {
  if (nextMode === viewMode || isTransitioning) return;
  isTransitioning = true;
  viewMode = nextMode;

  btnSpiral.classList.toggle('is-active', viewMode === 'spiral');
  btnList.classList.toggle('is-active', viewMode === 'list');
  audio.playTick(viewMode === 'list' ? 620 : 440);

  // Kill any prior card tweens
  cards.forEach((m) => {
    gsap.killTweensOf(m.position);
    gsap.killTweensOf(m.rotation);
    gsap.killTweensOf(m.scale);
    gsap.killTweensOf(m.material.uniforms.uCurveAmount);
    gsap.killTweensOf(m.material.uniforms.uBlur);
    gsap.killTweensOf(m.material.uniforms.uOpacity);
    gsap.killTweensOf(m.material.uniforms.uVelocity);
  });

  const tl = gsap.timeline({
    onComplete: () => {
      isTransitioning = false;
    },
  });

  if (viewMode === 'list') {
    targetListScroll = 0;
    currentListScroll = 0;

    tl.to(
      helixGroup.rotation,
      { x: 0, y: 0, z: 0, duration: 1.0, ease: 'power3.inOut' },
      0
    );
    tl.to(
      camera.position,
      { x: 0, y: 0, z: window.innerWidth < 760 ? 11.4 : 10.2, duration: 1.0, ease: 'power3.inOut' },
      0
    );

    cards.forEach((mesh, i) => {
      const target = getListTransform(i, 0);
      const delay = i * 0.028;

      tl.to(mesh.position, { x: target.x, y: target.y, z: target.z, duration: 1.05, ease: 'power3.inOut' }, delay);
      tl.to(mesh.rotation, { x: 0, y: 0, z: 0, duration: 1.05, ease: 'power3.inOut' }, delay);
      tl.to(mesh.scale, { x: target.scale, y: target.scale, z: target.scale, duration: 1.05, ease: 'power3.inOut' }, delay);
      tl.to(mesh.material.uniforms.uCurveAmount, { value: 0.0, duration: 0.9, ease: 'power2.inOut' }, delay);
      tl.to(mesh.material.uniforms.uBlur, { value: 0.0, duration: 0.8, ease: 'power2.out' }, delay);
      tl.to(mesh.material.uniforms.uOpacity, { value: 1.0, duration: 0.7, ease: 'power2.out' }, delay);
      tl.to(mesh.material.uniforms.uVelocity, { value: 0.0, duration: 0.5, ease: 'power2.out' }, delay);
    });
  } else {
    tl.to(
      helixGroup.rotation,
      { x: HELIX_TILT.x, y: HELIX_TILT.y, z: HELIX_TILT.z, duration: 1.05, ease: 'power3.inOut' },
      0
    );
    tl.to(
      camera.position,
      { x: 0, y: 0, z: 10.6, duration: 1.0, ease: 'power3.inOut' },
      0
    );

    cards.forEach((mesh, i) => {
      const target = getSpiralTransform(i, currentSpiralScroll);
      const delay = i * 0.025;

      tl.to(mesh.position, { x: target.x, y: target.y, z: target.z, duration: 1.1, ease: 'power3.inOut' }, delay);
      tl.to(mesh.rotation, { x: target.rotX, y: target.rotY, z: target.rotZ, duration: 1.1, ease: 'power3.inOut' }, delay);
      tl.to(mesh.scale, { x: target.scale, y: target.scale, z: target.scale, duration: 1.1, ease: 'power3.inOut' }, delay);
      tl.to(mesh.material.uniforms.uCurveAmount, { value: 1.0, duration: 0.95, ease: 'power2.inOut' }, delay);
      tl.to(mesh.material.uniforms.uBlur, { value: target.depthBlur, duration: 0.9, ease: 'power2.out' }, delay);
      tl.to(mesh.material.uniforms.uOpacity, { value: target.edgeFade, duration: 0.8, ease: 'power2.out' }, delay);
    });
  }
}

// ─── Input Handlers (Wheel, Drag, Touch, Keyboard) ────────────────────────────
window.addEventListener(
  'wheel',
  (e) => {
    if (isModalOpen || isMenuOpen || isTransitioning) return;
    if (e.target && e.target.closest && e.target.closest('#controls-drawer')) return;
    e.preventDefault();

    if (viewMode === 'spiral') {
      targetSpiralScroll += (e.deltaY * 0.0022 + e.deltaX * 0.0014) * params.speed;
    } else {
      const { maxScroll } = getListMetrics();
      targetListScroll = THREE.MathUtils.clamp(
        targetListScroll + e.deltaY * 0.0045 * params.speed,
        0,
        maxScroll
      );
    }
  },
  { passive: false }
);

canvas.addEventListener('pointerdown', (e) => {
  if (isModalOpen || isMenuOpen || isTransitioning) return;
  isDragging = true;
  dragDistance = 0;
  pointerStartX = e.clientX;
  pointerStartY = e.clientY;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  canvas.classList.add('is-dragging');
});

window.addEventListener('pointermove', (e) => {
  // Update normalized mouse coords for raycasting & parallax
  mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  parallaxNDC.set(mouseNDC.x, mouseNDC.y);

  pointerTarget.x = e.clientX;
  pointerTarget.y = e.clientY;
  cursorDot.classList.add('is-visible');

  if (!isDragging || isModalOpen || isMenuOpen || isTransitioning) return;

  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  dragDistance += Math.hypot(dx, dy);
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;

  if (viewMode === 'spiral') {
    targetSpiralScroll -= (dy * 0.0065 + dx * 0.0045) * params.speed;
  } else {
    const { maxScroll } = getListMetrics();
    targetListScroll = THREE.MathUtils.clamp(
      targetListScroll - dy * 0.012 * params.speed,
      0,
      maxScroll
    );
  }
});

window.addEventListener('pointerup', () => {
  if (!isDragging) return;
  isDragging = false;
  canvas.classList.remove('is-dragging');

  // Treat short click (minimal drag) on a hovered card as card selection
  if (dragDistance < 8 && hoveredIndex !== -1 && !isModalOpen && !isMenuOpen && !isTransitioning) {
    openProjectModal(hoveredIndex);
  }
});

window.addEventListener('pointerleave', () => {
  cursorDot.classList.remove('is-visible');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (isModalOpen) closeProjectModal();
    else if (isMenuOpen) toggleMenu(false);
    else if (isControlsOpen) toggleControls(false);
  } else if (isModalOpen && e.key === 'ArrowRight') {
    openProjectModal((activeModalIndex + 1) % COUNT);
  } else if (isModalOpen && e.key === 'ArrowLeft') {
    openProjectModal((activeModalIndex - 1 + COUNT) % COUNT);
  } else if (!isModalOpen && !isMenuOpen && viewMode === 'spiral') {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') targetSpiralScroll += 1;
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') targetSpiralScroll -= 1;
  }
});

// ─── HUD Controls ─────────────────────────────────────────────────────────────
btnSpiral.addEventListener('click', () => setViewMode('spiral'));
btnList.addEventListener('click', () => setViewMode('list'));

logoOrbBtn.addEventListener('click', () => {
  audio.playTick(540);
  if (viewMode === 'spiral') {
    gsap.to({ val: targetSpiralScroll }, {
      val: Math.round(targetSpiralScroll / COUNT) * COUNT,
      duration: 1.1,
      ease: 'power3.out',
      onUpdate() {
        targetSpiralScroll = this.targets()[0].val;
      },
    });
  } else {
    targetListScroll = 0;
  }
});

let menuTimeline = null;

function toggleMenu(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !isMenuOpen;
  if (next === isMenuOpen) return;
  isMenuOpen = next;

  if (menuTimeline) menuTimeline.kill();

  const btnRect = menuBtn.getBoundingClientRect();
  const pillRight = Math.max(14, window.innerWidth - btnRect.right);
  const targetWidth = Math.min(560, window.innerWidth - 28);
  const targetHeight = window.innerHeight - 28;

  const topEl = menuOverlay.querySelector('.menu-drawer-top');
  const linkEls = menuOverlay.querySelectorAll('.menu-drawer-link');
  const footerEl = menuOverlay.querySelector('.menu-drawer-footer');

  menuOverlay.setAttribute('aria-hidden', String(!isMenuOpen));
  menuBackdrop.classList.toggle('is-open', isMenuOpen);
  menuBackdrop.setAttribute('aria-hidden', String(!isMenuOpen));
  menuBtn.setAttribute('aria-expanded', String(isMenuOpen));
  if (isMenuOpen && isControlsOpen) toggleControls(false);
  audio.playPanelSound(isMenuOpen);

  if (isMenuOpen) {
    menuBtn.classList.add('is-morphing');
    menuOverlay.classList.add('is-open');

    // Start the white drawer at the exact pill button geometry
    gsap.set(menuOverlay, {
      top: btnRect.top,
      right: pillRight,
      width: btnRect.width,
      height: btnRect.height,
      borderRadius: 999,
      padding: 0,
      opacity: 1,
      visibility: 'visible',
    });
    gsap.set([topEl, footerEl], { opacity: 0, y: 10 });
    gsap.set(linkEls, { opacity: 0, y: 24 });

    menuTimeline = gsap.timeline();
    menuTimeline
      .to(
        menuOverlay,
        {
          top: 14,
          right: 14,
          width: targetWidth,
          height: targetHeight,
          borderRadius: 18,
          paddingTop: 20,
          paddingRight: 26,
          paddingBottom: 26,
          paddingLeft: 38,
          duration: 0.62,
          ease: 'expo.inOut',
        },
        0
      )
      .to(topEl, { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out' }, 0.24)
      .to(
        linkEls,
        { opacity: 1, y: 0, duration: 0.44, stagger: 0.06, ease: 'power3.out' },
        0.26
      )
      .to(footerEl, { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' }, 0.34);
  } else {
    menuTimeline = gsap.timeline({
      onComplete: () => {
        menuOverlay.classList.remove('is-open');
        gsap.set(menuOverlay, { opacity: 0, visibility: 'hidden' });
        menuBtn.classList.remove('is-morphing');
      },
    });

    menuTimeline
      .to([topEl, linkEls, footerEl], {
        opacity: 0,
        y: -8,
        duration: 0.16,
        ease: 'power2.in',
      }, 0)
      .to(
        menuOverlay,
        {
          top: btnRect.top,
          right: pillRight,
          width: btnRect.width,
          height: btnRect.height,
          borderRadius: 999,
          padding: 0,
          duration: 0.5,
          ease: 'expo.inOut',
        },
        0.08
      );
  }
}

menuBtn.addEventListener('click', () => toggleMenu());
menuCloseBtn.addEventListener('click', () => toggleMenu(false));
menuBackdrop.addEventListener('click', () => toggleMenu(false));

menuEmailBtn.addEventListener('click', () => {
  const email = 'hello@helixstudio.dev';
  navigator.clipboard?.writeText(email).catch(() => {});
  audio.playPanelSound(true);
  const original = menuEmailBtn.textContent;
  menuEmailBtn.textContent = 'copied to clipboard ✓';
  setTimeout(() => {
    menuEmailBtn.textContent = original;
  }, 1600);
});

document.querySelectorAll('[data-menu-action]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const action = link.dataset.menuAction;
    toggleMenu(false);
    if (action === 'spiral') setViewMode('spiral');
    else if (action === 'list') setViewMode('list');
    else if (action === 'contact') menuEmailBtn.click();
  });
});

soundBtn.addEventListener('click', () => {
  const playing = audio.toggle();
  soundBtn.classList.toggle('is-playing', playing);
  soundBtn.setAttribute('aria-pressed', String(playing));
});

function openShowreel() {
  const showreelIdx = PROJECTS.findIndex((p) => p.id === 'acid-sun');
  openProjectModal(showreelIdx >= 0 ? showreelIdx : 0);
}

showreelBadge.addEventListener('click', openShowreel);
cardCaptionBtn.addEventListener('click', () => {
  const idx = lastCaptionIndex >= 0 ? lastCaptionIndex : 0;
  openProjectModal(idx);
});

// ─── Live Controls Panel & Local Media Upload ─────────────────────────────────
function toggleControls(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !isControlsOpen;
  if (next === isControlsOpen) return;
  isControlsOpen = next;
  controlsDrawer.classList.toggle('is-open', isControlsOpen);
  controlsDrawer.setAttribute('aria-hidden', String(!isControlsOpen));
  controlsBtn.classList.toggle('is-active', isControlsOpen);
  controlsBtn.setAttribute('aria-expanded', String(isControlsOpen));
  if (isControlsOpen && isMenuOpen) toggleMenu(false);
  audio.playPanelSound(isControlsOpen);
}

controlsBtn.addEventListener('click', () => toggleControls());
controlsCloseBtn.addEventListener('click', () => toggleControls(false));

const SLIDER_SPECS = [
  { key: 'cardSize', fmt: (v) => `${v.toFixed(2)}×` },
  {
    key: 'curveStrength',
    fmt: (v) => `${v.toFixed(2)}×`,
    onChange: (v) => cards.forEach((m) => (m.material.uniforms.uCurveStrength.value = v)),
  },
  {
    key: 'cornerRadius',
    fmt: (v) => v.toFixed(3),
    onChange: (v) => cards.forEach((m) => (m.material.uniforms.uCornerRadius.value = v)),
  },
  { key: 'yStep', fmt: (v) => v.toFixed(2) },
  {
    key: 'spiralRadius',
    fmt: (v) => v.toFixed(2),
    onChange: (v) => cards.forEach((m) => (m.material.uniforms.uRadius.value = v)),
  },
  { key: 'turns', fmt: (v) => v.toFixed(2) },
  { key: 'speed', fmt: (v) => `${v.toFixed(2)}×` },
  { key: 'smoothing', fmt: (v) => v.toFixed(3) },
  {
    key: 'fov',
    fmt: (v) => `${Math.round(v)}°`,
    onChange: (v) => {
      camera.fov = v;
      camera.updateProjectionMatrix();
    },
  },
  { key: 'bend', fmt: (v) => `${v.toFixed(2)}×` },
  { key: 'blur', fmt: (v) => `${v.toFixed(2)}×` },
];

SLIDER_SPECS.forEach(({ key, fmt, onChange }) => {
  const input = document.getElementById(`ctrl-${key}`);
  const valEl = document.getElementById(`val-${key}`);
  if (!input || !valEl) return;

  input.addEventListener('input', () => {
    const num = parseFloat(input.value);
    params[key] = num;
    valEl.textContent = fmt(num);
    if (onChange) onChange(num);
  });
});

const autoSpinCheckbox = document.getElementById('ctrl-autoSpin');
if (autoSpinCheckbox) {
  autoSpinCheckbox.addEventListener('change', () => {
    params.autoSpin = autoSpinCheckbox.checked;
    audio.playTick(params.autoSpin ? 660 : 420);
  });
}

controlsResetBtn.addEventListener('click', () => {
  Object.assign(params, DEFAULT_PARAMS);
  SLIDER_SPECS.forEach(({ key, fmt, onChange }) => {
    const input = document.getElementById(`ctrl-${key}`);
    const valEl = document.getElementById(`val-${key}`);
    if (input) input.value = String(params[key]);
    if (valEl) valEl.textContent = fmt(params[key]);
    if (onChange) onChange(params[key]);
  });
  if (autoSpinCheckbox) autoSpinCheckbox.checked = params.autoSpin;
  audio.playTick(500);
});

function clearCustomMedia() {
  customMediaHandles.forEach((h) => h.dispose && h.dispose());
  customMediaHandles = [];
  customObjectUrls.forEach((u) => URL.revokeObjectURL(u));
  customObjectUrls = [];
}

function handleUploadedFiles(fileList) {
  const files = Array.from(fileList || []).filter(
    (f) => f.type.startsWith('image/') || f.type.startsWith('video/')
  );
  if (files.length === 0) return;

  clearCustomMedia();

  const created = files.map((file) => {
    const url = URL.createObjectURL(file);
    customObjectUrls.push(url);
    const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');

    if (file.type.startsWith('video/')) {
      const video = document.createElement('video');
      video.src = url;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.play().catch(() => {});
      const texture = new THREE.VideoTexture(video);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      return {
        texture,
        sourceEl: video,
        kind: 'video',
        name: cleanName,
        isAnimated: true,
        update: () => {},
        play: () => video.play().catch(() => {}),
        pause: () => video.pause(),
        dispose: () => {
          video.pause();
          video.src = '';
          texture.dispose();
        },
      };
    }

    const img = new Image();
    const texture = new THREE.Texture(img);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    img.onload = () => {
      texture.needsUpdate = true;
    };
    img.src = url;
    return {
      texture,
      sourceEl: img,
      kind: 'image',
      name: cleanName,
      isAnimated: false,
      update: () => {},
      dispose: () => texture.dispose(),
    };
  });

  customMediaHandles = created;

  // Map uploaded assets across all helix cards (cycling cleanly if < 14 files)
  cards.forEach((mesh, i) => {
    const item = created[i % created.length];
    mesh.material.uniforms.uTexture.value = item.texture;
    mesh.userData.customMedia = item;
    PROJECTS[i] = {
      ...originalProjects[i],
      title: item.name || `Custom ${i + 1}`,
      category: item.kind === 'video' ? 'Uploaded Video' : 'Uploaded Image',
      description: `Custom local ${item.kind} loaded directly into the 3D helix shader pipeline.`,
      tags: ['Custom Media', item.kind.toUpperCase(), 'WebGL'],
    };
  });

  lastCaptionIndex = -1;
  uploadStatusEl.textContent = `${files.length} custom ${files.length === 1 ? 'file' : 'files'}`;
  restoreArtBtn.hidden = false;
  audio.playTick(720);
}

function restoreProceduralArt() {
  clearCustomMedia();
  cards.forEach((mesh, i) => {
    mesh.material.uniforms.uTexture.value = textureHandles[i].texture;
    mesh.userData.customMedia = null;
    PROJECTS[i] = { ...originalProjects[i] };
  });
  lastCaptionIndex = -1;
  uploadStatusEl.textContent = `${COUNT} procedural`;
  restoreArtBtn.hidden = true;
  mediaUploadInput.value = '';
  audio.playTick(440);
}

mediaUploadInput.addEventListener('change', (e) => {
  handleUploadedFiles(e.target.files);
});

restoreArtBtn.addEventListener('click', restoreProceduralArt);

['dragenter', 'dragover'].forEach((evt) => {
  uploadDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    uploadDropzone.classList.add('is-dragover');
  });
});

['dragleave', 'drop'].forEach((evt) => {
  uploadDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    uploadDropzone.classList.remove('is-dragover');
  });
});

uploadDropzone.addEventListener('drop', (e) => {
  handleUploadedFiles(e.dataTransfer?.files);
});

// ─── Project Detail Modal ─────────────────────────────────────────────────────
function openProjectModal(index) {
  activeModalIndex = index;
  const project = PROJECTS[index];
  audio.playPanelSound(true);

  modalYearEl.textContent = project.year;
  modalCategoryEl.textContent = project.category;
  modalTitleEl.textContent = project.title;
  modalDescEl.textContent = project.description;
  modalTagsEl.innerHTML = project.tags
    .map((tag) => `<span class="modal-tag">${tag}</span>`)
    .join('');

  // Snap spiral subtly toward the clicked card for visual continuity
  if (viewMode === 'spiral' && !isTransitioning) {
    const offset = getWrappedOffset(index, targetSpiralScroll);
    targetSpiralScroll += offset;
  }

  isModalOpen = true;
  modalEl.classList.add('is-open');
  modalEl.setAttribute('aria-hidden', 'false');
}

function closeProjectModal() {
  isModalOpen = false;
  modalEl.classList.remove('is-open');
  modalEl.setAttribute('aria-hidden', 'true');
  audio.playPanelSound(false);
}

modalCloseBtn.addEventListener('click', closeProjectModal);
modalBackdrop.addEventListener('click', closeProjectModal);
modalPrevBtn.addEventListener('click', () => openProjectModal((activeModalIndex - 1 + COUNT) % COUNT));
modalNextBtn.addEventListener('click', () => openProjectModal((activeModalIndex + 1) % COUNT));

// ─── Resize Handling ──────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  if (isMenuOpen) {
    gsap.set(menuOverlay, {
      width: Math.min(560, window.innerWidth - 28),
      height: window.innerHeight - 28,
    });
  }
});

// ─── Mini Showreel Badge Canvas & Modal Live Canvas ───────────────────────────
const showreelProject = PROJECTS.find((p) => p.id === 'acid-sun') || PROJECTS[0];
const showreelMiniCtx = showreelMiniCanvas.getContext('2d');
const modalPreviewCtx = modalPreviewCanvas.getContext('2d');

// ─── Intro Loader Sequence ────────────────────────────────────────────────────
function runIntroLoader() {
  // Place cards in initial spiral positions before fading them in
  cards.forEach((mesh, i) => {
    const t = getSpiralTransform(i, 0);
    mesh.position.set(t.x, t.y - 0.8, t.z);
    mesh.rotation.set(t.rotX, t.rotY, t.rotZ);
    mesh.scale.setScalar(t.scale * 0.9);
  });

  const progress = { value: 0 };
  gsap.to(progress, {
    value: 100,
    duration: 0.95,
    ease: 'power2.out',
    onUpdate: () => {
      loaderPercentEl.textContent = `${String(Math.round(progress.value)).padStart(2, '0')}%`;
    },
    onComplete: () => {
      loaderEl.classList.add('is-done');
      // Stagger fade-in of the 3D helix cards
      cards.forEach((mesh, i) => {
        const t = getSpiralTransform(i, currentSpiralScroll);
        gsap.to(mesh.material.uniforms.uOpacity, {
          value: t.edgeFade,
          duration: 0.9,
          delay: Math.abs(t.offset) * 0.05,
          ease: 'power2.out',
        });
      });
    },
  });
}

// ─── Main Animation Loop ──────────────────────────────────────────────────────
const clock = new THREE.Clock();

function drawCaptionThumb(index, elapsed = 0) {
  const custom = cards[index]?.userData?.customMedia;
  if (custom && custom.sourceEl && (custom.kind === 'video' ? custom.sourceEl.readyState >= 2 : custom.sourceEl.complete)) {
    captionThumbCtx.clearRect(0, 0, captionThumbCanvas.width, captionThumbCanvas.height);
    captionThumbCtx.drawImage(custom.sourceEl, 0, 0, captionThumbCanvas.width, captionThumbCanvas.height);
  } else {
    drawProjectArt(captionThumbCtx, captionThumbCanvas.width, captionThumbCanvas.height, PROJECTS[index], elapsed);
  }
}

function updateCaption(activeIndex) {
  if (activeIndex === lastCaptionIndex) return;
  lastCaptionIndex = activeIndex;
  const project = PROJECTS[activeIndex];
  captionTitleEl.textContent = project.title;
  drawCaptionThumb(activeIndex, clock.getElapsedTime());
}

function tick() {
  const elapsed = clock.getElapsedTime();

  // 1. Update animated showreel mini badge (~20fps)
  if (Math.floor(elapsed * 20) !== Math.floor((elapsed - 0.016) * 20)) {
    drawProjectArt(showreelMiniCtx, showreelMiniCanvas.width, showreelMiniCanvas.height, showreelProject, elapsed);
    if (isModalOpen) {
      const custom = cards[activeModalIndex]?.userData?.customMedia;
      if (custom && custom.sourceEl && (custom.kind === 'video' ? custom.sourceEl.readyState >= 2 : custom.sourceEl.complete)) {
        modalPreviewCtx.clearRect(0, 0, modalPreviewCanvas.width, modalPreviewCanvas.height);
        modalPreviewCtx.drawImage(custom.sourceEl, 0, 0, modalPreviewCanvas.width, modalPreviewCanvas.height);
      } else {
        drawProjectArt(
          modalPreviewCtx,
          modalPreviewCanvas.width,
          modalPreviewCanvas.height,
          PROJECTS[activeModalIndex],
          elapsed
        );
      }
    }
  }

  // 2. Smooth cursor dot follower
  pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * 0.18;
  pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * 0.18;
  cursorDot.style.left = `${pointerSmooth.x}px`;
  cursorDot.style.top = `${pointerSmooth.y}px`;

  // 3. Raycast hover detection (only when interactive)
  if (!isModalOpen && !isMenuOpen && !isTransitioning) {
    raycaster.setFromCamera(mouseNDC, camera);
    const hits = raycaster.intersectObjects(cards, false);
    const newHovered = hits.length > 0 ? hits[0].object.userData.index : -1;

    if (newHovered !== hoveredIndex) {
      hoveredIndex = newHovered;
      canvas.classList.toggle('is-hovering', hoveredIndex !== -1 && !isDragging);
      cursorDot.classList.toggle('is-card', hoveredIndex !== -1);
      cursorLabel.textContent = hoveredIndex !== -1 ? 'View' : '';
      if (hoveredIndex !== -1) audio.playTick(760);
    }
  } else if (hoveredIndex !== -1) {
    hoveredIndex = -1;
    canvas.classList.remove('is-hovering');
    cursorDot.classList.remove('is-card');
    cursorLabel.textContent = '';
  }

  // 4. Update card transforms when not in GSAP mode transition
  if (!isTransitioning) {
    if (viewMode === 'spiral') {
      if (params.autoSpin && !isDragging && hoveredIndex === -1 && !isModalOpen && !isMenuOpen) {
        targetSpiralScroll += 0.0022 * params.speed;
      }

      const prev = currentSpiralScroll;
      currentSpiralScroll += (targetSpiralScroll - currentSpiralScroll) * params.smoothing;
      scrollVelocity = currentSpiralScroll - prev;

      let closestIdx = 0;
      let minAbsOffset = Infinity;

      cards.forEach((mesh, i) => {
        const t = getSpiralTransform(i, currentSpiralScroll);
        mesh.userData.offset = t.offset;

        if (Math.abs(t.offset) < minAbsOffset) {
          minAbsOffset = Math.abs(t.offset);
          closestIdx = i;
        }

        mesh.position.set(t.x, t.y, t.z);
        mesh.rotation.set(t.rotX, t.rotY, t.rotZ);

        // Hover scale bump & sibling dimming
        const isHovered = hoveredIndex === i;
        const hoverTarget = isHovered ? 1.0 : 0.0;
        const dimTarget = hoveredIndex !== -1 && !isHovered ? 1.0 : 0.0;

        mesh.material.uniforms.uHover.value +=
          (hoverTarget - mesh.material.uniforms.uHover.value) * 0.12;
        mesh.material.uniforms.uDim.value +=
          (dimTarget - mesh.material.uniforms.uDim.value) * 0.1;

        const targetScale = t.scale * (1 + mesh.material.uniforms.uHover.value * 0.07);
        mesh.scale.setScalar(targetScale);

        // Velocity bend + depth/motion blur + glass sheen time
        mesh.material.uniforms.uTime.value = elapsed;
        mesh.material.uniforms.uVelocity.value = scrollVelocity * 14.0 * params.bend;
        const motionBlur = Math.abs(scrollVelocity) * 18.0 * params.blur;
        const hoverSharpen = 1.0 - mesh.material.uniforms.uHover.value * 0.85;
        mesh.material.uniforms.uBlur.value = (t.depthBlur + motionBlur) * hoverSharpen;

        // Smooth edge opacity once loader is done
        if (loaderEl.classList.contains('is-done')) {
          mesh.material.uniforms.uOpacity.value +=
            (t.edgeFade - mesh.material.uniforms.uOpacity.value) * 0.15;
        }

        // Performance: only animate live procedural/video textures for cards near the camera
        const handle = mesh.userData.customMedia || textureHandles[i];
        if (handle.isAnimated && Math.abs(t.offset) < 3.6) {
          handle.update(elapsed);
          if (handle.play) handle.play();
        } else if (handle.pause) {
          handle.pause();
        }
      });

      // Subtle camera parallax following mouse in spiral mode
      camera.position.x += (parallaxNDC.x * 0.35 - camera.position.x) * 0.04;
      camera.position.y += (parallaxNDC.y * 0.25 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);

      updateCaption(hoveredIndex !== -1 ? hoveredIndex : closestIdx);
    } else {
      // List mode smooth scroll
      const prev = currentListScroll;
      currentListScroll += (targetListScroll - currentListScroll) * Math.max(params.smoothing, 0.06);
      const listVel = currentListScroll - prev;

      cards.forEach((mesh, i) => {
        const t = getListTransform(i, currentListScroll);
        mesh.position.set(t.x, t.y, t.z);
        mesh.rotation.set(0, 0, 0);

        const isHovered = hoveredIndex === i;
        const hoverTarget = isHovered ? 1.0 : 0.0;
        const dimTarget = hoveredIndex !== -1 && !isHovered ? 1.0 : 0.0;

        mesh.material.uniforms.uHover.value +=
          (hoverTarget - mesh.material.uniforms.uHover.value) * 0.12;
        mesh.material.uniforms.uDim.value +=
          (dimTarget - mesh.material.uniforms.uDim.value) * 0.1;

        const targetScale = t.scale * (1 + mesh.material.uniforms.uHover.value * 0.06);
        mesh.scale.setScalar(targetScale);

        // Subtle velocity bow + glass sheen time in list mode
        mesh.material.uniforms.uTime.value = elapsed;
        mesh.material.uniforms.uVelocity.value = listVel * 4.5 * params.bend;
        mesh.material.uniforms.uBlur.value = Math.abs(listVel) * 3.0 * params.blur;

        const handle = mesh.userData.customMedia || textureHandles[i];
        if (handle.isAnimated && Math.abs(t.y) < 5.5) {
          handle.update(elapsed);
        }
      });

      camera.position.x += (parallaxNDC.x * 0.15 - camera.position.x) * 0.04;
      camera.position.y += (parallaxNDC.y * 0.1 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);

      if (hoveredIndex !== -1) {
        updateCaption(hoveredIndex);
      }
    }
  }

  renderer.render(scene, camera);
}

runIntroLoader();
renderer.setAnimationLoop(tick);
