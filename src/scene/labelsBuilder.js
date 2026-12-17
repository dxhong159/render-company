import * as THREE from 'three';

function createNameplateTexture(name, isBoss = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isBoss ? 'rgba(120, 53, 15, 0.94)' : 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = isBoss ? '#fbbf24' : '#38bdf8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(5, 5, 246, 86, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isBoss ? '#fef3c7' : '#f8fafc';
  ctx.font = 'bold 42px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 128, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

/**
 * Bảng tên từng người tại vị trí ngồi theo Mặt A -> Mặt C:
 * - Bàn sếp góc Mặt A: A Tuấn
 * - Bàn sếp còn lại (Mặt B): A Công
 * - Dãy bàn đôi bên trái (phía Mặt B): a Trung, Giang, Hồng, Dũng, a Hưng
 * - Dãy bàn đôi bên phải (phía Mặt D): a Thành, a Thọ, a Tiến, a Trọng
 */
export function buildNameplates() {
  const group = new THREE.Group();
  group.name = 'nameplatesGroup';

  const seats = [
    // 2 Bàn Sếp
    { name: 'A Tuấn', x: -2.0, z: 4.5, y: 0.78, w: 0.78, h: 0.28, boss: true },
    { name: 'A Công', x: -2.1, z: -0.4, y: 0.78, w: 0.78, h: 0.28, boss: true },

    // Dãy trái (tính từ Mặt A)
    { name: 'a Trung', x: 0.30, z: 4.50, y: 0.78, w: 0.54, h: 0.21 },
    { name: 'Giang', x: 0.30, z: 3.48, y: 0.78, w: 0.54, h: 0.21 },
    { name: 'Hồng', x: 0.30, z: 2.46, y: 0.78, w: 0.54, h: 0.21 },
    { name: 'Dũng', x: 0.30, z: 1.44, y: 0.78, w: 0.54, h: 0.21 },
    { name: 'a Hưng', x: 0.30, z: 0.42, y: 0.78, w: 0.54, h: 0.21 },

    // Dãy phải (tính từ Mặt A)
    { name: 'a Thành', x: 1.00, z: 4.50, y: 0.78, w: 0.54, h: 0.21 },
    { name: 'a Thọ', x: 1.00, z: 3.48, y: 0.78, w: 0.54, h: 0.21 },
    { name: 'a Tiến', x: 1.00, z: 2.46, y: 0.78, w: 0.54, h: 0.21 },
    { name: 'a Trọng', x: 1.00, z: 1.44, y: 0.78, w: 0.54, h: 0.21 },
  ];

  seats.forEach((s) => {
    const tex = createNameplateTexture(s.name, Boolean(s.boss));
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const badge = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
    badge.rotation.x = -Math.PI / 2;
    badge.position.set(s.x, s.y, s.z);
    group.add(badge);
  });

  return group;
}
