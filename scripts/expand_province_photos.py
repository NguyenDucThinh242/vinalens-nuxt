#!/usr/bin/env python3
"""
Mở rộng kho ảnh du lịch VinaLens: 5 ảnh thật chất lượng cao / tỉnh (170+ ảnh cho 34 tỉnh/thành)
vào public/images/provinces/<slug>-01.jpg .. -05.jpg (tối đa 850px, ~50-90 KB/ảnh).
"""

import hashlib
import io
import itertools
import json
import os
import re
import time
import unicodedata
from PIL import Image, ImageStat
import requests

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "VinaLens-GalleryBuilder/2.0 (https://vinalens.pages.dev)"}
OUT_DIR = os.path.join("public", "images", "provinces")
TARGET_PER_PROVINCE = 5

PROVINCE_QUERIES = {
    "Hà Nội": ["Hoan Kiem Lake Hanoi", "Temple of Literature Hanoi", "One Pillar Pagoda Hanoi", "Ho Chi Minh Mausoleum", "West Lake Hanoi sunset", "Long Bien Bridge Hanoi"],
    "TP. Hồ Chí Minh": ["Ho Chi Minh City skyline", "Saigon Notre Dame Cathedral", "Ben Thanh Market Saigon", "Landmark 81 Saigon", "Vung Tau beach", "Saigon Central Post Office"],
    "Hải Phòng": ["Cat Ba Island", "Lan Ha Bay", "Hai Phong Opera House", "Do Son beach", "Con Son Pagoda Hai Duong"],
    "Đà Nẵng": ["Dragon Bridge Da Nang", "Golden Bridge Ba Na Hills", "Hoi An Ancient Town", "My Khe beach Da Nang", "Marble Mountains Da Nang", "My Son Sanctuary"],
    "Cần Thơ": ["Cai Rang floating market", "Can Tho Bridge", "Binh Thuy ancient house", "Ninh Kieu Wharf Can Tho", "Soc Trang Khmer pagoda"],
    "Huế": ["Imperial City Hue", "Thien Mu Pagoda Hue", "Khai Dinh Tomb", "Perfume River Hue", "Minh Mang Tomb Hue", "Trang Tien Bridge Hue"],
    "Tuyên Quang": ["Ma Pi Leng Pass", "Nho Que River Ha Giang", "Dong Van Karst Plateau", "Lung Cu Flag Tower", "Na Hang Lake Tuyen Quang", "Hoang Su Phi terraced fields"],
    "Lào Cai": ["Sa Pa terraced fields", "Fansipan mountain", "Mu Cang Chai rice terraces", "Cat Cat village Sa Pa", "O Quy Ho pass", "Thac Bac waterfall Sa Pa"],
    "Thái Nguyên": ["Ba Be Lake", "Tan Cuong tea hills Thai Nguyen", "Nui Coc Lake", "Thac Dau Dang", "Bac Kan Vietnam landscape"],
    "Phú Thọ": ["Hung Kings Temple Phu Tho", "Tam Dao Vietnam", "Long Coc tea hills", "Mai Chau valley Hoa Binh", "Thung Nai Hoa Binh"],
    "Bắc Ninh": ["But Thap Pagoda Bac Ninh", "Tay Yen Tu Bac Giang", "Dau Pagoda Bac Ninh", "Dong Ho village", "Khuon Than lake"],
    "Hưng Yên": ["Chua Chuong Hung Yen", "Keo Pagoda Thai Binh", "Con Vanh beach Thai Binh", "Lotus pond Vietnam", "Pho Hien Hung Yen"],
    "Ninh Bình": ["Trang An Ninh Binh", "Tam Coc Bich Dong", "Bai Dinh Pagoda", "Hang Mua Ninh Binh", "Cuc Phuong National Park", "Phat Diem Cathedral"],
    "Thanh Hóa": ["Ho Dynasty Citadel", "Pu Luong terraced fields", "Sam Son beach", "Suoi Ca Than Cam Luong", "Ben En National Park"],
    "Nghệ An": ["Cua Lo beach", "Thanh Chuong tea island", "Pu Mat National Park", "Kim Lien Nghe An", "Bai Lu beach Nghe An"],
    "Hà Tĩnh": ["Thien Cam beach Ha Tinh", "Vu Quang National Park", "Ke Go lake Ha Tinh", "Huong Tich Pagoda Ha Tinh", "Ngang Pass Vietnam"],
    "Quảng Trị": ["Phong Nha Cave", "Paradise Cave Quang Binh", "Nhat Le beach", "Hien Luong Bridge", "Quang Tri Citadel", "Son Doong Cave"],
    "Quảng Ngãi": ["Ly Son Island", "To Vo Gate Ly Son", "Kon Tum wooden church", "Mang Den Kon Tum", "My Khe Quang Ngai", "Dak Bla river Kon Tum"],
    "Gia Lai": ["Ky Co beach Quy Nhon", "Eo Gio Quy Nhon", "Bien Ho Pleiku", "Banh It Cham Towers", "Chu Dang Ya volcano"],
    "Khánh Hòa": ["Nha Trang bay", "Ponagar Cham Towers", "Vinh Hy Bay", "Hon Chong Nha Trang", "Hang Rai Ninh Thuan", "Po Klong Garai Cham Towers"],
    "Lâm Đồng": ["Da Lat Xuan Huong Lake", "Langbiang Mountain", "Mui Ne sand dunes", "Datanla Waterfall Da Lat", "Ta Dung Lake Dak Nong", "Cau Dat tea hill Da Lat"],
    "Đắk Lắk": ["Ganh Da Dia Phu Yen", "Dray Nur Waterfall", "Lak Lake Dak Lak", "Mui Dien Phu Yen", "Buon Ma Thuot coffee"],
    "Đồng Nai": ["Cat Tien National Park", "Buu Long Bien Hoa", "Tri An Lake", "Giang Dien Waterfall", "Chua Chan mountain"],
    "Tây Ninh": ["Ba Den Mountain", "Cao Dai Holy See Tay Ninh", "Dau Tieng Lake", "Lo Go Xa Mat", "Tan Lap floating village Long An"],
    "Vĩnh Long": ["Cai Be floating market", "Hang Pagoda Tra Vinh", "Ba Om Pond Tra Vinh", "Ben Tre coconut river", "An Binh Island Vinh Long"],
    "Đồng Tháp": ["Tram Chim National Park", "Sa Dec flower village", "Thoi Son Island Tien Giang", "Xeo Quyt forest", "Dong Sen Thap Muoi"],
    "Cà Mau": ["Cape Ca Mau", "Bac Lieu wind farm", "U Minh Ha forest", "Hon Da Bac Ca Mau", "Tac Say church Bac Lieu"],
    "An Giang": ["Phu Quoc Island sunset", "Tra Su Cajuput Forest", "Chau Doc Sam Mountain", "Hon Thom cable car Phu Quoc", "Ta Pa paddy field An Giang"],
    "Quảng Ninh": ["Ha Long Bay", "Ti Top Island Ha Long", "Yen Tu Mountain", "Co To Island", "Binh Lieu Quang Ninh", "Sung Sot Cave"],
    "Lạng Sơn": ["Mau Son mountain", "Tam Thanh Cave Lang Son", "Bac Son Valley Lang Son", "Chi Lang Pass", "Ky Cung river"],
    "Cao Bằng": ["Ban Gioc Waterfall", "Angel Eye Mountain Cao Bang", "Pac Bo Cao Bang", "Thang Hen Lake", "Ma Phuc Pass"],
    "Lai Châu": ["O Quy Ho Pass", "Sin Ho Lai Chau", "Ta Leng Lai Chau", "Than Uyen terraced fields", "Pu Sam Cap cave"],
    "Điện Biên": ["Dien Bien Phu Muong Thanh", "Dien Bien Phu Victory Monument", "Pa Khoang Lake", "Pha Din Pass", "A Pa Chai"],
    "Sơn La": ["Moc Chau tea plantation", "Ta Xua clouds Son La", "Dai Yem Waterfall Moc Chau", "Son La Dam", "Hang Tau Moc Chau"],
}

EXCLUDE = (
    "map", "bản đồ", "logo", "flag", "emblem", "coat of arms", "seal", "stamp",
    "diagram", "chart", "poster", "banknote", "icon", "locator", "location",
    "scan", "document", "screenshot", "signature", "plan of", "census", "coin",
    "satellite", "nasa", "earth observatory", "landsat", "modis", "tonkin",
    "indochine", "190", "191", "192", "193", "194", "195", "196", "197", "198",
    "bunker", "tombstone", "grave", "cemetery", "construction", "bubalo", "buffalo",
    "girl", "boy", "man ", "woman ", "portrait", "diocese", "military", "army",
    "war", "postcard", "monochrome", "door carved", "takeo", "ta keo", "cape cod",
    "altar", "motorbike", "alley", "basilica of our lady", "svg", "badge"
)


def slugify_vi(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def file_md5(path: str) -> str:
    return hashlib.md5(open(path, "rb").read()).hexdigest()


def search_term(session, term, limit=25):
    for attempt in range(3):
        try:
            r = session.get(API, params={
                "action": "query", "format": "json", "generator": "search",
                "gsrsearch": f"{term} filetype:bitmap", "gsrnamespace": 6, "gsrlimit": limit,
                "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": 950,
            }, timeout=20).json()
            pages = (r.get("query") or {}).get("pages") or {}
            out = []
            for p in sorted(pages.values(), key=lambda x: x.get("index", 0)):
                info = (p.get("imageinfo") or [None])[0]
                if not info or info.get("mime") not in ("image/jpeg", "image/png"):
                    continue
                title = p.get("title", "")
                low = title.lower()
                if any(b in low for b in EXCLUDE):
                    continue
                w, h = info.get("width", 0), info.get("height", 0)
                if w < 700 or h < 450:
                    continue
                ratio = w / max(h, 1)
                if ratio < 0.55 or ratio > 2.2:
                    continue
                out.append({"title": title, "url": info.get("thumburl") or info.get("url")})
            return out
        except Exception:
            time.sleep(1.5 * (attempt + 1))
    return []


def download_photo(session, url, dest, seen_hashes):
    try:
        resp = session.get(url, timeout=25)
        if resp.status_code in (429, 503):
            time.sleep(2.5)
            return None
        resp.raise_for_status()
        im = Image.open(io.BytesIO(resp.content))
        if im.mode in ("RGBA", "P", "LA"):
            bg = Image.new("RGB", im.size, (255, 255, 255))
            bg.paste(im, mask=im.split()[-1] if im.mode in ("RGBA", "LA") else None)
            im = bg
        elif im.mode != "RGB":
            im = im.convert("RGB")
        im.thumbnail((850, 850), Image.Resampling.LANCZOS)
        mean_s = ImageStat.Stat(im.convert("HSV").split()[1]).mean[0]
        if mean_s < 43:
            return None
        buf = io.BytesIO()
        im.save(buf, format="JPEG", quality=80, optimize=True)
        data = buf.getvalue()
        if len(data) < 35000:
            return None
        h = hashlib.md5(data).hexdigest()
        if h in seen_hashes:
            return None
        seen_hashes.add(h)
        with open(dest, "wb") as f:
            f.write(data)
        return len(data) // 1024
    except Exception:
        return None


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    session = requests.Session()
    session.headers.update(HEADERS)

    # Track hashes of all existing good images so we never store duplicates
    seen_hashes = set()
    for f in os.listdir(OUT_DIR):
        if f.endswith(".jpg"):
            seen_hashes.add(file_md5(os.path.join(OUT_DIR, f)))

    manifest = {}
    meta_titles = {}
    meta_path = os.path.join("scripts", "province_titles_manifest.json")
    if os.path.exists(meta_path):
        try:
            meta_titles = json.load(open(meta_path, encoding="utf-8"))
        except Exception:
            meta_titles = {}

    for idx, (prov, terms) in enumerate(PROVINCE_QUERIES.items(), 1):
        slug = slugify_vi(prov)
        # Compact existing files cleanly to 01, 02, ...
        existing = sorted(f for f in os.listdir(OUT_DIR) if f.startswith(slug + "-") and f.endswith(".jpg"))
        have_urls = [f"/images/provinces/{f}" for f in existing]

        if len(have_urls) >= TARGET_PER_PROVINCE:
            manifest[prov] = {"slug": slug, "images": have_urls[:TARGET_PER_PROVINCE + 1]}
            print(f"[{idx:02d}/34] {prov}: already has {len(have_urls)} photos")
            continue

        # Collect diverse candidates interleaving across terms
        per_term = [search_term(session, t, limit=20) for t in terms]
        seen_titles, merged = set(), []
        for grp in itertools.zip_longest(*per_term):
            for item in grp:
                if item and item["title"] not in seen_titles:
                    seen_titles.add(item["title"])
                    merged.append((item["title"], item["url"]))

        # Fill next available numbered slots up to TARGET_PER_PROVINCE
        used_nums = set()
        for f in existing:
            m = re.search(r"-(\d+)\.jpg$", f)
            if m:
                used_nums.add(int(m.group(1)))

        next_slot = 1
        added = 0
        for title, url in merged:
            if len(have_urls) >= TARGET_PER_PROVINCE:
                break
            while next_slot in used_nums:
                next_slot += 1
            fname = f"{slug}-{next_slot:02d}.jpg"
            dest = os.path.join(OUT_DIR, fname)
            kb = download_photo(session, url, dest, seen_hashes)
            if kb:
                used_nums.add(next_slot)
                have_urls.append(f"/images/provinces/{fname}")
                meta_titles[fname] = title
                added += 1
                print(f"[{idx:02d}/34] {prov} #{next_slot}: +{kb}KB <- {title}")
                next_slot += 1
            time.sleep(0.2)

        manifest[prov] = {"slug": slug, "images": sorted(have_urls)}
        json.dump(meta_titles, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    json.dump(manifest, open(os.path.join("scripts", "province_images_manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    counts = [len(v["images"]) for v in manifest.values()]
    print(f"\nDONE! Total photos: {sum(counts)} | Min/province: {min(counts)} | Max/province: {max(counts)}")


if __name__ == "__main__":
    main()
