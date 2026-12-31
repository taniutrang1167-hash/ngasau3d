# Cần Thơ 3D — mô phỏng đô thị

Dự án Vite + CesiumJS + Three.js, khởi tạo bản đồ 3D tại trung tâm Cần Thơ. Google Photorealistic 3D Tiles cần API key riêng; dữ liệu đường OSM được lấy từ Overpass API công cộng.

## Chạy trên máy tính

```bash
npm install
cp .env.example .env
# Mở .env và điền VITE_GOOGLE_MAPS_API_KEY
npm run dev
```

Mở địa chỉ Vite hiển thị trong terminal. Có thể dùng `npm run build` để kiểm tra build.

## Google 3D Tiles

Trong Google Cloud, bật billing và Map Tiles API, tạo API key, giới hạn key theo nhu cầu rồi đặt vào biến `VITE_GOOGLE_MAPS_API_KEY` trong file `.env`. Không commit file `.env` lên GitHub.

## Phạm vi hiện tại

Bản khởi tạo hiện có: camera Cesium đặt tại trung tâm Cần Thơ, địa hình Cesium World Terrain, lớp Google Photorealistic 3D Tiles (khi có key), và lớp đường OSM cho khu vực trung tâm. Đây chưa phải dữ liệu phủ toàn bộ địa giới Cần Thơ, chưa có nhân vật/xe/NPC; các phần đó cần triển khai ở những bước tiếp theo. OSM Overpass là dịch vụ công cộng có giới hạn truy vấn.
