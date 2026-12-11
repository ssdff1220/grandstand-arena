import * as THREE from './vendor/three.js';
import {rowFloorStart} from './venue-layout.mjs';

export const VENUE_FINISHES = {
  esports: {
    backdrop: 0x101321, fog: 0x17182c, fogDensity: .024,
    sky: 0xe3deff, ground: 0x47335c, keyLight: 0xffe8d8,
    floor: 0x252634, tiers: 0x32303f, wall: 0x29283b, pier: 0x29293c, accentPier: 0x43354d,
    leftWallLight: 0x8b9eff, rightWallLight: 0xff7354,
    leftScreenLight: 0x9eabff, rightScreenLight: 0xff785a,
    leftAisle: 0x58d8d0, rightAisle: 0xff785a, rowMarker: 0xbce6ea,
  },
  football: {
    backdrop: 0x111d22, fog: 0x17252c, fogDensity: .015,
    sky: 0xe2f3ff, ground: 0x34483e, keyLight: 0xe7f7ff,
    floor: 0x263435, tiers: 0x2c3d3d, wall: 0x243539, pier: 0x344a4d, accentPier: 0x3c5455,
    leftWallLight: 0xd5f4ff, rightWallLight: 0xd5f4ff,
    leftScreenLight: 0xd5f4ff, rightScreenLight: 0xd5f4ff,
    leftAisle: 0xa1d4bd, rightAisle: 0xa1d4bd, rowMarker: 0xe3f6eb,
  },
};

const cube = new THREE.BoxGeometry();
const matte = color => new THREE.MeshStandardMaterial({color, roughness: .88});
const lit = color => new THREE.MeshBasicMaterial({color});

function box(group, material, x, y, z, width, height, depth) {
  const mesh = new THREE.Mesh(cube, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  group.add(mesh);
  return mesh;
}

function floorLine(group, material, x, z, width, depth) {
  box(group, material, x, .012, z, width, .01, depth);
}

function floorBorder(group, material, x, z, width, depth, thickness) {
  for (const side of [-1, 1]) {
    floorLine(group, material, x + side * width / 2, z, thickness, depth + thickness);
    floorLine(group, material, x, z + side * depth / 2, width, thickness);
  }
}

function floorArc(group, material, x, z, radius, thickness, start = 0, sweep = 2 * Math.PI) {
  const arc = new THREE.Mesh(new THREE.RingGeometry(radius - thickness, radius, 48, 1, start, sweep), material);
  arc.rotation.x = -Math.PI / 2;
  arc.position.set(x, .014, z);
  group.add(arc);
}

function buildFootball(group, room, {front, back, depth, mid}) {
  const turf = [matte(0x2e6c46), matte(0x34794d)];
  const paint = matte(0xf3f5e9);
  const width = room.width - 2.2;
  const stripeDepth = depth / 8;
  for (let stripe = 0; stripe < 8; stripe++) {
    box(group, turf[stripe % 2], 0, -.012, front + (stripe + .5) * stripeDepth, width, .028, stripeDepth);
  }
  floorBorder(group, paint, 0, mid, width - .44, depth - .44, .06);
  floorLine(group, paint, 0, mid, width - .44, .06);
  floorArc(group, paint, 0, mid, depth * .14, .06);
  const boxDepth = depth * .21;
  const boxWidth = width * .5;
  for (const side of [-1, 1]) {
    floorLine(group, paint, side * boxWidth / 2, front + .22 + boxDepth / 2, .06, boxDepth);
  }
  floorLine(group, paint, 0, front + .22 + boxDepth, boxWidth + .06, .06);

  // A shallow goal built into the screen plinth keeps the floor clear.
  const goalWidth = Math.min(room.screenWidth * .48, 4.8);
  const frame = lit(0xe2f2f4);
  const net = matte(0x759c92);
  const goalZ = room.screenZ + .16;
  box(group, matte(0x172e2b), 0, .49, goalZ - .06, goalWidth + .36, .96, .07);
  box(group, frame, 0, .89, goalZ, goalWidth + .06, .055, .048);
  for (const side of [-1, 1]) box(group, frame, side * goalWidth / 2, .455, goalZ, .055, .87, .048);
  for (let column = 1; column < 12; column++) {
    box(group, net, (column / 12 - .5) * goalWidth, .448, goalZ - .025, .012, .83, .013);
  }
  for (let row = 1; row < 5; row++) box(group, net, 0, .025 + row * .172, goalZ - .025, goalWidth, .011, .013);

  const boards = [matte(0x1f4140), matte(0x2d5551)];
  const cap = lit(0x9bd7c6);
  const boardDepth = (back - front) / 4;
  for (const side of [-1, 1]) {
    const x = side * (room.width / 2 - .76);
    for (let panel = 0; panel < 4; panel++) {
      const z = front + (panel + .5) * boardDepth;
      box(group, boards[panel % 2], x, .48, z, .15, .92, boardDepth - .055);
      box(group, cap, x, .946, z, .16, .024, boardDepth - .055);
    }
  }
}

export function buildThemeDecor(theme, room, group) {
  const front = room.screenZ + .26;
  const back = rowFloorStart(room.seats[0].row, room.seats) - .33;
  const court = {front, back, depth: back - front, mid: (front + back) / 2};
  if (theme === 'football') buildFootball(group, room, court);
}
