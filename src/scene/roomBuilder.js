import * as THREE from 'three';
import {
  ROOM_WIDTH,
  ROOM_LENGTH,
  ROOM_HEIGHT,
  TILE,
  TILE_OFFSET_X,
  TILE_OFFSET_Z,
  NOTCH_LENGTH,
  NOTCH_DEPTH,
} from '../data/furnitureCatalog.js';

function createTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Pinkish-cream ceramic tile 50x50 cm
  ctx.fillStyle = '#dfd0c8';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(8, 8, 240, 240);

  // Grout lines
  ctx.strokeStyle = '#b9a79e';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(ROOM_WIDTH / TILE, ROOM_LENGTH / TILE);
  // Shift UV so fractional cut tiles (1/3 on left wall, 1/4 on back wall) match real grout lines
  tex.offset.set(-TILE_OFFSET_X / TILE, -TILE_OFFSET_Z / TILE);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCeilingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e8eaed';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(ROOM_WIDTH / 0.6, ROOM_LENGTH / 0.6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSideLabelTexture(label, desc) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 148, 22);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 58px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 58);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(desc, 256, 116);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

export function buildRoom() {
  const roomGroup = new THREE.Group();
  const halfW = ROOM_WIDTH / 2;
  const halfL = ROOM_LENGTH / 2;
  const wallT = 0.14;

  // 1. Floor (50x50cm tiles with 1/3 & 1/4 cut strips along walls)
  const floorGeo = new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_LENGTH);
  const floorMat = new THREE.MeshStandardMaterial({
    map: createTileTexture(),
    roughness: 0.45,
    metalness: 0.05,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  roomGroup.add(floor);

  // 2. Exact 0.50m x 0.50m Grout Grid aligned with fractional cut tiles
  const gridPoints = [];
  for (let x = -halfW + TILE_OFFSET_X; x <= halfW + 0.001; x += TILE) {
    gridPoints.push(x, 0.004, -halfL, x, 0.004, halfL);
  }
  for (let z = -halfL + TILE_OFFSET_Z; z <= halfL + 0.001; z += TILE) {
    gridPoints.push(-halfW, 0.004, z, halfW, 0.004, z);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
  const gridHelper = new THREE.LineSegments(
    gridGeo,
    new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.45 })
  );
  roomGroup.add(gridHelper);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe6a87c, roughness: 0.7 });
  const woodTrimMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.6 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe3f5,
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
  });
  const decalGlassMat = new THREE.MeshStandardMaterial({
    color: 0x9ec4a8,
    transparent: true,
    opacity: 0.65,
    roughness: 0.5,
  });

  // 3. Left Wall (X = -halfW) with orange stripe & 1 structural pillar (at ~1/3 from back)
  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallT, ROOM_HEIGHT, ROOM_LENGTH),
    wallMat
  );
  leftWall.position.set(-halfW - wallT / 2, ROOM_HEIGHT / 2, 0);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const leftStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.11, ROOM_LENGTH),
    stripeMat
  );
  leftStripe.position.set(-halfW + 0.005, 2.35, 0);
  roomGroup.add(leftStripe);

  // 1 structural pillar on left wall (~1/3 from entrance +Z, between the 2 brown exec desks)
  const leftPillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, ROOM_HEIGHT, 0.45),
    wallMat
  );
  leftPillar.position.set(-halfW + 0.16, ROOM_HEIGHT / 2, 2.0);
  leftPillar.castShadow = true;
  leftPillar.receiveShadow = true;
  roomGroup.add(leftPillar);

  const leftPillarStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.33, 0.11, 0.46),
    stripeMat
  );
  leftPillarStripe.position.set(-halfW + 0.16, 2.35, 2.0);
  roomGroup.add(leftPillarStripe);

  // 4. Right Wall (X = +halfW) with 2 pillars, 2 paintings, green glass whiteboard, and 2-tile (1.0m) far-right doorway alcove
  const alcoveW = 1.0; // 2 ô gạch (1.00m) lối đi ở góc cuối bên phải
  const alcoveDepth = 1.0; // chiều sâu hốc cửa
  const rightWallLen = ROOM_LENGTH - alcoveW;
  const rightWallCenterZ = alcoveW / 2;

  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallT, ROOM_HEIGHT, rightWallLen),
    wallMat
  );
  rightWall.position.set(halfW + wallT / 2, ROOM_HEIGHT / 2, rightWallCenterZ);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  const rightStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.11, rightWallLen),
    stripeMat
  );
  rightStripe.position.set(halfW - 0.005, 2.35, rightWallCenterZ);
  roomGroup.add(rightStripe);

  // 2 structural pillars dividing right wall into 3 bays (Cột 1 ngang ranh giới hóp WC Z = -1.25; Cột 2 ở Z = +2.10)
  [2.1, -1.25].forEach((pz) => {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, ROOM_HEIGHT, 0.42),
      wallMat
    );
    pillar.position.set(halfW - 0.14, ROOM_HEIGHT / 2, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    roomGroup.add(pillar);

    const pStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.29, 0.11, 0.43),
      stripeMat
    );
    pStripe.position.set(halfW - 0.14, 2.35, pz);
    roomGroup.add(pStripe);
  });

  // Green glass whiteboard centered between Cột 1 (-1.25) and Cột 2 (+2.10)
  const wb = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 1.15, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xbadac6, roughness: 0.25 })
  );
  wb.position.set(halfW - 0.02, 1.45, 0.42);
  roomGroup.add(wb);

  // 2 decorative paintings on right wall (bay 1 near entrance & bay 3 near far door)
  const artMat = new THREE.MeshStandardMaterial({ color: 0xb08d57, roughness: 0.7 });
  [
    { z: 3.55, w: 1.65, h: 1.05 },
    { z: -2.85, w: 1.35, h: 0.95 },
  ].forEach((art) => {
    const pic = new THREE.Mesh(new THREE.BoxGeometry(0.03, art.h, art.w), artMat);
    pic.position.set(halfW - 0.02, 1.55, art.z);
    roomGroup.add(pic);
  });

  // Far-right 2-tile (1.0m) doorway alcove + wooden door (d_17, d_18, d_19)
  const alcoveCenterZ = -halfL + alcoveW / 2;
  const alcoveFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(alcoveDepth, alcoveW),
    new THREE.MeshStandardMaterial({ color: 0xe2d5cc, roughness: 0.55 })
  );
  alcoveFloor.rotation.x = -Math.PI / 2;
  alcoveFloor.position.set(halfW + alcoveDepth / 2, 0.002, alcoveCenterZ);
  alcoveFloor.receiveShadow = true;
  roomGroup.add(alcoveFloor);

  // Tường bao quanh hốc cửa 2 ô (trần, tường sau, tường cạnh, tường đáy)
  const alcoveFarWall = new THREE.Mesh(
    new THREE.BoxGeometry(alcoveDepth + wallT, ROOM_HEIGHT, wallT),
    wallMat
  );
  alcoveFarWall.position.set(halfW + alcoveDepth / 2, ROOM_HEIGHT / 2, -halfL - wallT / 2);
  roomGroup.add(alcoveFarWall);

  const alcoveNearWall = new THREE.Mesh(
    new THREE.BoxGeometry(alcoveDepth + wallT, ROOM_HEIGHT, wallT),
    wallMat
  );
  alcoveNearWall.position.set(halfW + alcoveDepth / 2, ROOM_HEIGHT / 2, -halfL + alcoveW + wallT / 2);
  roomGroup.add(alcoveNearWall);

  const alcoveNearStripe = new THREE.Mesh(
    new THREE.BoxGeometry(alcoveDepth, 0.11, 0.012),
    stripeMat
  );
  alcoveNearStripe.position.set(halfW + alcoveDepth / 2, 2.35, -halfL + alcoveW - 0.006);
  roomGroup.add(alcoveNearStripe);

  const alcoveBackWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallT, ROOM_HEIGHT, alcoveW + wallT * 2),
    wallMat
  );
  alcoveBackWall.position.set(halfW + alcoveDepth + wallT / 2, ROOM_HEIGHT / 2, alcoveCenterZ);
  roomGroup.add(alcoveBackWall);

  // Lanh tô phía trên cửa (từ 2.15m lên 2.90m)
  const alcoveHeader = new THREE.Mesh(
    new THREE.BoxGeometry(wallT, ROOM_HEIGHT - 2.15, alcoveW),
    wallMat
  );
  alcoveHeader.position.set(halfW + wallT / 2, 2.15 + (ROOM_HEIGHT - 2.15) / 2, alcoveCenterZ);
  roomGroup.add(alcoveHeader);

  // Khung cửa gỗ & cánh cửa đang mở vào hốc 2 ô
  const farDoorFrameNear = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 0.06), woodTrimMat);
  farDoorFrameNear.position.set(halfW + 0.02, 1.075, -halfL + alcoveW - 0.03);
  roomGroup.add(farDoorFrameNear);

  const farDoorFrameFar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 0.06), woodTrimMat);
  farDoorFrameFar.position.set(halfW + 0.02, 1.075, -halfL + 0.03);
  roomGroup.add(farDoorFrameFar);

  const farDoorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, alcoveW), woodTrimMat);
  farDoorFrameTop.position.set(halfW + 0.02, 2.15, alcoveCenterZ);
  roomGroup.add(farDoorFrameTop);

  const farDoorPivot = new THREE.Group();
  farDoorPivot.position.set(halfW + 0.04, 0, -halfL + 0.05);
  farDoorPivot.rotation.y = -Math.PI * 0.35; // mở hé vào trong hốc như d_18
  const farDoorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 2.12, 0.88),
    new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.55 })
  );
  farDoorLeaf.position.set(0, 1.06, 0.44);
  farDoorPivot.add(farDoorLeaf);
  roomGroup.add(farDoorPivot);

  // 5. WC Indent (9 tiles = 4.50m long, room narrows to 9.5 tiles = 4.75m wide -> 0.76m deep)
  // Default: (-1, 1) = Left wall, far end near windows (matches f_03, f_04, IMG_3298)
  const notchGroup = new THREE.Group();
  roomGroup.add(notchGroup);

  const acMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

  function setNotch(sx, end) {
    while (notchGroup.children.length) notchGroup.remove(notchGroup.children[0]);

    // Khối WC thực tế dài 7 ô (3.50m), chừa 2 ô (1.00m) sát tường cửa sổ làm hộc lối đi vào cửa WC
    const wcPassW = 1.0;
    const wcSolidLen = NOTCH_LENGTH - wcPassW; // 3.50m
    const cx = sx * (halfW - NOTCH_DEPTH / 2);
    const cz = end * (halfL - wcPassW - wcSolidLen / 2);
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(NOTCH_DEPTH, ROOM_HEIGHT, wcSolidLen),
      new THREE.MeshStandardMaterial({ color: 0xe9eef4, roughness: 0.85 })
    );
    block.position.set(cx, ROOM_HEIGHT / 2, cz);
    block.castShadow = true;
    block.receiveShadow = true;
    notchGroup.add(block);

    const innerX = sx * (halfW - NOTCH_DEPTH);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.11, wcSolidLen),
      stripeMat
    );
    stripe.position.set(innerX - sx * 0.006, 2.35, cz);
    notchGroup.add(stripe);

    const capZ = end * (halfL - NOTCH_LENGTH);
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(NOTCH_DEPTH, 0.11, 0.012),
      stripeMat
    );
    cap.position.set(cx, 2.35, capZ - end * 0.006);
    notchGroup.add(cap);

    // Mặt tường phía hộc lối đi 2 ô (Z = -4.75) có viền cam & cửa vào WC
    const passFaceZ = end * (halfL - wcPassW);
    const passCap = new THREE.Mesh(
      new THREE.BoxGeometry(NOTCH_DEPTH, 0.11, 0.012),
      stripeMat
    );
    passCap.position.set(cx, 2.35, passFaceZ + end * 0.006);
    notchGroup.add(passCap);

    const wcDoorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 2.12, 0.06),
      woodTrimMat
    );
    wcDoorFrame.position.set(cx, 1.06, passFaceZ + end * 0.02);
    notchGroup.add(wcDoorFrame);

    const wcDoorLeaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 2.08, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 })
    );
    wcDoorLeaf.position.set(cx, 1.04, passFaceZ + end * 0.025);
    notchGroup.add(wcDoorLeaf);

    // AC #1 mounted on the WC step-in face (f_03, f_04)
    const ac1 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.28, 0.22), acMat);
    ac1.position.set(cx, 2.52, capZ - end * 0.12);
    notchGroup.add(ac1);

    const xa = sx * halfW;
    const xb = sx * (halfW - NOTCH_DEPTH);
    const za = end * (halfL - wcPassW);
    const zb = end * (halfL - NOTCH_LENGTH);
    return {
      minX: Math.min(xa, xb),
      maxX: Math.max(xa, xb),
      minZ: Math.min(za, zb),
      maxZ: Math.max(za, zb),
    };
  }

  // 6. Entrance / Back Wall (Z = +halfL, bottom in 2D: Glass partition + Entrance Wooden Door + Exhaust Fan)
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM_WIDTH, ROOM_HEIGHT, wallT),
    wallMat
  );
  backWall.position.set(0, ROOM_HEIGHT / 2, halfL + wallT / 2);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const backStripe = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM_WIDTH, 0.11, 0.01),
    stripeMat
  );
  backStripe.position.set(0, 2.35, halfL - 0.005);
  roomGroup.add(backStripe);

  // Wooden-framed glass partition (IMG_3291, IMG_3294, d_00, d_24)
  const glassW = 3.4;
  const glassH = 1.65;
  const glassCenterX = -0.65;
  const glassCenterY = 1.65;

  const glassFrame = new THREE.Mesh(
    new THREE.BoxGeometry(glassW + 0.12, glassH + 0.12, 0.06),
    woodTrimMat
  );
  glassFrame.position.set(glassCenterX, glassCenterY, halfL - 0.02);
  roomGroup.add(glassFrame);

  const glassUpper = new THREE.Mesh(
    new THREE.BoxGeometry(glassW, glassH * 0.45, 0.07),
    glassMat
  );
  glassUpper.position.set(glassCenterX, glassCenterY + glassH * 0.27, halfL - 0.025);
  roomGroup.add(glassUpper);

  const glassLower = new THREE.Mesh(
    new THREE.BoxGeometry(glassW, glassH * 0.55, 0.07),
    decalGlassMat
  );
  glassLower.position.set(glassCenterX, glassCenterY - glassH * 0.22, halfL - 0.025);
  roomGroup.add(glassLower);

  // Exhaust fan at bottom-left corner of entrance wall (f_00)
  const fan = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.38, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  fan.position.set(-halfW + 0.26, 2.52, halfL - 0.04);
  roomGroup.add(fan);

  // Entrance wooden door near right corner (d_23, d_24, d_25)
  const doorW = 0.92;
  const doorH = 2.15;
  const doorX = 2.48;
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(doorW + 0.1, doorH + 0.06, 0.08),
    woodTrimMat
  );
  doorFrame.position.set(doorX, doorH / 2, halfL - 0.02);
  roomGroup.add(doorFrame);

  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(doorW, doorH, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xa05a2c, roughness: 0.55 })
  );
  doorLeaf.position.set(doorX, doorH / 2, halfL - 0.04);
  roomGroup.add(doorLeaf);

  // Màn chiếu cỡ lớn (rộng 3.00m, cao hết trần 2.68m do trần phòng cao 2.90m) treo trên Mặt A (X = 0.45, tránh cửa phòng họp)
  const screenGroup = new THREE.Group();
  const screenX = 0.45;
  const screenZ = halfL - 0.11;
  const screenW = 3.0;
  const screenH = 2.68;
  const screenTopY = 2.80;

  const casing = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.14, 0.09, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.2 })
  );
  casing.position.set(screenX, screenTopY + 0.045, screenZ);
  screenGroup.add(casing);

  const blackBorder = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.08, screenH + 0.08, 0.014),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 })
  );
  blackBorder.position.set(screenX, screenTopY - screenH / 2, screenZ);
  screenGroup.add(blackBorder);

  const screenCloth = new THREE.Mesh(
    new THREE.BoxGeometry(screenW, screenH, 0.018),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, emissive: 0x1e293b, emissiveIntensity: 0.08 })
  );
  screenCloth.position.set(screenX, screenTopY - screenH / 2, screenZ - 0.002);
  screenGroup.add(screenCloth);

  const bottomBar = new THREE.Mesh(
    new THREE.BoxGeometry(screenW + 0.1, 0.035, 0.035),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  bottomBar.position.set(screenX, screenTopY - screenH - 0.04, screenZ);
  screenGroup.add(bottomBar);
  roomGroup.add(screenGroup);

  // Máy chiếu treo trần phía trên lối đi cắt ngang giữa (X = 0.45, Z = 1.15, Y = 2.60) chiếu thẳng tới Mặt A
  const projGroup = new THREE.Group();
  const projBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.11, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 })
  );
  projBody.position.set(screenX, 2.58, 1.15);
  projGroup.add(projBody);

  const projPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.32, 12),
    darkMetalMat
  );
  projPole.position.set(screenX, 2.74, 1.15);
  projGroup.add(projPole);

  const projLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.045, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x38bdf8, emissiveIntensity: 0.45 })
  );
  projLens.rotation.x = Math.PI / 2;
  projLens.position.set(screenX, 2.58, 1.31);
  projGroup.add(projLens);

  // Tia chiếu mờ định hướng tới màn chiếu trên Mặt A
  const beamGeo = new THREE.CylinderGeometry(0.05, 1.35, 4.4, 4, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.07,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.rotation.x = -Math.PI / 2;
  beam.rotation.y = Math.PI / 4;
  beam.position.set(screenX, 2.02, 3.45);
  projGroup.add(beam);
  roomGroup.add(projGroup);

  // 7. Far Wall (Z = -halfL, top in 2D: Left Window + AC #2 + Right Balcony Door/Glass)
  const farWall = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM_WIDTH, ROOM_HEIGHT, wallT),
    wallMat
  );
  farWall.position.set(0, ROOM_HEIGHT / 2, -halfL - wallT / 2);
  farWall.receiveShadow = true;
  roomGroup.add(farWall);

  // Left barred window (sill at 0.95m, d_17)
  const lWinW = 1.35;
  const lWinH = 1.35;
  const lWinX = -0.75;
  const lWinY = 0.95 + lWinH / 2;
  const lWinFrame = new THREE.Mesh(
    new THREE.BoxGeometry(lWinW + 0.08, lWinH + 0.08, 0.08),
    darkMetalMat
  );
  lWinFrame.position.set(lWinX, lWinY, -halfL + 0.02);
  roomGroup.add(lWinFrame);
  const lWinPane = new THREE.Mesh(new THREE.BoxGeometry(lWinW, lWinH, 0.09), glassMat);
  lWinPane.position.set(lWinX, lWinY, -halfL + 0.025);
  roomGroup.add(lWinPane);

  // Right window above small orange cabinet (sill at 0.95m, d_17/d_18)
  const rWinW = 1.15;
  const rWinH = 1.35;
  const rWinX = 1.22;
  const rWinY = 0.95 + rWinH / 2;
  const rWinFrame = new THREE.Mesh(
    new THREE.BoxGeometry(rWinW + 0.08, rWinH + 0.08, 0.08),
    darkMetalMat
  );
  rWinFrame.position.set(rWinX, rWinY, -halfL + 0.02);
  roomGroup.add(rWinFrame);
  const rWinPane = new THREE.Mesh(new THREE.BoxGeometry(rWinW, rWinH, 0.09), glassMat);
  rWinPane.position.set(rWinX, rWinY, -halfL + 0.025);
  roomGroup.add(rWinPane);

  // Balcony door on far-right of far wall (floor-to-top Y=0..2.30m, width ~1.00m, d_17/d_18)
  const balDoorW = 1.0;
  const balDoorH = 2.3;
  const balDoorX = 2.32;
  const balDoorY = balDoorH / 2;
  const balDoorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(balDoorW + 0.08, balDoorH + 0.04, 0.08),
    darkMetalMat
  );
  balDoorFrame.position.set(balDoorX, balDoorY, -halfL + 0.02);
  roomGroup.add(balDoorFrame);
  const balDoorPane = new THREE.Mesh(new THREE.BoxGeometry(balDoorW, balDoorH, 0.09), glassMat);
  balDoorPane.position.set(balDoorX, balDoorY, -halfL + 0.025);
  roomGroup.add(balDoorPane);

  // AC #2 mounted high in center of far wall
  const ac2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.22), acMat);
  ac2.position.set(0.35, 2.52, -halfL + 0.12);
  roomGroup.add(ac2);

  // 8. Toggleable Ceiling:
  // - Khu chính (Z = -1.25..+5.75): Trần thả 60x60cm + 2 hàng × 3 đèn LED panel
  // - Khu cuối phòng (Z = -5.75..-1.25): Trần thạch cao phẳng + 2 đèn vuông giữa + 2 downlight tròn
  const ceilingGroup = new THREE.Group();
  const mainLen = ROOM_LENGTH - NOTCH_LENGTH; // 7.00m
  const mainTex = createCeilingTexture();
  mainTex.repeat.set(ROOM_WIDTH / 0.6, mainLen / 0.6);
  const mainCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_WIDTH, mainLen),
    new THREE.MeshStandardMaterial({
      map: mainTex,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  mainCeiling.rotation.x = Math.PI / 2;
  mainCeiling.position.set(0, ROOM_HEIGHT, NOTCH_LENGTH / 2);
  ceilingGroup.add(mainCeiling);

  const flatCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_WIDTH, NOTCH_LENGTH),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9, side: THREE.DoubleSide })
  );
  flatCeiling.rotation.x = Math.PI / 2;
  flatCeiling.position.set(0, ROOM_HEIGHT, -halfL + NOTCH_LENGTH / 2);
  ceilingGroup.add(flatCeiling);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  // 2 hàng × 3 đèn LED 60x60 trong khu trần thả
  for (const z of [-0.55, 1.85, 4.25]) {
    for (const x of [-1.25, 1.55]) {
      const led = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), ledMat);
      led.rotation.x = Math.PI / 2;
      led.position.set(x, ROOM_HEIGHT - 0.01, z);
      ceilingGroup.add(led);
    }
  }
  // 2 đèn vuông giữa + 2 downlight tròn ở trần phẳng khu cuối phòng
  for (const z of [-2.6, -4.3]) {
    const led = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), ledMat);
    led.rotation.x = Math.PI / 2;
    led.position.set(0.65, ROOM_HEIGHT - 0.01, z);
    ceilingGroup.add(led);
  }
  for (const z of [-3.0, -4.5]) {
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), ledMat);
    dl.rotation.x = Math.PI / 2;
    dl.position.set(2.35, ROOM_HEIGHT - 0.01, z);
    ceilingGroup.add(dl);
  }
  ceilingGroup.visible = false;
  roomGroup.add(ceilingGroup);

  // 9. Kí hiệu 4 mặt A, B, C, D (hiển thị cả trên sàn 2D và trên tường 3D để dễ đối chiếu)
  const sideLabels = [
    {
      name: 'MẶT A',
      desc: 'Đầu phòng (Vách kính + Cửa phòng họp)',
      floorPos: [0, 2.95, halfL + 0.52],
      wallPos: [0, 2.66, halfL - 0.03],
      wallRotY: Math.PI,
    },
    {
      name: 'MẶT B',
      desc: 'Tường trái (Bàn Sếp + Hóp WC)',
      floorPos: [-halfW - 1.05, 2.95, 0],
      wallPos: [-halfW + 0.03, 2.66, 0.8],
      wallRotY: Math.PI / 2,
    },
    {
      name: 'MẶT C',
      desc: 'Cuối phòng (Cửa sổ + Ban công)',
      floorPos: [0, 2.95, -halfL - 0.52],
      wallPos: [0.35, 2.66, -halfL + 0.03],
      wallRotY: 0,
    },
    {
      name: 'MẶT D',
      desc: 'Tường phải (Bảng kính + Cửa ra vào)',
      floorPos: [halfW + 1.05, 2.95, 0],
      wallPos: [halfW - 0.03, 2.66, 0.42],
      wallRotY: -Math.PI / 2,
    },
  ];

  sideLabels.forEach((side) => {
    const tex = createSideLabelTexture(side.name, side.desc);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });

    // Nhãn trên sàn (đọc thẳng trong Mặt bằng 2D)
    const floorBadge = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), mat);
    floorBadge.rotation.x = -Math.PI / 2;
    floorBadge.position.set(...side.floorPos);
    roomGroup.add(floorBadge);

    // Nhãn trên tường (nhìn rõ trong 3D & Preview Bay)
    const wallBadge = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.41), mat);
    wallBadge.rotation.y = side.wallRotY;
    wallBadge.position.set(...side.wallPos);
    roomGroup.add(wallBadge);
  });

  return { roomGroup, gridHelper, ceilingGroup, setNotch };
}
