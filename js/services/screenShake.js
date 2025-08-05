/**
 * @file screenShake.js
 * Hệ thống screen shake effects
 */

class ScreenShake {
    constructor() {
        this.isShaking = false;
        this.intensity = 0;
        this.duration = 0;
        this.currentTime = 0;
        this.originalTransform = '';
        this.targetElement = null;
        this.animationId = null;
    }

    init() {
        this.targetElement = document.getElementById('app');
        if (this.targetElement) {
            this.originalTransform = this.targetElement.style.transform || '';
        }
    }

    // Bắt đầu screen shake
    shake(intensity = 5, duration = 300) {
        if (!this.targetElement) this.init();
        
        this.intensity = intensity;
        this.duration = duration;
        this.currentTime = 0;
        this.isShaking = true;
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        this.animate();
    }

    animate() {
        if (!this.isShaking || this.currentTime >= this.duration) {
            this.stop();
            return;
        }

        const progress = this.currentTime / this.duration;
        const currentIntensity = this.intensity * (1 - progress * progress); // Smoother falloff
        
        // Use sine wave for smoother shake
        const time = this.currentTime * 0.01;
        const offsetX = Math.sin(time * 15) * currentIntensity;
        const offsetY = Math.cos(time * 12) * currentIntensity * 0.7;
        
        if (this.targetElement) {
            this.targetElement.style.transform = `${this.originalTransform} translate(${offsetX}px, ${offsetY}px)`;
        }
        
        this.currentTime += 16; // ~60fps
        this.animationId = requestAnimationFrame(() => this.animate());
    }

    stop() {
        this.isShaking = false;
        if (this.targetElement) {
            this.targetElement.style.transform = this.originalTransform;
        }
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    // Shake nhẹ cho damage thường
    lightShake() {
        this.shake(3, 200);
    }

    // Shake mạnh cho damage lớn
    heavyShake() {
        this.shake(8, 400);
    }

    // Shake cực mạnh cho boss attacks
    bossShake() {
        this.shake(12, 600);
    }

    // Shake ngắn cho critical hits
    criticalShake() {
        this.shake(6, 150);
    }
}

// Export singleton instance
export const screenShake = new ScreenShake();