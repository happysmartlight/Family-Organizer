# Thay đổi

Ghi theo phiên bản, mới nhất ở trên. Nội dung mục của từng phiên bản được dùng làm ghi chú
hiển thị trong **Thiết lập → Hệ thống & Sao lưu → Phiên bản & Cập nhật**.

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
