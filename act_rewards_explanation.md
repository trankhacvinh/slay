# Act Rewards System Explanation

## Cách hoạt động của Act Rewards:

### 🎁 **Phần thưởng tự động:**
Khi bạn hoàn thành một Act (đánh bại Boss), các phần thưởng được **áp dụng tự động** ngay lập tức:

1. **❤️ Hồi phục HP**: 75% HP tối đa
2. **💰 Nhận vàng**: 50 × số Act hiện tại
3. **⬆️ Nâng cấp bài**: 1 lá bài ngẫu nhiên chưa được nâng cấp
4. **✨ Loại bỏ Curse**: 1 lá Curse ngẫu nhiên (nếu có)

### 📺 **Act Transition Screen:**
- **Không phải interactive**: Bạn không cần click vào gì
- **Chỉ hiển thị thông tin**: Cho bạn biết đã nhận được gì
- **Tự động chuyển**: Sau 5 giây sẽ chuyển sang Act mới

## Ví dụ cụ thể:

### Trước khi hoàn thành Act 1:
- HP: 45/80
- Gold: 150
- Deck: 12 lá bài (2 lá đã upgrade, 1 lá Curse)

### Sau khi hoàn thành Act 1 → Act 2:
- **HP**: 45 + 60 = 80/80 (hồi 75% = 60 HP)
- **Gold**: 150 + 100 = 250 (nhận 2×50 = 100 vàng)
- **Deck**: 12 lá bài (3 lá đã upgrade, 0 lá Curse)

### Hiển thị trên screen:
```
🎁 Phần Thưởng Đã Nhận
❤️ Hồi phục HP        +60 HP
💰 Nhận vàng          +100 vàng  
⬆️ Nâng cấp bài       Strike
✨ Loại bỏ Curse      Writhing
```

## Testing Commands:

### Test rewards application:
```javascript
// Test áp dụng rewards
actions.testActRewards();

// Force show transition với data thật
actions.forceActTransition(2);

// Check rewards data
console.log('Rewards:', store.actRewards);
```

### Check player stats:
```javascript
// Before và after comparison
console.log('HP:', store.player.hp, '/', store.player.maxHp);
console.log('Gold:', store.player.gold);
console.log('Upgraded cards:', store.deck.filter(c => c.isUpgraded).length);
console.log('Curses:', store.deck.filter(c => c.curse).length);
```

## Tại sao không interactive?

### ✅ **Advantages của auto-apply:**
- **Seamless experience**: Không cần click nhiều
- **No mistakes**: Không thể bỏ lỡ rewards
- **Faster progression**: Chuyển Act nhanh chóng
- **Clear information**: Hiển thị rõ ràng đã nhận gì

### ❌ **Nếu làm interactive:**
- Phải click từng reward
- Có thể bỏ lỡ hoặc quên click
- Chậm hơn và phức tạp hơn
- Không cần thiết vì rewards đều có lợi

## Cách kiểm tra rewards đã áp dụng:

### 1. **Check HP bar**: Sẽ thấy HP tăng lên
### 2. **Check gold counter**: Số vàng tăng
### 3. **Open Player Detail**: Xem deck có bài mới được upgrade
### 4. **Check curse count**: Số curse giảm (nếu có)

## Animation và Visual Feedback:

- **Rewards appear**: Từng item hiện ra với delay
- **Color coding**: Mỗi loại reward có màu riêng
- **Border highlights**: Left border để phân biệt
- **Success message**: "✅ Tất cả phần thưởng đã được áp dụng tự động!"

## Summary:

**Act Rewards là informational display, không phải interactive element.** 

Mục đích là cho người chơi biết họ đã nhận được gì khi chuyển Act, tất cả đều được áp dụng tự động trong background. Đây là design choice để tạo smooth progression experience! 🎮