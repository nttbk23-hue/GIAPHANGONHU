# Migration database

Quy ước: file đánh số liên tục `0001_...`, `0002_...`, chạy theo thứ tự số
tăng dần trong Supabase SQL Editor. Mỗi file chạy lại nhiều lần không lỗi,
không xóa dữ liệu.

| Thứ tự | File | Nội dung |
|---|---|---|
| 0001 | `0001_nhap_lieu.sql` | Biệt danh, nơi an táng, link bản đồ, ảnh mộ |
| 0002 | `0002_xoa_anh.sql` | Đề xuất xóa ảnh chờ Admin duyệt |
| 0003 | `0003_hien_thi_pha_do_file_in.sql` | Cột hiển thị phả đồ/file in |

- **Cài mới:** chỉ chạy `supabase/schema.sql`, không chạy migration.
- **Nâng cấp bản cũ:** sao lưu trước, chạy migration còn thiếu theo thứ tự.
  Không chắc đã chạy file nào thì chạy đủ 0001 → 0002 → 0003.
- Migration mới tiếp theo là `0004_...`; không sửa, không đổi tên file cũ.
