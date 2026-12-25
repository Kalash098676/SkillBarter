// Mouse and finger on a 3D picture: drag, tap and hover.
import { Raycaster, Sphere, Vector2, Vector3 } from 'three';

// onTurn(share, seconds) gets the sideways movement as a share of the width.
// onRelease(wasMoving) comes after every drag or tap, onTap only after a tap.
// onHover gets the event, or null when the mouse leaves. Returns a stop function.
export function watchHand(canvas, { onGrab, onTurn, onRelease, onTap, onHover }) {
  const events = new AbortController();
  const listen = (type, handler) => canvas.addEventListener(type, handler, { signal: events.signal, passive: true });
  let drag = null;

  listen('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    canvas.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, at: event.timeStamp, moved: false };
    onGrab?.();
  });
  listen('pointermove', (event) => {
    if (!drag) {
      if (event.pointerType === 'mouse') onHover?.(event);
      return;
    }
    if (event.pointerId !== drag.id) return;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 7) drag.moved = true;
    if (!drag.moved) return;
    canvas.style.cursor = 'grabbing';
    onHover?.(null);
    onTurn((event.clientX - drag.x) / canvas.clientWidth, Math.max((event.timeStamp - drag.at) / 1000, 0.008));
    drag.x = event.clientX;
    drag.at = event.timeStamp;
  });
  listen('pointerup', (event) => {
    if (event.pointerId !== drag?.id) return;
    const { moved, at } = drag;
    drag = null;
    canvas.style.cursor = 'grab';
    onRelease?.(moved && event.timeStamp - at <= 90);
    if (!moved) onTap?.(event);
  });
  // The browser took over the finger to scroll the page.
  listen('pointercancel', () => {
    drag = null;
    onRelease?.(false);
  });
  listen('pointerleave', () => { if (!drag) onHover?.(null); });

  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'pan-y'; // sideways turns the picture, up and down scrolls the page
  return () => events.abort();
}

const raycaster = new Raycaster();
const area = new Sphere();
const hit = new Vector3();

// The index of the object under the pointer, or -1. A ball around each object
// is easier to tap than the object itself.
export function objectAt(event, canvas, camera, objects, reach) {
  const { left, top, width, height } = canvas.getBoundingClientRect();
  raycaster.setFromCamera(
    new Vector2(((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2),
    camera,
  );
  area.radius = reach;
  let nearest = -1;
  let nearestDistance = Infinity;
  objects.forEach((object, i) => {
    object.getWorldPosition(area.center);
    if (!raycaster.ray.intersectSphere(area, hit)) return;
    const distance = hit.distanceTo(camera.position);
    if (distance < nearestDistance) [nearest, nearestDistance] = [i, distance];
  });
  return nearest;
}
