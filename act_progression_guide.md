# Act Progression System Guide

## Tổng quan hệ thống Act

Game hiện tại đã được mở rộng từ chỉ có Act 1 thành 3 Act đầy đủ với progression system.

## Cấu trúc 3 Act:

### 🏰 Act 1: Hầm Ngục Cổ Đại
- **Floors**: 15 tầng
- **Theme**: Dungeon/Underground
- **Enemies**: Cultist, Jaw Worm, Looter, Fungi Beast, Gremlin Minion
- **Elites**: Gremlin Nob, Sentry, Gremlin Leader  
- **Bosses**: Slime Boss, The Guardian
- **Difficulty**: Dễ nhất, giới thiệu cơ bản

### 🏛️ Act 2: Thành Phố Cổ Đại
- **Floors**: 16 tầng
- **Theme**: Ancient City/Ruins
- **Enemies**: Snake Plant, Sphere Guardian, Chosen, Byrd, Centurion
- **Elites**: Gremlin Wizard, Book of Stabbing, Slavers
- **Bosses**: Bronze Automaton, The Collector, The Champ
- **Difficulty**: Trung bình, mechanics phức tạp hơn

### 🗼 Act 3: Đỉnh Tháp Vô Tận
- **Floors**: 17 tầng  
- **Theme**: Spire Peak/Mystical
- **Enemies**: Spiker, Exploder, Repulsor, Darklings
- **Elites**: Giant Head, Nemesis, Reptomancer
- **Bosses**: Awakened One, Time Eater, Donu & Deca
- **Difficulty**: Khó nhất, thử thách cuối cùng

## Act Progression Rewards:

Khi hoàn thành một Act (đánh bại Boss), người chơi nhận:

### 🎁 Phần thưởng tự động:
- **Hồi phục**: 75% HP tối đa
- **Vàng**: 50 × số Act hiện tại (Act 2 = 100 vàng, Act 3 = 150 vàng)
- **Nâng cấp**: 1 lá bài ngẫu nhiên được nâng cấp miễn phí
- **Thanh tẩy**: Loại bỏ 1 lá Curse ngẫu nhiên (nếu có)

### 📺 Act Transition Screen:
- Hiển thị tên và mô tả Act mới
- Animation đẹp mắt với loading bar
- Hiển thị chi tiết phần thưởng
- Thời gian chuyển đổi: 3 giây

## Scaling System:

### Enemy Scaling:
- **Act 1**: HP 15-85, Damage 4-20
- **Act 2**: HP 65-160, Damage 7-25  
- **Act 3**: HP 30-500, Damage 6-30

### Reward Scaling:
- **Gold**: Tăng theo Act (15→40 gold per enemy)
- **Card Rewards**: Common → Uncommon → Rare
- **Relic Rewards**: Common → Uncommon → Rare

## Technical Implementation:

### Files Modified:
- `js/gameData.js`: Added ACT_CONFIG and all Act 2/3 enemies
- `js/services/mapManager.js`: Act progression logic
- `js/app.js`: Act helper functions
- `index.html`: Act transition screen
- `styles.css`: Transition animations

### Key Functions:
- `proceedToNextAct()`: Chuyển sang Act tiếp theo
- `applyActProgressionRewards()`: Áp dụng phần thưởng
- `generateBranchingMap()`: Tạo map theo Act config
- `getCurrentActName/Description()`: UI helpers

## Testing Commands:

```javascript
// Test Act progression
store.currentAct = 2;
actions.generateBranchingMap();

// Test Act transition
store.gameState = 'ACT_TRANSITION';

// Skip to Act 3
store.currentAct = 3;
actions.generateBranchingMap();

// Test victory condition
store.currentAct = 3;
// Then defeat a boss to trigger victory

// Check current Act info
console.log('Current Act:', store.currentAct);
console.log('Act Name:', actions.getCurrentActName());
console.log('Act Description:', actions.getCurrentActDescription());
```

## Gameplay Flow:

1. **Start**: Act 1, Floor 1
2. **Progress**: Đánh bại enemies, collect rewards
3. **Act 1 Boss**: Defeat → Act Transition Screen
4. **Act 2**: New map, harder enemies, better rewards
5. **Act 2 Boss**: Defeat → Act Transition Screen  
6. **Act 3**: Final challenge, best rewards
7. **Act 3 Boss**: Defeat → Victory Screen

## Balancing Notes:

### Act 1 (Tutorial/Easy):
- Enemies có HP thấp, damage ít
- Mechanics đơn giản
- Rewards cơ bản

### Act 2 (Intermediate):
- Enemies có abilities phức tạp hơn
- Multi-hit attacks, status effects
- Better card/relic rewards

### Act 3 (Expert):
- High HP enemies với devastating attacks
- Complex mechanics (summoning, transformations)
- Premium rewards nhưng risk cao

## Future Expansions:

Có thể mở rộng thêm:
- **Act 4**: Secret/Bonus act
- **Ascension Levels**: Difficulty modifiers
- **Daily Challenges**: Special conditions
- **Character-specific Acts**: Different paths per character
- **Branching Paths**: Multiple routes through acts

Hệ thống này tạo ra một progression curve tự nhiên, giữ cho gameplay fresh và challenging qua từng Act! 🎮