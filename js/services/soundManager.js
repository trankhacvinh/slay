/**
 * @file soundManager.js
 * A performance-optimized sound management service for the game.
 * It initializes a single AudioContext and reuses it for all sound effects
 * to prevent performance degradation and browser errors.
 */

// --- Single AudioContext Initialization ---
// The AudioContext is the most expensive object here. We create it only ONCE
// when the module is first loaded. This is a critical performance fix.
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// --- Sound Effect Definitions ---
// Centralizing sound parameters makes it easy to add or tweak sounds.
const soundParams = {
    cardPlay: { freq: 440, dur: 0.1, type: 'sine' },
    damage: { freq: 220, dur: 0.2, type: 'square' },
    heal: { freq: 660, dur: 0.15, type: 'sine' },
    victory: { freq: 880, dur: 0.3, type: 'triangle' },
    defeat: { freq: 110, dur: 0.5, type: 'sawtooth' },
    button: { freq: 330, dur: 0.05, type: 'sine' },
    draw: { freq: 550, dur: 0.08, type: 'sine' },
    block: { freq: 400, dur: 0.12, type: 'triangle' }
};

class SoundManager {
    constructor() {
        this.enabled = true;
        this.volume = 0.5;
    }

    /**
     * Plays a sound effect by its name.
     * @param {keyof soundParams} soundName The name of the sound to play.
     */
    play(soundName) {
        // Do nothing if sound is disabled, context failed, or sound name is invalid
        if (!this.enabled || !audioContext || !soundParams[soundName]) {
            return;
        }

        const params = soundParams[soundName];

        try {
            // Create the necessary audio nodes
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            // Connect nodes: oscillator -> gain -> destination (speakers)
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            // Configure the oscillator (the sound wave itself)
            oscillator.frequency.value = params.freq;
            oscillator.type = params.type;

            // Configure the gain node (volume control)
            // This creates a smooth fade-in and fade-out effect for the beep
            gainNode.gain.setValueAtTime(0, audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(this.volume, audioContext.currentTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + params.dur);

            // Start and stop the sound
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + params.dur);
        } catch (error) {
            console.warn(`Could not play sound: ${soundName}`, error);
            // If context is suspended, try to resume it for the next time
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
        }
    }

    /**
     * Toggles the sound on or off.
     */
    toggle() {
        this.enabled = !this.enabled;
    }

    /**
     * Sets the global volume for all sound effects.
     * @param {number | string} newVolume - Volume level from 0.0 to 1.0.
     */
    setVolume(newVolume) {
        this.volume = Math.max(0, Math.min(1, parseFloat(newVolume)));
    }
}

// Export a single instance of the SoundManager to be used throughout the app.
export const soundManager = new SoundManager();
