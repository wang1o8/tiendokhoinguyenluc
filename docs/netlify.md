# Đưa Tiên Đồ lên Netlify

## Tải thủ công

Trong D:\idle dùng Node 24.21.0 theo .nvmrc. Trên máy mới chạy npm ci từ package-lock.json. Chạy npm run build rồi kéo riêng thư mục dist vào Netlify Drop. Không đưa mã nguồn, .backup hay node_modules lên. Khi cập nhật, chọn đúng site cũ để giữ địa chỉ. Bản thủ công sử dụng biến lúc build trên máy, không đọc netlify.toml trên máy chủ.

## Build từ Git

Khi có repository, đặt thư mục gốc tại nơi chứa package.json và netlify.toml. Lệnh npm run build, xuất dist. Cần cả src, tests, public, package-lock.json và cấu hình TypeScript/Vite. Không bỏ devDependencies vì build dùng tsc và Vite. Không cần khóa API hay cơ sở dữ liệu. Ứng dụng đang mở từ gốc tên miền, chưa dùng định tuyến theo URL.

## Các môi trường

- npm run dev bật F3.
- Deploy Preview và Branch Deploy bật VITE_ENABLE_LAB=true. Ai truy cập bản này cũng có thể thấy F3.
- Production đặt VITE_ENABLE_LAB=false. Khi build tay cần bỏ biến này hoặc đặt false. Biến VITE_ công khai trong ứng dụng, không đặt bí mật vào đây.
- npm run preview để kiểm tra dist cục bộ. public/_headers được sao chép sang dist để Netlify áp dụng. Không cache dài hạn toàn bộ assets vì có ảnh và âm thanh giữ nguyên tên.

## Kiểm tra sau khi triển khai

Mở trang chính ở điện thoại, kiểm tra F3 ẩn, vào Khởi hành, lưu và tải lại. Kiểm tra Network cho ảnh, âm thanh, story và orchestra. Save dùng localStorage theo trình duyệt và origin. Localhost, URL preview và tên miền chính không chia sẻ save. Giữ bản sao save trước khi chuyển tên miền.
