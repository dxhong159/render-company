import * as THREE from 'three';

function createCreamWoodTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Base light cream / off-white melamine
  ctx.fillStyle = '#e8e2d5';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal melamine woodgrain streaks
  for (let i = 0; i < 220; i++) {
    const y = (i / 220) * 512 + (Math.sin(i * 1.7) * 2);
    const alpha = 0.04 + (i % 5) * 0.012;
    ctx.strokeStyle = i % 2 === 0
      ? `rgba(210, 200, 184, ${alpha})`
      : `rgba(244, 240, 232, ${alpha})`;
    ctx.lineWidth = 1 + (i % 3) * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(i) * 2, 340, y - Math.cos(i) * 2, 512, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates a small white/cream melamine wood desk (Bàn nhỏ).
 * @param {{ width?: number, depth?: number, height?: number }} spec
 * @returns {THREE.Group}
 */
export function createWhiteDesk(spec = {}) {
  const { width = 1.2, depth = 0.6, height = 0.75 } = spec;
  const group = new THREE.Group();
  group.name = 'WhiteDesk';

  const topThick = 0.025;
  const bandThick = 0.002;
  const panelThick = 0.018;
  const footH = 0.008;
  const sideInset = Math.min(0.055, width * 0.06);
  const legDepth = depth - 0.04;
  const legH = height - topThick - footH;

  const woodTex = createCreamWoodTexture();

  const melamineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodTex,
    roughness: 0.48,
    metalness: 0.02,
  });

  const edgeBandMat = new THREE.MeshStandardMaterial({
    color: 0xd8d0c2,
    roughness: 0.55,
    metalness: 0.02,
  });

  const darkFootMat = new THREE.MeshStandardMaterial({
    color: 0x262628,
    roughness: 0.7,
    metalness: 0.1,
  });

  // 1. Rectangular tabletop with thin light-wood edge banding
  const topY = height - topThick / 2;
  const coreTop = new THREE.Mesh(
    new THREE.BoxGeometry(width - bandThick * 2, topThick, depth - bandThick * 2),
    melamineMat
  );
  coreTop.position.set(0, topY, 0);
  group.add(coreTop);

  const frontBackBandGeo = new THREE.BoxGeometry(width, topThick, bandThick);
  for (const sign of [-1, 1]) {
    const band = new THREE.Mesh(frontBackBandGeo, edgeBandMat);
    band.position.set(0, topY, sign * (depth / 2 - bandThick / 2));
    group.add(band);
  }

  const sideBandGeo = new THREE.BoxGeometry(bandThick, topThick, depth - bandThick * 2);
  for (const sign of [-1, 1]) {
    const band = new THREE.Mesh(sideBandGeo, edgeBandMat);
    band.position.set(sign * (width / 2 - bandThick / 2), topY, 0);
    group.add(band);
  }

  // 2. Two full-height flat panel side legs + leveling feet + outer screw caps
  const legGeo = new THREE.BoxGeometry(panelThick, legH, legDepth);
  const footGeo = new THREE.CylinderGeometry(0.014, 0.014, footH, 12);
  const capGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.002, 10);
  capGeo.rotateZ(Math.PI / 2);

  const legCenterY = footH + legH / 2;
  const modestyH = legH * 0.56;
  const modestyZ = -legDepth / 2 + 0.05;

  for (const sign of [-1, 1]) {
    const legX = sign * (width / 2 - sideInset - panelThick / 2);

    const legPanel = new THREE.Mesh(legGeo, melamineMat);
    legPanel.position.set(legX, legCenterY, 0);
    group.add(legPanel);

    // Two tiny dark leveling feet under each side panel
    for (const zSign of [-1, 1]) {
      const foot = new THREE.Mesh(footGeo, darkFootMat);
      foot.position.set(legX, footH / 2, zSign * (legDepth / 2 - 0.045));
      group.add(foot);
    }

    // Two subtle dark cam-lock / screw caps on the outer face near the modesty panel
    const outerX = legX + sign * (panelThick / 2 + 0.0005);
    for (const capY of [height - topThick - 0.05, height - topThick - modestyH + 0.05]) {
      const cap = new THREE.Mesh(capGeo, darkFootMat);
      cap.position.set(outerX, capY, modestyZ);
      group.add(cap);
    }
  }

  // 3. Recessed modesty panel between the two side panels
  const innerSpan = width - 2 * (sideInset + panelThick);
  const modestyPanel = new THREE.Mesh(
    new THREE.BoxGeometry(innerSpan, modestyH, panelThick),
    melamineMat
  );
  modestyPanel.position.set(0, height - topThick - modestyH / 2, modestyZ);
  group.add(modestyPanel);

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return group;
}
