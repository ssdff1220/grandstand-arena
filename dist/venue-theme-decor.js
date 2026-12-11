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
  basketball: {
    backdrop: 0x211b21, fog: 0x262027, fogDensity: .014,
    sky: 0xffeddd, ground: 0x52423d, keyLight: 0xffe4bc,
    floor: 0x433833, tiers: 0x3a3434, wall: 0x302931, pier: 0x463941, accentPier: 0x55443d,
    leftWallLight: 0xffe4b7, rightWallLight: 0xffe4b7,
    leftScreenLight: 0xffd9ab, rightScreenLight: 0xffd9ab,
    leftAisle: 0xebbd85, rightAisle: 0xebbd85, rowMarker: 0xffe1b3,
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

function buildFootball(group, room, {front, depth, mid}) {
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
  const boardDepth = depth / 4;
  for (const side of [-1, 1]) {
    const x = side * (room.width / 2 - .76);
    for (let panel = 0; panel < 4; panel++) {
      const z = front + (panel + .5) * boardDepth;
      box(group, boards[panel % 2], x, .48, z, .15, .92, boardDepth - .055);
      box(group, cap, x, .946, z, .16, .024, boardDepth - .055);
    }
  }
}

function buildBackboard(group, room) {
  const assembly = new THREE.Group();
  const boardHeight = 2.65;
  // The side-wall mount leaves the rim behind the room's walkable boundary.
  assembly.position.set(room.width / 2 - .43, boardHeight, room.screenZ + 1.2);
  assembly.rotation.y = -Math.PI * .37;
  group.add(assembly);

  const trim = matte(0x433c40);
  const face = matte(0xe9dfce);
  const rimMaterial = matte(0xd94e2b);
  box(assembly, trim, 0, 0, -.035, 1.24, .77, .085);
  box(assembly, face, 0, 0, .018, 1.17, .70, .05);
  for (const side of [-1, 1]) {
    box(assembly, rimMaterial, 0, -.07 + side * .12, .047, .41, .025, .012);
    box(assembly, rimMaterial, side * .192, -.07, .047, .025, .24, .012);
  }
  const y = -.22, z = .24;
  box(assembly, rimMaterial, 0, y, .11, .15, .055, .16);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.185, .017, 8, 28), rimMaterial);
  rim.rotation.x = -Math.PI / 2;
  rim.position.set(0, y, z);
  assembly.add(rim);

  const strands = [];
  const divisions = 12;
  for (let i = 0; i < divisions; i++) {
    const angle = i * 2 * Math.PI / divisions;
    for (const offset of [-.22, .22]) {
      strands.push(.176 * Math.cos(angle), 0, .176 * Math.sin(angle),
        .095 * Math.cos(angle + offset), -.25, .095 * Math.sin(angle + offset));
    }
  }
  const net = new THREE.BufferGeometry();
  net.setAttribute('position', new THREE.Float32BufferAttribute(strands, 3));
  const netMesh = new THREE.LineSegments(net, new THREE.LineBasicMaterial({color: 0xeee3d1}));
  netMesh.position.set(0, y - .01, z);
  assembly.add(netMesh);
}

function buildBasketball(group, room, {front, depth, mid}) {
  const wood = [0xc8955b, 0xc0915e, 0xd0a26a, 0xc69764, 0xc38f56].map(matte);
  const paint = matte(0x623d35);
  const width = room.width - 2.2;
  const planks = 18;
  const plankDepth = depth / planks;
  box(group, matte(0x865e43), 0, -.013, mid, width, .026, depth);
  for (let row = 0; row < planks; row++) {
    const z = front + (row + .5) * plankDepth;
    const joint = (row % 5 - 2) * width * .13;
    const leftWidth = width / 2 + joint, rightWidth = width / 2 - joint;
    box(group, wood[row % wood.length], (joint - width / 2) / 2, .001, z, leftWidth - .013, .008, plankDepth - .012);
    box(group, wood[(row + 2) % wood.length], (joint + width / 2) / 2, .001, z, rightWidth - .013, .008, plankDepth - .012);
  }
  floorBorder(group, paint, 0, mid, width - .44, depth - .44, .075);
  const baseline = front + .22;
  const arcStart = baseline + depth * .13;
  const radius = Math.min(width * .405, depth * .64);
  floorArc(group, paint, 0, arcStart, radius, .085, Math.PI, Math.PI);
  const keyWidth = width * .24, keyDepth = depth * .40;
  for (const side of [-1, 1]) {
    floorLine(group, paint, side * (radius - .0425), (baseline + arcStart) / 2, .085, arcStart - baseline);
    floorLine(group, paint, side * keyWidth / 2, baseline + keyDepth / 2, .07, keyDepth);
  }
  floorLine(group, paint, 0, baseline + keyDepth, keyWidth, .07);
  floorArc(group, paint, 0, baseline + keyDepth, keyWidth / 2, .07, Math.PI, Math.PI);
  buildBackboard(group, room);
}

export function buildThemeDecor(theme, room, group) {
  const front = room.screenZ + .26;
  const back = rowFloorStart(room.seats[0].row, room.seats) - .33;
  const court = {front, depth: back - front, mid: (front + back) / 2};
  if (theme === 'football') buildFootball(group, room, court);
  if (theme === 'basketball') buildBasketball(group, room, court);
}
