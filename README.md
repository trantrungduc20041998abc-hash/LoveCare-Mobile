# LoveCare Mobile 2.0 — Offline hoàn toàn

LoveCare là ứng dụng React Native + Expo cho Android và iOS, giao diện tiếng Việt xanh dương Liquid Glass. Ứng dụng được thiết kế để hoạt động không cần Internet.

## Chức năng
- Theo dõi nhịp tim, huyết áp, cân nặng, chiều cao, giấc ngủ và lượng nước uống.
- Tính BMI tham khảo, tổng hợp lượng nước trong ngày, số lần ghi trong 7 ngày và biểu đồ xu hướng cân nặng.
- Gợi ý chú ý với một số chỉ số ngoài ngưỡng tham khảo; không chẩn đoán bệnh.
- Mẫu nhắc nhanh uống nước, uống thuốc, đo huyết áp, vận động và đi ngủ; thông báo thử và trạng thái quyền thông báo.
- Tổng quan các chỉ số sức khỏe gần nhất.
- Nhật ký sức khỏe: nhịp tim, huyết áp, cân nặng, thời lượng ngủ; kiểm tra phạm vi dữ liệu; xem lịch sử và xóa bản ghi.
- Nhắc nhở hằng ngày: tạo, bật/tắt, xóa; lên lịch thông báo cục bộ của hệ điều hành.
- Trang Thói quen+: đánh dấu thói quen, nhật ký cảm xúc, tủ thuốc cá nhân và lịch hẹn khám.
- Xu hướng cân nặng lọc theo 7 ngày, 30 ngày hoặc 1 năm; ghi chú triệu chứng trong nhật ký sức khỏe.
- Khóa ứng dụng tùy chọn bằng vân tay / Face ID nếu thiết bị hỗ trợ.
- Xuất bản sao lưu JSON qua chức năng chia sẻ của hệ điều hành và khôi phục bằng cách dán JSON vào ứng dụng.
- Trang Riêng tư: giải thích nơi lưu dữ liệu, trạng thái offline và xóa toàn bộ dữ liệu trên thiết bị.
- Không có tài khoản, đăng nhập, đăng ký, mật khẩu, ghép đôi, máy chủ, phân tích từ xa hoặc đồng bộ đám mây.

## Lưu trữ và riêng tư
- Dữ liệu lưu trong vùng lưu trữ riêng của ứng dụng trên điện thoại bằng AsyncStorage.
- Ứng dụng không gửi nhật ký sức khỏe lên Internet. Android được cấu hình chặn quyền `INTERNET` và `ACCESS_NETWORK_STATE`.
- Lời nhắc dùng thông báo cục bộ; cần cấp quyền thông báo trên điện thoại.
- Dữ liệu không tự đồng bộ sang điện thoại khác. Gỡ ứng dụng hoặc xóa dữ liệu ứng dụng có thể làm mất nhật ký và lời nhắc.
- Dữ liệu nhật ký thông thường vẫn được lưu bằng AsyncStorage, không phải cơ sở dữ liệu mã hóa đầu-cuối. Khóa sinh trắc học lưu cờ bật/tắt trong SecureStore; sinh trắc học dựa trên cơ chế bảo mật hệ điều hành. Bật khóa màn hình và mã hóa thiết bị. Hãy bật khóa màn hình và mã hóa thiết bị; không dùng ứng dụng làm nơi lưu trữ hồ sơ y tế chính thức.
- LoveCare chỉ hỗ trợ ghi chép, không chẩn đoán và không thay thế tư vấn y tế.

## Lưu ý sao lưu
- Bản sao lưu là JSON dạng văn bản. Hãy chỉ lưu/chia sẻ đến nơi bạn tin cậy vì tệp có thể chứa thông tin sức khỏe.
- Khôi phục thay thế dữ liệu hiện tại. Lịch nhắc được lưu lại nhưng người dùng cần kiểm tra và bật lại các thông báo sau khôi phục.
- Tùy chọn sinh trắc học cần thiết bị có phần cứng và đã đăng ký vân tay/Face ID.

## Chạy thử
Yêu cầu Node.js 20+ và npm:

```bash
npm install
npx expo start
```

Cài Expo Go trên Android/iPhone để thử giao diện. Thông báo cục bộ nên được kiểm tra trên thiết bị thật.

## Build APK Android

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

Profile `preview` trong `eas.json` được cấu hình xuất APK. Build cloud cần Internet trên máy build, nhưng ứng dụng sau khi cài không cần Internet.

## Build iOS

```bash
eas build -p ios --profile production
```

Cần tài khoản Apple Developer để ký và phát hành qua TestFlight/App Store. iPhone không cài được APK Android.

## Cấu hình
- Expo SDK 52 / React Native 0.76
- Android package: `com.lovecare.app`
- iOS bundle identifier: `com.lovecare.app`
- Android: chặn quyền Internet và quyền đọc trạng thái mạng.
- Thông báo: cục bộ, không dùng push notification.
