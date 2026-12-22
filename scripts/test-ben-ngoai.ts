import { readFileSync } from 'node:fs';
import { parseMembersCsv } from '../src/utils/csv';
import { computeBenNgoaiIds, isBenNgoai } from '../src/utils/lineage';

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean, extra = '') {
  if (cond) passed += 1;
  else {
    failed += 1;
    console.error(`KHÔNG ĐẠT: ${name} ${extra}`);
  }
}

const members = parseMembersCsv(readFileSync('data/gia-pha-mau.csv', 'utf8'));
const byId = new Map(members.map((m) => [m.id, m]));
const benNgoai = computeBenNgoaiIds(members);

check('Cụ tổ 0101 không phải bên ngoại', !isBenNgoai(byId.get('0101')!, byId));
check('Con gái 1301 (Ngô Thị Ninh) không phải bên ngoại', !isBenNgoai(byId.get('1301')!, byId));
check('Con trai của con gái 1418 (Lê Đức Duy) là bên ngoại', isBenNgoai(byId.get('1418')!, byId));
check('Con gái của con gái 1419 (Lê Thị Quyên) là bên ngoại', isBenNgoai(byId.get('1419')!, byId));
check('Con của 1403: 1506 (Nguyễn Tuệ Nhi) là bên ngoại', benNgoai.has('1506'));
check('Con của 1403: 1507 (Nguyễn Anh Kiệt) là bên ngoại', benNgoai.has('1507'));
check('Con trai bên nội 1302 (Ngô Tất Thông) không phải bên ngoại', !benNgoai.has('1302'));

console.log(`test-ben-ngoai: ${passed} đạt, ${failed} không đạt`);
if (failed) process.exit(1);
