# Sổ tay TDV OTC

App hỗ trợ công việc hằng ngày của **trình dược viên kênh nhà thuốc (OTC)**. Chạy trên máy tính (Chrome, Edge, Safari) và iPhone (cài qua Safari, dạng PWA), dùng được cả khi không có mạng.

## Chức năng
- **Lịch thăm**: thêm lịch viếng thăm nhà thuốc, lập lịch hàng loạt theo tuyến (thứ trong tuần), đánh dấu đã thăm, ghi kết quả, gọi điện, chỉ đường Google Maps, thêm vào Google Lịch, xuất file `.ics` cho Lịch iPhone.
- **Nhà thuốc**: hồ sơ (chủ NT, SĐT, địa chỉ, khu vực, tuyến, hạng A/B/C/D, ngày sinh), tìm kiếm và lọc, nút gọi/Zalo/bản đồ, lịch sử đơn hàng và viếng thăm, nhắc sinh nhật, nhập danh sách từ Excel.
- **Đơn hàng**: tạo đơn từ danh mục sản phẩm (hiện CTKM khi chọn), chiết khấu từng dòng và cả đơn, trạng thái đơn, gửi đơn qua Zalo/tin nhắn, xuất Excel.
- **Báo cáo DS**: tải file báo cáo chỉ số TDV hằng tháng (PDF hoặc Excel) → chỉ số tuân thủ, điểm và doanh thu Tái đơn/Mở mới, doanh số theo khách hàng, sản phẩm, tuyến MCP; gợi ý khách chưa có đơn, khách giảm doanh số, sản phẩm cần tái đơn; đồng bộ khách hàng vào danh sách nhà thuốc.
- **Sản phẩm**: danh mục (mã, quy cách, giá, nhóm, CTKM), nhập từ Excel.
- **Công nợ**: tải file Excel công nợ (tự nhận diện cột), lọc theo trình dược viên trong file, quá hạn mặc định sau 30 ngày kể từ ngày hóa đơn, tuổi nợ, nhắc nợ; kèm công nợ từ đơn hàng tạo trong app.
- **Ghi chú**: ghi chú theo nhãn (phản hồi NT, đối thủ, thị trường…), việc cần làm có hạn.
- **Tổng hợp**: gom dữ liệu từ Báo cáo DS, Công nợ, Đơn hàng, Lịch thăm, Ghi chú → doanh số (theo báo cáo công ty, hoặc đơn trong app nếu chưa có báo cáo), so chỉ tiêu, lũy kế năm, công nợ và nợ quá hạn, điểm Tái đơn/Mở mới, độ phủ khách hàng, chỉ số làm việc, cảnh báo cần chú ý, sao chép báo cáo tổng hợp.
- **Cài đặt**: thông tin TDV, chỉ tiêu tháng, sao lưu / khôi phục dữ liệu (file `.json`), giao diện sáng/tối.

## Dữ liệu
Dữ liệu lưu ngay trên thiết bị (localStorage), không gửi lên máy chủ nào. Để chuyển dữ liệu giữa máy tính và iPhone: **Cài đặt → Sao lưu** ở máy này, rồi **Khôi phục** file đó ở máy kia (chọn *Gộp* hoặc *Thay thế*).

## Chạy thử trên máy tính
Mở thư mục này bằng một web server tĩnh, ví dụ:
```
python3 -m http.server 8000
```
rồi vào `http://localhost:8000`.

## Cài lên iPhone
App cần được đưa lên một địa chỉ web `https` (ví dụ GitHub Pages, Netlify, Cloudflare Pages). Sau đó trên iPhone: mở địa chỉ bằng **Safari → Chia sẻ → Thêm vào MH chính**.

Với GitHub Pages: vào **Settings → Pages**, chọn *Deploy from a branch*, nhánh `main`, thư mục `/ (root)`. (GitHub Pages cho repo riêng tư cần gói GitHub Pro; với tài khoản miễn phí cần để repo ở chế độ public.)

## Cập nhật app
Khi sửa code, tăng `VERSION` trong `sw.js` để thiết bị nhận bản mới.

## Cấu trúc
- `index.html`, `style.css`, `app.js`: giao diện và logic
- `manifest.webmanifest`, `sw.js`, `icons/`: cấu hình PWA và chạy offline
- `vendor/xlsx.full.min.js`: thư viện SheetJS (Apache-2.0) đọc/ghi Excel
- `vendor/pdfjs/`: thư viện PDF.js (Apache-2.0) đọc file báo cáo PDF
- `report-parse.js`, `rep.js`: đọc và phân tích báo cáo doanh số TDV
- `sum.js`: trang Tổng hợp
