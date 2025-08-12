/**
 * @file combatManager.js
 * Dịch vụ này quản lý toàn bộ vòng đời của một trận chiến, bao gồm
 * lượt của người chơi, lượt của kẻ địch, hiệu ứng lá bài, cập nhật trạng thái, và phần thưởng.
 */

import { store } from '../store.js';
import { CARD_DATA, ENEMY_DATA, RELIC_DATA } from '../gameData.js';
import { getRandomInt, shuffleArray } from './utility.js';
import { soundManager } from './soundManager.js';
import { particleSystem } from './particleSystem.js';
import { screenShake } from './screenShake.js';
import { cardAnimations } from './cardAnimations.js';
// *** FINAL UPDATE: Import các hàm xử lý hiệu ứng đầu lượt ***
import { 
    handleCursesEndOfTurn, 
    handleCurseOnDraw, 
    handleCursesOnTurnStart,
    applyBlessingsOnCombatStart, 
    applyBlessingsOnTurnStart,
    applyGoldMultiplier, 
    addCurseToDeck 
} from './eventManager.js';

// --- Các hàm hỗ trợ nội bộ ---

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
        return { ...base, ...base.upgraded };
    }
    return base;
}


/**
 * Áp dụng một hiệu ứng cụ thể từ danh sách hiệu ứng của một lá bài.
 * @param {object} effect - Đối tượng hiệu ứng cần áp dụng.
 * @param {object} primaryTarget - Mục tiêu chính của lá bài.
 * @param {object} cardInstance - Instance của lá bài đang được chơi, có thể chứa các flag tạm thời.
 */
function applyEffect(effect, primaryTarget, cardInstance) {
    const cardData = getCardData(cardInstance);
    const targets = cardData.target === 'ALL' ? [...store.enemies] : (['APPLY_STATUS_SELF', 'BLOCK', 'DRAW', 'GAIN_ENERGY', 'DOUBLE_BLOCK', 'HEAL'].includes(effect.type) ? [store.player] : [primaryTarget]);

    switch (effect.type) {
        case 'DAMAGE':
        case 'DAMAGE_SCALING_STRENGTH':
        case 'DAMAGE_FROM_BLOCK':
            const hits = effect.hits || 1;
            for (let i = 0; i < hits; i++) {
                targets.forEach(t => {
                    if (!t || t === store.player) return;
                    
                    let damage = 0;
                    if (effect.type === 'DAMAGE_FROM_BLOCK') {
                        damage = store.player.block;
                    } else {
                        damage = calculateDamage(effect.value, store.player, t, effect.multiplier, cardInstance.isEmpowered);
                    }

                    if (damage <= 0) return;

                    // Tạo attack effect từ player đến enemy với delay nhỏ để đảm bảo DOM đã render
                    setTimeout(() => {
                        const playerElement = document.querySelector('.player-stats');
                        let enemyElement = document.querySelector(`[data-enemy-id="${t.uuid}"]`);
                        
                        // Backup: tìm enemy bằng cách khác nếu không tìm thấy
                        if (!enemyElement) {
                            const allEnemies = document.querySelectorAll('.enemy-display');
                            console.log('Found', allEnemies.length, 'enemy elements');
                            // Lấy enemy đầu tiên nếu chỉ có 1, hoặc tìm theo index
                            if (allEnemies.length > 0) {
                                const enemyIndex = store.enemies.findIndex(e => e.uuid === t.uuid);
                                enemyElement = allEnemies[enemyIndex] || allEnemies[0];
                            }
                        }
                        
                        console.log('Player element found:', !!playerElement);
                        console.log('Enemy element found:', !!enemyElement, 'for uuid:', t.uuid);
                        
                        if (playerElement && enemyElement) {
                            const playerRect = playerElement.getBoundingClientRect();
                            const enemyRect = enemyElement.getBoundingClientRect();
                            
                            const startX = playerRect.left + playerRect.width / 2;
                            const startY = playerRect.top + playerRect.height / 2;
                            const endX = enemyRect.left + enemyRect.width / 2;
                            const endY = enemyRect.top + enemyRect.height / 2;
                            
                            console.log('Creating attack effect:', { startX, startY, endX, endY, damage });
                            particleSystem.createAttackEffect(startX, startY, endX, endY, damage);
                        } else {
                            console.log('Could not find elements for attack effect');
                        }
                    }, 50);

                    const damageTaken = Math.max(0, damage - t.block);
                    t.block = Math.max(0, t.block - damage);
                    t.hp -= damageTaken;
                    
                    // Delay damage number để sync với particle effect - giảm delay
                    setTimeout(() => {
                        showEffectNumber(t, damage, 'damage');
                        soundManager.play('damage');
                    }, 200);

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
            
            // Add block impact animation
            const playerElement = document.querySelector('.player-stats');
            if (playerElement) {
                playerElement.classList.add('block-impact');
                setTimeout(() => playerElement.classList.remove('block-impact'), 400);
            }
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
            soundManager.play('statusApply');
            break;
            
        case 'ADD_CURSE_TO_DECK':
            addCurseToDeck(effect.curseId);
            break;
        
        case 'GAIN_ENERGY':
            store.player.energy += effect.value;
            soundManager.play('energyGain');
            
            // Add energy pulse animation
            const energyElement = document.querySelector('.energy-orb');
            if (energyElement) {
                cardAnimations.pulseEnergyOrb(energyElement);
            }
            break;
        
        case 'LOSE_HP':
            store.player.hp -= effect.value;
            showEffectNumber(store.player, effect.value, 'damage');
            soundManager.play('damage');
            break;
        
        case 'HEAL':
            const healAmount = Math.min(store.player.maxHp - store.player.hp, effect.value);
            if (healAmount > 0) {
                store.player.hp += healAmount;
                showEffectNumber(store.player, healAmount, 'heal');
                soundManager.play('heal');
            }
            break;

        case 'DISCARD_RANDOM':
            if (store.hand.length > 0) {
                const randomIndex = getRandomInt(0, store.hand.length - 1);
                store.discardPile.push(store.hand.splice(randomIndex, 1)[0]);
            }
            break;
        
        case 'DOUBLE_BLOCK':
            if (store.player.block > 0) {
                showEffectNumber(store.player, store.player.block, 'block');
                store.player.block *= 2;
            }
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
    if (!canPlay(cardInstance)) return;

    let finalCost = cardData.cost;
    if (store.hand.some(c => getCardData(c)?.id === 'DOUBT')) {
        finalCost++;
    }
    store.player.energy -= finalCost;
    
    const penNib = store.relics.find(r => r.id === 'PEN_NIB');
    if (penNib && cardData.type === 'Attack' && (penNib.counter + 1) % 10 === 0) {
        cardInstance.isEmpowered = true;
    }

    store.hand.splice(index, 1);
    cardData.effects.forEach(effect => applyEffect(effect, target, cardInstance));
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
 * @param {boolean} [isEmpowered=false] - Lá bài có được cường hóa bởi Pen Nib không.
 * @returns {number} Sát thương cuối cùng đã được tính toán.
 */
function calculateDamage(baseDamage, attacker, defender, strengthMultiplier = 1, isEmpowered = false) {
    const strength = (attacker.statuses.find(s => s.id === 'STRENGTH')?.amount || 0) * strengthMultiplier;
    let finalDamage = baseDamage + strength;

    if (defender.statuses.find(s => s.id === 'VULNERABLE')?.amount > 0) {
        finalDamage = Math.floor(finalDamage * 1.5);
    }
    if (attacker.statuses.find(s => s.id === 'WEAK')?.amount > 0) {
        finalDamage = Math.floor(finalDamage * 0.75);
    }
    if (isEmpowered) {
        finalDamage *= 2;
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
    const isPlayer = !store.enemies.includes(target);
    const element = isPlayer 
        ? document.querySelector('.player-stats')
        : document.querySelector(`[ref="enemy-${target.uuid}"]`);

    if (!element) return;
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = isPlayer ? rect.top + rect.height / 2 : rect.top;

    // Enhanced particle effects
    if (type === 'damage') {
        particleSystem.createDamageEffect(x, y, amount);
        if (amount >= 15) {
            screenShake.heavyShake();
            soundManager.playHeavyDamage();
        } else if (amount >= 10) {
            screenShake.lightShake();
        }
    } else if (type === 'heal') {
        particleSystem.createHealEffect(x, y);
    } else if (type === 'block') {
        particleSystem.createBlockEffect(x, y);
    }

    const newNumber = { 
        id: crypto.randomUUID(), 
        amount: Math.abs(amount), 
        type, 
        x, 
        y,
        isCritical: amount >= 20 // Mark as critical for special styling
    };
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
    
    applyBlessingsOnCombatStart();
    
    // Enhanced combat start effects
    soundManager.play('combatStart');
    screenShake.init(); // Initialize screen shake system
    
    startPlayerTurn();
}

/**
 * Bắt đầu lượt của người chơi, xử lý các hiệu ứng đầu lượt và rút bài.
 */
function startPlayerTurn() {
    store.turnState = 'PLAYER_TURN';
    store.player.energy = store.player.maxEnergy;
    store.player.block = 0;

    // Enhanced turn start effects
    soundManager.play('turnStart');
    soundManager.updateCombatTension(store.player.hp, store.player.maxHp);

    // *** FINAL UPDATE: Xử lý hiệu ứng đầu lượt ***
    handleCursesOnTurnStart();
    const extraDrawFromBlessings = applyBlessingsOnTurnStart();
    
    const nextTurnBlockStatus = store.player.statuses.find(s => s.id === 'NEXT_TURN_BLOCK');
    if (nextTurnBlockStatus) {
        store.player.block += nextTurnBlockStatus.amount;
        showEffectNumber(store.player, nextTurnBlockStatus.amount, 'block');
        store.player.statuses = store.player.statuses.filter(s => s.id !== 'NEXT_TURN_BLOCK');
    }
    
    updateStatuses(store.player, 'start');
    if (checkCombatOver()) return;

    let initialDraw = 5 + extraDrawFromBlessings;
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
    
    handleCursesEndOfTurn();
    
    const etherealCards = store.hand.filter(card => getCardData(card)?.ethereal);
    etherealCards.forEach(card => {
        const index = store.hand.findIndex(c => c.uuid === card.uuid);
        if (index > -1) {
            store.exhaustPile.push(store.hand.splice(index, 1)[0]);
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
    const defeatedEnemies = store.enemies.filter(e => e.hp <= 0);
    if (defeatedEnemies.length > 0) {
        const goldFromDefeated = defeatedEnemies.reduce((sum, e) => sum + (e.goldReward || 0), 0);
        if (goldFromDefeated > 0) {
            const finalGold = applyGoldMultiplier(goldFromDefeated);
            store.player.gold += finalGold;
        }
        store.enemies = store.enemies.filter(e => e.hp > 0);
    }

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
        
        if (store.combatType === 'ELITE' || store.combatType === 'BOSS') {
            generateRelicReward();
        }

        generateCardReward();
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
    if (!cardData || cardData.unplayable) return false;
    
    let finalCost = cardData.cost;
    if (store.hand.some(c => getCardData(c)?.id === 'DOUBT')) {
        finalCost++;
    }
    
    return store.player.energy >= finalCost && store.turnState === 'PLAYER_TURN';
}

/**
 * Bắt đầu quá trình chơi một lá bài từ trên tay.
 * @param {object} cardInstance - Lá bài được chơi.
 * @param {number} index - Vị trí của lá bài trên tay.
 */
export function playCard(cardInstance, index) {
    if (!canPlay(cardInstance)) return;
    
    // Enhanced card play effects
    soundManager.playCardSequence();
    
    const cardData = getCardData(cardInstance);
    if (cardData.target === 'SINGLE' && store.enemies.length > 1) {
        store.targeting = { active: true, card: cardInstance, cardIndex: index, x: 0, y: 0 };
    } else {
        const target = (cardData.target === 'SELF' || !store.enemies.length) ? store.player : store.enemies[0];
        
        // Add card play animation
        const cardElement = document.querySelector(`[data-card-uuid="${cardInstance.uuid}"]`);
        const targetElement = target === store.player 
            ? document.querySelector('.player-stats')
            : document.querySelector(`[ref="enemy-${target.uuid}"]`);
            
        if (cardElement && targetElement) {
            cardAnimations.playCardAnimation(cardElement, targetElement, () => {
                executeCard(cardInstance, index, target);
            });
        } else {
            executeCard(cardInstance, index, target);
        }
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
        
        handleCurseOnDraw(drawnCard);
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
            penNib.counter = (penNib.counter + 1) % 10;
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
        if (r.hasOwnProperty('counter')) {
            r.counter = 0;
        }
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
            if (store.player.hp <= 0) break;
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
 * Tạo ra các lựa chọn lá bài thưởng sau khi thắng trận, dựa trên độ hiếm.
 */
function generateCardReward() {
    let rewardPool = [];
    const combatType = store.combatType;

    if (combatType === 'BOSS') {
        rewardPool = Object.values(CARD_DATA).filter(c => c.rarity === 'Uncommon' || c.rarity === 'Rare');
    } else if (combatType === 'ELITE') {
        rewardPool = Object.values(CARD_DATA).filter(c => c.rarity === 'Common' || c.rarity === 'Uncommon');
    } else {
        rewardPool = Object.values(CARD_DATA).filter(c => c.rarity === 'Common');
    }
    
    rewardPool = rewardPool.filter(c => !['Basic', 'Special', 'Curse'].includes(c.rarity));

    store.cardRewardOptions = shuffleArray(rewardPool).slice(0, 3);
    
    if (store.relicReward) {
        store.gameState = 'RELIC_REWARD';
    } else {
        store.gameState = 'CARD_REWARD';
    }
}


/**
 * Tạo ra phần thưởng di vật sau khi thắng trận Tinh anh hoặc Trùm.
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
export function generateShopItems() {
    const cardPool = Object.values(CARD_DATA).filter(c => !['Basic', 'Special', 'Curse'].includes(c.rarity));
    store.shop.cards = shuffleArray(cardPool).slice(0, 5).map(card => {
        const price = 50 + getRandomInt(0, 25) + (card.rarity === 'Uncommon' ? 25 : 0) + (card.rarity === 'Rare' ? 75 : 0);
        return { card: { ...card, uuid: crypto.randomUUID(), isUpgraded: false }, price, sold: false };
    });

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
