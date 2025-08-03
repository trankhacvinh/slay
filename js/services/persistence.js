/**
 * @file persistence.js
 * Xử lý việc lưu và tải trạng thái game vào localStorage.
 * Module này trừu tượng hóa cơ chế lưu trữ.
 */

import { store } from '../store.js';
import { deepCopy } from './utility.js';

const STORAGE_KEY = 'deckbuilderAdventure_v3'; // Tăng phiên bản cho cấu trúc save mới

/**
 * Thu thập dữ liệu cần thiết từ store để lưu lại.
 * @returns {object} Một đối tượng có thể tuần tự hóa đại diện cho trạng thái game.
 */
function getSaveData() {
    const stateToSave = {
        gameState: store.gameState,
        currentAct: store.currentAct,
        selectedCharacterId: store.selectedCharacterId,
        player: deepCopy(store.player),
        deck: deepCopy(store.deck),
        relics: deepCopy(store.relics),
        map: deepCopy(store.map),
        currentPath: deepCopy(store.currentPath),
        ui: {
            soundEnabled: store.ui.soundEnabled,
            soundVolume: store.ui.soundVolume,
            selectedBackground: store.ui.selectedBackground,
        }
    };
    return stateToSave;
}

/**
 * Lưu trạng thái game hiện tại vào localStorage.
 * Sẽ không lưu nếu đang trong trận chiến hoặc màn hình chọn nhân vật.
 */
export function saveGame() {
    if (store.gameState === 'COMBAT' || store.gameState === 'CHARACTER_SELECT') {
        console.log(`Save deferred: Cannot save during ${store.gameState}.`);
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
 * Tải trạng thái game từ localStorage và cập nhật store.
 * @returns {boolean} True nếu tải thành công, ngược lại false.
 */
export function loadGame() {
    const savedJson = localStorage.getItem(STORAGE_KEY);
    if (!savedJson) {
        console.log('No save data found.');
        return false;
    }
    try {
        const savedData = JSON.parse(savedJson);
        store.gameState = savedData.gameState;
        store.currentAct = savedData.currentAct;
        store.selectedCharacterId = savedData.selectedCharacterId;
        store.player = savedData.player;
        store.deck = savedData.deck;
        store.relics = savedData.relics;
        store.map = savedData.map;
        store.currentPath = savedData.currentPath;
        if (savedData.ui) {
            store.ui.soundEnabled = savedData.ui.soundEnabled;
            store.ui.soundVolume = savedData.ui.soundVolume;
            store.ui.selectedBackground = savedData.ui.selectedBackground || './images/backgrounds/bg1.png';
        }
        console.log('Game loaded successfully.');
        return true;
    } catch (error) {
        console.error('Failed to load or parse save data:', error);
        clearSaveData();
        return false;
    }
}

/**
 * Xóa dữ liệu game đã lưu.
 */
export function clearSaveData() {
    localStorage.removeItem(STORAGE_KEY);
    console.log('Save data cleared.');
}
