// The clay objects, built from simple shapes. Each one is centred on zero and
// about two units tall.
import {
  CapsuleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial,
  Shape, SphereGeometry, TorusGeometry, Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COLORS = {
  ink: '#1d2350', coral: '#ff6b52', sun: '#ffb92e', teal: '#12a592', cream: '#fff6e6', leaf: '#0c8073', soil: '#5a3327', skin: '#c98a5e', track: '#3d4580', gold: '#e8940c', wood: '#b9774a',
};

export const clay = (color) => new MeshStandardMaterial({ color: COLORS[color], roughness: 0.34, metalness: 0 });

function add(group, geometry, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) {
  const mesh = new Mesh(geometry, clay(color));
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  group.add(mesh);
  return mesh;
}

const box = (width, height, depth, radius = 0.08) => new RoundedBoxGeometry(width, height, depth, 2, radius);
export const ball = (radius) => new SphereGeometry(radius, radius < 0.15 ? 12 : 24, radius < 0.15 ? 8 : 16);
const rod = (radius, height, bottom = radius) => new CylinderGeometry(radius, bottom, height, radius < 0.1 ? 10 : 32);
const FACING = [Math.PI / 2, 0, 0]; // turns a rod towards the viewer

// A flat round piece with soft edges, facing the viewer.
export function puck(radius, depth) {
  const bevel = depth * 0.35;
  const shape = new Shape();
  shape.absarc(0, 0, radius - bevel, 0, Math.PI * 2);
  return new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 24,
  }).translate(0, 0, -(depth - 2 * bevel) / 2);
}

// Turns a side profile, given as [radius, height] pairs, into a round body.
export const turned = (points) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 36);

function guitar() {
  const group = new Group();
  add(group, puck(0.62, 0.36), 'coral', [0, -0.55, 0]);
  add(group, puck(0.47, 0.36), 'coral', [0, 0.08, 0]);
  add(group, puck(0.21, 0.06), 'ink', [0, -0.13, 0.18]);
  add(group, box(0.42, 0.1, 0.1, 0.04), 'ink', [0, -0.72, 0.2]);
  add(group, box(0.17, 1.25, 0.12, 0.04), 'ink', [0, 0.78, 0.17]);
  add(group, box(0.3, 0.4, 0.14, 0.06), 'teal', [0, 1.48, 0.17]);
  for (const side of [-1, 1]) {
    for (const y of [1.38, 1.56]) add(group, ball(0.06), 'cream', [side * 0.2, y, 0.17]);
    add(group, rod(0.012, 2.1), 'cream', [side * 0.045, 0.32, 0.245]);
  }
  group.children.forEach((part) => { part.position.y -= 0.25; });
  group.rotation.z = -0.38;
  group.scale.setScalar(0.84);
  return group;
}

function camera() {
  const group = new Group();
  add(group, box(1.75, 1.1, 0.62, 0.17), 'ink');
  add(group, box(1.77, 0.3, 0.64, 0.12), 'coral', [0, -0.12, 0]);
  add(group, box(0.66, 0.34, 0.48, 0.1), 'ink', [0, 0.6, 0]);
  add(group, rod(0.13, 0.16), 'coral', [-0.6, 0.6, 0]);
  add(group, box(0.26, 0.18, 0.08, 0.04), 'cream', [0.6, 0.32, 0.3]);
  add(group, rod(0.46, 0.34), 'cream', [0, -0.03, 0.42], FACING);
  add(group, rod(0.37, 0.4), 'teal', [0, -0.03, 0.46], FACING);
  add(group, ball(0.28), 'ink', [0, -0.03, 0.56]);
  add(group, ball(0.06), 'cream', [-0.1, 0.1, 0.8]);
  return group;
}

function laptop() {
  const group = new Group();
  add(group, box(1.9, 0.13, 1.2, 0.06), 'cream', [0, -0.55, 0.3]);
  add(group, box(1.6, 0.04, 0.58, 0.02), 'ink', [0, -0.48, 0.16]);
  add(group, box(0.5, 0.03, 0.3, 0.015), 'teal', [0, -0.48, 0.68]);

  const lid = new Group();
  lid.position.set(0, -0.5, -0.28);
  lid.rotation.x = -0.24;
  add(lid, box(1.9, 1.28, 0.12, 0.06), 'teal', [0, 0.66, 0]);
  add(lid, box(1.7, 1.08, 0.04, 0.02), 'ink', [0, 0.67, 0.055]);
  const lines = [['coral', 0.5, 0], ['sun', 0.85, 0.18], ['cream', 0.6, 0.18], ['teal', 0.4, 0]];
  lines.forEach(([color, width, indent], i) => {
    add(lid, box(width, 0.1, 0.05, 0.02), color, [-0.7 + indent + width / 2, 1.02 - i * 0.23, 0.075]);
  });
  group.add(lid);
  return group;
}

function pot() {
  const group = new Group();
  add(group, turned([[0, -0.75], [0.7, -0.75], [0.84, -0.66], [0.88, -0.5], [0.88, 0.2], [0.93, 0.26], [0.88, 0.32], [0, 0.32]]), 'teal');
  add(group, turned([[0.9, 0.3], [0.9, 0.38], [0.74, 0.5], [0.4, 0.62], [0, 0.66]].reverse()), 'coral').material.side = 2;
  add(group, rod(0.07, 0.16), 'ink', [0, 0.7, 0]);
  add(group, ball(0.16), 'sun', [0, 0.84, 0]);
  for (const side of [-1, 1]) {
    add(group, new TorusGeometry(0.2, 0.07, 14, 28), 'ink', [side * 0.94, -0.02, 0], [Math.PI / 2, 0, 0]);
  }
  return group;
}

function plant() {
  const group = new Group();
  add(group, turned([[0, -0.95], [0.4, -0.95], [0.46, -0.9], [0.6, -0.25], [0.68, -0.22], [0.68, -0.04], [0.56, -0.04], [0.54, -0.14], [0, -0.14]]), 'coral');
  add(group, rod(0.55, 0.06), 'soil', [0, -0.12, 0]);
  const leaf = ball(0.5).scale(0.42, 1, 0.16).translate(0, 0.5, 0);
  const grow = (count, lean, size, color, twist) => {
    for (let i = 0; i < count; i += 1) {
      const stem = new Group();
      stem.position.y = -0.12;
      stem.rotation.y = twist + (i / count) * Math.PI * 2;
      add(stem, leaf.clone(), color, [0, 0, 0], [lean, 0, 0]).scale.setScalar(size);
      group.add(stem);
    }
  };
  grow(5, 0.95, 0.95, 'leaf', 0);
  grow(4, 0.5, 1.1, 'teal', 0.5);
  grow(1, 0.05, 1.2, 'teal', 0.3);
  leaf.dispose();
  return group;
}

function cake() {
  const group = new Group();
  add(group, turned([[0, -0.8], [1.02, -0.8], [1.08, -0.72], [1, -0.7], [0, -0.7]]), 'teal');
  add(group, turned([[0, -0.7], [0.82, -0.7], [0.84, -0.66], [0.84, 0.1], [0, 0.1]]), 'cream');
  add(group, turned([[0.85, -0.4], [0.88, -0.36], [0.88, -0.28], [0.85, -0.24]]), 'coral');
  add(group, turned([[0.8, -0.02], [0.92, 0], [0.94, 0.1], [0.88, 0.22], [0.76, 0.26], [0, 0.26]]), 'coral');
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * Math.PI * 2;
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    add(group, new CapsuleGeometry(0.1, 0.12 + (i % 3) * 0.08, 5, 14), 'coral', [x * 0.84, -0.04 - (i % 3) * 0.04, z * 0.84]);
    add(group, ball(0.11), 'cream', [x * 0.64, 0.3, z * 0.64]);
  }
  add(group, rod(0.07, 0.5), 'ink', [0, 0.5, 0]);
  add(group, new ConeGeometry(0.08, 0.24, 20), 'sun', [0, 0.92, 0]);
  add(group, ball(0.08), 'sun', [0, 0.8, 0]);
  return group;
}

// A round toy person, standing on zero.
export function buildPerson(color, { hasBun = false } = {}) {
  const group = new Group();
  add(group, turned([[0, -0.4], [0.56, -0.4], [0.63, -0.3], [0.6, 0.05], [0.46, 0.42], [0.24, 0.62], [0, 0.66]]), color);
  add(group, ball(0.44), 'skin', [0, 1, 0]);
  add(group, new SphereGeometry(0.48, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), 'soil', [0, 1.03, -0.04], [-0.35, 0, 0]);
  if (hasBun) add(group, ball(0.22), 'soil', [0, 1.6, -0.14]);
  for (const side of [-1, 1]) add(group, ball(0.05), 'ink', [side * 0.15, 1.02, 0.41]);
  const smile = new TorusGeometry(0.12, 0.025, 8, 20, Math.PI);
  add(group, smile, 'ink', [0, 0.9, 0.42], [0.2, 0, Math.PI]);
  return group;
}

const BUILDERS = { guitar, camera, laptop, pot, plant, cake };

// The outer group is free to move and turn, the model keeps its own tilt.
export function buildModel(kind) {
  const holder = new Group();
  holder.add(BUILDERS[kind]());
  return holder;
}
