# Gia Phả Dòng Họ — đóng gói APK Android (TWA)

Bộ file: `index.html`, `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, cùng các ảnh `Background.png`, `Khung.png`, `rong.png`, `Vien2.png`, `Thẻ.png` (đặt chung một thư mục).
Cấu hình đóng gói (không cần đưa lên web): `twa-manifest.json`. Tệp `assetlinks.json` đặt vào `/.well-known/`.

Thay `giapha.example.com` bằng tên miền thật của bạn trong `twa-manifest.json` (các dòng `host`, `iconUrl`, `maskableIconUrl`, `webManifestUrl`, `fullScopeUrl`).

## Bước 1 — Đưa website lên HTTPS
1. Chọn nơi lưu trữ có HTTPS: GitHub Pages, Netlify, Cloudflare Pages hoặc hosting riêng.
2. Tải lên cùng một thư mục gốc: `index.html`, `manifest.json`, `sw.js`, 3 file `icon-*.png` và toàn bộ ảnh nền/khung/rồng/viền/thẻ.
3. Mở `https://giapha.example.com/` trên Chrome, kiểm tra: mở được, không báo lỗi mixed content, DevTools → Application → Manifest và Service Workers đều hiện đúng.
4. Nếu dùng GitHub Pages, thêm file rỗng tên `.nojekyll` ở thư mục gốc để thư mục `.well-known` không bị bỏ qua.

## Bước 2 — Tạo khóa ký và đặt assetlinks.json
1. Tạo khóa ký (giữ file và mật khẩu cẩn thận, mất khóa thì không cập nhật được APK):
   `keytool -genkeypair -v -keystore android.keystore -alias android -keyalg RSA -keysize 2048 -validity 10000`
2. Lấy dấu vân tay SHA-256:
   `keytool -list -v -keystore android.keystore -alias android`
   rồi sao chép dòng `SHA256: AA:BB:...`.
3. Dán dấu vân tay vào `assetlinks.json` (thay chuỗi mẫu `00:11:22:...`), giữ nguyên `package_name` là `com.giapha.dongho`.
4. Tải file lên đường dẫn đúng: `https://giapha.example.com/.well-known/assetlinks.json` (phải mở được bằng trình duyệt, trả về JSON, không chuyển hướng).

## Bước 3 — Build APK bằng Bubblewrap
1. Cài Node.js 18+ và JDK 17, sau đó: `npm install -g @bubblewrap/cli`
2. Tạo thư mục trống, chép vào đó `twa-manifest.json` và `android.keystore` (đã sửa `host`), rồi chạy: `bubblewrap build`
   (lần đầu Bubblewrap sẽ hỏi đường dẫn JDK/Android SDK và tự tải Android SDK; nhập mật khẩu khóa khi được hỏi).
   Cách khác: `bubblewrap init --manifest=https://giapha.example.com/manifest.json` rồi `bubblewrap build`.
3. Kết quả: `app-release-signed.apk` (cài trực tiếp) và `app-release-bundle.aab` (đưa lên Google Play).

## Bước 4 — Cài APK lên điện thoại
1. Chép `app-release-signed.apk` sang điện thoại (hoặc cắm cáp rồi chạy `bubblewrap install`).
2. Bật "Cài ứng dụng từ nguồn không xác định" cho trình quản lý tệp, mở file APK và cài đặt.
3. Mở ứng dụng "Gia Phả" lần đầu khi có mạng (để nạp offline), từ lần sau mở được cả khi mất mạng.
4. Nếu ứng dụng hiện thanh địa chỉ phía trên, nghĩa là `assetlinks.json` chưa khớp: kiểm tra lại dấu vân tay, `package_name` và đường dẫn ở Bước 2.

## Bước 5 — Cập nhật khi website thay đổi
1. Thay `index.html` (và các file ảnh khác nếu có) trên website, đồng thời tăng số `VERSION` ở đầu `sw.js` (ví dụ `1.0.1`) rồi tải lên.
2. Ứng dụng tự kiểm tra khi mở, mỗi 30 phút và khi quay lại màn hình; có bản mới sẽ tự tải về và tải lại trang. Hoặc bấm nút "🔄 Cập nhật" ở thanh dưới cùng bên trái.
3. Không cần cài lại APK khi chỉ đổi nội dung website. Chỉ build và cài lại APK khi đổi tên, biểu tượng, màu, `packageId` hoặc `host` (khi đó tăng `appVersionCode` và `appVersionName` trong `twa-manifest.json`, rồi `bubblewrap update` và `bubblewrap build`).
4. Dữ liệu gia phả lưu ngay trên điện thoại (localStorage + IndexedDB) nên không bị mất khi cập nhật, nhưng vẫn nên bấm "💾 Sao lưu" định kỳ và giữ nguyên tên miền (đổi tên miền sẽ coi như ứng dụng mới, mất dữ liệu cũ nếu chưa sao lưu).

## Đồng bộ dữ liệu gia phả qua website (tùy chọn, dùng cho nhiều thiết bị)
Bấm nút "☁ Đồng bộ" ở thanh dưới cùng bên trái. Dữ liệu được lưu thành file `giapha-data.json` ngay trong kho GitHub của website; mỗi lần chỉnh sửa, số "Dữ liệu vN" tự tăng.
1. Thiết bị **ghi** dữ liệu: tạo mã truy cập tại GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Chọn đúng kho của website, quyền Permissions → Contents = Read and write. Dán mã vào ô "Mã truy cập", bấm "Lưu cấu hình" rồi "Kiểm tra kết nối". Mã chỉ lưu trên máy đó.
2. Thiết bị chỉ **xem**: để trống mã; ứng dụng tự đọc file `giapha-data.json` công khai trên website (có thể chậm vài phút sau mỗi lần ghi).
3. Khi chỉnh sửa và có mạng: ứng dụng tự đẩy dữ liệu lên sau khoảng 3 giây. Mất mạng thì chờ, có mạng lại tự đồng bộ.
4. Khi mở ứng dụng, khi quay lại màn hình và mỗi 5 phút: tự nhận dữ liệu mới từ website. Nếu cả hai nơi cùng thay đổi, ứng dụng tự gộp theo từng người (người nào sửa sau cùng thì giữ), có sao lưu tự động trước khi gộp.
5. Ứng dụng vẫn chạy offline bằng dữ liệu trên máy. Nút "💾 Sao lưu" vẫn nên dùng định kỳ. Nếu kho là riêng tư thì thiết bị không có mã không đọc được dữ liệu.
