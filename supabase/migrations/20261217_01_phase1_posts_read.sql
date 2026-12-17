-- Phase 1 Migration: Xác nhận không có bảng Atlas riêng trong database & mở quyền đọc bảng public.posts (FOR YOU)
-- An toàn chạy lại nhiều lần (idempotent). Không xoá dữ liệu người dùng thật.

-- 1. Bảo đảm quyền đọc cho bảng public.posts để cả Trang chủ FOR YOU và Bản đồ 34 tỉnh lấy trực tiếp dữ liệu bài thật
grant usage on schema public to anon, authenticated;
grant select on table public.posts to anon, authenticated;
grant insert, update, delete on table public.posts to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- 2. Nếu có bài viết cũ thiếu cột is_published (sẽ dùng thêm ở Phase 3), giữ tương thích chọn SELECT công khai
alter table public.posts enable row level security;
drop policy if exists vl_post_read on public.posts;
create policy vl_post_read on public.posts for select using (true);
