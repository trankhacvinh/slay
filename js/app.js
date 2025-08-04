/**
 * @file app.js
 * Điểm khởi đầu chính cho ứng dụng Vue.
 * File này chịu trách nhiệm khởi tạo Vue, import tất cả các dịch vụ cần thiết,
 * và cung cấp trạng thái reactive và các hành động (actions) cho template.
 */

const { createApp, computed, onMounted, ref } = Vue;

// Import store và tất cả các module hành động
import { store, resetStore } from './store.js';
import { CARD_DATA, RELIC_DATA, STATUS_INFO_DATA, MAP_CONFIG, CHARACTER_DATA } from './gameData.js';
import { deepCopy } from './services/utility.js';
import { soundManager } from './services/soundManager.js';
import * as persistence from './services/persistence.js';
import * as mapManager from './services/mapManager.js';
import * as combatManager from './services/combatManager.js';
import * as eventManager from './services/eventManager.js';

createApp({
    setup() {
        const mapContainer = ref(null);

        /** Khởi tạo một lượt chơi mới dựa trên nhân vật đã chọn. */
        function startGame() {
            if (!store.selectedCharacterId) return;
            soundManager.play('button');
            
            const charData = CHARACTER_DATA[store.selectedCharacterId];
            const selectedId = store.selectedCharacterId;
            resetStore();
            store.selectedCharacterId = selectedId;
            store.gameState = 'MAP';

            store.player.hp = charData.maxHp;
            store.player.maxHp = charData.maxHp;
            store.relics = [deepCopy(RELIC_DATA[charData.relicId])];
            store.deck = charData.deck.map(id => ({ ...CARD_DATA[id], id, uuid: crypto.randomUUID(), isUpgraded: false }));

            mapManager.generateBranchingMap();
            persistence.saveGame();
            
            setTimeout(() => centerMapOnCurrentNode(), 100);
        }

        /** Khởi tạo game khi tải trang, quyết định tải save hoặc bắt đầu mới. */
        function initGame() {
            if (persistence.loadGame()) {
                soundManager.enabled = store.ui.soundEnabled;
                soundManager.setVolume(store.ui.soundVolume);
                if (store.gameState === 'COMBAT') {
                    store.gameState = 'MAP';
                }
                setTimeout(() => centerMapOnCurrentNode(), 100);
            } else {
                store.gameState = 'CHARACTER_SELECT';
            }
        }

        /** Cuộn bản đồ để căn giữa vào node hiện tại của người chơi. */
        function centerMapOnCurrentNode() {
            if (!mapContainer.value) return;
            const currentNodeId = store.currentPath[store.currentPath.length - 1];
            const currentNode = store.map.flat().find(n => n.id === currentNodeId);
            if (!currentNode) return;
            const containerWidth = mapContainer.value.clientWidth;
            const containerHeight = mapContainer.value.clientHeight;
            const scrollLeft = Math.max(0, currentNode.x - containerWidth / 2);
            const scrollTop = Math.max(0, currentNode.y - containerHeight / 2);
            mapContainer.value.scrollTo({ left: scrollLeft, top: scrollTop, behavior: 'smooth' });
        }

        /** Mở cửa sổ xem một chồng bài cụ thể. */
        function viewPile(pileType) {
            soundManager.play('button');
            let cards = [];
            let title = '';
            switch (pileType) {
                case 'draw': cards = [...store.drawPile]; title = `Chồng Bài Rút (${cards.length})`; break;
                case 'discard': cards = [...store.discardPile]; title = `Chồng Bài Bỏ (${cards.length})`; break;
                case 'exhaust': cards = [...store.exhaustPile]; title = `Chồng Bài Loại Bỏ (${cards.length})`; break;
                case 'deck': cards = [...store.deck]; title = `Toàn Bộ Bài (${cards.length})`; break;
            }
            store.ui.pileViewer = { show: true, title, cards };
        }
        
        // Tập hợp tất cả các hành động mà template cần gọi
        const actions = {
            initGame,
            startGame,
            resetGame: () => { persistence.clearSaveData(); resetStore(); },
            ...persistence,
            ...mapManager,
            proceedToNextNode: () => {
                mapManager.proceedToNextNode();
                if (store.gameState === 'MAP') setTimeout(() => centerMapOnCurrentNode(), 100);
            },
            ...combatManager,
            targetEnemy: (enemy) => {
                 if (!store.targeting.active) return;
                 combatManager.completeTargetedPlay(enemy); 
            },
            updateTargetingCursor: (event) => {
                if (store.targeting.active) {
                    store.targeting.x = event.clientX;
                    store.targeting.y = event.clientY;
                }
            },
            toggleSound: () => {
                soundManager.toggle();
                store.ui.soundEnabled = soundManager.enabled;
                soundManager.play('button');
                persistence.saveGame();
            },
            updateVolume: (value) => {
                soundManager.setVolume(value);
                store.ui.soundVolume = value;
                persistence.saveGame();
            },
            viewPile,
            closePileViewer: () => store.ui.pileViewer.show = false,
            changeBackground: (bgUrl) => {
                store.ui.selectedBackground = bgUrl;
                persistence.saveGame();
            },
            getCurrentActBackground: () => {
                const actBackgrounds = {
                    1: './images/backgrounds/bg1.png',
                    2: './images/backgrounds/bg2.png', 
                    3: './images/backgrounds/bg3.png'
                };
                return actBackgrounds[store.currentAct] || './images/backgrounds/bg1.png';
            },
            getCardStyle: (index, totalCards) => {
                const rotationRange = 40;
                const rotation = (index - (totalCards - 1) / 2) * (rotationRange / totalCards);
                const translateY = Math.abs(index - (totalCards - 1) / 2) * 10;
                return { transform: `rotate(${rotation}deg) translateY(${translateY}px)`, zIndex: index };
            },
            showCardDetail: (card) => {
                store.ui.cardDetailViewer.card = card;
                store.ui.cardDetailViewer.show = true;
            },
            closeCardDetail: () => {
                store.ui.cardDetailViewer.show = false;
                store.ui.cardDetailViewer.card = null;
            },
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
                    store.gameState = 'SHOP';
                }
            },
            selectCardReward: (card) => {
                soundManager.play('button');
                const newCard = { ...CARD_DATA[card.id], id: card.id, uuid: crypto.randomUUID(), isUpgraded: false };
                store.deck.push(newCard);
                store.cardRewardOptions = [];
                if (store.relicReward) {
                    store.gameState = 'RELIC_REWARD';
                } else {
                    actions.proceedToNextNode();
                }
            },
            selectRelicReward: () => {
                if (store.relicReward) {
                    soundManager.play('button');
                    store.relics.push(deepCopy(store.relicReward));
                    store.relicReward = null;
                    actions.proceedToNextNode();
                }
            },
            getCharacterName: () => {
                if (!store.selectedCharacterId) return 'Chưa chọn';
                return CHARACTER_DATA[store.selectedCharacterId]?.name || 'Không rõ';
            },
            getCharacterDescription: () => {
                if (!store.selectedCharacterId) return '';
                return CHARACTER_DATA[store.selectedCharacterId]?.description || '';
            },
            getCharacterIcon: () => {
                if (!store.selectedCharacterId) return '❓';
                return store.selectedCharacterId === 'IRONCLAD' ? '⚔️' : '🗡️';
            },
            ...eventManager,
            // Event-specific actions
            eventUpgradeCard: (uuid) => {
                const card = store.deck.find(c => c.uuid === uuid);
                if (card && !card.isUpgraded && store.eventUpgradeCount > 0) {
                    card.isUpgraded = true;
                    store.eventUpgradeCount--;
                    soundManager.play('button');
                    if (store.eventUpgradeCount === 0) {
                        actions.proceedToNextNode();
                    }
                }
            },
            selectNPCCardReward: () => {
                if (store.npcCardReward) {
                    soundManager.play('button');
                    const newCard = {
                        ...store.npcCardReward,
                        uuid: crypto.randomUUID(),
                        isUpgraded: false
                    };
                    store.deck.push(newCard);
                    store.npcCardReward = null;
                    eventManager.endNPCEncounter();
                }
            },
            selectNPCRelicReward: () => {
                if (store.npcRelicReward) {
                    soundManager.play('button');
                    store.relics.push(deepCopy(store.npcRelicReward));
                    store.npcRelicReward = null;
                    eventManager.endNPCEncounter();
                }
            },
            npcRemoveCard: (uuid) => {
                const index = store.deck.findIndex(c => c.uuid === uuid);
                if (index > -1) {
                    soundManager.play('button');
                    store.deck.splice(index, 1);
                    eventManager.endNPCEncounter();
                }
            },
            npcUpgradeCard: (uuid) => {
                const card = store.deck.find(c => c.uuid === uuid);
                if (card && !card.isUpgraded) {
                    card.isUpgraded = true;
                    soundManager.play('button');
                    eventManager.endNPCEncounter();
                }
            },
            getCardData: (card) => {
                // Helper function to get card data including special cards
                return CARD_DATA[card.id] || eventManager.SPECIAL_CARD_DATA[card.id] || eventManager.CURSE_DATA[card.id] || card;
            },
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
            // Debug function to test blessing system
            testAddBlessing: () => {
                console.log('Adding test blessing...');
                if (!store.activeBlessings) store.activeBlessings = [];
                store.activeBlessings.push({
                    id: 'DIVINE_PROTECTION',
                    name: 'Phước Lành Thần Thánh',
                    icon: '🛡️',
                    description: 'Trong 3 trận tiếp theo, bắt đầu với 15 Giáp.',
                    duration: 3,
                    remainingDuration: 3,
                    effect: { type: 'START_COMBAT_BLOCK', amount: 15 }
                });
                console.log('Active blessings:', store.activeBlessings);
                persistence.saveGame();
            },
            // Debug function to test curse system
            testAddCurse: () => {
                console.log('Adding test curse...');
                const curseCard = {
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
                    uuid: crypto.randomUUID(),
                    isUpgraded: false,
                    endOfTurnEffect: { type: 'LOSE_HP', amount: 1 }
                };
                store.deck.push(curseCard);
                console.log('Deck with curse:', store.deck.filter(c => c.curse));
                persistence.saveGame();
            },
            // Quick test function for events
            quickTestEvent: () => {
                console.log('Starting test event...');
                eventManager.startEvent('CURSED_TOME');
            },
            // Quick test function for NPC
            quickTestNPC: () => {
                console.log('Starting test NPC...');
                eventManager.startNPCEncounter('MYSTERIOUS_MERCHANT');
            },
            // Act progression functions
            getCurrentActName: () => {
                const actConfig = { 1: { name: 'Hầm Ngục Cổ Đại' }, 2: { name: 'Thành Phố Cổ Đại' }, 3: { name: 'Đỉnh Tháp Vô Tận' } };
                return actConfig[store.currentAct]?.name || 'Act Không Xác Định';
            },
            getCurrentActDescription: () => {
                const actConfig = { 
                    1: { description: 'Những tầng sâu đầu tiên của tháp bí ẩn.' }, 
                    2: { description: 'Tàn tích của một nền văn minh đã mất.' }, 
                    3: { description: 'Tầng cao nhất nơi ẩn chứa những bí mật cuối cùng.' } 
                };
                return actConfig[store.currentAct]?.description || 'Mô tả không có sẵn';
            },
            getActConfig: () => {
                return { 1: { name: 'Hầm Ngục Cổ Đại' }, 2: { name: 'Thành Phố Cổ Đại' }, 3: { name: 'Đỉnh Tháp Vô Tận' } };
            },
            // Test curse effects
            testCurseEffects: () => {
                console.log('Testing curse effects...');
                // Add WRITHING curse to hand for testing
                const writhing = {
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
                    uuid: crypto.randomUUID(),
                    isUpgraded: false,
                    endOfTurnEffect: { type: 'LOSE_HP', amount: 1 }
                };
                store.hand.push(writhing);
                console.log('Added WRITHING to hand. Current hand:', store.hand);
                console.log('Current HP:', store.player.hp);
                
                // Manually trigger end of turn curse effects
                eventManager.handleCursesEndOfTurn();
                console.log('HP after curse effect:', store.player.hp);
            },
            // Test Act progression
            testActProgression: () => {
                console.log('Testing Act progression...');
                console.log('Current Act:', store.currentAct);
                
                // Simulate act completion
                mapManager.proceedToNextAct();
                console.log('Proceeded to Act:', store.currentAct);
            },
            // Test Act transition screen directly
            testActTransition: () => {
                console.log('Testing Act transition screen...');
                console.log('Current Act:', store.currentAct);
                console.log('Act Name:', actions.getCurrentActName());
                console.log('Act Description:', actions.getCurrentActDescription());
                
                store.gameState = 'ACT_TRANSITION';
                console.log('Game state set to:', store.gameState);
            },
            // Skip to specific Act
            skipToAct: (actNumber) => {
                console.log(`Skipping to Act ${actNumber}...`);
                store.currentAct = actNumber;
                mapManager.generateBranchingMap();
                store.gameState = 'MAP';
                console.log(`Now in Act ${store.currentAct}`);
                persistence.saveGame();
            },
            // Debug function to check store state
            debugStore: () => {
                console.log('=== STORE DEBUG ===');
                console.log('Game State:', store.gameState);
                console.log('Current Act:', store.currentAct);
                console.log('Act Name:', actions.getCurrentActName());
                console.log('Act Description:', actions.getCurrentActDescription());
                console.log('Player HP:', store.player.hp, '/', store.player.maxHp);
                console.log('Player Gold:', store.player.gold);
                console.log('Deck Size:', store.deck.length);
                console.log('=== END DEBUG ===');
            },
            // Force show Act transition with proper data
            forceActTransition: (actNumber = 2) => {
                console.log(`Forcing Act ${actNumber} transition...`);
                store.currentAct = actNumber;
                
                // Apply rewards first to show real data
                const oldHp = store.player.hp;
                const oldGold = store.player.gold;
                
                // Simulate rewards
                store.actRewards = {
                    heal: Math.floor(store.player.maxHp * 0.75) - (store.player.maxHp - store.player.hp),
                    gold: actNumber * 50,
                    upgradedCard: 'Strike',
                    removedCurse: store.deck.find(c => c.curse)?.name || null
                };
                
                store.gameState = 'ACT_TRANSITION';
                console.log('Transition forced with rewards:', store.actRewards);
                
                // Auto-hide after 10 seconds for testing
                setTimeout(() => {
                    if (store.gameState === 'ACT_TRANSITION') {
                        store.gameState = 'MAP';
                        console.log('Auto-hidden transition screen');
                    }
                }, 10000);
            },
            // Test rewards application
            testActRewards: () => {
                console.log('Testing Act rewards...');
                console.log('Before rewards:');
                console.log('HP:', store.player.hp, '/', store.player.maxHp);
                console.log('Gold:', store.player.gold);
                console.log('Deck size:', store.deck.length);
                
                // Apply rewards manually for testing
                mapManager.applyActProgressionRewards();
                
                console.log('After rewards:');
                console.log('HP:', store.player.hp, '/', store.player.maxHp);
                console.log('Gold:', store.player.gold);
                console.log('Rewards data:', store.actRewards);
            }
        };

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
                            lines.push({ key: `${node.id}-${targetNode.id}`, x1: node.x, y1: node.y, x2: targetNode.x, y2: targetNode.y, cleared: isPathActive, reachable: isReachable });
                        }
                    }
                }
            }
            return lines;
        });

        const mapHeight = computed(() => {
            if (!store.map || !Array.isArray(store.map)) return MAP_CONFIG.height;
            const floors = store.map.length;
            return MAP_CONFIG.getHeightForFloors ? MAP_CONFIG.getHeightForFloors(floors) : Math.max(MAP_CONFIG.height, floors * MAP_CONFIG.floorSpacing + MAP_CONFIG.yPadding * 2);
        });

        onMounted(() => {
            initGame();
        });

        return {
            store,
            actions,
            mapLines,
            mapHeight,
            mapContainer,
            statusInfo: STATUS_INFO_DATA,
            mapConfig: MAP_CONFIG,
            characters: CHARACTER_DATA,
            relics: RELIC_DATA,
        };
    }
}).mount('#app');
