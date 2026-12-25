// The living Ripple Tree. The user is the root, everybody the skill reached is
// a leaf. A branch glows when it was grown by somebody the user taught.
import { hierarchy, tree } from 'd3-hierarchy';
import {
  AdditiveBlending, CanvasTexture, Color, Group, MathUtils, Mesh, MeshStandardMaterial, QuadraticBezierCurve3, Sprite,
  SpriteMaterial, TubeGeometry, Vector3,
} from 'three';
import { objectAt, watchHand } from './hand.js';
import { ball, clay, COLORS, turned } from './models.js';
import { createStage } from './stage.js';

const TRUNK = 1.5;
const RISE = 1.05; // how much higher each step is, at least
const STEP = 1.45; // how much further out each step is
const ROOM = 1.25; // space each person needs along their ring
const GROW = 0.9; // seconds for one branch
const TUBE = { along: 28, around: 9 };
const LEAVES = ['coral', 'sun', 'teal'];
const MANY = 18; // with more people, only some names are shown

// Everybody in the tree in layout order, with their place in space.
function layOut(data) {
  const root = hierarchy(data);
  const perRing = [];
  root.each((node) => { perRing[node.depth] = (perRing[node.depth] ?? 0) + 1; });
  const step = Math.max(STEP, ...perRing.map((count, depth) => (depth ? (count * ROOM) / (2 * Math.PI * depth) : 0)));
  const rise = Math.max(RISE, step * 0.42); // a wide tree is also a tall one
  const outward = (depth) => (depth * 0.8 + 0.4) * step;
  tree().size([2 * Math.PI, 1]).separation((a, b) => (a.parent === b.parent ? 1 : 2) / a.depth)(root);
  root.each((node) => {
    node.place = node.depth === 0
      ? new Vector3(0, TRUNK, 0)
      // The small twist keeps a single line of people from being flat.
      : new Vector3(0, TRUNK + node.depth * rise - 0.25, outward(node.depth)).applyAxisAngle(new Vector3(0, 1, 0), node.x + node.depth * 0.35);
  });
  return { people: root.descendants().slice(1), reach: outward(root.height), top: TRUNK + root.height * rise };
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 205, 100, 0.9)');
  gradient.addColorStop(0.35, 'rgba(255, 185, 46, 0.3)');
  gradient.addColorStop(1, 'rgba(255, 185, 46, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

const glowing = () => new MeshStandardMaterial({ color: COLORS.sun, emissive: new Color(COLORS.sun), emissiveIntensity: 0.7, roughness: 0.4 });

function buildLeaf(color) {
  const leaf = new Group();
  leaf.add(new Mesh(ball(0.33), clay(color)));
  for (let i = 0; i < 4; i += 1) {
    const blade = new Mesh(ball(0.34).scale(1, 0.2, 0.55).translate(0.42, 0, 0), clay('leaf'));
    blade.rotation.set(0, (i / 4) * Math.PI * 2 + 0.4, 0.35, 'YXZ');
    blade.position.y = -0.14;
    leaf.add(blade);
  }
  return leaf;
}

// data: the tree of one skill. newIds: people who grow now, the others are
// already there. labels: Map of person id to page element, 'root' is the user.
// onPick(id) runs when a leaf is clicked.
export function mountRipple(container, { data, newIds, labels, onPick, onLost }) {
  const stage = createStage(container, { fov: 32, pauseBehindPopup: true, onFrame, onLost });
  const { scene, camera, canvas } = stage;
  const world = new Group();
  scene.add(world);
  const { people, reach, top } = layOut(data);
  const glow = glowTexture();
  const isMany = people.length > MANY;

  world.add(new Mesh(turned([[0, -0.35], [1.15, -0.35], [1.25, -0.25], [0.95, 0.02], [0.4, 0.14], [0, 0.16]]), clay('leaf')));
  const trunk = new Mesh(
    new TubeGeometry(new QuadraticBezierCurve3(new Vector3(0, 0, 0), new Vector3(0.14, TRUNK * 0.5, 0.05), new Vector3(0, TRUNK, 0)), 20, 0.24, 16),
    clay('wood'),
  );
  world.add(trunk, new Mesh(ball(0.31).translate(0, TRUNK, 0), clay('wood')));

  // New people wait for the branch they grow from.
  const startOf = new Map();
  let line = 0;
  const branches = people.map((node) => {
    const { id } = node.data;
    const isNew = newIds.has(id);
    const start = isNew ? Math.max(0.5 + line * 0.12, (startOf.get(node.parent.data.id) ?? -Infinity) + GROW * 0.8) : -100;
    if (isNew) line += 1;
    startOf.set(id, start);

    const from = node.parent.place;
    const bend = from.clone().lerp(node.place, 0.35).add(new Vector3(0, 0.55, 0));
    const curve = new QuadraticBezierCurve3(from, bend, node.place);
    const isGlowing = node.depth > 1;
    const tube = new Mesh(
      new TubeGeometry(curve, TUBE.along, Math.max(0.05, 0.19 - node.depth * 0.04), TUBE.around),
      isGlowing ? glowing() : clay('wood'),
    );
    const leaf = buildLeaf(LEAVES[(node.depth - 1) % 3]);
    leaf.position.copy(node.place);
    leaf.rotation.y = node.x;
    world.add(tube, leaf);

    let halo = null;
    let spark = null;
    if (isGlowing) {
      const shine = () => new Sprite(new SpriteMaterial({ map: glow, blending: AdditiveBlending, depthWrite: false, transparent: true }));
      halo = shine();
      halo.position.copy(node.place);
      spark = shine();
      spark.scale.setScalar(0.55);
      world.add(halo, spark);
    }
    return { id, node, curve, tube, leaf, halo, spark, start, isNew, size: 1 };
  });
  const leaves = branches.map((branch) => branch.leaf);

  let clock = 0;
  let spin = 0.4;
  let speed = 0.12;
  let isHeld = false;
  let chosen = null;
  const spot = new Vector3();

  function onFrame({ time, delta, isCalm }) {
    clock = isCalm ? 1000 : clock + delta;
    if (!isHeld && !isCalm) {
      speed = MathUtils.damp(speed, chosen ? 0 : 0.12, 1.8, delta);
      spin += speed * delta;
    }
    world.rotation.y = spin;

    branches.forEach((branch, i) => {
      const { id, node, curve, tube, leaf, halo, spark, start, isNew } = branch;
      const grown = MathUtils.clamp((clock - start) / GROW, 0, 1);
      tube.visible = grown > 0;
      tube.geometry.setDrawRange(0, Math.round(MathUtils.smoothstep(grown, 0, 1) * TUBE.along) * TUBE.around * 6);
      const open = MathUtils.clamp((clock - start - GROW * 0.85) / 0.5, 0, 1);
      const wanted = id === chosen ? 1.45 : 1;
      branch.size = isCalm ? wanted : MathUtils.damp(branch.size, wanted, 9, delta);
      leaf.visible = open > 0;
      const pop = 1 + 2.7 * (open - 1) ** 3 + 1.7 * (open - 1) ** 2;
      leaf.scale.setScalar(Math.max(0.001, pop * branch.size));
      leaf.position.y = node.place.y + (isCalm ? 0 : Math.sin(time * 1.1 + i * 1.3) * 0.05);
      if (halo) {
        // A branch that has just grown shines more for a while.
        const fresh = isNew ? Math.max(0, 1 - Math.max(0, clock - start - GROW) / 7) : 0;
        tube.material.emissiveIntensity = 0.55 + fresh * 0.9 + (isCalm ? 0 : Math.sin(time * 2 + i) * 0.12);
        halo.scale.setScalar(Math.max(0.001, open * (isMany ? 0.9 : 1.6) * (1 + fresh * (isMany ? 0.3 : 0.8))));
        spark.visible = !isCalm && grown === 1;
        if (spark.visible) curve.getPoint((time * 0.45 + i * 0.37) % 1, spark.position);
      }
    });

    // Step back until the whole tree fits, whichever way it is turned.
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const height = top + 1.9;
    const width = 2 * reach + 1.6;
    const distance = Math.max(height / 2 / half, width / 2 / half / camera.aspect) + reach * 0.4;
    camera.position.set(0, top / 2 + distance * 0.2, distance);
    camera.lookAt(0, top / 2 - 0.05, 0);
    camera.updateMatrixWorld();
    world.updateMatrixWorld();
    placeLabels(distance);
  }

  // Puts a label at `spot`.
  function placeLabel(label, isShown) {
    label.style.opacity = isShown ? 1 : 0;
    if (!isShown) return;
    spot.project(camera);
    const { clientWidth: width, clientHeight: height } = container;
    const side = label.offsetWidth / 2;
    const x = MathUtils.clamp((spot.x * 0.5 + 0.5) * width, side, width - side);
    label.style.transform = `translate(${x}px, ${(0.5 - spot.y * 0.5) * height}px) translate(-50%, 0)`;
  }

  function placeLabels(distance) {
    spot.set(0, -0.45, 0);
    placeLabel(labels.get('root'), true);
    for (const { id, leaf, isNew } of branches) {
      const label = labels.get(id);
      leaf.getWorldPosition(spot);
      const depth = spot.distanceTo(camera.position) - distance; // more than 0 is on the far side
      const isShown = leaf.visible && leaf.scale.x > 0.5 && (id === chosen || (!isMany && depth < reach * 0.45) || (isNew && !isMany));
      label.style.zIndex = id === chosen ? 3 : 2;
      spot.y -= 0.42;
      placeLabel(label, isShown);
    }
  }

  function choose(id) {
    if (id === chosen) return;
    chosen = id;
    stage.redraw();
  }
  const personAt = (event) => {
    const index = objectAt(event, canvas, camera, leaves, 0.55);
    return index !== -1 && leaves[index].visible ? branches[index].id : null;
  };
  const stopHand = watchHand(canvas, {
    onGrab() {
      isHeld = true;
      speed = 0;
    },
    onTurn(share, seconds) {
      const turn = share * Math.PI * 1.5;
      spin += turn;
      speed = MathUtils.clamp(turn / seconds, -6, 6);
      stage.redraw();
    },
    onRelease(wasMoving) {
      isHeld = false;
      if (!wasMoving) speed = 0;
    },
    onTap(event) {
      const id = personAt(event);
      if (id) onPick(id);
    },
    onHover(event) {
      const id = event ? personAt(event) : null;
      choose(id);
      if (event) canvas.style.cursor = id ? 'pointer' : 'grab';
    },
  });
  stage.start();

  return {
    ready: stage.ready,
    choose,
    dispose() {
      stopHand();
      glow.dispose();
      stage.dispose();
    },
  };
}
