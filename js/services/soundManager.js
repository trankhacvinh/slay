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
    blessing: { freq: 800, dur: 0.25, type: 'sine' },
    // Enhanced sound effects
    criticalHit: { freq: 880, dur: 0.15, type: 'square' },
    heavyDamage: { freq: 180, dur: 0.3, type: 'sawtooth' },
    bossAttack: { freq: 120, dur: 0.4, type: 'square' },
    cardHover: { freq: 500, dur: 0.03, type: 'sine' },
    energyGain: { freq: 600, dur: 0.2, type: 'triangle' },
    statusApply: { freq: 350, dur: 0.1, type: 'sine' },
    combatStart: { freq: 300, dur: 0.5, type: 'triangle' },
    turnStart: { freq: 400, dur: 0.2, type: 'sine' }
};

class SoundManager {
    constructor() {
        this.enabled = true;
        this.volume = 0.5;
        this.musicVolume = 0.3;
        this.currentMusic = null;
        this.musicContext = null;
        this.combatTension = 0; // 0-1, increases as HP gets lower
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

    /**
     * Phát âm thanh với hiệu ứng đặc biệt
     */
    playEnhanced(soundName, options = {}) {
        if (!this.enabled || !audioContext || !soundParams[soundName]) {
            return;
        }

        const params = soundParams[soundName];
        const { pitch = 1, volume = 1, delay = 0 } = options;

        try {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = params.freq * pitch;
            oscillator.type = params.type;
            
            const startTime = audioContext.currentTime + delay;
            const finalVolume = this.volume * volume;
            
            gainNode.gain.setValueAtTime(0, startTime);
            gainNode.gain.linearRampToValueAtTime(finalVolume, startTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + params.dur);
            
            oscillator.start(startTime);
            oscillator.stop(startTime + params.dur);
        } catch (error) {
            console.warn(`Could not play enhanced sound: ${soundName}`, error);
        }
    }

    /**
     * Phát combo âm thanh cho critical hit
     */
    playCriticalHit() {
        this.playEnhanced('criticalHit', { pitch: 1.2, volume: 1.2 });
        setTimeout(() => {
            this.playEnhanced('criticalHit', { pitch: 0.8, volume: 0.8 });
        }, 50);
    }

    /**
     * Phát combo âm thanh cho heavy damage
     */
    playHeavyDamage() {
        this.playEnhanced('heavyDamage', { volume: 1.3 });
        setTimeout(() => {
            this.playEnhanced('damage', { pitch: 0.7, volume: 0.6 });
        }, 100);
    }

    /**
     * Cập nhật tension dựa trên HP hiện tại
     */
    updateCombatTension(currentHp, maxHp) {
        const hpRatio = currentHp / maxHp;
        this.combatTension = Math.max(0, 1 - hpRatio);
        
        // Có thể dùng để điều chỉnh pitch/volume của các sound effects
        if (this.combatTension > 0.7) {
            // High tension - modify sound parameters
        }
    }

    /**
     * Phát sequence âm thanh cho card play
     */
    playCardSequence() {
        this.play('cardPlay');
        setTimeout(() => {
            this.playEnhanced('energyGain', { pitch: 1.5, volume: 0.3 });
        }, 100);
    }
}

export const soundManager = new SoundManager();
