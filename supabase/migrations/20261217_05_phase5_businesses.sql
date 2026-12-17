-- Phase 5 Migration: Hệ thống Profile Doanh nghiệp (kiểu Traveloka/Booking)
-- Mặc định KHÔNG seed dữ liệu doanh nghiệp giả nào. An toàn chạy lại nhiều lần (idempotent).

-- 1. Bảng businesses
create table if not exists public.businesses (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users on delete set null,
  name text not null,
  slug text not null unique,
  sector text not null default 'Resort & Lưu trú',
  logo_url text,
  cover_url text,
  gallery jsonb not null default '[]'::jsonb,
  description text not null default '',
  province text not null,
  region text not null default '',
  address text not null default '',
  geo_lat double precision,
  geo_lng double precision,
  nearby_area text not null default '',
  contact_phone text,
  contact_email text,
  website_url text,
  amenities jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_businesses_status_province on public.businesses (status, province);
create index if not exists idx_businesses_owner_id on public.businesses (owner_id);

-- Khoá status: user thường không thể tự duyệt thành 'approved'
create or replace function public.guard_business_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending';
    elsif new.status is distinct from old.status then
      new.status := old.status;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_business_status on public.businesses;
create trigger guard_business_status
before insert or update on public.businesses
for each row execute function public.guard_business_status();

-- 2. Bảng business_offerings (dịch vụ / phòng / tour / sản phẩm)
create table if not exists public.business_offerings (
  id bigint generated always as identity primary key,
  business_id bigint not null references public.businesses(id) on delete cascade,
  name text not null,
  description text not null default '',
  price numeric(14, 0) not null default 0,
  unit text not null default 'đêm',
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_business_offerings_biz on public.business_offerings (business_id, sort_order, id);

-- 3. Bảng business_reviews (đánh giá của khách đã đăng nhập)
create table if not exists public.business_reviews (
  id bigint generated always as identity primary key,
  business_id bigint not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_business_reviews_biz on public.business_reviews (business_id, created_at desc);

-- 4. Liên kết bài đăng (posts) với businesses
alter table public.posts add column if not exists business_id bigint references public.businesses(id) on delete set null;
create index if not exists idx_posts_business_id on public.posts (business_id);

-- 5. GRANT & RLS đầy đủ cho 3 bảng mới
grant select on table public.businesses, public.business_offerings, public.business_reviews to anon, authenticated;
grant insert, update, delete on table public.businesses, public.business_offerings, public.business_reviews to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.businesses enable row level security;
drop policy if exists vl_biz_read on public.businesses;
create policy vl_biz_read on public.businesses for select
  using (status = 'approved' or owner_id = (select auth.uid()) or public.is_admin());

drop policy if exists vl_biz_insert on public.businesses;
create policy vl_biz_insert on public.businesses for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.is_business_or_admin());

drop policy if exists vl_biz_update on public.businesses;
create policy vl_biz_update on public.businesses for update to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin())
  with check (owner_id = (select auth.uid()) or public.is_admin());

drop policy if exists vl_biz_delete on public.businesses;
create policy vl_biz_delete on public.businesses for delete to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin());

alter table public.business_offerings enable row level security;
drop policy if exists vl_offer_read on public.business_offerings;
create policy vl_offer_read on public.business_offerings for select
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and (b.status = 'approved' or b.owner_id = (select auth.uid()) or public.is_admin())
    )
  );

drop policy if exists vl_offer_write on public.business_offerings;
create policy vl_offer_write on public.business_offerings for all to authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and (b.owner_id = (select auth.uid()) or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and (b.owner_id = (select auth.uid()) or public.is_admin())
    )
  );

alter table public.business_reviews enable row level security;
drop policy if exists vl_rev_read on public.business_reviews;
create policy vl_rev_read on public.business_reviews for select
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id and (b.status = 'approved' or b.owner_id = (select auth.uid()) or public.is_admin())
    )
  );

drop policy if exists vl_rev_insert on public.business_reviews;
create policy vl_rev_insert on public.business_reviews for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.businesses b where b.id = business_id and b.status = 'approved')
  );

drop policy if exists vl_rev_update on public.business_reviews;
create policy vl_rev_update on public.business_reviews for update to authenticated
  using ((select auth.uid()) = user_id or public.is_admin())
  with check ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists vl_rev_delete on public.business_reviews;
create policy vl_rev_delete on public.business_reviews for delete to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());
