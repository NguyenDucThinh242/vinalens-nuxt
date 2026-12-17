-- Phase 2 Migration: Phân quyền 2 loại tài khoản (traveler | business) + ép quyền backend/RLS
-- An toàn chạy lại nhiều lần (idempotent). Không xoá dữ liệu người dùng thật.

-- 1. Bảo đảm bảng profiles có cột role ('traveler' | 'business'), tài khoản cũ mặc định 'traveler'
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'traveler',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists role text;
update public.profiles set role = 'traveler' where role is null or role not in ('traveler', 'business');
alter table public.profiles alter column role set default 'traveler';
alter table public.profiles alter column role set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_role_check'
  ) then
    alter table public.profiles add constraint profiles_role_check check (role in ('traveler', 'business'));
  end if;
end $$;

-- 2. Tạo profile mặc định 'traveler' cho các tài khoản cũ chưa có bản ghi trong profiles
insert into public.profiles (id, display_name, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1)),
  case
    when (u.raw_user_meta_data->>'account_type') = 'business' then 'business'
    else 'traveler'
  end
from auth.users u
on conflict (id) do nothing;

-- 3. Trigger tự động ghi role một lần duy nhất lúc đăng ký tài khoản mới
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  chosen_role text;
begin
  chosen_role := case
    when (new.raw_user_meta_data->>'account_type') = 'business' then 'business'
    else 'traveler'
  end;

  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    chosen_role
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 4. Khoá cứng cột role sau khi đăng ký: user không thể tự đổi vai trò trong app (chỉ admin hệ thống mới sửa được)
create or replace function public.guard_profile_role_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_role_immutable on public.profiles;
create trigger guard_profile_role_immutable
before update on public.profiles
for each row execute function public.guard_profile_role_immutable();

-- 5. RLS và GRANT cho public.profiles
grant select on table public.profiles to anon, authenticated;
grant insert, update on table public.profiles to authenticated;

alter table public.profiles enable row level security;
drop policy if exists vl_profile_read on public.profiles;
create policy vl_profile_read on public.profiles for select using (true);

drop policy if exists vl_profile_insert on public.profiles;
create policy vl_profile_insert on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id and role in ('traveler', 'business'));

drop policy if exists vl_profile_update on public.profiles;
create policy vl_profile_update on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 6. Hàm kiểm tra quyền Business / Admin phục vụ RLS bảng posts và storage
create or replace function public.is_business_or_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'business'
  ) or public.is_admin();
$$;

-- Ép quyền tại RLS bảng posts: chỉ Doanh nghiệp (hoặc Admin) mới được INSERT/UPDATE/DELETE
drop policy if exists vl_post_insert on public.posts;
create policy vl_post_insert on public.posts for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_business_or_admin());

drop policy if exists vl_post_update on public.posts;
create policy vl_post_update on public.posts for update to authenticated
  using ((user_id = (select auth.uid()) and public.is_business_or_admin()) or public.is_admin())
  with check ((user_id = (select auth.uid()) and public.is_business_or_admin()) or public.is_admin());

drop policy if exists vl_post_delete on public.posts;
create policy vl_post_delete on public.posts for delete to authenticated
  using ((user_id = (select auth.uid()) and public.is_business_or_admin()) or public.is_admin());

-- Ép quyền Storage post-images: chỉ Doanh nghiệp hoặc Admin được upload ảnh bài viết
drop policy if exists vl_img_insert on storage.objects;
create policy vl_img_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.is_business_or_admin()
  );
