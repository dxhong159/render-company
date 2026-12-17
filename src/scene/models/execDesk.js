import * as THREE from 'three';

/**
 * Creates a 2D bow-front tabletop outline in the XZ plane.
 * Straight edge at +depth/2 (user side), curved bow-front at -depth/2 (visitor side).
 * Fits strictly within [-w/2, +w/2] and [-d/2, +d/2].
 */
function createBowFrontShape(w, d, bow) {
  const hw = w / 2;
  const hd = d / 2;
  const shape = new THREE.Shape();

  // Shape coordinates: x -> X, y -> -Z (after rotateX(-PI/2))
  // Start at back-left (+Z user side, -X) -> shape.y = -hd
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  // Go to front-right corner (-Z visitor side, +X) -> shape.y = hd - bow
  shape.lineTo(hw, hd - bow);
  // Quadratic curve peaking at (0, hd) -> maps to z = -hd after rotation
  shape.quadraticCurveTo(0, hd + bow, -hw, hd - bow);
  shape.closePath();

  return shape;
}

/**
 * Helper to create a bow-front extruded slab whose top sits at `topY`
 * and bottom sits at `topY - thickness`.
 */
function createBowSlab(w, d, bow, thickness, topY, material, bevel = false) {
  const shape = createBowFrontShape(w, d, bow);
  const bevelSize = bevel ? 0.003 : 0;
  const bevelThickness = bevel ? 0.003 : 0;
  const extrudeDepth = Math.max(0.002, thickness - bevelThickness * 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: bevel,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 32,
  });

  // Rotate so shape X stays X, shape Y becomes -Z, extrude Z becomes +Y
  geo.rotateX(-Math.PI / 2);
  // Shift vertically so the top face is at topY
  geo.computeBoundingBox();
  const maxY = geo.boundingBox.max.y;
  geo.translate(0, topY - maxY, 0);

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Helper to create a shadow-enabled box mesh positioned by its center.
 */
function makeBox(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Executive Mahogany Desk (Bàn giám đốc gỗ gụ/cánh gián đậm)
 * Default dimensions: 1.59m (W) × 0.70m (D) × 0.75m (H)
 */
export function createExecDesk(spec = {}) {
  const width = spec.width ?? 1.59;
  const depth = spec.depth ?? 0.70;
  const height = spec.height ?? 0.75;

  const group = new THREE.Group();
  group.name = 'ExecDesk';

  // Materials
  const mahoganyMat = new THREE.MeshStandardMaterial({
    color: 0x6b241c,
    roughness: 0.22,
    metalness: 0.05,
  });

  const mahoganyDarkMat = new THREE.MeshStandardMaterial({
    color: 0x451510,
    roughness: 0.34,
    metalness: 0.04,
  });

  const leatherPadMat = new THREE.MeshStandardMaterial({
    color: 0x18181a,
    roughness: 0.58,
    metalness: 0.02,
  });

  // 1. Tabletop with stepped edge molding (phào chỉ) & curved front edge (bo cong)
  const bowAmount = Math.min(0.055, depth * 0.08);
  const topSlabH = 0.024;
  const midStepH = 0.011;
  const lowLipH = 0.012;
  const totalTopH = topSlabH + midStepH + lowLipH;

  // Main top slab (flush to width × depth)
  group.add(createBowSlab(width - 0.006, depth - 0.006, bowAmount, topSlabH, height, mahoganyMat, true));
  // Middle stepped molding
  group.add(createBowSlab(width - 0.022, depth - 0.020, bowAmount * 0.92, midStepH, height - topSlabH, mahoganyDarkMat, false));
  // Lower molding lip
  group.add(createBowSlab(width - 0.014, depth - 0.014, bowAmount * 0.95, lowLipH, height - topSlabH - midStepH, mahoganyMat, false));

  // 2. Black leather desk pad (center-back) + 3 vertical pen/card slots on its left side (-X)
  const padTotalW = Math.min(width * 0.44, 0.70);
  const padD = Math.min(depth * 0.50, 0.35);
  const padZ = depth / 2 - padD / 2 - 0.07; // Closer to user (+Z) straight edge
  const padY = height + 0.0015;

  // Outer recessed trim frame around pad + slots
  group.add(makeBox(padTotalW + 0.012, 0.002, padD + 0.012, mahoganyDarkMat, 0, padY - 0.0005, padZ));

  const slotPanelW = padTotalW * 0.19;
  const leatherW = padTotalW - slotPanelW - 0.006;

  // Black leather writing pad (right/center portion of inlay)
  const leatherX = (slotPanelW + 0.006) / 2;
  group.add(makeBox(leatherW, 0.003, padD, leatherPadMat, leatherX, padY, padZ));

  // Left-side organizer block with 3 vertical pen/card slots
  const slotBlockX = -(leatherW + 0.006) / 2;
  group.add(makeBox(slotPanelW, 0.0025, padD, mahoganyMat, slotBlockX, padY - 0.0002, padZ));

  // Horizontal divider near the back/top of the slot block
  const upperCompartmentD = padD * 0.24;
  const dividerZ = padZ - padD / 2 + upperCompartmentD;
  group.add(makeBox(slotPanelW, 0.0035, 0.004, mahoganyDarkMat, slotBlockX, padY + 0.0005, dividerZ));

  // 3 vertical slots (recessed dark grooves) below the horizontal divider
  const slotsAreaD = padD - upperCompartmentD - 0.024;
  const slotsCenterZ = padZ + upperCompartmentD / 2 + 0.004;
  const slotPitch = slotPanelW / 4;
  for (let i = -1; i <= 1; i++) {
    const sx = slotBlockX + i * slotPitch;
    group.add(makeBox(0.007, 0.002, slotsAreaD, mahoganyDarkMat, sx, padY + 0.0008, slotsCenterZ));
  }

  // 3. Closed side panels (full height down to plinth) & stepped plinth base (chân đế)
  const sideInsetX = 0.036;
  const sideThickness = 0.048;
  const sideDepth = depth - bowAmount - 0.055; // Fits cleanly under the straight section of tabletop
  const sideCenterZ = (depth / 2 - 0.028) - sideDepth / 2;
  const sideCenterX = width / 2 - sideInsetX - sideThickness / 2;

  const plinthLowH = 0.032;
  const plinthHighH = 0.018;
  const plinthTotalH = plinthLowH + plinthHighH;
  const sidePanelH = height - totalTopH - plinthTotalH;
  const sidePanelY = plinthTotalH + sidePanelH / 2;

  for (const sign of [-1, 1]) {
    const sx = sign * sideCenterX;

    // Main vertical side panel
    group.add(makeBox(sideThickness, sidePanelH, sideDepth, mahoganyMat, sx, sidePanelY, sideCenterZ));

    // Subtle inner vertical return lip on front/back of side panel for solid pedestal look
    group.add(makeBox(sideThickness + 0.014, sidePanelH, 0.022, mahoganyDarkMat, sx - sign * 0.007, sidePanelY, sideCenterZ - sideDepth / 2 + 0.011));

    // Stepped plinth base (chân đế) sitting at y = 0
    group.add(makeBox(sideThickness + 0.028, plinthLowH, sideDepth + 0.028, mahoganyMat, sx, plinthLowH / 2, sideCenterZ));
    group.add(makeBox(sideThickness + 0.014, plinthHighH, sideDepth + 0.014, mahoganyDarkMat, sx, plinthLowH + plinthHighH / 2, sideCenterZ));
  }

  // 4. Recessed front modesty panel (yếm bàn) on the visitor (-Z) side
  const modestyW = (sideCenterX - sideThickness / 2) * 2;
  const modestyThick = 0.024;
  const modestyBottomGap = 0.075;
  const modestyH = height - totalTopH - modestyBottomGap;
  const modestyY = modestyBottomGap + modestyH / 2;
  const modestyZ = sideCenterZ - sideDepth / 2 + 0.045;

  group.add(makeBox(modestyW, modestyH, modestyThick, mahoganyMat, 0, modestyY, modestyZ));

  // Subtle top under-apron rail on user side for structural rigidity
  const apronH = 0.038;
  group.add(makeBox(modestyW, apronH, 0.022, mahoganyDarkMat, 0, height - totalTopH - apronH / 2, sideCenterZ + sideDepth / 2 - 0.035));

  return group;
}
