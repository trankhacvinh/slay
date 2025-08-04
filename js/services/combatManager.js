/**
 * @file combatManager.js
 * Dịch vụ này quản lý toàn bộ vòng đời của một trận chiến, bao gồm
 * lượt của người chơi, lượt của kẻ địch, hiệu ứng lá bài, cập nhật trạng thái, và phần thưởng.
 */

import { store } from '../store.js';
import { CARD_DATA, ENEMY_DATA, RELIC_DATA } from '../gameData.js';
import { getRandomInt, shuffleArray } from './utility.js';
import { soundManager } from './soundManager.js';

// --- Các hàm hỗ trợ nội bộ ---

/**
 * Áp dụng một hiệu ứng cụ thể từ danh sách hiệu ứng của một lá bài.
 * @param {object} effect - Đối tượng hiệu ứng cần áp dụng.
 * @param {object} primaryTarget - Mục tiêu chính của lá bài.
 * @param {object} cardData - Dữ liệu của lá bài đang được chơi.
 */
function applyEffect(effect, primaryTarget, cardData) {
    const targets = cardData.target === 'ALL' ? [...store.enemies] : (effect.type === 'APPLY_STATUS_SELF' ? [store.player] : [primaryTarget]);

    switch (effect.type) {
        case 'DAMAGE':
            for (let i = 0; i < (effect.hits || 1); i++) {
                targets.forEach(t => {
                    if (!t || t === store.player) return;
                    let damage = calculateDamage(effect.value, store.player, t);
                    const penNib = store.relics.find(r => r.id === 'PEN_NIB');
                    if (penNib && penNib.counter === 9) { damage *= 2; }

                    const damageTaken = Math.max(0, damage - t.block);
                    t.block = Math.max(0, t.block - damage);
                    t.hp -= damageTaken;
                    
                    if (damage > 0) showEffectNumber(t, damage, 'damage');
                    soundManager.play('damage');

                    if (t.hp <= 0 && t.splitOnDeath) {
                        for (let j = 0; j < t.splitOnDeath.count; j++) {
                            spawnEnemy(t.splitOnDeath.enemyId);
                        }
                    }
                });
            }
            break;

        case 'BLOCK':
            const dexterity = store.player.statuses.find(s => s.id === 'DEXTERITY')?.amount || 0;
            const blockAmount = effect.value + dexterity;
            store.player.block += blockAmount;
            showEffectNumber(store.player, blockAmount, 'block');
            soundManager.play('block');
            break;

        case 'DRAW':
            drawCards(effect.value);
            break;

        case 'APPLY_STATUS':
            targets.forEach(t => {
                if (t && t !== store.player) {
                    applyStatus(t, effect.status, effect.value, effect.duration);
                }
            });
            break;

        case 'APPLY_STATUS_SELF':
            applyStatus(store.player, effect.status, effect.value, effect.duration, effect.temporary);
            break;
            
        case 'ADD_CURSE_TO_DECK':
            import('./eventManager.js').then(({ addCurseToDecK }) => {
                addCurseToDecK(effect.curseId);
            });
            break;
        
        case 'GAIN_ENERGY':
            store.player.energy += effect.value;
            break;
        
        case 'LOSE_HP':
            store.player.hp -= effect.value;
            showEffectNumber(store.player, effect.value, 'damage');
            soundManager.play('damage');
            break;

        case 'DISCARD_RANDOM':
            if (store.hand.length > 0) {
                const randomIndex = getRandomInt(0, store.hand.length - 1);
                store.discardPile.push(store.hand.splice(randomIndex, 1)[0]);
            }
            break;
        
        case 'PLAY_TOP_CARD':
            if (store.drawPile.length === 0 && store.discardPile.length > 0) {
                store.drawPile = shuffleArray(store.discardPile);
                store.discardPile = [];
            }
            if (store.drawPile.length > 0) {
                const topCardInstance = store.drawPile.pop();
                const topCardData = getCardData(topCardInstance);
                topCardData.effects.forEach(eff => applyEffect(eff, primaryTarget, topCardData));
                store.exhaustPile.push(topCardInstance);
            }
            break;
        
        case 'DOUBLE_BLOCK':
            if (store.player.block > 0) {
                showEffectNumber(store.player, store.player.block, 'block');
                store.player.block *= 2;
            }
            break;

        case 'DAMAGE_SCALING_STRENGTH':
            targets.forEach(t => {
                if (!t || t === store.player) return;
                let damage = calculateDamage(effect.value, store.player, t, effect.multiplier);
                const damageTaken = Math.max(0, damage - t.block);
                t.block = Math.max(0, t.block - damage);
                t.hp -= damageTaken;
                if (damage > 0) showEffectNumber(t, damage, 'damage');
                soundManager.play('damage');
            });
            break;
        
        case 'BLOCK_PER_NON_ATTACK':
            const nonAttackCount = store.hand.filter(c => getCardData(c).type !== 'Attack').length;
            const blockGained = nonAttackCount * effect.value;
            if (blockGained > 0) {
                store.player.block += blockGained;
                showEffectNumber(store.player, blockGained, 'block');
                soundManager.play('block');
            }
            break;

        case 'DAMAGE_FROM_BLOCK':
            targets.forEach(t => {
                if (!t || t === store.player) return;
                const damage = store.player.block;
                if (damage <= 0) return;
                const damageTaken = Math.max(0, damage - t.block);
                t.block = Math.max(0, t.block - damage);
                t.hp -= damageTaken;
                if (damage > 0) showEffectNumber(t, damage, 'damage');
                soundManager.play('damage');
            });
            break;
    }
}

/**
 * Thực thi các hiệu ứng của một lá bài sau khi đã xác định được mục tiêu.
 * @param {object} cardInstance - Lá bài được chơi.
 * @param {number} index - Vị trí của lá bài trong tay.
 * @param {object} target - Mục tiêu của lá bài.
 */
function executeCard(cardInstance, index, target) {
    const cardData = getCardData(cardInstance);
    if (store.player.energy < cardData.cost) return;

    store.player.energy -= cardData.cost;
    store.hand.splice(index, 1);
    cardData.effects.forEach(effect => applyEffect(effect, target, cardData));
    triggerRelicsOnPlay(cardData);

    if (cardData.exhaust) {
        store.exhaustPile.push(cardInstance);
    } else {
        store.discardPile.push(cardInstance);
    }

    checkCombatOver();
}

// --- Các hàm được export ra ngoài ---

/**
 * Lấy dữ liệu hiệu quả của một lá bài, có tính đến việc nó đã được nâng cấp hay chưa.
 * @param {object} cardInstance - Thực thể lá bài từ bộ bài hoặc trên tay.
 * @returns {object | null} Dữ liệu cơ bản hoặc đã nâng cấp của lá bài.
 */
export function getCardData(cardInstance) {
    if (!cardInstance || !cardInstance.id) return null;
    const base = CARD_DATA[cardInstance.id];
    if (!base) return null;

    if (cardInstance.isUpgraded && base.upgraded) {
        return { ...base, ...base.upgraded, name: base.name, type: base.type, target: base.target };
    }
    return base;
}

/**
 * Áp dụng một hiệu ứng trạng thái lên một mục tiêu.
 * @param {object} target - Thực thể mục tiêu (người chơi hoặc kẻ địch).
 * @param {string} statusId - ID của trạng thái (ví dụ: 'STRENGTH').
 * @param {number} amount - Lượng trạng thái cần áp dụng.
 * @param {number | null} duration - Số lượt hiệu lực của trạng thái.
 * @param {boolean} temporary - Trạng thái có bị xóa vào cuối lượt hay không.
 */
function applyStatus(target, statusId, amount, duration = null, temporary = false) {
    if (!target || !target.statuses) return;
    
    if (target === store.player) {
        if (statusId === 'WEAK' && store.relics.some(r => r.id === 'GINGER')) return;
        if (statusId === 'VULNERABLE' && store.relics.some(r => r.id === 'TURNIP')) return;
    }

    let existingStatus = target.statuses.find(s => s.id === statusId);
    if (existingStatus) {
        existingStatus.amount += amount;
        if (duration !== null) {
            existingStatus.duration = Math.max(existingStatus.duration || 0, duration);
        }
    } else {
        target.statuses.push({ id: statusId, amount, duration, temporary });
    }
    soundManager.play('button');
}

/**
 * Tính toán sát thương cuối cùng của một đòn tấn công, có xét đến các hiệu ứng.
 * @param {number} baseDamage - Sát thương cơ bản.
 * @param {object} attacker - Thực thể ra đòn.
 * @param {object} defender - Thực thể nhận đòn.
 * @param {number} [strengthMultiplier=1] - Hệ số nhân ảnh hưởng của Strength.
 * @returns {number} Sát thương cuối cùng đã được tính toán.
 */
function calculateDamage(baseDamage, attacker, defender, strengthMultiplier = 1) {
    const strength = (attacker.statuses.find(s => s.id === 'STRENGTH')?.amount || 0) * strengthMultiplier;
    let finalDamage = baseDamage + strength;

    if (defender.statuses.find(s => s.id === 'VULNERABLE')?.amount > 0) {
        finalDamage = Math.floor(finalDamage * 1.5);
    }
    if (attacker.statuses.find(s => s.id === 'WEAK')?.amount > 0) {
        finalDamage = Math.floor(finalDamage * 0.75);
    }
    return Math.max(0, finalDamage);
}

/**
 * Hiển thị một con số hiệu ứng (sát thương, hồi máu) bay lên trên màn hình.
 * @param {object} target - Thực thể mục tiêu (để xác định vị trí).
 * @param {number} amount - Con số cần hiển thị.
 * @param {'damage' | 'heal' | 'block'} type - Loại hiệu ứng.
 */
function showEffectNumber(target, amount, type) {
    const element = store.enemies.includes(target) ? document.querySelector(`[ref="enemy-${target.uuid}"]`) : document.querySelector('[ref="playerArea"]');
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const newNumber = { id: crypto.randomUUID(), amount: Math.abs(amount), type, x: rect.left + rect.width / 2, y: rect.top };
    store.ui.floatingNumbers.push(newNumber);
    setTimeout(() => {
        const index = store.ui.floatingNumbers.findIndex(n => n.id === newNumber.id);
        if (index > -1) store.ui.floatingNumbers.splice(index, 1);
    }, 1450);
}

/**
 * Tạo ra một thực thể kẻ địch từ dữ liệu mẫu.
 * @param {string} enemyId - ID của kẻ địch trong ENEMY_DATA.
 */
function spawnEnemy(enemyId) {
    const enemyTemplate = ENEMY_DATA[enemyId];
    if (!enemyTemplate) return;
    const newEnemy = { ...enemyTemplate, uuid: crypto.randomUUID(), hp: enemyTemplate.maxHp, block: 0, nextAction: null, statuses: [] };
    store.enemies.push(newEnemy);
    determineEnemyAction(newEnemy);
}

/**
 * Thiết lập trạng thái ban đầu cho một trận chiến mới.
 * @param {string} enemyId - ID của kẻ địch chính cần tạo.
 */
export function setupCombat(enemyId) {
    const enemyData = ENEMY_DATA[enemyId];
    store.gameState = 'COMBAT';
    store.enemies = [];
    store.hand = [];
    store.drawPile = shuffleArray([...store.deck]);
    store.discardPile = [];
    store.exhaustPile = [];
    
    resetRelicCounters();
    store.combatType = enemyData.type;
    spawnEnemy(enemyId);

    if (store.relics.some(r => r.id === 'VAJRA')) applyStatus(store.player, 'STRENGTH', 1);
    if (store.relics.some(r => r.id === 'ODDLY_SMOOTH_STONE')) applyStatus(store.player, 'DEXTERITY', 1);
    if (store.relics.some(r => r.id === 'ANCHOR')) store.player.block += 10;
    
    // Apply blessing effects
    import('./eventManager.js').then(({ applyBlessingsOnCombatStart }) => {
        applyBlessingsOnCombatStart();
    });

    startPlayerTurn();
}

/**
 * Bắt đầu lượt của người chơi, xử lý các hiệu ứng đầu lượt và rút bài.
 */
function startPlayerTurn() {
    store.turnState = 'PLAYER_TURN';
    store.player.energy = store.player.maxEnergy;
    store.player.block = 0;
    
    // Xử lý các trạng thái đầu lượt (ví dụ: Next Turn Block)
    const nextTurnBlockStatus = store.player.statuses.find(s => s.id === 'NEXT_TURN_BLOCK');
    if (nextTurnBlockStatus) {
        store.player.block += nextTurnBlockStatus.amount;
        showEffectNumber(store.player, nextTurnBlockStatus.amount, 'block');
        // Gỡ bỏ trạng thái sau khi đã áp dụng
        store.player.statuses = store.player.statuses.filter(s => s.id !== 'NEXT_TURN_BLOCK');
    }
    
    updateStatuses(store.player, 'start');
    if (checkCombatOver()) return;

    let initialDraw = 5;
    if (store.relics.some(r => r.id === 'BAG_OF_PREPARATION') || store.relics.some(r => r.id === 'SNAKE_RING')) {
        initialDraw += 2;
    }
    drawCards(initialDraw);
}

/**
 * Kết thúc lượt của người chơi, bỏ bài trên tay và bắt đầu lượt của kẻ địch.
 */
export function endPlayerTurn() {
    if (store.turnState !== 'PLAYER_TURN') return;
    soundManager.play('button');
    store.turnState = 'ENEMY_TURN';
    
    // Handle curse end of turn effects
    import('./eventManager.js').then(({ handleCursesEndOfTurn }) => {
        handleCursesEndOfTurn();
    });
    
    // Handle ethereal cards (like Clumsy curse)
    const etherealCards = store.hand.filter(card => {
        const cardData = getCardData(card);
        return cardData && cardData.ethereal;
    });
    etherealCards.forEach(card => {
        const index = store.hand.findIndex(c => c.uuid === card.uuid);
        if (index > -1) {
            store.hand.splice(index, 1);
            store.exhaustPile.push(card);
        }
    });
    
    store.discardPile.push(...store.hand);
    store.hand = [];
    updateStatuses(store.player, 'end');
    if (checkCombatOver()) return;
    const orichalcum = store.relics.find(r => r.id === 'ORICHALCUM');
    if (orichalcum && store.player.block === 0) {
        store.player.block += 6;
        soundManager.play('block');
        showEffectNumber(store.player, 6, 'block');
    }
    setTimeout(enemyTurn, 1000);
}

/**
 * Thực thi lượt của tất cả các kẻ địch.
 */
function enemyTurn() {
    (async () => {
        for (const enemy of [...store.enemies]) {
            if (enemy.hp <= 0) continue;
            updateStatuses(enemy, 'start');
            if (checkCombatOver()) return;
            enemy.block = 0;
            await executeEnemyAction(enemy);
            if (checkCombatOver()) return;
            updateStatuses(enemy, 'end');
            if (checkCombatOver()) return;
            await new Promise(res => setTimeout(res, 400));
        }
        store.enemies.forEach(determineEnemyAction);
        startPlayerTurn();
    })();
}

/**
 * Kiểm tra xem trận đấu đã kết thúc hay chưa (người chơi chết hoặc tất cả kẻ địch chết).
 * @returns {boolean} Trả về true nếu trận đấu kết thúc.
 */
function checkCombatOver() {
    const goldFromThisCheck = store.enemies.filter(e => e.hp <= 0).reduce((sum, e) => sum + (e.goldReward || 0), 0);
    if (goldFromThisCheck > 0) {
        // Apply gold multiplier from blessings
        import('./eventManager.js').then(({ applyGoldMultiplier }) => {
            const finalGold = applyGoldMultiplier(goldFromThisCheck);
            store.player.gold += finalGold;
        });
    }
    store.enemies = store.enemies.filter(e => e.hp > 0);
    if (store.player.hp <= 0) {
        store.gameState = 'GAME_OVER';
        soundManager.play('defeat');
        return true;
    }
    if (store.enemies.length === 0) {
        if (store.relics.some(r => r.id === 'BURNING_BLOOD')) {
            const healAmount = 6;
            store.player.hp = Math.min(store.player.maxHp, store.player.hp + healAmount);
            showEffectNumber(store.player, healAmount, 'heal');
            soundManager.play('heal');
        }
        
        if (store.combatType === 'ELITE') {
            generateRelicReward();
        }

        generateCardReward();
        store.gameState = 'CARD_REWARD';
        soundManager.play('victory');
        return true;
    }
    return false;
}

/**
 * Cập nhật các hiệu ứng trạng thái cho một thực thể, giảm thời gian hiệu lực hoặc áp dụng hiệu ứng.
 * @param {object} target - Thực thể cần cập nhật trạng thái.
 * @param {'start' | 'end'} phase - Giai đoạn của lượt (đầu lượt hoặc cuối lượt).
 */
function updateStatuses(target, phase) {
    const statusesToRemove = [];
    for (const status of target.statuses) {
        if (phase === 'start' && status.id === 'POISON') {
            const poisonDamage = status.amount;
            target.hp -= poisonDamage;
            showEffectNumber(target, poisonDamage, 'damage');
            soundManager.play('damage');
            status.amount--;
        }
        if (phase === 'end') {
            if (status.temporary) status.amount = 0;
            if (status.duration !== null && status.duration !== undefined) {
                status.duration--;
            }
        }
        if (status.amount <= 0 || (status.duration !== null && status.duration <= 0)) {
            statusesToRemove.push(status.id);
        }
    }
    if (statusesToRemove.length > 0) {
        target.statuses = target.statuses.filter(s => !statusesToRemove.includes(s.id));
    }
}

/**
 * Kiểm tra xem một lá bài có thể được chơi hay không.
 * @param {object} cardInstance - Lá bài cần kiểm tra.
 * @returns {boolean}
 */
export function canPlay(cardInstance) {
    const cardData = getCardData(cardInstance);
    if (!cardData) return false;
    
    // Kiểm tra curse cards
    if (cardData.curse && cardData.unplayable) return false;
    
    return store.player.energy >= cardData.cost && store.turnState === 'PLAYER_TURN';
}

/**
 * Bắt đầu quá trình chơi một lá bài từ trên tay.
 * @param {object} cardInstance - Lá bài được chơi.
 * @param {number} index - Vị trí của lá bài trên tay.
 */
export function playCard(cardInstance, index) {
    if (!canPlay(cardInstance)) return;
    soundManager.play('cardPlay');
    const cardData = getCardData(cardInstance);
    if (cardData.target === 'SINGLE' && store.enemies.length > 1) {
        store.targeting = { active: true, card: cardInstance, cardIndex: index, x: 0, y: 0 };
    } else {
        const target = (cardData.target === 'SELF' || !store.enemies.length) ? store.player : store.enemies[0];
        executeCard(cardInstance, index, target);
    }
}

/**
 * Hoàn thành việc chơi một lá bài đang chờ mục tiêu.
 * @param {object} enemyTarget - Kẻ địch được chọn làm mục tiêu.
 */
export function completeTargetedPlay(enemyTarget) {
    if (!store.targeting.active) return;
    const { card, cardIndex } = store.targeting;
    executeCard(card, cardIndex, enemyTarget);
    store.targeting.active = false;
}

/**
 * Rút một số lượng bài nhất định từ chồng bài rút.
 * @param {number} count - Số lượng bài cần rút.
 */
export function drawCards(count) {
    if (store.player.statuses.some(s => s.id === 'NO_DRAW')) return;
    for (let i = 0; i < count; i++) {
        if (store.drawPile.length === 0) {
            if (store.discardPile.length === 0) break;
            store.drawPile = shuffleArray(store.discardPile);
            store.discardPile = [];
        }
        const drawnCard = store.drawPile.pop();
        store.hand.push(drawnCard);
        
        // Handle curse on draw effects
        import('./eventManager.js').then(({ handleCurseOnDraw }) => {
            handleCurseOnDraw(drawnCard);
        });
    }
    soundManager.play('draw');
}

/**
 * Kích hoạt hiệu ứng của các di vật khi một lá bài được chơi.
 * @param {object} cardData - Dữ liệu của lá bài vừa được chơi.
 */
function triggerRelicsOnPlay(cardData) {
    if (cardData.type === 'Attack') {
        const penNib = store.relics.find(r => r.id === 'PEN_NIB');
        if (penNib) {
            penNib.counter = (penNib.counter + 1);
            if(penNib.counter >= 10) penNib.counter = 0;
        }
        const shuriken = store.relics.find(r => r.id === 'SHURIKEN');
        if (shuriken) {
            shuriken.counter++;
            if (shuriken.counter === 3) {
                applyStatus(store.player, 'STRENGTH', 1);
                shuriken.counter = 0;
            }
        }
    }
    if (cardData.type === 'Skill') {
        const kunai = store.relics.find(r => r.id === 'KUNAI');
        if (kunai) {
            kunai.counter++;
            if (kunai.counter === 3) {
                applyStatus(store.player, 'DEXTERITY', 1);
                kunai.counter = 0;
            }
        }
    }
}

/**
 * Đặt lại bộ đếm của các di vật khi bắt đầu trận đấu.
 */
function resetRelicCounters() {
    store.relics.forEach(r => {
        if (r.id === 'SHURIKEN' || r.id === 'KUNAI' || r.id === 'PEN_NIB') r.counter = 0;
    });
}

/**
 * Xác định hành động tiếp theo cho một kẻ địch.
 * @param {object} enemy - Kẻ địch cần xác định hành động.
 */
function determineEnemyAction(enemy) {
    const enemyData = ENEMY_DATA[enemy.id];
    if (!enemyData || !enemyData.actions) return;
    enemy.nextAction = enemyData.actions[getRandomInt(0, enemyData.actions.length - 1)];
}

/**
 * Thực thi hành động đã được chọn của một kẻ địch.
 * @param {object} enemy - Kẻ địch thực hiện hành động.
 */
async function executeEnemyAction(enemy) {
    const action = enemy.nextAction;
    if (!action) return;

    if (action.type === 'MULTI_ATTACK') {
        for (let i = 0; i < action.hits; i++) {
            const damage = calculateDamage(action.value, enemy, store.player);
            const damageTaken = Math.max(0, damage - store.player.block);
            store.player.block = Math.max(0, store.player.block - damage);
            store.player.hp -= damageTaken;
            if (damage > 0) showEffectNumber(store.player, damage, 'damage');
            soundManager.play('damage');
            await new Promise(res => setTimeout(res, 200));
        }
    }
    if (action.type === 'SUMMON') {
        spawnEnemy(action.enemyId);
    }
    if (action.type === 'ATTACK' || action.type === 'ATTACK_DEFEND') {
        const damage = calculateDamage(action.value, enemy, store.player);
        const damageTaken = Math.max(0, damage - store.player.block);
        store.player.block = Math.max(0, store.player.block - damage);
        store.player.hp -= damageTaken;
        if (damage > 0) showEffectNumber(store.player, damage, 'damage');
        soundManager.play('damage');
    }
    if (action.type === 'DEFEND' || action.type === 'ATTACK_DEFEND') {
        enemy.block += action.block || 0;
        soundManager.play('block');
    }
    if (action.type === 'APPLY_STATUS') {
        applyStatus(store.player, action.status, action.value, action.duration);
    }
    if (action.type === 'APPLY_STATUS_SELF') {
        applyStatus(enemy, action.status, action.value, action.duration);
    }
}

/**
 * Lấy một chuỗi văn bản mô tả ý định của kẻ địch.
 * @param {object} enemy - Kẻ địch.
 * @returns {string} Mô tả hành động sắp tới.
 */
export function getEnemyIntentText(enemy) {
    if (!enemy || !enemy.nextAction) return '...';
    const { type, value, block, status, hits, enemyId } = enemy.nextAction;
    switch (type) {
        case 'ATTACK': return `Tấn công ${calculateDamage(value, enemy, store.player)} sát thương.`;
        case 'DEFEND': return `Phòng thủ ${block} giáp.`;
        case 'ATTACK_DEFEND': return `Tấn công ${calculateDamage(value, enemy, store.player)} và nhận ${block} giáp.`;
        case 'APPLY_STATUS': return `Gây hiệu ứng.`;
        case 'APPLY_STATUS_SELF': return `Tự cường hóa.`;
        case 'MULTI_ATTACK': return `Tấn công ${calculateDamage(value, enemy, store.player)} x${hits} lần.`;
        case 'SUMMON': return `Triệu hồi ${ENEMY_DATA[enemyId].name}.`;
        default: return 'Hành động bí ẩn';
    }
}

/**
 * Tạo ra các lựa chọn lá bài thưởng sau khi thắng trận.
 */
function generateCardReward() {
    const rewardPool = Object.keys(CARD_DATA).filter(id => id !== 'STRIKE' && id !== 'DEFEND');
    store.cardRewardOptions = shuffleArray(rewardPool).slice(0, 3).map(id => CARD_DATA[id]);
}

/**
 * Tạo ra phần thưởng di vật sau khi thắng trận Tinh anh.
 */
function generateRelicReward() {
    const ownedRelicIds = store.relics.map(r => r.id);
    const rewardPool = Object.values(RELIC_DATA).filter(r => !ownedRelicIds.includes(r.id));
    if (rewardPool.length > 0) {
        store.relicReward = shuffleArray(rewardPool)[0];
    }
}

/**
 * Tạo ra các mặt hàng cho cửa hàng.
 */
function generateShopItems() {
    const cardPool = Object.keys(CARD_DATA);
    store.shop.cards = shuffleArray(cardPool).slice(0, 5).map(id => ({ card: { ...CARD_DATA[id], id, uuid: crypto.randomUUID(), isUpgraded: false }, price: 50 + getRandomInt(0, 25), sold: false }));
    const relicPool = Object.values(RELIC_DATA).filter(r => !store.relics.some(pr => pr.id === r.id));
    if (relicPool.length > 0) {
        store.shop.relic = { data: shuffleArray(relicPool)[0], price: 150 + getRandomInt(-10, 10), sold: false };
    } else {
        store.shop.relic = null;
    }
    store.shop.cardRemoval.used = false;
}

/**
 * Chuyển trạng thái game sang cửa hàng và tạo các mặt hàng.
 */
export function enterShop() {
    generateShopItems();
    store.gameState = 'SHOP';
}
