# TIENDO.md — Tiến độ hoàn thiện dự án VINALENS (`vinalens-nuxt`)

> Cập nhật lần cuối: 2026-12-14  
> Dự án: `C:\Users\thinh\.gemini\antigravity\scratch\vinalens-nuxt`  
> Repo GitHub: `https://github.com/NguyenDucThinh242/vinalens-nuxt.git`  
> Supabase Project: `lgctifohvxajgavhjcsw`

---

## 1. Việc đã xong
- **Bước 1 (Kiểm tra):** Đã cập nhật `VietnamMapSvg.vue` và `settings.vue` từ `vinalens-sua.zip`, chép `vinalens-setup.sql` & `vinalens-sua.zip` vào thư mục dự án, và kiểm tra bảng/policy/storage trên Supabase.
- **Bước 2 (Database Supabase):** Đã chạy `vinalens-setup.sql` (chưa chạy dòng cấp admin cuối file), tạo bảng `admins`, trigger `guard_category`, bucket `post-images` (5MB, public đọc ảnh) và các policy `vl_post_*`, `vl_img_*`.
- **Bước 3 (Chạy thử 2 tài khoản):** Đã thử đăng ký Tài khoản A (API trả về HTTP 200, báo xác nhận email). Đã bỏ qua phần kiểm thử email theo yêu cầu người dùng để tiết kiệm token.
- **Chỉnh sửa giao diện bổ sung:** Logo tròn mới (`public/logo-icon.jpg`), thanh sidebar nút Home màu `#53713a`, tab `About Us` bên cạnh 3 tab chính.
- **Bước 4 (Git & GitHub):** Đã thêm `.wrangler` vào `.gitignore`, xác nhận `git status` không dính `.env` và `node_modules`, commit & đẩy lên `https://github.com/NguyenDucThinh242/vinalens-nuxt.git`.
- **Bước 5 (Chuẩn bị & build Cloudflare Pages):**
  - Đã sửa `wrangler.toml`: `name = "vinalens"`, bỏ KV ID mẫu cũ, thêm `compatibility_flags = ["nodejs_compat"]`, `pages_build_output_dir = "dist"`.
  - Đã thêm `nitro: { preset: "cloudflare_pages" }` vào `nuxt.config.ts`.
  - Đã chạy `pnpm build` thành công (mã thoát `0`, tạo `dist/_worker.js`, `dist/_routes.json`, tổng dung lượng 2.01 MB / 609 kB gzip).

## 2. Việc còn lại (Thao tác trên web Cloudflare & Supabase để hoàn tất Bước 5)
1. **Kết nối GitHub trên Cloudflare Pages** (chọn repo `NguyenDucThinh242/vinalens-nuxt`, build command `pnpm build`, output `dist`, thêm biến `NUXT_PUBLIC_SUPABASE_URL` và `NUXT_PUBLIC_SUPABASE_KEY`).
2. **Cấu hình URL trên Supabase** (`Authentication > URL Configuration`: thêm địa chỉ web thật và `<link-web>/confirm`).
3. **Thử trực tiếp trên link thật** (đăng ký, đăng nhập, đổi avatar, đăng bài nhiều ảnh, lưu bài).
4. *(Khi muốn cấp quyền Admin cho tài khoản của bạn)*: Đăng ký tài khoản trên web xong → vào Supabase SQL Editor chạy dòng cuối trong `vinalens-setup.sql` với email của bạn.

## 3. Cách chạy trên máy
```powershell
cd C:\Users\thinh\.gemini\antigravity\scratch\vinalens-nuxt
pnpm exec nuxt dev --port 3000 --host 127.0.0.1
```
Mở trình duyệt vào `http://127.0.0.1:3000/`.

## 4. Cách deploy Cloudflare Pages
1. Vào **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Chọn repo `NguyenDucThinh242/vinalens-nuxt` (nhánh `main`).
3. **Build command:** `pnpm build` | **Build output directory:** `dist`.
4. **Environment variables (cả Production & Preview):**
   - `NUXT_PUBLIC_SUPABASE_URL` = Project URL của dự án Supabase `lgctifohvxajgavhjcsw`
   - `NUXT_PUBLIC_SUPABASE_KEY` = Publishable key của dự án Supabase (lấy ở Supabase **Project Settings → API Keys**, không dùng secret/service_role key)
5. **Compatibility flags** (nếu cần bật tay trong Settings → Functions): `nodejs_compat`.
6. Sau khi có link `.pages.dev`, vào **Supabase Dashboard → Authentication → URL Configuration** thêm link trang web vào **Site URL** và thêm `<link-web>/confirm` vào **Redirect URLs**.
