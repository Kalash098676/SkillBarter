// The landing ring: three arrows that chase each other, with clay objects riding on them.
import { ConeGeometry, Group, MathUtils, Mesh, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { objectAt, watchHand } from './hand.js';
import { buildModel, clay } from './models.js';
import { createStage } from './stage.js';

const RADIUS = 3.3;
const RIDE_HEIGHT = 1.05;
const REACH = 1.05; // how close to an object a click counts
const DISTANCE = 15.8; // for a square picture, a wider one can come closer
const DRIFT = 0.16; // radians per second
const ARCS = ['coral', 'teal', 'ink'];
const GAP = 0.2;

function buildRing() {
  const ring = new Group();
  const third = (Math.PI * 2) / 3;
  ARCS.forEach((color, i) => {
    const arc = new Group();
    const length = third - GAP - 0.12;
    arc.add(new Mesh(new TorusGeometry(RADIUS, 0.17, 14, 56, length), clay(color)));
    const start = new Mesh(new SphereGeometry(0.17, 18, 14), clay(color));
    start.position.set(RADIUS, 0, 0);
    const head = new Mesh(new ConeGeometry(0.42, 0.72, 32), clay(color));
    head.position.set(RADIUS * Math.cos(length + 0.08), RADIUS * Math.sin(length + 0.08), 0);
    head.rotation.z = length + 0.08;
    arc.add(start, head);
    arc.rotation.z = i * third;
    ring.add(arc);
  });
  ring.rotation.x = -Math.PI / 2;
  return ring;
}

// A small overshoot, so the objects land on the ring with a bounce.
const bounce = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

// onPick(index) runs when an object is clicked or tapped.
export function mountRing(container, { kinds, onPick, onLost }) {
  const stage = createStage(container, { pauseBehindPopup: true, onFrame, onLost });
  const { scene, camera, canvas } = stage;
  const spinner = new Group();
  scene.add(spinner);

  const riders = kinds.map((kind, i) => {
    const angle = (i / kinds.length) * Math.PI * 2;
    const model = new Group(); // filled when the stage starts
    model.position.set(Math.sin(angle) * RADIUS, RIDE_HEIGHT, Math.cos(angle) * RADIUS);
    spinner.add(model);
    return { kind, model, angle, size: 1 };
  });

  let spin = 0.3;
  let speed = DRIFT;
  let target = null; // the angle to turn to, after focus(index)
  let hovered = -1;
  let isHeld = false;
  const mouse = new Vector2(); // -1 to 1 over the whole window
  const view = new Vector2();
  let scrolled = 0;

  function onFrame({ time, delta, isCalm }) {
    if (target !== null) {
      spin = isCalm ? target : MathUtils.damp(spin, target, 5, delta);
      if (Math.abs(spin - target) < 0.002 && hovered === -1) target = null;
      speed = 0;
    } else if (!isHeld && !isCalm) {
      speed = MathUtils.damp(speed, hovered === -1 ? DRIFT : 0, 1.8, delta);
      spin += speed * delta;
    }
    spinner.rotation.y = spin;

    riders.forEach((rider, i) => {
      const arrival = isCalm ? 1 : MathUtils.clamp((time - 0.15 - i * 0.12) / 0.6, 0, 1);
      const wanted = i === hovered ? 1.22 : 1;
      rider.size = isCalm ? wanted : MathUtils.damp(rider.size, wanted, 9, delta);
      rider.model.scale.setScalar(Math.max(0.001, bounce(arrival) * rider.size));
      // Always show the front, with a slow sway.
      rider.model.rotation.y = -spin + (isCalm ? -0.35 : Math.sin(time * 0.8 + i * 1.7) * 0.45);
      rider.model.position.y = RIDE_HEIGHT + (isCalm ? 0 : Math.sin(time * 1.3 + i) * 0.09);
    });

    if (isCalm) {
      view.set(0, 0);
      scrolled = 0;
    } else {
      view.x = MathUtils.damp(view.x, mouse.x, 4, delta);
      view.y = MathUtils.damp(view.y, mouse.y, 4, delta);
      const { top, height } = container.getBoundingClientRect();
      scrolled = MathUtils.damp(scrolled, MathUtils.clamp((80 - top) / height, 0, 1), 6, delta);
    }
    // Scrolling lifts the camera until it looks down through the ring.
    const lift = 0.6 + scrolled * 0.5 + view.y * 0.1;
    const side = view.x * 0.22;
    const distance = DISTANCE / Math.min(camera.aspect, 1.2) + scrolled * 3.5;
    camera.position.set(
      Math.sin(side) * Math.cos(lift) * distance,
      Math.sin(lift) * distance,
      Math.cos(side) * Math.cos(lift) * distance,
    );
    camera.lookAt(0, 0.45 - scrolled * 0.4, 0);
  }

  const models = riders.map((rider) => rider.model);
  const riderAt = (event) => objectAt(event, canvas, camera, models, REACH);

  function highlight(index) {
    if (index === hovered) return;
    hovered = index;
    stage.redraw();
  }

  const followMouse = (event) => {
    if (event.pointerType !== 'mouse') return;
    mouse.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', followMouse, { passive: true });

  const stopHand = watchHand(canvas, {
    onGrab() {
      isHeld = true;
      target = null;
      speed = 0;
    },
    onTurn(share, seconds) {
      const turn = share * Math.PI * 1.3;
      spin += turn;
      speed = MathUtils.clamp(turn / seconds, -7, 7);
      stage.redraw();
    },
    onRelease(wasMoving) {
      isHeld = false;
      if (!wasMoving) speed = 0;
    },
    onTap(event) {
      const index = riderAt(event);
      if (index !== -1) onPick(index);
    },
    onHover(event) {
      const index = event ? riderAt(event) : -1;
      highlight(index);
      if (event) canvas.style.cursor = index === -1 ? 'grab' : 'pointer';
    },
  });
  stage.start([() => spinner.add(buildRing()), ...riders.map(({ kind, model }) => () => model.add(buildModel(kind)))]);

  return {
    ready: stage.ready,
    // Brings an object to the front, or lets go of it with -1.
    focus(index) {
      highlight(index);
      if (index === -1) {
        target = null;
        return;
      }
      const away = MathUtils.euclideanModulo(-riders[index].angle - spin + Math.PI, Math.PI * 2) - Math.PI;
      target = spin + away;
      stage.redraw();
    },
    dispose() {
      window.removeEventListener('pointermove', followMouse);
      stopHand();
      stage.dispose();
    },
  };
}
