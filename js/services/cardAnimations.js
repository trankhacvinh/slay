/**
 * @file cardAnimations.js
 * Hệ thống animations cho cards
 */

import { particleSystem } from './particleSystem.js';

class CardAnimations {
    constructor() {
        this.activeAnimations = new Map();
    }

    // Animation khi card được play
    playCardAnimation(cardElement, targetElement, onComplete) {
        if (!cardElement || !targetElement) {
            if (onComplete) onComplete();
            return;
        }

        const cardRect = cardElement.getBoundingClientRect();
        const targetRect = targetElement.getBoundingClientRect();
        
        // Tạo card clone để animate
        const cardClone = cardElement.cloneNode(true);
        cardClone.style.position = 'fixed';
        cardClone.style.left = cardRect.left + 'px';
        cardClone.style.top = cardRect.top + 'px';
        cardClone.style.width = cardRect.width + 'px';
        cardClone.style.height = cardRect.height + 'px';
        cardClone.style.zIndex = '200';
        cardClone.style.pointerEvents = 'none';
        cardClone.style.transition = 'all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
        
        document.body.appendChild(cardClone);

        // Ẩn card gốc tạm thời
        cardElement.style.opacity = '0';

        // Animate đến target với easing mượt hơn
        requestAnimationFrame(() => {
            const targetCenterX = targetRect.left + targetRect.width / 2;
            const targetCenterY = targetRect.top + targetRect.height / 2;
            
            cardClone.style.left = (targetCenterX - cardRect.width / 2) + 'px';
            cardClone.style.top = (targetCenterY - cardRect.height / 2) + 'px';
            cardClone.style.transform = 'scale(0.7) rotate(8deg)';
            cardClone.style.opacity = '0.9';
        });

        // Tạo particle effect tại vị trí target
        setTimeout(() => {
            const targetCenterX = targetRect.left + targetRect.width / 2;
            const targetCenterY = targetRect.top + targetRect.height / 2;
            particleSystem.createCardPlayEffect(targetCenterX, targetCenterY);
        }, 300);

        // Cleanup sau animation
        setTimeout(() => {
            if (cardClone.parentNode) {
                cardClone.parentNode.removeChild(cardClone);
            }
            cardElement.style.opacity = '';
            if (onComplete) onComplete();
        }, 600);
    }

    // Animation khi card được discard
    discardCardAnimation(cardElement, onComplete) {
        if (!cardElement) {
            if (onComplete) onComplete();
            return;
        }

        cardElement.style.transition = 'all 0.4s ease-out';
        cardElement.style.transform = 'translateY(100px) rotate(15deg) scale(0.8)';
        cardElement.style.opacity = '0';

        setTimeout(() => {
            cardElement.style.transition = '';
            cardElement.style.transform = '';
            cardElement.style.opacity = '';
            if (onComplete) onComplete();
        }, 400);
    }

    // Glow effect cho playable cards
    addPlayableGlow(cardElement) {
        if (!cardElement) return;
        
        cardElement.style.boxShadow = '0 0 20px rgba(251, 191, 36, 0.6), 0 0 40px rgba(251, 191, 36, 0.3)';
        cardElement.style.borderColor = '#fbbf24';
    }

    removePlayableGlow(cardElement) {
        if (!cardElement) return;
        
        cardElement.style.boxShadow = '';
        cardElement.style.borderColor = '';
    }

    // Pulse animation cho energy orbs
    pulseEnergyOrb(element) {
        if (!element) return;
        
        element.style.animation = 'energy-pulse 1s ease-in-out';
        
        setTimeout(() => {
            element.style.animation = '';
        }, 1000);
    }

    // Shake animation cho low HP warning
    shakeElement(element, intensity = 2) {
        if (!element) return;
        
        const originalTransform = element.style.transform || '';
        let shakeCount = 0;
        const maxShakes = 6;
        
        const shake = () => {
            if (shakeCount >= maxShakes) {
                element.style.transform = originalTransform;
                return;
            }
            
            const offsetX = (Math.random() - 0.5) * intensity * 2;
            const offsetY = (Math.random() - 0.5) * intensity * 2;
            element.style.transform = `${originalTransform} translate(${offsetX}px, ${offsetY}px)`;
            
            shakeCount++;
            setTimeout(shake, 50);
        };
        
        shake();
    }

    // Glow effect cho status icons
    glowStatusIcon(element, color = '#3b82f6') {
        if (!element) return;
        
        element.style.boxShadow = `0 0 15px ${color}, 0 0 30px ${color}`;
        element.style.animation = 'status-glow 2s ease-in-out infinite alternate';
        
        setTimeout(() => {
            element.style.boxShadow = '';
            element.style.animation = '';
        }, 2000);
    }

    // Float animation cho heal numbers
    floatHealNumber(element) {
        if (!element) return;
        
        element.style.animation = 'heal-float 2s ease-out forwards';
    }

    // Bounce animation cho damage numbers
    bounceDamageNumber(element) {
        if (!element) return;
        
        element.style.animation = 'damage-bounce 1.5s ease-out forwards';
    }
}

// Export singleton instance
export const cardAnimations = new CardAnimations();