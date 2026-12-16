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
- **Chỉnh sửa giao diện bổ sung:**
  - Cắt vuông chính giữa logo mới (`public/logo-icon.png`) để lấp đầy khung tròn và tạo `public/favicon.png`, `public/favicon.ico` thay thế icon đỏ cũ trên tab trình duyệt.
  - Sửa `ButtonSortBy.vue`: mở menu lọc sang trái (`right-0`) để không bị lệch/cắt ở mép phải, dùng `useI18n()` hiển thị tiếng Việt, và thêm tuỳ chọn **Ngẫu nhiên (Xáo bài)** (`field=RANDOM`) trong cả `ButtonSortBy.vue`, `index.vue` và `supabasePosts.ts`.
  - Bổ sung quyền Admin trong `settings.vue` và `create.vue` (kiểm tra qua `supabase.rpc('is_admin')`): Admin thấy và sửa/xoá được toàn bộ bài ghim trên web thay vì chỉ bài tự đăng.
  - Thanh sidebar nút Home màu `#53713a`, tab `About Us` bên cạnh 3 tab chính.
  - **Thay toàn bộ 10 khung SVG bằng ảnh thật 34 tỉnh/thành:** Xoá hết 10 file `.svg` trong `public/images/`, tải và nén 68 ảnh du lịch thực tế từ Wikimedia Commons (`public/images/provinces/<slug>-01.jpg` & `-02.jpg`) cho đủ 34 tỉnh/thành, cập nhật `vietnamRegions.ts`, `posts.json` (34 bài ghim), `categories.vue`, `categories.get.ts`, và tự động nâng cấp ảnh cũ trong `supabasePosts.ts`. Lưu sẵn `scripts/vinalens_downloader.py` và `supabase-real-images.sql`.
  - **Nâng cấp giao diện theo `pinterest/DESIGN.md`, `taste-skill` & `web-design-guidelines`:** Thẻ ghim `ProductCard.vue` với nút Lưu đỏ Pinterest `#e60023`, hiệu ứng zoom ảnh mượt `1.02`, nút chuyển ảnh `‹`/`›` cho bài nhiều ảnh, nhãn tỉnh/thành trên hover, `focus-visible` chuẩn tiếp cận, và lối tắt `Bản đồ 6 vùng →` trên trang chủ.
- **Bước 4 & 5 (GitHub & Cloudflare Pages):** Đã cấu hình `wrangler.toml`, `nuxt.config.ts`, chạy `pnpm build` thành công và đẩy code lên GitHub (`https://github.com/NguyenDucThinh242/vinalens-nuxt.git`) để Cloudflare Pages tự deploy lên `https://vinalens.pages.dev/`.

## 2. Việc còn lại (Thao tác nhanh cho chủ web)
1. *(Khuyên dùng)* Đăng ký tài khoản của bạn trên `https://vinalens.pages.dev/login`, sau đó vào **Supabase Dashboard → SQL Editor** chạy dòng cuối trong `vinalens-setup.sql` (thay email của bạn) để cấp quyền **Admin** — từ đó bấm ⚙️ (`/settings`) bạn sẽ quản lý/sửa/xoá/chuyển chuyên mục được toàn bộ bài ghim.
2. *(Tuỳ chọn đồng bộ SQL)* Nếu muốn 34 bài ghim ảnh thật nằm trực tiếp trong bảng `posts` của Supabase, chạy thêm file `supabase-real-images.sql` trong Supabase SQL Editor.
3. Nếu muốn tải bộ **340 ảnh gốc (10 ảnh/tỉnh)** thành file ZIP riêng, chạy: `python scripts/vinalens_downloader.py`.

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
