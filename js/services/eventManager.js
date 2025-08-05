/**
 * @file eventManager.js
 * Quản lý hệ thống sự kiện động với nhiều lựa chọn, curse/blessing system và NPC encounters.
 * Đảm bảo tất cả logic liên quan đến các hiệu ứng ngoài trận đấu là chính xác.
 */

import { store } from '../store.js';
// *** REFACTOR: Loại bỏ định nghĩa dữ liệu trùng lặp. CARD_DATA là nguồn chân lý duy nhất.
import { CARD_DATA, RELIC_DATA } from '../gameData.js';
import { getRandomInt, shuffleArray, deepCopy } from './utility.js';
import { soundManager } from './soundManager.js';
import { saveGame } from './persistence.js';
import { getCardData } from './combatManager.js'; // Import để tái sử dụng

// --- EVENT DATA ---
// Dữ liệu sự kiện vẫn giữ nguyên ở đây vì nó đặc thù cho manager này.
export const EVENT_DATA = {
    'MYSTERIOUS_SHRINE': {
        id: 'MYSTERIOUS_SHRINE',
        name: 'Đền Thờ Bí Ẩn',
        description: 'Bạn tìm thấy một đền thờ cổ xưa với một bức tượng kỳ lạ. Ánh sáng ma quái tỏa ra từ đôi mắt của nó.',
        image: '🏛️',
        choices: [
            {
                id: 'PRAY',
                text: 'Cầu nguyện trước bức tượng',
                description: 'Có thể nhận được phước lành hoặc lời nguyền',
                effects: [
                    { type: 'RANDOM_BLESSING_OR_CURSE', chance: 0.6 }
                ]
            },
            {
                id: 'OFFER_GOLD',
                text: 'Dâng 25 vàng',
                description: 'Chi phí: 25 vàng. Chắc chắn nhận phước lành',
                requirements: [{ type: 'GOLD', amount: 25 }],
                effects: [
                    { type: 'LOSE_GOLD', amount: 25 },
                    { type: 'GAIN_BLESSING', blessingId: 'DIVINE_PROTECTION' }
                ]
            },
            {
                id: 'DESECRATE',
                text: 'Phá hoại bức tượng',
                description: 'Nhận vàng nhưng bị nguyền rủa',
                effects: [
                    { type: 'GAIN_GOLD', amount: 75 },
                    { type: 'GAIN_CURSE', curseId: 'REGRET' }
                ]
            },
            {
                id: 'LEAVE',
                text: 'Rời khỏi đây',
                description: 'Không có gì xảy ra',
                effects: []
            }
        ]
    },
    'WANDERING_MERCHANT': {
        id: 'WANDERING_MERCHANT',
        name: 'Thương Gia Lang Thang',
        description: 'Một thương gia kỳ lạ xuất hiện trước mặt bạn với những món hàng hiếm.',
        image: '🧙‍♂️',
        choices: [
            {
                id: 'BUY_CARD',
                text: 'Mua lá bài hiếm (80 vàng)',
                description: 'Chi phí: 80 vàng. Nhận 1 lá bài hiếm',
                requirements: [{ type: 'GOLD', amount: 80 }],
                effects: [
                    { type: 'LOSE_GOLD', amount: 80 },
                    { type: 'GAIN_CARD_BY_RARITY', rarity: 'Rare' }
                ]
            },
            {
                id: 'TRADE_HP',
                text: 'Đổi máu lấy vàng',
                description: 'Mất 15 HP tối đa. Nhận 120 vàng',
                requirements: [{ type: 'MAX_HP', amount: 15 }],
                effects: [
                    { type: 'LOSE_MAX_HP', amount: 15 },
                    { type: 'GAIN_GOLD', amount: 120 }
                ]
            },
            {
                id: 'CURSE_DEAL',
                text: 'Thỏa thuận ma quái',
                description: 'Nhận lá bài mạnh nhưng bị nguyền rủa',
                effects: [
                    { type: 'GAIN_CARD', cardId: 'BLOOD_PACT' },
                    { type: 'GAIN_CURSE', curseId: 'DOUBT' }
                ]
            },
            {
                id: 'DECLINE',
                text: 'Từ chối giao dịch',
                description: 'Không mua gì cả',
                effects: []
            }
        ]
    },
    'CURSED_TOME': {
        id: 'CURSED_TOME',
        name: 'Cuốn Sách Ma Thuật',
        description: 'Một cuốn sách cổ nằm trên bàn đá, trang giấy rỉ máu và phát ra tiếng thì thầm kỳ lạ.',
        image: '📚',
        choices: [
            {
                id: 'READ_TOME',
                text: 'Đọc cuốn sách',
                description: 'Học được phép thuật mạnh nhưng bị nguyền rủa',
                effects: [
                    { type: 'GAIN_CARD', cardId: 'DARK_RITUAL' },
                    { type: 'GAIN_CURSE', curseId: 'WRITHING' }
                ]
            },
            {
                id: 'BURN_TOME',
                text: 'Đốt cuốn sách',
                description: 'Tiêu hủy nguồn tà thuật, nhận phước lành',
                effects: [
                    { type: 'GAIN_BLESSING', blessingId: 'PURIFICATION' }
                ]
            },
            {
                id: 'IGNORE',
                text: 'Bỏ qua',
                description: 'Không chạm vào thứ nguy hiểm',
                effects: []
            }
        ]
    },
    'ANCIENT_FORGE': {
        id: 'ANCIENT_FORGE',
        name: 'Lò Rèn Cổ Đại',
        description: 'Một lò rèn cổ xưa vẫn còn cháy. Bạn có thể cảm nhận được sức mạnh ma thuật từ ngọn lửa.',
        image: '⚒️',
        choices: [
            {
                id: 'FORGE_WEAPON',
                text: 'Rèn vũ khí (50 vàng)',
                description: 'Chi phí: 50 vàng. Nâng cấp 2 lá bài',
                requirements: [{ type: 'GOLD', amount: 50 }],
                effects: [
                    { type: 'LOSE_GOLD', amount: 50 },
                    { type: 'UPGRADE_CARDS', amount: 2 }
                ]
            },
            {
                id: 'BLOOD_FORGE',
                text: 'Rèn bằng máu',
                description: 'Mất 15 HP tối đa. Nâng cấp 3 lá bài',
                requirements: [{ type: 'MAX_HP', amount: 15 }],
                effects: [
                    { type: 'LOSE_MAX_HP', amount: 15 },
                    { type: 'UPGRADE_CARDS', amount: 3 }
                ]
            },
            {
                id: 'LEAVE_FORGE',
                text: 'Rời đi',
                description: 'Không làm gì cả',
                effects: []
            }
        ]
    },
};

export const BLESSING_DATA = {
    'DIVINE_PROTECTION': { id: 'DIVINE_PROTECTION', name: 'Phước Lành Thần Thánh', icon: '🛡️', description: 'Trong 3 trận tiếp theo, bắt đầu với 15 Giáp.', duration: 3, effect: { type: 'START_COMBAT_BLOCK', amount: 15 } },
    'WARRIOR_SPIRIT': { id: 'WARRIOR_SPIRIT', name: 'Tinh Thần Chiến Binh', icon: '⚔️', description: 'Trong 4 trận tiếp theo, bắt đầu với 2 Strength.', duration: 4, effect: { type: 'START_COMBAT_STATUS', status: 'STRENGTH', amount: 2 } },
    'PURIFICATION': { id: 'PURIFICATION', name: 'Thanh Tẩy', icon: '✨', description: 'Loại bỏ tất cả lá Curse khỏi deck.', duration: 0, effect: { type: 'REMOVE_ALL_CURSES' } },
    'MERCHANT_FAVOR': { id: 'MERCHANT_FAVOR', name: 'Ân Huệ Thương Gia', icon: '💰', description: 'Trong 5 trận tiếp theo, nhận thêm 50% vàng.', duration: 5, effect: { type: 'GOLD_MULTIPLIER', multiplier: 1.5 } },
    'ARCANE_POWER': { id: 'ARCANE_POWER', name: 'Sức Mạnh Huyền Thuật', icon: '🔮', description: 'Trong 3 trận tiếp theo, bắt đầu với 1 năng lượng thêm.', duration: 3, effect: { type: 'START_COMBAT_ENERGY', amount: 1 } },
    'LUCKY_CHARM': { id: 'LUCKY_CHARM', name: 'Bùa May Mắn', icon: '🍀', description: 'Trong 4 trận tiếp theo, rút thêm 1 lá bài mỗi lượt.', duration: 4, effect: { type: 'START_TURN_DRAW', amount: 1 } },
    'HEALING_AURA': { id: 'HEALING_AURA', name: 'Hào Quang Hồi Phục', icon: '💚', description: 'Sau mỗi trận đấu, hồi 5 HP.', duration: 6, effect: { type: 'POST_COMBAT_HEAL', amount: 5 } },
    'IRON_WILL': { id: 'IRON_WILL', name: 'Ý Chí Sắt Đá', icon: '🗿', description: 'Miễn nhiễm với tất cả lá Curse trong 3 trận tiếp theo.', duration: 3, effect: { type: 'CURSE_IMMUNITY' } }
};

export const NPC_DATA = {
    'MYSTERIOUS_MERCHANT': {
        id: 'MYSTERIOUS_MERCHANT',
        name: 'Thương Gia Bí Ẩn',
        description: 'Một người bán hàng kỳ lạ với những món đồ hiếm.',
        image: '🧙‍♂️',
        dialogue: 'Chào mừng, khách hàng... Tôi có những món đồ đặc biệt dành cho bạn.',
        trades: [
            { id: 'RARE_CARD_TRADE', offer: 'Lá bài hiếm', cost: { type: 'GOLD', amount: 75 }, reward: { type: 'CARD_BY_RARITY', rarity: 'Rare' } },
            { id: 'CURSE_FOR_RELIC', offer: 'Di vật mạnh', cost: { type: 'ACCEPT_CURSE', curseId: 'WRITHING' }, reward: { type: 'RARE_RELIC' } },
            { id: 'HP_FOR_GOLD', offer: '100 vàng', cost: { type: 'MAX_HP', amount: 10 }, reward: { type: 'GOLD', amount: 100 } },
            { id: 'BLESSING_TRADE', offer: 'Phước lành mạnh mẽ', cost: { type: 'GOLD', amount: 150 }, reward: { type: 'BLESSING', blessingId: 'ARCANE_POWER' } }
        ]
    },
    'FORTUNE_TELLER': {
        id: 'FORTUNE_TELLER',
        name: 'Thầy Bói',
        description: 'Một thầy bói già có thể nhìn thấy tương lai.',
        image: '🔮',
        dialogue: 'Tôi thấy nhiều con đường trước mặt bạn... Hãy để tôi giúp bạn chọn lựa.',
        trades: [
            { id: 'FUTURE_SIGHT', offer: 'Nhìn thấy 3 lá bài tiếp theo', cost: { type: 'GOLD', amount: 30 }, reward: { type: 'SCRY', amount: 3 } },
            { id: 'CURSE_REMOVAL', offer: 'Loại bỏ lời nguyền', cost: { type: 'GOLD', amount: 50 }, reward: { type: 'REMOVE_CURSE' } },
            { id: 'FATE_CHANGE', offer: 'Thay đổi số phận', cost: { type: 'ACCEPT_CURSE', curseId: 'DOUBT' }, reward: { type: 'BLESSING', blessingId: 'LUCKY_CHARM' } }
        ]
    },
};

/**
 * *** REFACTOR: Đơn giản hóa hàm isCurse.
 * Kiểm tra xem một lá bài có phải là curse không dựa trên dữ liệu từ CARD_DATA.
 * @param {object} card - Lá bài cần kiểm tra.
 * @returns {boolean}
 */
function isCurse(card) {
    const cardData = getCardData(card);
    return cardData?.rarity === 'Curse';
}

/**
 * Bắt đầu một sự kiện ngẫu nhiên
 */
export function startRandomEvent() {
    const eventIds = Object.keys(EVENT_DATA);
    const randomEventId = shuffleArray(eventIds)[0];
    startEvent(randomEventId);
}

/**
 * Bắt đầu một sự kiện cụ thể
 * @param {string} eventId - ID của sự kiện
 */
export function startEvent(eventId) {
    const eventData = EVENT_DATA[eventId];
    if (!eventData) return;

    store.currentEvent = {
        ...eventData,
        choices: eventData.choices.filter(choice => canMakeChoice(choice))
    };
    store.gameState = 'EVENT';
    soundManager.play('button');
}

/**
 * Kiểm tra xem người chơi có thể thực hiện lựa chọn này không
 * @param {object} choice - Lựa chọn cần kiểm tra
 * @returns {boolean}
 */
function canMakeChoice(choice) {
    if (!choice.requirements) return true;
    return choice.requirements.every(req => {
        switch (req.type) {
            case 'GOLD': return store.player.gold >= req.amount;
            case 'HP': return store.player.hp > req.amount; // Phải còn sống sau khi trả giá
            case 'MAX_HP': return store.player.maxHp > req.amount;
            default: return true;
        }
    });
}

/**
 * Thực hiện lựa chọn trong sự kiện
 * @param {object} choice - Lựa chọn được chọn
 */
export function makeEventChoice(choice) {
    if (!choice || !canMakeChoice(choice)) return;

    soundManager.play('button');
    choice.effects.forEach(effect => executeEventEffect(effect));

    // Kết thúc sự kiện nếu không có hành động nào chuyển state (như nâng cấp bài)
    if (store.gameState === 'EVENT') {
        store.currentEvent = null;
        store.gameState = 'MAP';
    }
    saveGame();
}

/**
 * Thêm một lá bài cụ thể vào bộ bài của người chơi.
 * @param {string} cardId - ID của lá bài trong CARD_DATA.
 */
function addCardToDeck(cardId) {
    const cardData = CARD_DATA[cardId];
    if (cardData) {
        const newCard = {
            ...cardData,
            id: cardId,
            uuid: crypto.randomUUID(),
            isUpgraded: false
        };
        store.deck.push(newCard);
    }
}

/**
 * Thực hiện hiệu ứng của sự kiện
 * @param {object} effect - Hiệu ứng cần thực hiện
 */
function executeEventEffect(effect) {
    switch (effect.type) {
        case 'LOSE_GOLD': store.player.gold = Math.max(0, store.player.gold - effect.amount); break;
        case 'GAIN_GOLD': store.player.gold += effect.amount; break;
        case 'LOSE_HP': store.player.hp = Math.max(1, store.player.hp - effect.amount); break;
        case 'LOSE_MAX_HP':
            store.player.maxHp = Math.max(1, store.player.maxHp - effect.amount);
            store.player.hp = Math.min(store.player.hp, store.player.maxHp);
            break;
        case 'HEAL':
            store.player.hp = Math.min(store.player.maxHp, store.player.hp + effect.amount);
            soundManager.play('heal');
            break;
        case 'GAIN_CARD': addCardToDeck(effect.cardId); break;
        case 'GAIN_CARD_BY_RARITY': addCardToDeckByRarity(effect.rarity); break;
        case 'GAIN_CURSE': addCurseToDeck(effect.curseId); break;
        case 'GAIN_BLESSING': addBlessing(effect.blessingId); break;
        case 'RANDOM_BLESSING_OR_CURSE':
            if (Math.random() < effect.chance) {
                const blessingIds = Object.keys(BLESSING_DATA);
                addBlessing(shuffleArray(blessingIds)[0]);
            } else {
                const curseIds = Object.keys(CARD_DATA).filter(id => CARD_DATA[id].rarity === 'Curse');
                addCurseToDeck(shuffleArray(curseIds)[0]);
            }
            break;
        case 'UPGRADE_CARDS':
            store.eventUpgradeCount = effect.amount;
            store.gameState = 'EVENT_UPGRADE_CARDS';
            break;
        case 'REMOVE_ALL_CURSES':
            store.deck = store.deck.filter(card => !isCurse(card));
            break;
        case 'REMOVE_RANDOM_CURSE': removeRandomCurse(); break;
        case 'RANDOM_OUTCOME':
            const random = Math.random();
            let cumulativeChance = 0;
            for (const outcome of effect.outcomes) {
                cumulativeChance += outcome.chance;
                if (random <= cumulativeChance) {
                    outcome.effects.forEach(subEffect => executeEventEffect(subEffect));
                    break;
                }
            }
            break;
    }
}

/**
 * Thêm một lá bài ngẫu nhiên theo độ hiếm vào bộ bài.
 * @param {'Common' | 'Uncommon' | 'Rare'} rarity - Độ hiếm của lá bài.
 */
function addCardToDeckByRarity(rarity) {
    const cardPool = Object.keys(CARD_DATA).filter(id => CARD_DATA[id].rarity === rarity);
    if (cardPool.length > 0) {
        const randomCardId = shuffleArray(cardPool)[0];
        addCardToDeck(randomCardId);
        soundManager.play('button');
    }
}

/**
 * Loại bỏ một lời nguyền ngẫu nhiên khỏi bộ bài.
 */
function removeRandomCurse() {
    const cursesInDeck = store.deck.filter(card => isCurse(card));
    if (cursesInDeck.length > 0) {
        const curseToRemove = shuffleArray(cursesInDeck)[0];
        const index = store.deck.findIndex(card => card.uuid === curseToRemove.uuid);
        if (index > -1) {
            store.deck.splice(index, 1);
            soundManager.play('button');
        }
    }
}

/**
 * Thêm lá curse vào deck
 * @param {string} curseId - ID của curse
 */
export function addCurseToDeck(curseId) {
    const curseData = CARD_DATA[curseId];
    if (!curseData || curseData.rarity !== 'Curse') return;

    const curseCard = { ...curseData, id: curseId, uuid: crypto.randomUUID(), isUpgraded: false };
    store.deck.push(curseCard);
    soundManager.play('curse');
}

/**
 * Thêm blessing
 * @param {string} blessingId - ID của blessing
 */
function addBlessing(blessingId) {
    const blessingData = BLESSING_DATA[blessingId];
    if (!blessingData) return;

    if (blessingData.duration === 0) {
        executeBlessingEffect(blessingData.effect);
    } else {
        if (!store.activeBlessings) store.activeBlessings = [];
        store.activeBlessings.push({ ...blessingData, remainingDuration: blessingData.duration });
    }
    soundManager.play('blessing');
}

/**
 * Thực hiện hiệu ứng blessing tức thời (duration 0)
 * @param {object} effect - Hiệu ứng blessing
 */
function executeBlessingEffect(effect) {
    if (effect.type === 'REMOVE_ALL_CURSES') {
        store.deck = store.deck.filter(card => !isCurse(card));
    }
}

/**
 * Áp dụng hiệu ứng blessing khi bắt đầu combat
 */
export function applyBlessingsOnCombatStart() {
    if (!store.activeBlessings || store.activeBlessings.length === 0) return;

    store.activeBlessings.forEach(blessing => {
        const effect = blessing.effect;
        switch (effect.type) {
            case 'START_COMBAT_BLOCK': store.player.block += effect.amount; break;
            case 'START_COMBAT_STATUS':
                const existingStatus = store.player.statuses.find(s => s.id === effect.status);
                if (existingStatus) existingStatus.amount += effect.amount;
                else store.player.statuses.push({ id: effect.status, amount: effect.amount });
                break;
            case 'START_COMBAT_ENERGY': store.player.energy += effect.amount; break;
        }
    });
}

/**
 * Áp dụng hiệu ứng blessing sau combat
 */
export function applyBlessingsPostCombat() {
    if (!store.activeBlessings || store.activeBlessings.length === 0) return;

    store.activeBlessings.forEach(blessing => {
        if (blessing.effect.type === 'POST_COMBAT_HEAL') {
            store.player.hp = Math.min(store.player.maxHp, store.player.hp + blessing.effect.amount);
            soundManager.play('heal');
        }
        // Giảm duration sau mỗi trận đấu
        blessing.remainingDuration--;
    });

    // Loại bỏ blessing đã hết hạn
    store.activeBlessings = store.activeBlessings.filter(b => b.remainingDuration > 0);
}

/**
 * *** NEW: Thêm hàm xử lý blessing đầu lượt
 * Áp dụng hiệu ứng blessing khi bắt đầu lượt
 * @returns {number} Số lượng bài được rút thêm từ blessing.
 */
export function applyBlessingsOnTurnStart() {
    if (!store.activeBlessings || store.activeBlessings.length === 0) return 0;
    
    let extraDraw = 0;
    store.activeBlessings.forEach(blessing => {
        if (blessing.effect.type === 'START_TURN_DRAW') {
            extraDraw += blessing.effect.amount;
        }
    });
    return extraDraw;
}

/**
 * Áp dụng hiệu ứng blessing khi nhận vàng
 * @param {number} baseGold - Số vàng cơ bản
 * @returns {number} - Số vàng sau khi áp dụng blessing
 */
export function applyGoldMultiplier(baseGold) {
    if (!store.activeBlessings || store.activeBlessings.length === 0) return baseGold;
    let multiplier = 1;
    store.activeBlessings.forEach(blessing => {
        if (blessing.effect.type === 'GOLD_MULTIPLIER') {
            multiplier *= blessing.effect.multiplier;
        }
    });
    return Math.floor(baseGold * multiplier);
}

/**
 * Bắt đầu gặp gỡ NPC ngẫu nhiên
 */
export function startRandomNPCEncounter() {
    const npcIds = Object.keys(NPC_DATA);
    const randomNPCId = shuffleArray(npcIds)[0];
    startNPCEncounter(randomNPCId);
}

/**
 * Bắt đầu gặp gỡ NPC
 * @param {string} npcId - ID của NPC
 */
export function startNPCEncounter(npcId) {
    const npcData = NPC_DATA[npcId];
    if (!npcData) return;

    store.currentNPC = { ...npcData, trades: npcData.trades.filter(trade => canMakeTrade(trade)) };
    store.gameState = 'NPC_ENCOUNTER';
    soundManager.play('button');
}

function canMakeTrade(trade) {
    const cost = trade.cost;
    switch (cost.type) {
        case 'GOLD': return store.player.gold >= cost.amount;
        case 'MAX_HP': return store.player.maxHp > cost.amount;
        case 'REMOVE_CARD': return store.deck.length > 0;
        case 'ACCEPT_CURSE': return true;
        default: return true;
    }
}

export function makeNPCTrade(trade) {
    if (!trade || !canMakeTrade(trade)) return;
    soundManager.play('button');

    // Thực hiện cost
    const cost = trade.cost;
    switch (cost.type) {
        case 'GOLD': store.player.gold -= cost.amount; break;
        case 'MAX_HP':
            store.player.maxHp -= cost.amount;
            store.player.hp = Math.min(store.player.hp, store.player.maxHp);
            break;
        case 'ACCEPT_CURSE': addCurseToDeck(cost.curseId); break;
        case 'REMOVE_CARD': store.gameState = 'NPC_REMOVE_CARD'; return;
    }

    // Thực hiện reward
    const reward = trade.reward;
    switch (reward.type) {
        case 'GOLD': store.player.gold += reward.amount; break;
        case 'HEAL': store.player.hp = Math.min(store.player.maxHp, store.player.hp + reward.amount); soundManager.play('heal'); break;
        case 'CARD_BY_RARITY': generateCardRewardForNPC(reward.rarity); return;
        case 'RARE_RELIC': generateRareRelicRewardForNPC(); return;
        case 'UPGRADE_CARD': store.gameState = 'NPC_UPGRADE_CARD'; return;
        case 'BLESSING': addBlessing(reward.blessingId); break;
        case 'REMOVE_CURSE': removeRandomCurse(); break;
        case 'SCRY': store.scryAmount = reward.amount; store.gameState = 'NPC_SCRY'; return;
    }

    endNPCEncounter();
}

function generateCardRewardForNPC(rarity) {
    const cardPool = Object.keys(CARD_DATA).filter(id => CARD_DATA[id].rarity === rarity);
    if (cardPool.length > 0) {
        const randomCardId = shuffleArray(cardPool)[0];
        store.npcCardReward = CARD_DATA[randomCardId];
        store.gameState = 'NPC_CARD_REWARD';
    } else {
        endNPCEncounter();
    }
}

function generateRareRelicRewardForNPC() {
    const ownedRelicIds = store.relics.map(r => r.id);
    const relicPool = Object.values(RELIC_DATA).filter(r => !ownedRelicIds.includes(r.id) && !['BURNING_BLOOD', 'SNAKE_RING'].includes(r.id));
    if (relicPool.length > 0) {
        store.npcRelicReward = shuffleArray(relicPool)[0];
        store.gameState = 'NPC_RELIC_REWARD';
    } else {
        endNPCEncounter();
    }
}

export function endNPCEncounter() {
    store.currentNPC = null;
    store.gameState = 'MAP';
    saveGame();
}

/**
 * Xử lý hiệu ứng curse khi rút bài
 * @param {object} card - Lá bài được rút
 */
export function handleCurseOnDraw(card) {
    const cardData = getCardData(card);
    if (cardData?.onDraw?.type === 'LOSE_HP') {
        store.player.hp = Math.max(1, store.player.hp - cardData.onDraw.amount);
        soundManager.play('damage');
    }
}

/**
 * Xử lý hiệu ứng curse vào cuối lượt
 */
export function handleCursesEndOfTurn() {
    store.hand.forEach(card => {
        const cardData = getCardData(card);
        if (cardData?.endOfTurnEffect?.type === 'LOSE_HP') {
            store.player.hp = Math.max(1, store.player.hp - cardData.endOfTurnEffect.amount);
            soundManager.play('damage');
        }
    });
}

/**
 * *** NEW: Thêm hàm xử lý curse đầu lượt
 * Xử lý các hiệu ứng curse xảy ra vào đầu lượt của người chơi.
 */
export function handleCursesOnTurnStart() {
    store.hand.forEach(card => {
        const cardData = getCardData(card);
        if (cardData?.startOfTurnEffect?.type === 'LOSE_HP_PER_NON_ATTACK') {
            const nonAttackCount = store.hand.filter(c => getCardData(c)?.type !== 'Attack').length;
            if(nonAttackCount > 0) {
                store.player.hp = Math.max(1, store.player.hp - nonAttackCount);
                soundManager.play('damage');
            }
        }
    });
}
