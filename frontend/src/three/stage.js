// Shared set-up for every 3D picture: renderer, light, size and the frame loop.
import {
  NeutralToneMapping, DirectionalLight, PerspectiveCamera, PMREMGenerator, Scene, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SLOW_FRAME = 1 / 35; // seconds
const breathe = () => new Promise((resolve) => { setTimeout(resolve); });
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

// Throws when WebGL is not available, so the caller can show the 2D version.
// onFrame({ time, delta, isCalm }) moves things. With reduced motion a frame is
// only drawn after redraw().
export function createStage(container, { fov = 32, pauseBehindPopup = false, onFrame, onLost }) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  // The check waits for the graphics card and freezes the page meanwhile.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  const canvas = renderer.domElement;
  let pixelRatio = Math.min(window.devicePixelRatio, 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  canvas.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%';
  container.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(fov, 1, 0.1, 60);

  // A soft room gives the clay its shine without any image to download.
  let environment;
  function lightRoom() {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(renderer);
    environment = generator.fromScene(room, 0, 0.1, 100, { size: 64 }); // small is enough for soft clay
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.6;
    room.dispose();
    generator.dispose();
  }
  const sun = new DirectionalLight('#fff4e0', 1.7);
  sun.position.set(4, 8, 6);
  scene.add(sun);

  let isDirty = true;
  let isOnScreen = true;
  let isPrepared = false;
  let isGone = false;
  let markReady;
  const ready = new Promise((resolve) => { markReady = resolve; }); // the first picture is drawn
  const redraw = () => { isDirty = true; };

  const resizer = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    redraw();
  });
  resizer.observe(container);

  // Off screen the loop stops completely.
  const watcher = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === isOnScreen) return;
    isOnScreen = entry.isIntersecting;
    if (isOnScreen && isPrepared) run();
    else cancelAnimationFrame(request);
  });
  watcher.observe(container);

  let request;
  let last = 0;
  let time = 0;
  let frames = 0;
  let spent = 0;

  function tick(now) {
    request = requestAnimationFrame(tick);
    const elapsed = last ? (now - last) / 1000 : 0;
    last = now;
    if (pauseBehindPopup && document.querySelector('dialog[open]')) return;
    const isCalm = calm.matches;
    if (isCalm && !isDirty) return;
    isDirty = false;

    const delta = Math.min(elapsed, 0.05); // no jump after a pause
    time += delta;
    onFrame({ time, delta, isCalm });
    renderer.render(scene, camera);
    if (!isCalm) keepSmooth(elapsed);
  }

  // A phone that cannot keep up gets fewer pixels instead of fewer frames.
  function keepSmooth(elapsed) {
    if (elapsed > 0.25) return; // a pause, not a slow frame
    frames += 1;
    spent += elapsed;
    if (frames < 45) return;
    if (spent / frames > SLOW_FRAME && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.35);
      renderer.setPixelRatio(pixelRatio);
    }
    frames = 0;
    spent = 0;
  }

  function run() {
    cancelAnimationFrame(request);
    last = 0;
    request = requestAnimationFrame(tick);
  }

  // Preparing everything at once would freeze a phone for a second or two. So
  // it goes in steps, with room for a tap or a scroll in between, and the
  // graphics card prepares the materials in the background.
  // steps are functions that each build a part of the scene.
  async function start(steps = []) {
    try {
      for (const step of steps) {
        await breathe();
        if (isGone) return;
        step();
      }
      await breathe();
      if (isGone) return;
      lightRoom();
      await breathe();
      if (isGone) return;
      await renderer.compileAsync(scene, camera);
      if (isGone) return;
      onFrame({ time, delta: 0, isCalm: calm.matches });
      renderer.render(scene, camera);
      isPrepared = true;
      markReady();
      if (isOnScreen) run();
    } catch (error) {
      console.warn('The 3D picture could not start.', error);
      if (!isGone) onLost?.();
    }
  }

  const handleLost = () => onLost?.();
  canvas.addEventListener('webglcontextlost', handleLost);
  calm.addEventListener('change', redraw);

  return {
    scene,
    camera,
    canvas,
    ready,
    redraw,
    start,
    dispose() {
      isGone = true;
      cancelAnimationFrame(request);
      resizer.disconnect();
      watcher.disconnect();
      canvas.removeEventListener('webglcontextlost', handleLost);
      calm.removeEventListener('change', redraw);
      scene.traverse((part) => {
        part.geometry?.dispose();
        part.material?.dispose();
      });
      environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // browsers allow only a few at a time
      canvas.remove();
    },
  };
}
