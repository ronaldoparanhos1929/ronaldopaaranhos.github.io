/**
 * BATTLE CITY - Core Game Engine
 * Loop, State Machine, Rendering, Collisions & Audio integration
 */

const GAME_STATES = {
    MENU: 'MENU',
    STAGE_INTRO: 'STAGE_INTRO',
    PLAYING: 'PLAYING',
    STAGE_CLEAR: 'STAGE_CLEAR',
    GAME_OVER: 'GAME_OVER',
    PAUSED: 'PAUSED'
};
window.GAME_STATES = GAME_STATES;

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = MAP_WIDTH * TILE_SIZE;   // 26 * 24 = 624
        this.canvas.height = MAP_HEIGHT * TILE_SIZE; // 26 * 24 = 624

        this.state = GAME_STATES.MENU;
        this.stage = 1;
        this.score = 0;
        this.map = window.levelManager ? window.levelManager.generateStageMap(1) : [];
        this.player = null;
        this.enemies = [];
        this.enemyQueue = [];
        this.bullets = [];
        this.powerups = [];
        this.coins = [];
        this.explosions = [];
        this.particles = [];
        this.spawnPoints = [
            { x: 0 * TILE_SIZE, y: 0 },
            { x: 12 * TILE_SIZE, y: 0 },
            { x: 24 * TILE_SIZE, y: 0 }
        ];
        this.spawnIndex = 0;
        this.spawnTimer = 0;
        this.spawnAnimationQueue = []; // [{ x, y, type, hasPowerup, timer }]

        // Active Powerup Buff Timers
        this.freezeTimer = 0;
        this.shovelTimer = 0;
        this.shovelOriginalBricks = [];

        // Game Loop Timing
        this.lastTime = 0;
        this.keys = {};
        this.inputDirection = null;
        this.isShootPressed = false;

        // Current Run Statistics
        this.runStats = {
            stage: 1,
            score: 0,
            kills: { basic: 0, fast: 0, power: 0, armor: 0 },
            powerupsCollected: 0,
            shotsFired: 0,
            shotsHit: 0
        };

        // State Machine Timers
        this.stateTimer = 0;
        this.tallyStep = 0;
        this.tallyCounts = { basic: 0, fast: 0, power: 0, armor: 0 };
        this.tallyPoints = 0;

        this.initInput();
    }

    initInput() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;

            // Audio unlocking on first keypress
            window.retroAudio.init();

            if (e.code === 'KeyP' || e.code === 'Escape') {
                this.togglePause();
            }

            // Quick Hotkeys for Abilities and Weapons
            if (this.state === GAME_STATES.PLAYING) {
                if (e.code === 'KeyQ') {
                    this.triggerAirstrike();
                }
                if (e.code === 'KeyE') {
                    this.triggerEmergencyShield();
                }
                if (e.code === 'Tab' || e.code === 'KeyF') {
                    e.preventDefault();
                    this.switchPlayerWeapon();
                }
                if (e.code === 'Digit1') this.switchPlayerWeapon('cannon');
                if (e.code === 'Digit2') this.switchPlayerWeapon('twin');
                if (e.code === 'Digit3') this.switchPlayerWeapon('spread');
                if (e.code === 'Digit4') this.switchPlayerWeapon('laser');
                if (e.code === 'Digit5') this.switchPlayerWeapon('missile');
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    togglePause() {
        if (this.state === GAME_STATES.PLAYING) {
            this.state = GAME_STATES.PAUSED;
            window.retroAudio.stopEngine();
            if (window.uiManager) window.uiManager.showPauseMenu(true);
        } else if (this.state === GAME_STATES.PAUSED) {
            this.state = GAME_STATES.PLAYING;
            if (window.uiManager) window.uiManager.showPauseMenu(false);
        }
    }

    startNewGame(startingStage = 1) {
        window.retroAudio.init();
        this.stage = Math.max(1, startingStage);
        this.score = 0;
        this.runStats = {
            stage: this.stage,
            score: 0,
            kills: { basic: 0, fast: 0, power: 0, armor: 0 },
            powerupsCollected: 0,
            shotsFired: 0,
            shotsHit: 0
        };

        const user = window.storageManager.getActiveUser();
        const userColor = user ? user.color : '#f1c40f';
        this.player = new PlayerTank(8 * TILE_SIZE, 24 * TILE_SIZE, userColor);

        this.loadStage(this.stage);
    }

    loadStage(stageNumber) {
        this.stage = stageNumber;
        this.runStats.stage = this.stage;
        this.map = window.levelManager.generateStageMap(this.stage);
        this.enemyQueue = window.levelManager.generateEnemyQueue(this.stage);
        this.enemies = [];
        this.bullets = [];
        this.powerups = [];
        this.coins = [];
        this.explosions = [];
        this.particles = [];
        this.spawnAnimationQueue = [];
        this.spawnTimer = 1.0;
        this.spawnIndex = 0;
        this.freezeTimer = 0;
        this.shovelTimer = 0;

        if (this.player) {
            const user = window.storageManager.getActiveUser();
            if (user) {
                this.player.applyAccountUpgrades(user);
                // Base defense bunker upgrade
                if (user.upgrades && user.upgrades.baseDefense > 0) {
                    this.setShovelTiles(TILES.STEEL);
                    this.shovelTimer = user.upgrades.baseDefense * 45; // 45s per level of steel base
                }
            }
            this.player.resetPosition(8 * TILE_SIZE, 24 * TILE_SIZE);
            this.player.bullets = [];
        }

        this.state = GAME_STATES.STAGE_INTRO;
        this.stateTimer = 1.8;
        window.retroAudio.playStageStart();

        if (window.uiManager) {
            window.uiManager.updateHUD();
        }
    }

    startLoop() {
        this.lastTime = performance.now();
        requestAnimationFrame((time) => this.loop(time));
    }

    loop(currentTime) {
        try {
            let dt = (currentTime - this.lastTime) / 1000;
            this.lastTime = currentTime;

            // Cap dt to prevent tunneling on lag spikes
            if (dt > 0.1) dt = 0.1;

            this.update(dt);
            this.render();
        } catch (err) {
            console.error("Game loop error:", err);
        }

        requestAnimationFrame((time) => this.loop(time));
    }

    update(dt) {
        switch (this.state) {
            case GAME_STATES.STAGE_INTRO:
                this.updateStageIntro(dt);
                break;
            case GAME_STATES.PLAYING:
                this.updatePlaying(dt);
                break;
            case GAME_STATES.STAGE_CLEAR:
                this.updateStageClear(dt);
                break;
            case GAME_STATES.GAME_OVER:
                this.updateGameOver(dt);
                break;
            case GAME_STATES.PAUSED:
                break;
        }
    }

    updateStageIntro(dt) {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
            this.state = GAME_STATES.PLAYING;
            window.retroAudio.startEngine();
        }
    }

    updatePlaying(dt) {
        // 1. Process Player Input
        this.handlePlayerInput(dt);

        // 2. Spawn Enemies
        this.updateEnemySpawning(dt);

        // 3. Update Timers (Freeze & Shovel)
        if (this.freezeTimer > 0) {
            this.freezeTimer -= dt;
        }
        if (this.shovelTimer > 0) {
            this.shovelTimer -= dt;
            if (this.shovelTimer < 4.0 && this.shovelTimer > 0) {
                // Flash between Steel and Brick when timer is expiring
                const flash = Math.floor(this.shovelTimer * 4) % 2 === 0;
                this.setShovelTiles(flash ? TILES.STEEL : TILES.BRICK);
            }
            if (this.shovelTimer <= 0) {
                this.revertShovelBase();
            }
        }

        // 4. Update Player
        if (this.player && this.player.alive) {
            this.player.update(dt, this.map, this.enemies);
        }

        // 5. Update Enemies
        const eaglePos = { x: 12.5 * TILE_SIZE, y: 24.5 * TILE_SIZE };
        const playerPos = this.player ? { x: this.player.x, y: this.player.y } : null;

        for (const enemy of this.enemies) {
            if (enemy.alive) {
                enemy.update(dt, this.map, [this.player, ...this.enemies], eaglePos, playerPos, this.freezeTimer > 0);
            }
        }

        // 6. Update Bullets & Collisions
        this.updateBullets(dt);

        // 7. Update Power-ups
        for (const p of this.powerups) {
            p.update(dt);
            // Check pickup with player
            if (this.player && this.player.alive && p.alive) {
                const pb = p.getBounds();
                const tb = this.player.getBounds();
                if (pb.left < tb.right && pb.right > tb.left &&
                    pb.top < tb.bottom && pb.bottom > tb.top) {
                    p.alive = false;
                    this.applyPowerup(p.type);
                }
            }
        }
        this.powerups = this.powerups.filter(p => p.alive);

        // 8. Update Coins & Magnet Pull
        for (const c of this.coins) {
            c.update(dt, this.player);
            if (this.player && this.player.alive && c.alive) {
                const cb = c.getBounds();
                const tb = this.player.getBounds(this.player.x, this.player.y, 2);
                if (cb.left < tb.right && cb.right > tb.left &&
                    cb.top < tb.bottom && cb.bottom > tb.top) {
                    c.alive = false;
                    window.storageManager.addCoins(c.value);
                    window.retroAudio.playCoin();
                    this.spawnCoinSparkles(c.x, c.y);
                    if (window.uiManager) window.uiManager.updateHUD();
                }
            }
        }
        this.coins = this.coins.filter(c => c.alive);

        // 9. Update Explosions & Particles
        this.explosions.forEach(e => e.update(dt));
        this.explosions = this.explosions.filter(e => e.alive);

        this.particles.forEach(p => p.update(dt));
        this.particles = this.particles.filter(p => p.life > 0);

        // Clean dead enemies
        this.enemies = this.enemies.filter(e => e.alive);

        // 9. Stage Clear Condition: All 20 enemies defeated!
        if (this.enemyQueue.length === 0 &&
            this.enemies.length === 0 &&
            this.spawnAnimationQueue.length === 0 &&
            this.player && this.player.alive) {
            this.startStageClear();
        }

        if (window.uiManager) {
            window.uiManager.updateHUD();
        }
    }

    handlePlayerInput(dt) {
        if (!this.player || !this.player.alive) return;

        let moveDir = null;
        if (this.keys['ArrowUp'] || this.keys['KeyW']) moveDir = DIR.UP;
        else if (this.keys['ArrowRight'] || this.keys['KeyD']) moveDir = DIR.RIGHT;
        else if (this.keys['ArrowDown'] || this.keys['KeyS']) moveDir = DIR.DOWN;
        else if (this.keys['ArrowLeft'] || this.keys['KeyA']) moveDir = DIR.LEFT;

        // Mobile touch input override if active
        if (this.inputDirection !== null) {
            moveDir = this.inputDirection;
        }

        if (moveDir !== null) {
            this.player.move(moveDir, dt, this.map, this.enemies);
            window.retroAudio.setEngineMoving(true);
        } else {
            this.player.isMoving = false;
            window.retroAudio.setEngineMoving(false);
        }

        // Shooting
        if ((this.keys['Space'] || this.keys['KeyJ'] || this.isShootPressed)) {
            const created = this.player.shoot();
            if (created && created.length) {
                for (const b of created) {
                    this.bullets.push(b);
                }
                this.runStats.shotsFired += created.length;
            }
        }
    }

    updateEnemySpawning(dt) {
        // Update spawning portals
        for (const spawn of this.spawnAnimationQueue) {
            spawn.timer -= dt;
            if (spawn.timer <= 0) {
                const enemy = new EnemyTank(spawn.x, spawn.y, spawn.type, spawn.hasPowerup);
                this.enemies.push(enemy);
            }
        }
        this.spawnAnimationQueue = this.spawnAnimationQueue.filter(s => s.timer > 0);

        // Maximum concurrent active enemies is 4 (classic Battle City rule)
        const maxOnScreen = 4;
        if (this.enemies.length + this.spawnAnimationQueue.length < maxOnScreen && this.enemyQueue.length > 0) {
            this.spawnTimer -= dt;
            if (this.spawnTimer <= 0) {
                const enemyData = this.enemyQueue.shift();
                const sp = this.spawnPoints[this.spawnIndex];
                this.spawnIndex = (this.spawnIndex + 1) % this.spawnPoints.length;

                this.spawnAnimationQueue.push({
                    x: sp.x,
                    y: sp.y,
                    type: enemyData.type,
                    hasPowerup: enemyData.hasPowerup,
                    timer: 1.2
                });

                this.spawnTimer = 2.0;
            }
        }
    }

    updateBullets(dt) {
        // Collect bullets from enemies
        for (const enemy of this.enemies) {
            for (const b of enemy.bullets) {
                if (b.alive && !this.bullets.includes(b)) {
                    this.bullets.push(b);
                }
            }
        }

        for (const bullet of this.bullets) {
            if (!bullet.alive) continue;
            bullet.update(dt);

            // 1. Bullet vs Map Tiles
            this.checkBulletTileCollisions(bullet);

            // 2. Bullet vs Tanks
            this.checkBulletTankCollisions(bullet);

            // 3. Bullet vs Bullets
            this.checkBulletBulletCollisions(bullet);
        }

        this.bullets = this.bullets.filter(b => b.alive);
    }

    checkBulletTileCollisions(bullet) {
        const tx = Math.floor(bullet.x / TILE_SIZE);
        const ty = Math.floor(bullet.y / TILE_SIZE);

        if (tx < 0 || tx >= MAP_WIDTH || ty < 0 || ty >= MAP_HEIGHT) {
            bullet.alive = false;
            return;
        }

        const tile = this.map[ty][tx];

        // Missile detonates on any solid tile!
        if (bullet.type === 'missile' && (tile === TILES.BRICK || tile === TILES.STEEL)) {
            bullet.alive = false;
            this.detonateMissileExplosion(bullet.x, bullet.y, 45);
            return;
        }

        // Brick Hit
        if (tile === TILES.BRICK) {
            this.map[ty][tx] = TILES.EMPTY;
            if (bullet.type === 'laser') {
                bullet.pierceCount--;
                if (bullet.pierceCount <= 0) bullet.alive = false;
            } else {
                bullet.alive = false;
            }
            this.spawnBrickParticles(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2);
            window.retroAudio.playBrickHit();
            this.explosions.push(new Explosion(bullet.x, bullet.y, false));
            return;
        }

        // Steel Hit
        if (tile === TILES.STEEL) {
            bullet.alive = false;
            if (bullet.power >= 2) {
                // Tier 4 tank punches through steel!
                this.map[ty][tx] = TILES.EMPTY;
                this.spawnSteelParticles(tx * TILE_SIZE + TILE_SIZE / 2, ty * TILE_SIZE + TILE_SIZE / 2);
                window.retroAudio.playBrickHit();
                this.explosions.push(new Explosion(bullet.x, bullet.y, false));
            } else {
                this.spawnSteelParticles(bullet.x, bullet.y);
                window.retroAudio.playSteelHit();
                this.explosions.push(new Explosion(bullet.x, bullet.y, false));
            }
            return;
        }

        // Eagle Hit (GAME OVER!)
        if (tile === TILES.EAGLE) {
            bullet.alive = false;
            this.destroyEagle();
            return;
        }
    }

    checkBulletTankCollisions(bullet) {
        if (!bullet.alive) return;
        const bb = bullet.getBounds();

        // Player shooting Enemy
        if (bullet.owner === 'player') {
            for (const enemy of this.enemies) {
                if (!enemy.alive) continue;
                const b = enemy.getBounds(enemy.x, enemy.y, 1);
                if (bb.left < b.right && bb.right > b.left &&
                    bb.top < b.bottom && bb.bottom > b.top) {

                    this.runStats.shotsHit++;

                    if (bullet.type === 'missile') {
                        bullet.alive = false;
                        this.detonateMissileExplosion(bullet.x, bullet.y, 45);
                        return;
                    }

                    if (bullet.type === 'laser') {
                        bullet.pierceCount--;
                        if (bullet.pierceCount <= 0) bullet.alive = false;
                    } else {
                        bullet.alive = false;
                    }

                    const destroyed = enemy.takeHit();
                    if (destroyed) {
                        this.score += enemy.scoreValue;
                        this.runStats.score = this.score;

                        // Tally kills
                        const typeNames = ['basic', 'fast', 'power', 'armor'];
                        this.runStats.kills[typeNames[enemy.type]]++;

                        window.retroAudio.playExplosion(true);
                        this.explosions.push(new Explosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, true));

                        // Drop coin!
                        const coinValues = [15, 25, 40, 60];
                        const coinVal = coinValues[enemy.type] || 25;
                        this.coins.push(new Coin(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, coinVal));

                        // Spawn Power-up if it was a carrier tank!
                        if (enemy.hasPowerup) {
                            this.spawnPowerup(enemy.x, enemy.y);
                        }
                    } else {
                        window.retroAudio.playSteelHit();
                        this.explosions.push(new Explosion(bullet.x, bullet.y, false));
                    }
                    if (bullet.type !== 'laser') break;
                }
            }
        }

        // Enemy shooting Player
        if (bullet.owner === 'enemy') {
            if (this.player && this.player.alive) {
                const b = this.player.getBounds(this.player.x, this.player.y, 1);
                if (bb.left < b.right && bb.right > b.left &&
                    bb.top < b.bottom && bb.bottom > b.top) {

                    bullet.alive = false;

                    if (this.player.shieldTimer > 0) {
                        window.retroAudio.playSteelHit();
                        this.explosions.push(new Explosion(bullet.x, bullet.y, false));
                    } else {
                        const lostLife = this.player.takeHit();
                        if (lostLife) {
                            this.playerHit();
                        } else {
                            this.explosions.push(new Explosion(bullet.x, bullet.y, false));
                        }
                    }
                }
            }
        }
    }

    checkBulletBulletCollisions(bullet) {
        if (!bullet.alive) return;
        for (const other of this.bullets) {
            if (other === bullet || !other.alive) continue;
            // Opposite owners cancel out!
            if (bullet.owner !== other.owner) {
                const dist = Math.hypot(bullet.x - other.x, bullet.y - other.y);
                if (dist < 10) {
                    bullet.alive = false;
                    other.alive = false;
                    window.retroAudio.playSteelHit();
                    this.explosions.push(new Explosion((bullet.x + other.x) / 2, (bullet.y + other.y) / 2, false));
                    break;
                }
            }
        }
    }

    playerHit() {
        this.player.lives--;
        window.retroAudio.playExplosion(true);
        this.explosions.push(new Explosion(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2, true));

        if (this.player.lives > 0) {
            this.player.tier = 1;
            this.player.resetPosition(8 * TILE_SIZE, 24 * TILE_SIZE);
        } else {
            this.player.alive = false;
            this.triggerGameOver('Suas vidas acabaram!');
        }
    }

    destroyEagle() {
        // Set eagle tiles to destroyed
        this.map[24][12] = TILES.DESTROYED_EAGLE;
        this.map[24][13] = TILES.DESTROYED_EAGLE;
        this.map[25][12] = TILES.DESTROYED_EAGLE;
        this.map[25][13] = TILES.DESTROYED_EAGLE;

        this.explosions.push(new Explosion(13 * TILE_SIZE, 25 * TILE_SIZE, true));
        window.retroAudio.playBaseDestroyed();
        this.triggerGameOver('A base de comando foi destruída!');
    }

    spawnPowerup(nearX, nearY) {
        const types = ['STAR', 'HELMET', 'BOMB', 'CLOCK', 'SHOVEL', 'TANK', 'GUN'];
        const weights = [0.3, 0.2, 0.15, 0.15, 0.1, 0.08, 0.02];
        let roll = Math.random();
        let selectedType = 'STAR';

        for (let i = 0; i < types.length; i++) {
            if (roll < weights[i]) {
                selectedType = types[i];
                break;
            }
            roll -= weights[i];
        }

        // Clamp to map boundaries
        const px = Math.max(TILE_SIZE * 2, Math.min(TILE_SIZE * 22, nearX));
        const py = Math.max(TILE_SIZE * 2, Math.min(TILE_SIZE * 22, nearY));

        this.powerups.push(new PowerUp(px, py, selectedType));
        window.retroAudio.playPowerupSpawn();
    }

    applyPowerup(type) {
        this.score += 500;
        this.runStats.score = this.score;
        this.runStats.powerupsCollected++;
        window.retroAudio.playPowerupPick();

        if (type === 'STAR') {
            this.player.upgrade();
        } else if (type === 'HELMET') {
            this.player.shieldTimer = 12.0;
        } else if (type === 'BOMB') {
            // Destroy all active enemies
            for (const enemy of this.enemies) {
                if (enemy.alive) {
                    enemy.alive = false;
                    this.score += enemy.scoreValue;
                    const typeNames = ['basic', 'fast', 'power', 'armor'];
                    this.runStats.kills[typeNames[enemy.type]]++;
                    this.explosions.push(new Explosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, true));
                }
            }
            window.retroAudio.playExplosion(true);
        } else if (type === 'CLOCK') {
            this.freezeTimer = 10.0; // Freeze enemies for 10 seconds
        } else if (type === 'SHOVEL') {
            this.activateShovel();
        } else if (type === 'TANK') {
            this.player.lives++;
            window.retroAudio.playExtraLife();
        } else if (type === 'GUN') {
            this.player.tier = 4;
            this.player.speed = 135;
        }

        if (window.uiManager) {
            window.uiManager.showFloatingToast(`+500 Power-up: ${type}!`);
        }
    }

    activateShovel() {
        this.shovelTimer = 20.0;
        this.setShovelTiles(TILES.STEEL);
    }

    revertShovelBase() {
        this.setShovelTiles(TILES.BRICK);
    }

    setShovelTiles(tileType) {
        const coords = [
            [23, 11], [23, 12], [23, 13], [23, 14],
            [24, 11], [24, 14],
            [25, 11], [25, 14]
        ];
        coords.forEach(([ty, tx]) => {
            // Only toggle if not destroyed
            if (this.map[ty] && (this.map[ty][tx] === TILES.STEEL || this.map[ty][tx] === TILES.BRICK)) {
                this.map[ty][tx] = tileType;
            }
        });
    }

    spawnBrickParticles(x, y) {
        for (let i = 0; i < 8; i++) {
            this.particles.push(new Particle(x, y, '#d35400'));
        }
    }

    spawnSteelParticles(x, y) {
        for (let i = 0; i < 8; i++) {
            this.particles.push(new Particle(x, y, '#ecf0f1'));
        }
    }

    startStageClear() {
        this.state = GAME_STATES.STAGE_CLEAR;
        this.stateTimer = 0.4;
        this.tallyStep = 0;
        this.tallyCounts = { basic: 0, fast: 0, power: 0, armor: 0 };
        this.tallyPoints = 0;
        window.retroAudio.stopEngine();

        // Bonus Coins for Clearing Stage!
        const clearCoins = 100 + this.stage * 15;
        window.storageManager.addCoins(clearCoins);
        this.runStats.stageClearCoins = clearCoins;

        // Save progress immediately
        const newlyUnlocked = window.storageManager.updateStatsAfterGame({
            score: this.score,
            stageReached: this.stage + 1,
            isWin: true,
            isGameOver: false,
            kills: this.runStats.kills,
            powerups: this.runStats.powerupsCollected,
            shots: this.runStats.shotsFired,
            hits: this.runStats.shotsHit
        });

        if (newlyUnlocked && newlyUnlocked.length > 0 && window.uiManager) {
            newlyUnlocked.forEach(a => window.uiManager.showAchievementUnlocked(a));
        }

        if (window.uiManager) {
            window.uiManager.showStageClearTally(this.stage, this.runStats);
            window.uiManager.updateHUD();
        }
    }

    detonateMissileExplosion(cx, cy, radius = 45) {
        window.retroAudio.playExplosion(true);
        this.explosions.push(new Explosion(cx, cy, true));

        // Damage / destroy bricks in radius
        const minTx = Math.max(0, Math.floor((cx - radius) / TILE_SIZE));
        const maxTx = Math.min(MAP_WIDTH - 1, Math.floor((cx + radius) / TILE_SIZE));
        const minTy = Math.max(0, Math.floor((cy - radius) / TILE_SIZE));
        const maxTy = Math.min(MAP_HEIGHT - 1, Math.floor((cy + radius) / TILE_SIZE));

        for (let ty = minTy; ty <= maxTy; ty++) {
            for (let tx = minTx; tx <= maxTx; tx++) {
                const dist = Math.hypot((tx + 0.5) * TILE_SIZE - cx, (ty + 0.5) * TILE_SIZE - cy);
                if (dist <= radius) {
                    if (this.map[ty] && this.map[ty][tx] === TILES.BRICK) {
                        this.map[ty][tx] = TILES.EMPTY;
                        this.spawnBrickParticles((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE);
                    }
                }
            }
        }

        // Damage enemy tanks in radius
        for (const enemy of this.enemies) {
            if (!enemy.alive) continue;
            const dist = Math.hypot((enemy.x + enemy.width / 2) - cx, (enemy.y + enemy.height / 2) - cy);
            if (dist <= radius + enemy.width / 2) {
                const destroyed = enemy.takeHit();
                if (destroyed) {
                    this.score += enemy.scoreValue;
                    this.runStats.score = this.score;
                    const typeNames = ['basic', 'fast', 'power', 'armor'];
                    this.runStats.kills[typeNames[enemy.type]]++;
                    this.explosions.push(new Explosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, true));
                    const coinValues = [15, 25, 40, 60];
                    this.coins.push(new Coin(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, coinValues[enemy.type] || 25));
                }
            }
        }
    }

    triggerAirstrike() {
        const user = window.storageManager.getActiveUser();
        if (!user || !user.specialAbilities || (user.specialAbilities.airstrikeCharges || 0) <= 0) {
            if (window.uiManager) window.uiManager.showFloatingToast("Sem cargas de Ataque Aéreo! Compre na Oficina.");
            return;
        }
        user.specialAbilities.airstrikeCharges--;
        window.storageManager.saveAccounts();
        window.retroAudio.playAirstrike();

        if (window.uiManager) {
            window.uiManager.showFloatingToast("🚀 ATAQUE AÉREO CHAMADO!");
            window.uiManager.updateHUD();
        }

        for (let i = 0; i < 6; i++) {
            setTimeout(() => {
                const rx = 40 + Math.random() * (MAP_WIDTH * TILE_SIZE - 80);
                const ry = 40 + Math.random() * (MAP_HEIGHT * TILE_SIZE - 120);
                this.detonateMissileExplosion(rx, ry, 55);
            }, i * 150);
        }
    }

    triggerEmergencyShield() {
        const user = window.storageManager.getActiveUser();
        if (!user || !user.specialAbilities || (user.specialAbilities.shieldCharges || 0) <= 0) {
            if (window.uiManager) window.uiManager.showFloatingToast("Sem cargas de Escudo! Compre na Oficina.");
            return;
        }
        if (!this.player || !this.player.alive) return;
        user.specialAbilities.shieldCharges--;
        window.storageManager.saveAccounts();
        this.player.shieldTimer = 6.0; // 6 seconds invulnerability
        window.retroAudio.playShield();

        if (window.uiManager) {
            window.uiManager.showFloatingToast("🛡️ ESCUDO DE EMERGÊNCIA ATIVADO (6s)!");
            window.uiManager.updateHUD();
        }
    }

    switchPlayerWeapon(weaponId = null) {
        const user = window.storageManager.getActiveUser();
        if (!user || !this.player) return;
        const unlocked = user.unlockedWeapons || ['cannon'];
        if (unlocked.length <= 1 && !weaponId) return;

        let target = weaponId;
        if (!target) {
            const curIdx = unlocked.indexOf(this.player.weapon);
            const nextIdx = (curIdx + 1) % unlocked.length;
            target = unlocked[nextIdx];
        } else if (!unlocked.includes(target)) {
            return;
        }

        this.player.weapon = target;
        user.equippedWeapon = target;
        window.storageManager.saveAccounts();
        if (window.uiManager) {
            const wDef = window.WEAPONS_CATALOG ? window.WEAPONS_CATALOG[target] : null;
            if (wDef) {
                window.uiManager.showFloatingToast(`Arma: ${wDef.icon} ${wDef.name}`);
            }
            window.uiManager.updateHUD();
        }
    }

    spawnCoinSparkles(x, y) {
        for (let i = 0; i < 6; i++) {
            this.particles.push(new Particle(x, y, '#f1c40f'));
        }
    }

    advanceToNextStage() {
        this.stage++;
        this.loadStage(this.stage);
    }

    triggerGameOver(reason = 'Game Over') {
        this.state = GAME_STATES.GAME_OVER;
        this.stateTimer = 3.5;
        window.retroAudio.stopEngine();

        // Update stats
        const newlyUnlocked = window.storageManager.updateStatsAfterGame({
            score: this.score,
            stageReached: this.stage,
            isWin: false,
            isGameOver: true,
            kills: this.runStats.kills,
            powerups: this.runStats.powerupsCollected,
            shots: this.runStats.shotsFired,
            hits: this.runStats.shotsHit
        });

        if (newlyUnlocked && newlyUnlocked.length > 0 && window.uiManager) {
            newlyUnlocked.forEach(a => window.uiManager.showAchievementUnlocked(a));
        }

        if (window.uiManager) {
            window.uiManager.showGameOverModal(reason, this.score, this.stage);
        }
    }

    updateStageClear(dt) {
        // Tally screen logic handled by UI
    }

    updateGameOver(dt) {
        this.stateTimer -= dt;
    }

    // ==========================================
    // RENDERING
    // ==========================================

    render() {
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        if (!this.map || !this.map.length) return;

        // 1. Render Background & Ground (Water, Ice)
        this.renderGroundTiles();

        // 2. Render Destructible / Solid Blocks (Brick, Steel, Eagle)
        this.renderSolidTiles();

        // 3. Render Power-ups & Coins
        this.powerups.forEach(p => p.draw(this.ctx));
        this.coins.forEach(c => c.draw(this.ctx));

        // 4. Render Spawn Portals
        this.renderSpawnPortals();

        // 5. Render Tanks (Player & Enemies)
        if (this.player && this.player.alive) {
            this.player.draw(this.ctx);
        }
        this.enemies.forEach(e => e.draw(this.ctx));

        // 6. Render Bullets
        this.bullets.forEach(b => b.draw(this.ctx));

        // 7. Render High Canopy (Trees/Bushes) on top of tanks!
        this.renderCanopyTiles();

        // 8. Render Explosions & Particles
        this.particles.forEach(p => p.draw(this.ctx));
        this.explosions.forEach(e => e.draw(this.ctx));

        // 9. Overlay for Stage Intro Curtain
        if (this.state === GAME_STATES.STAGE_INTRO) {
            this.renderStageIntroOverlay();
        }
    }

    renderGroundTiles() {
        if (!this.map || !this.map.length) return;
        const time = performance.now() / 400;
        const waveOffset = Math.floor(time) % 2 === 0 ? 0 : 2;

        for (let y = 0; y < MAP_HEIGHT; y++) {
            if (!this.map[y]) continue;
            for (let x = 0; x < MAP_WIDTH; x++) {
                const tile = this.map[y][x];
                const px = x * TILE_SIZE;
                const py = y * TILE_SIZE;

                if (tile === TILES.WATER) {
                    // Deep blue water
                    this.ctx.fillStyle = '#1e3799';
                    this.ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

                    // Cyan ripples
                    this.ctx.fillStyle = '#00d2d3';
                    this.ctx.fillRect(px + waveOffset, py + 4, 8, 2);
                    this.ctx.fillRect(px + 12 - waveOffset, py + 14, 8, 2);
                } else if (tile === TILES.ICE) {
                    // Ice
                    this.ctx.fillStyle = '#74b9ff';
                    this.ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                    this.ctx.fillStyle = '#dfe6e9';
                    this.ctx.fillRect(px + 2, py + 2, 4, 4);
                    this.ctx.fillRect(px + 12, py + 12, 6, 2);
                }
            }
        }
    }

    renderSolidTiles() {
        if (!this.map || !this.map.length) return;
        for (let y = 0; y < MAP_HEIGHT; y++) {
            if (!this.map[y]) continue;
            for (let x = 0; x < MAP_WIDTH; x++) {
                const tile = this.map[y][x];
                const px = x * TILE_SIZE;
                const py = y * TILE_SIZE;

                if (tile === TILES.BRICK) {
                    this.drawBrickTile(px, py);
                } else if (tile === TILES.STEEL) {
                    this.drawSteelTile(px, py);
                } else if (tile === TILES.EAGLE) {
                    // Eagle is 2x2: only draw anchor at (12, 24)
                    if (x === 12 && y === 24) {
                        this.drawEagle(px, py, false);
                    }
                } else if (tile === TILES.DESTROYED_EAGLE) {
                    if (x === 12 && y === 24) {
                        this.drawEagle(px, py, true);
                    }
                }
            }
        }
    }

    drawBrickTile(x, y) {
        // Reddish brick with authentic Battle City pattern
        this.ctx.fillStyle = '#b33927';
        this.ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

        // Dark mortar lines
        this.ctx.fillStyle = '#2c2c54';
        this.ctx.fillRect(x, y + 11, TILE_SIZE, 2);
        this.ctx.fillRect(x, y + 22, TILE_SIZE, 2);

        // Vertical divider lines
        this.ctx.fillRect(x + 11, y, 2, 11);
        this.ctx.fillRect(x + 5, y + 12, 2, 10);
        this.ctx.fillRect(x + 17, y + 12, 2, 10);

        // Brick highlights
        this.ctx.fillStyle = '#d63031';
        this.ctx.fillRect(x + 1, y + 1, 9, 2);
        this.ctx.fillRect(x + 13, y + 1, 9, 2);
    }

    drawSteelTile(x, y) {
        // Light grey steel plate
        this.ctx.fillStyle = '#bdc3c7';
        this.ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

        // Inner plate bevel
        this.ctx.fillStyle = '#ecf0f1';
        this.ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

        // Dark steel border
        this.ctx.fillStyle = '#7f8c8d';
        this.ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);

        // Center white shine
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(x + 6, y + 6, 4, 4);
    }

    drawEagle(x, y, destroyed = false) {
        const s = TILE_SIZE * 2; // 48x48
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(x, y, s, s);

        if (!destroyed) {
            // Golden Eagle / Phoenix emblem
            this.ctx.fillStyle = '#f1c40f';
            // Head
            this.ctx.beginPath();
            this.ctx.arc(x + s / 2, y + 12, 8, 0, Math.PI * 2);
            this.ctx.fill();

            // Beak
            this.ctx.fillStyle = '#e67e22';
            this.ctx.beginPath();
            this.ctx.moveTo(x + s / 2 - 2, y + 8);
            this.ctx.lineTo(x + s / 2 + 2, y + 8);
            this.ctx.lineTo(x + s / 2, y + 4);
            this.ctx.fill();

            // Wings
            this.ctx.fillStyle = '#f39c12';
            this.ctx.beginPath();
            this.ctx.moveTo(x + s / 2, y + 18);
            this.ctx.lineTo(x + 6, y + 14);
            this.ctx.lineTo(x + 10, y + 36);
            this.ctx.lineTo(x + s / 2, y + 28);
            this.ctx.fill();

            this.ctx.beginPath();
            this.ctx.moveTo(x + s / 2, y + 18);
            this.ctx.lineTo(x + s - 6, y + 14);
            this.ctx.lineTo(x + s - 10, y + 36);
            this.ctx.lineTo(x + s / 2, y + 28);
            this.ctx.fill();

            // Center shield
            this.ctx.fillStyle = '#e74c3c';
            this.ctx.fillRect(x + s / 2 - 6, y + 20, 12, 14);

            // White star on shield
            this.ctx.fillStyle = '#fff';
            this.ctx.fillRect(x + s / 2 - 2, y + 24, 4, 4);
        } else {
            // Destroyed base (Broken flag / skull rubble)
            this.ctx.fillStyle = '#7f8c8d';
            this.ctx.fillRect(x + 8, y + 18, 32, 22);

            this.ctx.fillStyle = '#c0392b';
            this.ctx.font = '22px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('💀', x + s / 2, y + 32);
        }
    }

    renderCanopyTiles() {
        if (!this.map || !this.map.length) return;
        for (let y = 0; y < MAP_HEIGHT; y++) {
            if (!this.map[y]) continue;
            for (let x = 0; x < MAP_WIDTH; x++) {
                if (this.map[y][x] === TILES.BUSH) {
                    const px = x * TILE_SIZE;
                    const py = y * TILE_SIZE;

                    // Dense green foliage pattern
                    this.ctx.fillStyle = '#27ae60';
                    this.ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

                    this.ctx.fillStyle = '#2ecc71';
                    this.ctx.fillRect(px + 2, py + 2, 8, 8);
                    this.ctx.fillRect(px + 12, py + 12, 8, 8);

                    this.ctx.fillStyle = '#1e824c';
                    this.ctx.fillRect(px + 4, py + 14, 6, 6);
                    this.ctx.fillRect(px + 14, py + 4, 6, 6);
                }
            }
        }
    }

    renderSpawnPortals() {
        for (const spawn of this.spawnAnimationQueue) {
            const cx = spawn.x + TANK_SIZE / 2;
            const cy = spawn.y + TANK_SIZE / 2;
            const time = performance.now() / 60;
            const size = 10 + Math.sin(time) * 6;

            this.ctx.save();
            this.ctx.strokeStyle = Math.floor(time) % 2 === 0 ? '#fff' : '#f1c40f';
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.arc(cx, cy, size, 0, Math.PI * 2);
            this.ctx.stroke();

            // Star bursts
            this.ctx.fillStyle = '#fff';
            this.ctx.fillRect(cx - 2, cy - size - 4, 4, 4);
            this.ctx.fillRect(cx - 2, cy + size, 4, 4);
            this.ctx.fillRect(cx - size - 4, cy - 2, 4, 4);
            this.ctx.fillRect(cx + size, cy - 2, 4, 4);
            this.ctx.restore();
        }
    }

    renderStageIntroOverlay() {
        const w = this.canvas.width;
        const h = this.canvas.height;
        const remaining = Math.max(0, this.stateTimer);
        let curtainH = h / 2;

        if (remaining < 0.8) {
            // Curtains open up and down revealing the battlefield
            curtainH = (remaining / 0.8) * (h / 2);
        }

        if (curtainH > 0) {
            this.ctx.fillStyle = '#636e72';
            this.ctx.fillRect(0, 0, w, curtainH);
            this.ctx.fillRect(0, h - curtainH, w, curtainH);

            this.ctx.fillStyle = '#2d3436';
            this.ctx.fillRect(0, curtainH - 3, w, 3);
            this.ctx.fillRect(0, h - curtainH, w, 3);

            if (remaining >= 0.5) {
                this.ctx.fillStyle = '#fff';
                this.ctx.font = 'bold 24px "Press Start 2P", monospace, sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText(`STAGE ${this.stage}`, w / 2, h / 2 - 15);

                this.ctx.font = '12px "Press Start 2P", monospace, sans-serif';
                this.ctx.fillStyle = '#f1c40f';
                const user = window.storageManager.getActiveUser();
                const name = user ? user.username : 'PLAYER 1';
                this.ctx.fillText(name.toUpperCase(), w / 2, h / 2 + 25);
            }
        }
    }
}

// Global game instance
window.game = new Game();
