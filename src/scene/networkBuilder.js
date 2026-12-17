import * as THREE from 'three';

function createPathTube(points, radius, color) {
  const curve = new THREE.CurvePath();
  for (let i = 0; i < points.length - 1; i++) {
    curve.add(new THREE.LineCurve3(points[i], points[i + 1]));
  }
  const geo = new THREE.TubeGeometry(curve, points.length * 6, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.15,
    emissive: color,
    emissiveIntensity: 0.18,
  });
  return new THREE.Mesh(geo, mat);
}

function createBadgeTexture(text, bg, border) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(4, 4, 376, 88, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 192, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Mô phỏng phương án 1 Switch (DrayTek VigorSwitch G1241) đặt dưới gầm dãy bàn đôi:
 * - Modem/Router tại góc bàn Sếp (Mặt A - Mặt B)
 * - Nẹp sàn 3 ô (1.50m) từ Mặt A vào đầu dãy giữa (5 sợi: 1 Uplink + 3 về Mặt B + 1 dự phòng)
 * - Máng cáp dưới gầm cấp cho 14 chỗ ngồi dãy giữa
 */
export function buildNetworkCabling() {
  const group = new THREE.Group();
  group.name = 'networkCablingGroup';

  // 1. Router / Modem tại góc bàn Sếp (Mặt A - Mặt B)
  const router = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.06, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.3 })
  );
  router.position.set(-2.85, 0.78, 5.45);
  group.add(router);

  const routerBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.22),
    new THREE.MeshBasicMaterial({
      map: createBadgeTexture('Modem / Router', 'rgba(15,23,42,0.9)', '#22c55e'),
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  routerBadge.rotation.x = -Math.PI / 2;
  routerBadge.position.set(-2.65, 1.05, 5.45);
  group.add(routerBadge);

  // 2. DrayTek Switch G1241 gắn dưới gầm đầu dãy bàn đôi (X = 0.65, Z = 4.50, Y = 0.62)
  const switchBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.048, 0.20),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.55 })
  );
  switchBody.position.set(0.65, 0.62, 4.5);
  group.add(switchBody);

  // Đèn LED 24 port tượng trưng mặt trước
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.015, 0.01),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  ledStrip.position.set(0.65, 0.625, 4.605);
  group.add(ledStrip);

  const switchBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.28),
    new THREE.MeshBasicMaterial({
      map: createBadgeTexture('DrayTek G1241 (24P)', 'rgba(15,23,42,0.92)', '#38bdf8'),
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  switchBadge.rotation.x = -Math.PI / 2;
  switchBadge.position.set(0.65, 0.85, 4.5);
  group.add(switchBadge);

  // 3. ĐÚNG 1 DÂY UPLINK (màu xanh dương): từ Modem/Router góc bàn Sếp -> men Mặt A -> qua nẹp 1.5 ô -> Switch G1241
  const uplinkTrunk = [
    new THREE.Vector3(-2.85, 0.75, 5.45),
    new THREE.Vector3(-2.85, 0.03, 5.65),
    new THREE.Vector3(0.62, 0.03, 5.65), // men chân tường Mặt A
    new THREE.Vector3(0.62, 0.02, 5.0), // qua nẹp sàn 1.5 ô (0.75m)
    new THREE.Vector3(0.62, 0.62, 4.6), // vào Switch G1241
  ];
  group.add(createPathTube(uplinkTrunk, 0.013, 0x38bdf8));

  // Thanh nẹp bán nguyệt bảo vệ đoạn 1.5 ô sàn ở Mặt A (Z = 5.00..5.65)
  const floorCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.016, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 })
  );
  floorCover.position.set(0.65, 0.008, 5.32);
  group.add(floorCover);

  // 4. BÓ DÂY TỪ SWITCH G1241 QUAY VỀ MẶT B (màu xanh lá): xuất phát trực tiếp từ Switch -> qua nẹp 1.5 ô -> Mặt A -> Mặt B
  const sideBTrunk = [
    new THREE.Vector3(0.68, 0.62, 4.6), // xuất phát từ Switch G1241
    new THREE.Vector3(0.68, 0.02, 5.0), // đi chung nẹp sàn 1.5 ô
    new THREE.Vector3(0.68, 0.03, 5.56), // ra chân tường Mặt A
    new THREE.Vector3(-3.04, 0.03, 5.56), // men Mặt A về góc Mặt B
    new THREE.Vector3(-3.04, 0.03, -0.40), // chạy dọc chân tường Mặt B
  ];
  group.add(createPathTube(sideBTrunk, 0.018, 0x22c55e));

  // Nhánh rẽ vào 2 bàn Sếp ở Mặt B
  [
    { x: -2.0, z: 4.5, y: 0.72 },   // Bàn Sếp 1
    { x: -2.1, z: -0.4, y: 0.72 },  // Bàn Sếp 2
  ].forEach((desk) => {
    const branch = [
      new THREE.Vector3(-3.04, 0.03, desk.z),
      new THREE.Vector3(desk.x, 0.03, desk.z),
      new THREE.Vector3(desk.x, desk.y, desk.z),
    ];
    group.add(createPathTube(branch, 0.011, 0x22c55e));
  });

  // 5. Máng cáp treo dưới gầm dãy 5 bàn đôi (Z = 4.50 -> 0.42)
  const spineTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.025, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 })
  );
  spineTray.position.set(0.65, 0.64, 2.46);
  group.add(spineTray);

  // Đường dây trục trong máng gầm bàn (màu cam hổ phách)
  group.add(
    createPathTube(
      [
        new THREE.Vector3(0.65, 0.66, 4.5),
        new THREE.Vector3(0.65, 0.66, 0.42),
      ],
      0.015,
      0xf59e0b
    )
  );

  // Các điểm chia dây lên lỗ luồn dây của 5 bàn đôi
  [4.5, 3.48, 2.46, 1.44, 0.42].forEach((z) => {
    [-0.18, 0.18].forEach((dx) => {
      group.add(
        createPathTube(
          [
            new THREE.Vector3(0.65, 0.66, z),
            new THREE.Vector3(0.65 + dx, 0.76, z),
          ],
          0.008,
          0xf59e0b
        )
      );
    });
  });

  return group;
}
