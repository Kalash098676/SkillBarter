// The credit coin. The skills are page elements that orbit it: their place
// comes from here, and their z-index puts them in front of or behind the coin.
import { CanvasTexture, Group, MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry, Vector3 } from 'three';
import { clay, puck } from './models.js';
import { createStage } from './stage.js';

const ORBITS = [
  { radius: 3, lean: 0.36, speed: 0.34, color: 'coral' }, // skills you teach
  { radius: 2.55, lean: -0.42, speed: -0.27, color: 'teal' }, // skills you want
];
const DISTANCE = 13.6;

function drawNumber(canvas, number) {
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, 256, 256);
  context.fillStyle = '#1d2350';
  context.font = `600 ${number > 99 ? 110 : 165}px "Outfit Variable", sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  // Centre the drawn shape, not the line of text.
  const { actualBoundingBoxAscent: above, actualBoundingBoxDescent: below } = context.measureText(number);
  context.fillText(number, 128, 128 + (above - below) / 2);
}

function buildCoin(numberTexture) {
  const coin = new Group();
  coin.add(new Mesh(puck(1.4, 0.36), clay('sun')));
  const face = new MeshStandardMaterial({ map: numberTexture, transparent: true, roughness: 0.4 });
  for (const side of [1, -1]) {
    const rim = new Mesh(new TorusGeometry(1.13, 0.055, 12, 64), clay('gold'));
    rim.position.z = side * 0.18;
    const number = new Mesh(new PlaneGeometry(1.9, 1.9), face);
    number.position.z = side * 0.19;
    if (side === -1) number.rotation.y = Math.PI;
    coin.add(rim, number);
  }
  return coin;
}

// chips: [{ element, orbit }] with orbit 0 for teaching and 1 for learning.
export function mountCoin(container, { credits, chips, onLost }) {
  const stage = createStage(container, { fov: 30, pauseBehindPopup: true, onFrame, onLost });
  const { scene, camera, canvas } = stage;
  canvas.style.zIndex = 1;
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y';

  const picture = document.createElement('canvas');
  picture.width = 256;
  picture.height = 256;
  const texture = new CanvasTexture(picture);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const coin = buildCoin(texture);
  scene.add(coin);

  let shown = credits;
  const write = () => {
    drawNumber(picture, shown);
    texture.needsUpdate = true;
    stage.redraw();
  };
  write();
  // The page font may arrive later than the coin.
  document.fonts.load('600 165px "Outfit Variable"').then(write, () => {});

  // With more than four skills only the nearest one shows its name.
  const riders = ORBITS.map((orbit, i) => {
    const elements = chips.filter((chip) => chip.orbit === i).map((chip) => chip.element);
    if (elements.length > 0) {
      const track = new Mesh(new TorusGeometry(orbit.radius, 0.028, 8, 120), clay(orbit.color));
      track.rotation.set(Math.PI / 2, orbit.lean, 0);
      scene.add(track);
    }
    return { ...orbit, elements, namesFrom: elements.length > 4 ? Math.cos(Math.PI / elements.length) + 0.02 : 0.1 };
  });

  let angle = 0.5;
  let push = 0; // extra turn from the hand, slows down by itself
  let flip = 0; // extra turn of the coin when the credits change
  let drag = null;
  const spot = new Vector3();
  const axis = new Vector3(0, 0, 1);

  function onFrame({ time, delta, isCalm }) {
    if (!drag && !isCalm) {
      push = MathUtils.damp(push, 0, 1.6, delta);
      angle += delta + push * delta;
    }
    flip = isCalm ? 0 : MathUtils.damp(flip, 0, 2.2, delta);
    // The coin swings instead of spinning, so the number stays readable.
    coin.rotation.y = isCalm ? -0.25 : Math.sin(time * 0.7) * 0.6 + flip;
    coin.position.y = isCalm ? 0 : Math.sin(time * 1.2) * 0.07;

    const distance = DISTANCE / Math.min(camera.aspect, 1.45);
    camera.position.set(0, distance * 0.27, distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const { clientWidth: width, clientHeight: height } = container;
    for (const { radius, lean, speed, elements, namesFrom } of riders) {
      elements.forEach((element, i) => {
        const at = angle * speed + (i / elements.length) * Math.PI * 2;
        const depth = Math.cos(at); // 1 is nearest, -1 is farthest
        spot.set(Math.sin(at) * radius, 0, depth * radius).applyAxisAngle(axis, lean).project(camera);
        element.style.transform = `translate(${(spot.x * 0.5 + 0.5) * width}px, ${(0.5 - spot.y * 0.5) * height}px) translate(-50%, -50%) scale(${(0.86 + depth * 0.2).toFixed(3)})`;
        element.style.zIndex = depth > 0 ? 2 : 0;
        element.style.setProperty('--name', MathUtils.smoothstep(depth, namesFrom - 0.02, namesFrom + 0.02).toFixed(2));
      });
    }
  }

  // These listeners go away together with the canvas.
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, at: event.timeStamp };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const turn = ((event.clientX - drag.x) / container.clientWidth) * 14;
    angle += turn;
    push = MathUtils.clamp(turn / Math.max((event.timeStamp - drag.at) / 1000, 0.008), -25, 25);
    drag = { x: event.clientX, at: event.timeStamp };
    stage.redraw();
  });
  const letGo = () => { drag = null; };
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', letGo);
  stage.start();

  return {
    ready: stage.ready,
    setCredits(next) {
      if (next === shown) return;
      shown = next;
      flip = Math.PI * 4;
      write();
    },
    dispose() {
      texture.dispose();
      stage.dispose();
    },
  };
}
