import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  FURNITURE_CATALOG,
  ROOM_WIDTH,
  ROOM_LENGTH,
  getCatalogItem,
} from './data/furnitureCatalog.js';
import { buildRoom } from './scene/roomBuilder.js';
import { buildNetworkCabling } from './scene/networkBuilder.js';
import { buildNameplates } from './scene/labelsBuilder.js';
import { createFurnitureMesh } from './scene/furnitureFactory.js';
import { LAYOUT_PRESETS } from './scene/presets.js';

// --- Scene & Renderer ---
const canvas = document.getElementById('canvas3d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1120);

const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
// Nhìn từ phía cửa vào (+Z) hướng về phía cửa sổ (-Z) để Trái (-X) và Phải (+X) khớp 100% với mặt bằng 2D và ảnh thực tế
camera.position.set(5.5, 7.8, 8.5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
controls.minDistance = 2.0;
controls.maxDistance = 24;
controls.target.set(0, 0.4, 0);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
dirLight.position.set(4.5, 9.5, 3.5);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 25;
dirLight.shadow.camera.left = -7;
dirLight.shadow.camera.right = 7;
dirLight.shadow.camera.top = 7;
dirLight.shadow.camera.bottom = -7;
scene.add(dirLight);

const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.45);
fillLight.position.set(-5, 6, -5);
scene.add(fillLight);

// --- Room ---
const { roomGroup, gridHelper, ceilingGroup, setNotch } = buildRoom();
scene.add(roomGroup);
// Ẩn các lớp phụ trợ (lưới đo, trần nhà) theo yêu cầu
gridHelper.visible = false;
ceilingGroup.visible = false;

// --- Network Cabling Simulation (DrayTek G1241) ---
// Đã ẩn tính năng dây mạng
const networkGroup = buildNetworkCabling();
networkGroup.visible = false;
scene.add(networkGroup);

// --- Nameplates ---
// Đã ẩn tính năng bảng tên
const nameplatesGroup = buildNameplates();
nameplatesGroup.visible = false;
scene.add(nameplatesGroup);

// Phần tường hóp (nhà vệ sinh). Mặc định: tường trái, đoạn cuối gần cửa sổ (-1, -1) khớp với f_03, f_04, IMG_3298.
let notchBounds = setNotch(-1, -1);

// --- State ---
const items = []; // { id, type, mesh, x, z, rotDeg }
let nextId = 1;
let selectedItems = []; // Có thể chọn nhiều đồ vật cùng lúc
let isDragging = false;
let pendingDrag = null; // { anchor, anchorStartX, anchorStartZ, items: [{ item, x, z }], pointerId, startX, startY, offsetX, offsetZ, moved }
let pendingMarquee = null; // { pointerId, startX, startY, startWorldX, startWorldZ, additive, baseSelection, moved }
const DRAG_THRESHOLD_PX = 4;
let isPreviewMode = false;
let currentViewMode = '3d';
let snapEnabled = true;
const pressedKeys = new Set();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const raycaster = new THREE.Raycaster();
raycaster.params.Line.threshold = 0;
const pointer = new THREE.Vector2();

// --- Undo / Redo History ---
const HISTORY_LIMIT = 100;
const history = []; // snapshots: { items: [{ id, type, x, z, rotDeg }], selectedIds: number[] }
let historyIndex = -1;
let lastHistoryCoalesceKey = null;
let lastHistoryTime = 0;
let isApplyingSnapshot = false;

// --- UI Elements ---
const catalogList = document.getElementById('catalog-list');
const inspectorEmpty = document.getElementById('inspector-empty');
const inspectorPreviewNote = document.getElementById('inspector-preview-note');
const inspectorContent = document.getElementById('inspector-content');
const coordsGrid = document.querySelector('.coords-grid');
const hudOverlay = document.getElementById('hud-overlay');
const selName = document.getElementById('sel-name');
const selDims = document.getElementById('sel-dims');
const inpX = document.getElementById('inp-x');
const inpZ = document.getElementById('inp-z');
const inpRot = document.getElementById('inp-rot');
const statCount = document.getElementById('stat-count');
const warningBanner = document.getElementById('warning-banner');
const btnUndo = document.getElementById('btn-undo');
const btnRedo = document.getElementById('btn-redo');
const marqueeBox = document.getElementById('marquee-box');

// --- Populate Catalog ---
FURNITURE_CATALOG.forEach((spec) => {
  const row = document.createElement('div');
  row.className = 'catalog-item';
  row.innerHTML = `
    <div class="catalog-info">
      <strong>${spec.name}</strong>
      <small>${spec.width.toFixed(2)}m × ${spec.depth.toFixed(2)}m</small>
    </div>
    <button class="catalog-add">+ Thêm</button>
  `;
  row.querySelector('.catalog-add').addEventListener('click', () => {
    if (isPreviewMode) setViewMode('2d');
    const created = addFurniture(spec.type, 0, -1.0, 0);
    selectItem(created);
    commitHistory();
  });
  catalogList.appendChild(row);
});

// --- Furniture Management ---
function normalizeRotDeg(rotDeg) {
  return ((rotDeg % 360) + 360) % 360;
}

function createItem(type, x, z, rotDeg = 0, id = nextId++) {
  const mesh = createFurnitureMesh(type);
  const normalizedRot = normalizeRotDeg(rotDeg);
  mesh.position.set(x, 0, z);
  mesh.rotation.y = THREE.MathUtils.degToRad(normalizedRot);
  scene.add(mesh);

  const item = { id, type, mesh, x, z, rotDeg: normalizedRot };
  mesh.userData.itemId = item.id;
  if (item.id >= nextId) nextId = item.id + 1;
  items.push(item);
  return item;
}

function addFurniture(type, x = 0, z = 0, rotDeg = 0) {
  const item = createItem(type, x, z, rotDeg);
  updateStatsAndCollisions();
  return item;
}

function disposeObject(root) {
  root.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        for (const key in mat) {
          const value = mat[key];
          if (value && value.isTexture) value.dispose();
        }
        mat.dispose();
      });
    }
  });
}

function removeItem(item) {
  if (!item) return;
  scene.remove(item.mesh);
  disposeObject(item.mesh);
  const idx = items.indexOf(item);
  if (idx !== -1) items.splice(idx, 1);
  if (selectedItems.includes(item)) {
    setSelection(selectedItems.filter((it) => it !== item));
  }
  updateStatsAndCollisions();
}

function clearAllItems() {
  while (items.length > 0) {
    const it = items.pop();
    scene.remove(it.mesh);
    disposeObject(it.mesh);
  }
  selectedItems = [];
  updateInspectorSelection();
  updateStatsAndCollisions();
}

// --- Undo / Redo History ---
function snapshotState() {
  return {
    items: items.map(({ id, type, x, z, rotDeg }) => ({
      id,
      type,
      x: Number(x.toFixed(4)),
      z: Number(z.toFixed(4)),
      rotDeg: Number(rotDeg.toFixed(4)),
    })),
    selectedIds: selectedItems.map((it) => it.id),
  };
}

function updateHistoryButtons() {
  const editMode = !isPreviewMode;
  if (btnUndo) btnUndo.disabled = !editMode || historyIndex <= 0;
  if (btnRedo) btnRedo.disabled = !editMode || historyIndex < 0 || historyIndex >= history.length - 1;
}

function resetHistory() {
  history.length = 0;
  history.push(snapshotState());
  historyIndex = 0;
  lastHistoryCoalesceKey = null;
  lastHistoryTime = 0;
  updateHistoryButtons();
}

function commitHistory({ coalesceKey = null, coalesceMs = 700 } = {}) {
  const snap = snapshotState();
  const snapKey = JSON.stringify(snap);
  const currentKey = historyIndex >= 0 ? JSON.stringify(history[historyIndex]) : null;
  if (snapKey === currentKey) return false;

  const now = performance.now();
  const canCoalesce =
    coalesceKey !== null &&
    historyIndex > 0 &&
    lastHistoryCoalesceKey === coalesceKey &&
    now - lastHistoryTime <= coalesceMs;

  if (canCoalesce) {
    const prevKey = JSON.stringify(history[historyIndex - 1]);
    if (snapKey === prevKey) {
      // Quay về đúng trạng thái trước đó trong cùng cụm sửa -> bỏ bản ghi trùng
      history.pop();
      historyIndex--;
    } else {
      history[historyIndex] = snap;
    }
  } else {
    history.splice(historyIndex + 1);
    history.push(snap);
    if (history.length > HISTORY_LIMIT) history.shift();
    historyIndex = history.length - 1;
  }

  lastHistoryCoalesceKey = coalesceKey;
  lastHistoryTime = coalesceKey !== null ? now : 0;
  updateHistoryButtons();
  return true;
}

function applySnapshot(snap) {
  isApplyingSnapshot = true;
  clearAllItems();
  snap.items.forEach((entry) => {
    createItem(entry.type, entry.x, entry.z, entry.rotDeg, entry.id);
  });
  let targets = [];
  if (!isPreviewMode && Array.isArray(snap.selectedIds) && snap.selectedIds.length > 0) {
    const idSet = new Set(snap.selectedIds);
    targets = items.filter((it) => idSet.has(it.id));
  }
  updateStatsAndCollisions();
  setSelection(targets);
  if (history[historyIndex]) history[historyIndex].selectedIds = targets.map((it) => it.id);
  isApplyingSnapshot = false;
}

function blurActiveInput() {
  const active = document.activeElement;
  if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) active.blur();
}

function undo() {
  if (isPreviewMode || pendingDrag || historyIndex <= 0) return;
  blurActiveInput();
  historyIndex--;
  applySnapshot(history[historyIndex]);
  lastHistoryCoalesceKey = null;
  lastHistoryTime = 0;
  updateHistoryButtons();
}

function redo() {
  if (isPreviewMode || pendingDrag || historyIndex >= history.length - 1) return;
  blurActiveInput();
  historyIndex++;
  applySnapshot(history[historyIndex]);
  lastHistoryCoalesceKey = null;
  lastHistoryTime = 0;
  updateHistoryButtons();
}

function sanitizeLayoutData(list) {
  if (!Array.isArray(list)) return null;
  const cleaned = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') return null;
    if (!getCatalogItem(entry.type)) return null;
    const x = Number(entry.x);
    const z = Number(entry.z);
    const rotDeg = entry.rotDeg === undefined ? 0 : Number(entry.rotDeg);
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(rotDeg)) return null;
    cleaned.push({ type: entry.type, x, z, rotDeg });
  }
  return cleaned;
}

function loadLayout(list, { resetHistory: shouldResetHistory = false } = {}) {
  clearAllItems();
  list.forEach((entry) => {
    createItem(entry.type, entry.x, entry.z, entry.rotDeg || 0);
  });
  updateStatsAndCollisions();
  if (shouldResetHistory) resetHistory();
  else commitHistory();
}

function isSelected(item) {
  return selectedItems.includes(item);
}

function setSelection(newSelection) {
  const next = [];
  for (const it of newSelection) {
    if (it && items.includes(it) && !next.includes(it)) next.push(it);
  }

  // Ẩn khung highlight của các mục vừa bỏ chọn
  for (const old of selectedItems) {
    if (!next.includes(old)) {
      const box = old.mesh.getObjectByName('highlightBox');
      if (box) box.visible = false;
    }
  }

  selectedItems = next;

  // Đồng bộ lựa chọn hiện tại vào snapshot mới nhất (chọn/bỏ chọn không tạo bước undo riêng).
  // Khi đang xem lại snapshot cũ (sau Undo) thì không sửa selectedIds của lịch sử.
  if (!isApplyingSnapshot && historyIndex >= 0 && historyIndex === history.length - 1 && history[historyIndex]) {
    const snap = history[historyIndex];
    const snapIds = new Set(snap.items.map((it) => it.id));
    if (selectedItems.length === 0) {
      snap.selectedIds = [];
    } else if (selectedItems.every((it) => snapIds.has(it.id))) {
      snap.selectedIds = selectedItems.map((it) => it.id);
    }
  }

  // Hiện khung highlight cho các mục đang chọn
  for (const it of selectedItems) {
    const box = it.mesh.getObjectByName('highlightBox');
    if (box) box.visible = true;
  }

  updateInspectorSelection();
  updateStatsAndCollisions();
}

function selectItem(item) {
  setSelection(item ? [item] : []);
}

function updateInspectorSelection() {
  if (selectedItems.length === 0) {
    inspectorContent.classList.add('hidden');
    if (isPreviewMode) {
      inspectorEmpty.classList.add('hidden');
      inspectorPreviewNote.classList.remove('hidden');
    } else {
      inspectorPreviewNote.classList.add('hidden');
      inspectorEmpty.classList.remove('hidden');
    }
    return;
  }

  inspectorEmpty.classList.add('hidden');
  inspectorPreviewNote.classList.add('hidden');
  inspectorContent.classList.remove('hidden');

  if (selectedItems.length === 1) {
    const item = selectedItems[0];
    const spec = getCatalogItem(item.type);
    selName.textContent = spec.name;
    selDims.textContent = `Rộng ${spec.width.toFixed(2)}m × Sâu ${spec.depth.toFixed(2)}m × Cao ${spec.height.toFixed(2)}m`;
    coordsGrid.classList.remove('hidden');
    syncInspectorInputs();
  } else {
    const counts = new Map();
    selectedItems.forEach((it) => {
      const spec = getCatalogItem(it.type);
      counts.set(spec.name, (counts.get(spec.name) || 0) + 1);
    });
    const summary = Array.from(counts.entries())
      .map(([name, count]) => `${count}× ${name}`)
      .join(' · ');
    selName.textContent = `${selectedItems.length} đồ vật đã chọn`;
    selDims.textContent = `${summary} — Kéo để di chuyển cả nhóm`;
    coordsGrid.classList.add('hidden');
  }
}

function syncInspectorInputs() {
  if (selectedItems.length !== 1) return;
  const item = selectedItems[0];
  inpX.value = item.x.toFixed(2);
  inpZ.value = item.z.toFixed(2);
  inpRot.value = Math.round(item.rotDeg);
}

function applyItemTransform(item, x, z, rotDeg) {
  item.x = x;
  item.z = z;
  item.rotDeg = normalizeRotDeg(rotDeg);
  item.mesh.position.set(item.x, 0, item.z);
  item.mesh.rotation.y = THREE.MathUtils.degToRad(item.rotDeg);
}

function setItemTransform(item, x, z, rotDeg) {
  applyItemTransform(item, x, z, rotDeg);
  if (selectedItems.length === 1 && selectedItems[0] === item) syncInspectorInputs();
  updateStatsAndCollisions();
}

// Cập nhật nhiều đồ vật cùng lúc (kéo nhóm / xoay nhóm / dịch nhóm) rồi tính va chạm 1 lần
function setItemsTransform(entries) {
  entries.forEach(({ item, x, z, rotDeg }) => applyItemTransform(item, x, z, rotDeg));
  if (selectedItems.length === 1) syncInspectorInputs();
  updateStatsAndCollisions();
}

function rotateSelection(deltaDeg, { coalesceKey = null } = {}) {
  if (selectedItems.length === 0) return;
  const entries = selectedItems.map((it) => ({
    item: it,
    x: it.x,
    z: it.z,
    rotDeg: it.rotDeg + deltaDeg,
  }));
  setItemsTransform(entries);
  commitHistory(coalesceKey ? { coalesceKey, coalesceMs: 500 } : {});
}

function nudgeSelection(dx, dz) {
  if (selectedItems.length === 0) return;
  const entries = selectedItems.map((it) => ({
    item: it,
    x: it.x + dx,
    z: it.z + dz,
    rotDeg: it.rotDeg,
  }));
  setItemsTransform(entries);
  const key = `nudge-${selectedItems.map((it) => it.id).join(',')}`;
  commitHistory({ coalesceKey: key, coalesceMs: 600 });
}

function duplicateSelection() {
  if (selectedItems.length === 0) return;
  const dups = selectedItems.map((it) =>
    createItem(it.type, it.x + 0.5, it.z + 0.5, it.rotDeg)
  );
  updateStatsAndCollisions();
  setSelection(dups);
  commitHistory();
}

function deleteSelection() {
  if (selectedItems.length === 0) return;
  const removing = selectedItems.slice();
  const removedIds = removing.map((it) => it.id);
  removing.forEach((item) => {
    scene.remove(item.mesh);
    disposeObject(item.mesh);
    const idx = items.indexOf(item);
    if (idx !== -1) items.splice(idx, 1);
  });
  selectedItems = [];
  updateInspectorSelection();
  // Ghi nhớ nhóm vừa xóa để Hoàn tác khôi phục và chọn lại đúng nhóm đó
  if (historyIndex >= 0 && history[historyIndex]) {
    history[historyIndex].selectedIds = removedIds;
  }
  updateStatsAndCollisions();
  commitHistory();
}

// --- Collision & Boundary Check (2D OBB approximated via AABB of rotated footprint) ---
function getFootprintAABB(item) {
  const spec = getCatalogItem(item.type);
  const rad = THREE.MathUtils.degToRad(item.rotDeg);
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  // Slight 2cm tolerance so touching desks/chairs don't false-alarm
  const hw = (spec.width * cos + spec.depth * sin) / 2 - 0.02;
  const hd = (spec.width * sin + spec.depth * cos) / 2 - 0.02;
  return {
    minX: item.x - hw,
    maxX: item.x + hw,
    minZ: item.z - hd,
    maxZ: item.z + hd,
  };
}

function updateStatsAndCollisions() {
  statCount.textContent = items.length;
  const halfW = ROOM_WIDTH / 2;
  const halfL = ROOM_LENGTH / 2;
  let hasConflict = false;

  const boxes = items.map((it) => ({ item: it, box: getFootprintAABB(it), conflict: false }));

  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    const hitsWc =
      a.box.minX < notchBounds.maxX &&
      a.box.maxX > notchBounds.minX &&
      a.box.minZ < notchBounds.maxZ &&
      a.box.maxZ > notchBounds.minZ;
    if (
      a.box.minX < -halfW ||
      a.box.maxX > halfW ||
      a.box.minZ < -halfL ||
      a.box.maxZ > halfL ||
      hitsWc
    ) {
      a.conflict = true;
      hasConflict = true;
    }
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      const overlapX = a.box.minX < b.box.maxX && a.box.maxX > b.box.minX;
      const overlapZ = a.box.minZ < b.box.maxZ && a.box.maxZ > b.box.minZ;
      if (overlapX && overlapZ) {
        a.conflict = true;
        b.conflict = true;
        hasConflict = true;
      }
    }
  }

  boxes.forEach(({ item, conflict }) => {
    const hl = item.mesh.getObjectByName('highlightBox');
    if (hl) {
      hl.material.color.setHex(conflict ? 0xef4444 : 0x38bdf8);
      if (conflict) hl.visible = true;
      else if (!isSelected(item)) hl.visible = false;
    }
  });

  warningBanner.classList.toggle('hidden', !hasConflict);
}

// --- Pointer Hit Testing & Drag/Drop (2D Edit) ---
function updatePointer(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
}

function getFloorPoint(clientX, clientY, out = new THREE.Vector3()) {
  updatePointer(clientX, clientY);
  raycaster.setFromCamera(pointer, camera);
  return raycaster.ray.intersectPlane(floorPlane, out) ? out : null;
}

function isPointInItemFootprint(item, px, pz) {
  const spec = getCatalogItem(item.type);
  const rad = THREE.MathUtils.degToRad(item.rotDeg);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = px - item.x;
  const dz = pz - item.z;
  // Đưa điểm về hệ tọa độ cục bộ của đồ vật (nghịch đảo phép quay quanh trục Y)
  const localX = dx * cos - dz * sin;
  const localZ = dx * sin + dz * cos;
  return Math.abs(localX) <= spec.width / 2 && Math.abs(localZ) <= spec.depth / 2;
}

function findItemFromObject(obj) {
  let cur = obj;
  while (cur && cur !== scene) {
    if (cur.userData && cur.userData.itemId) {
      return items.find((it) => it.id === cur.userData.itemId) || null;
    }
    cur = cur.parent;
  }
  return null;
}

function isObjectVisibleInScene(obj) {
  let cur = obj;
  while (cur && cur !== scene) {
    if (cur.visible === false) return false;
    cur = cur.parent;
  }
  return true;
}

// Ưu tiên hit-test theo footprint 2D (chữ nhật đã xoay) để chọn đúng đồ vật đang nhìn thấy.
// Tránh bị "dính" đồ vật kế bên do raycast trúng khung highlight ẩn (Line threshold) hoặc phần cao của ghế lân cận.
function hitTestItemAt(clientX, clientY) {
  updatePointer(clientX, clientY);
  raycaster.setFromCamera(pointer, camera);
  const floorPoint = new THREE.Vector3();
  const hasFloor = Boolean(raycaster.ray.intersectPlane(floorPlane, floorPoint));

  if (hasFloor) {
    let best = null;
    let bestArea = Infinity;
    let bestDistSq = Infinity;
    for (const item of items) {
      if (!isPointInItemFootprint(item, floorPoint.x, floorPoint.z)) continue;
      const spec = getCatalogItem(item.type);
      const area = spec.width * spec.depth;
      const dx = item.x - floorPoint.x;
      const dz = item.z - floorPoint.z;
      const distSq = dx * dx + dz * dz;
      if (area < bestArea - 1e-6 || (Math.abs(area - bestArea) <= 1e-6 && distSq < bestDistSq)) {
        best = item;
        bestArea = area;
        bestDistSq = distSq;
      }
    }
    if (best) return { item: best, floorPoint };
  }

  // Fallback: chỉ raycast phần mesh rắn đang hiển thị (bỏ qua highlightBox / helper lines / vật thể ẩn)
  // Đảm bảo ma trận biến đổi mới nhất kể cả khi raycast ngay sau khi tạo/di chuyển đồ vật
  for (const it of items) it.mesh.updateMatrixWorld(true);
  const hits = raycaster.intersectObjects(items.map((it) => it.mesh), true);
  for (const hit of hits) {
    if (!hit.object.isMesh || !isObjectVisibleInScene(hit.object)) continue;
    const item = findItemFromObject(hit.object);
    if (item) return { item, floorPoint: hasFloor ? floorPoint : null };
  }
  return { item: null, floorPoint: hasFloor ? floorPoint : null };
}

function setCanvasCursor(cursor) {
  renderer.domElement.style.cursor = cursor;
}

function capturePointerSafe(pointerId) {
  try {
    renderer.domElement.setPointerCapture(pointerId);
  } catch {
    // ignore if pointer capture is unavailable
  }
}

function releasePointerCaptureSafe(pointerId) {
  try {
    if (renderer.domElement.hasPointerCapture(pointerId)) {
      renderer.domElement.releasePointerCapture(pointerId);
    }
  } catch {
    // ignore
  }
}

function showMarqueeOverlay(startClientX, startClientY, clientX, clientY) {
  if (!marqueeBox) return;
  const rect = renderer.domElement.getBoundingClientRect();
  marqueeBox.style.left = `${Math.min(startClientX, clientX) - rect.left}px`;
  marqueeBox.style.top = `${Math.min(startClientY, clientY) - rect.top}px`;
  marqueeBox.style.width = `${Math.abs(clientX - startClientX)}px`;
  marqueeBox.style.height = `${Math.abs(clientY - startClientY)}px`;
  marqueeBox.classList.remove('hidden');
}

function hideMarqueeOverlay() {
  if (marqueeBox) marqueeBox.classList.add('hidden');
}

// Kiểm tra OBB (footprint đã xoay) của đồ vật có giao với hình chữ nhật kéo chọn hay không (SAT)
function itemIntersectsRect(item, minX, maxX, minZ, maxZ) {
  const spec = getCatalogItem(item.type);
  const hw = spec.width / 2;
  const hd = spec.depth / 2;
  const rad = THREE.MathUtils.degToRad(item.rotDeg);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const extX = hw * Math.abs(cos) + hd * Math.abs(sin);
  const extZ = hw * Math.abs(sin) + hd * Math.abs(cos);
  if (item.x + extX < minX || item.x - extX > maxX || item.z + extZ < minZ || item.z - extZ > maxZ) {
    return false;
  }

  const rectCx = (minX + maxX) / 2;
  const rectCz = (minZ + maxZ) / 2;
  const rectHx = (maxX - minX) / 2;
  const rectHz = (maxZ - minZ) / 2;
  const dx = rectCx - item.x;
  const dz = rectCz - item.z;

  // Trục cục bộ X của đồ vật: (cos, -sin)
  const distU = Math.abs(dx * cos - dz * sin);
  const rectExtU = rectHx * Math.abs(cos) + rectHz * Math.abs(sin);
  if (distU > hw + rectExtU) return false;

  // Trục cục bộ Z của đồ vật: (sin, cos)
  const distV = Math.abs(dx * sin + dz * cos);
  const rectExtV = rectHx * Math.abs(sin) + rectHz * Math.abs(cos);
  if (distV > hd + rectExtV) return false;

  return true;
}

function startItemDrag(e, hit) {
  pendingMarquee = null;
  hideMarqueeOverlay();
  pendingDrag = {
    anchor: hit.item,
    anchorStartX: hit.item.x,
    anchorStartZ: hit.item.z,
    items: selectedItems.map((it) => ({ item: it, x: it.x, z: it.z })),
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    offsetX: hit.item.x - hit.floorPoint.x,
    offsetZ: hit.item.z - hit.floorPoint.z,
    moved: false,
  };
  isDragging = false;
  controls.enabled = false;
  setCanvasCursor('grabbing');
  capturePointerSafe(e.pointerId);
  e.preventDefault();
}

function startMarquee(e) {
  const fp = getFloorPoint(e.clientX, e.clientY);
  if (!fp) return;
  const additive = e.shiftKey || e.metaKey || e.ctrlKey;
  pendingMarquee = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    startWorldX: fp.x,
    startWorldZ: fp.z,
    additive,
    baseSelection: additive ? selectedItems.slice() : [],
    moved: false,
  };
  if (!additive) setSelection([]);
  pendingDrag = null;
  isDragging = false;
  controls.enabled = false;
  setCanvasCursor('crosshair');
  capturePointerSafe(e.pointerId);
  e.preventDefault();
}

// Dùng capture trên window để chạy trước OrbitControls: thao tác chọn/kéo trên canvas sẽ không pan camera
function onPointerDownCapture(e) {
  if (e.target !== renderer.domElement) return;
  // Bỏ focus ô nhập liệu để phím tắt (R, Delete, mũi tên...) hoạt động ngay sau khi click canvas
  blurActiveInput();
  if (isPreviewMode || e.button !== 0) return;

  const additive = e.shiftKey || e.metaKey || e.ctrlKey;
  const hit = hitTestItemAt(e.clientX, e.clientY);

  if (hit.item && hit.floorPoint) {
    if (additive) {
      // Shift/Ctrl/⌘ + Click: bật/tắt chọn thêm, không bắt đầu kéo
      if (isSelected(hit.item)) {
        setSelection(selectedItems.filter((it) => it !== hit.item));
      } else {
        setSelection([...selectedItems, hit.item]);
      }
      e.preventDefault();
      return;
    }
    if (!isSelected(hit.item)) setSelection([hit.item]);
    startItemDrag(e, hit);
    return;
  }

  // Bấm/kéo trên nền trống: quét chọn nhiều (marquee)
  startMarquee(e);
}
window.addEventListener('pointerdown', onPointerDownCapture, true);

window.addEventListener('pointermove', (e) => {
  if (isPreviewMode) return;

  if (pendingDrag) {
    if (e.pointerId !== pendingDrag.pointerId) return;
    if (!pendingDrag.moved) {
      const dx = e.clientX - pendingDrag.startX;
      const dy = e.clientY - pendingDrag.startY;
      if (dx * dx + dy * dy <= DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) return;
      pendingDrag.moved = true;
      isDragging = true;
    }
    const fp = getFloorPoint(e.clientX, e.clientY);
    if (!fp) return;
    let ax = fp.x + pendingDrag.offsetX;
    let az = fp.z + pendingDrag.offsetZ;
    if (snapEnabled) {
      ax = Math.round(ax * 10) / 10;
      az = Math.round(az * 10) / 10;
    }
    if (Object.is(ax, -0)) ax = 0;
    if (Object.is(az, -0)) az = 0;
    const deltaX = ax - pendingDrag.anchorStartX;
    const deltaZ = az - pendingDrag.anchorStartZ;
    const entries = pendingDrag.items.map(({ item, x, z }) => ({
      item,
      x: x + deltaX,
      z: z + deltaZ,
      rotDeg: item.rotDeg,
    }));
    setItemsTransform(entries);
    return;
  }

  if (pendingMarquee) {
    if (e.pointerId !== pendingMarquee.pointerId) return;
    if (!pendingMarquee.moved) {
      const dx = e.clientX - pendingMarquee.startX;
      const dy = e.clientY - pendingMarquee.startY;
      if (dx * dx + dy * dy <= DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) return;
      pendingMarquee.moved = true;
    }
    const fp = getFloorPoint(e.clientX, e.clientY);
    if (!fp) return;
    showMarqueeOverlay(pendingMarquee.startX, pendingMarquee.startY, e.clientX, e.clientY);
    const minX = Math.min(pendingMarquee.startWorldX, fp.x);
    const maxX = Math.max(pendingMarquee.startWorldX, fp.x);
    const minZ = Math.min(pendingMarquee.startWorldZ, fp.z);
    const maxZ = Math.max(pendingMarquee.startWorldZ, fp.z);
    const hits = items.filter((it) => itemIntersectsRect(it, minX, maxX, minZ, maxZ));
    const next = pendingMarquee.additive
      ? [
          ...pendingMarquee.baseSelection,
          ...hits.filter((it) => !pendingMarquee.baseSelection.includes(it)),
        ]
      : hits;
    setSelection(next);
    return;
  }

  // Hover: đổi con trỏ khi chỉ vào đồ vật có thể kéo
  if (e.target === renderer.domElement && e.buttons === 0) {
    const hit = hitTestItemAt(e.clientX, e.clientY);
    setCanvasCursor(hit.item ? 'grab' : 'default');
  }
});

function finishDrag(e) {
  if (!pendingDrag) return;
  if (e && e.pointerId !== undefined && e.pointerId !== pendingDrag.pointerId) return;
  const { moved, pointerId } = pendingDrag;
  pendingDrag = null;
  isDragging = false;
  if (!isPreviewMode) controls.enabled = true;
  releasePointerCaptureSafe(pointerId);
  hideMarqueeOverlay();
  setCanvasCursor('default');
  if (moved) commitHistory();
}

function finishMarquee(e) {
  if (!pendingMarquee) return;
  if (e && e.pointerId !== undefined && e.pointerId !== pendingMarquee.pointerId) return;
  const { pointerId } = pendingMarquee;
  pendingMarquee = null;
  if (!isPreviewMode) controls.enabled = true;
  releasePointerCaptureSafe(pointerId);
  hideMarqueeOverlay();
  setCanvasCursor('default');
}

window.addEventListener('pointerup', (e) => {
  finishDrag(e);
  finishMarquee(e);
});
window.addEventListener('pointercancel', (e) => {
  finishDrag(e);
  finishMarquee(e);
});

// --- Inspector & Toolbar Bindings ---
inpX.addEventListener('input', () => {
  if (selectedItems.length !== 1) return;
  const item = selectedItems[0];
  const val = parseFloat(inpX.value);
  if (!Number.isNaN(val)) {
    setItemTransform(item, val, item.z, item.rotDeg);
    commitHistory({ coalesceKey: `inspect-x-${item.id}`, coalesceMs: 900 });
  }
});
inpZ.addEventListener('input', () => {
  if (selectedItems.length !== 1) return;
  const item = selectedItems[0];
  const val = parseFloat(inpZ.value);
  if (!Number.isNaN(val)) {
    setItemTransform(item, item.x, val, item.rotDeg);
    commitHistory({ coalesceKey: `inspect-z-${item.id}`, coalesceMs: 900 });
  }
});
inpRot.addEventListener('input', () => {
  if (selectedItems.length !== 1) return;
  const item = selectedItems[0];
  const val = parseFloat(inpRot.value);
  if (!Number.isNaN(val)) {
    setItemTransform(item, item.x, item.z, val);
    commitHistory({ coalesceKey: `inspect-rot-${item.id}`, coalesceMs: 900 });
  }
});

document.getElementById('btn-rot-left').addEventListener('click', () => rotateSelection(-90));
document.getElementById('btn-rot-right').addEventListener('click', () => rotateSelection(90));
document.getElementById('btn-duplicate').addEventListener('click', duplicateSelection);
document.getElementById('btn-delete').addEventListener('click', deleteSelection);
document.getElementById('btn-deselect').addEventListener('click', () => selectItem(null));

btnUndo.addEventListener('click', undo);
btnRedo.addEventListener('click', redo);

// View & Preview modes: 2D = Chỉnh sửa, 3D = chỉ Preview (Bay)
const btnView3d = document.getElementById('btn-view-3d');
const btnView2d = document.getElementById('btn-view-2d');

function setViewMode(mode) {
  currentViewMode = mode;
  btnView2d.classList.toggle('active', mode === '2d');
  btnView3d.classList.toggle('active', mode === '3d');
  pendingDrag = null;
  pendingMarquee = null;
  hideMarqueeOverlay();
  isDragging = false;

  if (mode === '3d') {
    isPreviewMode = true;
    controls.enabled = true;
    controls.enableRotate = true;
    controls.screenSpacePanning = false;
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    controls.minDistance = 0.2;
    controls.maxDistance = 28;
    controls.maxPolarAngle = Math.PI - 0.05;
    selectItem(null);
    if (camera.position.y > 12) {
      camera.position.set(5.5, 7.8, 8.5);
      controls.target.set(0, 0.4, 0);
    }
    controls.update();
    setCanvasCursor('default');
    hudOverlay.innerHTML =
      '<div><b>3D Preview (Bay)</b>: Không chọn đồ vật · <b>Kéo chuột trái</b> xoay góc nhìn · <b>Chuột phải</b> dịch ngang · <b>Cuộn</b> tiến/lùi</div>' +
      '<div>Phím bay: <b>W A S D</b> hoặc <b>Mũi tên</b> để bay · <b>E / Q</b> lên / xuống · <b>Esc</b> về 2D</div>';
    updateHistoryButtons();
    return;
  }

  // 2D Edit mode (khóa xoay góc nhìn để kéo/chỉnh sửa chuẩn trên mặt bằng)
  isPreviewMode = false;
  pressedKeys.clear();
  controls.enabled = true;
  controls.enableRotate = false;
  controls.screenSpacePanning = true;
  controls.mouseButtons = { LEFT: null, MIDDLE: THREE.MOUSE.PAN, RIGHT: THREE.MOUSE.PAN };
  controls.minDistance = 4.0;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI / 2 - 0.02;
  setSelection(selectedItems);
  camera.position.set(0, 19.5, 0.01);
  controls.target.set(0, 0, 0);
  controls.update();
  setCanvasCursor('default');
  hudOverlay.innerHTML =
    '<div><b>Mặt bằng 2D (Chỉnh sửa)</b>: <b>Kéo đồ vật</b> di chuyển (kéo cả nhóm nếu chọn nhiều) · <b>Kéo nền trống</b> quét chọn nhiều · <b>Shift/Ctrl/⌘+Click</b> chọn thêm · <b>Chuột phải/giữa</b> dịch khung nhìn · <b>Cuộn</b> zoom</div>' +
    '<div>Phím tắt: <b>R</b> xoay 90° · <b>Mũi tên</b> dịch 5cm · <b>Del</b> xóa · <b>Ctrl/⌘+Z</b> hoàn tác · <b>Ctrl/⌘+Shift+Z</b> làm lại · <b>Esc</b> bỏ chọn</div>';
  updateHistoryButtons();
}

btnView2d.addEventListener('click', () => setViewMode('2d'));
btnView3d.addEventListener('click', () => setViewMode('3d'));

document.getElementById('chk-snap').addEventListener('change', (e) => {
  snapEnabled = e.target.checked;
});

// Chuyển đổi bố cục (Hiện trạng / 3 dãy song song Mặt A)
document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const key = btn.dataset.preset;
    if (LAYOUT_PRESETS[key]) loadLayout(LAYOUT_PRESETS[key]);
  });
});

// Export / Import JSON
document.getElementById('btn-export').addEventListener('click', () => {
  const data = items.map(({ type, x, z, rotDeg }) => ({
    type,
    x: Number(x.toFixed(2)),
    z: Number(z.toFixed(2)),
    rotDeg: Math.round(rotDeg),
  }));
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'office-layout-3d.json';
  a.click();
});

const fileImport = document.getElementById('file-import');
document.getElementById('btn-import').addEventListener('click', () => fileImport.click());
fileImport.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const cleanLayout = sanitizeLayoutData(parsed);
      if (!cleanLayout) throw new Error('Invalid layout');
      loadLayout(cleanLayout);
    } catch {
      alert('File JSON không hợp lệ.');
    }
  };
  reader.readAsText(file);
  fileImport.value = '';
});

// Keyboard shortcuts & Preview fly keys
window.addEventListener('keydown', (e) => {
  const isMod = (e.metaKey || e.ctrlKey) && !e.altKey;
  if (isMod) {
    const key = e.key.toLowerCase();
    if (key === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (key === 'y') {
      e.preventDefault();
      redo();
      return;
    }
  }

  if (document.activeElement.tagName === 'INPUT') return;

  if (isPreviewMode) {
    const code = e.code;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'].includes(code)) {
      pressedKeys.add(code);
      e.preventDefault();
    } else if (e.key === 'Escape') {
      setViewMode('2d');
    }
    return;
  }

  if (selectedItems.length === 0) return;
  if (e.key === 'r' || e.key === 'R') {
    const key = `rotate-${selectedItems.map((it) => it.id).join(',')}`;
    rotateSelection(90, { coalesceKey: key });
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    deleteSelection();
  } else if (e.key === 'Escape') {
    selectItem(null);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    nudgeSelection(0, -0.05);
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    nudgeSelection(0, 0.05);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    nudgeSelection(-0.05, 0);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    nudgeSelection(0.05, 0);
  }
});

window.addEventListener('keyup', (e) => {
  pressedKeys.delete(e.code);
});
window.addEventListener('blur', () => {
  pressedKeys.clear();
  finishDrag();
  finishMarquee();
});

// --- Resize & Render Loop ---
function handleResize() {
  const wrap = renderer.domElement.parentElement;
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', handleResize);
handleResize();

// Initial load (mở mặc định ở Mặt bằng 2D để chỉnh sửa)
loadLayout(LAYOUT_PRESETS.current, { resetHistory: true });
setViewMode('2d');

const clock = new THREE.Clock();
const flyForward = new THREE.Vector3();
const flyRight = new THREE.Vector3();
const flyDelta = new THREE.Vector3();
const worldUp = new THREE.Vector3(0, 1, 0);

function updatePreviewFly(dt) {
  if (!isPreviewMode || pressedKeys.size === 0) return;

  const speed = 4.0 * dt;
  camera.getWorldDirection(flyForward);
  flyForward.normalize();
  flyRight.crossVectors(flyForward, worldUp).normalize();
  flyDelta.set(0, 0, 0);

  if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) flyDelta.addScaledVector(flyForward, speed);
  if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) flyDelta.addScaledVector(flyForward, -speed);
  if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) flyDelta.addScaledVector(flyRight, speed);
  if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) flyDelta.addScaledVector(flyRight, -speed);
  if (pressedKeys.has('KeyE') || pressedKeys.has('Space')) flyDelta.y += speed;
  if (pressedKeys.has('KeyQ') || pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight')) flyDelta.y -= speed;

  if (camera.position.y + flyDelta.y < 0.25) {
    flyDelta.y = 0.25 - camera.position.y;
  }

  camera.position.add(flyDelta);
  controls.target.add(flyDelta);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);
  updatePreviewFly(dt);
  controls.update();
  renderer.render(scene, camera);
}
animate();
