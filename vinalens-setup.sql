-- Dán vào Supabase > SQL Editor > Run
alter table public.posts add column if not exists images jsonb not null default '[]';
alter table public.posts add column if not exists image_effect text not null default 'none';
alter table public.posts add column if not exists province text;

-- Danh sách admin: không ai tự thêm mình được từ web
create table if not exists public.admins(user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.admins where user_id = auth.uid()) $$;

-- Chỉ admin được đổi nhãn (category)
create or replace function public.guard_category() returns trigger language plpgsql set search_path='' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then new.category := 'for-you'; else new.category := old.category; end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_category on public.posts;
create trigger guard_category before insert or update on public.posts for each row execute function public.guard_category();

alter table public.posts enable row level security;
drop policy if exists vl_post_read on public.posts;
create policy vl_post_read on public.posts for select using (true);
drop policy if exists vl_post_insert on public.posts;
create policy vl_post_insert on public.posts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists vl_post_update on public.posts;
create policy vl_post_update on public.posts for update to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
drop policy if exists vl_post_delete on public.posts;
create policy vl_post_delete on public.posts for delete to authenticated using (user_id = auth.uid() or public.is_admin());

-- Kho ảnh: tối đa 5MB, mỗi người chỉ ghi vào thư mục của mình
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('post-images','post-images',true,5242880,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict(id) do update set public=true, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists vl_img_insert on storage.objects;
create policy vl_img_insert on storage.objects for insert to authenticated
  with check (bucket_id='post-images' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists vl_img_select on storage.objects;
create policy vl_img_select on storage.objects for select to authenticated
  using (bucket_id='post-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists vl_img_delete on storage.objects;
create policy vl_img_delete on storage.objects for delete to authenticated
  using (bucket_id='post-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- Đặt bạn làm admin: đăng ký tài khoản trước, đổi email rồi chạy riêng dòng dưới
-- insert into public.admins select id from auth.users where email = 'EMAIL-CUA-BAN';
