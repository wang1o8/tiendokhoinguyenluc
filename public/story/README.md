# Nội dung Tiên Đồ Khởi Nguyên Lục · Khởi

Lưu văn bản mới hiển thị cho người chơi tại đây bằng UTF-8. Trong src chỉ giữ logic, ID và tham chiếu tới dữ liệu. Không đổi ID đã dùng trong save.

- catalog chứa danh mục và nội dung nền. backgrounds, talents, origin_events, endings, events lần lượt là xuất thân, thiên phú, ký ức khởi đầu, kết cục và sự kiện gốc. tales chứa tám tuyến, đọc cùng text/dao.json cho các chặng đạo lộ.
- text chứa từ điển theo màn hình và hệ thống. Giữ nguyên khóa và ký hiệu thay thế trong câu. Cần build lại sau khi thay đổi text hoặc catalog.
- packs chứa sự kiện được nạp theo manifest.json. Chỉ đăng ký pack đã duyệt. Không để bản nháp hay nguyên tác ở thư mục public.
- Hướng dẫn và schema tại story_pipeline/v2/README.md trong dự án.
