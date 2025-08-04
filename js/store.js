/**
 * @file store.js
 * Quản lý trạng thái tập trung cho ứng dụng.
 * Sử dụng hệ thống reactive của Vue để tạo ra một nguồn chân lý duy nhất cho tất cả dữ liệu động của game.
 */

const { reactive } = Vue;

/**
 * Cung cấp một đối tượng trạng thái ban đầu, sạch sẽ.
 * Hữu ích khi bắt đầu một game mới hoặc reset trạng thái.
 * @returns {object} Trạng thái ban đầu của game.
 */
function getInitialState() {
    return {
        // Trạng thái luồng game chính
        gameState: 'CHARACTER_SELECT', // Bắt đầu ở màn hình chọn nhân vật
        turnState: 'PLAYER_TURN',
        currentAct: 1,
        selectedCharacterId: null,

        // Dữ liệu người chơi
        player: {
            hp: 0,
            maxHp: 0,
            block: 0,
            energy: 3,
            maxEnergy: 3,
            statuses: [],
            gold: 99,
        },
        deck: [],
        relics: [],

        // Dữ liệu trong trận chiến
        enemies: [],
        drawPile: [],
        hand: [],
        discardPile: [],
        exhaustPile: [],
        combatType: 'NORMAL', // Loại trận đấu: NORMAL, ELITE, BOSS
        
        // Trạng thái nhắm mục tiêu
        targeting: {
            active: false,
            card: null,
            cardIndex: -1,
            x: 0,
            y: 0,
        },

        // Dữ liệu bản đồ
        map: [],
        currentPath: [],

        // Dữ liệu phần thưởng/sự kiện
        cardRewardOptions: [],
        relicReward: null,
        shop: {
            cards: [],
            relic: null,
            cardRemoval: { price: 75, used: false },
        },

        // Event & NPC data
        currentEvent: null,
        currentNPC: null,
        activeBlessings: [],
        eventUpgradeCount: 0,
        npcCardReward: null,
        npcRelicReward: null,
        scryAmount: 0,
        actRewards: null,

        // Trạng thái giao diện
        ui: {
            pileViewer: { show: false, title: '', cards: [] },
            showSettings: false,
            soundEnabled: true,
            soundVolume: 0.5,
            floatingNumbers: [],
            selectedBackground: './images/backgrounds/bg1.png',
            availableBackgrounds: [
                { name: 'Hầm ngục', url: './images/backgrounds/bg1.png' },
                { name: 'Khu rừng', url: './images/backgrounds/bg2.png' },
                { name: 'Lò rèn', url: './images/backgrounds/bg3.png' },
            ],
            cardDetailViewer: { show: false, card: null },
            showPlayerDetail: false
        },
    };
}

// Tạo đối tượng store reactive
export const store = reactive(getInitialState());

/**
 * Reset store về trạng thái ban đầu.
 * Được gọi khi bắt đầu một game mới.
 */
export function resetStore() {
    const initialState = getInitialState();
    const uiSettings = { ...store.ui }; // Giữ lại cài đặt UI
    Object.keys(initialState).forEach(key => {
        store[key] = initialState[key];
    });
    store.ui = { ...store.ui, ...uiSettings };
}
