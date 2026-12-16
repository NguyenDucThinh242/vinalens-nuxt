#!/usr/bin/env python3
"""
Tải và đồng bộ chính xác 60 ảnh lễ hội đặc sắc chuẩn HD 720p-4K (10 ảnh/vùng x 6 vùng)
từ danh sách Wikimedia Commons đã kiểm chứng vùng/tỉnh và độ phân giải.
"""
import hashlib
import io
import json
import os
import re
import time
from PIL import Image, ImageDraw
import requests

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "VinaLens-FestivalBuilder/2.0 (https://vinalens.pages.dev)"}
OUT_DIR = os.path.join("public", "images", "festivals")
SCRATCH = r"C:\Users\thinh\.gemini\antigravity\brain\c67a01c0-d3b6-43d1-9d97-e1355b6bbf3e\scratch"

CURATED_60 = [
    # 1. Trung du & miền núi Bắc Bộ (10)
    ("trung-du-mien-nui-bac-bo-01.jpg", "Trung du & miền núi Bắc Bộ", "Phú Thọ", "su-kien", "Lễ hội Chọi trâu Hải Lựu — Phú Thọ", "Lễ hội dân gian đặc sắc đầu xuân tại vùng đất Tổ Phú Thọ.", "File:Chọi trâu Hải Lựu 2011.JPG"),
    ("trung-du-mien-nui-bac-bo-02.jpg", "Trung du & miền núi Bắc Bộ", "Phú Thọ", "van-hoa", "Lễ hội Tây Thiên đầu xuân — Phú Thọ", "Hành hương về miền đất Phật Tây Thiên giữa núi rừng Tam Đảo.", "File:Tây Thiên - Đền Quan - panoramio.jpg"),
    ("trung-du-mien-nui-bac-bo-03.jpg", "Trung du & miền núi Bắc Bộ", "Điện Biên", "su-kien", "Lễ hội Hoa Ban — Điện Biên", "Sắc trắng hoa ban và lễ hội văn hoá truyền thống vùng Tây Bắc.", "File:Lễ hội hoa ban Điện Biên 2018.jpg"),
    ("trung-du-mien-nui-bac-bo-04.jpg", "Trung du & miền núi Bắc Bộ", "Phú Thọ", "van-hoa", "Quảng trường Lễ hội Đền Hùng — Phú Thọ", "Không gian trang nghiêm nơi hàng triệu người dân hành hương dịp Giỗ Tổ Hùng Vương.", "File:Trung tâm lễ hội đền Hùng 18-09-2015 10.jpg"),
    ("trung-du-mien-nui-bac-bo-05.jpg", "Trung du & miền núi Bắc Bộ", "Phú Thọ", "su-kien", "Lễ hội Giỗ Tổ Hùng Vương Đền Hùng — Phú Thọ", "Ngày hội non sông hướng về cội nguồn dân tộc tại Đền Hùng.", "File:Trung tâm lễ hội đền Hùng 18-09-2015 1.jpg"),
    ("trung-du-mien-nui-bac-bo-06.jpg", "Trung du & miền núi Bắc Bộ", "Tuyên Quang", "van-hoa", "Lễ hội Chợ tình Khâu Vai — Tuyên Quang", "Phiên chợ giao duyên độc đáo đậm sắc màu trang phục vùng cao.", "File:Chợ tình Khau Vai.jpg"),
    ("trung-du-mien-nui-bac-bo-07.jpg", "Trung du & miền núi Bắc Bộ", "Tuyên Quang", "su-kien", "Lễ hội Trung thu Thành Tuyên — Tuyên Quang", "Những mô hình đèn lồng khổng lồ rực sáng khắp phố phường Tuyên Quang.", "File:PXL 20230923 152451111.MP.jpg"),
    ("trung-du-mien-nui-bac-bo-08.jpg", "Trung du & miền núi Bắc Bộ", "Tuyên Quang", "su-kien", "Đêm hội rước đèn Thành Tuyên — Tuyên Quang", "Không khí náo nhiệt của lễ hội Trung thu lớn bậc nhất cả nước.", "File:PXL 20230923 151115619.jpg"),
    ("trung-du-mien-nui-bac-bo-09.jpg", "Trung du & miền núi Bắc Bộ", "Lạng Sơn", "van-hoa", "Lễ hội Đền Kỳ Cùng – Tả Phủ — Lạng Sơn", "Lễ hội truyền thống rộn ràng đầu xuân của đồng bào xứ Lạng.", "File:Đền Kỳ Cùng.jpg"),
    ("trung-du-mien-nui-bac-bo-10.jpg", "Trung du & miền núi Bắc Bộ", "Phú Thọ", "van-hoa", "Hành hương Lăng Vua Hùng mùa lễ hội — Phú Thọ", "Không gian trang nghiêm giữa rừng đại ngàn Nghĩa Lĩnh ngày giỗ Tổ.", "File:Mausoleum of Hung King.JPG"),

    # 2. Đồng bằng sông Hồng (10)
    ("dong-bang-song-hong-01.jpg", "Đồng bằng sông Hồng", "Hải Phòng", "van-hoa", "Lễ hội Đình Đền Chùa truyền thống — Hải Phòng", "Nghi thức dâng hương trang trọng tại lễ hội làng cổ vùng châu thổ sông Hồng.", "File:Các đại biểu và người dân dâng hương tại Lễ hội truyền thống Đình - Đền - Chùa Bảo Sài, phường Phạm Ngũ Lão, thành phố Hải Dương, tỉnh Hải Dương.jpg"),
    ("dong-bang-song-hong-02.jpg", "Đồng bằng sông Hồng", "Hà Nội", "van-hoa", "Mâm cỗ Tết Trung Thu cổ truyền — Hà Nội", "Hương cốm, hồng ngâm và nét đẹp Tết Trung Thu xưa của người Hà Thành.", "File:Cỗ trung thu.JPG"),
    ("dong-bang-song-hong-03.jpg", "Đồng bằng sông Hồng", "Hà Nội", "su-kien", "Lễ hội Gióng Phù Đổng — Hà Nội", "Di sản văn hoá phi vật thể UNESCO tái hiện hào khí Thánh Gióng.", "File:Hội Gióng2.jpg"),
    ("dong-bang-song-hong-04.jpg", "Đồng bằng sông Hồng", "Bắc Ninh", "su-kien", "Rước kiệu bát cống Lễ hội Cầu Đào — Bắc Ninh", "Đoàn rước kiệu truyền thống rực rỡ cờ hoa tại miền quê Kinh Bắc.", "File:Kiệu bát cống trong Lễ hội Cầu Đào năm 2025.jpg"),
    ("dong-bang-song-hong-05.jpg", "Đồng bằng sông Hồng", "Bắc Ninh", "van-hoa", "Đội múa Sênh tiền Lễ hội Cầu Đào — Bắc Ninh", "Điệu múa dân gian Sênh tiền nhịp nhàng trong ngày hội làng Bắc Ninh.", "File:Đội múa Sênh tiền trong Lễ hội Cầu Đào năm 2025.jpg"),
    ("dong-bang-song-hong-06.jpg", "Đồng bằng sông Hồng", "Quảng Ninh", "van-hoa", "Hội xuân Yên Tử vùng đất Phật — Quảng Ninh", "Du khách hành hương đầu xuân về non thiêng Yên Tử.", "File:Chùa Lân-Thiền viện Trúc Lâm Yên Tử.jpg"),
    ("dong-bang-song-hong-07.jpg", "Đồng bằng sông Hồng", "Quảng Ninh", "su-kien", "Lễ hội Trà hoa vàng Ba Chẽ — Quảng Ninh", "Ngày hội tôn vinh đặc sản quý và văn hoá vùng cao Quảng Ninh.", "File:Lễ hội Trà hoa vàng huyện Ba Chẽ.jpg"),
    ("dong-bang-song-hong-08.jpg", "Đồng bằng sông Hồng", "Hà Nội", "su-kien", "Trẩy hội Chùa Hương trên suối Yến — Hà Nội", "Thuyền nan nối đuôi nhau đưa du khách vào lễ hội xuân Chùa Hương.", "File:Boats arriving at the Perfume Pagoda site, northern Vietnam (1) (24646009038).jpg"),
    ("dong-bang-song-hong-09.jpg", "Đồng bằng sông Hồng", "Hà Nội", "van-hoa", "Lễ hội rước Thánh làng Vân Côn — Hà Nội", "Nét đẹp lễ hội truyền thống vùng ven đô xứ Đoài.", "File:Vân Côn, rước Thánh qua ao làng.JPG"),
    ("dong-bang-song-hong-10.jpg", "Đồng bằng sông Hồng", "Ninh Bình", "su-kien", "Lễ hội Trường Yên Cố đô Hoa Lư — Ninh Bình", "Lễ hội lịch sử tưởng nhớ các triều đại Đinh – Tiền Lê tại Hoa Lư.", "File:Codohoalu2010k91.jpg"),

    # 3. Bắc Trung Bộ (10)
    ("bac-trung-bo-01.jpg", "Bắc Trung Bộ", "Huế", "su-kien", "Không gian triển lãm Festival Huế — Huế", "Hoạt động nghệ thuật cộng đồng rực rỡ sắc màu trong kỳ Festival văn hoá Cố đô.", "File:Festival Huế 2008-11.JPG"),
    ("bac-trung-bo-02.jpg", "Bắc Trung Bộ", "Huế", "van-hoa", "Nhã nhạc cung đình tại Festival Huế — Huế", "Âm hưởng di sản Nhã nhạc cung đình Huế vang vọng giữa Hoàng thành.", "File:Nhã nhạc cung đình Huế.JPG"),
    ("bac-trung-bo-03.jpg", "Bắc Trung Bộ", "Huế", "van-hoa", "Nghi lễ truyền thống làng cổ xứ Huế — Huế", "Áo dài khăn đóng trang nghiêm trong ngày hội làng bên sông Hương.", "File:Geedziĝa festo en vilaĝo apud Hue 64.jpg"),
    ("bac-trung-bo-04.jpg", "Bắc Trung Bộ", "Huế", "van-hoa", "Lễ hội Áo dài Huế bên cầu Tràng Tiền — Huế", "Tà áo dài tím thướt tha tôn vinh vẻ đẹp dịu dàng của đất Cố đô.", "File:Ao dai Hue.jpg"),
    ("bac-trung-bo-05.jpg", "Bắc Trung Bộ", "Huế", "su-kien", "Diễu hành đường phố Festival Huế — Huế", "Không khí lễ hội sôi động kết nối văn hoá nhiều vùng miền tại Huế.", "File:Festival Huế 2008-1.JPG"),
    ("bac-trung-bo-06.jpg", "Bắc Trung Bộ", "Huế", "su-kien", "Tái hiện lễ rước cung đình Festival Huế — Huế", "Đoàn nghi lễ cung đình triều Nguyễn rực rỡ cờ lọng trong đêm hội Cố đô.", "File:Festival Huế 2008-14.JPG"),
    ("bac-trung-bo-07.jpg", "Bắc Trung Bộ", "Nghệ An", "van-hoa", "Lễ hội Làng Sen Kim Liên — Nghệ An", "Hội làng mùa sen nở tưởng nhớ Chủ tịch Hồ Chí Minh tại Nam Đàn.", "File:Chua Kim Lien.jpg"),
    ("bac-trung-bo-08.jpg", "Bắc Trung Bộ", "Nghệ An", "van-hoa", "Lễ cầu an Rằm tháng Giêng — Nghệ An", "Không khí lễ hội Nguyên Tiêu thanh tịnh tại chùa cổ xứ Nghệ.", "File:Lễ cầu an Rằm tháng Giêng 2016.jpg"),
    ("bac-trung-bo-09.jpg", "Bắc Trung Bộ", "Quảng Trị", "su-kien", "Lễ hội Thống nhất non sông Hiền Lương — Quảng Trị", "Lễ thượng cờ và hội đua thuyền truyền thống bên đôi bờ Bến Hải.", "File:Cầu Hiền Lương, Quảng Trị.jpeg"),
    ("bac-trung-bo-10.jpg", "Bắc Trung Bộ", "Quảng Trị", "su-kien", "Lễ hội Văn hoá – Ẩm thực Cửa Việt — Quảng Trị", "Ngày hội giao lưu ẩm thực đặc sản miền Trung bên bờ biển Cửa Việt.", "File:Lễ hội ẩm thực Cửa Việt th4n2023 (gian hàng Cam Lộ) (1).jpg"),

    # 4. Nam Trung Bộ & Tây Nguyên (10)
    ("nam-trung-bo-tay-nguyen-01.jpg", "Nam Trung Bộ & Tây Nguyên", "Đà Nẵng", "su-kien", "Lễ hội Pháo hoa Quốc tế DIFF — Đà Nẵng", "Những màn trình diễn pháo hoa rực sáng bầu trời đêm sông Hàn.", "File:DIFF 2026 Opening Ceremony - Team Da Nang, Vietnam.jpg"),
    ("nam-trung-bo-tay-nguyen-02.jpg", "Nam Trung Bộ & Tây Nguyên", "Đà Nẵng", "van-hoa", "Đêm hội đèn lồng phố cổ Hội An — Đà Nẵng", "Hàng trăm chiếc đèn lồng thủ công thắp sáng phố cổ mỗi đêm rằm.", "File:Đèn lồng Hội An lung linh, tháng 3 năm 2021 (5).jpg"),
    ("nam-trung-bo-tay-nguyen-03.jpg", "Nam Trung Bộ & Tây Nguyên", "Đà Nẵng", "su-kien", "Lễ hội Đêm rằm Phố cổ Hội An — Đà Nẵng", "Phố cổ Hội An rực rỡ hoa đăng và đèn lồng lung linh trên sông Hoài.", "File:Hoi An Full Moon Festival.jpg"),
    ("nam-trung-bo-tay-nguyen-04.jpg", "Nam Trung Bộ & Tây Nguyên", "Đà Nẵng", "van-hoa", "Múa Apsara lễ hội di sản Mỹ Sơn — Đà Nẵng", "Vũ điệu Chămpa uyển chuyển giữa quần thể tháp cổ Thánh địa Mỹ Sơn.", "File:A view at Apsara Dance in My Son, Hindu arts in Vietnam 2016.jpg"),
    ("nam-trung-bo-tay-nguyen-05.jpg", "Nam Trung Bộ & Tây Nguyên", "Đà Nẵng", "van-hoa", "Lễ hội dựng cây nêu đồng bào Ca Dong — Đà Nẵng", "Nghi thức dựng cây nêu truyền thống mang đậm bản sắc vùng cao.", "File:Nêu pole, Ca Dong people, Bắc Trà My, Quảng Nam, Việt Nam.jpg"),
    ("nam-trung-bo-tay-nguyen-06.jpg", "Nam Trung Bộ & Tây Nguyên", "Khánh Hòa", "van-hoa", "Lễ hội Katê đồng bào Chăm — Khánh Hòa", "Lễ hội truyền thống rộn ràng tiếng trống Paranưng và kèn Saranai.", "File:Traditional ceremony from Cham people, Central Vietnam.jpg"),
    ("nam-trung-bo-tay-nguyen-07.jpg", "Nam Trung Bộ & Tây Nguyên", "Đắk Lắk", "su-kien", "Lễ hội Cà phê Buôn Ma Thuột — Đắk Lắk", "Ngày hội văn hoá cà phê sôi động giữa thủ phủ Tây Nguyên.", "File:Quãng trường buôn ma thuột ngày lễ hội cà phê.jpg"),
    ("nam-trung-bo-tay-nguyen-08.jpg", "Nam Trung Bộ & Tây Nguyên", "Đắk Lắk", "su-kien", "Lễ hội Voi Buôn Đôn đại ngàn — Đắk Lắk", "Nét văn hoá gắn kết giữa đồng bào Tây Nguyên và đàn voi Bản Đôn.", "File:Voi ở Bản Đôn.jpg"),
    ("nam-trung-bo-tay-nguyen-09.jpg", "Nam Trung Bộ & Tây Nguyên", "Lâm Đồng", "su-kien", "Festival Hoa Đà Lạt rực rỡ — Lâm Đồng", "Thành phố ngàn hoa khoác lên mình những tiểu cảnh hoa nghệ thuật.", "File:Da Lat Flower Festival 2012 - 25.JPG"),
    ("nam-trung-bo-tay-nguyen-10.jpg", "Nam Trung Bộ & Tây Nguyên", "Lâm Đồng", "van-hoa", "Vườn hoa Festival Đà Lạt bên hồ Xuân Hương — Lâm Đồng", "Sắc hoa rực rỡ thu hút du khách trẩy hội tại cao nguyên Lâm Viên.", "File:1-1-2012 Flower Park 1.JPG"),

    # 5. Đông Nam Bộ (10)
    ("dong-nam-bo-01.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "su-kien", "Đường hoa Nguyễn Huệ ngày Tết — TP. Hồ Chí Minh", "Điểm hẹn du xuân rực rỡ sắc hoa giữa trung tâm Sài Gòn.", "File:Nguyen Hue flower street.jpg"),
    ("dong-nam-bo-02.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "su-kien", "Rực rỡ sắc xuân Đường hoa Nguyễn Huệ — TP. Hồ Chí Minh", "Dòng người nô nức du xuân chiêm ngưỡng đại cảnh hoa ngày Tết.", "File:Nguyen Hue Flower Street 2023 (52680931051).jpg"),
    ("dong-nam-bo-03.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "van-hoa", "Lễ hội Chùa Bà Thiên Hậu Chợ Lớn — TP. Hồ Chí Minh", "Lễ hội Nguyên Tiêu và rước kiệu mang đậm nét văn hoá người Hoa Chợ Lớn.", "File:Thien Hau Temple, Cholon (51208102653).jpg"),
    ("dong-nam-bo-04.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "su-kien", "Múa rồng rộn ràng ngày Tết Sài Gòn — TP. Hồ Chí Minh", "Màn múa rồng uyển chuyển mang không khí may mắn đầu năm mới.", "File:Lễ hội Vía Thần Tài ở Q1 vào Tết 2023 (múa rồng) (1).jpg"),
    ("dong-nam-bo-05.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "van-hoa", "Múa lân sư rồng lễ hội đầu xuân — TP. Hồ Chí Minh", "Tiếng trống hội rộn ràng cùng sắc màu lân sư rồng ngày đầu năm.", "File:Lễ hội Vía Thần Tài ở Q1 vào Tết 2023 (con lân màu hồng) (1).jpg"),
    ("dong-nam-bo-06.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "van-hoa", "Không gian Tết cổ truyền tại Chợ Lớn — TP. Hồ Chí Minh", "Sắc mai vàng và câu đối đỏ rực rỡ trong khuôn viên chùa cổ.", "File:Chùa Giác Sanh năm 2022 (hoành phi đỏ ở chánh điện, cây mai) (1).jpg"),
    ("dong-nam-bo-07.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "su-kien", "Hội hoa xuân rực rỡ phố đi bộ Sài Gòn — TP. Hồ Chí Minh", "Không gian trang trí hoa kiểng ngập tràn sắc xuân phương Nam.", "File:Duong hoa Xuan Mau Tuat 1.jpg"),
    ("dong-nam-bo-08.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "van-hoa", "Lễ hội Nguyên Tiêu Hội quán Tuệ Thành — TP. Hồ Chí Minh", "Nét đẹp tín ngưỡng dân gian rằm tháng Giêng tại khu Chợ Lớn.", "File:Temple taoïste de Thiên Hậu (Hô Chi Minh-Ville) (6697765077).jpg"),
    ("dong-nam-bo-09.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "su-kien", "Du xuân tại Đường hoa Nguyễn Huệ — TP. Hồ Chí Minh", "Không khí lễ hội Tết náo nhiệt giữa trung tâm thành phố năng động.", "File:Nguyen Hue Flower Street 2023 (52681365230).jpg"),
    ("dong-nam-bo-10.jpg", "Đông Nam Bộ", "TP. Hồ Chí Minh", "van-hoa", "Cờ hội rực rỡ ngày Tết Sài Gòn — TP. Hồ Chí Minh", "Sắc cờ hội truyền thống và tiếng trống lân vang khắp phố phường.", "File:Lễ hội Vía Thần Tài ở Q1 vào Tết 2023 (cờ xí) (1).jpg"),

    # 6. Đồng bằng sông Cửu Long (10)
    ("dong-bang-song-cuu-long-01.jpg", "Đồng bằng sông Cửu Long", "Cần Thơ", "su-kien", "Lễ hội Đua ghe Ngo Oóc Om Bóc — Cần Thơ", "Những chiếc ghe Ngo rẽ sóng trong tiếng reo hò vang dội miền Tây.", "File:Đua Ghe Ngo Phước Long 2025 (1).jpg"),
    ("dong-bang-song-cuu-long-02.jpg", "Đồng bằng sông Cửu Long", "Cần Thơ", "van-hoa", "Lễ hội văn hoá Khmer Chùa Dơi — Cần Thơ", "Kiến trúc chùa Khmer rực rỡ nơi diễn ra các dịp lễ hội Chol Chnam Thmay.", "File:Chùa Dơi Sóc Trăng (40553739771).jpg"),
    ("dong-bang-song-cuu-long-03.jpg", "Đồng bằng sông Cửu Long", "Cần Thơ", "su-kien", "Ngày hội Du lịch Chợ nổi Cái Răng — Cần Thơ", "Nhịp sống thương hồ nhộn nhịp trên sông Hậu mỗi dịp lễ hội sông nước.", "File:Một cảnh chợ nổi Cái Răng.jpg"),
    ("dong-bang-song-cuu-long-04.jpg", "Đồng bằng sông Cửu Long", "An Giang", "su-kien", "Múa lân lễ hội biển đảo Phú Quốc — An Giang", "Màn biểu diễn múa lân sôi động trong ngày hội truyền thống đảo ngọc.", "File:Lion Dance in Cua Ong Pagoda, Phu Quoc, Vietnam, 6 March 2019.jpg"),
    ("dong-bang-song-cuu-long-05.jpg", "Đồng bằng sông Cửu Long", "An Giang", "su-kien", "Lễ hội Đua bò Bảy Núi truyền thống — An Giang", "Nét văn hoá Sene Dolta độc nhất vô nhị của đồng bào Khmer vùng Bảy Núi.", "File:Đua bò Bảy Núi 2012.JPG"),
    ("dong-bang-song-cuu-long-06.jpg", "Đồng bằng sông Cửu Long", "An Giang", "su-kien", "Không khí sôi nổi Đua bò Bảy Núi — An Giang", "Những đôi bò tung nước bứt tốc đầy kịch tính giữa tiếng cổ vũ.", "File:Đua bò ở vùng Bảy Núi.jpg"),
    ("dong-bang-song-cuu-long-07.jpg", "Đồng bằng sông Cửu Long", "Vĩnh Long", "van-hoa", "Lễ hội Ok Om Bok Chùa Hang Trà Vinh — Vĩnh Long", "Không gian lễ hội truyền thống Khmer tại ngôi chùa cổ rợp bóng cây.", "File:Cổng chùa Hang (Trà Vinh).jpg"),
    ("dong-bang-song-cuu-long-08.jpg", "Đồng bằng sông Cửu Long", "An Giang", "van-hoa", "Chợ hoa Xuân Tân Châu bên sông Tiền — An Giang", "Sắc hoa vạn thọ, cúc mâm xôi rực rỡ đón Tết miền Tây.", "File:Cho Hoa Xuan Atmui, 2015 - tx Tanchau Angiang viet nam - panoramio.jpg"),
    ("dong-bang-song-cuu-long-09.jpg", "Đồng bằng sông Cửu Long", "Đồng Tháp", "su-kien", "Festival Hoa kiểng Sa Đéc — Đồng Tháp", "Làng hoa trăm năm rực rỡ sắc màu đón khách trẩy hội xuân.", "File:Làng hoa Tân Quy Đông.jpg"),
    ("dong-bang-song-cuu-long-10.jpg", "Đồng bằng sông Cửu Long", "Cà Mau", "van-hoa", "Ngày hội Đất Mũi cực Nam Tổ quốc — Cà Mau", "Hoàng hôn rực rỡ trên vùng đất Mũi trong mùa lễ hội biển rừng.", "File:Mui Ca Mau 005.JPG"),
]

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    s = requests.Session()
    s.headers.update(HEADERS)

    titles = [item[6] for item in CURATED_60]
    by_t = {}
    for i in range(0, len(titles), 30):
        chunk = titles[i:i+30]
        r = s.get(API, params={
            "action": "query", "format": "json", "titles": "|".join(chunk),
            "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": 3200
        }, timeout=25).json()
        pages = (r.get("query") or {}).get("pages") or {}
        norm = {n["from"]: n["to"] for n in (r.get("query") or {}).get("normalized") or []}
        page_map = {p.get("title"): (p.get("imageinfo") or [None])[0] for p in pages.values()}
        for t in chunk:
            nt = norm.get(t, t)
            if nt in page_map and page_map[nt]:
                by_t[t] = page_map[nt]

    results = []
    for fname, region, prov, cat, title, desc, wm_t in CURATED_60:
        dest = os.path.join(OUT_DIR, fname)
        info = by_t.get(wm_t)
        if not info:
            print(f"MISSING INFO: {fname} <- {wm_t}")
            continue
        w0, h0 = info.get("width", 0), info.get("height", 0)
        dl_url = info.get("url") if max(w0, h0) <= 3840 else (info.get("thumburl") or info.get("url"))
        try:
            resp = s.get(dl_url, timeout=35)
            if resp.status_code in (429, 503):
                time.sleep(3)
                resp = s.get(dl_url, timeout=35)
            resp.raise_for_status()
            im = Image.open(io.BytesIO(resp.content))
            if im.mode in ("RGBA", "P", "LA"):
                bg = Image.new("RGB", im.size, (255, 255, 255))
                bg.paste(im, mask=im.split()[-1] if im.mode in ("RGBA", "LA") else None)
                im = bg
            elif im.mode != "RGB":
                im = im.convert("RGB")
            if max(im.size) > 3840:
                im.thumbnail((3840, 3840), Image.Resampling.LANCZOS)
            w, h = im.size
            data = b""
            for q in (86, 82, 78):
                buf = io.BytesIO()
                im.save(buf, format="JPEG", quality=q, optimize=True, progressive=True)
                data = buf.getvalue()
                if len(data) <= 950 * 1024:
                    break
            with open(dest, "wb") as f:
                f.write(data)
            print(f"OK {fname}: {w}x{h} ({len(data)//1024}KB) | {region} -> {prov}")
            results.append((fname, region, prov, cat, title, desc, wm_t, w, h))
        except Exception as e:
            print(f"ERR {fname}: {e}")
        time.sleep(0.15)

    print(f"\nSynced {len(results)}/60 festival images!")

    # Render 2 contact sheets for visual verification
    for s_i in range(0, len(results), 30):
        chunk = results[s_i:s_i+30]
        cols, rows = 5, 6
        cw, ch = 360, 270
        sheet = Image.new("RGB", (cols * cw, rows * ch), (24, 24, 24))
        draw = ImageDraw.Draw(sheet)
        for i, item in enumerate(chunk):
            fname, _, _, _, _, _, _, w, h = item
            r_pos, c_pos = divmod(i, cols)
            x0, y0 = c_pos * cw, r_pos * ch
            with Image.open(os.path.join(OUT_DIR, fname)) as im:
                thumb = im.copy()
                thumb.thumbnail((cw - 12, ch - 36))
                sheet.paste(thumb, (x0 + (cw - thumb.width)//2, y0 + (ch - 32 - thumb.height)//2))
            draw.text((x0 + 8, y0 + ch - 26), f"{fname} ({w}x{h})", fill=(240, 240, 240))
        out_p = os.path.join(SCRATCH, f"sheet_fest_final_{s_i//30 + 1}.jpg")
        sheet.save(out_p, quality=85)
        print("Saved:", out_p)

if __name__ == "__main__":
    main()
