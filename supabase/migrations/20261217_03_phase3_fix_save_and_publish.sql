-- Phase 3 Migration: Sửa lỗi LƯU BÀI (saved_pins), ĐĂNG BÀI (bỏ chặn category vô lý) & thêm ẩn/hiện bài đăng (is_published)
-- An toàn chạy lại nhiều lần (idempotent). Không xoá dữ liệu người dùng thật.

-- 1. Thêm cột is_published (ẩn/hiện) vào bảng public.posts
alter table public.posts add column if not exists is_published boolean not null default true;
create index if not exists idx_posts_published_created on public.posts (is_published, id desc);
create index if not exists idx_posts_user_id on public.posts (user_id);

-- 2. Gỡ trigger guard_category cũ (từng tự động ép category của doanh nghiệp về 'for-you')
drop trigger if exists guard_category on public.posts;
drop function if exists public.guard_category();

-- 3. Cập nhật policy đọc bài: công khai chỉ thấy bài is_published = true; chủ bài & admin thấy cả bài đã ẩn
drop policy if exists vl_post_read on public.posts;
create policy vl_post_read on public.posts for select
  using (
    is_published = true
    or user_id = (select auth.uid())
    or public.is_admin()
  );

-- 4. Khắc phục triệt để lỗi LƯU BÀI (saved_pins): tạo bảng nếu thiếu, index, ràng buộc duy nhất, GRANT & RLS đầy đủ
create table if not exists public.saved_pins (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  post_id bigint not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Tránh trùng lặp lượt lưu cho cùng (user_id, post_id) nhưng giữ nguyên lượt lưu thật đầu tiên
delete from public.saved_pins a
using public.saved_pins b
where a.id > b.id and a.user_id = b.user_id and a.post_id = b.post_id;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'saved_pins_user_post_unique'
  ) then
    alter table public.saved_pins add constraint saved_pins_user_post_unique unique (user_id, post_id);
  end if;
end $$;

create index if not exists idx_saved_pins_user_created on public.saved_pins (user_id, created_at desc);

grant select, insert, update, delete on table public.saved_pins to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.saved_pins enable row level security;

drop policy if exists vl_saved_read on public.saved_pins;
create policy vl_saved_read on public.saved_pins for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists vl_saved_insert on public.saved_pins;
create policy vl_saved_insert on public.saved_pins for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists vl_saved_update on public.saved_pins;
create policy vl_saved_update on public.saved_pins for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists vl_saved_delete on public.saved_pins;
create policy vl_saved_delete on public.saved_pins for delete to authenticated
  using ((select auth.uid()) = user_id);
