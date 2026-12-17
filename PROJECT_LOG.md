# Nhật ký & Tài liệu Dự án 3D Office Layout Planner

Cập nhật: `2026-12-17`

## 1. Thông số không gian văn phòng
- **Kích thước tổng thể**: `6.25m × 11.50m × 2.90m` (`12.5 × 23` ô gạch `0.50m × 0.50m`, có dải gạch cắt lẻ `1/4` ô = `0.125m` dọc Mặt B và Mặt A).
- **Kí hiệu 4 mặt**:
  - **MẶT A** (`Z = +5.75`): Đầu phòng — vách kính khung gỗ, quạt thông gió góc trái, cửa gỗ sang phòng họp (`X = 2.48`).
  - **MẶT B** (`X = -3.125`): Tường trái — 1 cột kết cấu (`Z = 2.0`), khu bàn Sếp và **hóp nhà vệ sinh (WC)**.
  - **MẶT C** (`Z = -5.75`): Cuối phòng — cửa sổ song sắt trái, điều hòa AC #2, cửa sổ trên tủ cam nhỏ, cửa kính ra ban công chạm sàn (`X = 2.32`).
  - **MẶT D** (`X = +3.125`): Tường phải — 2 cột kết cấu (`Z = 2.10` và `-1.25`), bảng kính xanh, 2 tranh treo tường, **cửa ra vào chính** (hốc cửa 2 ô = `1.00m` ở `Z = -5.75 .. -4.75`).
- **Khu vực nhà vệ sinh (WC) bên MẶT B**:
  - Chiều sâu hóp: `3` ô = `1.50m` (`X = -3.125 .. -1.625`).
  - Khối tường WC đặc dài `7` ô = `3.50m` (`Z = -4.75 .. -1.25`), có điều hòa AC #1 trên mặt giật cấp `Z = -1.25`.
  - **Hộc lối đi vào WC**: dài `2` ô = `1.00m` sát tường cửa sổ cuối phòng (`Z = -5.75 .. -4.75`) kèm cửa vào WC.

## 2. Bố cục hiện tại (`LAYOUT_PRESETS.current` — 27 món, 0 va chạm)
- **2 Bàn Sếp + 2 Ghế GĐ (MẶT B)**:
  - **A Tuấn**: `exec_desk` (`x: -2.0, z: 4.5`) + `exec_chair` (`x: -2.7, z: 4.4`) tại góc MẶT A – MẶT B.
  - **A Công**: `exec_desk` (`x: -2.1, z: -0.4`) + `exec_chair` (`x: -2.75, z: -0.4`) áp sát mặt tường giật cấp WC.
- **4 Tủ cam**:
  - `2` tủ dài 4 cánh (`1.61m × 0.35m`) dọc tường hóp WC: `x: -1.43, z: -2.15` và `z: -3.80`.
  - `2` tủ nhỏ (`1.18m × 0.43m`): `1` dưới cửa sổ MẶT C (`x: 0.70, z: -5.50`), `1` áp tường MẶT D (`x: 2.88, z: -2.85`).
- **Dãy 5 bàn đôi + 10 ghế nhân viên (`X = 0.65`)**:
  - Đặt cách **MẶT A** `1.5` viên gạch (`0.75m`): `z: 4.50, 3.48, 2.46, 1.44, 0.42`.
- **Cụm 4 bàn nhỏ đối nhau (`2×2`)**:
  - Đặt bắt đầu từ **ô thứ 4 tính từ MẶT C** (`Z = -4.25` trở vào): `x: 0.35 / 0.95` tại `z: -3.65` và `z: -2.43`, chừa lối đi ngang `1.75m` ở giữa phòng.

## 3. Sơ đồ mạng (DrayTek Switch G1241) & Bảng tên
- **Switch DrayTek G1241 (24P)**: Gắn dưới gầm đầu dãy bàn đôi (`x: 0.65, y: 0.62, z: 4.50`).
- **1 dây Uplink duy nhất**: Từ Modem/Router (góc bàn Sếp MẶT A–B) → men chân tường MẶT A → qua nẹp sàn `1.5` ô (`0.75m`) → vào Switch G1241.
- **Toàn bộ dây nhánh đi từ Switch**:
  - Bó dây xanh lá quay ngược qua nẹp `1.5` ô → men MẶT A → dọc MẶT B cấp cho 2 bàn Sếp.
  - Máng cáp gầm bàn (màu cam) chạy dọc dưới 5 bàn đôi chia lên các lỗ luồn dây.
- **11 Bảng tên**:
  - Bàn Sếp: `A Tuấn` (góc MẶT A), `A Công` (MẶT B).
  - Dãy bàn đôi bên trái (từ MẶT A): `a Trung`, `Giang`, `Hồng`, `Dũng`, `a Hưng`.
  - Dãy bàn đôi bên phải (từ MẶT A): `a Thành`, `a Thọ`, `a Tiến`, `a Trọng`.

## 4. Chức năng ứng dụng (`http://localhost:5173/`)
- **`Mặt bằng 2D (Chỉnh sửa)`** (mặc định): Khóa xoay góc nhìn, chọn/kéo thả chính xác theo footprint 2D (không bị dính đồ vật kế bên), **chọn nhiều** (`Shift/Ctrl/⌘+Click` hoặc kéo quét trên nền trống) để kéo/xoay/nhân bản/xóa/dịch chuyển cả nhóm, xoay (`R`, `-90°`, `+90°`), thêm nội thất từ danh mục, nhân bản, xóa (`Del`), bắt lưới `Snap 10cm`, kiểm tra va chạm, **Hoàn tác / Làm lại** (`Ctrl/⌘+Z`, `Ctrl/⌘+Shift+Z`, `Ctrl+Y` hoặc nút trên thanh công cụ).
- **`3D Preview (Bay)`**: Chế độ chỉ xem không click nhầm đồ vật; xoay/dịch/zoom tự do hoặc bay bằng `W A S D` / Mũi tên và `E / Q` (lên/xuống), nhấn `Esc` về 2D.
- **Tùy chọn hiển thị & dữ liệu**: Đã ẩn các tính năng `Lưới đo`, `Trần nhà`, `Dây mạng`, `Bảng tên` khỏi giao diện và mặc định không hiển thị trong cảnh; còn `Snap 10cm`; `Xuất JSON` / `Nhập JSON`.

## 5. Cấu trúc file chính
- [index.html](index.html) & [src/style.css](src/style.css) — Giao diện và thanh công cụ.
- [src/main.js](src/main.js) — Điều khiển 2D Edit, 3D Preview (Bay), kéo thả, va chạm, undo/redo, JSON.
- [src/data/furnitureCatalog.js](src/data/furnitureCatalog.js) — Kích thước phòng và danh mục 7 loại đồ vật.
- [src/scene/roomBuilder.js](src/scene/roomBuilder.js) — Dựng phòng, sàn gạch, cửa, WC, trần và nhãn `MẶT A/B/C/D`.
- [src/scene/presets.js](src/scene/presets.js) — Bố cục hiện tại (`LAYOUT_PRESETS.current`).
- [src/scene/networkBuilder.js](src/scene/networkBuilder.js) — Mô phỏng Switch DrayTek G1241 và đường dây mạng.
- [src/scene/labelsBuilder.js](src/scene/labelsBuilder.js) — 11 bảng tên vị trí ngồi.
- [office-layout-2d.png](office-layout-2d.png) & [office-layout-3d.png](office-layout-3d.png) — Ảnh PNG đã xuất.
