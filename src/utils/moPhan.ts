// Lệnh 024 (anh Hán 15/12): Mộ phần chỉ cần tối đa 2 ảnh, mỗi ảnh một nhãn
// riêng: "Ảnh mộ" và "Ảnh bia mộ", kèm link Google Maps. Nhãn lưu ở cột
// caption của member_media (không cần SQL mới). Ảnh cũ (gói 013 cho tối đa 3
// ảnh, chú thích tự do) được xếp vào ô còn trống theo thứ tự tải; ảnh dư
// hiện riêng để Admin gỡ.
import type { MemberMedia } from '../types/genealogy';

export type GraveSlotKey = 'mo' | 'bia';

export const GRAVE_SLOTS: ReadonlyArray<{ key: GraveSlotKey; label: string; goiY: string }> = [
  { key: 'mo', label: 'Ảnh mộ', goiY: 'Chụp cả ngôi mộ và lối đi vào.' },
  { key: 'bia', label: 'Ảnh bia mộ', goiY: 'Chụp thẳng, rõ chữ trên bia.' },
];

export const MAX_GRAVE_PHOTOS = GRAVE_SLOTS.length;

export function graveSlotLabel(key: GraveSlotKey): string {
  return GRAVE_SLOTS.find((s) => s.key === key)?.label ?? '';
}

function bo_dau(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/** Nhãn của một chú thích: "Ảnh bia mộ"/có chữ "bia" → bia; "Ảnh mộ" → mộ. */
export function slotFromCaption(caption: string): GraveSlotKey | null {
  const c = bo_dau(caption || '');
  if (!c) return null;
  if (/\bbia\b/.test(c)) return 'bia';
  if (c === 'anh mo') return 'mo';
  return null;
}

export interface GraveSlotsResult {
  slots: Record<GraveSlotKey, MemberMedia | null>;
  /** Ảnh vượt quá 2 ô (dữ liệu cũ). Chỉ Admin thấy nút gỡ. */
  extra: MemberMedia[];
}

/**
 * Lệnh 027: thêm/cập nhật ảnh vào danh sách theo id, không bao giờ để 2 bản
 * cùng id. Trước đây sau khi tải, app thêm ảnh vào danh sách, đồng thời kênh
 * cập nhật trực tiếp (realtime) của Supabase cũng thêm đúng ảnh đó, nên một
 * ảnh nằm 2 lần và ô "Ảnh bia mộ" còn trống nhận luôn bản thứ hai.
 */
export function upsertMediaById(prev: MemberMedia[], items: MemberMedia[]): MemberMedia[] {
  const next = prev.slice();
  for (const it of items) {
    const idx = next.findIndex((x) => x.id === it.id);
    if (idx === -1) next.push(it);
    else next[idx] = it;
  }
  return next;
}

/** Bỏ bản trùng: cùng id, hoặc cùng đường dẫn ảnh (khác chữ ký tạm sau dấu ?). */
function uniquePhotos(photos: MemberMedia[]): MemberMedia[] {
  const seenId = new Set<string>();
  const seenUrl = new Set<string>();
  const out: MemberMedia[] = [];
  for (const p of photos) {
    const u = String(p.url ?? '').split('?')[0];
    if (seenId.has(p.id) || (u && seenUrl.has(u))) continue;
    seenId.add(p.id);
    if (u) seenUrl.add(u);
    out.push(p);
  }
  return out;
}

/** Xếp ảnh mộ vào 2 ô: theo nhãn trước, rồi ảnh không nhãn vào ô trống theo thứ tự tải.
 *  Lệnh 027: ảnh ĐÃ CÓ nhãn chỉ vào đúng ô của nhãn đó, không nhảy sang ô kia.
 *  Lệnh 028: cùng nhãn có nhiều ảnh thì ảnh MỚI NHẤT nằm trong ô (đó là ảnh
 *  vừa thay); ảnh cũ hơn là ảnh dư cho Admin gỡ. Một ảnh không bao giờ ở 2 ô. */
export function assignGraveSlots(photos: MemberMedia[]): GraveSlotsResult {
  const sorted = uniquePhotos(photos).sort((a, b) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')));
  const slots: Record<GraveSlotKey, MemberMedia | null> = { mo: null, bia: null };
  const rest: MemberMedia[] = [];
  const extra: MemberMedia[] = [];
  // Ảnh có nhãn: duyệt từ mới đến cũ, ảnh mới nhất của mỗi nhãn giữ ô.
  for (const p of sorted.slice().reverse()) {
    const k = slotFromCaption(p.caption ?? '');
    if (!k) continue;
    if (!slots[k]) slots[k] = p;
    else extra.push(p); // ảnh cũ đã được thay, hoặc trùng nhãn
  }
  for (const p of sorted) {
    if (!slotFromCaption(p.caption ?? '')) rest.push(p);
  }
  for (const p of rest) {
    const free = GRAVE_SLOTS.find((s) => !slots[s.key]);
    if (free) slots[free.key] = p;
    else extra.push(p);
  }
  extra.sort((a, b) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')));
  return { slots, extra };
}

/** Số ảnh mộ thật của một người (đã bỏ bản trùng). Máy chủ cho tối đa 3. */
export function graveRealCount(photos: MemberMedia[]): number {
  return uniquePhotos(photos).length;
}

/** Máy chủ (RPC add_grave_photo, gói 013) chặn khi một người đã có 3 ảnh mộ. */
export const SERVER_MAX_GRAVE_ROWS = 3;

/** Lệnh 031: ảnh đang chờ Admin duyệt xóa (thành viên đã bấm xóa). */
export function isChoXoa(p: MemberMedia | null | undefined): boolean {
  return Boolean(p && String(p.xoa_de_xuat_boi ?? '').trim());
}

/** Lệnh 031: các ảnh mộ / ảnh đại diện đang chờ Admin duyệt xóa, cũ trước. */
export function anhChoXoa(media: MemberMedia[]): MemberMedia[] {
  return media
    .filter((m) => (m.kind === 'mo' || m.kind === 'avatar') && isChoXoa(m))
    .sort((a, b) => String(a.xoa_de_xuat_luc ?? '').localeCompare(String(b.xoa_de_xuat_luc ?? '')));
}

export const CHO_XOA_THONG_BAO = 'Ảnh này đang chờ Admin duyệt xóa. Duyệt xong ô trống thì mới tải ảnh mới được.';

/** Lỗi nếu không thêm được ảnh vào ô này.
 *  Lệnh 028: `replace` = bấm "Thay ảnh" trên ô đã có ảnh.
 *  Lệnh 031: thay ảnh không cần duyệt — ảnh cũ ra khỏi ô ngay (cả Thành viên),
 *  nên không còn chặn theo số ảnh khi thay. Ảnh đang chờ duyệt xóa thì không thay. */
export function graveSlotProblem(photos: MemberMedia[], key: GraveSlotKey, replace = false): string {
  const { slots } = assignGraveSlots(photos);
  if (isChoXoa(slots[key])) return CHO_XOA_THONG_BAO;
  if (replace) return '';
  if (slots[key]) return `Đã có ${graveSlotLabel(key).toLowerCase()}. Bấm "Thay ảnh" để thay.`;
  // Lệnh 028: ô còn trống thì chỉ chặn khi máy chủ không nhận thêm (đã 3 ảnh thật,
  // tính cả ảnh cũ đã được thay). Trước đây ảnh dư làm khóa luôn ô bia còn trống.
  if (graveRealCount(photos) >= SERVER_MAX_GRAVE_ROWS) {
    return 'Mỗi người tối đa 2 ảnh mộ (Ảnh mộ và Ảnh bia mộ). Nhờ Admin gỡ bớt ảnh cũ.';
  }
  return '';
}

export interface MapCoords {
  lat: number;
  lng: number;
}

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}

/** Tạo link Google Maps từ tọa độ GPS. */
export function buildGoogleMapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/** Tạo link Google Maps chế độ dẫn đường trực tiếp tới vị trí mộ phần. */
export function buildGoogleMapsDirectionsLink(linkOrCoords: string): string {
  const coords = parseMapCoords(linkOrCoords);
  if (coords) {
    return `https://www.google.com/maps/dir/?api=1&destination=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}&travelmode=driving`;
  }
  return String(linkOrCoords ?? '').trim();
}

/** Định dạng tọa độ gọn để hiển thị/sao chép. */
export function formatMapCoords(coords: MapCoords): string {
  return `${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`;
}

/**
 * Tách tọa độ (lat, lng) từ chuỗi tọa độ thuần ("21.0285, 105.8048")
 * hoặc link Google Maps (?q=lat,lng, /@lat,lng, !3dlat!4dlng, ?ll=lat,lng).
 */
export function parseMapCoords(value: string): MapCoords | null {
  const s = String(value ?? '').trim();
  if (!s) return null;

  const patterns: RegExp[] = [
    /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/,
    /[?&](?:q|ll|query)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
  ];

  for (const re of patterns) {
    const m = s.match(re);
    if (!m) continue;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }
  return null;
}

/** Lấy tọa độ GPS hiện tại từ trình duyệt/điện thoại. */
export function getCurrentGpsPosition(): Promise<MapCoords> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Trình duyệt không hỗ trợ định vị GPS.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        if (!isValidLatLng(lat, lng)) {
          reject(new Error('Tọa độ GPS nhận được không hợp lệ.'));
          return;
        }
        resolve({ lat, lng });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Bạn đã từ chối quyền truy cập vị trí. Hãy cấp quyền định vị cho trình duyệt rồi thử lại.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Hết thời gian chờ lấy tín hiệu GPS. Vui lòng thử lại ở nơi thoáng hơn.'));
        } else {
          reject(new Error('Không lấy được vị trí GPS hiện tại. Hãy kiểm tra dịch vụ định vị trên thiết bị.'));
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  });
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number {
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  return den ? num / den : 0;
}

function dmsToDecimal(d: number, m: number, s: number, ref: string): number {
  const val = d + m / 60 + s / 3600;
  return ref === 'S' || ref === 'W' ? -val : val;
}

/**
 * Đọc tọa độ GPS từ EXIF của file ảnh JPEG (nếu ảnh chụp có lưu vị trí).
 * Trả về null nếu không phải JPEG hoặc ảnh không có dữ liệu GPS.
 */
export async function extractExifGpsFromFile(file: File): Promise<MapCoords | null> {
  try {
    const slice = file.slice(0, 131072);
    const buf = await slice.arrayBuffer();
    const view = new DataView(buf);
    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) return null;

    let offset = 2;
    while (offset + 4 <= view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffe1) {
        // APP1
        const len = view.getUint16(offset, false);
        const exifHeader =
          offset + 8 <= view.byteLength &&
          view.getUint32(offset + 2, false) === 0x45786966 && // "Exif"
          view.getUint16(offset + 6, false) === 0x0000;
        if (!exifHeader) {
          offset += len;
          continue;
        }
        const tiffStart = offset + 8;
        if (tiffStart + 8 > view.byteLength) return null;
        const endianMark = view.getUint16(tiffStart, false);
        const le = endianMark === 0x4949; // "II"
        if (!le && endianMark !== 0x4d4d) return null;
        const ifd0Offset = view.getUint32(tiffStart + 4, le);
        const ifd0Pos = tiffStart + ifd0Offset;
        if (ifd0Pos + 2 > view.byteLength) return null;

        const entries = view.getUint16(ifd0Pos, le);
        let gpsIfdOffset = 0;
        for (let i = 0; i < entries; i++) {
          const entryPos = ifd0Pos + 2 + i * 12;
          if (entryPos + 12 > view.byteLength) break;
          if (view.getUint16(entryPos, le) === 0x8825) {
            gpsIfdOffset = view.getUint32(entryPos + 8, le);
            break;
          }
        }
        if (!gpsIfdOffset) return null;

        const gpsPos = tiffStart + gpsIfdOffset;
        if (gpsPos + 2 > view.byteLength) return null;
        const gpsEntries = view.getUint16(gpsPos, le);

        let latRef = 'N';
        let lngRef = 'E';
        let latVals: [number, number, number] | null = null;
        let lngVals: [number, number, number] | null = null;

        for (let i = 0; i < gpsEntries; i++) {
          const entryPos = gpsPos + 2 + i * 12;
          if (entryPos + 12 > view.byteLength) break;
          const tag = view.getUint16(entryPos, le);
          const count = view.getUint32(entryPos + 4, le);
          const valOffset = view.getUint32(entryPos + 8, le);

          if (tag === 1 && count >= 1) {
            latRef = String.fromCharCode(view.getUint8(entryPos + 8));
          } else if (tag === 3 && count >= 1) {
            lngRef = String.fromCharCode(view.getUint8(entryPos + 8));
          } else if ((tag === 2 || tag === 4) && count === 3) {
            const dataPos = tiffStart + valOffset;
            if (dataPos + 24 <= view.byteLength) {
              const vals: [number, number, number] = [
                readRational(view, dataPos, le),
                readRational(view, dataPos + 8, le),
                readRational(view, dataPos + 16, le),
              ];
              if (tag === 2) latVals = vals;
              else lngVals = vals;
            }
          }
        }

        if (!latVals || !lngVals) return null;
        const lat = dmsToDecimal(latVals[0], latVals[1], latVals[2], latRef);
        const lng = dmsToDecimal(lngVals[0], lngVals[1], lngVals[2], lngRef);
        return isValidLatLng(lat, lng) ? { lat, lng } : null;
      }
      if ((marker & 0xff00) !== 0xff00) break;
      if (offset + 2 > view.byteLength) break;
      const segLen = view.getUint16(offset, false);
      if (segLen < 2) break;
      offset += segLen;
    }
  } catch {
    return null;
  }
  return null;
}
