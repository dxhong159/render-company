import * as THREE from 'three';

/**
 * Generates a subtle procedural light-oak woodgrain CanvasTexture
 * with grain running along the V (depth / Z) axis.
 */
function createOakTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Base light oak color (#e3d2a6)
  ctx.fillStyle = '#e3d2a6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle vertical woodgrain streaks
  for (let i = 0; i < 220; i++) {
    const x = (i / 220) * canvas.width + (Math.sin(i * 12.9898) * 2.5);
    const w = 1 + (i % 3);
    const alpha = 0.03 + ((i * 7) % 10) * 0.006;
    ctx.fillStyle = i % 2 === 0
      ? `rgba(176, 146, 92, ${alpha})`
      : `rgba(242, 230, 194, ${alpha})`;
    ctx.fillRect(x, 0, w, canvas.height);
  }

  // Fine longitudinal fiber lines
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = ((i * 37) % canvas.width);
    ctx.strokeStyle = 'rgba(160, 130, 78, 0.05)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + Math.sin(i) * 4, canvas.height * 0.33,
      x - Math.cos(i) * 4, canvas.height * 0.66,
      x, canvas.height
    );
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Creates a rectangular dark-grey/black cable grommet (nắp luồn dây điện)
 * with an outer bezel, recessed dark interior, and center brush/slot detail.
 */
function createCableGrommet(bezelMat, slotMat, brushMat) {
  const grommet = new THREE.Group();

  const outerW = 0.16;
  const outerD = 0.08;
  const bezelH = 0.003;

  // Outer rectangular frame/bezel
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(outerW, bezelH, outerD),
    bezelMat
  );
  bezel.position.y = bezelH / 2;
  grommet.add(bezel);

  // Inner dark recessed well
  const innerW = 0.132;
  const innerD = 0.052;
  const recess = new THREE.Mesh(
    new THREE.BoxGeometry(innerW, 0.002, innerD),
    slotMat
  );
  recess.position.y = bezelH - 0.0002;
  grommet.add(recess);

  // Brush / cable slot strip along the middle
  const brush = new THREE.Mesh(
    new THREE.BoxGeometry(innerW - 0.008, 0.0025, 0.016),
    brushMat
  );
  brush.position.y = bezelH + 0.0002;
  grommet.add(brush);

  // Thin center slit line
  const slit = new THREE.Mesh(
    new THREE.BoxGeometry(innerW - 0.012, 0.001, 0.003),
    slotMat
  );
  slit.position.y = bezelH + 0.0011;
  grommet.add(slit);

  return grommet;
}

/**
 * Builds the Double Iron-Leg Desk with 2 Cable Grommets (Bàn đôi chân sắt).
 * Spec: { width, depth, height } in meters (typically 1.00 x 1.21 x 0.75).
 * Sits on y = 0, top at y = spec.height, centered at x = 0, z = 0.
 */
export function createTeamDesk(spec = {}) {
  const width = spec.width ?? 1.0;
  const depth = spec.depth ?? 1.21;
  const height = spec.height ?? 0.75;

  const group = new THREE.Group();
  group.name = 'teamDesk';

  // Dimensions
  const topThickness = 0.025;
  const legSize = 0.04;
  const footCapH = 0.03;
  const footCapSize = 0.042;
  const overhang = 0.015;
  const beamH = 0.04;
  const beamT = 0.024;

  // Materials
  const oakTexture = createOakTexture();
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakTexture,
    roughness: 0.58,
    metalness: 0.04,
  });

  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xe3d2a6,
    roughness: 0.62,
    metalness: 0.04,
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xf2f3f5,
    roughness: 0.38,
    metalness: 0.25,
  });

  const footCapMat = new THREE.MeshStandardMaterial({
    color: 0x1d1e21,
    roughness: 0.78,
    metalness: 0.05,
  });

  const grommetBezelMat = new THREE.MeshStandardMaterial({
    color: 0x3b3e42,
    roughness: 0.45,
    metalness: 0.35,
  });

  const grommetSlotMat = new THREE.MeshStandardMaterial({
    color: 0x121315,
    roughness: 0.85,
    metalness: 0.05,
  });

  const grommetBrushMat = new THREE.MeshStandardMaterial({
    color: 0x222428,
    roughness: 0.92,
    metalness: 0.02,
  });

  // 1. Tabletop (top surface at y = height)
  const tabletopGeo = new THREE.BoxGeometry(width, topThickness, depth);
  const tabletop = new THREE.Mesh(tabletopGeo, [
    edgeMat, // +X
    edgeMat, // -X
    topMat,  // +Y
    edgeMat, // -Y
    edgeMat, // +Z
    edgeMat, // -Z
  ]);
  tabletop.position.set(0, height - topThickness / 2, 0);
  group.add(tabletop);

  // 2. Two rectangular cable grommets spaced along the center line (x = 0)
  const grommetOffsetZ = depth * 0.2;
  for (const zSign of [-1, 1]) {
    const grommet = createCableGrommet(grommetBezelMat, grommetSlotMat, grommetBrushMat);
    grommet.position.set(0, height - 0.001, zSign * grommetOffsetZ);
    group.add(grommet);
  }

  // 3. Four corner square steel legs (4x4cm) with black plastic foot caps (~3cm)
  const legX = width / 2 - overhang - legSize / 2;
  const legZ = depth / 2 - overhang - legSize / 2;
  const legHeight = Math.max(0.05, height - topThickness - footCapH);

  const legGeo = new THREE.BoxGeometry(legSize, legHeight, legSize);
  const footGeo = new THREE.BoxGeometry(footCapSize, footCapH, footCapSize);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * legX;
      const z = sz * legZ;

      const footCap = new THREE.Mesh(footGeo, footCapMat);
      footCap.position.set(x, footCapH / 2, z);
      group.add(footCap);

      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(x, footCapH + legHeight / 2, z);
      group.add(leg);
    }
  }

  // 4. White steel apron beams underneath the tabletop connecting the 4 legs
  const apronY = height - topThickness - beamH / 2;
  const spanX = Math.max(0.05, legX * 2 - legSize);
  const spanZ = Math.max(0.05, legZ * 2 - legSize);

  const fbBeamGeo = new THREE.BoxGeometry(spanX, beamH, beamT);
  for (const sz of [-1, 1]) {
    const beam = new THREE.Mesh(fbBeamGeo, frameMat);
    beam.position.set(0, apronY, sz * legZ);
    group.add(beam);
  }

  const lrBeamGeo = new THREE.BoxGeometry(beamT, beamH, spanZ);
  for (const sx of [-1, 1]) {
    const beam = new THREE.Mesh(lrBeamGeo, frameMat);
    beam.position.set(sx * legX, apronY, 0);
    group.add(beam);
  }

  // Enable shadows on all meshes
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return group;
}
