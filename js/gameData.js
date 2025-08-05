/**
 * @file gameData.js
 * This file centralizes all static data for the game, including cards, enemies, relics,
 * statuses, and map configurations. Exporting them as constants ensures they are
 * read-only and can be imported consistently across different modules.
 */

// --- STATUS EFFECT DEFINITIONS ---
export const STATUS_INFO_DATA = {
    'STRENGTH': { id: 'STRENGTH', name: 'Strength', icon: '💪', color: 'bg-red-500 border-red-300', description: 'Tăng sát thương của bài Attack.' },
    'DEXTERITY': { id: 'DEXTERITY', name: 'Dexterity', icon: '🛡️', color: 'bg-green-500 border-green-300', description: 'Tăng giáp nhận được từ bài.' },
    'VULNERABLE': { id: 'VULNERABLE', name: 'Vulnerable', icon: '💔', color: 'bg-yellow-500 border-yellow-300', description: 'Nhận thêm 50% sát thương từ Attack.' },
    'WEAK': { id: 'WEAK', name: 'Weak', icon: '🤕', color: 'bg-gray-500 border-gray-300', description: 'Gây ít hơn 25% sát thương bằng Attack.' },
    'POISON': { id: 'POISON', name: 'Poison', icon: '☠️', color: 'bg-purple-600 border-purple-400', description: 'Mất máu bằng số độc, sau đó giảm độc đi 1.' },
    'NO_DRAW': { id: 'NO_DRAW', name: 'No Draw', icon: '🚫', color: 'bg-indigo-500 border-indigo-300', description: 'Không thể rút thêm bài trong lượt này.' },
    'NEXT_TURN_BLOCK': { id: 'NEXT_TURN_BLOCK', name: 'Next Turn Block', icon: '⏳', color: 'bg-blue-500 border-blue-300', description: 'Sẽ nhận Giáp vào đầu lượt sau.' },
};

// --- CHARACTER DEFINITIONS ---
export const CHARACTER_DATA = {
    'IRONCLAD': {
        id: 'IRONCLAD',
        name: 'Chiến Binh Sắt',
        description: 'Chiến binh còn sót lại của binh đoàn Sắt. Nhận sức mạnh từ giao kèo với quỷ.',
        maxHp: 80,
        relicId: 'BURNING_BLOOD',
        deck: ['STRIKE', 'STRIKE', 'STRIKE', 'STRIKE', 'DEFEND', 'DEFEND', 'DEFEND', 'DEFEND', 'BASH'],
        portrait: './images/characters/ironclad_portrait.png',
        avatar: './images/characters/ironclad_avatar.png'
    },
    'SILENT': {
        id: 'SILENT',
        name: 'Sát Thủ Lặng Lẽ',
        description: 'Một thợ săn chết người từ vùng rừng sâu. Sử dụng dao găm và độc dược để hạ gục kẻ thù.',
        maxHp: 70,
        relicId: 'SNAKE_RING',
        deck: ['STRIKE', 'STRIKE', 'STRIKE', 'STRIKE', 'STRIKE', 'DEFEND', 'DEFEND', 'DEFEND', 'DEFEND', 'DEFEND', 'SURVIVOR', 'NEUTRALIZE'],
        portrait: './images/characters/silent_portrait.png',
        avatar: './images/characters/silent_avatar.png'
    }
};

// --- CARD DEFINITIONS ---
// Rarity: Basic, Common, Uncommon, Rare, Special, Curse
export const CARD_DATA = {
    // Basic Cards
    'STRIKE': { id: 'STRIKE', name: 'Strike', cost: 1, type: 'Attack', target: 'SINGLE', rarity: 'Basic', image: './images/cards/strike.png', description: 'Gây 6 sát thương.', effects: [{ type: 'DAMAGE', value: 6 }], upgraded: { description: 'Gây 9 sát thương.', effects: [{ type: 'DAMAGE', value: 9 }] } },
    'DEFEND': { id: 'DEFEND', name: 'Defend', cost: 1, type: 'Skill', target: 'SELF', rarity: 'Basic', image: './images/cards/defend.png', description: 'Nhận 5 giáp.', effects: [{ type: 'BLOCK', value: 5 }], upgraded: { description: 'Nhận 8 giáp.', effects: [{ type: 'BLOCK', value: 8 }] } },

    // Ironclad Cards
    'BASH': { id: 'BASH', name: 'Bash', cost: 2, type: 'Attack', target: 'SINGLE', rarity: 'Basic', image: './images/cards/bash.png', description: 'Gây 8 sát thương. Gây 2 Vulnerable.', effects: [{ type: 'DAMAGE', value: 8 }, { type: 'APPLY_STATUS', status: 'VULNERABLE', value: 2, duration: 2 }], upgraded: { cost: 1, description: 'Gây 10 sát thương. Gây 3 Vulnerable.', effects: [{ type: 'DAMAGE', value: 10 }, { type: 'APPLY_STATUS', status: 'VULNERABLE', value: 3, duration: 3 }] } },

    // Silent Cards
    'SURVIVOR': { id: 'SURVIVOR', name: 'Survivor', cost: 1, type: 'Skill', target: 'SELF', rarity: 'Basic', image: './images/cards/survivor.png', description: 'Nhận 8 Giáp. Bỏ 1 lá bài.', effects: [{ type: 'BLOCK', value: 8 }, { type: 'DISCARD_RANDOM', value: 1 }], upgraded: { description: 'Nhận 11 Giáp. Bỏ 1 lá bài.', effects: [{ type: 'BLOCK', value: 11 }, { type: 'DISCARD_RANDOM', value: 1 }] } },
    'NEUTRALIZE': { id: 'NEUTRALIZE', name: 'Neutralize', cost: 0, type: 'Attack', target: 'SINGLE', rarity: 'Basic', image: './images/cards/neutralize.png', description: 'Gây 3 sát thương. Gây 1 Weak.', effects: [{ type: 'DAMAGE', value: 3 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 1, duration: 1 }], upgraded: { description: 'Gây 4 sát thương. Gây 2 Weak.', effects: [{ type: 'DAMAGE', value: 4 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 2, duration: 2 }] } },

    // Common Cards
    'FLEX': { id: 'FLEX', name: 'Flex', cost: 0, type: 'Skill', target: 'SELF', rarity: 'Common', image: './images/cards/flex.png', description: 'Nhận 2 Strength. Vào cuối lượt, mất 2 Strength.', effects: [{ type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 2, temporary: true }], upgraded: { description: 'Nhận 4 Strength. Vào cuối lượt, mất 4 Strength.', effects: [{ type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 4, temporary: true }] } },
    'BODY_SLAM': { id: 'BODY_SLAM', name: 'Body Slam', cost: 1, type: 'Attack', target: 'SINGLE', rarity: 'Common', image: './images/cards/body_slam.png', description: 'Gây sát thương bằng số Giáp hiện tại của bạn.', effects: [{ type: 'DAMAGE_FROM_BLOCK' }], upgraded: { cost: 0, description: 'Cost 0. Gây sát thương bằng số Giáp hiện tại.' } },
    'POISONED_STAB': { id: 'POISONED_STAB', name: 'Poisoned Stab', cost: 1, type: 'Attack', target: 'SINGLE', rarity: 'Common', image: './images/cards/poisoned_stab.png', description: 'Gây 6 sát thương. Gây 3 Poison.', effects: [{ type: 'DAMAGE', value: 6 }, { type: 'APPLY_STATUS', status: 'POISON', value: 3 }], upgraded: { description: 'Gây 8 sát thương. Gây 4 Poison.', effects: [{ type: 'DAMAGE', value: 8 }, { type: 'APPLY_STATUS', status: 'POISON', value: 4 }] } },
    'DODGE_AND_ROLL': { id: 'DODGE_AND_ROLL', name: 'Dodge and Roll', cost: 1, type: 'Skill', target: 'SELF', rarity: 'Common', image: './images/cards/dodge_and_roll.png', description: 'Nhận 4 Giáp. Lượt sau nhận thêm 4 Giáp.', effects: [{ type: 'BLOCK', value: 4 }, { type: 'APPLY_STATUS_SELF', status: 'NEXT_TURN_BLOCK', value: 4 }], upgraded: { description: 'Nhận 6 Giáp. Lượt sau nhận thêm 6 Giáp.', effects: [{ type: 'BLOCK', value: 6 }, { type: 'APPLY_STATUS_SELF', status: 'NEXT_TURN_BLOCK', value: 6 }] } },
    'INTIMIDATE': { id: 'INTIMIDATE', name: 'Intimidate', cost: 1, type: 'Skill', target: 'ALL', rarity: 'Common', image: './images/cards/intimidate.png', description: 'Gây 1 Weak cho mọi kẻ địch.', effects: [{ type: 'APPLY_STATUS', status: 'WEAK', value: 1, duration: 1 }], upgraded: { description: 'Gây 2 Weak cho mọi kẻ địch.', effects: [{ type: 'APPLY_STATUS', status: 'WEAK', value: 2, duration: 2 }] } },
    'SHRUG_IT_OFF': { id: 'SHRUG_IT_OFF', name: 'Shrug It Off', cost: 1, type: 'Skill', target: 'SELF', rarity: 'Common', image: './images/cards/shrug_it_off.png', description: 'Nhận 8 Giáp. Rút 1 lá bài.', effects: [{ type: 'BLOCK', value: 8 }, { type: 'DRAW', value: 1 }], upgraded: { description: 'Nhận 11 Giáp. Rút 1 lá bài.', effects: [{ type: 'BLOCK', value: 11 }, { type: 'DRAW', value: 1 }] } },
    'PUMMEL': { id: 'PUMMEL', name: 'Pummel', cost: 1, type: 'Attack', target: 'SINGLE', rarity: 'Common', image: './images/cards/pummel.png', description: 'Gây 2 sát thương 4 lần.', effects: [{ type: 'DAMAGE', value: 2, hits: 4 }], upgraded: { description: 'Gây 2 sát thương 5 lần.', effects: [{ type: 'DAMAGE', value: 2, hits: 5 }] } },

    // Uncommon Cards
    'HEAVY_BLADE': { id: 'HEAVY_BLADE', name: 'Heavy Blade', cost: 2, type: 'Attack', target: 'SINGLE', rarity: 'Uncommon', image: './images/cards/heavy_blade.png', description: 'Gây 14 sát thương. Strength ảnh hưởng 3 lần lên lá bài này.', effects: [{ type: 'DAMAGE_SCALING_STRENGTH', value: 14, multiplier: 3 }], upgraded: { description: 'Gây 14 sát thương. Strength ảnh hưởng 5 lần lên lá bài này.', effects: [{ type: 'DAMAGE_SCALING_STRENGTH', value: 14, multiplier: 5 }] } },
    'DEADLY_POISON': { id: 'DEADLY_POISON', name: 'Deadly Poison', cost: 1, type: 'Skill', target: 'SINGLE', rarity: 'Uncommon', image: './images/cards/deadly_poison.png', description: 'Gây 5 Poison.', effects: [{ type: 'APPLY_STATUS', status: 'POISON', value: 5 }], upgraded: { description: 'Gây 7 Poison.', effects: [{ type: 'APPLY_STATUS', status: 'POISON', value: 7 }] } },
    'BLOODLETTING': { id: 'BLOODLETTING', name: 'Bloodletting', cost: 0, type: 'Skill', target: 'SELF', rarity: 'Uncommon', image: './images/cards/bloodletting.png', description: 'Mất 3 HP. Nhận 2 Năng lượng.', effects: [{ type: 'LOSE_HP', value: 3 }, { type: 'GAIN_ENERGY', value: 2 }], upgraded: { description: 'Mất 3 HP. Nhận 3 Năng lượng.', effects: [{ type: 'LOSE_HP', value: 3 }, { type: 'GAIN_ENERGY', value: 3 }] } },
    'BATTLE_TRANCE': { id: 'BATTLE_TRANCE', name: 'Battle Trance', cost: 0, type: 'Skill', target: 'SELF', rarity: 'Uncommon', image: './images/cards/battle_trance.png', description: 'Rút 3 lá bài. Bạn không thể rút thêm bài trong lượt này.', effects: [{ type: 'DRAW', value: 3 }, { type: 'APPLY_STATUS_SELF', status: 'NO_DRAW', value: 1, temporary: true }], upgraded: { description: 'Rút 4 lá bài. Bạn không thể rút thêm bài trong lượt này.', effects: [{ type: 'DRAW', value: 4 }, { type: 'APPLY_STATUS_SELF', status: 'NO_DRAW', value: 1, temporary: true }] } },
    'ENTRENCH': { id: 'ENTRENCH', name: 'Entrench', cost: 2, type: 'Skill', target: 'SELF', rarity: 'Uncommon', image: './images/cards/entrench.png', description: 'Nhân đôi Giáp của bạn.', effects: [{ type: 'DOUBLE_BLOCK' }], upgraded: { cost: 1, description: 'Cost 1. Nhân đôi Giáp của bạn.' } },

    // Rare Cards
    'ADRENALINE': { id: 'ADRENALINE', name: 'Adrenaline', cost: 0, type: 'Skill', target: 'SELF', exhaust: true, rarity: 'Rare', image: './images/cards/adrenaline.png', description: 'Nhận 1 Năng lượng. Rút 2 lá bài.', effects: [{ type: 'GAIN_ENERGY', value: 1 }, { type: 'DRAW', value: 2 }], upgraded: { description: 'Nhận 2 Năng lượng. Rút 2 lá bài.', effects: [{ type: 'GAIN_ENERGY', value: 2 }, { type: 'DRAW', value: 2 }] } },

    // Special Event & NPC Cards
    'DARK_RITUAL': { id: 'DARK_RITUAL', name: 'Dark Ritual', cost: 2, type: 'Skill', target: 'SELF', rarity: 'Special', image: './images/cards/dark_ritual.png', description: 'Nhận 3 Strength. Thêm 1 lá Curse vào deck.', effects: [{ type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 3 }, { type: 'ADD_CURSE_TO_DECK', curseId: 'WRITHING' }], upgraded: { description: 'Nhận 4 Strength. Thêm 1 lá Curse vào deck.', effects: [{ type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 4 }, { type: 'ADD_CURSE_TO_DECK', curseId: 'WRITHING' }] } },
    'BLOOD_PACT': { id: 'BLOOD_PACT', name: 'Blood Pact', cost: 1, type: 'Skill', target: 'SELF', rarity: 'Special', image: './images/cards/blood_pact.png', description: 'Mất 5 HP. Rút 3 lá bài. Nhận 2 Năng lượng.', effects: [{ type: 'LOSE_HP', value: 5 }, { type: 'DRAW', value: 3 }, { type: 'GAIN_ENERGY', value: 2 }], upgraded: { description: 'Mất 4 HP. Rút 4 lá bài. Nhận 2 Năng lượng.', effects: [{ type: 'LOSE_HP', value: 4 }, { type: 'DRAW', value: 4 }, { type: 'GAIN_ENERGY', value: 2 }] } },
    'DIVINE_FAVOR': { id: 'DIVINE_FAVOR', name: 'Divine Favor', cost: 1, type: 'Skill', target: 'SELF', rarity: 'Special', image: './images/cards/divine_favor.png', description: 'Hồi 8 HP. Nhận 1 Dexterity.', effects: [{ type: 'HEAL', value: 8 }, { type: 'APPLY_STATUS_SELF', status: 'DEXTERITY', value: 1 }], upgraded: { description: 'Hồi 12 HP. Nhận 2 Dexterity.', effects: [{ type: 'HEAL', value: 12 }, { type: 'APPLY_STATUS_SELF', status: 'DEXTERITY', value: 2 }] } },

    // Curse Cards
    'WRITHING': { id: 'WRITHING', name: 'Writhing', cost: -1, type: 'Curse', target: 'SELF', rarity: 'Curse', image: './images/cards/curse_writhing.png', description: 'Không thể chơi. Vào cuối lượt, nếu lá này ở trên tay, mất 1 HP.', effects: [], curse: true, unplayable: true, endOfTurnEffect: { type: 'LOSE_HP', amount: 1 } },
    'CLUMSY': { id: 'CLUMSY', name: 'Clumsy', cost: -1, type: 'Curse', target: 'SELF', rarity: 'Curse', image: './images/cards/curse_clumsy.png', description: 'Không thể chơi. Ethereal.', effects: [], curse: true, unplayable: true, ethereal: true },
    'PAIN': { id: 'PAIN', name: 'Pain', cost: -1, type: 'Curse', target: 'SELF', rarity: 'Curse', image: './images/cards/curse_pain.png', description: 'Không thể chơi. Khi rút lá này, mất 1 HP.', effects: [], curse: true, unplayable: true, onDraw: { type: 'LOSE_HP', amount: 1 } },
    'DOUBT': { id: 'DOUBT', name: 'Doubt', cost: -1, type: 'Curse', target: 'SELF', rarity: 'Curse', image: './images/cards/curse_doubt.png', description: 'Không thể chơi. Khi ở trong tay, tất cả lá bài khác tốn thêm 1 năng lượng.', effects: [], curse: true, unplayable: true, handEffect: { type: 'INCREASE_COST', amount: 1 } },
    'REGRET': { id: 'REGRET', name: 'Regret', cost: -1, type: 'Curse', target: 'SELF', rarity: 'Curse', image: './images/cards/curse_regret.png', description: 'Không thể chơi. Khi bắt đầu lượt, mất 1 HP cho mỗi lá bài không phải Attack trong tay.', effects: [], curse: true, unplayable: true, startOfTurnEffect: { type: 'LOSE_HP_PER_NON_ATTACK' } },
};

// --- ENEMY DEFINITIONS ---
export const ENEMY_DATA = {
    // Act 1 Enemies
    'CULTIST': { id: 'CULTIST', name: 'Cultist', type: 'NORMAL', act: 1, maxHp: 48, goldReward: 15, image: './images/enemies/cultist.png', actions: [{ type: 'ATTACK', value: 7 }] },
    'JAW_WORM': { id: 'JAW_WORM', name: 'Jaw Worm', type: 'NORMAL', act: 1, maxHp: 42, goldReward: 20, image: './images/enemies/jaw_worm.png', actions: [{ type: 'ATTACK', value: 5 }, { type: 'ATTACK_DEFEND', value: 4, block: 6 }] },
    'LOOTER': { id: 'LOOTER', name: 'Looter', type: 'NORMAL', act: 1, maxHp: 45, goldReward: 20, image: './images/enemies/looter.png', actions: [{ type: 'ATTACK', value: 10 }, { type: 'ATTACK_DEFEND', value: 6, block: 5 }] },
    'FUNGI_BEAST': { id: 'FUNGI_BEAST', name: 'Fungi Beast', type: 'NORMAL', act: 1, maxHp: 28, goldReward: 12, image: './images/enemies/fungi_beast.png', actions: [{ type: 'ATTACK', value: 6 }, { type: 'APPLY_STATUS', status: 'VULNERABLE', value: 1, duration: 1 }] },
    'GREMLIN_MINION': { id: 'GREMLIN_MINION', name: 'Gremlin Minion', type: 'NORMAL', act: 1, maxHp: 15, goldReward: 5, image: './images/enemies/gremlin_minion.png', actions: [{ type: 'ATTACK', value: 4 }] },

    // Act 1 Elites
    'GREMLIN_NOB': { id: 'GREMLIN_NOB', name: 'Gremlin Nob', type: 'ELITE', act: 1, maxHp: 85, goldReward: 50, image: './images/enemies/gremlin_nob.png', actions: [{ type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 2 }, { type: 'ATTACK', value: 12 }] },
    'SENTRY': { id: 'SENTRY', name: 'Sentry', type: 'ELITE', act: 1, maxHp: 78, goldReward: 40, image: './images/enemies/sentry.png', actions: [{ type: 'MULTI_ATTACK', value: 9, hits: 2 }] },
    'GREMLIN_LEADER': { id: 'GREMLIN_LEADER', name: 'Gremlin Leader', type: 'ELITE', act: 1, maxHp: 140, goldReward: 60, image: './images/enemies/gremlin_leader.png', actions: [{ type: 'ATTACK', value: 8 }, { type: 'SUMMON', enemyId: 'GREMLIN_MINION' }] },

    // Slime Gang (for Slime Boss)
    'LARGE_SLIME': { id: 'LARGE_SLIME', name: 'Large Slime', type: 'NORMAL', act: 1, maxHp: 65, goldReward: 30, image: './images/enemies/large_slime.png', splitOnDeath: { count: 2, enemyId: 'MEDIUM_SLIME' }, actions: [{ type: 'ATTACK', value: 10 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 2, duration: 1 }] },
    'MEDIUM_SLIME': { id: 'MEDIUM_SLIME', name: 'Medium Slime', type: 'NORMAL', act: 1, maxHp: 28, goldReward: 10, image: './images/enemies/medium_slime.png', actions: [{ type: 'ATTACK', value: 7 }] },

    // Act 1 Bosses
    'SLIME_BOSS': { id: 'SLIME_BOSS', name: 'Slime Boss', type: 'BOSS', act: 1, maxHp: 140, goldReward: 100, image: './images/enemies/slime_boss.png', splitOnDeath: { count: 2, enemyId: 'LARGE_SLIME' }, actions: [{ type: 'ATTACK', value: 15 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 2, duration: 1 }] },
    'THE_GUARDIAN': { id: 'THE_GUARDIAN', name: 'The Guardian', type: 'BOSS', act: 1, maxHp: 240, goldReward: 100, image: './images/enemies/the_guardian.png', actions: [{ type: 'ATTACK', value: 20 }, { type: 'DEFEND', block: 15 }, { type: 'MULTI_ATTACK', value: 8, hits: 3 }] },

    // Act 2 Enemies
    'SNAKE_PLANT': { id: 'SNAKE_PLANT', name: 'Snake Plant', type: 'NORMAL', act: 2, maxHp: 75, goldReward: 25, image: './images/enemies/snake_plant.png', actions: [{ type: 'ATTACK', value: 7 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 1, duration: 2 }] },
    'SPHERE_GUARDIAN': { id: 'SPHERE_GUARDIAN', name: 'Sphere Guardian', type: 'NORMAL', act: 2, maxHp: 85, goldReward: 30, image: './images/enemies/sphere_guardian.png', actions: [{ type: 'ATTACK', value: 10 }, { type: 'DEFEND', block: 12 }] },
    'CHOSEN': { id: 'CHOSEN', name: 'Chosen', type: 'NORMAL', act: 2, maxHp: 95, goldReward: 35, image: './images/enemies/chosen.png', actions: [{ type: 'ATTACK', value: 18 }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 1 }] },
    'BYRD': { id: 'BYRD', name: 'Byrd', type: 'NORMAL', act: 2, maxHp: 65, goldReward: 28, image: './images/enemies/byrd.png', actions: [{ type: 'MULTI_ATTACK', value: 4, hits: 3 }, { type: 'APPLY_STATUS', status: 'VULNERABLE', value: 1, duration: 2 }] },
    'CENTURION': { id: 'CENTURION', name: 'Centurion', type: 'NORMAL', act: 2, maxHp: 76, goldReward: 32, image: './images/enemies/centurion.png', actions: [{ type: 'ATTACK', value: 12 }, { type: 'ATTACK_DEFEND', value: 8, block: 15 }] },

    // Act 2 Elites
    'GREMLIN_WIZARD': { id: 'GREMLIN_WIZARD', name: 'Gremlin Wizard', type: 'ELITE', act: 2, maxHp: 120, goldReward: 75, image: './images/enemies/gremlin_wizard.png', actions: [{ type: 'ATTACK', value: 25 }, { type: 'APPLY_STATUS', status: 'VULNERABLE', value: 2, duration: 2 }] },
    'BOOK_OF_STABBING': { id: 'BOOK_OF_STABBING', name: 'Book of Stabbing', type: 'ELITE', act: 2, maxHp: 160, goldReward: 80, image: './images/enemies/book_of_stabbing.png', actions: [{ type: 'MULTI_ATTACK', value: 6, hits: 4 }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 2 }] },
    'SLAVERS': { id: 'SLAVERS', name: 'Slavers', type: 'ELITE', act: 2, maxHp: 140, goldReward: 70, image: './images/enemies/slavers.png', actions: [{ type: 'ATTACK', value: 7 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 1, duration: 1 }, { type: 'APPLY_STATUS', status: 'VULNERABLE', value: 1, duration: 1 }] },

    // Act 2 Bosses
    'BRONZE_AUTOMATON': { id: 'BRONZE_AUTOMATON', name: 'Bronze Automaton', type: 'BOSS', act: 2, maxHp: 300, goldReward: 150, image: './images/enemies/bronze_automaton.png', actions: [{ type: 'ATTACK', value: 7 }, { type: 'MULTI_ATTACK', value: 9, hits: 2 }, { type: 'DEFEND', block: 20 }] },
    'COLLECTOR': { id: 'COLLECTOR', name: 'The Collector', type: 'BOSS', act: 2, maxHp: 280, goldReward: 150, image: './images/enemies/collector.png', actions: [{ type: 'ATTACK', value: 18 }, { type: 'SUMMON', enemyId: 'SPHERE_GUARDIAN' }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 3 }] },
    'CHAMP': { id: 'CHAMP', name: 'The Champ', type: 'BOSS', act: 2, maxHp: 350, goldReward: 150, image: './images/enemies/champ.png', actions: [{ type: 'ATTACK', value: 22 }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 2 }, { type: 'MULTI_ATTACK', value: 10, hits: 2 }] },

    // Act 3 Enemies
    'SPIKER': { id: 'SPIKER', name: 'Spiker', type: 'NORMAL', act: 3, maxHp: 110, goldReward: 40, image: './images/enemies/spiker.png', actions: [{ type: 'ATTACK', value: 15 }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 3 }] },
    'EXPLODER': { id: 'EXPLODER', name: 'Exploder', type: 'NORMAL', act: 3, maxHp: 30, goldReward: 35, image: './images/enemies/exploder.png', actions: [{ type: 'ATTACK', value: 30 }] },
    'REPULSOR': { id: 'REPULSOR', name: 'Repulsor', type: 'NORMAL', act: 3, maxHp: 85, goldReward: 38, image: './images/enemies/repulsor.png', actions: [{ type: 'ATTACK', value: 13 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 2, duration: 2 }] },
    'DARKLINGS': { id: 'DARKLINGS', name: 'Darklings', type: 'NORMAL', act: 3, maxHp: 48, goldReward: 42, image: './images/enemies/darklings.png', actions: [{ type: 'MULTI_ATTACK', value: 6, hits: 2 }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 1 }] },

    // Act 3 Elites
    'GIANT_HEAD': { id: 'GIANT_HEAD', name: 'Giant Head', type: 'ELITE', act: 3, maxHp: 500, goldReward: 100, image: './images/enemies/giant_head.png', actions: [{ type: 'ATTACK', value: 30 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 2, duration: 2 }, { type: 'APPLY_STATUS', status: 'VULNERABLE', value: 2, duration: 2 }] },
    'NEMESIS': { id: 'NEMESIS', name: 'Nemesis', type: 'ELITE', act: 3, maxHp: 200, goldReward: 90, image: './images/enemies/nemesis.png', actions: [{ type: 'MULTI_ATTACK', value: 7, hits: 3 }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 3 }] },
    'REPTOMANCER': { id: 'REPTOMANCER', name: 'Reptomancer', type: 'ELITE', act: 3, maxHp: 180, goldReward: 95, image: './images/enemies/reptomancer.png', actions: [{ type: 'ATTACK', value: 13 }, { type: 'SUMMON', enemyId: 'DARKLINGS' }, { type: 'MULTI_ATTACK', value: 16, hits: 2 }] },

    // Act 3 Bosses
    'AWAKENED_ONE': { id: 'AWAKENED_ONE', name: 'Awakened One', type: 'BOSS', act: 3, maxHp: 300, goldReward: 200, image: './images/enemies/awakened_one.png', actions: [{ type: 'ATTACK', value: 20 }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 2 }, { type: 'MULTI_ATTACK', value: 6, hits: 4 }] },
    'TIME_EATER': { id: 'TIME_EATER', name: 'Time Eater', type: 'BOSS', act: 3, maxHp: 450, goldReward: 200, image: './images/enemies/time_eater.png', actions: [{ type: 'ATTACK', value: 26 }, { type: 'APPLY_STATUS', status: 'WEAK', value: 2, duration: 2 }, { type: 'DEFEND', block: 30 }] },
    'DONU_DECA': { id: 'DONU_DECA', name: 'Donu & Deca', type: 'BOSS', act: 3, maxHp: 250, goldReward: 200, image: './images/enemies/donu_deca.png', actions: [{ type: 'ATTACK', value: 10 }, { type: 'MULTI_ATTACK', value: 8, hits: 3 }, { type: 'APPLY_STATUS_SELF', status: 'STRENGTH', value: 1 }] },
};

// --- RELIC DEFINITIONS ---
export const RELIC_DATA = {
    // Character-specific Relics
    'BURNING_BLOOD': { id: 'BURNING_BLOOD', name: 'Burning Blood', icon: '🩸', description: 'Vào cuối mỗi trận đấu, hồi 6 HP.' },
    'SNAKE_RING': { id: 'SNAKE_RING', name: 'Snake Ring', icon: '🐍', description: 'Khi bắt đầu mỗi trận đấu, rút thêm 2 lá bài.' },

    // Common Relics
    'VAJRA': { id: 'VAJRA', name: 'Vajra', icon: '⚡', description: 'Khi bắt đầu trận đấu, nhận 1 Strength.' },
    'ODDLY_SMOOTH_STONE': { id: 'ODDLY_SMOOTH_STONE', name: 'Oddly Smooth Stone', icon: '⚪', description: 'Khi bắt đầu trận đấu, nhận 1 Dexterity.' },
    'PEN_NIB': { id: 'PEN_NIB', name: 'Pen Nib', icon: '✒️', description: 'Cứ mỗi 10 lá Attack được chơi, lá Attack tiếp theo gây gấp đôi sát thương.', counter: 0 },
    'ORICHALCUM': { id: 'ORICHALCUM', name: 'Orichalcum', icon: '🔮', description: 'Nếu bạn kết thúc lượt mà không có Giáp, nhận 6 Giáp.' },
    'SHURIKEN': { id: 'SHURIKEN', name: 'Shuriken', icon: '⭐', description: 'Cứ mỗi 3 lá Attack được chơi trong một lượt, nhận 1 Strength.', counter: 0 },
    'KUNAI': { id: 'KUNAI', name: 'Kunai', icon: '🗡️', description: 'Cứ mỗi 3 lá Skill được chơi trong một lượt, nhận 1 Dexterity.', counter: 0 },
    'GINGER': { id: 'GINGER', name: 'Ginger', icon: '🌿', description: 'Bạn không thể bị Weak.' },
    'TURNIP': { id: 'TURNIP', name: 'Turnip', icon: '🌱', description: 'Bạn không thể bị Vulnerable.' },
    'ANCHOR': { id: 'ANCHOR', name: 'Anchor', icon: '⚓', description: 'Bắt đầu mỗi trận đấu với 10 Giáp.' },
    'BAG_OF_PREPARATION': { id: 'BAG_OF_PREPARATION', name: 'Bag of Preparation', icon: '🎒', description: 'Khi bắt đầu mỗi trận đấu, rút thêm 2 lá bài.' },
};

// --- ACT CONFIGURATION ---
export const ACT_CONFIG = {
    1: {
        name: 'Hầm Ngục Cổ Đại',
        description: 'Những tầng sâu đầu tiên của tháp bí ẩn.',
        theme: 'dungeon',
        background: './images/backgrounds/act1_bg.png',
        floors: 15,
        cardRewardTier: 'common',
        relicRewardTier: 'common'
    },
    2: {
        name: 'Thành Phố Cổ Đại',
        description: 'Tàn tích của một nền văn minh đã mất.',
        theme: 'city',
        background: './images/backgrounds/act2_bg.png',
        floors: 16,
        cardRewardTier: 'uncommon',
        relicRewardTier: 'uncommon'
    },
    3: {
        name: 'Đỉnh Tháp Vô Tận',
        description: 'Tầng cao nhất nơi ẩn chứa những bí mật cuối cùng.',
        theme: 'spire',
        background: './images/backgrounds/act3_bg.png',
        floors: 17,
        cardRewardTier: 'rare',
        relicRewardTier: 'rare'
    }
};

// --- MAP CONFIGURATION ---
export const MAP_CONFIG = {
    width: 900,
    height: 1000, // Base height, will be adjusted dynamically
    floors: 15, // Will be overridden by ACT_CONFIG
    nodesPerFloor: [3, 4],
    xPadding: 100,
    yPadding: 60,
    nodeRadius: 25,
    floorSpacing: 60,
    getHeightForFloors: (floors) => Math.max(1000, floors * 60 + 120), // Dynamic height calculation
};
