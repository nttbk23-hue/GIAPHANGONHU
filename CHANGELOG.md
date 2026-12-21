# Nhật ký cập nhật

## v1.2.4 — 21/12/2026
- Bảo mật nhắc giỗ: `/api/remind-gio` bắt buộc biến `CRON_SECRET`. Thiếu biến thì link từ chối, không đọc dữ liệu, không gửi email. Phản hồi không còn trả email người nhận.
- Nâng cấp từ v1.2.3: không migration, không đổi dữ liệu. Họ bật nhắc giỗ qua email phải có `CRON_SECRET` trên Vercel (chưa có thì đặt chuỗi ngẫu nhiên dài) rồi Redeploy, nếu không nhắc giỗ sẽ dừng. Họ không dùng nhắc giỗ email không phải làm gì.

## Tài liệu 21/12/2026 (không đổi code, không migration)
- README bước 4: thêm 2 dòng SQL bắt buộc gán vai trò `admin`/`member` và câu kiểm lại; nhắc tích Auto Confirm User. Thiếu bước này thì gõ đúng mật khẩu vẫn báo sai.
- README bước 5–6: thêm biến `VITE_KHUNG_IN_CO_SAN_CHU=1` cho Vercel vì ảnh khung in kèm theo đã có sẵn chữ; thiếu biến thì bản in chữ chồng chữ.
- Họ đã cài v1.0.0–v1.2.3: thêm biến đó trên Vercel rồi Redeploy; không cần chạy SQL.

## v1.2.3 — 19/12/2026
- Màn cover đỏ tươi ánh vàng kim: 100 câu châm ngôn đạo hiếu thư pháp đen đổi mỗi lần mở, tiêu đề 2 dòng như chiếu thư chữ vàng kim viền đen, nút Vào xem gia phả.
- Lịch giỗ đồng bộ điện thoại chọn theo từng người; giỗ sắp tới giữ banner bên trong app.
- Xuất Excel theo chi chọn người đầu chi, xuất tổng đủ người kể cả chi chưa nối; chống file trống.
- Sửa Excel Repairs: thứ tự XML đúng chuẩn Microsoft Excel, mở thẳng sheet dữ liệu.
- Nâng cấp từ v1.2.2: sao lưu trước, không migration mới, deploy lại, dữ liệu/xác nhận/custom giữ nguyên.

## v1.2.2 — 19/12/2026
- Giới tính tự nhảy theo Vai trò và khóa xanh trong Excel/Bảng Excel nhanh: Cụ Tổ/Con trai Nam, Con gái/Vợ/Con dâu Nữ.
- Cột Kiểm tra tự báo trùng thứ tự vợ/con, ID bố/mẹ/chồng sai giới tính/vai trò/đời, khai bố/chồng sau con/vợ, năm mất trước năm sinh, năm tương lai, ngày giỗ âm sai.
- Hướng dẫn khai theo từng nhà chồng → vợ → con; app tự sắp con theo mẹ rồi theo tuổi.
- Dòng trống file mẫu bổ sung công thức Đời tự nhảy.

# Nhật ký cập nhật

## v1.2.1 — 19/12/2026
- Excel chống nhầm theo Vai trò: chọn Cụ Tổ/Vợ/Con trai/Con gái/Con dâu chưa rõ chồng thì ô ID bố/mẹ/chồng không thuộc vai trò tự đỏ và khóa, không bấm chọn/gán được; ô thuộc vai trò mở vàng. Áp dụng file xuất Excel, Bảng Excel nhanh và tab Huong_dan.
- Nâng cấp từ v1.2.0: sao lưu trước, không migration mới, deploy lại, dữ liệu/xác nhận/custom giữ nguyên.

## v1.2.0 — 19/12/2026
- Nối chi đơn giản: đầu chi chưa nối, chọn bố/mẹ, xem trước, hoàn tác, cảnh báo trùng; người xác nhận ngay trong panel nối.
- Nhập Excel mẫu vàng/xanh (Đời bắt đầu nhánh), xuất Excel theo chi/đời và tổng gia phả; màn Xuất nhập file dữ liệu gọn, Excel trên 5MB lưu CSV.
- Xếp con mẹ cả bên trái, mẹ thứ bên phải (online + bản in).
- Màu ô tích hiển thị cam/X → xanh lá/V.
- Chống nhầm quan hệ: vợ/con dâu để trống Bố/Mẹ, con trai/con gái để trống Chồng, Cụ Tổ để trống cả ba; Bảng Excel nhanh khóa trống, công thức Kiểm tra và nhập Excel báo/bỏ qua ô điền nhầm.
- Nâng cấp từ v1.1.0: sao lưu trước, không migration mới, deploy lại, dữ liệu/xác nhận giữ nguyên.

## v1.1.0 — 17/12/2026
- Xếp thứ tự vợ lên/xuống, tự đánh số lại.
- Bỏ tích hiển thị: ẩn cả phả đồ online và bản in, chỉ còn chi tiết quan hệ; danh sách ẩn trong In ấn.
- Tiến độ xác nhận: Hiển thị danh sách Tất cả/Đã/Chưa, XÁC NHẬN một chạm; bỏ Copy link chi.
- Nâng cấp từ v1.0: sao lưu trước, chạy migration còn thiếu theo thứ tự `0001` → `0002` → `0003` trong `supabase/migrations/` (chạy lại không lỗi), deploy lại, dữ liệu/xác nhận giữ nguyên.

## v1.0.0 — 16/12/2026
- Bản chia sẻ đầu tiên: phả đồ online, bản in 120x240, xác nhận họ hàng, Auth Admin/Thành viên.
