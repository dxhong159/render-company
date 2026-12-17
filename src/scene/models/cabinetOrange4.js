import * as THREE from 'three';

/**
 * Create a 4-Door Orange/White Cabinet (Tủ dài cam-trắng 4 cánh).
 * Default dimensions: 1.61m (W) × 0.35m (D) × 0.85m (H).
 * Sits on floor at y = 0, centered at x = 0, z = 0.
 * Front doors face +Z.
 */
export function createCabinetOrange4(spec = {}) {
  const width = spec.width ?? 1.61;
  const depth = spec.depth ?? 0.35;
  const height = spec.height ?? 0.85;

  const group = new THREE.Group();
  group.name = 'cabinetOrange4';

  // Materials
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.05,
  });

  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xe87324,
    roughness: 0.42,
    metalness: 0.05,
  });

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xa1a1aa,
    roughness: 0.32,
    metalness: 0.78,
  });

  const lockMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    roughness: 0.25,
    metalness: 0.88,
  });

  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.8,
    metalness: 0.1,
  });

  const addBox = (w, h, d, mat, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Structural dimensions
  const topThick = 0.02;
  const sideThick = 0.018;
  const backThick = 0.012;
  const doorThick = 0.018;
  const plinthH = 0.045;
  const plinthSetback = 0.015;
  const plinthThick = 0.018;

  const bodyH = height - topThick;
  const innerW = width - 2 * sideThick;

  // 1. White melamine top panel (full width & depth)
  addBox(width, topThick, depth, whiteMat, 0, height - topThick / 2, 0);

  // 2. Left & right white melamine side panels (extend down to y = 0)
  const sideDepth = depth - 0.002;
  addBox(
    sideThick,
    bodyH,
    sideDepth,
    whiteMat,
    -width / 2 + sideThick / 2,
    bodyH / 2,
    -0.001
  );
  addBox(
    sideThick,
    bodyH,
    sideDepth,
    whiteMat,
    width / 2 - sideThick / 2,
    bodyH / 2,
    -0.001
  );

  // 3. Back panel
  addBox(
    innerW,
    bodyH,
    backThick,
    whiteMat,
    0,
    bodyH / 2,
    -depth / 2 + backThick / 2
  );

  // 4. Recessed white plinth / base at the bottom
  const doorFrontZ = depth / 2 - 0.002;
  const doorBackZ = doorFrontZ - doorThick;
  addBox(
    innerW,
    plinthH,
    plinthThick,
    whiteMat,
    0,
    plinthH / 2,
    doorBackZ - plinthSetback - plinthThick / 2
  );

  // 5. Bottom shelf & center vertical divider behind doors
  const innerDepth = doorBackZ - (-depth / 2 + backThick) - 0.004;
  const innerCenterZ = (-depth / 2 + backThick + doorBackZ) / 2;
  addBox(
    innerW,
    0.018,
    innerDepth,
    whiteMat,
    0,
    plinthH + 0.009,
    innerCenterZ
  );
  addBox(
    0.018,
    bodyH - plinthH,
    innerDepth,
    whiteMat,
    0,
    plinthH + (bodyH - plinthH) / 2,
    innerCenterZ
  );

  // 6. 4 Bright orange swing doors on +Z front
  const gap = 0.003;
  const doorW = (innerW - 5 * gap) / 4;
  const doorH = bodyH - plinthH - 0.004;
  const doorCenterY = plinthH + 0.002 + doorH / 2;
  const doorCenterZ = doorFrontZ - doorThick / 2;

  // Handle & lock dimensions
  const handleW = 0.016;
  const handleH = 0.145;
  const handleD = 0.012;
  const standoffD = 0.01;
  const handleEdgeOffset = 0.024;
  const handleTopMargin = 0.038;
  const handleY = doorCenterY + doorH / 2 - handleTopMargin - handleH / 2;

  const lockGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.004, 16);
  const slotGeo = new THREE.BoxGeometry(0.002, 0.007, 0.002);

  for (let i = 0; i < 4; i++) {
    const doorX = -innerW / 2 + gap + doorW / 2 + i * (doorW + gap);
    addBox(doorW, doorH, doorThick, orangeMat, doorX, doorCenterY, doorCenterZ);

    // Pair handles near meeting seam:
    // Doors 0 & 2 have handles on their right (+X) side;
    // Doors 1 & 3 have handles on their left (-X) side.
    const isLeftDoorOfPair = i % 2 === 0;
    const handleX = isLeftDoorOfPair
      ? doorX + doorW / 2 - handleEdgeOffset
      : doorX - doorW / 2 + handleEdgeOffset;

    // Vertical metallic bar handle
    addBox(
      handleW,
      handleH,
      handleD,
      handleMat,
      handleX,
      handleY,
      doorFrontZ + standoffD + handleD / 2
    );

    // Top & bottom standoffs for the bar handle
    const standoffOffset = handleH / 2 - 0.016;
    addBox(
      handleW * 0.75,
      0.014,
      standoffD,
      handleMat,
      handleX,
      handleY + standoffOffset,
      doorFrontZ + standoffD / 2
    );
    addBox(
      handleW * 0.75,
      0.014,
      standoffD,
      handleMat,
      handleX,
      handleY - standoffOffset,
      doorFrontZ + standoffD / 2
    );

    // Circular metallic keyhole locks below the handles on doors 2 and 4 (i === 1, 3)
    if (i === 1 || i === 3) {
      const lockY = handleY - handleH / 2 - 0.026;
      const lockMesh = new THREE.Mesh(lockGeo, lockMat);
      lockMesh.rotation.x = Math.PI / 2;
      lockMesh.position.set(handleX, lockY, doorFrontZ + 0.002);
      lockMesh.castShadow = true;
      lockMesh.receiveShadow = true;
      group.add(lockMesh);

      const slotMesh = new THREE.Mesh(slotGeo, darkMat);
      slotMesh.position.set(handleX, lockY, doorFrontZ + 0.0038);
      group.add(slotMesh);
    }
  }

  return group;
}
