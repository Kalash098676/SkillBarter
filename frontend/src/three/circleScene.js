// Three clay people and the ring that draws itself between them.
import {
  BoxGeometry, ConeGeometry, Curve, Group, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Object3D, SphereGeometry,
  TorusGeometry, TubeGeometry, Vector3, Color,
} from 'three';
import { buildPerson, clay, COLORS } from './models.js';
import { createStage } from './stage.js';

const RADIUS = 2.9;
const THIRD = (Math.PI * 2) / 3;
const GAP = 0.42; // room for a person, in radians
const TUBE = { along: 60, around: 14 };
const PEOPLE = ['coral', 'sun', 'teal'];
const CONFETTI = 150;
const UP = new Vector3(0, 1, 0);

const at = (angle, y = 0) => new Vector3(Math.sin(angle) * RADIUS, y, Math.cos(angle) * RADIUS);
const bounce = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

class Arc extends Curve {
  constructor(from, to) {
    super();
    this.from = from;
    this.to = to;
  }
  getPoint(t, target = new Vector3()) {
    return target.copy(at(MathUtils.lerp(this.from, this.to, t)));
  }
}

function buildArc(color, index) {
  const from = index * THIRD + GAP;
  const to = (index + 1) * THIRD - GAP - 0.16;
  const tube = new Mesh(new TubeGeometry(new Arc(from, to), TUBE.along, 0.13, TUBE.around), clay(color));
  const start = new Mesh(new SphereGeometry(0.13, 16, 12), clay(color));
  start.position.copy(at(from));
  const head = new Mesh(new ConeGeometry(0.33, 0.58, 28), clay(color));
  const group = new Group();
  group.add(tube, start, head);
  return {
    group,
    // Shows the first part of the arrow, from 0 to 1.
    draw(part) {
      group.visible = part > 0;
      const steps = Math.round(part * TUBE.along);
      tube.geometry.setDrawRange(0, steps * TUBE.around * 6);
      const angle = MathUtils.lerp(from, to, steps / TUBE.along);
      head.position.copy(at(angle + 0.07));
      head.quaternion.setFromUnitVectors(UP, new Vector3(Math.cos(angle), 0, -Math.sin(angle)));
      head.scale.setScalar(Math.min(1, part * 5) || 0.001);
    },
  };
}

function buildConfetti() {
  const mesh = new InstancedMesh(new BoxGeometry(0.15, 0.24, 0.03), new MeshBasicMaterial(), CONFETTI);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const colors = ['coral', 'sun', 'teal', 'cream'].map((name) => new Color(COLORS[name]));
  const pieces = Array.from({ length: CONFETTI }, (_, i) => {
    mesh.setColorAt(i, colors[i % colors.length]);
    const angle = Math.random() * Math.PI * 2;
    const push = 1.2 + Math.random() * 3.6;
    return {
      x: Math.sin(angle) * push, y: 5 + Math.random() * 4.5, z: Math.cos(angle) * push,
      turn: 3 + Math.random() * 7, lean: Math.random() * Math.PI, drag: 0.6 + Math.random() * 0.5,
    };
  });
  const dummy = new Object3D();
  return {
    mesh,
    // age is in seconds since the burst.
    show(age) {
      mesh.visible = age >= 0 && age < 3.2;
      if (!mesh.visible) return;
      pieces.forEach(({ x, y, z, turn, lean, drag }, i) => {
        const reach = (1 - Math.exp(-drag * age * 1.6)) / drag;
        dummy.position.set(x * reach, 0.4 + y * age - 4.6 * age * age, z * reach);
        dummy.rotation.set(age * turn, lean, age * turn * 0.6);
        dummy.scale.setScalar(MathUtils.clamp((3.2 - age) * 2, 0.001, 1));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// labels are three page elements that follow the people. leg is the time one
// arrow takes, in seconds. Call play() to draw the circle.
export function mountCircle(container, { labels, leg, onLost }) {
  const stage = createStage(container, { fov: 30, pauseBehindPopup: true, onFrame, onLost });
  const { scene, camera } = stage;
  const world = new Group();
  scene.add(world);

  // The dark track that waits for the circle.
  const track = new Mesh(new TorusGeometry(RADIUS, 0.05, 10, 90), clay('track'));
  track.rotation.x = Math.PI / 2;
  world.add(track);

  const people = PEOPLE.map((color, i) => {
    const model = buildPerson(color, { hasBun: color === 'teal' });
    model.position.copy(at(i * THIRD));
    world.add(model);
    return model;
  });
  const arcs = PEOPLE.map(buildArc);
  arcs.forEach(({ group }) => world.add(group));
  const confetti = buildConfetti();
  scene.add(confetti.mesh);

  let clock = -1; // seconds since play(), or -1 while waiting
  const spot = new Vector3();

  function onFrame({ time, delta, isCalm }) {
    if (clock >= 0) clock = isCalm ? 1000 : clock + delta;
    world.rotation.y = isCalm ? 0 : Math.sin(time * 0.5) * 0.09;

    people.forEach((model, i) => {
      // You are there from the start. The others arrive when an arrow reaches them.
      const arrival = i === 0 ? 1 : MathUtils.clamp((clock - i * leg + 0.1) / 0.5, 0, 1);
      model.visible = arrival > 0;
      model.scale.setScalar(Math.max(0.001, bounce(arrival)));
      const age = clock - 3 * leg;
      const jump = !isCalm && age > 0 && age < 1.8 ? Math.abs(Math.sin(age * 5.2 + i * 0.5)) * 0.5 * (1 - age / 1.8) : 0;
      model.position.y = jump;
      model.rotation.y = -world.rotation.y + (isCalm ? 0 : Math.sin(time * 0.9 + i * 2) * 0.22);
    });
    arcs.forEach((arc, i) => {
      const part = MathUtils.clamp((clock - i * leg - 0.15) / (leg - 0.2), 0, 1);
      arc.draw(MathUtils.smoothstep(part, 0, 1));
    });
    confetti.show(isCalm || clock < 0 ? -1 : clock - 3 * leg);

    const distance = 14.6 / Math.min(camera.aspect, 1.15);
    camera.position.set(0, Math.sin(0.52) * distance, Math.cos(0.52) * distance);
    camera.lookAt(0, 0.15, 0);
    camera.updateMatrixWorld();
    world.updateMatrixWorld();
    placeLabels();
  }

  function placeLabels() {
    const { clientWidth: width, clientHeight: height } = container;
    labels.forEach((label, i) => {
      if (!label) return;
      const isFront = i === 0;
      label.style.opacity = people[i].visible ? 1 : 0;
      spot.copy(at(i * THIRD, isFront ? -0.75 : 1.95));
      world.localToWorld(spot).project(camera);
      const half = label.offsetWidth / 2;
      const x = MathUtils.clamp((spot.x * 0.5 + 0.5) * width, half, width - half);
      const tall = label.offsetHeight;
      const y = MathUtils.clamp((0.5 - spot.y * 0.5) * height, isFront ? 0 : tall, isFront ? height - tall : height);
      label.style.transform = `translate(${x}px, ${y}px) translate(-50%, ${isFront ? '0' : '-100%'})`;
    });
  }

  stage.start();
  return {
    ready: stage.ready,
    play() {
      clock = 0;
      stage.redraw();
    },
    dispose: stage.dispose,
  };
}
