# Nhật ký thay đổi LoveCare

## 1.2.0 — Offline hoàn toàn
- Loại bỏ toàn bộ màn hình và phương thức đăng nhập/đăng ký.
- Gỡ Supabase, cấu hình máy chủ, đồng bộ đám mây và ghép đôi trực tuyến.
- Nhật ký sức khỏe và lời nhắc chỉ lưu bằng AsyncStorage trên thiết bị.
- Giữ nguyên dữ liệu cục bộ cũ bằng cách tiếp tục dùng các khóa `lc_logs` và `lc_reminders`.
- Thêm trang Riêng tư, hiển thị trạng thái offline và công cụ xóa dữ liệu cục bộ.
- Chặn quyền Internet và trạng thái mạng trong Android manifest.

## 1.3.0 — Theo dõi sức khỏe và nhắc nhở nâng cấp
- Bổ sung chiều cao và lượng nước uống vào nhật ký sức khỏe.
- Tính BMI tham khảo từ chiều cao/cân nặng đã ghi.
- Tổng hợp lượng nước đã ghi nhận trong ngày và số bản ghi trong 7 ngày.
- Thêm biểu đồ cột xu hướng cân nặng từ tối đa 7 lần ghi gần nhất.
- Thêm cảnh báo tham khảo khi huyết áp hoặc nhịp tim nằm ngoài ngưỡng gợi ý; không dùng để chẩn đoán.
- Thêm các mẫu nhắc nhanh: uống nước, uống thuốc, đo huyết áp, vận động và đi ngủ.
- Hiển thị trạng thái quyền thông báo và nút gửi thông báo thử.
- Giữ toàn bộ dữ liệu và lịch nhắc cục bộ, không thêm quyền Internet hoặc máy chủ.

## 2.0.0 — Nâng cấp 5 nhóm chức năng
- Mở rộng tổng quan và xu hướng cân nặng theo 7 ngày, 30 ngày hoặc 1 năm.
- Bổ sung ghi chú triệu chứng vào nhật ký sức khỏe.
- Thêm theo dõi thói quen hằng ngày có lưu cục bộ.
- Thêm nhật ký cảm xúc, tủ thuốc cá nhân và lịch hẹn khám.
- Bổ sung xuất bản sao lưu JSON qua bảng chia sẻ của hệ điều hành và khôi phục từ JSON do người dùng dán vào.
- Bổ sung tùy chọn khóa ứng dụng bằng sinh trắc học qua SecureStore và LocalAuthentication.
- Giữ thiết kế offline, không thêm dịch vụ đám mây hoặc tài khoản.
