/**
 * @file soundManager.js
 * Dịch vụ quản lý âm thanh đã được tối ưu hóa hiệu suất cho game.
 * Khởi tạo một AudioContext duy nhất và tái sử dụng nó cho tất cả các hiệu ứng âm thanh.
 */

const audioContext = new (window.AudioContext || window.webkitAudioContext)();

const soundParams = {
    cardPlay: { freq: 440, dur: 0.1, type: 'sine' },
    damage: { freq: 220, dur: 0.2, type: 'square' },
    heal: { freq: 660, dur: 0.15, type: 'sine' },
    victory: { freq: 880, dur: 0.3, type: 'triangle' },
    defeat: { freq: 110, dur: 0.5, type: 'sawtooth' },
    button: { freq: 330, dur: 0.05, type: 'sine' },
    draw: { freq: 550, dur: 0.08, type: 'sine' },
    block: { freq: 400, dur: 0.12, type: 'triangle' },
    curse: { freq: 150, dur: 0.4, type: 'sawtooth' },
    blessing: { freq: 800, dur: 0.25, type: 'sine' }
};

class SoundManager {
    constructor() {
        this.enabled = true;
        this.volume = 0.5;
    }

    /**
     * Phát một hiệu ứng âm thanh theo tên.
     * @param {keyof soundParams} soundName - Tên của âm thanh cần phát.
     */
    play(soundName) {
        if (!this.enabled || !audioContext || !soundParams[soundName]) {
            return;
        }
        const params = soundParams[soundName];
        try {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            oscillator.frequency.value = params.freq;
            oscillator.type = params.type;
            gainNode.gain.setValueAtTime(0, audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(this.volume, audioContext.currentTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + params.dur);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + params.dur);
        } catch (error) {
            console.warn(`Could not play sound: ${soundName}`, error);
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
        }
    }

    /** Bật/tắt âm thanh. */
    toggle() {
        this.enabled = !this.enabled;
    }

    /**
     * Đặt âm lượng chung cho tất cả hiệu ứng âm thanh.
     * @param {number | string} newVolume - Mức âm lượng từ 0.0 đến 1.0.
     */
    setVolume(newVolume) {
        this.volume = Math.max(0, Math.min(1, parseFloat(newVolume)));
    }
}

export const soundManager = new SoundManager();
