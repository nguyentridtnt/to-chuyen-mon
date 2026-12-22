# Hướng dẫn triển khai Web App Tổ Chuyên Môn 360 + Supabase (Miễn phí)

## Bước 1: Tạo cơ sở dữ liệu Supabase (3 phút)
1. Truy cập https://supabase.com → đăng nhập bằng tài khoản GitHub hoặc Google → bấm **New Project** (đặt tên ví dụ `to-chuyen-mon-360`, chọn Region **Singapore**).
2. Khi project khởi tạo xong, vào menu trái **SQL Editor** → bấm **New query**.
3. Mở tệp `supabase/schema.sql` trong gói này, sao chép toàn bộ nội dung dán vào khung SQL Editor rồi bấm **Run** (báo `Success` là xong).
4. (Khuyên dùng cho nội bộ tổ) Vào **Authentication → Providers → Email** → tắt tạm mục **Confirm email** nếu muốn giáo viên đăng ký xong đăng nhập được ngay không cần bấm link xác nhận hộp thư.

## Bước 2: Lấy khóa kết nối dán vào Web App
1. Trên Supabase, vào **Project Settings (biểu tượng bánh răng) → API**.
2. Sao chép 2 giá trị:
   - **Project URL** (dạng `https://xxxx.supabase.co`)
   - **anon public** key (chuỗi bắt đầu bằng `eyJhbGci...`)
3. Mở tệp `js/supabase-config.js`, dán 2 giá trị này vào `url` và `anonKey` rồi lưu lại (làm cách này thì mọi giáo viên mở link web lên là tự kết nối sẵn, không phải tự nhập lại).

## Bước 3: Đưa lên GitHub + Netlify
1. Tạo một repository mới trên https://github.com (ví dụ `to-chuyen-mon-360`), bấm **Add file → Upload files** và tải toàn bộ thư mục này lên (hoặc kéo thả thẳng vào https://app.netlify.com/drop để có link chạy ngay).
2. **Tổ trưởng đăng ký tài khoản đầu tiên:** Mở link web → bấm **Đăng nhập Tổ** → tab **Đăng ký tài khoản mới**. Hệ thống tự động cấp quyền **Tổ trưởng** (`to_truong`) cho tài khoản đầu tiên; bấm **Thiết lập & Supabase → Đẩy dữ liệu mẫu lên Cloud** nếu muốn có sẵn dữ liệu khung.
3. Gửi link web cho các giáo viên trong tổ tự đăng ký tài khoản (tự động có quyền **Giáo viên**, xem được toàn bộ Dashboard/Phân công và tự cập nhật Công việc, Tiến độ tuần, Sinh hoạt chuyên môn, Chất lượng lớp mình phụ trách).
