-- =============================================================================
-- FILE MẪU THÊM DOANH NGHIỆP HỢP TÁC BẰNG TAY VÀO SUPABASE (SQL Editor)
-- Lưu ý: Chạy các file supabase/migrations/20261217_01..05 trước khi dùng file này.
-- =============================================================================

-- Bước 1: Thêm 1 doanh nghiệp với trạng thái 'approved' (nếu gắn chủ sở hữu, điền owner_id uuid từ auth.users)
insert into public.businesses (
  owner_id,
  name,
  slug,
  sector,
  logo_url,
  cover_url,
  gallery,
  description,
  province,
  region,
  address,
  geo_lat,
  geo_lng,
  nearby_area,
  contact_phone,
  contact_email,
  website_url,
  amenities,
  status
) values (
  null, -- Thay null bằng 'UUID-TAI-KHOAN-DOANH-NGHIEP'::uuid nếu muốn gán chủ quản lý trực tiếp trên web
  'Tên Doanh Nghiệp Của Bạn',
  'ten-doanh-nghiep-slug',
  'Resort & Lưu trú', -- Hoặc: 'Tour & Trải nghiệm', 'Làng nghề & Thủ công', 'Văn hoá & Đặc sản'
  '/images/provinces/da-nang-01.jpg',
  '/images/provinces/da-nang-02.jpg',
  '["/images/provinces/da-nang-01.jpg", "/images/provinces/da-nang-02.jpg", "/images/provinces/da-nang-03.jpg"]'::jsonb,
  'Đoạn giới thiệu chi tiết về câu chuyện, giá trị bản địa và trải nghiệm nổi bật của doanh nghiệp.',
  'Đà Nẵng',
  'Nam Trung Bộ & Tây Nguyên',
  'Số nhà / Đường, Quận/Huyện, Đà Nẵng',
  16.0544,
  108.2022,
  'Cách Cầu Rồng 5 phút đi bộ · Gần bãi biển Mỹ Khê & bán đảo Sơn Trà.',
  '0900 000 000',
  'contact@example.vn',
  'https://example.vn',
  '["Wi-Fi miễn phí", "Đón tiễn sân bay", "Hướng dẫn viên bản địa", "Workshop thủ công"]'::jsonb,
  'approved' -- Đổi thành 'pending' nếu muốn chờ duyệt
)
on conflict (slug) do nothing;

-- Bước 2: Thêm Dịch vụ / Phòng / Tour & Bảng giá cho doanh nghiệp vừa tạo
insert into public.business_offerings (business_id, name, description, price, unit, image_url, sort_order)
select
  b.id,
  'Trải nghiệm 2N1Đ Khám phá Di sản',
  'Bao gồm lưu trú 1 đêm, bữa sáng bản địa và tour cùng nghệ nhân địa phương.',
  1850000,
  'người',
  '/images/provinces/da-nang-03.jpg',
  1
from public.businesses b
where b.slug = 'ten-doanh-nghiep-slug';

-- Bước 3 (tuỳ chọn): Gắn các bài đăng FOR YOU hiện có vào doanh nghiệp này
-- update public.posts
-- set business_id = (select id from public.businesses where slug = 'ten-doanh-nghiep-slug')
-- where slug = 'slug-bai-dang';

-- =============================================================================
-- KHI MUỐN XOÁ DOANH NGHIỆP THỬ NGHIỆM NÀY ĐỂ HỆ THỐNG SẠCH NHƯ BAN ĐẦU:
-- delete from public.businesses where slug = 'ten-doanh-nghiep-slug';
-- =============================================================================
