# Cần Thơ 3D — bản mô phỏng web

Ứng dụng khám phá địa lý 3D chạy bằng Vite + CesiumJS, có thể hiển thị Google Photorealistic 3D Tiles khi cấu hình đúng API key. Dữ liệu đường, footprint nhà và địa điểm được tải theo vùng từ OpenStreetMap/Overpass.

## Chạy dự án

```bash
npm install
cp .env.example .env
# sửa .env và đặt VITE_GOOGLE_MAPS_API_KEY
npm run dev
```

## Triển khai GitHub Pages

1. Repository Settings → Pages → Build and deployment → chọn GitHub Actions.
2. Repository Settings → Secrets and variables → Actions → New repository secret.
3. Tạo secret tên `VITE_GOOGLE_MAPS_API_KEY` và dán API key Google Maps Platform.
4. Kiểm tra Actions để xem build/deploy có thành công không.

Google Map Tiles API cần bật dịch vụ, billing và giới hạn key theo website của bạn. Không đưa key thật vào Git. Nếu không có key, ứng dụng vẫn mở Cesium nhưng lớp Google Photorealistic 3D Tiles sẽ không tải.

## Điều khiển

- PC: WASD hoặc phím mũi tên để di chuyển; Shift để chạy.
- Điện thoại: cụm nút cảm ứng.
- Tìm địa điểm: nhập tên đường/địa danh Cần Thơ trong ô tìm kiếm.
- GPS: nút định vị yêu cầu người dùng cấp quyền vị trí; nên chạy trên HTTPS.
- Theo dõi: bật/tắt camera bám theo nhân vật.
- Chọn địa điểm OSM để xem thông tin và dùng giọng đọc tiếng Việt của trình duyệt nếu thiết bị có voice vi-VN.

## Công nghệ

- CesiumJS: địa cầu 3D, camera, địa hình, entity và Google 3D Tiles.
- Vite: dev server và build.
- OpenStreetMap + Overpass API: dữ liệu đường, công trình có footprint và POI theo vùng.
- Web Speech API: đọc lời chào mẫu tiếng Việt.
- GitHub Actions: build và deploy Pages.

## Giới hạn quan trọng — không quảng cáo quá khả năng

Đây là prototype mô phỏng địa lý, không phải game AAA hay bản sao chính xác từng căn nhà. Nhân vật và phương tiện hiện là entity hình học đơn giản; không có animation skeletal, lái xe, AI giao thông, hội thoại AI thời gian thực hoặc hệ thống nhiệm vụ. Lời thoại là mẫu, không phải người dân thật. Nhà OSM chỉ dùng footprint và chiều cao có tag hoặc ước lượng; Google 3D Tiles mới là lớp ảnh 3D chân thực và phụ thuộc vùng phủ/API key/billing.

Dữ liệu OSM tải theo cửa sổ quanh người chơi nên không phải bản đồ offline toàn thành phố. Máy chủ Overpass/Nominatim có giới hạn sử dụng, có thể chậm hoặc tạm từ chối. Không nên gọi liên tục hoặc dùng như backend thương mại không giới hạn.

Cần Thơ mở rộng địa giới năm 2025 gồm khu vực Cần Thơ, Hậu Giang và Sóc Trăng trước sắp xếp. Bản hiện tại chưa đóng gói và kiểm chứng lớp polygon địa giới mới này; camera có thể di chuyển ra ngoài vùng trung tâm nhưng không đồng nghĩa đã có dữ liệu chi tiết toàn địa giới.

## Kiểm thử

GitHub Actions workflow `Build check` chạy `npm install` và `npm run build`. Workflow Pages triển khai khi repo đã bật GitHub Pages bằng GitHub Actions. Chỉ đánh dấu phát hành thành công khi tab Actions hiển thị trạng thái xanh.
