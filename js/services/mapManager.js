/**
 * @file mapManager.js
 * Quản lý tất cả logic liên quan đến bản đồ game, bao gồm việc tạo,
 * kết nối các node, và tương tác của người chơi với các node trên bản đồ.
 */

import { store } from '../store.js';
import { MAP_CONFIG, ENEMY_DATA, ACT_CONFIG } from '../gameData.js';
import { getRandomInt, shuffleArray } from './utility.js';
import { setupCombat, enterShop } from './combatManager.js';
import { saveGame } from './persistence.js';

/**
 * Tạo các kết nối thông minh giữa các tầng để đảm bảo bản đồ có thể chơi được.
 * @param {Array<Array<object>>} map - Cấu trúc dữ liệu bản đồ.
 */
function createSmartConnections(map) {
    for (let floor = 0; floor < map.length - 1; floor++) {
        const currentFloor = map[floor];
        const nextFloor = map[floor + 1];
        for (const node of currentFloor) {
            const maxConnections = Math.min(3, nextFloor.length);
            const minConnections = Math.min(1, nextFloor.length);
            const numConnections = getRandomInt(minConnections, maxConnections);
            const nodesByDistance = [...nextFloor].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
            const connected = new Set();
            if (nodesByDistance.length > 0) {
                const closestNode = nodesByDistance[0];
                node.connections.push(closestNode.id);
                connected.add(closestNode.id);
            }
            while (node.connections.length < numConnections && connected.size < nextFloor.length) {
                const availableNodes = nodesByDistance.filter(n => !connected.has(n.id));
                if (availableNodes.length === 0) break;
                const randomNode = availableNodes[getRandomInt(0, Math.min(availableNodes.length - 1, 2))];
                node.connections.push(randomNode.id);
                connected.add(randomNode.id);
            }
        }
        for (const nextNode of nextFloor) {
            const isReachable = currentFloor.some(node => node.connections.includes(nextNode.id));
            if (!isReachable && currentFloor.length > 0) {
                const closestNode = currentFloor.reduce((closest, node) => (Math.abs(node.x - nextNode.x) < Math.abs(closest.x - nextNode.x) ? node : closest));
                closestNode.connections.push(nextNode.id);
            }
        }
    }
}

/**
 * Tạo toàn bộ bản đồ ngẫu nhiên cho một lượt chơi.
 */
export function generateBranchingMap() {
    let newMap = [];
    let nodeIdCounter = 0;
    const config = MAP_CONFIG;
    const actConfig = ACT_CONFIG[store.currentAct];
    const floors = actConfig ? actConfig.floors : config.floors;
    const actBosses = Object.keys(ENEMY_DATA).filter(id => ENEMY_DATA[id].type === 'BOSS' && ENEMY_DATA[id].act === store.currentAct);
    const actBossId = shuffleArray(actBosses)[0];

    // Calculate dynamic height for the map
    const mapHeight = config.getHeightForFloors ? config.getHeightForFloors(floors) : Math.max(config.height, floors * config.floorSpacing + config.yPadding * 2);
    console.log(`Generating map for Act ${store.currentAct}: ${floors} floors, height: ${mapHeight}`);

    for (let floor = 0; floor < floors; floor++) {
        const floorNodes = [];
        let numNodes, nodeTypes;
        if (floor === 0) {
            numNodes = 1; nodeTypes = ['START'];
        } else if (floor === floors - 1) {
            numNodes = 1; nodeTypes = [actBossId];
        } else if (floor === Math.floor(floors * 0.4) || floor === floors - 2) {
            numNodes = getRandomInt(1, 2); nodeTypes = shuffleArray(['ELITE', 'SHOP', 'REST']).slice(0, numNodes);
        } else {
            numNodes = getRandomInt(config.nodesPerFloor[0], config.nodesPerFloor[1]);
            const allTypes = ['MONSTER', 'MONSTER', 'MONSTER', 'SHOP', 'REST', 'MYSTERY', 'MYSTERY'];
            nodeTypes = shuffleArray(allTypes).slice(0, numNodes);
            console.log(`Floor ${floor}: Generated ${numNodes} nodes with types:`, nodeTypes);
        }
        const y = config.yPadding + floor * config.floorSpacing;
        const availableWidth = config.width - 2 * config.xPadding;
        const baseSpacing = numNodes > 1 ? availableWidth / (numNodes - 1) : 0;
        const startX = numNodes === 1 ? config.width / 2 : config.xPadding;
        for (let i = 0; i < numNodes; i++) {
            let x = startX + i * baseSpacing;
            if (numNodes > 1) x += getRandomInt(-20, 20);
            x = Math.max(config.xPadding, Math.min(config.width - config.xPadding, x));
            floorNodes.push({ id: `node-${nodeIdCounter++}`, floor, x, y, type: nodeTypes[i] || 'MONSTER', connections: [] });
        }
        newMap.push(floorNodes);
    }
    createSmartConnections(newMap);
    store.map = newMap;
    const startNode = store.map[0][0];
    store.currentPath = [startNode.id];
}

/**
 * Tìm một node trên bản đồ bằng ID của nó.
 * @param {string} nodeId - ID của node cần tìm.
 * @returns {object | null}
 */
function findNodeById(nodeId) {
    for (const layer of store.map) {
        const found = layer.find(n => n.id === nodeId);
        if (found) return found;
    }
    return null;
}

/**
 * Lấy một kẻ địch ngẫu nhiên dựa trên loại node và Tầng hiện tại.
 * @param {string} type - Loại node ('MONSTER', 'ELITE').
 * @returns {string} ID của một kẻ địch.
 */
function getEnemyForNodeType(type) {
    // Map node type to enemy type
    const enemyType = type === 'MONSTER' ? 'NORMAL' : type;
    
    const enemyPool = Object.keys(ENEMY_DATA).filter(id => 
        ENEMY_DATA[id].type === enemyType && ENEMY_DATA[id].act === store.currentAct
    );
    
    console.log(`Getting enemy for node type: ${type}, enemy type: ${enemyType}, act: ${store.currentAct}`);
    console.log(`Enemy pool:`, enemyPool);
    
    if (!enemyPool.length) {
        console.warn(`No enemies found for type ${enemyType} in act ${store.currentAct}, defaulting to CULTIST`);
        return 'CULTIST';
    }
    
    const selectedEnemy = shuffleArray(enemyPool)[0];
    console.log(`Selected enemy: ${selectedEnemy}`);
    return selectedEnemy;
}

/**
 * Bắt đầu một sự kiện khi người chơi click vào một node.
 * @param {object} node - Đối tượng node được click.
 */
export function startEncounter(node) {
    if (!node || !isNodeReachable(node)) return;
    store.currentPath.push(node.id);

    if (ENEMY_DATA[node.type]) {
        setupCombat(node.type);
    } else {
        switch (node.type) {
            case 'MONSTER':
            case 'ELITE':
                const enemyId = getEnemyForNodeType(node.type);
                setupCombat(enemyId);
                break;
            case 'REST': store.gameState = 'REST_SITE'; break;
            case 'SHOP': enterShop(); break;
            case 'MYSTERY':
                const mysteryRoll = Math.random();
                if (mysteryRoll < 0.4) {
                    // 40% chance for event
                    import('./eventManager.js').then(({ startRandomEvent }) => {
                        startRandomEvent();
                    });
                } else if (mysteryRoll < 0.7) {
                    // 30% chance for NPC
                    import('./eventManager.js').then(({ startRandomNPCEncounter }) => {
                        startRandomNPCEncounter();
                    });
                } else if (mysteryRoll < 0.85) {
                    // 15% chance for shop
                    enterShop();
                } else {
                    // 15% chance for rest
                    store.gameState = 'REST_SITE';
                }
                break;
            case 'START': proceedToNextNode(); break;
            default:
                console.warn(`Unknown node type: ${node.type}`);
                proceedToNextNode();
                break;
        }
    }
    saveGame();
}

/**
 * Chuyển sang trạng thái tiếp theo sau khi một sự kiện kết thúc.
 */
export function proceedToNextNode() {
    const currentNodeId = store.currentPath[store.currentPath.length - 1];
    const currentNode = findNodeById(currentNodeId);
    if (currentNode && ENEMY_DATA[currentNode.type]?.type === 'BOSS') {
        // Check if this is the final act
        if (store.currentAct >= 3) {
            store.gameState = 'VICTORY';
        } else {
            // Proceed to next act
            proceedToNextAct();
        }
    } else {
        store.gameState = 'MAP';
    }
    saveGame();
}

/**
 * Chuyển sang Act tiếp theo
 */
export function proceedToNextAct() {
    store.currentAct++;
    
    // Show act transition screen
    store.gameState = 'ACT_TRANSITION';
    
    // Apply act progression rewards
    applyActProgressionRewards();
    
    // Generate new map for next act
    setTimeout(() => {
        generateBranchingMap();
        store.gameState = 'MAP';
        saveGame();
    }, 3000);
}

/**
 * Áp dụng phần thưởng khi chuyển Act
 */
function applyActProgressionRewards() {
    console.log('=== APPLYING ACT REWARDS ===');
    
    // Store rewards info for display
    if (!store.actRewards) store.actRewards = {};
    
    // Heal player
    const oldHp = store.player.hp;
    const healAmount = Math.floor(store.player.maxHp * 0.75);
    store.player.hp = Math.min(store.player.maxHp, store.player.hp + healAmount);
    const actualHeal = store.player.hp - oldHp;
    store.actRewards.heal = actualHeal;
    console.log(`Healed ${actualHeal} HP (${oldHp} → ${store.player.hp})`);

    // Give gold bonus
    const goldBonus = store.currentAct * 50;
    store.player.gold += goldBonus;
    store.actRewards.gold = goldBonus;
    console.log(`Gained ${goldBonus} gold`);

    // Upgrade a random card
    const upgradableCards = store.deck.filter(card => !card.isUpgraded);
    if (upgradableCards.length > 0) {
        const randomCard = shuffleArray(upgradableCards)[0];
        randomCard.isUpgraded = true;
        store.actRewards.upgradedCard = randomCard.name || randomCard.id;
        console.log(`Upgraded card: ${store.actRewards.upgradedCard}`);
    } else {
        store.actRewards.upgradedCard = null;
        console.log('No cards available to upgrade');
    }

    // Remove a curse if any
    const curses = store.deck.filter(card => card.curse);
    if (curses.length > 0) {
        const randomCurse = shuffleArray(curses)[0];
        const index = store.deck.findIndex(card => card.uuid === randomCurse.uuid);
        if (index > -1) {
            store.deck.splice(index, 1);
            store.actRewards.removedCurse = randomCurse.name || randomCurse.id;
            console.log(`Removed curse: ${store.actRewards.removedCurse}`);
        }
    } else {
        store.actRewards.removedCurse = null;
        console.log('No curses to remove');
    }
    
    console.log('Act rewards applied:', store.actRewards);
    console.log('=== REWARDS APPLICATION COMPLETE ===');
}

/**
 * Kiểm tra xem một node có phải là vị trí hiện tại của người chơi không.
 * @param {object} node - Node cần kiểm tra.
 * @returns {boolean}
 */
export function isCurrentNode(node) {
    if (!node || store.currentPath.length === 0) return false;
    return store.currentPath[store.currentPath.length - 1] === node.id;
}

/**
 * Kiểm tra xem một node đã được đi qua hay chưa.
 * @param {object} node - Node cần kiểm tra.
 * @returns {boolean}
 */
export function isNodeCleared(node) {
    if (!node) return false;
    return store.currentPath.includes(node.id) && !isCurrentNode(node);
}

/**
 * Kiểm tra xem một node có thể được đi tới từ vị trí hiện tại không.
 * @param {object} node - Node cần kiểm tra.
 * @returns {boolean}
 */
export function isNodeReachable(node) {
    if (!node) return false;
    if (store.currentPath.length === 0) return node.type === 'START';
    const currentNodeId = store.currentPath[store.currentPath.length - 1];
    const currentNode = findNodeById(currentNodeId);
    if (!currentNode) return node.type === 'START';
    return currentNode.connections && currentNode.connections.includes(node.id);
}

/**
 * Lấy icon hiển thị cho một loại node.
 * @param {string} type - Loại node.
 * @returns {string} Icon tương ứng.
 */
export function getNodeIcon(type) {
    if (ENEMY_DATA[type]?.type === 'BOSS') return '👑';
    const icons = { 'START': '🏠', 'MONSTER': '👹', 'ELITE': '💀', 'REST': '🔥', 'SHOP': '💰', 'MYSTERY': '❓' };
    return icons[type] || '?';
}
