# Curse Debug Guide

## Vấn đề hiện tại:
Curse WRITHING không gây damage vào cuối lượt như mong đợi.

## Nguyên nhân:
1. Curse được định nghĩa trong `gameData.js` nhưng function xử lý curse trong `eventManager.js` chỉ tìm trong `CURSE_DATA` local
2. Import động gây delay trong việc gọi curse effects

## Đã sửa:
1. ✅ Thay đổi import động thành import static trong `combatManager.js`
2. ✅ Cập nhật `handleCursesEndOfTurn()` để kiểm tra cả `CURSE_DATA` và `CARD_DATA`
3. ✅ Thêm console.log để debug
4. ✅ Thêm function test curse effects

## Cách test:

### Test 1: Thêm curse và test end of turn
```javascript
// Mở console (F12) và chạy:
actions.testCurseEffects();

// Hoặc thêm curse thủ công:
store.hand.push({
    id: 'WRITHING',
    name: 'Writhing',
    cost: -1,
    type: 'Curse',
    curse: true,
    unplayable: true,
    uuid: crypto.randomUUID(),
    isUpgraded: false,
    endOfTurnEffect: { type: 'LOSE_HP', amount: 1 }
});

// Sau đó test end of turn:
eventManager.handleCursesEndOfTurn();
```

### Test 2: Test trong combat thực tế
```javascript
// 1. Thêm curse vào deck
actions.testAddCurse();

// 2. Bắt đầu combat
// 3. Khi curse xuất hiện trong tay, kết thúc lượt
// 4. Kiểm tra HP có giảm không

// Debug trong combat:
console.log('Hand:', store.hand);
console.log('Curses in hand:', store.hand.filter(c => c.curse || c.id === 'WRITHING'));
console.log('Current HP before end turn:', store.player.hp);
```

### Test 3: Kiểm tra curse data
```javascript
// Kiểm tra curse có đúng structure không:
const curse = store.hand.find(c => c.id === 'WRITHING');
console.log('Curse data:', curse);
console.log('Has endOfTurnEffect:', curse?.endOfTurnEffect);

// Kiểm tra CARD_DATA:
console.log('WRITHING in CARD_DATA:', CARD_DATA.WRITHING);
```

## Expected Results:

Sau khi sửa, khi kết thúc lượt với curse WRITHING trong tay:
1. Console sẽ hiển thị: "Processing end of turn curse effect for: WRITHING"
2. Player HP sẽ giảm 1
3. Có sound effect damage
4. Console sẽ hiển thị HP mới

## Troubleshooting:

Nếu vẫn không hoạt động:

1. **Kiểm tra curse có trong tay không:**
   ```javascript
   console.log('Curses in hand:', store.hand.filter(c => c.curse || c.id === 'WRITHING'));
   ```

2. **Kiểm tra function có được gọi không:**
   ```javascript
   // Thêm breakpoint hoặc console.log trong handleCursesEndOfTurn
   ```

3. **Kiểm tra curse data structure:**
   ```javascript
   const curse = store.hand.find(c => c.id === 'WRITHING');
   console.log('Curse structure:', curse);
   console.log('endOfTurnEffect:', curse?.endOfTurnEffect);
   ```

4. **Test manual:**
   ```javascript
   // Test trực tiếp
   store.player.hp -= 1;
   console.log('Manual HP reduction worked, current HP:', store.player.hp);
   ```

## Files đã sửa:
- `js/services/combatManager.js`: Import static thay vì dynamic
- `js/services/eventManager.js`: Cập nhật curse handling functions
- `js/app.js`: Thêm debug functions

Sau khi áp dụng các fix này, curse WRITHING sẽ hoạt động đúng cách và gây 1 damage vào cuối mỗi lượt khi ở trong tay.