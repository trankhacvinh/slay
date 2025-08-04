# HTML Modifications Guide - Dynamic Events & Enhanced Systems

Vì file `index.html` rất dài, đây là hướng dẫn chi tiết để thêm các tính năng mới vào hệ thống. Bạn cần thêm các phần sau vào file `index.html`:

## 1. Thêm NPC Scry Screen (sau dòng 420 - sau NPC Upgrade Card Screen)

Tìm đoạn code:
```html
                        <!-- NPC Upgrade Card Screen -->
                        <div v-if="store.gameState === 'NPC_UPGRADE_CARD'" class="w-full h-full text-center p-8">
                            <!-- ... existing content ... -->
                            <button @click="actions.endNPCEncounter()"
                                class="mt-6 px-6 py-3 bg-gray-600 hover:bg-gray-700 rounded-lg">Quay lại</button>
                        </div>
```

Thêm ngay sau đó:
```html
                        <!-- NPC Scry Screen -->
                        <div v-if="store.gameState === 'NPC_SCRY'" class="w-full max-w-4xl bg-gray-800 rounded-2xl p-6 border-2 border-blue-600 shadow-2xl text-center">
                            <h2 class="text-3xl font-bold mb-6 text-blue-300">Nhìn Thấy Tương Lai</h2>
                            <p class="text-lg text-gray-300 mb-6">Thầy bói cho bạn thấy {{ store.scryAmount || 3 }} lá bài tiếp theo trong chồng rút:</p>
                            <div class="flex gap-4 justify-center mb-6">
                                <div v-for="(card, index) in store.drawPile.slice(0, store.scryAmount || 3)" :key="card.uuid"
                                    class="card w-40 h-56 bg-slate-700 rounded-lg p-3 flex flex-col justify-between border-2 border-blue-400 shadow-lg">
                                    <div class="flex justify-between items-start">
                                        <span class="font-bold text-sm" :class="{'text-green-400': card.isUpgraded}">
                                            {{ actions.getCardData(card).name }}{{ card.isUpgraded ? '+' : '' }}
                                        </span>
                                        <span class="w-6 h-6 flex items-center justify-center bg-blue-500 rounded-full font-bold text-white text-xs">
                                            {{ actions.getCardData(card).cost }}
                                        </span>
                                    </div>
                                    <div class="text-xs text-center my-auto" :class="{'text-green-300': card.isUpgraded}">
                                        {{ actions.getCardData(card).description }}
                                    </div>
                                    <div class="text-xs text-center text-gray-400">{{ actions.getCardData(card).type }}</div>
                                </div>
                            </div>
                            <button @click="actions.endNPCEncounter()"
                                class="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-bold">
                                Cảm ơn thầy bói
                            </button>
                        </div>
```

## 2. Cập nhật Event Screen để hiển thị kết quả tốt hơn (thay thế dòng 240-280)

Tìm đoạn code:
```html
                        <!-- Event Screen -->
                        <div v-if="store.gameState === 'EVENT'"
                            class="w-full max-w-4xl bg-gray-800 rounded-2xl p-6 border-2 border-purple-600 shadow-2xl">
```

Thay thế toàn bộ Event Screen bằng:
```html
                        <!-- Event Screen -->
                        <div v-if="store.gameState === 'EVENT'"
                            class="w-full max-w-4xl bg-gray-800 rounded-2xl p-6 border-2 border-purple-600 shadow-2xl">
                            <div class="text-center mb-6">
                                <div class="text-6xl mb-4">{{ store.currentEvent.image }}</div>
                                <h2 class="text-3xl font-bold text-purple-300 mb-2">{{ store.currentEvent.name }}</h2>
                                <p class="text-lg text-gray-300">{{ store.currentEvent.description }}</p>
                            </div>
                            <div class="space-y-4">
                                <div v-for="choice in store.currentEvent.choices" :key="choice.id"
                                    @click="actions.makeEventChoice(choice)"
                                    class="event-choice p-4 bg-gray-700 rounded-lg border-2 border-gray-600 cursor-pointer hover:border-purple-400 transition-all"
                                    :class="{ 'opacity-50 cursor-not-allowed': choice.requirements && !actions.canMakeEventChoice(choice) }">
                                    <h3 class="text-xl font-bold text-white mb-2">{{ choice.text }}</h3>
                                    <p class="text-gray-300 mb-2">{{ choice.description }}</p>
                                    <div v-if="choice.requirements" class="text-sm text-yellow-400">
                                        Yêu cầu:
                                        <span v-for="req in choice.requirements" :key="req.type" class="ml-2">
                                            <span v-if="req.type === 'GOLD'">{{ req.amount }} vàng</span>
                                            <span v-else-if="req.type === 'HP'">{{ req.amount }} HP</span>
                                            <span v-else-if="req.type === 'MAX_HP'">{{ req.amount }} HP tối đa</span>
                                            <span v-else>{{ req.amount }} {{ req.type }}</span>
                                        </span>
                                    </div>
                                    <div v-if="choice.effects && choice.effects.length > 0" class="text-sm text-blue-300 mt-2">
                                        Hiệu ứng:
                                        <span v-for="effect in choice.effects" :key="effect.type" class="ml-2">
                                            <span v-if="effect.type === 'GAIN_GOLD'">+{{ effect.amount }} vàng</span>
                                            <span v-else-if="effect.type === 'LOSE_GOLD'">-{{ effect.amount }} vàng</span>
                                            <span v-else-if="effect.type === 'HEAL'">+{{ effect.amount }} HP</span>
                                            <span v-else-if="effect.type === 'LOSE_HP'">-{{ effect.amount }} HP</span>
                                            <span v-else-if="effect.type === 'GAIN_BLESSING'">Nhận phước lành</span>
                                            <span v-else-if="effect.type === 'GAIN_CURSE'">Nhận lời nguyền</span>
                                            <span v-else-if="effect.type === 'RANDOM_BLESSING_OR_CURSE'">{{ Math.floor(effect.chance * 100) }}% phước lành</span>
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
```

## 3. Thêm Curse Warning trong Hand (cập nhật dòng 800-850)

Tìm đoạn code trong Combat UI - Hand Container:
```html
                            <div class="hand-container">
                                <div v-for="(card, index) in store.hand" :key="card.uuid"
                                    @click="actions.playCard(card, index)"
                                    class="card rounded-lg shadow-lg cursor-pointer" :class="[
                                        actions.canPlay(card) ? 'can-play' : 'cannot-play',
                                        actions.getCardData(card)?.curse ? 'curse' : ''
                                    ]"
```

Thay thế bằng:
```html
                            <div class="hand-container">
                                <div v-for="(card, index) in store.hand" :key="card.uuid"
                                    @click="actions.playCard(card, index)"
                                    class="card rounded-lg shadow-lg cursor-pointer" :class="[
                                        actions.canPlay(card) ? 'can-play' : 'cannot-play',
                                        actions.getCardData(card)?.curse ? 'curse border-red-500 bg-red-900' : '',
                                        actions.getCardData(card)?.unplayable ? 'opacity-60' : ''
                                    ]"
```

## 4. Thêm Blessing và Curse Display trong Player Detail Modal (sau dòng 650)

Tìm đoạn code:
```html
                            <!-- Active Blessings Section -->
                            <div v-if="store.activeBlessings && store.activeBlessings.length > 0"
                                class="blessings-section mb-6">
```

Thay thế bằng:
```html
                            <!-- Active Blessings Section -->
                            <div v-if="store.activeBlessings && store.activeBlessings.length > 0"
                                class="blessings-section mb-6">
                                <h3 class="text-xl font-bold mb-3 text-blue-400">✨ Phước Lành ({{
                                    store.activeBlessings.length }})</h3>
                                <div class="grid grid-cols-2 gap-3">
                                    <div v-for="blessing in store.activeBlessings" :key="blessing.id"
                                        class="blessing-item bg-blue-900 rounded-lg p-3 text-center border border-blue-500 hover:bg-blue-800 transition-all">
                                        <div class="text-2xl mb-1">{{ blessing.icon }}</div>
                                        <div class="text-sm font-bold text-blue-300">{{ blessing.name }}</div>
                                        <div class="text-xs text-blue-200 mt-1">{{ blessing.description }}</div>
                                        <div class="text-xs text-yellow-400 mt-1 font-semibold">
                                            Còn {{ blessing.remainingDuration }} trận
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Active Curses Section -->
                            <div v-if="store.deck.filter(c => actions.getCardData(c)?.curse).length > 0"
                                class="curses-section mb-6">
                                <h3 class="text-xl font-bold mb-3 text-red-400">💀 Lời Nguyền ({{
                                    store.deck.filter(c => actions.getCardData(c)?.curse).length }})</h3>
                                <div class="grid grid-cols-2 gap-3">
                                    <div v-for="curse in store.deck.filter(c => actions.getCardData(c)?.curse)" :key="curse.uuid"
                                        class="curse-item bg-red-900 rounded-lg p-3 text-center border border-red-500 hover:bg-red-800 transition-all">
                                        <div class="text-2xl mb-1">💀</div>
                                        <div class="text-sm font-bold text-red-300">{{ actions.getCardData(curse).name }}</div>
                                        <div class="text-xs text-red-200 mt-1">{{ actions.getCardData(curse).description }}</div>
                                        <div class="text-xs text-gray-400 mt-1">{{ actions.getCardData(curse).type }}</div>
                                    </div>
                                </div>
                            </div>
```

## 5. Thêm Curse Counter trong Player Info Panel (dòng 580)

Tìm đoạn code:
```html
                                <div v-if="store.activeBlessings && store.activeBlessings.length > 0"
                                    class="flex items-center gap-1">
                                    <span class="text-blue-400">✨</span>
                                    <span class="text-white">{{ store.activeBlessings.length }}</span>
                                </div>
```

Thêm ngay sau đó:
```html
                                <div v-if="store.deck.filter(c => actions.getCardData(c)?.curse).length > 0"
                                    class="flex items-center gap-1">
                                    <span class="text-red-400">💀</span>
                                    <span class="text-white">{{ store.deck.filter(c => actions.getCardData(c)?.curse).length }}</span>
                                </div>
```

## 6. Thêm helper function vào actions (trong app.js)

Thêm function này vào actions object:
```javascript
canMakeEventChoice: (choice) => {
    if (!choice.requirements) return true;
    return choice.requirements.every(req => {
        switch (req.type) {
            case 'GOLD':
                return store.player.gold >= req.amount;
            case 'HP':
                return store.player.hp >= req.amount;
            case 'MAX_HP':
                return store.player.maxHp > req.amount;
            default:
                return true;
        }
    });
},
```

## 7. Cập nhật CSS (thêm vào styles.css)

Thêm các style sau vào file `styles.css`:

```css
/* Event Choice Styling */
.event-choice {
    transition: all 0.3s ease;
}

.event-choice:hover:not(.opacity-50) {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(147, 51, 234, 0.3);
}

/* Curse Card Styling */
.curse {
    animation: curse-pulse 2s infinite;
}

@keyframes curse-pulse {
    0%, 100% { box-shadow: 0 0 5px rgba(239, 68, 68, 0.5); }
    50% { box-shadow: 0 0 20px rgba(239, 68, 68, 0.8); }
}

/* Blessing Item Styling */
.blessing-item {
    transition: all 0.3s ease;
}

.blessing-item:hover {
    transform: scale(1.05);
}

/* Curse Item Styling */
.curse-item {
    transition: all 0.3s ease;
}

.curse-item:hover {
    transform: scale(1.05);
}

.curses-section {
    animation: curse-glow 3s infinite;
}

@keyframes curse-glow {
    0%, 100% { box-shadow: 0 0 5px rgba(239, 68, 68, 0.3); }
    50% { box-shadow: 0 0 15px rgba(239, 68, 68, 0.6); }
}

/* NPC Trade Styling */
.npc-trade {
    transition: all 0.3s ease;
}

.npc-trade:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(59, 130, 246, 0.3);
}
```

## Tóm tắt các thay đổi:

1. **NPC Scry Screen**: Cho phép người chơi xem trước các lá bài tiếp theo
2. **Enhanced Event Screen**: Hiển thị chi tiết hơn về requirements và effects
3. **Curse Visual Indicators**: Làm nổi bật lá curse trong tay và deck
4. **Blessing Display**: Hiển thị đầy đủ thông tin blessing
5. **Curse Counter**: Đếm số lượng curse trong deck
6. **Helper Functions**: Hỗ trợ kiểm tra điều kiện event
7. **Enhanced CSS**: Cải thiện giao diện cho các tính năng mới

Sau khi thêm các phần này, hệ thống sẽ có đầy đủ tính năng Dynamic Events với branching choices, Curse System, Blessing System và NPC Encounters như yêu cầu.