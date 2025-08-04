# Test Guide cho Dynamic Events & Choices System

## Cách test các chức năng mới:

### 1. Dynamic Events (Sự kiện động)
- Vào game và di chuyển đến các node "❓" (Mystery)
- Có 40% chance gặp Event với nhiều lựa chọn
- Test các events:
  - **Mysterious Shrine**: Cầu nguyện (có thể nhận blessing/curse), dâng vàng (chắc chắn blessing), hoặc bỏ qua
  - **Cursed Tome**: Đọc sách (nhận Dark Ritual + curse), đốt sách (nhận blessing), hoặc bỏ qua
  - **Ancient Forge**: Rèn vũ khí (50 vàng = nâng cấp 2 bài), rèn bằng máu (mất 15 max HP = nâng cấp 3 bài)

### 2. Curse System (Hệ thống nguyền rủa)
- **Writhing**: Không thể chơi, mất 1 HP vào cuối lượt nếu ở trên tay
- **Clumsy**: Không thể chơi, Ethereal (tự động loại bỏ cuối lượt)
- **Pain**: Không thể chơi, mất 1 HP khi rút bài
- Curse cards có màu đỏ đậm và hiệu ứng đặc biệt

### 3. Blessing System (Hệ thống phước lành)
- **Divine Protection**: 15 Giáp khi bắt đầu combat (3 trận)
- **Warrior Spirit**: 2 Strength khi bắt đầu combat (4 trận)
- **Purification**: Loại bỏ tất cả curse ngay lập tức
- **Merchant Favor**: +50% vàng (5 trận)
- Xem blessing trong Player Detail (ℹ️ button)

### 4. NPC Encounters (Gặp gỡ NPC)
- Có 30% chance gặp NPC tại Mystery nodes
- **Mysterious Merchant**: Trade vàng/curse cho items
- **Wise Hermit**: Nâng cấp bài, thiền định
- **Cursed Spirit**: Trade curse cho blessing, trừ tà

### 5. Special Cards
- **Dark Ritual**: +3 Strength nhưng thêm curse vào deck

## Cách kiểm tra:
1. Bắt đầu game mới
2. Di chuyển đến các node ❓
3. Test từng loại encounter
4. Kiểm tra hiệu ứng blessing/curse trong combat
5. Xem thông tin chi tiết trong Player Detail modal

## Lưu ý:
- Curse cards không thể chơi và có hiệu ứng âm
- Blessing có thời hạn và hiển thị số trận còn lại
- Events có requirements (vàng, HP) để thực hiện
- NPC trades có cost khác nhau (vàng, HP, curse, remove card)