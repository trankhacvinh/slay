/**
 * @file particleSystem.js
 * Hệ thống particle effects cho game
 */

import { store } from '../store.js';

class ParticleSystem {
    constructor() {
        this.particles = [];
        this.canvas = null;
        this.ctx = null;
        this.animationId = null;
        this.init();
    }

    init() {
        // Tạo canvas cho particles
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'particle-canvas';
        this.canvas.style.position = 'fixed';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.width = '100vw';
        this.canvas.style.height = '100vh';
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.zIndex = '9999';
        document.body.appendChild(this.canvas);
        console.log('Particle canvas created and added to DOM:', this.canvas);

        this.ctx = this.canvas.getContext('2d');
        this.resize();

        window.addEventListener('resize', () => this.resize());
        console.log('Starting particle animation loop');
        this.startAnimation();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    startAnimation() {
        const animate = () => {
            this.update();
            this.render();
            this.animationId = requestAnimationFrame(animate);
        };
        animate();
    }

    update() {
        // Batch update và filter để tránh giật
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update();
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Batch render để tối ưu performance
        this.ctx.save();
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].render(this.ctx);
        }
        this.ctx.restore();
    }

    // Tạo particles khi chơi bài - giảm số lượng để tránh giật
    createCardPlayEffect(x, y) {
        for (let i = 0; i < 8; i++) {
            this.particles.push(new SparkleParticle(x, y));
        }
        for (let i = 0; i < 4; i++) {
            this.particles.push(new EnergyTrailParticle(x, y));
        }
    }

    // Tạo particles khi nhận damage - tối ưu số lượng
    createDamageEffect(x, y, damage) {
        console.log('ParticleSystem.createDamageEffect called:', { x, y, damage });
        const particleCount = Math.min(12, Math.max(3, Math.floor(damage / 2)));
        for (let i = 0; i < particleCount; i++) {
            this.particles.push(new BloodParticle(x, y));
        }
        for (let i = 0; i < 2; i++) {
            this.particles.push(new ImpactParticle(x, y));
        }
        console.log('Total particles after damage effect:', this.particles.length);
    }

    // Tạo particles khi block
    createBlockEffect(x, y) {
        for (let i = 0; i < 12; i++) {
            this.particles.push(new ShieldSparkle(x, y));
        }
    }

    // Tạo particles khi heal
    createHealEffect(x, y) {
        for (let i = 0; i < 6; i++) {
            this.particles.push(new HealParticle(x, y));
        }
    }

    // Tạo attack effect từ player đến enemy
    createAttackEffect(startX, startY, endX, endY, damage) {
        console.log('ParticleSystem.createAttackEffect called:', { startX, startY, endX, endY, damage });
        // Tạo projectile effect
        this.particles.push(new AttackProjectile(startX, startY, endX, endY, damage));

        // Tạo impact effect tại target sau delay - giảm delay
        setTimeout(() => {
            this.createDamageEffect(endX, endY, damage);
        }, 200);
    }

    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        if (this.canvas && this.canvas.parentNode) {
            this.canvas.parentNode.removeChild(this.canvas);
        }
    }
}

// Base Particle class
class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.life = 1.0;
        this.maxLife = 1.0;
        this.size = 1;
        this.color = '#ffffff';
        this.alpha = 1;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= 0.016; // ~60fps
        this.alpha = this.life / this.maxLife;
    }

    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Sparkle particles cho card play
class SparkleParticle extends Particle {
    constructor(x, y) {
        super(x, y);
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed - 1;
        this.size = Math.random() * 3 + 1;
        this.color = `hsl(${45 + Math.random() * 30}, 100%, ${60 + Math.random() * 30}%)`;
        this.maxLife = this.life = 1.5;
        this.twinkle = Math.random() * Math.PI * 2;
    }

    update() {
        super.update();
        this.vy += 0.1; // gravity
        this.twinkle += 0.2;
        this.size = (Math.sin(this.twinkle) * 0.5 + 1) * (this.life / this.maxLife) * 3;
    }
}

// Energy trail particles
class EnergyTrailParticle extends Particle {
    constructor(x, y) {
        super(x, y);
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2 + 0.5;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.size = Math.random() * 2 + 1;
        this.color = `hsl(${200 + Math.random() * 60}, 80%, 70%)`;
        this.maxLife = this.life = 2.0;
    }

    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha * 0.7;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Blood particles cho damage
class BloodParticle extends Particle {
    constructor(x, y) {
        super(x, y);
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed - 2;
        this.size = Math.random() * 2 + 1;
        this.color = `hsl(${0 + Math.random() * 20}, 80%, ${30 + Math.random() * 20}%)`;
        this.maxLife = this.life = 1.2;
    }

    update() {
        super.update();
        this.vy += 0.2; // gravity
        this.vx *= 0.98; // air resistance
    }
}

// Impact particles cho damage
class ImpactParticle extends Particle {
    constructor(x, y) {
        super(x, y);
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 6 + 3;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.size = Math.random() * 4 + 2;
        this.color = '#ff6b6b';
        this.maxLife = this.life = 0.8;
    }

    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Shield sparkles cho block
class ShieldSparkle extends Particle {
    constructor(x, y) {
        super(x, y);
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2 + 1;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.size = Math.random() * 2 + 1;
        this.color = `hsl(${200 + Math.random() * 40}, 70%, 80%)`;
        this.maxLife = this.life = 1.5;
    }

    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 6;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Heal particles
class HealParticle extends Particle {
    constructor(x, y) {
        super(x, y);
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = -Math.random() * 3 - 1;
        this.size = Math.random() * 3 + 2;
        this.color = `hsl(${120 + Math.random() * 40}, 70%, 70%)`;
        this.maxLife = this.life = 2.0;
    }

    update() {
        super.update();
        this.vy -= 0.05; // float upward
        this.size *= 0.995; // shrink slightly
    }

    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha * 0.8;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Attack projectile particle
class AttackProjectile extends Particle {
    constructor(startX, startY, endX, endY, damage) {
        super(startX, startY);
        this.startX = startX;
        this.startY = startY;
        this.endX = endX;
        this.endY = endY;
        this.progress = 0;
        this.speed = 0.05; // 5% per frame
        this.size = Math.min(8, Math.max(3, damage / 3));
        this.color = damage >= 15 ? '#ff4444' : '#fbbf24';
        this.maxLife = this.life = 1.0;
    }

    update() {
        this.progress += this.speed;
        if (this.progress >= 1) {
            this.life = 0;
            return;
        }

        // Lerp position
        this.x = this.startX + (this.endX - this.startX) * this.progress;
        this.y = this.startY + (this.endY - this.startY) * this.progress;

        // Add slight arc
        const arc = Math.sin(this.progress * Math.PI) * 30;
        this.y -= arc;
    }

    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();

        // Add trail effect
        ctx.globalAlpha = this.alpha * 0.3;
        ctx.beginPath();
        ctx.arc(this.x - 5, this.y, this.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Export singleton instance
export const particleSystem = new ParticleSystem();