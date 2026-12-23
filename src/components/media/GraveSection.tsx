// Lệnh 013 bản 2 (mục 4.1): mục "Mộ phần" CHỈ trong phần thông tin chi tiết
// của một người (không hiện trên thẻ cây, không vào bản in). Nơi an táng,
// link Google Maps, 2 ô ảnh có nhãn: Ảnh mộ và Ảnh bia mộ (lệnh 024, trước là
// 3 ảnh tự do). Thành viên tự thêm/thay ảnh (ghi tên người tải); Admin gỡ được ảnh.
// Lệnh 028: ô đã có ảnh có nút "Thay ảnh"; Admin thay thì ảnh cũ tự gỡ, Thành
// viên thay thì ảnh cũ chờ Admin gỡ. Sửa nơi an táng/link: Admin sửa trực tiếp, Thành
// viên gửi đề xuất như các thông tin khác.
// Lệnh 031: nút xóa (thùng rác) ở góc trên phải mỗi ảnh. Thêm, thay ảnh không cần
// duyệt; Thành viên xóa thì thành đề xuất chờ Admin duyệt, trong lúc chờ ô ảnh
// không thay được; duyệt xong ô trống mới tải ảnh mới. Admin xóa thì xóa ngay.
import React, { useRef, useState } from 'react';
import { Camera, Copy, Download, ExternalLink, ImagePlus, Landmark, LocateFixed, MapPin, Navigation, RefreshCw, Trash2, X } from 'lucide-react';
import type { Member, MemberMedia, UserRole } from '../../types/genealogy';
import { safeMapLink } from '../../utils/lineage';
import { HelpButton } from '../modals/Guide';
import {
  assignGraveSlots,
  buildGoogleMapsDirectionsLink,
  buildGoogleMapsLink,
  extractExifGpsFromFile,
  formatMapCoords,
  getCurrentGpsPosition,
  GRAVE_SLOTS,
  isChoXoa,
  parseMapCoords,
  type GraveSlotKey,
  type MapCoords,
} from '../../utils/moPhan';

interface Props {
  member: Member;
  role: UserRole;
  photos: MemberMedia[];
  mediaAvailable: boolean;
  onAddGravePhoto?: (memberId: string, file: File, caption: string, replace?: MemberMedia) => Promise<void>;
  onDeleteMedia?: (item: MemberMedia) => Promise<void>;
  /** Lệnh 031: Admin xóa ngay; Thành viên gửi đề xuất xóa. */
  onXoaAnh?: (item: MemberMedia) => Promise<void>;
  onEditInfo?: () => void;
  onSaveLocation?: (member: Member, linkBanDo: string) => Promise<void>;
  onProposeLocation?: (member: Member, linkBanDo: string) => void;
  showToast?: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export { MAX_GRAVE_PHOTOS } from '../../utils/moPhan';

export const GraveSection: React.FC<Props> = ({
  member,
  role,
  photos,
  mediaAvailable,
  onAddGravePhoto,
  onDeleteMedia,
  onXoaAnh,
  onEditInfo,
  onSaveLocation,
  onProposeLocation,
  showToast,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<GraveSlotKey | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [exifCoords, setExifCoords] = useState<MapCoords | null>(null);
  const [pickSlot, setPickSlot] = useState<GraveSlotKey>('mo');
  // Lệnh 028: ảnh đang được thay (bấm "Thay ảnh" trên ô đã có ảnh).
  const [replacing, setReplacing] = useState<MemberMedia | null>(null);
  const [zoom, setZoom] = useState<MemberMedia | null>(null);
  const link = safeMapLink(member.link_ban_do ?? '');
  const coords = link ? parseMapCoords(link) : null;
  const hasAny = Boolean(member.noi_an_tang || link || photos.length > 0);
  if (member.trang_thai !== 'da_mat' && !hasAny) return null;

  const loggedIn = role === 'admin' || role === 'member';
  const canAdd = loggedIn && mediaAvailable && Boolean(onAddGravePhoto);
  const canPinLocation = (role === 'admin' && Boolean(onSaveLocation)) || (role === 'member' && Boolean(onProposeLocation));
  const { slots, extra } = assignGraveSlots(photos);

  const applyMapLink = async (nextLink: string) => {
    if (role === 'admin' && onSaveLocation) {
      await onSaveLocation(member, nextLink);
      setExifCoords(null);
      showToast?.('Đã lưu định vị mộ phần.', 'success');
    } else if (role === 'member' && onProposeLocation) {
      setExifCoords(null);
      onProposeLocation(member, nextLink);
    }
  };

  const handlePinCurrentGps = async () => {
    setGpsBusy(true);
    try {
      const pos = await getCurrentGpsPosition();
      const mapsLink = buildGoogleMapsLink(pos.lat, pos.lng);
      await applyMapLink(mapsLink);
    } catch (err) {
      showToast?.(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setGpsBusy(false);
    }
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onAddGravePhoto) return;
    const slot = GRAVE_SLOTS.find((x) => x.key === pickSlot)!;
    const old = replacing;
    setReplacing(null);
    setBusy(slot.key);
    try {
      const [foundExif] = await Promise.all([
        extractExifGpsFromFile(file),
        onAddGravePhoto(member.id, file, slot.label, old ?? undefined),
      ]);
      if (foundExif && canPinLocation) {
        setExifCoords(foundExif);
      }
    } catch (err) {
      showToast?.(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(null);
    }
  };

  const removeBtn = (p: MemberMedia, label: string) =>
    role === 'admin' && onDeleteMedia ? (
      <button
        type="button"
        onClick={async () => {
          if (!window.confirm(`Gỡ ${label.toLowerCase()} này?`)) return;
          try {
            await onDeleteMedia(p);
          } catch (err) {
            showToast?.(err instanceof Error ? err.message : String(err), 'error');
          }
        }}
        className="absolute top-1 right-1 p-1.5 rounded-full bg-white/90 text-rose-700 cursor-pointer"
        aria-label={`Gỡ ${label.toLowerCase()}`}
      >
        <Trash2 className="w-4 h-4" />
      </button>
    ) : null;

  // Lệnh 031: nút thùng rác ở góc trên phải ảnh trong ô (Admin và Thành viên).
  const xoaBtn = (p: MemberMedia, label: string) => {
    if (!loggedIn || !onXoaAnh || isChoXoa(p)) return null;
    const ten = label.toLowerCase();
    return (
      <button
        type="button"
        disabled={busy !== null}
        onClick={async () => {
          const ok = window.confirm(
            role === 'admin'
              ? `Xóa ${ten} này? Xóa xong ô trống để tải ảnh khác.`
              : `Gửi đề xuất xóa ${ten} này? Admin duyệt xong ô mới trống để tải ảnh khác. Muốn đổi ảnh thì bấm "Thay ảnh", không cần chờ duyệt.`,
          );
          if (!ok) return;
          try {
            await onXoaAnh(p);
          } catch (err) {
            showToast?.(err instanceof Error ? err.message : String(err), 'error');
          }
        }}
        className="absolute top-1 right-1 w-9 h-9 flex items-center justify-center rounded-full bg-white/95 border border-rose-200 text-rose-700 shadow cursor-pointer disabled:opacity-50"
        aria-label={role === 'admin' ? `Xóa ${ten}` : `Đề xuất xóa ${ten}`}
        title={role === 'admin' ? `Xóa ${ten}` : `Đề xuất xóa ${ten} (chờ Admin duyệt)`}
        data-nut-xoa-anh="true"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    );
  };
  const choXoaBand = (p: MemberMedia) =>
    isChoXoa(p) ? (
      <div className="absolute inset-x-0 bottom-0 rounded-b-lg bg-amber-500/95 text-amber-950 text-xs font-bold px-1.5 py-1 text-center" data-cho-xoa="true">
        Chờ Admin duyệt xóa
        {role === 'admin' ? <span className="block font-semibold">({p.xoa_de_xuat_boi})</span> : null}
      </div>
    ) : null;

  return (
    <section className="rounded-xl border border-stone-200 bg-stone-50 p-3">
      <h3 className="flex items-center gap-1.5 font-bold text-stone-900 mb-2 text-base">
        <Landmark className="w-4 h-4" /> Mộ phần
        <HelpButton topic="mo_phan" />
      </h3>
      <div className="space-y-1.5 text-base">
        <div className="flex gap-2">
          <span className="text-stone-500 shrink-0">Nơi an táng:</span>
          <span className="font-medium text-stone-900 break-words min-w-0">{member.noi_an_tang || '—'}</span>
        </div>
        {link ? (
          <div className="mt-2 p-2.5 rounded-xl border border-emerald-300 bg-emerald-50/80 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-900 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Định vị &amp; Dẫn đường tới mộ phần
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={buildGoogleMapsDirectionsLink(link)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-xs"
              >
                <Navigation className="w-4 h-4" /> Dẫn đường tới mộ phần
              </a>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-emerald-400 bg-white hover:bg-emerald-50 text-emerald-900 font-semibold text-sm"
              >
                <ExternalLink className="w-4 h-4" /> Xem vị trí
              </a>
              {coords ? (
                <button
                  type="button"
                  onClick={async () => {
                    const text = formatMapCoords(coords);
                    try {
                      await navigator.clipboard.writeText(text);
                      showToast?.(`Đã sao chép tọa độ: ${text}`, 'info');
                    } catch {
                      showToast?.(`Tọa độ: ${text}`, 'info');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-xs font-medium text-stone-700 cursor-pointer"
                  title="Sao chép tọa độ GPS"
                >
                  <span>{formatMapCoords(coords)}</span>
                  <Copy className="w-3.5 h-3.5 text-stone-500" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
        {exifCoords && canPinLocation ? (
          <div className="mt-2 p-2.5 rounded-lg border border-emerald-300 bg-emerald-50 text-sm text-emerald-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              Ảnh vừa tải có tọa độ GPS (<b>{formatMapCoords(exifCoords)}</b>).
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={gpsBusy}
                onClick={async () => {
                  setGpsBusy(true);
                  try {
                    await applyMapLink(buildGoogleMapsLink(exifCoords.lat, exifCoords.lng));
                  } catch (err) {
                    showToast?.(err instanceof Error ? err.message : String(err), 'error');
                  } finally {
                    setGpsBusy(false);
                  }
                }}
                className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                Gắn tọa độ này làm vị trí mộ
              </button>
              <button
                type="button"
                onClick={() => setExifCoords(null)}
                className="px-2 py-1 rounded-md border border-emerald-300 bg-white text-emerald-900 cursor-pointer"
              >
                Bỏ qua
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {GRAVE_SLOTS.map((slot) => {
          const p = slots[slot.key];
          return (
            <div key={slot.key} className="min-w-0">
              <div className="text-sm font-bold text-stone-700 mb-1">{slot.label}</div>
              {p ? (
                <div className="relative">
                  <div className="relative">
                    <button type="button" onClick={() => setZoom(p)} className="block w-full cursor-pointer" title="Bấm để xem lớn">
                      <img src={p.url} alt={slot.label} className="w-full aspect-square object-cover rounded-lg border border-stone-300" />
                    </button>
                    {choXoaBand(p)}
                  </div>
                  {xoaBtn(p, slot.label)}
                  {isChoXoa(p) && role === 'admin' && onXoaAnh ? (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Duyệt xóa ${slot.label.toLowerCase()} này?`)) return;
                        try {
                          await onXoaAnh(p);
                        } catch (err) {
                          showToast?.(err instanceof Error ? err.message : String(err), 'error');
                        }
                      }}
                      className="absolute top-1 right-1 px-2 py-1 rounded-full bg-white/95 border border-rose-300 text-rose-800 text-xs font-bold shadow cursor-pointer"
                    >
                      Duyệt xóa
                    </button>
                  ) : null}
                  {canAdd && isChoXoa(p) ? (
                    <div className="mt-1 w-full px-2 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 text-center">
                      Duyệt xóa xong mới tải ảnh mới
                    </div>
                  ) : canAdd ? (
                    <div className="mt-1 grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => {
                          setPickSlot(slot.key);
                          setReplacing(p);
                          cameraRef.current?.click();
                        }}
                        className="inline-flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 disabled:opacity-50 text-xs font-semibold text-red-900 cursor-pointer"
                        title="Chụp ảnh mới bằng camera"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {busy === slot.key ? 'Đang tải…' : 'Chụp mới'}
                      </button>
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => {
                          setPickSlot(slot.key);
                          setReplacing(p);
                          fileRef.current?.click();
                        }}
                        className="inline-flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-50 text-xs font-semibold text-stone-800 cursor-pointer"
                        title="Chọn ảnh từ máy hoặc Google Photos"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Chọn ảnh
                      </button>
                    </div>
                  ) : null}
                  <a
                    href={p.url}
                    download={`${member.ho_ten}-${slot.label}.jpg`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-xs font-medium text-stone-700"
                    title="Tải ảnh về máy để lưu Google Photos"
                  >
                    <Download className="w-3.5 h-3.5" /> Tải ảnh về máy
                  </a>
                </div>
              ) : canAdd ? (
                <div className="w-full rounded-lg border-2 border-dashed border-stone-300 bg-white p-2 flex flex-col gap-1.5 text-center">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => {
                      setPickSlot(slot.key);
                      setReplacing(null);
                      cameraRef.current?.click();
                    }}
                    className="w-full py-2 px-2 rounded-lg bg-red-800 hover:bg-red-900 disabled:opacity-50 text-white flex items-center justify-center gap-1.5 text-sm font-bold cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{busy === slot.key ? 'Đang tải…' : 'Chụp trực tiếp'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => {
                      setPickSlot(slot.key);
                      setReplacing(null);
                      fileRef.current?.click();
                    }}
                    className="w-full py-1.5 px-2 rounded-lg border border-stone-300 bg-stone-50 hover:bg-stone-100 disabled:opacity-50 text-stone-800 flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Chọn ảnh / GG Photos</span>
                  </button>
                  <span className="text-[11px] text-stone-500 leading-tight">{slot.goiY}</span>
                </div>
              ) : (
                <div className="w-full aspect-square rounded-lg border border-stone-200 bg-stone-100 flex items-center justify-center text-sm text-stone-500">
                  Chưa có ảnh
                </div>
              )}
            </div>
          );
        })}
      </div>
      {extra.length > 0 && role === 'admin' ? (
        <div className="mt-2">
          <div className="text-sm text-stone-600 mb-1">Ảnh cũ đã được thay hoặc dư (chỉ Admin thấy), gỡ cho gọn:</div>
          <div className="grid grid-cols-4 gap-2">
            {extra.map((p) => (
              <div key={p.id} className="relative">
                <button type="button" onClick={() => setZoom(p)} className="block w-full cursor-pointer">
                  <img src={p.url} alt="Ảnh mộ cũ" className="w-full aspect-square object-cover rounded-lg border border-stone-300" />
                </button>
                {removeBtn(p, 'Ảnh mộ cũ')}
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {canAdd ? (
        <>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
        </>
      ) : null}

      {loggedIn && !mediaAvailable ? (
        <p className="mt-2 text-xs text-stone-500">
          Chưa kết nối kho ảnh Supabase nên chưa tải được ảnh mộ lên máy chủ.
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {canPinLocation ? (
          <button
            type="button"
            disabled={gpsBusy}
            onClick={handlePinCurrentGps}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-400 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-semibold text-base cursor-pointer disabled:opacity-50"
          >
            <LocateFixed className="w-4 h-4" />
            {gpsBusy ? 'Đang lấy vị trí GPS…' : link ? 'Cập nhật định vị GPS' : 'Gắn định vị GPS hiện tại'}
          </button>
        ) : null}
        {onEditInfo && (role === 'admin' || role === 'member') ? (
          <button
            type="button"
            onClick={onEditInfo}
            className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 font-semibold text-base cursor-pointer"
          >
            {role === 'admin' ? 'Sửa nơi an táng / link Google Maps' : 'Đề xuất nơi an táng / link Google Maps'}
          </button>
        ) : null}
        <a
          href="https://photos.google.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-900 font-semibold text-sm"
          title="Mở Google Photos để sao lưu hoặc lấy ảnh mộ"
        >
          <ExternalLink className="w-4 h-4" /> Mở Google Photos
        </a>
      </div>

      {zoom ? (
        <div className="fixed inset-0 z-[220] bg-black/80 flex items-center justify-center p-3" onClick={() => setZoom(null)}>
          <button type="button" className="absolute top-3 right-3 p-2 rounded-full bg-white/90 cursor-pointer" aria-label="Đóng">
            <X className="w-5 h-5" />
          </button>
          <figure className="max-w-full max-h-full" onClick={(e) => e.stopPropagation()}>
            <img src={zoom.url} alt={zoom.caption || 'Ảnh mộ'} className="max-w-[94vw] max-h-[82vh] object-contain rounded-lg" />
            {zoom.caption ? <figcaption className="text-white text-center mt-2">{zoom.caption}</figcaption> : null}
          </figure>
        </div>
      ) : null}
    </section>
  );
};
