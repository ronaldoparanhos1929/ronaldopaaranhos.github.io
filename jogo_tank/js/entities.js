/**
 * BATTLE CITY - Entities & Physics
 * Tanks, Bullets, Power-ups, Explosions & Particle effects
 */

const DIR = {
    UP: 0,
    RIGHT: 1,
    DOWN: 2,
    LEFT: 3
};

const DIR_VECTORS = [
    { x: 0, y: -1 }, // UP
    { x: 1, y: 0 },  // RIGHT
    { x: 0, y: 1 },  // DOWN
    { x: -1, y: 0 }  // LEFT
];

const TILE_SIZE = 24; // 26 tiles * 24 = 624px canvas
const TANK_SIZE = 36; // 36px tank provides comfortable 6px clearance on each side in 48px corridors

window.DIR = DIR;
window.DIR_VECTORS = DIR_VECTORS;
window.TILE_SIZE = TILE_SIZE;
window.TANK_SIZE = TANK_SIZE;

class Bullet {
    constructor(x, y, dir, speed, power = 1, owner = 'player', type = 'cannon', vx = null, vy = null) {
        this.x = x;
        this.y = y;
        this.dir = dir;
        this.speed = speed;
        this.power = power; // 1 = standard, 2 = heavy (destroys steel)
        this.owner = owner; // 'player' or 'enemy'
        this.type = type; // 'cannon', 'twin', 'spread', 'laser', 'missile'
        this.size = type === 'laser' ? 8 : (type === 'missile' ? 8 : 6);
        this.alive = true;
        this.pierceCount = type === 'laser' ? 3 : 1;

        if (vx !== null && vy !== null) {
            this.vx = vx;
            this.vy = vy;
        } else {
            const vec = DIR_VECTORS[dir];
            this.vx = vec.x * speed;
            this.vy = vec.y * speed;
        }
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Boundary check
        if (this.x < 0 || this.x > MAP_WIDTH * TILE_SIZE ||
            this.y < 0 || this.y > MAP_HEIGHT * TILE_SIZE) {
            this.alive = false;
        }
    }

    getBounds() {
        return {
            left: this.x - this.size / 2,
            right: this.x + this.size / 2,
            top: this.y - this.size / 2,
            bottom: this.y + this.size / 2
        };
    }

    draw(ctx) {
        if (this.owner === 'enemy') {
            ctx.fillStyle = '#f39c12';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 1.5, 0, Math.PI * 2);
            ctx.fill();
            return;
        }

        // Player custom weapon styles
        if (this.type === 'laser') {
            ctx.save();
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 10;
            ctx.fillStyle = '#00ffff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (this.type === 'missile') {
            ctx.save();
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 4.5, 0, Math.PI * 2);
            ctx.fill();
            // Flame thruster
            ctx.fillStyle = '#f39c12';
            ctx.beginPath();
            ctx.arc(this.x - this.vx * 0.015, this.y - this.vy * 0.015, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (this.type === 'spread') {
            ctx.fillStyle = '#f1c40f';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 1.5, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Cannon / Twin
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

class Tank {
    constructor(x, y, dir = DIR.UP) {
        this.x = x;
        this.y = y;
        this.width = TANK_SIZE;
        this.height = TANK_SIZE;
        this.dir = dir;
        this.speed = 100;
        this.alive = true;
        this.isMoving = false;
        this.trackFrame = 0;
        this.trackTimer = 0;
    }

    getBounds(px = this.x, py = this.y) {
        const inset = 2;
        return {
            left: px + inset,
            right: px + this.width - inset,
            top: py + inset,
            bottom: py + this.height - inset
        };
    }

    updateAnimation(dt) {
        if (this.isMoving) {
            this.trackTimer += dt;
            if (this.trackTimer >= 0.08) {
                this.trackFrame = (this.trackFrame + 1) % 2;
                this.trackTimer = 0;
            }
        }
    }

    checkTileCollisions(bounds, map) {
        if (!map) return false;
        const minTx = Math.max(0, Math.floor(bounds.left / TILE_SIZE));
        const maxTx = Math.min(MAP_WIDTH - 1, Math.floor(bounds.right / TILE_SIZE));
        const minTy = Math.max(0, Math.floor(bounds.top / TILE_SIZE));
        const maxTy = Math.min(MAP_HEIGHT - 1, Math.floor(bounds.bottom / TILE_SIZE));

        for (let ty = minTy; ty <= maxTy; ty++) {
            if (!map[ty]) continue;
            for (let tx = minTx; tx <= maxTx; tx++) {
                const tile = map[ty][tx];
                // Blocks tanks: BRICK, STEEL, WATER, EAGLE, DESTROYED_EAGLE
                if (tile === TILES.BRICK || tile === TILES.STEEL ||
                    tile === TILES.WATER || tile === TILES.EAGLE ||
                    tile === TILES.DESTROYED_EAGLE) {
                    return true;
                }
            }
        }
        return false;
    }

    checkPositionCollision(px, py, map, otherTanks = []) {
        const maxX = MAP_WIDTH * TILE_SIZE - this.width;
        const maxY = MAP_HEIGHT * TILE_SIZE - this.height;
        if (px < 0 || px > maxX || py < 0 || py > maxY) return true;

        const bounds = this.getBounds(px, py);
        if (this.checkTileCollisions(bounds, map)) return true;

        for (const other of otherTanks) {
            if (!other || other === this || !other.alive) continue;
            const ob = other.getBounds();
            if (bounds.left < ob.right && bounds.right > ob.left &&
                bounds.top < ob.bottom && bounds.bottom > ob.top) {
                return true;
            }
        }
        return false;
    }

    tryMove(dir, step, map, otherTanks) {
        const vec = DIR_VECTORS[dir];
        const targetX = this.x + vec.x * step;
        const targetY = this.y + vec.y * step;

        if (!this.checkPositionCollision(targetX, targetY, map, otherTanks)) {
            this.x = targetX;
            this.y = targetY;
            this.isMoving = true;
            return true;
        }
        this.isMoving = false;
        return false;
    }
}

class PlayerTank extends Tank {
    constructor(x, y, color = '#f1c40f') {
        super(x, y, DIR.UP);
        this.color = color;
        this.tier = 1; // 1 to 4
        this.baseSpeed = 125;
        this.speed = 125;
        this.shieldTimer = 4.0; // Invulnerable on spawn
        this.lives = 3;
        this.bullets = [];
        this.shootCooldown = 0;

        // Workshop & Equipment stats
        this.weapon = 'cannon'; // 'cannon', 'twin', 'spread', 'laser', 'missile'
        this.maxShield = 0;
        this.shieldHp = 0;
        this.bulletSpeedBonus = 1.0;
        this.fireRateReduction = 0;
        this.magnetRange = 0;
    }

    applyAccountUpgrades(user) {
        if (!user) return;
        this.weapon = user.equippedWeapon || 'cannon';
        const up = user.upgrades || {};

        this.maxShield = up.armor || 0;
        this.shieldHp = this.maxShield;

        this.baseSpeed = 125 * (1 + (up.speed || 0) * 0.12);
        this.speed = this.tier >= 2 ? this.baseSpeed * 1.15 : this.baseSpeed;

        this.bulletSpeedBonus = 1 + (up.bulletSpeed || 0) * 0.20;
        this.fireRateReduction = (up.fireRate || 0) * 0.15;
        this.magnetRange = (up.magnet || 0) > 0 ? (90 + (up.magnet || 0) * 45) : 0;
        this.lives = 3 + (up.initialLives || 0);
    }

    resetPosition(x, y) {
        this.x = x;
        this.y = y;
        this.dir = DIR.UP;
        this.shieldTimer = 3.5;
        this.isMoving = false;
        this.shieldHp = this.maxShield;
    }

    upgrade() {
        if (this.tier < 4) {
            this.tier++;
            if (this.tier >= 2) this.speed = this.baseSpeed * 1.15;
        }
    }

    takeHit() {
        if (this.shieldTimer > 0) {
            return false; // Invulnerable
        }
        if (this.shieldHp > 0) {
            this.shieldHp--;
            window.retroAudio.playSteelHit();
            return false; // Shield absorbed the hit!
        }
        this.lives--;
        return true; // Life lost
    }

    update(dt, map, otherTanks) {
        this.updateAnimation(dt);

        if (this.shieldTimer > 0) {
            this.shieldTimer -= dt;
        }
        if (this.shootCooldown > 0) {
            this.shootCooldown -= dt;
        }

        // Clean up dead bullets
        this.bullets = this.bullets.filter(b => b.alive);
    }

    move(dir, dt, map, otherTanks) {
        this.dir = dir;
        this.isMoving = true;

        const vec = DIR_VECTORS[dir];
        const step = this.speed * dt;

        // 1. Try direct move
        if (this.tryMove(dir, step, map, otherTanks)) {
            return;
        }

        // 2. Corner Assist: if slightly catching a corner when turning, slide smoothly into corridor
        const isHorizontal = (dir === DIR.LEFT || dir === DIR.RIGHT);
        const maxAssist = 20;

        let bestShift = null;
        for (let offset = 2; offset <= maxAssist; offset += 2) {
            for (const sign of [-1, 1]) {
                const shift = offset * sign;
                const testX = isHorizontal ? this.x : this.x + shift;
                const testY = isHorizontal ? this.y + shift : this.y;

                if (!this.checkPositionCollision(testX, testY, map, otherTanks)) {
                    const forwardX = testX + vec.x * step;
                    const forwardY = testY + vec.y * step;
                    if (!this.checkPositionCollision(forwardX, forwardY, map, otherTanks)) {
                        bestShift = shift;
                        break;
                    }
                }
            }
            if (bestShift !== null) break;
        }

        if (bestShift !== null) {
            const slideAmount = Math.sign(bestShift) * Math.min(Math.abs(bestShift), step * 1.5);
            if (isHorizontal) {
                this.y += slideAmount;
            } else {
                this.x += slideAmount;
            }
            this.tryMove(dir, step, map, otherTanks);
        }
    }

    shoot() {
        const maxBullets = this.tier >= 3 || this.weapon === 'twin' ? 4 : 2;
        if (this.bullets.length >= maxBullets || this.shootCooldown > 0) {
            return null;
        }

        // Cooldown with fireRate reduction upgrade
        this.shootCooldown = Math.max(0.04, 0.12 * (1 - this.fireRateReduction));

        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        const offset = this.width / 2 + 5;
        const vec = DIR_VECTORS[this.dir];

        const baseSpeed = (this.tier >= 2 ? 380 : 270) * this.bulletSpeedBonus;
        const bulletPower = this.tier >= 4 ? 2 : 1; // Tier 4 destroys steel!

        const createdBullets = [];

        if (this.weapon === 'twin') {
            // Two parallel bullets side-by-side
            const perp = { x: -vec.y, y: vec.x };
            const sep = 7;
            const b1 = new Bullet(cx + vec.x * offset + perp.x * sep, cy + vec.y * offset + perp.y * sep, this.dir, baseSpeed, bulletPower, 'player', 'twin');
            const b2 = new Bullet(cx + vec.x * offset - perp.x * sep, cy + vec.y * offset - perp.y * sep, this.dir, baseSpeed, bulletPower, 'player', 'twin');
            createdBullets.push(b1, b2);
            window.retroAudio.playShoot();
        } else if (this.weapon === 'spread') {
            // Three bullets fanning out (center, +14 deg, -14 deg)
            const angle = Math.atan2(vec.y, vec.x);
            const spreadAngle = 0.24; // ~14 degrees

            const angles = [angle, angle - spreadAngle, angle + spreadAngle];
            for (const ang of angles) {
                const vx = Math.cos(ang) * baseSpeed;
                const vy = Math.sin(ang) * baseSpeed;
                const b = new Bullet(cx + vec.x * offset, cy + vec.y * offset, this.dir, baseSpeed, bulletPower, 'player', 'spread', vx, vy);
                createdBullets.push(b);
            }
            window.retroAudio.playShoot();
        } else if (this.weapon === 'laser') {
            // High-speed piercing plasma bolt
            const b = new Bullet(cx + vec.x * offset, cy + vec.y * offset, this.dir, baseSpeed * 1.4, Math.max(bulletPower, 1), 'player', 'laser');
            createdBullets.push(b);
            window.retroAudio.playLaser();
        } else if (this.weapon === 'missile') {
            // Heavy explosive missile
            const b = new Bullet(cx + vec.x * offset, cy + vec.y * offset, this.dir, baseSpeed * 1.1, bulletPower, 'player', 'missile');
            createdBullets.push(b);
            window.retroAudio.playMissile();
        } else {
            // Standard Cannon
            const b = new Bullet(cx + vec.x * offset, cy + vec.y * offset, this.dir, baseSpeed, bulletPower, 'player', 'cannon');
            createdBullets.push(b);
            window.retroAudio.playShoot();
        }

        for (const b of createdBullets) {
            this.bullets.push(b);
        }
        return createdBullets;
    }

    draw(ctx) {
        const x = Math.round(this.x);
        const y = Math.round(this.y);
        const s = this.width;

        ctx.save();
        ctx.translate(x + s / 2, y + s / 2);
        ctx.rotate((this.dir * 90) * Math.PI / 180);

        // Body color
        const baseColor = this.color;
        const trackColor = '#2c3e50';
        const treadColor = this.trackFrame === 0 ? '#111' : '#333';

        // Tank Tracks (Left and Right)
        ctx.fillStyle = trackColor;
        ctx.fillRect(-s / 2, -s / 2, 8, s);
        ctx.fillRect(s / 2 - 8, -s / 2, 8, s);

        // Track treads pattern
        ctx.fillStyle = treadColor;
        for (let i = -s / 2 + 2; i < s / 2 - 2; i += 6) {
            ctx.fillRect(-s / 2, i, 8, 2);
            ctx.fillRect(s / 2 - 8, i, 8, 2);
        }

        // Main Hull
        ctx.fillStyle = baseColor;
        ctx.fillRect(-s / 2 + 7, -s / 2 + 4, s - 14, s - 8);

        // Hull Highlights / Armor Lines
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(-s / 2 + 9, -s / 2 + 6, s - 18, 4);

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(-s / 2 + 9, s / 2 - 8, s - 18, 4);

        // Turret Center
        ctx.fillStyle = baseColor;
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Cannon Barrels according to equipped weapon
        if (this.weapon === 'twin') {
            // Twin double barrel
            ctx.fillStyle = '#fff';
            ctx.fillRect(-6, -s / 2 - 12, 3, 14);
            ctx.fillRect(3, -s / 2 - 12, 3, 14);
        } else if (this.weapon === 'laser') {
            // Glowing cyan energy barrel
            ctx.fillStyle = '#00ffff';
            ctx.fillRect(-3, -s / 2 - 15, 6, 17);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-1.5, -s / 2 - 13, 3, 15);
        } else if (this.weapon === 'missile') {
            // Wide rocket tube
            ctx.fillStyle = '#e74c3c';
            ctx.fillRect(-4, -s / 2 - 13, 8, 15);
            ctx.fillStyle = '#333';
            ctx.fillRect(-2, -s / 2 - 14, 4, 3);
        } else if (this.weapon === 'spread') {
            // Spread triple muzzle
            ctx.fillStyle = '#f1c40f';
            ctx.fillRect(-5, -s / 2 - 12, 3, 14);
            ctx.fillRect(-1.5, -s / 2 - 14, 3, 16);
            ctx.fillRect(2, -s / 2 - 12, 3, 14);
        } else {
            // Standard single barrel
            ctx.fillStyle = '#fff';
            const barrelLen = this.tier >= 2 ? 18 : 14;
            const barrelWidth = this.tier >= 4 ? 6 : 4;
            ctx.fillRect(-barrelWidth / 2, -s / 2 - (barrelLen - s / 2 + 4), barrelWidth, barrelLen);
        }

        // Tier Star markings
        if (this.tier >= 2) {
            ctx.fillStyle = '#fff';
            ctx.font = '7px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('★'.repeat(this.tier - 1), 0, 11);
        }

        ctx.restore();

        // Titanium Armor Shield Bar (rendered above tank)
        if (this.maxShield > 0) {
            const barW = this.width;
            ctx.fillStyle = '#0f111a';
            ctx.fillRect(x, y - 9, barW, 4);

            const hpPct = Math.max(0, this.shieldHp / this.maxShield);
            ctx.fillStyle = hpPct > 0.5 ? '#00cec9' : '#e74c3c';
            ctx.fillRect(x, y - 9, barW * hpPct, 4);

            ctx.strokeStyle = '#2d3436';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y - 9, barW, 4);
        }

        // Hex Shield Aura if shield active
        if (this.shieldHp > 0 && this.shieldTimer <= 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(0, 206, 201, 0.45)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(x + s / 2, y + s / 2, s / 2 + 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Spawn / Powerup Invulnerability Shield Effect
        if (this.shieldTimer > 0) {
            ctx.save();
            const time = performance.now() / 80;
            ctx.strokeStyle = (Math.floor(time) % 2 === 0) ? '#00ffff' : '#ff00ff';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.arc(x + s / 2, y + s / 2, s / 2 + 4, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }
}

class EnemyTank extends Tank {
    constructor(x, y, type = 0, hasPowerup = false) {
        super(x, y, DIR.DOWN);
        this.type = type;
        this.hasPowerup = hasPowerup;
        this.bullets = [];
        this.shootTimer = 0.5 + Math.random() * 0.8;
        this.aiChangeDirTimer = 1.0 + Math.random() * 1.5;
        this.lastX = x;
        this.lastY = y;
        this.stuckTimer = 0;

        // Configure based on type
        // 0: Basic, 1: Fast, 2: Power, 3: Armor
        switch (type) {
            case 0: // Basic
                this.speed = 75;
                this.hp = 1;
                this.bulletSpeed = 240;
                this.scoreValue = 100;
                this.color = '#bdc3c7';
                break;
            case 1: // Fast
                this.speed = 130;
                this.hp = 1;
                this.bulletSpeed = 260;
                this.scoreValue = 200;
                this.color = '#ecf0f1';
                break;
            case 2: // Power
                this.speed = 85;
                this.hp = 1;
                this.bulletSpeed = 380;
                this.scoreValue = 300;
                this.color = '#27ae60';
                break;
            case 3: // Armor (4 hits)
                this.speed = 75;
                this.hp = 4;
                this.bulletSpeed = 250;
                this.scoreValue = 400;
                this.color = '#2ecc71';
                break;
        }

        this.maxHp = this.hp;
    }

    update(dt, map, otherTanks, targetEagle, targetPlayer, isFrozen = false) {
        this.bullets = this.bullets.filter(b => b.alive);
        if (isFrozen) return;

        this.updateAnimation(dt);

        this.shootTimer -= dt;
        this.aiChangeDirTimer -= dt;

        // Stuck watchdog: detects if enemy stopped against an obstacle
        const distMoved = Math.hypot(this.x - this.lastX, this.y - this.lastY);
        if (distMoved < 0.4) {
            this.stuckTimer += dt;
        } else {
            this.stuckTimer = 0;
            this.lastX = this.x;
            this.lastY = this.y;
        }

        // If stuck for 0.25s or timer expired, pick a new valid direction
        if (this.stuckTimer > 0.25 || this.aiChangeDirTimer <= 0) {
            this.pickSmartDirection(map, otherTanks, targetEagle, targetPlayer, this.stuckTimer > 0.25);
            this.stuckTimer = 0;
            this.aiChangeDirTimer = 1.0 + Math.random() * 2.0;
        }

        // Move forward
        const step = this.speed * dt;
        if (!this.tryMove(this.dir, step, map, otherTanks)) {
            // Hit obstacle: immediately pick a new open direction!
            this.pickSmartDirection(map, otherTanks, targetEagle, targetPlayer, true);
            // 45% chance: shoot obstacle if brick in front!
            if (Math.random() < 0.45) {
                this.shoot();
            }
        }

        // Shooting cadence
        if (this.shootTimer <= 0) {
            this.shoot();
            this.shootTimer = 0.6 + Math.random() * 1.0;
        }
    }

    pickSmartDirection(map, otherTanks, targetEagle, targetPlayer, hitWall = false) {
        const allDirs = [DIR.UP, DIR.RIGHT, DIR.DOWN, DIR.LEFT];
        const stepTest = 8;

        // Find directions that are physically open
        const openDirs = allDirs.filter(d => {
            const vec = DIR_VECTORS[d];
            return !this.checkPositionCollision(this.x + vec.x * stepTest, this.y + vec.y * stepTest, map, otherTanks);
        });

        // If hit a wall, exclude current direction from openDirs if possible
        let candidates = openDirs;
        if (hitWall && openDirs.length > 1) {
            candidates = openDirs.filter(d => d !== this.dir);
        }

        if (candidates.length === 0) {
            // All adjacent paths blocked, try turning 90 degrees or reverse
            const opposite = (this.dir + 2) % 4;
            const left = (this.dir + 3) % 4;
            const right = (this.dir + 1) % 4;
            const fallbacks = [left, right, opposite];
            this.dir = fallbacks[Math.floor(Math.random() * fallbacks.length)];
            return;
        }

        // Build weighted chances among valid open candidates
        // We want enemies to wander side-to-side, hunt the player, and head towards the eagle!
        const weights = candidates.map(d => {
            let w = 4; // Base chance to patrol in open direction (side-to-side)
            const vec = DIR_VECTORS[d];

            // Bonus if moving towards Eagle (down / center)
            if (targetEagle) {
                if (vec.y > 0 && this.y < targetEagle.y) w += 3;
                if (vec.x > 0 && this.x < targetEagle.x - 20) w += 2;
                if (vec.x < 0 && this.x > targetEagle.x + 20) w += 2;
            }

            // Bonus if moving towards Player
            if (targetPlayer) {
                if (vec.y > 0 && this.y < targetPlayer.y) w += 2;
                if (vec.y < 0 && this.y > targetPlayer.y) w += 2;
                if (vec.x > 0 && this.x < targetPlayer.x) w += 2;
                if (vec.x < 0 && this.x > targetPlayer.x) w += 2;
            }

            // If hit wall, prefer 90-degree turn over continuing straight
            if (hitWall && d !== this.dir && d !== (this.dir + 2) % 4) {
                w += 4;
            }

            return w;
        });

        const totalW = weights.reduce((a, b) => a + b, 0);
        let roll = Math.random() * totalW;
        for (let i = 0; i < candidates.length; i++) {
            if (roll < weights[i]) {
                this.dir = candidates[i];
                return;
            }
            roll -= weights[i];
        }

        this.dir = candidates[0];
    }

    shoot() {
        if (this.bullets.length >= 1) return null;

        let bx = this.x + this.width / 2;
        let by = this.y + this.height / 2;
        const offset = this.width / 2 + 4;
        const vec = DIR_VECTORS[this.dir];

        bx += vec.x * offset;
        by += vec.y * offset;

        const bullet = new Bullet(bx, by, this.dir, this.bulletSpeed, 1, 'enemy');
        this.bullets.push(bullet);
        return bullet;
    }

    takeHit() {
        this.hp--;
        if (this.hp <= 0) {
            this.alive = false;
            return true; // Destroyed
        }
        return false;
    }

    draw(ctx) {
        const x = Math.round(this.x);
        const y = Math.round(this.y);
        const s = this.width;

        ctx.save();
        ctx.translate(x + s / 2, y + s / 2);
        ctx.rotate((this.dir * 90) * Math.PI / 180);

        // Determine armor color based on remaining HP
        let bodyColor = this.color;
        if (this.type === 3) { // Armor Tank
            if (this.hp === 4) bodyColor = '#2ecc71'; // Green
            else if (this.hp === 3) bodyColor = '#f1c40f'; // Yellow
            else if (this.hp === 2) bodyColor = '#e67e22'; // Orange
            else bodyColor = '#e74c3c'; // Red
        }

        // Flashing red if powerup carrier
        if (this.hasPowerup) {
            const flash = Math.floor(performance.now() / 150) % 2 === 0;
            if (flash) bodyColor = '#e74c3c';
        }

        // Tank Tracks
        ctx.fillStyle = '#34495e';
        ctx.fillRect(-s / 2, -s / 2, 7, s);
        ctx.fillRect(s / 2 - 7, -s / 2, 7, s);

        // Hull
        ctx.fillStyle = bodyColor;
        ctx.fillRect(-s / 2 + 6, -s / 2 + 3, s - 12, s - 6);

        // Turret
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();

        // Cannon Barrel
        ctx.fillStyle = '#bbb';
        const bLen = this.type === 2 ? 18 : 13;
        ctx.fillRect(-2, -s / 2 - (bLen - s / 2 + 3), 4, bLen);

        ctx.restore();
    }
}

class Coin {
    constructor(x, y, value = 25) {
        this.x = x;
        this.y = y;
        this.value = value;
        this.size = 18;
        this.lifeTime = 25; // 25 seconds
        this.alive = true;
        this.animTimer = Math.random() * 10;
        this.vx = 0;
        this.vy = 0;
    }

    update(dt, player) {
        this.lifeTime -= dt;
        if (this.lifeTime <= 0) {
            this.alive = false;
            return;
        }
        this.animTimer += dt * 6;

        // Magnet attraction towards player if magnet upgrade active
        if (player && player.alive && player.magnetRange > 0) {
            const dx = (player.x + player.width / 2) - this.x;
            const dy = (player.y + player.height / 2) - this.y;
            const dist = Math.hypot(dx, dy);

            if (dist < player.magnetRange && dist > 1) {
                const pullSpeed = 240 * (1 - dist / (player.magnetRange * 1.4));
                this.vx = (dx / dist) * Math.max(pullSpeed, 80);
                this.vy = (dy / dist) * Math.max(pullSpeed, 80);
                this.x += this.vx * dt;
                this.y += this.vy * dt;
            }
        }
    }

    getBounds() {
        return {
            left: this.x - this.size / 2,
            right: this.x + this.size / 2,
            top: this.y - this.size / 2,
            bottom: this.y + this.size / 2
        };
    }

    draw(ctx) {
        if (this.lifeTime < 4 && Math.floor(performance.now() / 150) % 2 === 0) return;

        const cx = Math.round(this.x);
        const cy = Math.round(this.y);
        const scaleX = Math.abs(Math.sin(this.animTimer)); // 3D spinning coin effect

        ctx.save();
        ctx.translate(cx, cy);

        // Gold coin body
        ctx.fillStyle = '#f1c40f';
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(2, 7 * scaleX), 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#d35400';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Inner coin core
        if (scaleX > 0.4) {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 8px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('$', 0, 0.5);
        }

        ctx.restore();
    }
}

class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'STAR', 'HELMET', 'BOMB', 'CLOCK', 'SHOVEL', 'TANK', 'GUN'
        this.size = 28;
        this.alive = true;
        this.lifeTime = 30; // 30 seconds before despawn
        this.blink = false;
    }

    update(dt) {
        this.lifeTime -= dt;
        if (this.lifeTime <= 0) {
            this.alive = false;
        }
        this.blink = this.lifeTime < 5 && Math.floor(performance.now() / 150) % 2 === 0;
    }

    getBounds() {
        return {
            left: this.x,
            right: this.x + this.size,
            top: this.y,
            bottom: this.y + this.size
        };
    }

    draw(ctx) {
        if (this.blink) return;

        const cx = this.x + this.size / 2;
        const cy = this.y + this.size / 2;

        // Draw glowing background square
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x, this.y, this.size, this.size);

        ctx.strokeStyle = '#f1c40f';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, this.y, this.size, this.size);

        // Icon rendering
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        let icon = '⭐';
        if (this.type === 'HELMET') icon = '🛡️';
        else if (this.type === 'BOMB') icon = '💣';
        else if (this.type === 'CLOCK') icon = '⏱️';
        else if (this.type === 'SHOVEL') icon = '⛏️';
        else if (this.type === 'TANK') icon = '🎖️';
        else if (this.type === 'GUN') icon = '⚡';

        ctx.fillText(icon, cx, cy);
    }
}

class Explosion {
    constructor(x, y, isLarge = false) {
        this.x = x;
        this.y = y;
        this.isLarge = isLarge;
        this.timer = 0;
        this.duration = isLarge ? 0.35 : 0.2;
        this.alive = true;
    }

    update(dt) {
        this.timer += dt;
        if (this.timer >= this.duration) {
            this.alive = false;
        }
    }

    draw(ctx) {
        const progress = this.timer / this.duration;
        const radius = (this.isLarge ? 28 : 14) * (0.4 + progress * 0.8);

        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);

        if (progress < 0.3) {
            ctx.fillStyle = '#ffffff';
        } else if (progress < 0.6) {
            ctx.fillStyle = '#f39c12';
        } else {
            ctx.fillStyle = '#e74c3c';
        }
        ctx.fill();

        // Inner fire
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();

        ctx.restore();
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 160;
        this.vy = (Math.random() - 0.5) * 160;
        this.color = color;
        this.life = 0.25 + Math.random() * 0.2;
        this.maxLife = this.life;
        this.size = 2 + Math.random() * 3;
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= dt;
    }

    draw(ctx) {
        if (this.life <= 0) return;
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.restore();
    }
}

// Global entity exports
window.Bullet = Bullet;
window.Tank = Tank;
window.PlayerTank = PlayerTank;
window.EnemyTank = EnemyTank;
window.Coin = Coin;
window.PowerUp = PowerUp;
window.Explosion = Explosion;
window.Particle = Particle;
