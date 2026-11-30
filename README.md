# FPoly FC Team Builder

Website quản lý đội bóng: cầu thủ, hồ sơ/chỉ số, lịch trận, địa điểm Google Maps, điểm số và chia đội ngẫu nhiên cho trận 5vs5, 6vs6 hoặc 7vs7.

## Chạy local

Mở `index.html` bằng trình duyệt hoặc dùng một static server. Tài khoản demo: `admin` / `fpolyfc1234`.

## Kết nối Firebase Realtime Database

1. Tạo Firebase project và bật **Realtime Database**.
2. Sao chép `firebase-config.example.js` thành `firebase-config.js`, rồi điền cấu hình web app Firebase.
3. Khi app hiển thị “Đang đồng bộ Firebase”, dữ liệu được lưu ở nút `fpolyFc` trong database.

Trong lúc phát triển, Firebase rules có thể cho phép đọc/ghi. Trước khi dùng thật, thay mật khẩu demo bằng Firebase Authentication và giới hạn Database Rules — mật khẩu hard-code trong frontend không phải cơ chế bảo mật thực sự.

## GitHub Pages

Workflow `.github/workflows/deploy-pages.yml` tự deploy mỗi lần push vào nhánh `main`. Trong repository settings, chọn **Pages → Source: GitHub Actions**.
