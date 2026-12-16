"""
Quét tự động các thư mục ảnh doanh nghiệp trong `public/images/brands/<brand-slug>/`
để sinh hoặc cập nhật `app/data/brands.ts`.

Cách dùng khi bạn đã thả từng folder ảnh doanh nghiệp vào `public/images/brands/`:
  python scripts/sync_brands.py
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BRANDS_DIR = ROOT / 'public' / 'images' / 'brands'
OUT_TS = ROOT / 'app' / 'data' / 'brands.ts'
IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.webp', '.avif'}


def slug_to_title(slug: str) -> str:
    return ' '.join(word.capitalize() for word in slug.replace('_', '-').split('-') if word)


def scan_folders():
    if not BRANDS_DIR.exists():
        print('Chưa thấy thư mục:', BRANDS_DIR)
        return []

    folders = sorted([p for p in BRANDS_DIR.iterdir() if p.is_dir() and not p.name.startswith('_')])
    items = []
    for folder in folders:
        imgs = sorted([f for f in folder.iterdir() if f.is_file() and f.suffix.lower() in IMAGE_EXTS])
        if not imgs:
            continue
        meta_file = folder / 'brand.json'
        meta = {}
        if meta_file.exists():
            meta = json.loads(meta_file.read_text(encoding='utf-8'))
        assets = [
            {
                'url': f'/images/brands/{folder.name}/{img.name}',
                'caption': f"{meta.get('name', slug_to_title(folder.name))} — Ảnh truyền thông #{idx + 1}",
            }
            for idx, img in enumerate(imgs)
        ]
        items.append({
            'slug': folder.name,
            'name': meta.get('name', slug_to_title(folder.name)),
            'sector': meta.get('sector', 'Tour & Trải nghiệm'),
            'province': meta.get('province', 'Việt Nam'),
            'region': meta.get('region', 'Việt Nam'),
            'tagline': meta.get('tagline', 'Bộ ảnh truyền thông thương hiệu địa phương trên hệ sinh thái VINALENS.'),
            'story': meta.get('story', 'Câu chuyện thương hiệu gắn liền bản sắc bản địa, được sản xuất và phân phối bởi VINALENS.'),
            'packageTier': meta.get('packageTier', '03 / CORE PRODUCT — Local Story'),
            'websiteLabel': meta.get('websiteLabel', 'Hợp tác cùng VINALENS'),
            'websiteUrl': meta.get('websiteUrl', '/b2b#brief-form'),
            'coverImage': assets[0]['url'],
            'mediaAssets': assets,
            'isSample': False,
        })
    return items


if __name__ == '__main__':
    found = scan_folders()
    print(f'Tìm thấy {len(found)} thư mục doanh nghiệp có ảnh trong {BRANDS_DIR}.')
    for b in found:
        print(f" - {b['slug']} ({len(b['mediaAssets'])} ảnh)")
    if not found:
        print('Chưa có thư mục ảnh thật nào, giữ nguyên bộ dữ liệu mẫu trong app/data/brands.ts.')
    else:
        payload = json.dumps(found, ensure_ascii=False, indent=2)
        ts_content = (
            "export interface BrandMediaAsset {\n"
            "  url: string;\n"
            "  caption: string;\n"
            "}\n\n"
            "export interface EnterpriseBrand {\n"
            "  slug: string;\n"
            "  name: string;\n"
            "  sector: 'Resort & Lưu trú' | 'Làng nghề & Thủ công' | 'Tour & Trải nghiệm' | 'Văn hóa & Đặc sản';\n"
            "  province: string;\n"
            "  region: string;\n"
            "  tagline: string;\n"
            "  story: string;\n"
            "  packageTier: string;\n"
            "  websiteLabel: string;\n"
            "  websiteUrl: string;\n"
            "  coverImage: string;\n"
            "  mediaAssets: BrandMediaAsset[];\n"
            "  isSample?: boolean;\n"
            "}\n\n"
            f"export const ENTERPRISE_BRANDS: EnterpriseBrand[] = {payload};\n"
        )
        OUT_TS.write_text(ts_content, encoding='utf-8')
        print('Đã cập nhật:', OUT_TS)
