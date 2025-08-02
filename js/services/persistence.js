/**
 * @file persistence.js
 * Handles saving and loading the game state to and from localStorage.
 * This module abstracts the storage mechanism, so other parts of the app
 * don't need to know the implementation details.
 */

import { store } from '../store.js';
import { deepCopy } from './utility.js';

const STORAGE_KEY = 'deckbuilderAdventure_v2'; // Use a new key for the refactored version

/**
 * Gathers the necessary data from the global store to be saved.
 * We selectively pick properties to avoid saving volatile UI state or large objects.
 * @returns {object} A serializable object representing the game state.
 */
function getSaveData() {
    const stateToSave = {
        // Core game state
        gameState: store.gameState,
        player: deepCopy(store.player),
        deck: deepCopy(store.deck),
        relics: deepCopy(store.relics),
        
        // Map progress
        map: deepCopy(store.map),
        currentPath: deepCopy(store.currentPath),

        // UI settings that should persist
        ui: {
            soundEnabled: store.ui.soundEnabled,
            soundVolume: store.ui.soundVolume,
            selectedBackground: store.ui.selectedBackground, // Save selected background
        }
    };
    return stateToSave;
}

/**
 * Saves the current game state to localStorage.
 */
export function saveGame() {
    // BUG FIX: Do not save the game during combat to prevent corrupted states.
    // The last valid save will always be the state on the map before the combat.
    if (store.gameState === 'COMBAT') {
        console.log('Save deferred: Cannot save during combat.');
        return; 
    }

    try {
        const saveData = getSaveData();
        const jsonString = JSON.stringify(saveData);
        localStorage.setItem(STORAGE_KEY, jsonString);
        console.log('Game saved successfully.');
    } catch (error) {
        console.error('Failed to save game:', error);
    }
}

/**
 * Loads the game state from localStorage and updates the store.
 * @returns {boolean} True if loading was successful, false otherwise.
 */
export function loadGame() {
    const savedJson = localStorage.getItem(STORAGE_KEY);
    if (!savedJson) {
        console.log('No save data found.');
        return false;
    }

    try {
        const savedData = JSON.parse(savedJson);

        // Restore saved state into the store
        store.gameState = savedData.gameState;
        store.player = savedData.player;
        store.deck = savedData.deck;
        store.relics = savedData.relics;
        store.map = savedData.map;
        store.currentPath = savedData.currentPath;
        
        // Restore UI settings
        if (savedData.ui) {
            store.ui.soundEnabled = savedData.ui.soundEnabled;
            store.ui.soundVolume = savedData.ui.soundVolume;
            store.ui.selectedBackground = savedData.ui.selectedBackground || './images/backgrounds/bg1.png';
        }

        console.log('Game loaded successfully.');
        return true;
    } catch (error) {
        console.error('Failed to load or parse save data:', error);
        // If loading fails, it's safer to clear the corrupted data
        clearSaveData();
        return false;
    }
}

/**
 * Checks if there is any saved data in localStorage.
 * @returns {boolean}
 */
export function hasSaveData() {
    return localStorage.getItem(STORAGE_KEY) !== null;
}

/**
 * Removes all saved game data from localStorage.
 */
export function clearSaveData() {
    localStorage.removeItem(STORAGE_KEY);
    console.log('Save data cleared.');
}
