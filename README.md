# Our Little Christmas 🎄

Không gian Web 3D Giáng sinh ấm cúng dành riêng cho hai người (**Híu** & **Bé**), xây dựng theo tài liệu *Kế hoạch phát triển Web 3D*.

## Cấu trúc thư mục

```text
Christmas/
├── client/                  # Expo + React Native Web + TypeScript + R3F + Drei + Rapier
│   ├── app/                 # Màn hình đăng nhập (index.tsx) & game (game.tsx)
│   ├── assets/
│   │   └── models/          # Mẫu 3D định dạng .glb xuất từ Blender
│   └── src/
│       ├── world/           # Đảo tuyết, cây thông, ánh sáng, camera trực giao 45°
│       ├── characters/      # Mô hình nhân vật, animation & nội suy vị trí
│       ├── interactions/    # Điều khiển WASD/Mũi tên, E (ôm), Esc (hủy)
│       ├── services/        # REST Auth API & Socket.IO client
│       └── store/           # Zustand state management
├── server/                  # Node.js + Express + Socket.IO + TypeScript
│   ├── scripts/             # Tiện ích tạo mã băm mật khẩu
│   └── src/
│       ├── auth/            # Kiểm tra mật mã băm, rate limit, phiên đăng nhập duy nhất
│       ├── config/          # Biến môi trường
│       ├── database/        # Kết nối Supabase PostgreSQL & schema.sql
│       ├── rooms/           # Quản lý phòng riêng, va chạm & trạng thái ôm
│       └── socket/          # Xử lý sự kiện Socket.IO đồng bộ hai trình duyệt
└── shared/                  # Kiểu dữ liệu & hằng số dùng chung giữa client và server
    └── types/
```

## Bắt đầu nhanh

### 1. Cài đặt thư viện
```bash
npm install
npm run build:shared
```

### 2. Tạo file `.env` và mật mã băm cho hai nhân vật
Copy file mẫu:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Tạo hash mật mã (không lưu mật mã gốc trong mã nguồn trình duyệt):
```bash
npm run hash-passcode "mat-ma-cua-hiu"
npm run hash-passcode "mat-ma-cua-be"
```
Dán kết quả vào `PASSCODE_HASH_HIU` và `PASSCODE_HASH_BE` trong `server/.env`.

### 3. (Tùy chọn) Thiết lập Supabase PostgreSQL
Mở Supabase SQL Editor và chạy nội dung file [`server/src/database/schema.sql`](./server/src/database/schema.sql), sau đó điền `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY` vào `server/.env`.

### 4. Chạy local (2 terminal)
```bash
# Terminal 1: Backend (http://localhost:3001)
npm run dev:server

# Terminal 2: Expo Web (http://localhost:8081)
npm run dev:client
```

## Lộ trình phát triển
1. Khởi tạo Expo + TypeScript và mở được cảnh 3D trên web ✅ (đã dựng khung)
2. Dựng đảo, cây thông, tuyết, ánh sáng và camera
3. Đưa hai nhân vật GLB vào cảnh, thử đi bộ, va chạm và căn tư thế ôm
4. Hoàn thiện xác thực hai mật mã, khôi phục phiên và đăng xuất
5. Đồng bộ hai trình duyệt trong cùng một phòng
6. Hoàn thiện tư thế ôm và hiệu ứng trái tim
7. Kiểm thử trên hai máy, tối ưu cảnh và triển khai (Vercel + Railway/Render)
