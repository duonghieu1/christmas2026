# Thư mục mẫu 3D (GLB)

Đặt các file mô hình `.glb` xuất từ Blender tại đây:
- `hiu.glb` — Nhân vật Híu (tóc đen ngắn, mũ Noel, áo len đỏ, khăn xanh, bốt nâu)
- `be.glb` — Nhân vật Bé (tóc dài, băng đô tuần lộc, áo trắng hồng, khăn đỏ, bốt trắng)
- Tùy chọn: `tree.glb`, `cabin.glb`, `snowman.glb`, `bench.glb`, `campfire.glb`

Lưu ý khi xuất từ Blender:
- Đặt gốc tọa độ (pivot) nằm ngay dưới bàn chân (`Y = 0` trong Three.js).
- Kiểm tra tỉ lệ hai nhân vật để khi ôm nhau tay khớp tự nhiên.
- Đặt tên animation clips rõ ràng: `idle`, `walk`, `hug` để `AnimationMixer` phát đồng bộ.
