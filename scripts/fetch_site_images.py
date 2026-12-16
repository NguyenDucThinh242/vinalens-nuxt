#!/usr/bin/env python3
"""
Tải 2 ảnh thật / tỉnh (68 ảnh cho 34 tỉnh/thành) từ Wikimedia Commons,
nén tối ưu (<= 1000px, JPEG quality=82) vào public/images/provinces/<slug>-01.jpg & -02.jpg
để website VinaLens hiển thị ảnh thật 100% và tải nhanh trên Cloudflare Pages.
"""

import io
import itertools
import json
import os
import re
import time
import unicodedata
from PIL import Image
import requests

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "VinaLens-AssetBuilder/1.0 (https://vinalens.pages.dev)"}
OUT_DIR = os.path.join("public", "images", "provinces")
MANIFEST_PATH = os.path.join("scripts", "province_images_manifest.json")

PROVINCES = {
    "Hà Nội": ["Hoan Kiem Lake Hanoi", "Temple of Literature Hanoi", "Hanoi Old Quarter"],
    "TP. Hồ Chí Minh": ["Notre Dame Cathedral Saigon", "Ben Thanh Market", "Vung Tau beach"],
    "Hải Phòng": ["Cat Ba Island", "Hai Phong Opera House", "Lan Ha Bay"],
    "Đà Nẵng": ["Dragon Bridge Da Nang", "Ba Na Hills Golden Bridge", "Hoi An Ancient Town"],
    "Cần Thơ": ["Cai Rang floating market", "Can Tho bridge", "Soc Trang pagoda"],
    "Huế": ["Imperial City Hue", "Thien Mu Pagoda", "Khai Dinh Tomb"],
    "Tuyên Quang": ["Ma Pi Leng Pass", "Nho Que River Ha Giang", "Dong Van Karst Plateau"],
    "Lào Cai": ["Sa Pa terraced fields", "Fansipan mountain", "Mu Cang Chai"],
    "Thái Nguyên": ["Ba Be Lake", "Thai Nguyen tea hills", "Bac Kan Vietnam"],
    "Phú Thọ": ["Hung Temple Phu Tho", "Tam Dao Vietnam", "Mai Chau valley"],
    "Bắc Ninh": ["But Thap Pagoda", "Bac Ninh Vietnam", "Tay Yen Tu"],
    "Hưng Yên": ["Pho Hien Hung Yen", "Keo Pagoda Thai Binh", "Hung Yen Vietnam"],
    "Ninh Bình": ["Trang An Ninh Binh", "Tam Coc Bich Dong", "Bai Dinh Pagoda"],
    "Thanh Hóa": ["Ho Dynasty Citadel", "Pu Luong Nature Reserve", "Sam Son beach"],
    "Nghệ An": ["Cua Lo beach", "Pu Mat National Park", "Nghe An landscape"],
    "Hà Tĩnh": ["Thien Cam beach Ha Tinh", "Vu Quang National Park", "Hong Linh mountain"],
    "Quảng Trị": ["Phong Nha Cave", "Paradise Cave Quang Binh", "Hien Luong Bridge"],
    "Quảng Ngãi": ["Ly Son Island", "Mang Den Kon Tum", "To Vo Gate Ly Son"],
    "Gia Lai": ["Ky Co beach Quy Nhon", "Bien Ho Pleiku", "Eo Gio Quy Nhon"],
    "Khánh Hòa": ["Nha Trang bay", "Vinh Hy Bay", "Cam Ranh beach"],
    "Lâm Đồng": ["Da Lat Xuan Huong Lake", "Mui Ne sand dunes", "Langbiang mountain"],
    "Đắk Lắk": ["Ganh Da Dia Phu Yen", "Dray Nur waterfall", "Buon Ma Thuot"],
    "Đồng Nai": ["Cat Tien National Park", "Buu Long Bien Hoa", "Tri An Lake"],
    "Tây Ninh": ["Ba Den Mountain", "Cao Dai Temple Tay Ninh", "Dau Tieng Lake"],
    "Vĩnh Long": ["Ben Tre coconut river", "Tra Vinh Khmer pagoda", "Vinh Long Mekong"],
    "Đồng Tháp": ["Tram Chim National Park", "Sa Dec flower village", "My Tho Mekong"],
    "Cà Mau": ["Cape Ca Mau", "Bac Lieu wind farm", "U Minh Ha forest"],
    "An Giang": ["Phu Quoc Island sunset", "Tra Su Cajuput Forest", "Chau Doc Sam Mountain"],
    "Quảng Ninh": ["Ha Long Bay Vietnam", "Yen Tu Mountain", "Co To Island"],
    "Lạng Sơn": ["Mau Son Lang Son", "Tam Thanh Cave", "Lang Son Vietnam"],
    "Cao Bằng": ["Ban Gioc Waterfall", "Pac Bo Cao Bang", "Angel Eye Mountain Cao Bang"],
    "Lai Châu": ["O Quy Ho Pass", "Sin Ho Lai Chau", "Lai Chau terraced fields"],
    "Điện Biên": ["Dien Bien Phu Muong Thanh", "Pha Din Pass", "Pa Khoang Lake"],
    "Sơn La": ["Moc Chau tea hills", "Ta Xua Son La", "Son La Vietnam"],
}

BAD_WORDS = (
    "map", "bản đồ", "logo", "flag", "emblem", "coat of arms", "seal", "stamp",
    "diagram", "chart", "poster", "banknote", "icon", "locator", "location",
    "scan", "document", "screenshot", "signature", "plan of", "census", "coin",
    "grave", "cemetery", "badge", "svg", "ticket", "newspaper"
)


def slugify_vi(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return text


def api_get(session: requests.Session, params: dict, retries: int = 4):
    for attempt in range(retries):
        try:
            r = session.get(API, params=params, timeout=25)
            if r.status_code in (429, 503):
                time.sleep(2.5 * (attempt + 1))
                continue
            r.raise_for_status()
            return r.json()
        except Exception:
            time.sleep(1.5 * (attempt + 1))
    return {}


def search_term(session: requests.Session, term: str, limit: int = 25):
    data = api_get(session, {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrsearch": f"{term} filetype:bitmap",
        "gsrnamespace": 6,
        "gsrlimit": limit,
        "prop": "imageinfo",
        "iiprop": "url|size|mime",
        "iiurlwidth": 1100,
    })
    pages = (data.get("query") or {}).get("pages") or {}
    found = []
    for p in sorted(pages.values(), key=lambda x: x.get("index", 0)):
        info = (p.get("imageinfo") or [None])[0]
        if not info:
            continue
        title = p.get("title", "")
        low = title.lower()
        if any(w in low for w in BAD_WORDS):
            continue
        if info.get("mime") not in ("image/jpeg", "image/png"):
            continue
        w, h = info.get("width", 0), info.get("height", 0)
        if w < 800 or h < 500:
            continue
        ratio = w / max(h, 1)
        if ratio < 0.55 or ratio > 2.2:
            continue
        url = info.get("thumburl") or info.get("url")
        if url:
            found.append({"title": title, "url": url})
    return found


def download_and_optimize(session: requests.Session, url: str, dest: str) -> bool:
    for attempt in range(3):
        try:
            r = session.get(url, timeout=30)
            if r.status_code in (429, 503):
                time.sleep(2 * (attempt + 1))
                continue
            r.raise_for_status()
            img = Image.open(io.BytesIO(r.content))
            if img.mode in ("RGBA", "P", "LA"):
                bg = Image.new("RGB", img.size, (255, 255, 255))
                bg.paste(img, mask=img.split()[-1] if img.mode in ("RGBA", "LA") else None)
                img = bg
            elif img.mode != "RGB":
                img = img.convert("RGB")
            img.thumbnail((1000, 1000), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=82, optimize=True)
            data = buf.getvalue()
            if len(data) < 12000:
                return False
            with open(dest, "wb") as f:
                f.write(data)
            return True
        except Exception:
            time.sleep(1.2 * (attempt + 1))
    return False


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    session = requests.Session()
    session.headers.update(HEADERS)

    manifest = {}
    if os.path.exists(MANIFEST_PATH):
        try:
            manifest = json.load(open(MANIFEST_PATH, encoding="utf-8"))
        except Exception:
            manifest = {}

    for idx, (name, terms) in enumerate(PROVINCES.items(), 1):
        slug = slugify_vi(name)
        saved_paths = []
        for slot in (1, 2):
            p = os.path.join(OUT_DIR, f"{slug}-{slot:02d}.jpg")
            if os.path.exists(p) and os.path.getsize(p) > 12000:
                saved_paths.append(f"/images/provinces/{slug}-{slot:02d}.jpg")

        if len(saved_paths) >= 2:
            manifest[name] = {"slug": slug, "images": saved_paths}
            print(f"[{idx:02d}/34] {name}: already cached ({len(saved_paths)})")
            continue

        per_term = [search_term(session, t) for t in terms]
        seen, merged = set(), []
        for grp in itertools.zip_longest(*per_term):
            for item in grp:
                if item and item["title"] not in seen:
                    seen.add(item["title"])
                    merged.append(item)

        slot = len(saved_paths) + 1
        for item in merged:
            if slot > 2:
                break
            dest = os.path.join(OUT_DIR, f"{slug}-{slot:02d}.jpg")
            if download_and_optimize(session, item["url"], dest):
                saved_paths.append(f"/images/provinces/{slug}-{slot:02d}.jpg")
                print(f"[{idx:02d}/34] {name} #{slot}: OK ({os.path.getsize(dest)//1024} KB) <- {item['title']}")
                slot += 1
            time.sleep(0.35)

        if len(saved_paths) == 0:
            print(f"[{idx:02d}/34] WARNING: {name} got 0 images!")
        manifest[name] = {"slug": slug, "images": saved_paths}
        with open(MANIFEST_PATH, "w", encoding="utf-8") as mf:
            json.dump(manifest, mf, ensure_ascii=False, indent=2)

    print("DONE. Total provinces in manifest:", len(manifest))


if __name__ == "__main__":
    main()
