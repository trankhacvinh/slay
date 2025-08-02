/**
 * @file mapManager.js
 * Manages all logic related to the game map, including generation,
 * node connections, and player interaction with map nodes.
 */

import { store } from '../store.js';
import { MAP_CONFIG, ENEMY_DATA } from '../gameData.js';
import { getRandomInt, shuffleArray } from './utility.js';
import { setupCombat, enterShop } from './combatManager.js';
import { saveGame } from './persistence.js';

// --- Map Generation ---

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

export function generateBranchingMap() {
    let newMap = [];
    let nodeIdCounter = 0;
    const config = MAP_CONFIG;

    const actBosses = Object.keys(ENEMY_DATA).filter(id => ENEMY_DATA[id].type === 'BOSS' && ENEMY_DATA[id].act === store.currentAct);
    const actBossId = shuffleArray(actBosses)[0];

    for (let floor = 0; floor < config.floors; floor++) {
        const floorNodes = [];
        let numNodes, nodeTypes;

        if (floor === 0) {
            numNodes = 1;
            nodeTypes = ['START'];
        } else if (floor === config.floors - 1) {
            numNodes = 1;
            nodeTypes = [actBossId]; // Use the specific boss ID as the node type
        } else if (floor === Math.floor(config.floors * 0.4) || floor === config.floors - 2) { // Elite floors
            numNodes = getRandomInt(1, 2);
            nodeTypes = shuffleArray(['ELITE', 'SHOP', 'REST']).slice(0, numNodes);
        } else {
            numNodes = getRandomInt(config.nodesPerFloor[0], config.nodesPerFloor[1]);
            const allTypes = ['MONSTER', 'MONSTER', 'MONSTER', 'SHOP', 'REST', 'MYSTERY', 'MYSTERY'];
            nodeTypes = shuffleArray(allTypes).slice(0, numNodes);
        }

        const y = config.yPadding + floor * config.floorSpacing;
        const availableWidth = config.width - 2 * config.xPadding;
        const baseSpacing = numNodes > 1 ? availableWidth / (numNodes - 1) : 0;
        const startX = numNodes === 1 ? config.width / 2 : config.xPadding;

        for (let i = 0; i < numNodes; i++) {
            let x = startX + i * baseSpacing;
            if (numNodes > 1) x += getRandomInt(-20, 20);
            x = Math.max(config.xPadding, Math.min(config.width - config.xPadding, x));

            floorNodes.push({
                id: `node-${nodeIdCounter++}`,
                floor: floor,
                x: x,
                y: y,
                type: nodeTypes[i] || 'MONSTER',
                connections: [],
            });
        }
        newMap.push(floorNodes);
    }

    createSmartConnections(newMap);
    store.map = newMap;
    const startNode = store.map[0][0];
    store.currentPath = [startNode.id];
}

// --- Map Interaction ---

function findNodeById(nodeId) {
    for (const layer of store.map) {
        const found = layer.find(n => n.id === nodeId);
        if (found) return found;
    }
    return null;
}

function getEnemyForNodeType(type) {
    const enemyPool = Object.keys(ENEMY_DATA).filter(id => 
        ENEMY_DATA[id].type === type && ENEMY_DATA[id].act === store.currentAct
    );
    if (!enemyPool.length) return 'CULTIST'; // Fallback
    return shuffleArray(enemyPool)[0];
}

export function startEncounter(node) {
    if (!node || !isNodeReachable(node)) return;
    store.currentPath.push(node.id);

    switch (node.type) {
        case 'MONSTER':
        case 'ELITE':
        case 'BOSS':
            const enemyId = getEnemyForNodeType(node.type);
            setupCombat(enemyId);
            break;
        case 'REST':
            store.gameState = 'REST_SITE';
            break;
        case 'SHOP':
            enterShop();
            break;
        case 'MYSTERY':
            // Simple mystery event: 50% chance for a shop, 50% for a rest site
            if (Math.random() < 0.5) {
                enterShop();
            } else {
                store.gameState = 'REST_SITE';
            }
            break;
        case 'START':
            proceedToNextNode();
            break;
        default:
            console.warn(`Unknown node type: ${node.type}`);
            proceedToNextNode();
            break;
    }
    saveGame();
}

export function proceedToNextNode() {
    const currentNodeId = store.currentPath[store.currentPath.length - 1];
    const currentNode = findNodeById(currentNodeId);

    if (currentNode && currentNode.type === 'BOSS') {
        store.gameState = 'VICTORY';
    } else {
        store.gameState = 'MAP';
    }
    saveGame();
}

// --- Map UI Helpers ---

export function isCurrentNode(node) {
    if (!node || store.currentPath.length === 0) return false;
    return store.currentPath[store.currentPath.length - 1] === node.id;
}

export function isNodeCleared(node) {
    if (!node) return false;
    return store.currentPath.includes(node.id) && !isCurrentNode(node);
}

export function isNodeReachable(node) {
    if (!node) return false;
    if (store.currentPath.length === 0) return node.type === 'START';
    const currentNodeId = store.currentPath[store.currentPath.length - 1];
    const currentNode = findNodeById(currentNodeId);
    if (!currentNode) return node.type === 'START';
    return currentNode.connections && currentNode.connections.includes(node.id);
}

export function getNodeIcon(type) {
    const icons = {
        'START': '🏠',
        'MONSTER': '👹',
        'ELITE': '💀',
        'REST': '🔥',
        'BOSS': '👑',
        'SHOP': '💰',
        'MYSTERY': '❓'
    };
    return icons[type] || '?';
}
