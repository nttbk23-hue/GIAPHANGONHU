import {
  buildGoogleMapsDirectionsLink,
  buildGoogleMapsLink,
  extractExifGpsFromFile,
  formatMapCoords,
  parseMapCoords,
} from '../src/utils/moPhan';

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean, extra = '') {
  if (cond) passed += 1;
  else {
    failed += 1;
    console.error(`KHÔNG ĐẠT: ${name} ${extra}`);
  }
}

// 1. buildGoogleMapsLink & formatMapCoords
const link = buildGoogleMapsLink(21.028511, 105.804817);
check('buildGoogleMapsLink đúng định dạng', link === 'https://www.google.com/maps?q=21.028511,105.804817', link);
const dirLink = buildGoogleMapsDirectionsLink(link);
check('buildGoogleMapsDirectionsLink đúng định dạng', dirLink === 'https://www.google.com/maps/dir/?api=1&destination=21.028511,105.804817&travelmode=driving', dirLink);
check('formatMapCoords đúng định dạng', formatMapCoords({ lat: 21.028511, lng: 105.804817 }) === '21.028511, 105.804817');

// 2. parseMapCoords cho các dạng URL & tọa độ thuần
const p1 = parseMapCoords('21.028511, 105.804817');
check('parse tọa độ thuần', p1 !== null && Math.abs(p1.lat - 21.028511) < 1e-6 && Math.abs(p1.lng - 105.804817) < 1e-6);

const p2 = parseMapCoords('https://www.google.com/maps?q=21.028511,105.804817');
check('parse ?q=lat,lng', p2 !== null && Math.abs(p2.lat - 21.028511) < 1e-6 && Math.abs(p2.lng - 105.804817) < 1e-6);

const p3 = parseMapCoords('https://www.google.com/maps/place/Test/@10.776889,106.700806,17z/data=!3m1!4b1');
check('parse /@lat,lng', p3 !== null && Math.abs(p3.lat - 10.776889) < 1e-6 && Math.abs(p3.lng - 106.700806) < 1e-6);

const p4 = parseMapCoords('https://www.google.com/maps/place/X/data=!3d20.991234!4d105.812345');
check('parse !3d!4d', p4 !== null && Math.abs(p4.lat - 20.991234) < 1e-6 && Math.abs(p4.lng - 105.812345) < 1e-6);

check('tọa độ ngoài phạm vi trả về null', parseMapCoords('95.0, 200.0') === null);
check('link rút gọn không có tọa độ trả về null', parseMapCoords('https://maps.app.goo.gl/abc123') === null);

// 3. extractExifGpsFromFile với ảnh JPEG giả lập có EXIF GPS (21° 1' 42.6" N, 105° 48' 17.3" E)
function createFakeJpegWithExifGps(): File {
  // TIFF little-endian:
  // 0..7: TIFF header (II, 42, IFD0 offset = 8)
  // 8..21: IFD0 (1 entry: tag 0x8825 -> GPS IFD offset = 26)
  // 26..77: GPS IFD (4 entries: LatRef, Lat, LngRef, Lng)
  // 78..125: 6 rationals (lat d/m/s + lng d/m/s)
  const buf = new ArrayBuffer(140);
  const v = new DataView(buf);
  // JPEG SOI + APP1
  v.setUint16(0, 0xffd8, false);
  v.setUint16(2, 0xffe1, false);
  v.setUint16(4, 134, false); // APP1 length
  // "Exif\0\0"
  v.setUint32(6, 0x45786966, false);
  v.setUint16(10, 0x0000, false);

  const tiff = 12;
  // TIFF header: "II", 42, offset 8
  v.setUint16(tiff, 0x4949, false);
  v.setUint16(tiff + 2, 42, true);
  v.setUint32(tiff + 4, 8, true);

  // IFD0 at tiff + 8
  const ifd0 = tiff + 8;
  v.setUint16(ifd0, 1, true);
  v.setUint16(ifd0 + 2, 0x8825, true); // GPSInfoIFDPointer
  v.setUint16(ifd0 + 4, 4, true); // LONG
  v.setUint32(ifd0 + 6, 1, true);
  v.setUint32(ifd0 + 10, 26, true); // GPS IFD offset relative to tiff
  v.setUint32(ifd0 + 14, 0, true);

  // GPS IFD at tiff + 26
  const gps = tiff + 26;
  v.setUint16(gps, 4, true); // 4 entries
  // Entry 0: LatRef ('N')
  v.setUint16(gps + 2, 1, true);
  v.setUint16(gps + 4, 2, true);
  v.setUint32(gps + 6, 2, true);
  v.setUint8(gps + 10, 'N'.charCodeAt(0));
  // Entry 1: Lat (3 rationals at tiff + 80)
  v.setUint16(gps + 14, 2, true);
  v.setUint16(gps + 16, 5, true);
  v.setUint32(gps + 18, 3, true);
  v.setUint32(gps + 22, 80, true);
  // Entry 2: LngRef ('E')
  v.setUint16(gps + 26, 3, true);
  v.setUint16(gps + 28, 2, true);
  v.setUint32(gps + 30, 2, true);
  v.setUint8(gps + 34, 'E'.charCodeAt(0));
  // Entry 3: Lng (3 rationals at tiff + 104)
  v.setUint16(gps + 38, 4, true);
  v.setUint16(gps + 40, 5, true);
  v.setUint32(gps + 42, 3, true);
  v.setUint32(gps + 46, 104, true);

  // Lat = 21 deg, 1 min, 42.6 sec -> 21.0285
  v.setUint32(tiff + 80, 21, true); v.setUint32(tiff + 84, 1, true);
  v.setUint32(tiff + 88, 1, true); v.setUint32(tiff + 92, 1, true);
  v.setUint32(tiff + 96, 426, true); v.setUint32(tiff + 100, 10, true);

  // Lng = 105 deg, 48 min, 17.3 sec -> 105.804806
  v.setUint32(tiff + 104, 105, true); v.setUint32(tiff + 108, 1, true);
  v.setUint32(tiff + 112, 48, true); v.setUint32(tiff + 116, 1, true);
  v.setUint32(tiff + 120, 173, true); v.setUint32(tiff + 124, 10, true);

  return new File([buf], 'mo-phan.jpg', { type: 'image/jpeg' });
}

const exifCoords = await extractExifGpsFromFile(createFakeJpegWithExifGps());
check(
  'extractExifGpsFromFile đọc đúng tọa độ JPEG',
  exifCoords !== null && Math.abs(exifCoords.lat - 21.0285) < 1e-4 && Math.abs(exifCoords.lng - 105.804806) < 1e-4,
  exifCoords ? JSON.stringify(exifCoords) : 'null',
);

const nonJpeg = await extractExifGpsFromFile(new File([new Uint8Array([1, 2, 3, 4])], 'not-jpg.png', { type: 'image/png' }));
check('extractExifGpsFromFile bỏ qua file không phải JPEG', nonJpeg === null);

console.log(`test-mo-phan-gps: ${passed} đạt, ${failed} không đạt`);
if (failed) process.exit(1);
