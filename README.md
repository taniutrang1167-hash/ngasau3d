# Cần Thơ 3D — mô phỏng đô thị

Ứng dụng web CesiumJS + Vite, mở tại trung tâm Cần Thơ. Three.js được cài sẵn để mở rộng mô hình 3D tương tác.

## Chạy local

```bash
npm install
cp .env.example .env
# Điền VITE_GOOGLE_MAPS_API_KEY trong .env
npm run dev
```

## Google Photorealistic 3D Tiles

Tạo project Google Cloud, bật **Map Tiles API**, cấu hình billing và tạo API key. Đặt key vào `.env` dưới tên `VITE_GOOGLE_MAPS_API_KEY`. Không commit file `.env` hoặc đăng key công khai. Nếu triển khai Pages, thêm GitHub Actions secret tên `VITE_GOOGLE_MAPS_API_KEY`.

## Tính năng đã có trong bản hiện tại

- Camera Cesium đặt tại trung tâm Cần Thơ, có địa hình Cesium World Terrain.
- Tải Google Photorealistic 3D Tiles khi có API key hợp lệ.
- Tải theo từng vùng nhỏ dữ liệu OSM: đường, footprint nhà, địa điểm tiện ích/cửa hàng; tải lại khi nhân vật đi xa khỏi vùng đã tải.
- Nhân vật 3D cơ bản, đi bộ/chạy bằng WASD, phím mũi tên hoặc cụm nút cảm ứng.
- Một số xe mô phỏng di chuyển dọc các hình học tuyến đường OSM đã tải.
- Chạm/chọn điểm OSM để mở lời chào tiếng Việt và dùng giọng đọc tiếng Việt có sẵn của trình duyệt nếu thiết bị hỗ trợ.

## Giới hạn cần biết

Đây là bản prototype có thể mở rộng, chưa phải game mô phỏng hoàn chỉnh. Mô hình người/xe hiện là hình khối đơn giản, lời thoại NPC là câu mẫu (không phải hội thoại AI), xe là đối tượng mô phỏng chứ chưa có hệ thống giao thông thực. Dữ liệu OSM được tải theo vùng quanh người chơi và phụ thuộc máy chủ Overpass, không phải gói offline toàn thành phố. Nhà OSM là footprint/chiều cao ước lượng từ tag, không phải ảnh chụp 3D. Ảnh 3D chân thực phụ thuộc vùng phủ và điều khoản/API key của Google.

Địa giới hành chính Cần Thơ sau sắp xếp năm 2025 chưa được đóng gói thành lớp ranh giới riêng trong bản này. Không nên hiểu bản đồ hiện tại là đã bao phủ/kiểm chứng toàn bộ địa giới thành phố.
