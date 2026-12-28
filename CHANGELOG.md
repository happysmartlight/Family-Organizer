# Thay đổi

Ghi theo phiên bản, mới nhất ở trên. Nội dung mục của từng phiên bản được dùng làm ghi chú
hiển thị trong **Thiết lập → Hệ thống & Sao lưu → Phiên bản & Cập nhật**.

## [1.4.0] - 2026-12-28

Bản này tập trung vào **riêng tư, tiền bạc và những chỗ hỏng**. Không ai phải đăng nhập lại.

### Riêng tư
- Ghi chú, lịch và việc để **Riêng tư** giờ chỉ người tạo, người được giao và Admin nhận được. Trước đây app chỉ ẩn trên màn hình, dữ liệu vẫn gửi tới mọi máy.
- Ảnh hóa đơn, giấy tờ, tài sản và khoản nợ phải đăng nhập mới mở được; tài khoản trẻ em và khách không xem được.
- **Đăng xuất** dọn sạch dữ liệu của người vừa dùng trên máy đó và tắt thông báo của họ. Đăng nhập lại thì bật lại thông báo trong **Thiết lập** nếu cần.
- **Đổi mật khẩu** sẽ đăng xuất các máy khác của tài khoản đó; máy đang dùng vẫn giữ nguyên.
- Trẻ em không còn tự đặt được điểm thưởng cho việc của mình.
- Trang chủ không còn hiện ghi chú riêng tư của người khác, kể cả với Admin.

### Tiền bạc
- Bấm đúp nút trả hóa đơn, hoặc hai người cùng bấm, chỉ ghi **một** khoản chi.
- Hóa đơn và việc lặp vào ngày 29, 30, 31 không còn bị nhảy sang tháng sau.
- Trả nợ hoặc góp tiết kiệm không thành công thì app báo ngay, trước đây im lặng.
- Ô số lượng và diện tích tài sản nhập được số lẻ như **0,05**.

### Sửa lỗi
- Lưu dữ liệu thất bại (ví dụ đầy ổ đĩa) thì app báo **chưa được lưu**, không còn báo thành công.
- Mất mạng hoặc máy chủ đang khởi động lại không còn làm bạn bị đăng xuất: app tự thử lại.
- Khi mất mạng, app nói rõ thay đổi lúc đó sẽ **không** được lưu.
- Ngày tự điền không còn bị lùi về hôm qua trong khoảng 0h–7h sáng.
- Xóa khoản nợ, mục tiêu tiết kiệm, ngân sách, lịch thuốc, mũi tiêm, số đo đều hỏi lại trước.
- Bấm nhanh nhiều lần nút lưu không còn tạo mục trùng.
- Điện thoại và máy tính bảng thấy được nút sửa, xóa của ghi chú, lịch và danh sách đi chợ.
- Nhắc lịch lặp lại đúng từng lần; đổi hạn thì nhắc lại theo hạn mới.
- Một màn hình bị lỗi thì hiện nút **Tải lại** thay vì trắng cả app.
- Khôi phục bản sao lưu sẽ tự tạo một bản sao lưu an toàn trước.

### Thay đổi
- **Văn phòng ảo HSL** đã được gỡ khỏi **Ứng dụng trong nhà**.
- Link đăng ký lịch trong **Thiết lập** giờ riêng cho từng người và có cả lịch riêng tư của người đó. Link cũ vẫn chạy nhưng chỉ có lịch chung.

## [1.3.0] - 2026-11-29

### Mới
- **Văn phòng ảo HSL** có mặt trong **Ứng dụng trong nhà** (tab **Quản lý Server**, chỉ Admin), cạnh Car Rental và KidTube:
  - Xem văn phòng ảo đang chạy hay lỗi, đang ở bản nào, có bao nhiêu thay đổi mới kèm danh sách thay đổi.
  - Bấm **Cập nhật**, **Khởi động lại** hoặc **Mở** ngay tại đây.
  - Trước khi cập nhật, app báo nếu đang có nhân viên AI làm việc dở, vì cập nhật sẽ cắt ngang việc đó.

### Ghi chú
- Máy nào chưa cài Văn phòng ảo thì không có gì thay đổi. Để Văn phòng ảo hiện ra, chạy lại `setup.sh` của liu-homelab trên Pi một lần.

## [1.2.0] - 2026-10-31

### Mới
- **Ứng dụng trong nhà** (tab **Quản lý Server**, chỉ Admin): Family Organizer giờ là nơi điều khiển chung cho các app khác chạy trên máy chủ nhà — **Car Rental** và **KidTube**.
  - Xem từng app đang chạy hay lỗi, đang ở bản nào, có bản mới không (KidTube hiện luôn danh sách thay đổi mới).
  - Bấm **Cập nhật** ngay tại đây — app đó vẫn tự sao lưu và tự quay về bản cũ nếu lỗi, y như khi cập nhật trong chính nó. KidTube báo trước nếu có bé đang xem.
  - Bấm **Khởi động lại** khi một app bị treo hay không vào được — làm được cả khi app đó không phản hồi.
  - Nút **Mở** để vào thẳng app.
- **Máy chủ tự trông chừng**: mỗi phút kiểm tra mọi container của nhà (Immich, Car Rental, KidTube, FileBrowser…). Container nào chạy mà mất mạng/mất cổng, hoặc không khởi động được sau khi mất điện, sẽ được tự dựng lại và báo qua Telegram. Danh sách container và các lần tự sửa gần đây hiện trong thẻ **Ứng dụng trong nhà**.

### Ghi chú
- Dịch vụ cập nhật tự nâng cấp ngay sau khi lên bản này. Để điều khiển được Car Rental và KidTube, cần chạy lại `setup.sh` của liu-homelab trên Pi một lần và cập nhật mỗi app một lần trong chính app đó.

## [1.1.0] - 2026-10-09

### Mới
- **Cập nhật Immich ngay trong app** (tab **Quản lý Server**, chỉ Admin): thẻ Immich so bản đang chạy với bản mới nhất trên GitHub. Có bản mới thì bấm **Cập nhật lên vX** — app chạy `docker compose pull` + `docker compose up -d` cho `immich-server` và `immich-machine-learning`, chờ Immich chạy ổn rồi báo xong, có tiến trình từng bước và nhật ký.
  - Ghi chú phát hành của Immich có **breaking changes** thì app cảnh báo trước để bạn đọc kỹ.
  - Báo qua Telegram khi Immich có bản mới và khi cập nhật xong / lỗi.
  - Immich **không** tự cập nhật ban đêm — luôn do bạn bấm.

### Sửa lỗi
- Lần kiểm tra bản mới trên GitHub bị lỗi (mất mạng…) không còn làm bỏ qua thông báo và tự cập nhật của lượt đó.

### Ghi chú
- Dịch vụ cập nhật tự nâng cấp ngay sau khi lên bản này — không cần làm gì thêm trên Pi.

## [1.0.0] - 2026-10-09

Bản phát hành đầu tiên có số phiên bản. Từ bản này, app được cập nhật ngay trong
**Thiết lập → Hệ thống & Sao lưu → Phiên bản & Cập nhật** — không cần mở terminal.

### Cập nhật kiểu mới
- **Xem trước có gì mới**: mỗi phiên bản kèm ghi chú thay đổi, đọc ngay trong app trước khi cài.
- **Cập nhật một chạm**: bấm **Cập nhật ngay**, app tự sao lưu dữ liệu, tải bản mới, khởi động lại và hiện tiến trình từng bước (Sao lưu → Tải bản mới → Khởi động lại → Kiểm tra → Xong). Xong tự tải lại trang.
- **Tự cứu khi lỗi**: bản mới khởi động không lên thì tự quay về bản đang chạy và khôi phục dữ liệu lúc trước khi cập nhật.
- **Quay về bản cũ**: chọn bất kỳ phiên bản trước trong danh sách; có thể khôi phục cả dữ liệu về lúc trước khi cập nhật nếu bản mới làm hỏng dữ liệu.
- **Tự cập nhật ban đêm** (tùy chọn): chọn giờ, có bản mới thì app tự cài.
- **Báo qua Telegram** (nếu đã cấu hình bot): khi có bản mới, khi bắt đầu cập nhật và khi xong / bị quay về.
- Banner **"Đã có bản mới vX.Y.Z"** hiện trên mọi máy đang mở app, bấm để tải lại.
- Thay Watchtower bằng dịch vụ cập nhật riêng (`family-organizer-updater`): không mở cổng mạng, chỉ đụng tới Family Organizer, không ảnh hưởng ứng dụng khác chạy chung máy.

### Cần làm một lần trên Pi
- Stack liu-homelab: `cd ~/liu-homelab && git pull && sudo bash setup.sh` (thêm dịch vụ cập nhật, bỏ Watchtower). Các lần sau cập nhật hoàn toàn trong app.
