# 7A–7H · Một hành trình trong Khởi hành

30/12/2026 · D:\idle · Bản sao trước khi chỉnh mã ở .backup/merge7-20261230010551. Không chạy installer hay thao tác Git. Thư mục gốc không có AGENTS.md trên đĩa. Giữ ID nguồn và khóa pham_nhan_tu_tien_lo.v2.

## Cách chơi

Chọn Khởi hành, tạo nhân vật. Vào Thiên hạ, chọn địa điểm rồi đi đường bộ nếu chưa ở đó. Các cuộc gặp nằm ngay sau phần mô tả địa phương. Bấm Ghim để theo dõi tối đa ba việc trên Nhật ký. Có thể rời bản đồ, tu luyện, lịch luyện và trở lại khi đến hẹn. Thời gian vẫn trôi bằng các hành động gốc. Bấm vào lựa chọn cốt truyện không cộng tuổi hay nhảy năm.

| Năm Khởi hành | Việc có thể làm |
|---|---|
| 1–11 | Đến Gia Nguyên để xuống bến Lệ Thủy. Đến sớm nhất ở năm 1, giúp Bùi Tự rồi quay lại năm 7 chọn nép bên hiên trạm sổ. Tiếp tục năm 13 và 14 để mở hồ sơ. Từ năm 4 nghề thuốc có lối vào riêng. |
| 12–13 | Đến Bến Vân Tân tìm Cống Tam Nhịp. Kiếm Tu và Thể Tu gặp võ sư, Ngự Thú Tu theo giác quan linh thú, người có hàng hoặc xuất thân thương nhân vào hiệu buôn, người còn lại theo khách đêm. |
| 17–20 hoặc 17–22 | Đến Thái Nhạc hỏi tin Việt Quốc. Tán tu có cửa sổ ngắn hơn. Người chưa theo đạo hoặc làm thương mại vào tuyến thế gia, Cổ Tu, Ma Tu, Quỷ Tu và Đan Phù Tu có lối dị đạo. Các điểm hẹn tiếp theo hiển thị trong Sổ hành trình. |
| Theo lịch tại chỗ | Bến nước cuối đông là biến cố ngắn ở Gia Nguyên, giữ cơ chế manh mối và thuyền của đợt 6. |

Mốc chung ba tuyến dài là năm thế giới trừ 13. Năm 1 = −12, năm 13 = 0 và năm 17 = 4. Điều kiện năm có cả hai biên. Cảnh báo tử không sớm hơn năm 47 với Bùi Tự, 51 với Tạ Miên. Hộ tống năm 41 của Việt Quốc tương ứng năm 54. Hậu ký năm 44 của Sông Tầm mở từ năm 57. Mốc trong nguyên văn vẫn theo niên biểu địa phương.

## Ma trận

| Phần | Thực hiện và kiểm tra |
|---|---|
| 7A | [Kiểm kê](audit.log) · [2.798 sự kiện](events.csv) · [1.461 liên kết](edges.csv) · [148 cửa sổ cảnh](windows.csv). 103 file PATHS, 8 đạo lộ, không trùng ID trong kho, không thiếu đích. 445 ID đích khác nhau. 63 liên kết cần thêm cờ ngoài kết quả trực tiếp. Test duyệt phụ thuộc theo từng đạo lộ. |
| 7B | Đầu mối và Lịch luyện dùng chung canOpenStory. Tách việc xem danh sách khỏi tiêu lượt. Ưu tiên hẹn đến hạn, tuổi, ngưỡng và điều kiện. Không tự mở liên tiếp các sự kiện ngoài gói nền. Chặn kết quả D20 lặp, chặn hàng đợi bị bốc trước hạn, giữ nguyên kiểm tra điều kiện của từng lựa chọn. |
| 7C | Đọc PlayerRun, RNG, địa điểm và lịch chung. Hẹn tương lai chỉ lưu bước dự kiến, chờ đúng nơi và năm mới nhận cảnh, chứng cứ và hiệu ứng chuyển cảnh. Nhân vật giữ nguyên ID, tuổi và tuổi thọ. Lỡ hẹn dùng if_missed từ gói. |
| 7D | Sửa manifest trỏ file Ngự Thú Tu đủ 105 sự kiện. 33 sự kiện của part2 cũ trùng nguyên văn. EX Đan Phù 152, Ngự Thú 105, Kiếm 82, Ma 82, Quỷ 52. Hai mẫu world và thresholds không còn ở nguồn khi chốt danh sách, giữ bản dist cũ trong backup. Cả 120 cảnh ghi Linh Giới ưu tiên vị trí cụ thể, 9 cảnh có trần thấp hơn yêu cầu đi lại được nâng trần đến đúng mức vào cửa. Không cộng time_cost theo quy ước v2. |
| 7E | Gỡ lối chọn truyện độc lập khỏi trang chủ và Du hành. Gặp trực tiếp tại bản đồ, dùng thân phận hiện tại. Kết ba tuyến dài tự ghi nhận một lần. Biến cố thuyền giữ nút nhận cũ. |
| 7F | Đối chiếu bằng ID đủ 76 công pháp, 70 bảo vật, 116 điểm và 131 bản ghi cảnh giới với hệ Du hành sẵn có. Nối vật của bến và Sông Tầm vào kho này. Hỏi thương khách dùng danh mục 54 sinh vật và 59 thế lực, đối chiếu hoặc tài trợ tốn một mùa. Có kiểm tra địa điểm, loại liên hệ, mùa và vật liên quan. Mỗi 5 tin cộng 1 kiểm định, tối đa 2. |
| 7G | Nhân duyên hiển thị liên hệ và di cảo, án và lời nhà theo người chơi. Đời tiếp theo của dân bến không giết nhân vật. Chỉ khi kế thừa thật, người con nhận tiến độ, hồ sơ và dấu đã nhận thưởng. Người ngoài không được chép hồ sơ. Kết bến làm thay đổi phồn thịnh Gia Nguyên. |
| 7H | [npm test](unit.log) 198/198 trên 24 tệp. Seed 7 cho test lịch và 640 lượt mỗi tuyến với tám bộ lọc cho hồi quy. 146 cảnh, 30 kết chính và 38 tiểu kết của ba tuyến dài được bao phủ trong bộ test kịch bản. Test tích hợp chạy cả bảy góc nhìn của Sông Tầm và Việt Quốc. [Build](build.log). |

## Tệp đã sửa

- public/story/manifest.json
- src/tuTien/ gồm types.ts, packLoader.ts, engine.ts, store.ts, heaven.ts, orchestra.ts, kin.ts, confluence.ts, fieldwork.ts, encounters.json.
- src/components/tuTien/ gồm TitleScreen.tsx, Expedition.tsx, WorldAtlas.tsx, JournalView.tsx, Kin.tsx, Lineage.tsx, Dossier.tsx, Chronicles.tsx, Leads.tsx, leads.css.
- tests/unit/confluence.test.ts cùng thư mục báo cáo này và docs/gameplay-reborn/7.md.

## Tái hiện

Chạy từ D:\idle với Node và Chrome. Chạy node docs/gameplay-reborn/merge7/audit.mjs để so manifest với đĩa. Khi bổ sung pack đã duyệt, --register thêm đường dẫn thiếu. --sync tái tạo danh mục liên hệ từ release đang dùng. Chạy npm test và npm run build. Chạy lần lượt ba script check.mjs, routes.mjs, boat.mjs trong thư mục này bằng Node từ gốc dự án.

## Giới hạn

- Kiểm tra 2.798 sự kiện dùng các tiền điều kiện được khai báo để gọi bộ kiểm tra thật. Đây là kiểm tra luật và liên kết. Chưa chứng minh có đường chơi tự nhiên từ nhân vật trắng đến từng sự kiện với mọi ràng buộc kết hợp. Một số cờ đòi hỏi lựa chọn từ cảnh khác. Các nhánh loại trừ nhau cần nhiều lượt.
- Cảnh dài dùng địa điểm đại diện trên bản đồ hiện có. Chưa biến 116 điểm thương lộ thành 116 nút bản đồ chính. Tin thương khách dùng chung cơ chế thăm dò và tài trợ, chưa mô phỏng AI riêng cho từng sinh vật hoặc thế lực. Sổ bạc và nghĩa vụ của dân địa phương vẫn được phân biệt với linh thạch của người chơi. Văn bản gốc có thể xưng “ngươi” theo người kể trong hồi ức.
- Hành trình đồng hành cũ giữ trong PlayerRun.books. Các bản độc lập khoi.orchestra.1.* không bị xóa hoặc tự nhập vào nhân vật khác. Chưa chạy bằng save cá nhân. Hồ sơ Chrome tạm với viewport di động, chưa thử máy điện thoại thật.


## Trình duyệt cuối đợt

Chrome production, viewport 1280×820 và 390×820. Chơi từ nút Khởi hành, không sửa localStorage. Không ghi nhận pageerror hoặc console.error trong các lượt cuối. Build qua với cảnh báo chunk chính 587,84 kB.

| Thử nghiệm | 1280 | 390 |
|---|---|---|
| [Bến Lệ Thủy](browser.log) · cùng nhân vật từ năm 1 đến 56, tuổi 10 đến 65, ghim, tải lại, bấm liên tiếp. Hai cáo phó năm 47 và 51. Nhân chứng năm 54. | [Vào bến](entry1280.png) · [Chờ](waiting1280.png) · [Hồ sơ](proof1280.png) · [Lật án](ending1280.png) | [Vào bến](entry390.png) · [Chờ](waiting390.png) · [Nhân chứng](witness390.png) · [Giấu án](ending390.png) |
| [EX và cửa vào hai tuyến khác](routes.log) · Khai Mở Nê Hoàn Cung năm 6 lúc 15 tuổi. Khóa lựa chọn riêng Đan Phù Tu, nhận một lần. Mở và chọn bước đầu ở năm 12 và 17. | [EX](ex1280.png) · [Sông Tầm](bell1280.png) · [Việt Quốc](war1280.png) | [EX](ex390.png) · [Sông Tầm](bell390.png) · [Việt Quốc](war390.png) |
| [Bến nước cuối đông](boat.log) · năm 22, thả dây, bấm nhận hai lần, tải lại, tăng đúng 5 linh thạch. | [Thuyền](ferry1280.png) · [Thưởng](reward1280.png) | [Thuyền](ferry390.png) · [Thưởng](reward390.png) |
