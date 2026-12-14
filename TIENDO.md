# TIENDO.md — Tiến độ hoàn thiện dự án VINALENS (`vinalens-nuxt`)

> Cập nhật lần cuối: 2026-12-14  
> Dự án: `C:\Users\thinh\.gemini\antigravity\scratch\vinalens-nuxt`  
> Supabase Project: `lgctifohvxajgavhjcsw`

---

## 1. Việc đã xong
- **Bước 1 (Kiểm tra):** Đã cập nhật `VietnamMapSvg.vue` và `settings.vue` từ `vinalens-sua.zip`, chép `vinalens-setup.sql` & `vinalens-sua.zip` vào thư mục dự án, và kiểm tra bảng/policy/storage trên Supabase.
- **Bước 2 (Database Supabase):** Đã chạy `vinalens-setup.sql` (chưa chạy dòng cấp admin cuối file), tạo bảng `admins`, trigger `guard_category`, bucket `post-images` (5MB, public đọc ảnh) và các policy `vl_post_*`, `vl_img_*`.
- **Bước 3 (Chạy thử 2 tài khoản):** Đã thử đăng ký Tài khoản A (API trả về HTTP 200, báo xác nhận email do bật Confirm email). **Người dùng yêu cầu bỏ qua phần kiểm thử email bước này** để tiết kiệm token và tiếp tục sang bước kế tiếp.
- **Chỉnh sửa giao diện bổ sung theo yêu cầu:**
  - Đổi logo sang hình biểu tượng bản đồ/ống kính tròn mới (`public/logo-icon.jpg`).
  - Đổi thanh điều hướng chứa nút Home (`AppSidebar.vue`) sang màu `#53713a`.
  - Thêm tab `About Us` bên cạnh `FOR YOU`, `Bản tin văn hoá`, `Sự kiện nổi bật` trong `app/pages/index.vue`.
  - Đã kiểm tra hiển thị trực tiếp trên trình duyệt (`http://127.0.0.1:3000/`) thành công.

## 2. Việc đang chờ / Tiếp theo
- **Bước 4 (Git & GitHub):**
  - Thêm `.wrangler` vào `.gitignore`.
  - Chạy `git init`, kiểm tra `git status` (đảm bảo không có `.env`, `node_modules`).
  - Commit và đẩy lên repo GitHub của bạn (đang chờ bạn xác nhận + cung cấp link repo GitHub).
- **Bước 5 (Cloudflare Pages):**
  - Sửa `wrangler.toml` (tên `vinalens`, bỏ KV ID cũ, thêm `nodejs_compat`, output `dist`), chạy `pnpm build`, hướng dẫn biến môi trường & Supabase URL Configuration.

## 3. Cách chạy trên máy
```powershell
cd C:\Users\thinh\.gemini\antigravity\scratch\vinalens-nuxt
pnpm exec nuxt dev --port 3000 --host 127.0.0.1
```
Mở trình duyệt vào `http://127.0.0.1:3000/`.
