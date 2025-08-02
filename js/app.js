/**
 * @file app.js
 * Main entry point for the Vue application.
 * This file is responsible for initializing the Vue app, importing all necessary services,
 * and providing the reactive state and actions to the template.
 */

const { createApp, computed, onMounted, ref } = Vue;

// Import reactive store and all action modules
import { store, resetStore } from './store.js';
import { CARD_DATA, RELIC_DATA, STATUS_INFO_DATA, MAP_CONFIG } from './gameData.js';
import { deepCopy } from './services/utility.js';
import { soundManager } from './services/soundManager.js';
import * as persistence from './services/persistence.js';
import * as mapManager from './services/mapManager.js';
import * as combatManager from './services/combatManager.js';

createApp({
    setup() {
        const mapContainer = ref(null); // To get a reference to the map container element

        // --- GAME INITIALIZATION ---
        function newGame() {
            soundManager.play('button');
            resetStore(); // Reset the store to its initial state
            
            // Setup initial player state
            store.relics = [deepCopy(RELIC_DATA.BURNING_BLOOD)];
            store.deck = [
                ...Array(4).fill('STRIKE'), 
                ...Array(4).fill('DEFEND'), 
                'BASH', 
                'FLEX'
            ].map(id => ({ ...CARD_DATA[id], id, uuid: crypto.randomUUID(), isUpgraded: false }));

            mapManager.generateBranchingMap();
            persistence.saveGame();
            
            // Center map after it's rendered
            setTimeout(() => centerMapOnCurrentNode(), 100);
        }

        function initGame() {
            if (persistence.loadGame()) {
                // Game loaded successfully, update sound manager state
                soundManager.enabled = store.ui.soundEnabled;
                soundManager.setVolume(store.ui.soundVolume);
                
                // BUG FIX: Safety check. If the game somehow loads into a combat state,
                // force it back to the map to prevent a soft-lock.
                if (store.gameState === 'COMBAT') {
                    console.warn('Loaded a combat state. Resetting to MAP to prevent soft-lock.');
                    store.gameState = 'MAP';
                }

                 setTimeout(() => centerMapOnCurrentNode(), 100);
            } else {
                // No save data, start a new game
                newGame();
            }
        }

        // --- UI ACTIONS ---
        function centerMapOnCurrentNode() {
            if (!mapContainer.value) return;

            const currentNodeId = store.currentPath[store.currentPath.length - 1];
            const currentNode = store.map.flat().find(n => n.id === currentNodeId);
            if (!currentNode) return;

            const containerWidth = mapContainer.value.clientWidth;
            const containerHeight = mapContainer.value.clientHeight;
            const scrollLeft = Math.max(0, currentNode.x - containerWidth / 2);
            const scrollTop = Math.max(0, currentNode.y - containerHeight / 2);

            mapContainer.value.scrollTo({
                left: scrollLeft,
                top: scrollTop,
                behavior: 'smooth'
            });
        }

        function viewPile(pileType) {
            soundManager.play('button');
            let cards = [];
            let title = '';

            switch (pileType) {
                case 'draw':
                    cards = [...store.drawPile];
                    title = `Chồng Bài Rút (${cards.length})`;
                    break;
                case 'discard':
                    cards = [...store.discardPile];
                    title = `Chồng Bài Bỏ (${cards.length})`;
                    break;
                case 'exhaust':
                    cards = [...store.exhaustPile];
                    title = `Chồng Bài Loại Bỏ (${cards.length})`;
                    break;
                case 'deck':
                    cards = [...store.deck];
                    title = `Toàn Bộ Bài (${cards.length})`;
                    break;
            }
            store.ui.pileViewer = { show: true, title, cards };
        }
        
        // --- COMBINED ACTIONS OBJECT ---
        // This object aggregates all functions that the template needs to call.
        const actions = {
            // Game Flow
            initGame,
            newGame,
            resetGame: () => {
                persistence.clearSaveData();
                newGame();
            },
            
            // Persistence
            ...persistence,

            // Map
            ...mapManager,
            proceedToNextNode: () => {
                mapManager.proceedToNextNode();
                if (store.gameState === 'MAP') {
                    setTimeout(() => centerMapOnCurrentNode(), 100);
                }
            },

            // Combat - We now spread the combatManager and add a clean targetEnemy
            ...combatManager,
            targetEnemy: (enemy) => {
                 if (!store.targeting.active) return;
                 // Call the dedicated function in combatManager to handle the targeted play
                 combatManager.completeTargetedPlay(enemy); 
            },
            updateTargetingCursor: (event) => {
                if (store.targeting.active) {
                    store.targeting.x = event.clientX;
                    store.targeting.y = event.clientY;
                }
            },

            // UI & Sound
            toggleSound: () => {
                soundManager.toggle();
                store.ui.soundEnabled = soundManager.enabled;
                soundManager.play('button');
            },
            updateVolume: (value) => {
                soundManager.setVolume(value);
                store.ui.soundVolume = value;
            },
            viewPile,
            closePileViewer: () => store.ui.pileViewer.show = false,
            changeBackground: (bgUrl) => {
                store.ui.selectedBackground = bgUrl;
                persistence.saveGame();
            },
            // Get card style for fanning effect
            getCardStyle: (index, totalCards) => {
                const rotationRange = 40; // Max rotation in degrees
                const rotation = (index - (totalCards - 1) / 2) * (rotationRange / totalCards);
                const translateY = Math.abs(index - (totalCards - 1) / 2) * 10;
                return {
                    transform: `rotate(${rotation}deg) translateY(${translateY}px)`,
                    zIndex: index
                };
            },
            // Card Detail Viewer Actions
            showCardDetail: (card) => {
                store.ui.cardDetailViewer.card = card;
                store.ui.cardDetailViewer.show = true;
            },
            closeCardDetail: () => {
                store.ui.cardDetailViewer.show = false;
                store.ui.cardDetailViewer.card = null;
            },
            // Rest Site
            restOption: (option) => {
                soundManager.play('button');
                if (option === 'HEAL') {
                    const healAmount = Math.floor(store.player.maxHp * 0.3);
                    store.player.hp = Math.min(store.player.maxHp, store.player.hp + healAmount);
                    soundManager.play('heal');
                    actions.proceedToNextNode();
                } else if (option === 'SMITH') {
                    store.gameState = 'UPGRADE_CARD';
                }
            },
            upgradeCard: (uuid) => {
                const card = store.deck.find(c => c.uuid === uuid);
                if (card && !card.isUpgraded) {
                    card.isUpgraded = true;
                    soundManager.play('button');
                    actions.proceedToNextNode();
                }
            },
            finishResting: () => actions.proceedToNextNode(),

            // Shop
            buyCard: (item, index) => {
                if (store.player.gold >= item.price && !item.sold) {
                    soundManager.play('button');
                    store.player.gold -= item.price;
                    store.deck.push(item.card);
                    store.shop.cards[index].sold = true;
                }
            },
            buyRelic: () => {
                const relicItem = store.shop.relic;
                if (relicItem && store.player.gold >= relicItem.price && !relicItem.sold) {
                    soundManager.play('button');
                    store.player.gold -= relicItem.price;
                    store.relics.push(deepCopy(relicItem.data));
                    relicItem.sold = true;
                }
            },
            purchaseRemoveCardService: () => {
                if (store.player.gold >= store.shop.cardRemoval.price && !store.shop.cardRemoval.used) {
                    soundManager.play('button');
                    store.player.gold -= store.shop.cardRemoval.price;
                    store.shop.cardRemoval.used = true;
                    store.gameState = 'REMOVE_CARD';
                }
            },
            removeCard: (uuid) => {
                const index = store.deck.findIndex(c => c.uuid === uuid);
                if (index > -1) {
                    soundManager.play('button');
                    store.deck.splice(index, 1);
                    store.gameState = 'SHOP'; // Return to shop
                }
            },
            
            // Card Rewards
            selectCardReward: (card) => {
                soundManager.play('button');
                const newCard = { ...CARD_DATA[card.id], id: card.id, uuid: crypto.randomUUID(), isUpgraded: false };
                store.deck.push(newCard);
                store.cardRewardOptions = [];
                // Check if there is a relic reward waiting
                if (store.relicReward) {
                    store.gameState = 'RELIC_REWARD';
                } else {
                    actions.proceedToNextNode();
                }
            },

            // Relic Rewards
            selectRelicReward: () => {
                if (store.relicReward) {
                    soundManager.play('button');
                    store.relics.push(deepCopy(store.relicReward));
                    store.relicReward = null;
                    actions.proceedToNextNode();
                }
            }
        };

        // --- COMPUTED PROPERTIES ---
        const mapLines = computed(() => {
            const lines = [];
            if (!store.map || !Array.isArray(store.map)) return [];

            for (let floor = 0; floor < store.map.length - 1; floor++) {
                const currentFloor = store.map[floor];
                const nextFloor = store.map[floor + 1];

                for (const node of currentFloor) {
                    for (const connectionId of node.connections) {
                        const targetNode = nextFloor.find(n => n.id === connectionId);
                        if (targetNode) {
                            const isPathActive = store.currentPath.includes(node.id) && store.currentPath.includes(targetNode.id);
                            const isReachable = mapManager.isNodeReachable(targetNode);
                            lines.push({
                                key: `${node.id}-${targetNode.id}`,
                                x1: node.x, y1: node.y,
                                x2: targetNode.x, y2: targetNode.y,
                                cleared: isPathActive,
                                reachable: isReachable,
                            });
                        }
                    }
                }
            }
            return lines;
        });

        // --- LIFECYCLE HOOKS ---
        onMounted(() => {
            initGame();
        });

        // --- RETURN TO TEMPLATE ---
        return {
            store,
            actions,
            mapLines,
            mapContainer,
            statusInfo: STATUS_INFO_DATA,
            mapConfig: MAP_CONFIG,
        };
    }
}).mount('#app');
