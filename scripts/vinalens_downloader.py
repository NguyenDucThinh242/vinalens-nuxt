#!/usr/bin/env python3
"""
VinaLens downloader
-------------------
Tải 10 ảnh/tỉnh cho 34 tỉnh/thành (danh sách sau sáp nhập 2025) từ Wikimedia Commons,
đặt tên gọn gàng và nén thành một file ZIP.

Cách dùng:
    pip install requests
    python scripts/vinalens_downloader.py
    python scripts/vinalens_downloader.py --only "Huế" --only "Hà Nội"
    python scripts/vinalens_downloader.py --min-width 1600 --per-province 10
"""

import argparse
import itertools
import os
import re
import sys
import time
import unicodedata
import zipfile

import requests

USER_AGENT = "VinaLens-downloader/1.0 (personal project; contact: vinalens@example.com)"
API = "https://commons.wikimedia.org/w/api.php"

PROVINCES = {
    "Hà Nội": ["Hà Nội", "Hồ Hoàn Kiếm", "Văn Miếu Quốc Tử Giám", "Phố cổ Hà Nội"],
    "TP. Hồ Chí Minh": ["Thành phố Hồ Chí Minh", "Nhà thờ Đức Bà Sài Gòn", "Chợ Bến Thành", "Vũng Tàu", "Bình Dương"],
    "Hải Phòng": ["Hải Phòng", "Cát Bà", "Hải Dương", "Côn Sơn Kiếp Bạc"],
    "Đà Nẵng": ["Đà Nẵng", "Cầu Rồng Đà Nẵng", "Bà Nà Hills", "Hội An", "Thánh địa Mỹ Sơn"],
    "Cần Thơ": ["Cần Thơ", "Chợ nổi Cái Răng", "Sóc Trăng", "Hậu Giang"],
    "Huế": ["Huế", "Đại Nội Huế", "Chùa Thiên Mụ", "Lăng Khải Định"],
    "Tuyên Quang": ["Tuyên Quang", "Hà Giang", "Cao nguyên đá Đồng Văn", "Mã Pí Lèng"],
    "Lào Cai": ["Lào Cai", "Sa Pa", "Fansipan", "Mù Cang Chải", "Yên Bái"],
    "Thái Nguyên": ["Thái Nguyên", "Bắc Kạn", "Hồ Ba Bể", "Chè Tân Cương"],
    "Phú Thọ": ["Phú Thọ", "Đền Hùng", "Tam Đảo", "Vĩnh Phúc", "Mai Châu", "Hòa Bình"],
    "Bắc Ninh": ["Bắc Ninh", "Bắc Giang", "Chùa Bút Tháp", "Tây Yên Tử"],
    "Hưng Yên": ["Hưng Yên", "Thái Bình", "Phố Hiến"],
    "Ninh Bình": ["Ninh Bình", "Tràng An", "Tam Cốc", "Chùa Bái Đính", "Hà Nam", "Nam Định"],
    "Thanh Hóa": ["Thanh Hóa", "Sầm Sơn", "Thành nhà Hồ", "Pù Luông"],
    "Nghệ An": ["Nghệ An", "Cửa Lò", "Vườn quốc gia Pù Mát"],
    "Hà Tĩnh": ["Hà Tĩnh", "Thiên Cầm", "Hồng Lĩnh"],
    "Quảng Trị": ["Quảng Trị", "Quảng Bình", "Phong Nha", "Thành cổ Quảng Trị", "Động Thiên Đường"],
    "Quảng Ngãi": ["Quảng Ngãi", "Lý Sơn", "Kon Tum", "Măng Đen"],
    "Gia Lai": ["Gia Lai", "Quy Nhơn", "Kỳ Co", "Biển Hồ Pleiku", "Bình Định"],
    "Khánh Hòa": ["Khánh Hòa", "Nha Trang", "Ninh Thuận", "Cam Ranh"],
    "Lâm Đồng": ["Lâm Đồng", "Đà Lạt", "Mũi Né", "Phú Quý", "Đắk Nông"],
    "Đắk Lắk": ["Đắk Lắk", "Buôn Ma Thuột", "Phú Yên", "Gành Đá Đĩa"],
    "Đồng Nai": ["Đồng Nai", "Vườn quốc gia Cát Tiên", "Bình Phước"],
    "Tây Ninh": ["Tây Ninh", "Núi Bà Đen", "Tòa thánh Tây Ninh", "Long An"],
    "Vĩnh Long": ["Vĩnh Long", "Bến Tre", "Trà Vinh", "Cù lao An Bình"],
    "Đồng Tháp": ["Đồng Tháp", "Tràm Chim", "Làng hoa Sa Đéc", "Tiền Giang"],
    "Cà Mau": ["Cà Mau", "Mũi Cà Mau", "Bạc Liêu", "U Minh Hạ"],
    "An Giang": ["An Giang", "Phú Quốc", "Rừng tràm Trà Sư", "Núi Sam Châu Đốc", "Kiên Giang"],
    "Quảng Ninh": ["Quảng Ninh", "Vịnh Hạ Long", "Yên Tử", "Cô Tô"],
    "Lạng Sơn": ["Lạng Sơn", "Mẫu Sơn", "Động Tam Thanh"],
    "Cao Bằng": ["Cao Bằng", "Thác Bản Giốc", "Pác Bó"],
    "Lai Châu": ["Lai Châu", "Đèo Ô Quy Hồ", "Sìn Hồ", "Phong Thổ"],
    "Điện Biên": ["Điện Biên", "Điện Biên Phủ", "Mường Phăng"],
    "Sơn La": ["Sơn La", "Mộc Châu", "Đèo Pha Đin"],
}

BAD_WORDS = (
    "map", "bản đồ", "logo", "flag", "emblem", "coat of arms", "seal", "stamp",
    "diagram", "chart", "poster", "banknote", "icon", "locator", "location",
    "scan", "document", "screenshot", "signature", "plan of", "census",
)


def slugify(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    text = re.sub(r"[^A-Za-z0-9]+", "_", text).strip("_")
    return text


def api_get(session, params, retries=5):
    for attempt in range(retries):
        try:
            r = session.get(API, params=params, timeout=30)
            if r.status_code in (429, 503):
                time.sleep(3 * (attempt + 1))
                continue
            r.raise_for_status()
            return r.json()
        except (requests.RequestException, ValueError):
            time.sleep(2 * (attempt + 1))
    return {}


def search_term(session, term, min_width, pages=2, limit=50):
    found = []
    for page in range(pages):
        data = api_get(session, {
            "action": "query",
            "format": "json",
            "generator": "search",
            "gsrsearch": f"{term} filetype:bitmap",
            "gsrnamespace": 6,
            "gsrlimit": limit,
            "gsroffset": page * limit,
            "prop": "imageinfo",
            "iiprop": "url|size|mime",
            "iiurlwidth": 2400,
        })
        pages_data = (data.get("query") or {}).get("pages") or {}
        for p in sorted(pages_data.values(), key=lambda x: x.get("index", 0)):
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
            if w < min_width or w < h:
                continue
            url = info.get("thumburl") or info.get("url")
            if url:
                found.append({"title": title, "url": url, "mime": info["mime"]})
        time.sleep(0.4)
    return found


def collect_candidates(session, terms, min_width):
    per_term = [search_term(session, t, min_width) for t in terms]
    seen, merged = set(), []
    for group in itertools.zip_longest(*per_term):
        for item in group:
            if item and item["title"] not in seen:
                seen.add(item["title"])
                merged.append(item)
    return merged


def download(session, url, dest, retries=4):
    for attempt in range(retries):
        try:
            with session.get(url, stream=True, timeout=60) as r:
                if r.status_code in (429, 503):
                    time.sleep(4 * (attempt + 1))
                    continue
                r.raise_for_status()
                tmp = dest + ".part"
                with open(tmp, "wb") as f:
                    for chunk in r.iter_content(65536):
                        f.write(chunk)
            with open(tmp, "rb") as f:
                head = f.read(8)
            ok_magic = head.startswith(b"\xff\xd8") or head.startswith(b"\x89PNG")
            if not ok_magic or os.path.getsize(tmp) < 50_000:
                os.remove(tmp)
                return False
            os.replace(tmp, dest)
            return True
        except requests.RequestException:
            time.sleep(2 * (attempt + 1))
    return False


def existing_count(folder):
    if not os.path.isdir(folder):
        return 0
    return sum(1 for f in os.listdir(folder) if f.lower().endswith((".jpg", ".png")))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="VinaLens", help="thư mục đầu ra")
    ap.add_argument("--per-province", type=int, default=10)
    ap.add_argument("--min-width", type=int, default=1600)
    ap.add_argument("--only", action="append", help="chỉ chạy các tỉnh này (lặp được)")
    ap.add_argument("--no-zip", action="store_true")
    args = ap.parse_args()

    session = requests.Session()
    session.headers["User-Agent"] = USER_AGENT

    names = list(PROVINCES)
    if args.only:
        names = [n for n in names if n in args.only]
        if not names:
            sys.exit("Không khớp tên tỉnh nào. Hãy gõ đúng tên có dấu, ví dụ: --only \"Huế\"")

    os.makedirs(args.out, exist_ok=True)
    shortfalls = []

    for idx, name in enumerate(PROVINCES, start=1):
        if name not in names:
            continue
        slug = slugify(name)
        folder = os.path.join(args.out, f"{idx:02d}_{slug}")
        os.makedirs(folder, exist_ok=True)

        have = existing_count(folder)
        if have >= args.per_province:
            print(f"[{idx:02d}] {name}: đã đủ {have} ảnh, bỏ qua")
            continue

        print(f"[{idx:02d}] {name}: đang tìm ảnh...")
        candidates = collect_candidates(session, PROVINCES[name], args.min_width)
        print(f"      {len(candidates)} ứng viên")

        saved = have
        for c in candidates:
            if saved >= args.per_province:
                break
            ext = ".png" if c["mime"] == "image/png" else ".jpg"
            dest = os.path.join(folder, f"{slug}_{saved + 1:02d}{ext}")
            if download(session, c["url"], dest):
                saved += 1
                print(f"      tải {saved}/{args.per_province}: {os.path.basename(dest)}")
            time.sleep(0.6)

        if saved < args.per_province:
            shortfalls.append((name, saved))
            print(f"      ! chỉ lấy được {saved}/{args.per_province}")

    if not args.no_zip:
        zip_path = args.out.rstrip("/\\") + ".zip"
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
            for root, _, files in os.walk(args.out):
                for f in files:
                    full = os.path.join(root, f)
                    z.write(full, os.path.relpath(full, os.path.dirname(args.out) or "."))
        print(f"\nĐã tạo {zip_path}")

    if shortfalls:
        print("\nTỉnh còn thiếu ảnh (chạy lại script hoặc giảm --min-width, ví dụ 1200):")
        for n, c in shortfalls:
            print(f"  - {n}: {c}/{args.per_province}")
    else:
        print("Hoàn tất, đủ ảnh cho tất cả các tỉnh đã chọn.")


if __name__ == "__main__":
    main()
