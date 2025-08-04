# Test Guide for New Dynamic Events System

## Tính năng đã được thêm vào:

### 1. Dynamic Events với Branching Choices
- **Mysterious Shrine**: 4 lựa chọn khác nhau với hậu quả khác nhau
- **Wandering Merchant**: Giao dịch phức tạp với nhiều lựa chọn
- **Crystal Cave**: Sự kiện với kết quả ngẫu nhiên
- **Ancient Forge**: Nâng cấp bài với chi phí khác nhau
- **Golden Idol**: Rủi ro/phần thưởng cân bằng
- **Mysterious Potion**: Kết quả hoàn toàn ngẫu nhiên
- **Dead Adventurer**: Lựa chọn đạo đức với hậu quả

### 2. Curse System
**Các loại Curse mới:**
- **Writhing**: Mất HP vào cuối lượt nếu ở trong tay
- **Clumsy**: Không thể chơi, Ethereal
- **Pain**: Mất HP khi rút bài
- **Doubt**: Tăng cost của tất cả bài khác
- **Regret**: Mất HP dựa trên số bài không phải Attack

**Cách test:**
1. Chọn sự kiện có curse (như Cursed Tome)
2. Quan sát curse xuất hiện trong deck với viền đỏ
3. Kiểm tra hiệu ứng curse trong combat

### 3. Blessing System
**Các loại Blessing:**
- **Divine Protection**: +15 Giáp khi bắt đầu combat
- **Warrior Spirit**: +2 Strength khi bắt đầu combat  
- **Arcane Power**: +1 Năng lượng khi bắt đầu combat
- **Lucky Charm**: Rút thêm 1 bài mỗi lượt
- **Healing Aura**: Hồi 5 HP sau mỗi trận
- **Iron Will**: Miễn nhiễm curse
- **Merchant Favor**: +50% vàng
- **Purification**: Loại bỏ tất cả curse

**Cách test:**
1. Nhận blessing từ sự kiện hoặc NPC
2. Kiểm tra icon blessing trong player info
3. Xem chi tiết trong Player Detail Modal
4. Quan sát hiệu ứng trong combat

### 4. NPC Encounters
**Các NPC mới:**
- **Mysterious Merchant**: Bán bài hiếm, di vật, đổi HP lấy vàng
- **Wise Hermit**: Nâng cấp bài, hồi HP
- **Cursed Spirit**: Đổi curse lấy blessing
- **Fortune Teller**: Scry, loại bỏ curse, thay đổi số phận
- **Ancient Librarian**: Nâng cấp Strike, bài cấm
- **Traveling Healer**: Hồi phục, blessing hồi phục

**Cách test:**
1. Gặp NPC trên bản đồ
2. Thử các giao dịch khác nhau
3. Kiểm tra requirements (vàng, HP, etc.)
4. Xem kết quả giao dịch

## Cách test toàn diện:

### Test 1: Event System
```
1. Bắt đầu game mới
2. Di chuyển đến node Event (?)
3. Thử từng lựa chọn trong các sự kiện khác nhau
4. Kiểm tra requirements được hiển thị đúng
5. Xác nhận hiệu ứng được áp dụng
```

### Test 2: Curse System
```
1. Nhận curse từ sự kiện
2. Kiểm tra curse xuất hiện trong deck (Player Detail)
3. Vào combat và quan sát curse trong tay
4. Kiểm tra hiệu ứng curse (mất HP, tăng cost, etc.)
5. Thử loại bỏ curse qua NPC hoặc blessing
```

### Test 3: Blessing System
```
1. Nhận blessing từ sự kiện/NPC
2. Kiểm tra blessing counter trong player info
3. Xem chi tiết blessing trong Player Detail Modal
4. Vào combat và kiểm tra hiệu ứng
5. Quan sát blessing giảm duration sau mỗi trận
```

### Test 4: NPC System
```
1. Gặp NPC trên bản đồ
2. Đọc dialogue và description
3. Thử các trade khác nhau
4. Kiểm tra cost requirements
5. Xác nhận rewards được nhận
6. Test các screen đặc biệt (Scry, Card Reward, etc.)
```

### Test 5: Integration
```
1. Nhận cả blessing và curse
2. Kiểm tra chúng tương tác đúng trong combat
3. Test blessing Iron Will với curse immunity
4. Test Merchant Favor với gold multiplier
5. Kiểm tra Post-combat healing từ blessing
```

## Expected Behaviors:

### Events:
- Choices với requirements không đủ sẽ bị disable
- Random outcomes hoạt động theo tỷ lệ đã set
- Effects được áp dụng ngay lập tức
- UI hiển thị rõ ràng requirements và effects

### Curses:
- Xuất hiện với viền đỏ và animation pulse
- Không thể chơi (unplayable)
- Hiệu ứng đặc biệt hoạt động đúng timing
- Counter hiển thị trong player info

### Blessings:
- Icon hiển thị trong player info
- Chi tiết đầy đủ trong Player Detail Modal
- Duration giảm sau mỗi combat
- Hiệu ứng áp dụng đúng thời điểm

### NPCs:
- Dialogue và description hiển thị
- Trade requirements được kiểm tra
- Special screens (Scry, Card Reward) hoạt động
- Proper navigation giữa các screens

## Troubleshooting:

Nếu có lỗi, kiểm tra:
1. Console errors trong browser
2. Store state có đúng không
3. Event/NPC data có complete không
4. CSS classes được áp dụng đúng
5. Action functions được bind đúng

Hệ thống này tạo ra một gameplay loop phong phú với nhiều lựa chọn chiến lược và risk/reward decisions cho người chơi.