// One clay object on a slow turntable, for pop-ups. It can be turned by hand.
import { MathUtils } from 'three';
import { buildModel } from './models.js';
import { createStage } from './stage.js';

const TURN = 0.7; // radians per second

export function mountObject(container, { kind, onLost }) {
  const stage = createStage(container, { fov: 28, onFrame, onLost });
  const { scene, camera, canvas } = stage;
  const model = buildModel(kind);
  scene.add(model);
  camera.position.set(0, 1.5, 5.6);
  camera.lookAt(0, 0, 0);

  let angle = -0.5;
  let speed = TURN;
  let drag = null;

  function onFrame({ time, delta, isCalm }) {
    if (!drag && !isCalm) {
      speed = MathUtils.damp(speed, TURN, 1.5, delta);
      angle += speed * delta;
    }
    model.rotation.y = angle;
    model.position.y = isCalm ? 0 : Math.sin(time * 1.6) * 0.05;
  }

  // The canvas goes away together with its listeners.
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag) return;
    angle += (event.clientX - drag.x) * 0.012;
    drag.x = event.clientX;
    speed = 0;
    stage.redraw();
  });
  const letGo = () => { drag = null; };
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', letGo);
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y';
  stage.start();

  return {
    ready: stage.ready,
    dispose: stage.dispose,
  };
}
