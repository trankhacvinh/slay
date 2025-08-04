# Debug Console Commands

Để test các tính năng mới, bạn có thể mở Developer Console (F12) và chạy các lệnh sau:

## Test Blessing System

```javascript
// Thêm blessing test
actions.testAddBlessing();

// Thêm blessing cụ thể
store.activeBlessings.push({
    id: 'WARRIOR_SPIRIT',
    name: 'Tinh Thần Chiến Binh',
    icon: '⚔️',
    description: 'Trong 4 trận tiếp theo, bắt đầu với 2 Strength.',
    duration: 4,
    remainingDuration: 4,
    effect: { type: 'START_COMBAT_STATUS', status: 'STRENGTH', amount: 2 }
});

// Kiểm tra blessing hiện tại
console.log('Active blessings:', store.activeBlessings);
```

## Test Curse System

```javascript
// Thêm curse test
actions.testAddCurse();

// Test curse effects (WRITHING end of turn)
actions.testCurseEffects();

// Thêm curse cụ thể vào deck
store.deck.push({
    id: 'PAIN',
    name: 'Pain',
    cost: -1,
    type: 'Curse',
    target: 'SELF',
    image: './images/cards/curse_pain.png',
    description: 'Không thể chơi. Khi rút lá này, mất 1 HP.',
    effects: [],
    curse: true,
    unplayable: true,
    uuid: crypto.randomUUID(),
    isUpgraded: false,
    onDraw: { type: 'LOSE_HP', amount: 1 }
});

// Thêm WRITHING vào tay để test end of turn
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

// Test end of turn curse effects
eventManager.handleCursesEndOfTurn();

// Kiểm tra curse trong deck
console.log('Curses in deck:', store.deck.filter(c => c.curse));
console.log('Curses in hand:', store.hand.filter(c => c.curse));
```

## Test Event System

```javascript
// Bắt đầu sự kiện cụ thể
actions.startEvent('MYSTERIOUS_SHRINE');
actions.startEvent('CURSED_TOME');
actions.startEvent('CRYSTAL_CAVE');

// Kiểm tra sự kiện hiện tại
console.log('Current event:', store.currentEvent);
```

## Test NPC System

```javascript
// Bắt đầu gặp NPC cụ thể
actions.startNPCEncounter('MYSTERIOUS_MERCHANT');
actions.startNPCEncounter('FORTUNE_TELLER');
actions.startNPCEncounter('CURSED_SPIRIT');

// Kiểm tra NPC hiện tại
console.log('Current NPC:', store.currentNPC);
```

## Kiểm tra Store State

```javascript
// Xem toàn bộ store
console.log('Store:', store);

// Xem blessing
console.log('Blessings:', store.activeBlessings);

// Xem curse trong deck
console.log('Curses:', store.deck.filter(c => actions.getCardData(c)?.curse));

// Xem deck
console.log('Deck:', store.deck);

// Xem player stats
console.log('Player:', store.player);
```

## Force Refresh UI

```javascript
// Nếu UI không cập nhật, thử force refresh
store.ui.showPlayerDetail = false;
setTimeout(() => store.ui.showPlayerDetail = true, 100);
```

## Cách sử dụng:

1. Mở game trong browser
2. Nhấn F12 để mở Developer Console
3. Copy và paste các lệnh trên
4. Nhấn Enter để chạy
5. Mở Player Detail Modal (click vào nút ℹ️) để xem kết quả

## Troubleshooting:

Nếu không thấy blessing/curse hiển thị:

1. Kiểm tra console có lỗi không
2. Chạy `console.log('Blessings:', store.activeBlessings)` để xem data
3. Chạy `console.log('Curses:', store.deck.filter(c => c.curse))` để xem curse
4. Đảm bảo đã mở Player Detail Modal
5. Thử refresh page và test lại

## Expected Results:

- Blessing sẽ hiển thị trong Player Detail Modal với icon xanh
- Curse sẽ hiển thị trong Player Detail Modal với icon đỏ
- Counter sẽ hiển thị trong Player Info Panel (góc trên phải)
- Blessing sẽ có duration countdown
- Curse sẽ hiển thị với viền đỏ trong deck view