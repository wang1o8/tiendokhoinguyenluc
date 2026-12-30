# Khởi hành · 7J–7N

Thực hiện ngày 30/12/2026 trong D:\idle. Bản sao tệp cũ đặt tại .backup/paths7-20261230095625. Giữ khóa pham_nhan_tu_tien_lo.v2 và lịch thế giới. Không chạy installer, commit, push hay reset.

## Cách vào

Khởi hành → tạo nhân vật → Nhật ký → cuộn xuống dưới các hành động. Dùng Manh mối quanh đây để gặp người, mở Đạo lộ và lời hẹn để xem hồi, dấu vết đã qua, lời hẹn, đường đã lỡ. Một việc mỗi mùa, có thể lịch luyện hoặc làm việc khác trong lúc chờ. Lời hẹn đến hạn có thể từ chối vĩnh viễn trong đời hiện tại qua hai thao tác. Tìm Trạm thương đoàn ở cùng màn hình. Tại Thất Huyền Môn, thu gom nhân sâm rồi chọn Công thức và bào chế Hoàng Long Đan. Chọn Xem cả trạm khác để biết nơi có nguyên liệu. Đến địa điểm qua Thiên hạ.

## 7J và 7K

- 103 gói, 2.798 ID, 8 đạo lộ. Ba hồi tính theo cảnh giới tối thiểu của cảnh (1–2, 3–4, từ 5). Tiêu đề hồi lấy từ mốc của đạo lộ. Các mốc chính và EX thông thường cần dấu hồi trước hoặc di cảo. Cảnh đúng tuổi, nhập môn, ngưỡng biến động, lời hẹn và cảnh có cờ riêng theo luật nguồn. Sinh hoạt độc lập vẫn xen vào. Không ép thứ tự số chương. Đây là thiết kế theo luật chung, chưa biên tập riêng toàn bộ 447 cặp.
- Chỉ 5 cặp (18 kết quả) tiếp diễn ngay khi đủ điều kiện, tối đa một lần nối. Còn lại thường chờ ít nhất hai mùa, giữ độ trễ dài hơn. Tầng tháp, khế Hồng Y và trở lại cửa hàng cho phép chủ động theo hẹn. Cảnh sống trong hang chờ bốn mùa khi có cờ sống sót, kể cả chí mạng. Không cấp bù cờ cho kết quả thiếu điều kiện. Lời hẹn cũ vẫn đếm lượt lịch luyện. Dữ liệu cũ dựng lại dấu hồi từ doneEvents, không dựng lại phần thưởng.
- 1.461 kết quả hẹn, 445 đích. Trong phép kiểm riêng từng kết quả, 59 trường hợp thiếu cờ chỉ cảnh nguồn có thể cấp nên khép nhánh. 4 trường hợp có thể cần cờ từ nguồn khác. Xem [bảng điều kiện](../7i/links.csv). Khóa do lựa chọn, tuổi, cảnh giới hoặc địa điểm là hợp lệ. Số này không phải số lỗi.
- EX có sổ riêng, hồi kết dùng đúng ID, lưu lời kết theo kết quả lựa chọn. Cần dấu hồi 2 và 3, rồi đáp ứng điều kiện gốc. Khi qua đời, hậu duệ hợp lệ nhận di cảo từ đường đã qua ba hồi hoặc khép EX. Không chuyển cờ nhiệm vụ hay phát thưởng lại. Không ép nhân vật chết theo niên biểu dân bến.

| Ngoại truyện | Cảnh | Hồi kết |
|---|---:|---|
| Đan Phù Tu | 152 | Khắc Đan Phù Truyền Thừa Lưu Đời |
| Kiếm Tu | 82 | Nhất Kiếm Chặt Đứt Sợi Nhân Quả |
| Ma Tu | 82 | Quyết Chiến Đỉnh Ma Phong |
| Ngự Thú Tu | 105 | Vạn Linh Quy Nhất Đạo |
| Quỷ Tu | 52 | Đêm Bách Quỷ Triều Vương |

## 7L và 7M

[Đối chiếu ID](coverage.csv) gồm 1.689 dòng theo nguồn, không phải 1.689 sự kiện duy nhất. [Danh sách 201 tệp V4](files.csv) ghi rõ nguồn phụ. 148 cảnh trùng bản phát hành, 936 dòng dùng một phần, 372 chưa dùng và 233 chưa xác nhận. Khớp ID hay câu chữ không chứng minh người chơi đã đến mọi cảnh. Các bản đồ liên kết biên tập, ảnh, ánh xạ V3 và tư liệu chưa chứng minh được vẫn ghi riêng. Chạy python -X utf8 docs/gameplay-reborn/7n/catalog.py từ thư mục gốc để dựng lại bảng và frontier.json.

Chưa phát hành Hư Thiên Hải Vụ, Chu Tước Toái Tinh, Chư Thiên Giao Thoa (106 node, tổng 228 bản ghi kể cả NPC và kết). 30 cảnh ứng viên Bến Sông chưa nằm trong manifest. Còn 50 địa điểm, 16 công pháp, 15 so sánh, 12 bảo vật, 11 kết nối và 10 cảnh giới ngoài bản phát hành. Không tự xuất bản tuyến mới.

| Dữ liệu | Cách dùng |
|---|---|
| 49 tài nguyên | Trạm thu gom, hồi sau 4 mùa, kho và bán. Linh thạch hạ phẩm dùng số dư chính. |
| 33 công thức | 18 công thức dùng định mức theo ID. 7 bản phát hành thiếu định mức và 8 bản V4 bổ sung dùng phương cải biên do đợt này đặt, có nhãn trong game. Trang bị vào thương lộ, sinh vật vào liên hệ, hàng dự trữ có thể bán hoặc dùng bảo vệ di tích và cứu dân. |
| 36 di tích và 30 chiến trường | Dò trước, sau đó chọn khảo chứng hoặc bảo vệ. Khép hồ sơ một lần. Chiến trường Cống Tam Nhịp chờ năm 13. |
| 66 sinh vật và 74 thế lực | Tận dụng 113 hồ sơ thăm dò và thêm 27 liên hệ tại trạm. Thú hỗ trợ thu gom, thế lực giảm phí. |

Giới hạn thiết kế gồm địa điểm đại diện, cơ chế khảo sát chung, chưa mô phỏng từng trận lịch sử, sinh thái riêng, toàn bộ lịch mở cửa, công cụ, phẩm cấp hoặc xác suất thất bại của công thức. Không coi các giá trị cân bằng trong game là định mức gốc. 67 bản ghi bổ sung qua dữ liệu biên dịch cục bộ, giữ nguyên release công khai.

## 7N

- [npm test](tests.log) đạt 210/210 trên 25 tệp, 7,17 giây. [npm run build](build.log) qua TypeScript và Vite, cảnh báo chunk 647,88 kB.
- tests/unit/pathSaga.test.ts dùng rootSeed 12, RNG 7, 23, 42 cho 24 lượt ngắn qua 8 đường và 8 lượt tới kết đời. Kiểm tra riêng 5 EX bằng cách đặt điều kiện cảnh giới, tuổi, địa điểm trong test, mở qua bộ lọc game rồi chọn kết quả và thử kế thừa. Đây là test luật có kiểm soát. Chưa chơi tự nhiên 473 cảnh EX hoặc toàn bộ 2.798 cảnh từ nhân vật mới.
- Chrome production từ Khởi hành trên 1280×820 và 390×820. Dùng hồ sơ thử tạm, không sửa save cá nhân. Các lệnh tái hiện sau khi build là node docs/gameplay-reborn/7n/play.mjs, node docs/gameplay-reborn/7n/check.mjs và node docs/gameplay-reborn/7n/boat.mjs. [Trạm, EX, mốc 12 và 17](browser.log) · [Bến Sông](river.log) · [Thuyền](boat.log).

| Bằng chứng | 1280×820 | 390×820 |
|---|---|---|
| Thu gom, bấm hai lần, tải lại | [Ảnh](supply1280.png) | [Ảnh](supply390.png) |
| Chế tác | [Ảnh](craft1280.png) | [Ảnh](craft390.png) |
| Sổ EX | [Ảnh](volume1280.png) | [Ảnh](volume390.png) |
| Điều tra | [Ảnh](proof1280.png) | [Ảnh](proof390.png) |
| Nhân chứng | [Ảnh](witness1280.png) | [Ảnh](witness390.png) |
| Kết Bến Sông | [Ảnh](ending1280.png) | [Ảnh](ending390.png) |
| Thưởng thuyền | [Ảnh](reward1280.png) | [Ảnh](reward390.png) |

Tệp chính chỉnh sửa và bổ sung gồm src/tuTien/{engine,store,types,kin,pathSaga,frontier}.ts, src/tuTien/frontier.json, src/components/tuTien/{Leads,PathsAndField}.tsx, src/components/tuTien/pathsAndField.css, tests/unit/pathSaga.test.ts, docs/gameplay-reborn/7.md và thư mục 7n. Chưa thử trên điện thoại vật lý hoặc save cá nhân.
