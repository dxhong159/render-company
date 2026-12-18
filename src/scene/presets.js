// Kho bố cục mẫu. Hệ tọa độ thống nhất giữa 3D và 2D:
// - X: -3.125 (Trái) .. +3.125 (Phải), rộng 12.5 ô = 6.25m
// - Z: -5.75 (Cuối phòng, cửa sổ) .. +5.75 (Đầu phòng, cửa vào + vách kính), dài 23 ô = 11.50m
// - Phần tường hóp WC: X = -3.125..-1.625 (3 ô = 1.50m), Z = -5.75..-1.25 (9 ô = 4.50m) -> đoạn này phòng còn rộng 9.5 ô = 4.75m
// Đủ 25 món: 2 bàn to, 5 bàn nhỏ, 4 bàn đôi, 2 tủ dài, 2 tủ nhỏ + 2 ghế GĐ + 8 ghế NV.

export const LAYOUT_PRESETS = {
  // 1. Phương án tối ưu 15 chỗ (5 bàn đôi tách 2 cụm + 4 bàn đơn 2x2 cuối phòng + 2 bàn Sếp + 4 tủ -> 30 món, 15 ghế, 0 va chạm)
  current: [
    { type: 'exec_desk', x: -2, z: 4.5, rotDeg: 270 },
    { type: 'exec_chair', x: -2.7, z: 4.4, rotDeg: 90 },
    { type: 'exec_desk', x: -2.1, z: -0.4, rotDeg: 270 },
    { type: 'exec_chair', x: -2.75, z: -0.4, rotDeg: 90 },
    { type: 'cabinet_orange_4', x: -1.43, z: -2.15, rotDeg: 90 },
    { type: 'cabinet_orange_4', x: -1.43, z: -3.8, rotDeg: 90 },
    { type: 'cabinet_orange_drawer', x: 0.7, z: -5.5, rotDeg: 0 },
    { type: 'cabinet_orange_drawer', x: 2.88, z: -2.85, rotDeg: -90 },
    // Cụm trước: 3 bàn đôi (6 chỗ)
    { type: 'team_desk', x: 0.75, z: 4.1, rotDeg: 90 },
    { type: 'team_desk', x: 0.75, z: 3.08, rotDeg: 90 },
    { type: 'team_desk', x: 0.75, z: 2.06, rotDeg: 90 },
    // Cụm giữa: 2 bàn đôi (4 chỗ), chừa lối đi ngang 1.16m ở giữa phòng
    { type: 'team_desk', x: 0.75, z: -0.1, rotDeg: 90 },
    { type: 'team_desk', x: 0.75, z: -1.12, rotDeg: 90 },
    // Cụm sau: 4 bàn đơn ghép 2x2 (3 chỗ ngồi + 1 bàn vận hành máy chiếu/monitor)
    { type: 'white_desk', x: 0.15, z: -3.4, rotDeg: 180 },
    { type: 'white_desk', x: 1.37, z: -3.4, rotDeg: 180 },
    { type: 'white_desk', x: 0.15, z: -4.02, rotDeg: 0 },
    { type: 'white_desk', x: 1.37, z: -4.02, rotDeg: 0 },
    // 13 ghế nhân viên (+ 2 ghế GĐ = 15 chỗ ngồi)
    { type: 'staff_chair', x: -0.2, z: 4.1, rotDeg: 90 },
    { type: 'staff_chair', x: 1.7, z: 4.1, rotDeg: -90 },
    { type: 'staff_chair', x: -0.2, z: 3.08, rotDeg: 90 },
    { type: 'staff_chair', x: 1.7, z: 3.08, rotDeg: -90 },
    { type: 'staff_chair', x: -0.2, z: 2.06, rotDeg: 90 },
    { type: 'staff_chair', x: 1.7, z: 2.06, rotDeg: -90 },
    { type: 'staff_chair', x: -0.2, z: -0.1, rotDeg: 90 },
    { type: 'staff_chair', x: 1.7, z: -0.1, rotDeg: -90 },
    { type: 'staff_chair', x: -0.2, z: -1.12, rotDeg: 90 },
    { type: 'staff_chair', x: 1.7, z: -1.12, rotDeg: -90 },
    { type: 'staff_chair', x: 0.15, z: -2.6, rotDeg: 180 },
    { type: 'staff_chair', x: 1.37, z: -2.6, rotDeg: 180 },
    { type: 'staff_chair', x: 0.15, z: -4.82, rotDeg: 0 },
  ],

  // 2. Tối ưu lối đi: Chia 2 cụm bàn đôi + Hành lang giữa >= 1.4m
  optimal_aisle: [
    { type: 'exec_desk', x: -1.85, z: 4.35, rotDeg: 180 },
    { type: 'exec_chair', x: -1.85, z: 5.10, rotDeg: 180 },
    { type: 'exec_desk', x: -0.65, z: -4.15, rotDeg: 0 },
    { type: 'exec_chair', x: -0.65, z: -4.90, rotDeg: 0 },

    { type: 'cabinet_orange_4', x: -2.92, z: 2.85, rotDeg: 90 },
    { type: 'cabinet_orange_4', x: -2.92, z: 0.95, rotDeg: 90 },
    { type: 'cabinet_orange_drawer', x: -1.38, z: -2.00, rotDeg: 90 },
    { type: 'cabinet_orange_drawer', x: -1.38, z: -3.25, rotDeg: 90 },

    // Cụm bàn đôi 1 (2 bàn đôi ghép) bên phải
    { type: 'team_desk', x: 1.45, z: 2.25, rotDeg: 90 },
    { type: 'team_desk', x: 1.45, z: 1.23, rotDeg: 90 },
    { type: 'staff_chair', x: 0.50, z: 2.25, rotDeg: 90 },
    { type: 'staff_chair', x: 2.40, z: 2.25, rotDeg: -90 },
    { type: 'staff_chair', x: 0.50, z: 1.23, rotDeg: 90 },
    { type: 'staff_chair', x: 2.40, z: 1.23, rotDeg: -90 },

    // Cụm bàn đôi 2 (2 bàn đôi ghép) bên phải
    { type: 'team_desk', x: 1.45, z: -1.35, rotDeg: 90 },
    { type: 'team_desk', x: 1.45, z: -2.37, rotDeg: 90 },
    { type: 'staff_chair', x: 0.50, z: -1.35, rotDeg: 90 },
    { type: 'staff_chair', x: 2.40, z: -1.35, rotDeg: -90 },
    { type: 'staff_chair', x: 0.50, z: -2.37, rotDeg: 90 },
    { type: 'staff_chair', x: 2.40, z: -2.37, rotDeg: -90 },

    // 5 Bàn nhỏ: 3 cái ở góc WC (2 dọc + 1 ngang) + 2 cái sát tường phải
    { type: 'white_desk', x: -2.80, z: -0.60, rotDeg: 90 },
    { type: 'white_desk', x: -1.85, z: -0.92, rotDeg: 0 },
    { type: 'white_desk', x: -1.85, z: 0.65, rotDeg: 0 },
    { type: 'white_desk', x: 2.75, z: 3.70, rotDeg: -90 },
    { type: 'white_desk', x: 2.75, z: -3.80, rotDeg: -90 },
  ],

  // 3. Phân khu Sếp cuối phòng & Nhân viên ở giữa
  optimal_zones: [
    { type: 'exec_desk', x: -0.70, z: -3.95, rotDeg: 0 },
    { type: 'exec_chair', x: -0.70, z: -4.70, rotDeg: 0 },
    { type: 'exec_desk', x: 1.50, z: -3.95, rotDeg: 0 },
    { type: 'exec_chair', x: 1.50, z: -4.70, rotDeg: 0 },

    { type: 'cabinet_orange_drawer', x: -1.38, z: -2.15, rotDeg: 90 },
    { type: 'cabinet_orange_drawer', x: 2.85, z: -2.45, rotDeg: -90 },
    { type: 'cabinet_orange_4', x: -2.92, z: 3.10, rotDeg: 90 },
    { type: 'cabinet_orange_4', x: -2.92, z: 0.90, rotDeg: 90 },

    { type: 'team_desk', x: 1.45, z: 2.30, rotDeg: 90 },
    { type: 'team_desk', x: 1.45, z: 1.28, rotDeg: 90 },
    { type: 'team_desk', x: 1.45, z: -0.15, rotDeg: 90 },
    { type: 'team_desk', x: 1.45, z: -1.17, rotDeg: 90 },

    { type: 'staff_chair', x: 0.50, z: 2.30, rotDeg: 90 },
    { type: 'staff_chair', x: 2.40, z: 2.30, rotDeg: -90 },
    { type: 'staff_chair', x: 0.50, z: 1.28, rotDeg: 90 },
    { type: 'staff_chair', x: 2.40, z: 1.28, rotDeg: -90 },
    { type: 'staff_chair', x: 0.50, z: -0.15, rotDeg: 90 },
    { type: 'staff_chair', x: 2.40, z: -0.15, rotDeg: -90 },
    { type: 'staff_chair', x: 0.50, z: -1.17, rotDeg: 90 },
    { type: 'staff_chair', x: 2.40, z: -1.17, rotDeg: -90 },

    // 5 Bàn nhỏ
    { type: 'white_desk', x: -1.85, z: 4.75, rotDeg: 180 },
    { type: 'white_desk', x: -0.50, z: 4.75, rotDeg: 180 },
    { type: 'white_desk', x: 0.90, z: 4.25, rotDeg: 180 },
    { type: 'white_desk', x: -2.80, z: -0.60, rotDeg: 90 },
    { type: 'white_desk', x: -1.85, z: -0.92, rotDeg: 0 },
  ],

  // 4. Bám tường + Khoảng giữa mở rộng làm lối đi / họp nhanh
  optimal_perimeter: [
    { type: 'exec_desk', x: -1.95, z: 4.45, rotDeg: 180 },
    { type: 'exec_chair', x: -1.95, z: 5.20, rotDeg: 180 },
    { type: 'exec_desk', x: -0.65, z: -4.25, rotDeg: 0 },
    { type: 'exec_chair', x: -0.65, z: -5.00, rotDeg: 0 },

    { type: 'cabinet_orange_4', x: -2.92, z: 3.00, rotDeg: 90 },
    { type: 'cabinet_orange_4', x: -2.92, z: 1.30, rotDeg: 90 },
    { type: 'cabinet_orange_drawer', x: -1.38, z: -2.00, rotDeg: 90 },
    { type: 'cabinet_orange_drawer', x: -1.38, z: -3.25, rotDeg: 90 },

    { type: 'team_desk', x: 2.45, z: 2.75, rotDeg: 90 },
    { type: 'team_desk', x: 2.45, z: 1.73, rotDeg: 90 },
    { type: 'team_desk', x: 2.45, z: -0.55, rotDeg: 90 },
    { type: 'team_desk', x: 2.45, z: -1.57, rotDeg: 90 },

    { type: 'staff_chair', x: 1.50, z: 2.75, rotDeg: 90 },
    { type: 'staff_chair', x: 1.50, z: 1.73, rotDeg: 90 },
    { type: 'staff_chair', x: 1.50, z: -0.55, rotDeg: 90 },
    { type: 'staff_chair', x: 1.50, z: -1.57, rotDeg: 90 },
    { type: 'staff_chair', x: 2.45, z: 3.65, rotDeg: 180 },
    { type: 'staff_chair', x: 2.45, z: 0.90, rotDeg: 0 },
    { type: 'staff_chair', x: 2.45, z: 0.30, rotDeg: 180 },
    { type: 'staff_chair', x: 2.45, z: -2.45, rotDeg: 0 },

    // 5 Bàn nhỏ
    { type: 'white_desk', x: -2.80, z: -0.25, rotDeg: 90 },
    { type: 'white_desk', x: -1.85, z: -0.92, rotDeg: 0 },
    { type: 'white_desk', x: 2.75, z: -3.55, rotDeg: -90 },
    { type: 'white_desk', x: 1.55, z: -4.55, rotDeg: 180 },
    { type: 'white_desk', x: -0.40, z: 4.95, rotDeg: 180 },
  ],
};
