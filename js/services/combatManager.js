/**
 * @file combatManager.js
 * This service manages the entire lifecycle of a combat encounter, including
 * player turns, enemy turns, card effects, status updates, and rewards.
 */

import { store } from '../store.js';
import { CARD_DATA, ENEMY_DATA, RELIC_DATA } from '../gameData.js';
import { getRandomInt, shuffleArray } from './utility.js';
import { soundManager } from './soundManager.js';

// --- Helper Functions ---

/**
 * Gets the effective card data, considering upgrades.
 * @param {object} cardInstance - The card instance from the deck/hand.
 * @returns {object} The base or upgraded card data.
 */
export function getCardData(cardInstance) {
    if (!cardInstance || !cardInstance.id) return null;
    const base = CARD_DATA[cardInstance.id];
    if (!base) return null;

    if (cardInstance.isUpgraded && base.upgraded) {
        // Combine base and upgraded properties, with upgraded ones taking precedence.
        return { ...base, ...base.upgraded, name: base.name, type: base.type, target: base.target };
    }
    return base;
}

/**
 * Applies a status effect to a target (player or enemy).
 * @param {object} target - The target entity.
 * @param {string} statusId - The ID of the status (e.g., 'STRENGTH').
 * @param {number} amount - The amount of the status to apply.
 * @param {boolean} temporary - If true, status is removed at end of turn.
 */
function applyStatus(target, statusId, amount, temporary = false) {
    if (!target || !target.statuses) return;

    let existingStatus = target.statuses.find(s => s.id === statusId);
    if (existingStatus) {
        existingStatus.amount += amount;
    } else {
        target.statuses.push({ id: statusId, amount, temporary });
    }
    soundManager.play('button'); // Generic sound for status apply
}

/**
 * Calculates the final damage of an attack.
 * @param {number} baseDamage - The base damage of the attack.
 * @param {object} attacker - The entity performing the attack.
 * @param {object} defender - The entity receiving the attack.
 * @returns {number} The calculated final damage.
 */
function calculateDamage(baseDamage, attacker, defender) {
    const strength = attacker.statuses.find(s => s.id === 'STRENGTH')?.amount || 0;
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
 * Shows a floating number effect on the screen for damage or healing.
 * @param {object} target - The target entity (for positioning).
 * @param {number} amount - The number to display.
 * @param {'damage' | 'heal' | 'block'} type - The type of effect.
 */
function showEffectNumber(target, amount, type) {
    const element = store.enemies.includes(target)
        ? document.querySelector(`[ref="enemy-${target.uuid}"]`)
        : document.querySelector('[ref="playerArea"]');
    
    if (!element) return;

    const rect = element.getBoundingClientRect();
    const newNumber = {
        id: crypto.randomUUID(),
        amount: Math.abs(amount),
        type: type,
        x: rect.left + rect.width / 2,
        y: rect.top,
    };
    store.ui.floatingNumbers.push(newNumber);
    setTimeout(() => {
        const index = store.ui.floatingNumbers.findIndex(n => n.id === newNumber.id);
        if (index > -1) {
            store.ui.floatingNumbers.splice(index, 1);
        }
    }, 1450);
}


// --- Combat Setup ---

/**
 * Creates an enemy instance from a template.
 * @param {string} enemyId - The ID of the enemy in ENEMY_DATA.
 */
function spawnEnemy(enemyId) {
    const enemyTemplate = ENEMY_DATA[enemyId];
    if (!enemyTemplate) return;

    const newEnemy = {
        ...enemyTemplate,
        uuid: crypto.randomUUID(),
        hp: enemyTemplate.maxHp,
        block: 0,
        nextAction: null,
        statuses: [],
    };
    store.enemies.push(newEnemy);
    determineEnemyAction(newEnemy);
}

/**
 * Sets up the initial state for a new combat encounter.
 * @param {string} enemyId - The ID of the primary enemy to spawn.
 */
export function setupCombat(enemyId) {
    store.gameState = 'COMBAT';
    store.enemies = [];
    store.hand = [];
    store.drawPile = shuffleArray([...store.deck]);
    store.discardPile = [];
    store.exhaustPile = [];
    
    resetRelicCounters();
    spawnEnemy(enemyId);

    // Apply start-of-combat relics
    if (store.relics.some(r => r.id === 'VAJRA')) applyStatus(store.player, 'STRENGTH', 1);
    if (store.relics.some(r => r.id === 'ODDLY_SMOOTH_STONE')) applyStatus(store.player, 'DEXTERITY', 1);

    startPlayerTurn();
}


// --- Turn Management ---

/**
 * Processes start-of-turn effects and draws cards for the player.
 */
function startPlayerTurn() {
    store.turnState = 'PLAYER_TURN';
    store.player.energy = store.player.maxEnergy;
    store.player.block = 0;
    
    // Process statuses that decay at start of turn
    updateStatuses(store.player, 'start');
    if (checkCombatOver()) return;

    drawCards(5);
}

/**
 * Ends the player's turn, discards their hand, and initiates the enemy turn.
 */
export function endPlayerTurn() {
    if (store.turnState !== 'PLAYER_TURN') return;
    soundManager.play('button');
    store.turnState = 'ENEMY_TURN';

    // Discard hand
    store.discardPile.push(...store.hand);
    store.hand = [];

    // Process end-of-turn effects for player
    updateStatuses(store.player, 'end');
    if (checkCombatOver()) return;

    // Trigger end-of-turn relics
    const orichalcum = store.relics.find(r => r.id === 'ORICHALCUM');
    if (orichalcum && store.player.block === 0) {
        store.player.block += 6;
        soundManager.play('block');
        showEffectNumber(store.player, 6, 'block');
    }

    // Start enemy turn after a short delay
    setTimeout(enemyTurn, 1000);
}

/**
 * Executes the actions for all enemies.
 */
function enemyTurn() {
    for (const enemy of [...store.enemies]) {
        if (enemy.hp <= 0) continue;

        // Process enemy statuses
        updateStatuses(enemy, 'start');
        if (checkCombatOver()) return;

        // Perform action
        enemy.block = 0;
        executeEnemyAction(enemy);
        if (checkCombatOver()) return;
    }

    // After all enemies have acted, prepare for the next player turn
    store.enemies.forEach(determineEnemyAction);
    startPlayerTurn();
}


// --- Core Game Loop & State Checks ---

/**
 * Checks if the combat is over (player dead or all enemies dead).
 * @returns {boolean} True if combat is over, false otherwise.
 */
function checkCombatOver() {
    const goldFromThisCheck = store.enemies
        .filter(e => e.hp <= 0)
        .reduce((sum, e) => sum + (e.goldReward || 0), 0);
    
    if (goldFromThisCheck > 0) {
        store.player.gold += goldFromThisCheck;
    }

    // Remove dead enemies
    store.enemies = store.enemies.filter(e => e.hp > 0);

    if (store.player.hp <= 0) {
        store.gameState = 'GAME_OVER';
        soundManager.play('defeat');
        return true;
    }

    if (store.enemies.length === 0) {
        // Combat won
        if (store.relics.some(r => r.id === 'BURNING_BLOOD')) {
            const healAmount = 6;
            store.player.hp = Math.min(store.player.maxHp, store.player.hp + healAmount);
            showEffectNumber(store.player, healAmount, 'heal');
            soundManager.play('heal');
        }
        generateCardReward();
        store.gameState = 'CARD_REWARD';
        soundManager.play('victory');
        return true;
    }
    return false;
}

/**
 * Updates status effects for a target, reducing duration or applying effects.
 * @param {object} target - The entity whose statuses to update.
 * @param {'start' | 'end'} phase - The phase of the turn.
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

        if (phase === 'end' && status.temporary) {
            status.amount = 0; // Will be cleaned up
        }
        
        if (status.amount <= 0) {
            statusesToRemove.push(status.id);
        }
    }
    
    // Remove depleted statuses
    target.statuses = target.statuses.filter(s => !statusesToRemove.includes(s.id));
}


// --- Card Logic ---

/**
 * Checks if a card can be played.
 * @param {object} cardInstance 
 * @returns {boolean}
 */
export function canPlay(cardInstance) {
    const cardData = getCardData(cardInstance);
    return cardData && store.player.energy >= cardData.cost && store.turnState === 'PLAYER_TURN';
}

/**
 * Initiates playing a card from the hand.
 * @param {object} cardInstance - The card to play.
 * @param {number} index - The index of the card in the hand.
 */
export function playCard(cardInstance, index) {
    if (!canPlay(cardInstance)) return;

    soundManager.play('cardPlay');
    const cardData = getCardData(cardInstance);

    if (cardData.target === 'SINGLE' && store.enemies.length > 1) {
        // Activate targeting mode
        store.targeting = { active: true, card: cardInstance, cardIndex: index, x: 0, y: 0 };
    } else {
        // Auto-select target and execute
        const target = (cardData.target === 'SELF' || !store.enemies.length) ? store.player : store.enemies[0];
        executeCard(cardInstance, index, target);
    }
}
/**
 * Completes a targeted card play by executing the card on the selected enemy.
 * @param {object} enemyTarget - The enemy that was targeted.
 */
export function completeTargetedPlay(enemyTarget) {
    if (!store.targeting.active) return;
    const { card, cardIndex } = store.targeting;
    executeCard(card, cardIndex, enemyTarget);
    store.targeting.active = false;
}

/**
 * Executes the effects of a card after a target is chosen.
 * @param {object} cardInstance 
 * @param {number} index 
 * @param {object} target 
 */
function executeCard(cardInstance, index, target) {
    const cardData = getCardData(cardInstance);
    if (store.player.energy < cardData.cost) return;

    // Pay cost and remove card from hand
    store.player.energy -= cardData.cost;
    store.hand.splice(index, 1);

    // Apply all effects
    cardData.effects.forEach(effect => applyEffect(effect, target, cardData));

    // Trigger relics
    triggerRelicsOnPlay(cardData);

    // Move card to discard or exhaust pile
    if (cardData.exhaust) {
        store.exhaustPile.push(cardInstance);
    } else {
        store.discardPile.push(cardInstance);
    }

    // Deactivate targeting mode
    store.targeting.active = false;
    checkCombatOver();
}

/**
 * Applies a single effect from a card's effect list.
 * @param {object} effect - The effect object.
 * @param {object} primaryTarget - The main target.
 * @param {object} cardData - The card's data.
 */
function applyEffect(effect, primaryTarget, cardData) {
    const targets = cardData.target === 'ALL' ? [...store.enemies] : [primaryTarget];

    switch (effect.type) {
        case 'DAMAGE':
            targets.forEach(t => {
                if (!t || t === store.player) return;
                let damage = calculateDamage(effect.value, store.player, t);
                
                const penNib = store.relics.find(r => r.id === 'PEN_NIB');
                if (penNib && penNib.counter === 9) {
                    damage *= 2;
                }

                const damageTaken = Math.max(0, damage - t.block);
                t.block = Math.max(0, t.block - damage);
                t.hp -= damageTaken;
                
                if (damage > 0) showEffectNumber(t, damage, 'damage');
                soundManager.play('damage');

                if (t.hp <= 0 && t.splitOnDeath) {
                    for (let i = 0; i < t.splitOnDeath.count; i++) {
                        spawnEnemy(t.splitOnDeath.enemyId);
                    }
                }
            });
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
                    applyStatus(t, effect.status, effect.value, effect.temporary);
                }
            });
            break;

        case 'APPLY_STATUS_SELF':
            applyStatus(store.player, effect.status, effect.value, effect.temporary);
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
                store.exhaustPile.push(topCardInstance); // Havoc exhausts the card
            }
            break;
    }
}

/**
 * Draws a specified number of cards from the draw pile.
 * @param {number} count - The number of cards to draw.
 */
export function drawCards(count) {
    if (store.player.statuses.some(s => s.id === 'NO_DRAW')) return;

    for (let i = 0; i < count; i++) {
        if (store.drawPile.length === 0) {
            if (store.discardPile.length === 0) break; // No cards left to draw
            store.drawPile = shuffleArray(store.discardPile);
            store.discardPile = [];
        }
        store.hand.push(store.drawPile.pop());
    }
    soundManager.play('draw');
}


// --- Relic Logic ---

function triggerRelicsOnPlay(cardData) {
    if (cardData.type === 'Attack') {
        const penNib = store.relics.find(r => r.id === 'PEN_NIB');
        if (penNib) {
            penNib.counter = (penNib.counter + 1);
            if(penNib.counter >= 10){
                penNib.counter = 0;
            }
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

function resetRelicCounters() {
    store.relics.forEach(r => {
        if (r.id === 'SHURIKEN' || r.id === 'KUNAI') r.counter = 0;
        if (r.id === 'PEN_NIB') r.counter = 0;
    });
}


// --- Enemy AI & Actions ---

/**
 * Determines the next action for an enemy based on its action patterns.
 * @param {object} enemy - The enemy entity.
 */
function determineEnemyAction(enemy) {
    const enemyData = ENEMY_DATA[enemy.id];
    if (!enemyData || !enemyData.actions) return;
    enemy.nextAction = enemyData.actions[getRandomInt(0, enemyData.actions.length - 1)];
}

/**
 * Executes an enemy's chosen action.
 * @param {object} enemy 
 */
function executeEnemyAction(enemy) {
    const action = enemy.nextAction;
    if (!action) return;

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
        applyStatus(store.player, action.status, action.value);
    }
    if (action.type === 'APPLY_STATUS_SELF') {
        applyStatus(enemy, action.status, action.value);
    }
}

/**
 * Gets a descriptive text for the enemy's intent.
 * @param {object} enemy 
 * @returns {string}
 */
export function getEnemyIntentText(enemy) {
    if (!enemy || !enemy.nextAction) return '...';
    const { type, value, block, status } = enemy.nextAction;
    switch (type) {
        case 'ATTACK': return `Tấn công ${calculateDamage(value, enemy, store.player)} sát thương.`;
        case 'DEFEND': return `Phòng thủ ${block} giáp.`;
        case 'ATTACK_DEFEND': return `Tấn công ${calculateDamage(value, enemy, store.player)} và nhận ${block} giáp.`;
        case 'APPLY_STATUS': return `Gây hiệu ứng.`;
        case 'APPLY_STATUS_SELF': return `Tự cường hóa.`;
        default: return 'Hành động bí ẩn';
    }
}


// --- Reward, Shop, Rest Logic ---

/**
 * Generates card reward options after winning a combat.
 */
function generateCardReward() {
    const rewardPool = Object.keys(CARD_DATA).filter(id => id !== 'STRIKE' && id !== 'DEFEND');
    store.cardRewardOptions = shuffleArray(rewardPool)
        .slice(0, 3)
        .map(id => CARD_DATA[id]);
}

/**
 * Generates items for the shop.
 */
function generateShopItems() {
    // Cards
    const cardPool = Object.keys(CARD_DATA);
    store.shop.cards = shuffleArray(cardPool).slice(0, 5).map(id => ({
        card: { ...CARD_DATA[id], id, uuid: crypto.randomUUID(), isUpgraded: false },
        price: 50 + getRandomInt(0, 25),
        sold: false,
    }));

    // Relic
    const relicPool = Object.values(RELIC_DATA).filter(r => !store.relics.some(pr => pr.id === r.id));
    if (relicPool.length > 0) {
        store.shop.relic = {
            data: shuffleArray(relicPool)[0],
            price: 150 + getRandomInt(-10, 10),
            sold: false,
        };
    } else {
        store.shop.relic = null;
    }

    // Services
    store.shop.cardRemoval.used = false;
}

/**
 * Enters the shop state and generates items.
 */
export function enterShop() {
    generateShopItems();
    store.gameState = 'SHOP';
}
