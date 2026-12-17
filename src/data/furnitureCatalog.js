// Kích thước thực tế quy đổi theo ô gạch sàn 0.50m (từ phân tích ảnh & video):
// - Phần rộng: 12.5 ô = 6.25m
// - Chiều dài: ~23 ô = 11.50m
export const TILE = 0.5;
export const ROOM_WIDTH = 12.5 * TILE; // 6.25m
export const ROOM_LENGTH = 23 * TILE; // 11.50m
export const ROOM_HEIGHT = 2.9;

// Độ lệch mạch gạch thực tế:
// - Dọc tường trái: lẻ 1/4 ô (0.125m) -> 1/4 ô + 2 ô nguyên + 3/4 ô = đúng 3 ô (1.50m) của phần tường hóp WC!
// - Dọc tường cửa vào: lẻ 1/4 ô (0.125m)
export const TILE_OFFSET_X = 0.125;
export const TILE_OFFSET_Z = 0.125;

// Phần tường hóp do dính nhà vệ sinh: dài 9 ô (4.50m), sâu 3 ô (1.50m), phòng còn rộng 9.5 ô (4.75m)
export const NOTCH_LENGTH = 9 * TILE; // 4.50m
export const NOTCH_REMAIN_WIDTH = 9.5 * TILE; // 4.75m
export const NOTCH_DEPTH = 3 * TILE; // 1.50m (1/4 + 2 + 3/4 ô)

export const FURNITURE_CATALOG = [
  {
    type: 'exec_desk',
    name: 'Bàn to (Gỗ nâu đỏ)',
    width: 1.59,
    depth: 0.70,
    height: 0.75,
    source: 'IMG_3291',
  },
  {
    type: 'white_desk',
    name: 'Bàn nhỏ (Gỗ trắng/kem)',
    width: 1.20,
    depth: 0.60,
    height: 0.75,
    source: 'IMG_3292',
  },
  {
    type: 'team_desk',
    name: 'Bàn đôi (2 lỗ dây)',
    width: 1.00,
    depth: 1.21,
    height: 0.75,
    source: 'IMG_3293',
  },
  {
    type: 'cabinet_orange_4',
    name: 'Tủ dài cam-trắng (4 cánh)',
    width: 1.61,
    depth: 0.35,
    height: 0.85,
    source: 'IMG_3295',
  },
  {
    type: 'cabinet_orange_drawer',
    name: 'Tủ nhỏ cam-trắng (2 cánh + 3 ngăn)',
    width: 1.18,
    depth: 0.43,
    height: 0.85,
    source: 'IMG_3296',
  },
  {
    type: 'exec_chair',
    name: 'Ghế xoay da đen tựa cao',
    width: 0.65,
    depth: 0.65,
    height: 1.15,
    source: 'IMG_3291',
  },
  {
    type: 'staff_chair',
    name: 'Ghế xoay nhân viên',
    width: 0.56,
    depth: 0.56,
    height: 0.95,
    source: 'IMG_3297',
  },
];

export function getCatalogItem(type) {
  return FURNITURE_CATALOG.find((item) => item.type === type);
}
