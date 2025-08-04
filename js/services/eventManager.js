/**
 * @file eventManager.js
 * Quản lý hệ thống sự kiện động với nhiều lựa chọn, curse/blessing system và NPC encounters.
 */

import { store } from '../store.js';
import { CARD_DATA, RELIC_DATA } from '../gameData.js';
import { getRandomInt, shuffleArray, deepCopy } from './utility.js';
import { soundManager } from './soundManager.js';
import { saveGame } from './persistence.js';

// --- EVENT DATA ---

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
                id: 'LEAVE',
                text: 'Rời khỏi đây',
                description: 'Không có gì xảy ra',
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
    }
};

export const CURSE_DATA = {
    'WRITHING': {
        id: 'WRITHING',
        name: 'Writhing',
        cost: -1,
        type: 'Curse',
        target: 'SELF',
        image: './images/cards/curse_writhing.png',
        description: 'Không thể chơi. Vào cuối lượt, nếu lá này ở trên tay, mất 1 HP.',
        effects: [],
        curse: true,
        unplayable: true,
        endOfTurnEffect: { type: 'LOSE_HP', amount: 1 }
    },
    'CLUMSY': {
        id: 'CLUMSY',
        name: 'Clumsy',
        cost: -1,
        type: 'Curse',
        target: 'SELF',
        image: './images/cards/curse_clumsy.png',
        description: 'Không thể chơi. Ethereal.',
        effects: [],
        curse: true,
        unplayable: true,
        ethereal: true
    },
    'PAIN': {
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
        onDraw: { type: 'LOSE_HP', amount: 1 }
    }
};

export const BLESSING_DATA = {
    'DIVINE_PROTECTION': {
        id: 'DIVINE_PROTECTION',
        name: 'Phước Lành Thần Thánh',
        icon: '🛡️',
        description: 'Trong 3 trận tiếp theo, bắt đầu với 15 Giáp.',
        duration: 3,
        effect: { type: 'START_COMBAT_BLOCK', amount: 15 }
    },
    'WARRIOR_SPIRIT': {
        id: 'WARRIOR_SPIRIT',
        name: 'Tinh Thần Chiến Binh',
        icon: '⚔️',
        description: 'Trong 4 trận tiếp theo, bắt đầu với 2 Strength.',
        duration: 4,
        effect: { type: 'START_COMBAT_STATUS', status: 'STRENGTH', amount: 2 }
    },
    'PURIFICATION': {
        id: 'PURIFICATION',
        name: 'Thanh Tẩy',
        icon: '✨',
        description: 'Loại bỏ tất cả lá Curse khỏi deck.',
        duration: 0,
        effect: { type: 'REMOVE_ALL_CURSES' }
    },
    'MERCHANT_FAVOR': {
        id: 'MERCHANT_FAVOR',
        name: 'Ân Huệ Thương Gia',
        icon: '💰',
        description: 'Trong 5 trận tiếp theo, nhận thêm 50% vàng.',
        duration: 5,
        effect: { type: 'GOLD_MULTIPLIER', multiplier: 1.5 }
    }
};

export const NPC_DATA = {
    'MYSTERIOUS_MERCHANT': {
        id: 'MYSTERIOUS_MERCHANT',
        name: 'Thương Gia Bí Ẩn',
        description: 'Một người bán hàng kỳ lạ với những món đồ hiếm.',
        image: '🧙‍♂️',
        dialogue: 'Chào mừng, khách hàng... Tôi có những món đồ đặc biệt dành cho bạn.',
        trades: [
            {
                id: 'RARE_CARD_TRADE',
                offer: 'Lá bài hiếm',
                cost: { type: 'GOLD', amount: 75 },
                reward: { type: 'RARE_CARD' }
            },
            {
                id: 'CURSE_FOR_RELIC',
                offer: 'Di vật mạnh',
                cost: { type: 'ACCEPT_CURSE', curseId: 'WRITHING' },
                reward: { type: 'RARE_RELIC' }
            },
            {
                id: 'HP_FOR_GOLD',
                offer: '100 vàng',
                cost: { type: 'MAX_HP', amount: 10 },
                reward: { type: 'GOLD', amount: 100 }
            }
        ]
    },
    'WISE_HERMIT': {
        id: 'WISE_HERMIT',
        name: 'Ẩn Sĩ Thông Thái',
        description: 'Một ẩn sĩ già có thể dạy bạn những điều mới.',
        image: '👴',
        dialogue: 'Hãy ngồi xuống, con trẻ. Ta có thể chia sẻ chút kiến thức...',
        trades: [
            {
                id: 'WISDOM_UPGRADE',
                offer: 'Nâng cấp 1 lá bài',
                cost: { type: 'GOLD', amount: 40 },
                reward: { type: 'UPGRADE_CARD' }
            },
            {
                id: 'MEDITATION',
                offer: 'Thiền định (Hồi HP)',
                cost: { type: 'REMOVE_CARD' },
                reward: { type: 'HEAL', amount: 20 }
            }
        ]
    },
    'CURSED_SPIRIT': {
        id: 'CURSED_SPIRIT',
        name: 'Linh Hồn Ma Quái',
        description: 'Một linh hồn bị nguyền rủa tìm kiếm sự giải thoát.',
        image: '👻',
        dialogue: 'Giúp ta... và ta sẽ ban cho ngươi sức mạnh...',
        trades: [
            {
                id: 'DARK_POWER',
                offer: 'Sức mạnh hắc ám',
                cost: { type: 'ACCEPT_CURSE', curseId: 'PAIN' },
                reward: { type: 'BLESSING', blessingId: 'WARRIOR_SPIRIT' }
            },
            {
                id: 'EXORCISM',
                offer: 'Trừ tà (Loại bỏ Curse)',
                cost: { type: 'GOLD', amount: 60 },
                reward: { type: 'REMOVE_CURSE' }
            }
        ]
    }
};

// --- SPECIAL CARDS ---
export const SPECIAL_CARD_DATA = {
    'DARK_RITUAL': {
        id: 'DARK_RITUAL',
        name: 'Dark Ritual',
        cost: 2,
        type: 'Skill',
        target: 'SELF',
        image: './images/cards/dark_ritual.png',
        description: 'Nhận 3 Strength. Thêm 1 lá Curse vào deck.',
        effects: [
            { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 3 },
            { type: 'ADD_CURSE_TO_DECK', curseId: 'WRITHING' }
        ],
        upgraded: {
            description: 'Nhận 4 Strength. Thêm 1 lá Curse vào deck.',
            effects: [
                { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 4 },
                { type: 'ADD_CURSE_TO_DECK', curseId: 'WRITHING' }
            ]
        }
    }
};

// --- EVENT MANAGER FUNCTIONS ---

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
}

/**
 * Thực hiện lựa chọn trong sự kiện
 * @param {object} choice - Lựa chọn được chọn
 */
export function makeEventChoice(choice) {
    if (!choice || !canMakeChoice(choice)) return;
    
    soundManager.play('button');
    
    // Thực hiện các hiệu ứng
    choice.effects.forEach(effect => {
        executeEventEffect(effect);
    });
    
    // Kết thúc sự kiện
    store.currentEvent = null;
    store.gameState = 'MAP';
    saveGame();
}

/**
 * Thực hiện hiệu ứng của sự kiện
 * @param {object} effect - Hiệu ứng cần thực hiện
 */
function executeEventEffect(effect) {
    switch (effect.type) {
        case 'LOSE_GOLD':
            store.player.gold = Math.max(0, store.player.gold - effect.amount);
            break;
            
        case 'GAIN_GOLD':
            store.player.gold += effect.amount;
            break;
            
        case 'LOSE_HP':
            store.player.hp = Math.max(1, store.player.hp - effect.amount);
            break;
            
        case 'LOSE_MAX_HP':
            store.player.maxHp = Math.max(1, store.player.maxHp - effect.amount);
            store.player.hp = Math.min(store.player.hp, store.player.maxHp);
            break;
            
        case 'HEAL':
            store.player.hp = Math.min(store.player.maxHp, store.player.hp + effect.amount);
            soundManager.play('heal');
            break;
            
        case 'GAIN_CARD':
            const cardData = CARD_DATA[effect.cardId] || SPECIAL_CARD_DATA[effect.cardId];
            if (cardData) {
                const newCard = {
                    ...cardData,
                    id: effect.cardId,
                    uuid: crypto.randomUUID(),
                    isUpgraded: false
                };
                store.deck.push(newCard);
            }
            break;
            
        case 'GAIN_CURSE':
            addCurseToDecK(effect.curseId);
            break;
            
        case 'GAIN_BLESSING':
            addBlessing(effect.blessingId);
            break;
            
        case 'RANDOM_BLESSING_OR_CURSE':
            if (Math.random() < effect.chance) {
                const blessingIds = Object.keys(BLESSING_DATA);
                const randomBlessing = shuffleArray(blessingIds)[0];
                addBlessing(randomBlessing);
            } else {
                const curseIds = Object.keys(CURSE_DATA);
                const randomCurse = shuffleArray(curseIds)[0];
                addCurseToDecK(randomCurse);
            }
            break;
            
        case 'UPGRADE_CARDS':
            store.eventUpgradeCount = effect.amount;
            store.gameState = 'EVENT_UPGRADE_CARDS';
            break;
            
        case 'REMOVE_ALL_CURSES':
            store.deck = store.deck.filter(card => !isCurse(card));
            break;
    }
}

/**
 * Thêm lá curse vào deck
 * @param {string} curseId - ID của curse
 */
export function addCurseToDecK(curseId) {
    const curseData = CURSE_DATA[curseId];
    if (!curseData) return;
    
    const curseCard = {
        ...curseData,
        uuid: crypto.randomUUID(),
        isUpgraded: false
    };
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
    
    // Nếu blessing có duration = 0, thực hiện ngay lập tức
    if (blessingData.duration === 0) {
        executeBlessingEffect(blessingData.effect);
    } else {
        // Thêm vào danh sách blessing active
        if (!store.activeBlessings) store.activeBlessings = [];
        store.activeBlessings.push({
            ...blessingData,
            remainingDuration: blessingData.duration
        });
    }
    soundManager.play('blessing');
}

/**
 * Thực hiện hiệu ứng blessing
 * @param {object} effect - Hiệu ứng blessing
 */
function executeBlessingEffect(effect) {
    switch (effect.type) {
        case 'REMOVE_ALL_CURSES':
            store.deck = store.deck.filter(card => !isCurse(card));
            break;
    }
}

/**
 * Kiểm tra xem lá bài có phải curse không
 * @param {object} card - Lá bài cần kiểm tra
 * @returns {boolean}
 */
function isCurse(card) {
    return CURSE_DATA[card.id] !== undefined;
}

/**
 * Áp dụng hiệu ứng blessing khi bắt đầu combat
 */
export function applyBlessingsOnCombatStart() {
    if (!store.activeBlessings) return;
    
    store.activeBlessings.forEach(blessing => {
        switch (blessing.effect.type) {
            case 'START_COMBAT_BLOCK':
                store.player.block += blessing.effect.amount;
                break;
                
            case 'START_COMBAT_STATUS':
                const existingStatus = store.player.statuses.find(s => s.id === blessing.effect.status);
                if (existingStatus) {
                    existingStatus.amount += blessing.effect.amount;
                } else {
                    store.player.statuses.push({
                        id: blessing.effect.status,
                        amount: blessing.effect.amount
                    });
                }
                break;
        }
        
        // Giảm duration
        blessing.remainingDuration--;
    });
    
    // Loại bỏ blessing đã hết hạn
    store.activeBlessings = store.activeBlessings.filter(b => b.remainingDuration > 0);
}

/**
 * Áp dụng hiệu ứng blessing khi nhận vàng
 * @param {number} baseGold - Số vàng cơ bản
 * @returns {number} - Số vàng sau khi áp dụng blessing
 */
export function applyGoldMultiplier(baseGold) {
    if (!store.activeBlessings) return baseGold;
    
    let multiplier = 1;
    store.activeBlessings.forEach(blessing => {
        if (blessing.effect.type === 'GOLD_MULTIPLIER') {
            multiplier *= blessing.effect.multiplier;
        }
    });
    
    return Math.floor(baseGold * multiplier);
}

/**
 * Bắt đầu gặp gỡ NPC
 * @param {string} npcId - ID của NPC
 */
export function startNPCEncounter(npcId) {
    const npcData = NPC_DATA[npcId];
    if (!npcData) return;
    
    store.currentNPC = {
        ...npcData,
        trades: npcData.trades.filter(trade => canMakeTrade(trade))
    };
    store.gameState = 'NPC_ENCOUNTER';
    soundManager.play('button');
}

/**
 * Kiểm tra xem có thể thực hiện trade không
 * @param {object} trade - Trade cần kiểm tra
 * @returns {boolean}
 */
function canMakeTrade(trade) {
    switch (trade.cost.type) {
        case 'GOLD':
            return store.player.gold >= trade.cost.amount;
        case 'MAX_HP':
            return store.player.maxHp > trade.cost.amount;
        case 'REMOVE_CARD':
            return store.deck.length > 0;
        case 'ACCEPT_CURSE':
            return true; // Luôn có thể nhận curse
        default:
            return true;
    }
}

/**
 * Thực hiện trade với NPC
 * @param {object} trade - Trade được chọn
 */
export function makeNPCTrade(trade) {
    if (!trade || !canMakeTrade(trade)) return;
    
    soundManager.play('button');
    
    // Thực hiện cost
    switch (trade.cost.type) {
        case 'GOLD':
            store.player.gold -= trade.cost.amount;
            break;
        case 'MAX_HP':
            store.player.maxHp -= trade.cost.amount;
            store.player.hp = Math.min(store.player.hp, store.player.maxHp);
            break;
        case 'ACCEPT_CURSE':
            addCurseToDecK(trade.cost.curseId);
            break;
        case 'REMOVE_CARD':
            store.gameState = 'NPC_REMOVE_CARD';
            return; // Không kết thúc encounter ngay
    }
    
    // Thực hiện reward
    switch (trade.reward.type) {
        case 'GOLD':
            store.player.gold += trade.reward.amount;
            break;
        case 'HEAL':
            store.player.hp = Math.min(store.player.maxHp, store.player.hp + trade.reward.amount);
            soundManager.play('heal');
            break;
        case 'RARE_CARD':
            generateRareCardReward();
            return; // Không kết thúc encounter ngay
        case 'RARE_RELIC':
            generateRareRelicReward();
            return; // Không kết thúc encounter ngay
        case 'UPGRADE_CARD':
            store.gameState = 'NPC_UPGRADE_CARD';
            return; // Không kết thúc encounter ngay
        case 'BLESSING':
            addBlessing(trade.reward.blessingId);
            break;
        case 'REMOVE_CURSE':
            removeCurseFromDeck();
            break;
    }
    
    // Kết thúc encounter
    endNPCEncounter();
}

/**
 * Kết thúc gặp gỡ NPC
 */
export function endNPCEncounter() {
    store.currentNPC = null;
    store.gameState = 'MAP';
    saveGame();
}

/**
 * Tạo phần thưởng lá bài hiếm
 */
function generateRareCardReward() {
    const rareCards = Object.keys(CARD_DATA).filter(id => 
        !['STRIKE', 'DEFEND'].includes(id) && 
        Math.random() < 0.3 // 30% chance for rare cards
    );
    
    if (rareCards.length > 0) {
        const selectedCard = shuffleArray(rareCards)[0];
        store.npcCardReward = CARD_DATA[selectedCard];
        store.gameState = 'NPC_CARD_REWARD';
    } else {
        endNPCEncounter();
    }
}

/**
 * Tạo phần thưởng di vật hiếm
 */
function generateRareRelicReward() {
    const ownedRelicIds = store.relics.map(r => r.id);
    const availableRelics = Object.values(RELIC_DATA).filter(r => 
        !ownedRelicIds.includes(r.id) &&
        !['BURNING_BLOOD', 'SNAKE_RING'].includes(r.id) // Exclude starting relics
    );
    
    if (availableRelics.length > 0) {
        store.npcRelicReward = shuffleArray(availableRelics)[0];
        store.gameState = 'NPC_RELIC_REWARD';
    } else {
        endNPCEncounter();
    }
}

/**
 * Loại bỏ curse từ deck
 */
function removeCurseFromDeck() {
    const curses = store.deck.filter(card => isCurse(card));
    if (curses.length > 0) {
        const randomCurse = shuffleArray(curses)[0];
        const index = store.deck.findIndex(card => card.uuid === randomCurse.uuid);
        if (index > -1) {
            store.deck.splice(index, 1);
        }
    }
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
 * Xử lý hiệu ứng curse khi rút bài
 * @param {object} card - Lá bài được rút
 */
export function handleCurseOnDraw(card) {
    const curseData = CURSE_DATA[card.id];
    if (curseData && curseData.onDraw) {
        switch (curseData.onDraw.type) {
            case 'LOSE_HP':
                store.player.hp = Math.max(1, store.player.hp - curseData.onDraw.amount);
                soundManager.play('damage');
                break;
        }
    }
}

/**
 * Xử lý hiệu ứng curse vào cuối lượt
 */
export function handleCursesEndOfTurn() {
    store.hand.forEach(card => {
        const curseData = CURSE_DATA[card.id];
        if (curseData && curseData.endOfTurnEffect) {
            switch (curseData.endOfTurnEffect.type) {
                case 'LOSE_HP':
                    store.player.hp = Math.max(1, store.player.hp - curseData.endOfTurnEffect.amount);
                    soundManager.play('damage');
                    break;
            }
        }
    });
}