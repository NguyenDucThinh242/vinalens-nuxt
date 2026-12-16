HƯỚNG DẪN THÊM ẢNH DOANH NGHIỆP (BRANDING FOLDERS)

Mỗi doanh nghiệp chỉ cần tạo 1 thư mục con trong folder `public/images/brands/` này, ví dụ:
- `public/images/brands/gom-moc-an/`
- `public/images/brands/pu-luong-retreat/`
- `public/images/brands/oxalis-explorer/`
- `public/images/brands/tra-co-thu-suoi-giang/`

Bên trong mỗi thư mục chứa toàn bộ ảnh truyền thông (.jpg / .png / .webp) của riêng doanh nghiệp đó.
Khi bạn thả folder vào đây và nhắn, hệ thống sẽ quét tự động danh sách ảnh của từng doanh nghiệp qua `scripts/sync_brands.py` để cập nhật lên trang `/brands` và trang riêng `/brands/<ten-doanh-nghiep>`.
