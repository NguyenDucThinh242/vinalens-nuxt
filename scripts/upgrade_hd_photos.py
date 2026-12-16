#!/usr/bin/env python3
"""
Nâng cấp toàn bộ 180 ảnh du lịch VINALENS lên chuẩn HD 720p -> 4K (1280px - 3840px),
lọc bỏ ảnh mờ/nhỏ/lệch chủ đề, ưu tiên ảnh phong cảnh & văn hoá sắc nét, rực rỡ.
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
HEADERS = {"User-Agent": "VinaLens-4KBuilder/4.0 (https://vinalens.pages.dev)"}
OUT_DIR = os.path.join("public", "images", "provinces")
POSTS_PATH = os.path.join("server", "data", "posts.json")
TITLES_PATH = os.path.join("scripts", "province_titles_manifest.json")
IMAGES_MANIFEST_PATH = os.path.join("scripts", "province_images_manifest.json")
SQL_PATH = "supabase-real-images.sql"

# Ảnh đã kiểm chứng đẹp & đúng tỉnh từ manifest cũ (sẽ tải lại bản gốc 2K-4K)
VERIFIED_KEEP = {
    "an-giang-03.jpg": "File:Hon Thom Cable Car aerial view Phu Quoc Island Vietnam.jpg",
    "an-giang-04.jpg": "File:Tra su, Tinh bien An giang - panoramio.jpg",
    "an-giang-05.jpg": "File:Bai-sao-phu-quoc-tuonglamphotos.jpg",
    "bac-ninh-04.jpg": "File:20210611 Entrance of Dong-Ho Village.jpg",
    "bac-ninh-06.jpg": "File:Chùa Vĩnh Nghiêm (lư hương đá).jpg",
    "ca-mau-03.jpg": "File:Mudflats in Dat Mui.jpg",
    "ca-mau-05.jpg": "File:Chợ Đất Mũi.jpg",
    "can-tho-03.jpg": "File:Ninh Kieu Quay.jpg",
    "can-tho-04.jpg": "File:Chua soc trang.jpg",
    "cao-bang-03.jpg": "File:Ban Gioc waterfalls 1.jpg",
    "cao-bang-04.jpg": "File:Ban Gioc waterfalls 3.jpg",
    "cao-bang-05.jpg": "File:Ban Gioc waterfalls 2.jpg",
    "da-nang-03.jpg": "File:My Khe Beach Danang Highrises.jpg",
    "da-nang-04.jpg": "File:2024 - Mỹ Sơn Sanctuary Temple E7 - img 01.jpg",
    "da-nang-05.jpg": "File:Golden Bridge (Vietnam).jpg",
    "da-nang-06.jpg": "File:Golden Bridge Ba Na Hills aerial sunset Da Nang Vietnam.jpg",
    "dak-lak-03.jpg": "File:Gành Đá Đĩa - Phú Yên.jpg",
    "dak-lak-04.jpg": "File:Thác Dray Nur-Buôn Ma Thuật - panoramio.jpg",
    "dak-lak-05.jpg": "File:Thác Dray Sap-Dak Nông - panoramio.jpg",
    "dien-bien-03.jpg": "File:The Museum of Dien Bien Phu Victory (front, 2022).jpg",
    "dien-bien-05.jpg": "File:Detail of Rice Paddy - Dien Bien Phu - Vietnam (48159144451).jpg",
    "dong-nai-02.jpg": "File:Bên hồ trị an - panoramio.jpg",
    "dong-nai-03.jpg": "File:Bửu Long, Bien Hoa, Dong Nai, Vietnam - panoramio (11).jpg",
    "dong-nai-05.jpg": "File:Bửu Long, Bien Hoa, Dong Nai, Vietnam - panoramio (8).jpg",
    "dong-thap-03.jpg": "File:Xeo quyt.jpg",
    "dong-thap-04.jpg": "File:Xẻo quýt.jpg",
    "dong-thap-05.jpg": "File:Tràm chim, Tam nong, Dong Thap, vietnam - panoramio.jpg",
    "gia-lai-03.jpg": "File:Eo Gió - Nhơn Lý.jpg",
    "gia-lai-04.jpg": "File:Biển Hồ, TP Pleiku, Gia Lai.jpg",
    "gia-lai-05.jpg": "File:0040323 Thap Banh It complex, Nhon Hoa, Binh Dinh Vietnam 001.jpg",
    "ha-noi-03.jpg": "File:Hanoi Vietnam Shrine-at-Hoàn-Kiếm-Lake-01.jpg",
    "ha-noi-04.jpg": "File:Main gate of the Temple of Literature, Hanoi, Vietnam, 20240123 0929 3068.jpg",
    "ha-noi-05.jpg": "File:One Pillar Pagoda, Hanoi, Vietnam, 20240123 1122 3222.jpg",
    "ha-tinh-05.jpg": "File:Thiencam4.jpg",
    "hai-phong-03.jpg": "File:Lan Ha Bay and Ha Long Bay.jpg",
    "hai-phong-06.jpg": "File:Cat Ba Island, Vietnam.JPG",
    "hue-03.jpg": "File:Gate in Imperial City, Huế (III).jpg",
    "hue-04.jpg": "File:Hue Vietnam Tomb-of-Emperor-Minh-Mang-03a.jpg",
    "hue-05.jpg": "File:Vietnam, Hue, Imperial City of Hue, Enclosure.jpg",
    "hue-06.jpg": "File:Hue Vietnam Citadel-of-Huế-12.jpg",
    "hung-yen-05.jpg": "File:A model house at Ecopark Hưng Yên Vietnam.jpg",
    "hung-yen-06.jpg": "File:Gac chuong chua Keo 3.jpg",
    "khanh-hoa-03.jpg": "File:Arriving in Nha Trang - Vietnam.jpg",
    "khanh-hoa-04.jpg": "File:Vinh hy bay.jpg",
    "khanh-hoa-05.jpg": "File:Nha Trang, Vietnam - 53120927853.jpg",
    "lai-chau-03.jpg": "File:Đồi chè Ô Quý Hồ.jpg",
    "lai-chau-04.jpg": "File:Lai Châu Dam.JPG",
    "lam-dong-03.jpg": "File:Vendor at Datanla Waterfall, Da Lat.jpg",
    "lam-dong-04.jpg": "File:Da Lat Flower Park - lake.jpg",
    "lam-dong-05.jpg": "File:Lang Biang mountain in Da Lat Vietnam - panoramio (3).jpg",
    "lang-son-03.jpg": "File:Interior of Tam Thanh Cave - Lang Son - Vietnam - 03 (48141751071).jpg",
    "lang-son-04.jpg": "File:Interior of Tam Thanh Cave - Lang Son - Vietnam - 04 (48141776348).jpg",
    "lang-son-05.jpg": "File:Đền Kỳ Cùng 2.jpg",
    "lao-cai-03.jpg": "File:Tandem paragliding over golden rice terraces, Lim Mong, Mu Cang Chai.jpg",
    "lao-cai-04.jpg": "File:Water wheel in Cat Cat village, Sa Pa, Vietnam, 20240126 1142 3546.jpg",
    "lao-cai-05.jpg": "File:Road and paddy fields in Sa Pa, Vietnam, 20240126 1202 3586.jpg",
    "nghe-an-03.jpg": "File:Annamite range pu mat 2007 05.jpg",
    "nghe-an-04.jpg": "File:Giang River in Pu Mat National Park.jpg",
    "ninh-binh-03.jpg": "File:Trang An Landscape Complex, Ninh Binh Province, Vietnam, 20240202 1456 5313.jpg",
    "ninh-binh-04.jpg": "File:Stupas in Bái Đính Pagoda.JPG",
    "ninh-binh-05.jpg": "File:Tam Cốc-Bích Động in Ninh Binh province 2.jpg",
    "phu-tho-02.jpg": "File:Đại Đình, Tam Đảo, Vĩnh Phúc, Vietnam - panoramio.jpg",
    "phu-tho-03.jpg": "File:Thung Nai, Cao Phong, Hòa Bình, Vietnam - panoramio.jpg",
    "phu-tho-04.jpg": "File:Thac bac-tam dao.jpg",
    "phu-tho-05.jpg": "File:Đền Thờ Hùng Vương - Suối Tiên.jpg",
    "quang-ngai-05.jpg": "File:Ly Son Island 01 - panoramio.jpg",
    "quang-ngai-06.jpg": "File:Ly Son Island 15 - panoramio.jpg",
    "quang-ninh-04.jpg": "File:Sung Sot Cave, Ha Long Bay, Vietnam, 20240128 1607 3880.jpg",
    "quang-ninh-05.jpg": "File:Bai Chay beach, Ha Long, Vietnam, 20240129 0915 3958.jpg",
    "quang-ninh-06.jpg": "File:Chùa Lân.jpg",
    "quang-tri-03.jpg": "File:Thành cổ Quảng Trị 4.jpg",
    "quang-tri-04.jpg": "File:Phong Nha-Ke Bang cave3.jpg",
    "quang-tri-05.jpg": "File:Phongnhakebang2.jpg",
    "quang-tri-06.jpg": "File:Vào động Phong Nha.jpg",
    "son-la-03.jpg": "File:Tà Xùa in morning mist.png",
    "son-la-04.jpg": "File:Trên mây Tà Xùa - NKS.png",
    "son-la-05.jpg": "File:Núi non Tà Xùa 1 -NKS.jpg",
    "tay-ninh-03.jpg": "File:Lò Gò-Xa Mát 2026-07-05 115940.jpg",
    "tay-ninh-04.jpg": "File:The Cao Đài Tây Ninh Holy See (12110320163).jpg",
    "tay-ninh-05.jpg": "File:Ba Den Mountain summit temple illuminated night fog Tay Ninh Vietnam.jpg",
    "thai-nguyen-03.jpg": "File:Scene at Ba Be Lake - Ba Be - Vietnam - 02 (48096781746).jpg",
    "thai-nguyen-04.jpg": "File:Scene at Ba Be Lake - Ba Be - Vietnam - 01 (48096891367).jpg",
    "thai-nguyen-05.jpg": "File:Nui Coc Lake1.jpg",
    "thanh-hoa-03.jpg": "File:Cổng Bắc thành nhà Hồ .jpg",
    "thanh-hoa-05.jpg": "File:Sunset in Pu Luong- Nov 2025.jpg",
    "tp-ho-chi-minh-03.jpg": "File:Basílica de Nuestra Señora, Ciudad Ho Chi Minh, Vietnam, 2013-08-14, DD 03.JPG",
    "tp-ho-chi-minh-04.jpg": "File:Ben Thanh Market, Saigon (16099297403).jpg",
    "tp-ho-chi-minh-05.jpg": "File:Ben Thanh, Ciudad Ho Chi Minh, Vietnam, 2013-08-14, DD 06.JPG",
    "tp-ho-chi-minh-06.jpg": "File:Ho Chi MInh CIty - Notre-Dame Cathedral Basilica of Saigon.jpg",
    "tuyen-quang-03.jpg": "File:Mã Pí Lèng Pass, Vietnam.jpg",
    "tuyen-quang-05.jpg": "File:Karst@SinhLung DongVan HaGiang.jpg",
    "tuyen-quang-06.jpg": "File:Đồng Văn, Vietnam - 1.jpg",
    "vinh-long-03.jpg": "File:Ao Bà Om, Trà Vinh.jpg",
}

PROVINCE_QUERIES = {
    "Hà Nội": [
        "Hoan Kiem Lake Hanoi", "Hanoi Old Quarter", "West Lake Hanoi sunset",
        "Long Bien Bridge Hanoi", "Temple of Literature Hanoi", "St Joseph Cathedral Hanoi",
    ],
    "TP. Hồ Chí Minh": [
        "Ho Chi Minh City skyline", "Saigon Central Post Office", "Landmark 81 Saigon",
        "Vung Tau beach Vietnam", "Con Dao island Vietnam", "Bitexco Financial Tower Saigon",
    ],
    "Hải Phòng": [
        "Cat Ba Island Vietnam", "Lan Ha Bay Vietnam", "Hai Phong Opera House",
        "Hai Phong city Vietnam", "Do Son beach Hai Phong", "Con Son Kiếp Bạc Hai Duong",
    ],
    "Đà Nẵng": [
        "Dragon Bridge Da Nang", "Hoi An Ancient Town", "Ba Na Hills Da Nang",
        "Marble Mountains Da Nang", "Son Tra Peninsula Da Nang", "My Khe beach Da Nang",
    ],
    "Cần Thơ": [
        "Cai Rang floating market Can Tho", "Can Tho Bridge", "Binh Thuy ancient house",
        "Ninh Kieu Wharf Can Tho", "Soc Trang Khmer pagoda", "Mekong Delta Can Tho",
    ],
    "Huế": [
        "Imperial City Hue", "Thien Mu Pagoda Hue", "Khai Dinh Tomb Hue",
        "Perfume River Hue", "Trang Tien Bridge Hue", "Lap An Lagoon Hue",
    ],
    "Tuyên Quang": [
        "Ma Pi Leng Pass Ha Giang", "Nho Que River Ha Giang", "Dong Van Karst Plateau",
        "Lung Cu Flag Tower", "Hoang Su Phi terraced fields", "Na Hang Tuyen Quang",
    ],
    "Lào Cai": [
        "Sa Pa terraced fields", "Fansipan mountain Sa Pa", "Mu Cang Chai rice terraces",
        "O Quy Ho pass", "Ta Van Sa Pa Vietnam", "Muong Hoa valley Sa Pa",
    ],
    "Thái Nguyên": [
        "Ba Be Lake Bac Kan", "Tan Cuong tea hills Thai Nguyen", "Nui Coc Lake Thai Nguyen",
        "Thac Dau Dang Ba Be", "Tea plantation Thai Nguyen", "Bac Kan Vietnam landscape",
    ],
    "Phú Thọ": [
        "Hung Kings Temple Phu Tho", "Long Coc tea hills Phu Tho", "Mai Chau valley Hoa Binh",
        "Tam Dao Vinh Phuc Vietnam", "Hoa Binh lake Vietnam", "Thung Nai Hoa Binh",
    ],
    "Bắc Ninh": [
        "But Thap Pagoda Bac Ninh", "Dau Pagoda Bac Ninh", "Phat Tich Pagoda Bac Ninh",
        "Tay Yen Tu Bac Giang", "Vinh Nghiem Pagoda Bac Giang", "Dong Ho Bac Ninh",
    ],
    "Hưng Yên": [
        "Keo Pagoda Thai Binh", "Chua Chuong Hung Yen", "Pho Hien Hung Yen",
        "Ecopark Hung Yen", "Con Vanh Thai Binh", "Nom Village Hung Yen",
    ],
    "Ninh Bình": [
        "Tam Coc Bich Dong Ninh Binh", "Trang An Ninh Binh", "Hang Mua Ninh Binh",
        "Bai Dinh Pagoda Ninh Binh", "Phat Diem Cathedral Ninh Binh", "Van Long Ninh Binh",
    ],
    "Thanh Hóa": [
        "Pu Luong Nature Reserve", "Ho Dynasty Citadel", "Sam Son beach Thanh Hoa",
        "Suoi Ca Than Cam Luong", "Lam Kinh Thanh Hoa", "Pu Luong terraced fields",
    ],
    "Nghệ An": [
        "Cua Lo beach Nghe An", "Thanh Chuong tea island", "Pu Mat National Park",
        "Kim Lien Nghe An", "Khe Kem waterfall Pu Mat", "Nghe An Vietnam landscape",
    ],
    "Hà Tĩnh": [
        "Thien Cam beach Ha Tinh", "Huong Tich Pagoda Ha Tinh", "Ke Go lake Ha Tinh",
        "Ngang Pass Vietnam", "Vu Quang National Park", "Ha Tinh beach Vietnam",
    ],
    "Quảng Trị": [
        "Phong Nha Cave Quang Binh", "Paradise Cave Quang Binh", "Nhat Le beach Dong Hoi",
        "Son Doong Cave Vietnam", "Hien Luong Bridge Quang Tri", "Mooc Spring Quang Binh",
    ],
    "Quảng Ngãi": [
        "Ly Son Island Quang Ngai", "To Vo Gate Ly Son", "Kon Tum wooden church",
        "Mang Den Kon Tum", "Dak Bla river Kon Tum", "My Khe beach Quang Ngai",
    ],
    "Gia Lai": [
        "Ky Co beach Quy Nhon", "Eo Gio Quy Nhon", "Bien Ho Pleiku",
        "Chu Dang Ya volcano Gia Lai", "Quy Nhon beach Binh Dinh", "Ghenh Rang Quy Nhon",
    ],
    "Khánh Hòa": [
        "Nha Trang bay Vietnam", "Ponagar Cham Towers Nha Trang", "Vinh Hy Bay Ninh Thuan",
        "Po Klong Garai Cham Towers", "Hon Chong Nha Trang", "Cam Ranh beach Vietnam",
    ],
    "Lâm Đồng": [
        "Da Lat Xuan Huong Lake", "Mui Ne sand dunes Vietnam", "Langbiang Mountain Da Lat",
        "Cau Dat tea hill Da Lat", "Ta Dung Lake Dak Nong", "Tuyen Lam Lake Da Lat",
    ],
    "Đắk Lắk": [
        "Ganh Da Dia Phu Yen", "Dray Nur Waterfall", "Lak Lake Dak Lak",
        "Mui Dien Phu Yen", "Buon Ma Thuot Vietnam", "Bai Xep Phu Yen",
    ],
    "Đồng Nai": [
        "Cat Tien National Park", "Tri An Lake Dong Nai", "Buu Long Bien Hoa",
        "Chua Chan mountain Dong Nai", "Giang Dien Waterfall", "Nam Cat Tien Vietnam",
    ],
    "Tây Ninh": [
        "Ba Den Mountain Tay Ninh", "Cao Dai Temple Tay Ninh", "Dau Tieng Lake",
        "Tan Lap floating village Long An", "Ma Thien Lanh Tay Ninh", "Tay Ninh Vietnam landscape",
    ],
    "Vĩnh Long": [
        "Ben Tre Mekong Delta", "Tra Vinh Khmer pagoda", "Mang Thit brick kilns Vinh Long",
        "An Binh Island Vinh Long", "Co Chien river Mekong", "Mekong coconut canal Ben Tre",
    ],
    "Đồng Tháp": [
        "Sa Dec flower village", "Tram Chim National Park", "Lotus pond Dong Thap",
        "My Tho Tien Giang Mekong", "Vinh Trang Pagoda My Tho", "Dong Thap Muoi Vietnam",
    ],
    "Cà Mau": [
        "Cape Ca Mau Dat Mui", "Bac Lieu wind farm", "U Minh Ha forest",
        "Bac Lieu bird sanctuary", "Dat Mui mangrove Ca Mau", "Hon Khoai Ca Mau",
    ],
    "An Giang": [
        "Phu Quoc Island sunset", "Tra Su Cajuput Forest", "Ta Pa paddy field An Giang",
        "Chau Doc Sam Mountain", "Phu Quoc beach Vietnam", "Bung Binh Thien An Giang",
    ],
    "Quảng Ninh": [
        "Ha Long Bay Vietnam", "Ti Top Island Ha Long", "Yen Tu Mountain",
        "Co To Island Quang Ninh", "Binh Lieu Quang Ninh", "Titop viewpoint Ha Long",
    ],
    "Lạng Sơn": [
        "Bac Son Valley Lang Son", "Mau Son mountain Lang Son", "Tam Thanh Cave Lang Son",
        "Lang Son Vietnam landscape", "Chi Lang Pass Lang Son", "To Thi Lang Son",
    ],
    "Cao Bằng": [
        "Ban Gioc Waterfall Cao Bang", "Angel Eye Mountain Cao Bang", "Thang Hen Lake Cao Bang",
        "Pac Bo Cao Bang", "Nguom Ngao Cave", "Cao Bang Vietnam terraced fields",
    ],
    "Lai Châu": [
        "O Quy Ho Pass", "Sin Suoi Ho Lai Chau", "Than Uyen terraced fields",
        "Sin Ho Lai Chau", "Pu Sam Cap Lai Chau", "Lai Chau mountain Vietnam",
    ],
    "Điện Biên": [
        "Pha Din Pass Vietnam", "Muong Thanh valley Dien Bien", "Pa Khoang Lake Dien Bien",
        "A Pa Chai Dien Bien", "Dien Bien Phu Vietnam landscape", "Hoa ban Dien Bien",
    ],
    "Sơn La": [
        "Moc Chau tea hills", "Ta Xua clouds Son La", "Dai Yem Waterfall Moc Chau",
        "Moc Chau plum blossom", "Hang Tau Moc Chau", "Son La Vietnam landscape",
    ],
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
    "altar", "motorbike", "alley", "svg", "badge", "museum", "statue", "artifact",
    "painting", "newspaper", "ticket", "chuối", "banana", "san jorge", "puerto",
    "khách sạn", "hotel", "đang giải tỏa", "chua giai toa", "unpaved"
)

VI_TITLE_HINTS = {
    "hoan kiem": "Hồ Hoàn Kiếm thơ mộng",
    "temple of literature": "Văn Miếu – Quốc Tử Giám",
    "one pillar": "Chùa Một Cột cổ kính",
    "west lake": "Hoàng hôn Hồ Tây",
    "long bien": "Cầu Long Biên lịch sử",
    "old quarter": "Phố cổ Hà Nội",
    "st joseph": "Nhà thờ Lớn Hà Nội",
    "notre-dame": "Nhà thờ Đức Bà Sài Gòn",
    "nuestra señora": "Nhà thờ Đức Bà Sài Gòn",
    "ben thanh": "Chợ Bến Thành Sài Gòn",
    "landmark 81": "Toàn cảnh Landmark 81",
    "post office": "Bưu điện Trung tâm Sài Gòn",
    "vung tau": "Biển xanh Vũng Tàu",
    "con dao": "Biển đảo Côn Đảo hoang sơ",
    "lan ha": "Vịnh Lan Hạ xanh ngọc",
    "cat ba": "Quần đảo Cát Bà kỳ vĩ",
    "opera house": "Nhà hát lớn Hải Phòng",
    "dragon bridge": "Cầu Rồng Đà Nẵng rực sáng",
    "golden bridge": "Cầu Vàng Bà Nà Hills",
    "my khe": "Bãi biển Mỹ Khê",
    "my son": "Thánh địa Mỹ Sơn cổ kính",
    "hoi an": "Phố cổ Hội An rực rỡ đèn lồng",
    "marble mountain": "Danh thắng Ngũ Hành Sơn",
    "son tra": "Bán đảo Sơn Trà xanh biếc",
    "ninh kieu": "Bến Ninh Kiều bên sông Hậu",
    "cai rang": "Chợ nổi Cái Răng bình minh",
    "soc trang": "Chùa Khmer rực rỡ sắc màu",
    "can tho bridge": "Cầu Cần Thơ vươn mình qua sông Hậu",
    "binh thuy": "Nhà cổ Bình Thuỷ",
    "imperial city": "Đại Nội Huế uy nghiêm",
    "citadel": "Kinh thành cổ kính",
    "thien mu": "Chùa Thiên Mụ bên sông Hương",
    "minh mang": "Lăng Minh Mạng trầm mặc",
    "khai dinh": "Lăng Khải Định tinh xảo",
    "trang tien": "Cầu Tràng Tiền thơ mộng",
    "perfume river": "Dòng sông Hương êm đềm",
    "ma pi leng": "Đèo Mã Pí Lèng hùng vĩ",
    "nho que": "Sông Nho Quế hẻm Tu Sản",
    "dong van": "Cao nguyên đá Đồng Văn",
    "lung cu": "Cột cờ Lũng Cú nơi địa đầu",
    "hoang su phi": "Ruộng bậc thang Hoàng Su Phì",
    "mu cang chai": "Mùa vàng ruộng bậc thang Mù Cang Chải",
    "sa pa": "Thung lũng Sa Pa mờ sương",
    "cat cat": "Bản Cát Cát bình yên",
    "fansipan": "Đỉnh Fansipan giữa biển mây",
    "o quy ho": "Đèo Ô Quy Hồ kỳ vĩ",
    "ba be": "Hồ Ba Bể xanh trong giữa đại ngàn",
    "nui coc": "Hồ Núi Cốc thơ mộng",
    "tan cuong": "Đồi chè Tân Cương xanh mướt",
    "tam dao": "Thị trấn Tam Đảo mờ sương",
    "thung nai": "Vịnh Thung Nai bình yên",
    "hung vuong": "Đền Hùng đất Tổ linh thiêng",
    "long coc": "Đồi chè Long Cốc bát úp",
    "mai chau": "Thung lũng Mai Châu xanh mát",
    "dong-ho": "Làng tranh dân gian Đông Hồ",
    "vinh nghiem": "Chùa Vĩnh Nghiêm cổ kính",
    "but thap": "Chùa Bút Tháp kiến trúc cổ",
    "phat tich": "Chùa Phật Tích thanh tịnh",
    "chua keo": "Chùa Keo kiến trúc gỗ cổ",
    "ecopark": "Không gian xanh bên sông",
    "trang an": "Quần thể danh thắng Tràng An",
    "tam coc": "Tam Cốc – Bích Động mùa lúa chín",
    "bai dinh": "Quần thể Chùa Bái Đính",
    "hang mua": "Đỉnh Hang Múa nhìn xuống Tam Cốc",
    "phat diem": "Nhà thờ đá Phát Diệm",
    "pu luong": "Ruộng bậc thang Pù Luông",
    "thanh nha ho": "Thành Nhà Hồ di sản đá",
    "thành nhà hồ": "Thành Nhà Hồ di sản đá",
    "sam son": "Bãi biển Sầm Sơn rực nắng",
    "pu mat": "Rừng nguyên sinh Pù Mát",
    "cua lo": "Biển Cửa Lò sóng êm",
    "thanh chuong": "Đảo chè Thanh Chương",
    "thiencam": "Biển Thiên Cầm trong xanh",
    "thien cam": "Biển Thiên Cầm trong xanh",
    "phong nha": "Động Phong Nha kỳ ảo",
    "paradise cave": "Động Thiên Đường tráng lệ",
    "son doong": "Hang Sơn Đoòng kỳ vĩ",
    "nhat le": "Bãi biển Nhật Lệ bình yên",
    "ly son": "Đảo Lý Sơn sóng vỗ ghềnh đá",
    "mang den": "Rừng thông Măng Đen mát lành",
    "kon tum": "Nhà thờ gỗ Kon Tum",
    "eo gió": "Eo Gió – Nhơn Lý hùng vĩ",
    "eo gio": "Eo Gió – Nhơn Lý hùng vĩ",
    "biển hồ": "Biển Hồ Pleiku xanh thẳm",
    "bien ho": "Biển Hồ Pleiku xanh thẳm",
    "ky co": "Biển Kỳ Co nước xanh ngọc",
    "banh it": "Tháp Chăm Bánh Ít cổ kính",
    "nha trang": "Vịnh biển Nha Trang rực nắng",
    "vinh hy": "Vịnh Vĩnh Hy xanh ngọc",
    "ponagar": "Tháp Bà Ponagar cổ kính",
    "po klong garai": "Tháp Chăm Po Klong Garai",
    "datanla": "Thác Datanla giữa rừng thông",
    "da lat": "Đà Lạt mộng mơ ngàn hoa",
    "lang biang": "Đỉnh Langbiang đại ngàn",
    "langbiang": "Đỉnh Langbiang đại ngàn",
    "mui ne": "Đồi cát bay Mũi Né rực nắng",
    "ta dung": "Hồ Tà Đùng – Vịnh Hạ Long Tây Nguyên",
    "gành đá đĩa": "Gành Đá Đĩa kỳ quan bazan",
    "dray nur": "Thác Dray Nur tung bọt trắng",
    "dray sap": "Thác Dray Sáp hùng vĩ",
    "mui dien": "Mũi Điện đón bình minh cực Đông",
    "trị an": "Hồ Trị An bình minh yên ả",
    "bửu long": "Khu danh thắng Bửu Long",
    "cat tien": "Rừng nguyên sinh Cát Tiên",
    "ba den": "Đỉnh Núi Bà Đen trên mây",
    "cao đài": "Toà Thánh Tây Ninh rực rỡ",
    "cao dai": "Toà Thánh Tây Ninh rực rỡ",
    "lò gò": "Vườn quốc gia Lò Gò – Xa Mát",
    "ao bà om": "Ao Bà Om xanh mát cổ thụ",
    "ben tre": "Xứ dừa Bến Tre sông nước",
    "xeo quyt": "Rừng tràm Xẻo Quýt xanh thẳm",
    "xẻo quýt": "Rừng tràm Xẻo Quýt xanh thẳm",
    "tràm chim": "Vườn quốc gia Tràm Chim",
    "sa dec": "Làng hoa Sa Đéc rực rỡ",
    "dat mui": "Đất Mũi Cà Mau cực Nam",
    "đất mũi": "Đất Mũi Cà Mau cực Nam",
    "bac lieu": "Cánh đồng điện gió Bạc Liêu",
    "hon thom": "Cáp treo Hòn Thơm vượt biển Phú Quốc",
    "tra su": "Rừng tràm Trà Sư xanh ngút ngàn",
    "bai-sao": "Bãi Sao Phú Quốc cát trắng mịn",
    "phu quoc": "Hoàng hôn đảo ngọc Phú Quốc",
    "ha long": "Vịnh Hạ Long kỳ quan thiên nhiên",
    "sung sot": "Hang Sửng Sốt kỳ ảo trên vịnh Hạ Long",
    "bai chay": "Bãi biển Bãi Cháy Hạ Long",
    "chùa lân": "Thiền viện Trúc Lâm Yên Tử",
    "yen tu": "Non thiêng Yên Tử trong mây",
    "co to": "Đảo Cô Tô biển xanh cát trắng",
    "binh lieu": "Sống lưng khủng long Bình Liêu",
    "tam thanh": "Động Tam Thanh kỳ vĩ",
    "kỳ cùng": "Sông Kỳ Cùng xứ Lạng",
    "bac son": "Thung lũng Bắc Sơn mùa lúa chín",
    "mau son": "Đỉnh Mẫu Sơn mờ sương",
    "ban gioc": "Thác Bản Giốc hùng vĩ biên cương",
    "angel eye": "Núi Mắt Thần Cao Bằng",
    "thang hen": "Hồ Thang Hen xanh biếc",
    "tà xùa": "Biển mây Tà Xùa bồng bềnh",
    "ta xua": "Biển mây Tà Xùa bồng bềnh",
    "moc chau": "Đồi chè xanh ngát Mộc Châu",
    "lai châu": "Non nước Lai Châu hùng vĩ",
    "dien bien": "Cánh đồng Mường Thanh Điện Biên",
    "pha din": "Đèo Pha Đin uốn lượn",
    "tam cốc": "Tam Cốc mùa lúa vàng",
}


def slugify_vi(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def make_clean_title(wm_title: str, province: str, idx: int) -> str:
    low = wm_title.lower()
    for key, label in VI_TITLE_HINTS.items():
        if key in low:
            if province.lower() in label.lower():
                return label
            return f"{label} — {province}"
    # Fallback clean from filename
    name = wm_title.replace("File:", "")
    name = re.sub(r"\.[a-zA-Z0-9]+$", "", name)
    name = re.sub(r"\s*-?\s*panoramio.*$", "", name, flags=re.I)
    name = re.sub(r"\s*\(\d{6,}\)$", "", name)
    name = re.sub(r"\b20\d{6}\s+\d{4}\s+\d{4}\b", "", name)
    name = re.sub(r"[_-]+", " ", name).strip(" ,.-")
    if len(name) < 6 or len(name) > 70:
        return f"Cảnh đẹp du lịch {province} · Góc nhìn #{idx}"
    if province.lower() in name.lower():
        return name
    return f"{name} — {province}"


def get_image_info_batch(session, titles):
    out = {}
    for i in range(0, len(titles), 40):
        chunk = titles[i:i+40]
        r = session.get(API, params={
            "action": "query", "format": "json", "titles": "|".join(chunk),
            "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": 3200
        }, timeout=25).json()
        pages = (r.get("query") or {}).get("pages") or {}
        norm = {n["from"]: n["to"] for n in (r.get("query") or {}).get("normalized") or []}
        by_t = {}
        for p in pages.values():
            info = (p.get("imageinfo") or [None])[0]
            if info:
                by_t[p.get("title")] = info
        for t in chunk:
            nt = norm.get(t, t)
            if nt in by_t:
                out[t] = by_t[nt]
    return out


def search_hd_candidates(session, term, limit=30):
    for attempt in range(3):
        try:
            r = session.get(API, params={
                "action": "query", "format": "json", "generator": "search",
                "gsrsearch": f"{term} filetype:bitmap", "gsrnamespace": 6, "gsrlimit": limit,
                "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": 3200,
            }, timeout=25).json()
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
                short_s, long_s = min(w, h), max(w, h)
                if short_s < 720 or long_s < 1280:
                    continue
                ratio = w / max(h, 1)
                if ratio < 0.58 or ratio > 1.95:
                    continue
                # Score: prefer >=1080p, non-panoramio, higher resolution
                is_pano = 1 if "panoramio" in low else 0
                tier = 2 if (short_s >= 1080 and long_s >= 1920) else (1 if short_s >= 900 else 0)
                dl_url = info.get("url") if long_s <= 3840 else (info.get("thumburl") or info.get("url"))
                out.append({
                    "title": title,
                    "w": w, "h": h,
                    "url": dl_url,
                    "score": (tier, 1 - is_pano, min(long_s, 3840)),
                })
            return out
        except Exception:
            time.sleep(1.5 * (attempt + 1))
    return []


def download_and_validate_hd(session, url, dest, seen_hashes, allow_relaxed_sat=False):
    try:
        resp = session.get(url, timeout=35)
        if resp.status_code in (429, 503):
            time.sleep(3)
            resp = session.get(url, timeout=35)
        resp.raise_for_status()
        im = Image.open(io.BytesIO(resp.content))
        if im.mode in ("RGBA", "P", "LA"):
            bg = Image.new("RGB", im.size, (255, 255, 255))
            bg.paste(im, mask=im.split()[-1] if im.mode in ("RGBA", "LA") else None)
            im = bg
        elif im.mode != "RGB":
            im = im.convert("RGB")

        w, h = im.size
        if min(w, h) < 720 or max(w, h) < 1280:
            return None

        # Cap at 4K (3840px) — never upscale, keep 720p..4K!
        if max(w, h) > 3840:
            im.thumbnail((3840, 3840), Image.Resampling.LANCZOS)
            w, h = im.size

        # Check visual quality: saturation & contrast on a fast sample
        sample = im.copy()
        sample.thumbnail((400, 400))
        hsv = sample.convert("HSV")
        s_mean = ImageStat.Stat(hsv.split()[1]).mean[0]
        v_stat = ImageStat.Stat(hsv.split()[2])
        v_mean, v_std = v_stat.mean[0], v_stat.stddev[0]

        min_sat = 28 if allow_relaxed_sat else 42
        if s_mean < min_sat or v_std < 32 or v_mean < 45 or v_mean > 225:
            return None

        # Save progressive JPEG, keeping file size brisk (target <= 950KB at 2K-4K)
        quality = 86
        data = b""
        for q in (86, 82, 78):
            buf = io.BytesIO()
            im.save(buf, format="JPEG", quality=q, optimize=True, progressive=True)
            data = buf.getvalue()
            if len(data) <= 950 * 1024:
                break
        if len(data) > 1300 * 1024 and max(w, h) > 2560:
            im.thumbnail((2560, 2560), Image.Resampling.LANCZOS)
            w, h = im.size
            buf = io.BytesIO()
            im.save(buf, format="JPEG", quality=84, optimize=True, progressive=True)
            data = buf.getvalue()

        if len(data) < 60000:
            return None

        h_md5 = hashlib.md5(data).hexdigest()
        if h_md5 in seen_hashes:
            return None
        seen_hashes.add(h_md5)

        with open(dest, "wb") as f:
            f.write(data)
        return (w, h, len(data) // 1024)
    except Exception:
        return None


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    posts = json.load(open(POSTS_PATH, encoding="utf-8"))
    session = requests.Session()
    session.headers.update(HEADERS)

    # Map existing slots per province from posts.json
    slots_by_prov = {}
    for post in posts:
        prov = post["province"]
        fname = os.path.basename(post["image"])
        slots_by_prov.setdefault(prov, []).append((fname, post))

    # Batch-fetch info for VERIFIED_KEEP
    keep_titles = list(set(VERIFIED_KEEP.values()))
    keep_info = get_image_info_batch(session, keep_titles)

    seen_hashes = set()
    used_wm_titles = set()
    new_titles_manifest = {}
    new_images_manifest = {}
    upgraded_stats = []

    for idx, (prov, slot_list) in enumerate(sorted(slots_by_prov.items()), 1):
        slug = slugify_vi(prov)
        slot_list.sort(key=lambda x: x[0])
        prov_imgs = []

        # Build pool of fresh HD candidates lazily only if needed
        fresh_pool = None

        for s_idx, (fname, post) in enumerate(slot_list, 1):
            dest = os.path.join(OUT_DIR, fname)
            done = False

            # 1) Try VERIFIED_KEEP at 2K-4K first
            if fname in VERIFIED_KEEP:
                wm_t = VERIFIED_KEEP[fname]
                info = keep_info.get(wm_t)
                if info and wm_t not in used_wm_titles:
                    w0, h0 = info.get("width", 0), info.get("height", 0)
                    if min(w0, h0) >= 720 and max(w0, h0) >= 1280:
                        dl_url = info.get("url") if max(w0, h0) <= 3840 else (info.get("thumburl") or info.get("url"))
                        res = download_and_validate_hd(session, dl_url, dest, seen_hashes, allow_relaxed_sat=True)
                        if res:
                            used_wm_titles.add(wm_t)
                            new_titles_manifest[fname] = wm_t
                            post["title"] = make_clean_title(wm_t, prov, s_idx)
                            upgraded_stats.append((fname, res[0], res[1], res[2], "KEPT-4K"))
                            prov_imgs.append(f"/images/provinces/{fname}")
                            print(f"[{idx:02d}/34] {fname}: {res[0]}x{res[1]} ({res[2]}KB) [KEPT-HD] <- {wm_t}")
                            done = True

            # 2) Otherwise search fresh HD/4K travel photos for this province
            if not done:
                if fresh_pool is None:
                    terms = PROVINCE_QUERIES.get(prov, [f"{prov} Vietnam landscape"])
                    per_term = [search_hd_candidates(session, t, limit=25) for t in terms]
                    merged = []
                    seen_t = set(used_wm_titles)
                    for grp in itertools.zip_longest(*per_term):
                        for item in grp:
                            if item and item["title"] not in seen_t:
                                seen_t.add(item["title"])
                                merged.append(item)
                    # Sort best tier & non-panoramio up while keeping term diversity
                    merged.sort(key=lambda x: x["score"], reverse=True)
                    fresh_pool = merged

                while fresh_pool:
                    cand = fresh_pool.pop(0)
                    if cand["title"] in used_wm_titles:
                        continue
                    res = download_and_validate_hd(session, cand["url"], dest, seen_hashes, allow_relaxed_sat=False)
                    if res:
                        used_wm_titles.add(cand["title"])
                        new_titles_manifest[fname] = cand["title"]
                        post["title"] = make_clean_title(cand["title"], prov, s_idx)
                        upgraded_stats.append((fname, res[0], res[1], res[2], "FRESH-HD"))
                        prov_imgs.append(f"/images/provinces/{fname}")
                        print(f"[{idx:02d}/34] {fname}: {res[0]}x{res[1]} ({res[2]}KB) [FRESH-HD] <- {cand['title']}")
                        done = True
                        break
                    time.sleep(0.15)

                # Relax saturation slightly if still unfilled
                if not done:
                    extra_terms = [f"{prov} Vietnam", f"{slug.replace('-', ' ')} Vietnam"]
                    for et in extra_terms:
                        for cand in search_hd_candidates(session, et, limit=30):
                            if cand["title"] in used_wm_titles:
                                continue
                            res = download_and_validate_hd(session, cand["url"], dest, seen_hashes, allow_relaxed_sat=True)
                            if res:
                                used_wm_titles.add(cand["title"])
                                new_titles_manifest[fname] = cand["title"]
                                post["title"] = make_clean_title(cand["title"], prov, s_idx)
                                upgraded_stats.append((fname, res[0], res[1], res[2], "FALLBACK-HD"))
                                prov_imgs.append(f"/images/provinces/{fname}")
                                print(f"[{idx:02d}/34] {fname}: {res[0]}x{res[1]} ({res[2]}KB) [FALLBACK-HD] <- {cand['title']}")
                                done = True
                                break
                        if done:
                            break

            if not done:
                print(f"WARNING: Could not upgrade {fname}!")
            time.sleep(0.12)

        new_images_manifest[prov] = {"slug": slug, "images": sorted(prov_imgs)}

    # Save updated posts.json, manifests, and SQL
    json.dump(posts, open(POSTS_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    json.dump(new_titles_manifest, open(TITLES_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    json.dump(new_images_manifest, open(IMAGES_MANIFEST_PATH, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # Regenerate supabase-real-images.sql cleanly
    sql_lines = ["-- Đồng bộ 180 ảnh du lịch thật chuẩn HD 720p-4K (mỗi ảnh 1 khung Pinterest)", "DELETE FROM public.posts WHERE user_id IS NULL;"]
    for p in posts:
        def esc(val: str) -> str:
            return val.replace("'", "''")
        slug_val = f"{slugify_vi(p['province'])}-{p['id']}"
        img_url = "/" + p["image"].lstrip("/")
        imgs_json = json.dumps(p["images"], ensure_ascii=False)
        sql_lines.append(
            "INSERT INTO public.posts (title, slug, location, province, region, category, image_url, images, image_effect, author_name, description) VALUES ("
            f"'{esc(p['title'])}', '{esc(slug_val)}', '{esc(p['location'])}', '{esc(p['province'])}', "
            f"'{esc(p['region'])}', '{esc(p['category'])}', '{esc(img_url)}', '{esc(imgs_json)}'::jsonb, "
            f"'none', '{esc(p['author'])}', '{esc(p['desc'])}');"
        )
    with open(SQL_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(sql_lines) + "\n")

    # Print final summary
    total = len(upgraded_stats)
    hd720 = sum(1 for _, w, h, _, _ in upgraded_stats if min(w, h) >= 720 and max(w, h) >= 1280)
    fhd1080 = sum(1 for _, w, h, _, _ in upgraded_stats if min(w, h) >= 1080 and max(w, h) >= 1920)
    total_mb = sum(kb for _, _, _, kb, _ in upgraded_stats) / 1024
    print(f"\n=== DONE ===\nUpgraded: {total}/180 | >=720p: {hd720} | >=1080p (FullHD-4K): {fhd1080} | Total size: {total_mb:.1f} MB")


if __name__ == "__main__":
    main()
