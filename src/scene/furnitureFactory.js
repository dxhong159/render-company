import * as THREE from 'three';
import { getCatalogItem } from '../data/furnitureCatalog.js';
import { createExecDesk } from './models/execDesk.js';
import { createWhiteDesk } from './models/whiteDesk.js';
import { createTeamDesk } from './models/teamDesk.js';
import { createCabinetOrange4 } from './models/cabinetOrange4.js';
import { createCabinetOrangeDrawer } from './models/cabinetOrangeDrawer.js';

function addBox(group, w, h, d, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function createChairMesh(spec, isExec) {
  const root = new THREE.Group();
  const { width: w, depth: d } = spec;
  const seatMat = new THREE.MeshStandardMaterial({
    color: isExec ? 0x1e293b : 0x334155,
    roughness: isExec ? 0.45 : 0.7,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.7,
    roughness: 0.25,
  });

  addBox(root, 0.52, 0.04, 0.06, 0, 0.04, 0, chromeMat);
  addBox(root, 0.06, 0.04, 0.52, 0, 0.04, 0, chromeMat);
  addBox(root, 0.05, 0.4, 0.05, 0, 0.24, 0, chromeMat);
  addBox(root, w * 0.82, 0.08, d * 0.78, 0, 0.46, 0.02, seatMat);
  const backH = isExec ? 0.68 : 0.48;
  addBox(root, w * 0.78, backH, 0.08, 0, 0.48 + backH / 2, -d * 0.34, seatMat);
  addBox(root, 0.05, 0.22, d * 0.5, -w * 0.42, 0.58, 0, chromeMat);
  addBox(root, 0.05, 0.22, d * 0.5, w * 0.42, 0.58, 0, chromeMat);
  return root;
}

export function createFurnitureMesh(type) {
  const spec = getCatalogItem(type);
  if (!spec) throw new Error(`Unknown furniture type: ${type}`);

  let root;
  if (type === 'exec_desk') {
    root = createExecDesk(spec);
  } else if (type === 'white_desk') {
    root = createWhiteDesk(spec);
  } else if (type === 'team_desk') {
    root = createTeamDesk(spec);
  } else if (type === 'cabinet_orange_4') {
    root = createCabinetOrange4(spec);
  } else if (type === 'cabinet_orange_drawer') {
    root = createCabinetOrangeDrawer(spec);
  } else if (type === 'exec_chair' || type === 'staff_chair') {
    root = createChairMesh(spec, type === 'exec_chair');
  } else {
    throw new Error(`Unhandled furniture type: ${type}`);
  }

  // Selection wireframe box (hidden by default)
  const { width: w, depth: d, height: h } = spec;
  const boxGeo = new THREE.BoxGeometry(w + 0.04, h + 0.04, d + 0.04);
  const edges = new THREE.EdgesGeometry(boxGeo);
  const highlightBox = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 })
  );
  highlightBox.position.y = h / 2;
  highlightBox.visible = false;
  highlightBox.name = 'highlightBox';
  root.add(highlightBox);

  return root;
}
