/**
 * @file store.js
 * Centralized state management for the application.
 * Using Vue's reactive system to create a single source of truth for all dynamic game data.
 * Any part of the app can import and mutate this store, and the UI will react accordingly.
 */

const { reactive } = Vue;

// Function to provide a clean, initial state object.
// This is useful for starting a new game or resetting the state.
function getInitialState() {
    return {
        // Core game flow state
        gameState: 'MAP', // MAP, COMBAT, CARD_REWARD, REST_SITE, SHOP, etc.
        turnState: 'PLAYER_TURN', // PLAYER_TURN, ENEMY_TURN
        currentAct: 1, // Track the current act

        // Player data
        player: {
            hp: 80,
            maxHp: 80,
            block: 0,
            energy: 3,
            maxEnergy: 3,
            statuses: [],
            gold: 99,
        },
        deck: [],
        relics: [],

        // Combat-specific data
        enemies: [],
        drawPile: [],
        hand: [],
        discardPile: [],
        exhaustPile: [],
        
        // Targeting state for cards that require a target
        targeting: {
            active: false,
            card: null,
            cardIndex: -1,
            x: 0,
            y: 0,
        },

        // Map data
        map: [],
        currentPath: [], // Array of node IDs representing the player's path

        // Reward/Event data
        cardRewardOptions: [],
        shop: {
            cards: [],
            relic: null,
            cardRemoval: { price: 75, used: false },
        },

        // UI-specific state
        ui: {
            pileViewer: {
                show: false,
                title: '',
                cards: [],
            },
            showSettings: false,
            soundEnabled: true,
            soundVolume: 0.5,
            floatingNumbers: [], // For displaying damage/heal VFX
            selectedBackground: './images/backgrounds/bg1.png', // Default background
            availableBackgrounds: [
                { name: 'Hầm ngục', url: './images/backgrounds/bg1.png' },
                { name: 'Khu rừng', url: './images/backgrounds/bg2.png' },
                { name: 'Lò rèn', url: './images/backgrounds/bg3.png' },
            ],
            cardDetailViewer: {
                show: false,
                card: null
            }
        },
    };
}

// Create the reactive store object
export const store = reactive(getInitialState());

// Function to reset the store to its initial state.
// This is called when starting a new game.
export function resetStore() {
    const initialState = getInitialState();
    // Preserve UI settings across resets
    const uiSettings = {
        ...store.ui
    };
    Object.keys(initialState).forEach(key => {
        store[key] = initialState[key];
    });
    store.ui = { ...store.ui, ...uiSettings };
}
