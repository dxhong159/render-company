import * as THREE from 'three';

/**
 * Creates a small orange-and-white melamine cabinet with 2 swing doors on the left
 * and 3 stacked drawers on the right.
 * Grounded at y = 0, centered at x = 0, z = 0, front facing +Z.
 *
 * @param {{ width?: number, depth?: number, height?: number }} spec
 * @returns {THREE.Group}
 */
export function createCabinetOrangeDrawer(spec = {}) {
  const { width = 1.18, depth = 0.43, height = 0.85 } = spec;

  const group = new THREE.Group();
  group.name = 'CabinetOrangeDrawer';

  // Materials
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    metalness: 0.02,
  });

  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xe87324,
    roughness: 0.42,
    metalness: 0.04,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xd0d5dd,
    roughness: 0.25,
    metalness: 0.85,
  });

  const darkCavityMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
    metalness: 0.0,
  });

  const addMesh = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Structural dimensions
  const boardT = 0.018;
  const topT = 0.022;
  const plinthH = 0.032;
  const backT = 0.012;
  const dividerT = 0.016;
  const gap = 0.004;
  const frontInset = 0.002;
  const doorT = 0.018;

  const bodyH = height - topT;
  const frontH = bodyH - plinthH;
  const innerW = width - 2 * boardT;

  // --- White Melamine Carcass ---
  // Top panel
  addMesh(new THREE.BoxGeometry(width, topT, depth), whiteMat, 0, height - topT / 2, 0);

  // Left & Right side panels
  addMesh(new THREE.BoxGeometry(boardT, bodyH, depth), whiteMat, -width / 2 + boardT / 2, bodyH / 2, 0);
  addMesh(new THREE.BoxGeometry(boardT, bodyH, depth), whiteMat, width / 2 - boardT / 2, bodyH / 2, 0);

  // Back panel
  addMesh(
    new THREE.BoxGeometry(innerW, frontH, backT),
    whiteMat,
    0,
    plinthH + frontH / 2,
    -depth / 2 + backT / 2
  );

  // Bottom plinth / base
  addMesh(
    new THREE.BoxGeometry(innerW, plinthH, depth - 0.004),
    whiteMat,
    0,
    plinthH / 2,
    -0.002
  );

  // Dark backing plane behind front doors/drawers for crisp reveal seams
  addMesh(
    new THREE.BoxGeometry(innerW - 0.004, frontH - 0.004, 0.004),
    darkCavityMat,
    0,
    plinthH + frontH / 2,
    depth / 2 - frontInset - doorT - 0.002
  );

  // Split inner width: Left ~64% (2 doors), Right ~36% (3 drawers)
  const usableW = innerW - dividerT;
  const leftSectionW = usableW * 0.64;
  const rightSectionW = usableW * 0.36;
  const dividerX = -innerW / 2 + leftSectionW + dividerT / 2;

  // Vertical white divider between doors and drawers
  const dividerDepth = depth - backT - frontInset - 0.001;
  addMesh(
    new THREE.BoxGeometry(dividerT, frontH, dividerDepth),
    whiteMat,
    dividerX,
    plinthH + frontH / 2,
    -depth / 2 + backT + dividerDepth / 2
  );

  const frontZ = depth / 2 - frontInset - doorT / 2;
  const faceZ = frontZ + doorT / 2;

  // Helper to build a metallic bar handle with 2 standoffs
  const addBarHandle = (cx, cy, len, vertical = true) => {
    const barThick = 0.011;
    const barDepth = 0.009;
    const standoffD = 0.012;
    const standoffR = 0.004;

    const barGeo = vertical
      ? new THREE.BoxGeometry(barThick, len, barDepth)
      : new THREE.BoxGeometry(len, barThick, barDepth);

    addMesh(barGeo, metalMat, cx, cy, faceZ + standoffD + barDepth / 2);

    const offset = len * 0.34;
    const standoffGeo = new THREE.CylinderGeometry(standoffR, standoffR, standoffD, 10);
    standoffGeo.rotateX(Math.PI / 2);

    if (vertical) {
      addMesh(standoffGeo, metalMat, cx, cy + offset, faceZ + standoffD / 2);
      addMesh(standoffGeo, metalMat, cx, cy - offset, faceZ + standoffD / 2);
    } else {
      addMesh(standoffGeo, metalMat, cx - offset, cy, faceZ + standoffD / 2);
      addMesh(standoffGeo, metalMat, cx + offset, cy, faceZ + standoffD / 2);
    }
  };

  // --- Left Section: 2 Orange Swing Doors ---
  const doorW = (leftSectionW - 3 * gap) / 2;
  const doorH = frontH - 2 * gap;
  const doorY = plinthH + frontH / 2;
  const leftDoorX = -innerW / 2 + gap + doorW / 2;
  const rightDoorX = -innerW / 2 + 2 * gap + doorW * 1.5;

  addMesh(new THREE.BoxGeometry(doorW, doorH, doorT), orangeMat, leftDoorX, doorY, frontZ);
  addMesh(new THREE.BoxGeometry(doorW, doorH, doorT), orangeMat, rightDoorX, doorY, frontZ);

  // 2 vertical metallic bar handles grouped near the center seam
  const vHandleLen = Math.min(0.15, doorH * 0.22);
  const vHandleY = plinthH + frontH - gap - 0.032 - vHandleLen / 2;
  const seamOffset = 0.026;
  const seamX = -innerW / 2 + leftSectionW / 2;

  addBarHandle(seamX - seamOffset, vHandleY, vHandleLen, true);
  addBarHandle(seamX + seamOffset, vHandleY, vHandleLen, true);

  // --- Right Section: 3 Stacked Orange Drawers ---
  const drawerW = rightSectionW - 2 * gap;
  const drawerH = (frontH - 4 * gap) / 3;
  const drawerX = dividerX + dividerT / 2 + gap + drawerW / 2;
  const hHandleLen = Math.min(0.11, drawerW * 0.34);

  for (let i = 0; i < 3; i++) {
    const drawerY = plinthH + gap + drawerH / 2 + i * (drawerH + gap);
    addMesh(new THREE.BoxGeometry(drawerW, drawerH, doorT), orangeMat, drawerX, drawerY, frontZ);

    // Horizontal metallic bar handle centered near the top of each drawer face
    const hHandleY = drawerY + drawerH / 2 - 0.026;
    addBarHandle(drawerX, hHandleY, hHandleLen, false);

    // Subtle small knobs / lock detail on the bottom drawer (i === 0)
    if (i === 0) {
      const knobGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.006, 12);
      knobGeo.rotateX(Math.PI / 2);
      addMesh(knobGeo, metalMat, drawerX - drawerW * 0.26, drawerY + drawerH / 2 - 0.048, faceZ + 0.003);
      addMesh(knobGeo, metalMat, drawerX + drawerW * 0.26, drawerY + drawerH / 2 - 0.048, faceZ + 0.003);

      // Subtle cam lock cylinder near top-right of bottom drawer
      const lockGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.004, 14);
      lockGeo.rotateX(Math.PI / 2);
      addMesh(lockGeo, metalMat, drawerX, drawerY + drawerH / 2 - 0.052, faceZ + 0.002);
    }
  }

  return group;
}
