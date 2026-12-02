/**
 * BATTLE CITY / TANK 1990 - Infinite / 10,000+ Level Generator
 * Tile values:
 * 0: EMPTY
 * 1: BRICK (destructible)
 * 2: STEEL (indestructible / heavy cannon required)
 * 3: BUSH / TREES (tank & bullet passable, provides cover)
 * 4: WATER (bullet passable, tank impassable)
 * 5: ICE (slippery, tank slides)
 * 6: EAGLE (base alive)
 * 7: DESTROYED_EAGLE
 */

const TILES = {
    EMPTY: 0,
    BRICK: 1,
    STEEL: 2,
    BUSH: 3,
    WATER: 4,
    ICE: 5,
    EAGLE: 6,
    DESTROYED_EAGLE: 7
};

const MAP_WIDTH = 26;
const MAP_HEIGHT = 26;

window.TILES = TILES;
window.MAP_WIDTH = MAP_WIDTH;
window.MAP_HEIGHT = MAP_HEIGHT;

// Seeded PRNG (Mulberry32) for reproducible stages
class Mulberry32 {
    constructor(seed) {
        this.s = seed >>> 0;
    }
    next() {
        let t = this.s += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
    range(min, max) {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }
    choice(arr) {
        return arr[Math.floor(this.next() * arr.length)];
    }
}

class LevelManager {
    constructor() {
        this.currentStage = 1;
    }

    /**
     * Iconic NES Battle City Stage 1 layout (matches user reference picture!)
     */
    getStage1Map() {
        const map = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill(TILES.EMPTY));

        // Two vertical brick strips on top left
        for (let y = 2; y <= 10; y++) {
            map[y][2] = TILES.BRICK; map[y][3] = TILES.BRICK;
            map[y][6] = TILES.BRICK; map[y][7] = TILES.BRICK;
        }

        // Two vertical brick strips on top right (symmetrical)
        for (let y = 2; y <= 10; y++) {
            map[y][18] = TILES.BRICK; map[y][19] = TILES.BRICK;
            map[y][22] = TILES.BRICK; map[y][23] = TILES.BRICK;
        }

        // Center upper columns
        for (let y = 2; y <= 8; y++) {
            map[y][10] = TILES.BRICK; map[y][11] = TILES.BRICK;
            map[y][14] = TILES.BRICK; map[y][15] = TILES.BRICK;
        }

        // Center steel block
        map[6][12] = TILES.STEEL; map[6][13] = TILES.STEEL;
        map[7][12] = TILES.STEEL; map[7][13] = TILES.STEEL;

        // Middle horizontal blocks
        for (let x = 4; x <= 7; x++) {
            map[12][x] = TILES.BRICK; map[13][x] = TILES.BRICK;
        }
        for (let x = 18; x <= 21; x++) {
            map[12][x] = TILES.BRICK; map[13][x] = TILES.BRICK;
        }

        // Center small brick blocks
        map[10][10] = TILES.BRICK; map[10][11] = TILES.BRICK;
        map[11][10] = TILES.BRICK; map[11][11] = TILES.BRICK;
        map[10][14] = TILES.BRICK; map[10][15] = TILES.BRICK;
        map[11][14] = TILES.BRICK; map[11][15] = TILES.BRICK;

        // Middle U-shape fortress bricks
        for (let y = 14; y <= 19; y++) {
            map[y][10] = TILES.BRICK; map[y][11] = TILES.BRICK;
            map[y][14] = TILES.BRICK; map[y][15] = TILES.BRICK;
        }
        map[16][12] = TILES.BRICK; map[16][13] = TILES.BRICK;
        map[17][12] = TILES.BRICK; map[17][13] = TILES.BRICK;

        // Lower columns
        for (let y = 16; y <= 22; y++) {
            map[y][2] = TILES.BRICK; map[y][3] = TILES.BRICK;
            map[y][6] = TILES.BRICK; map[y][7] = TILES.BRICK;
            map[y][18] = TILES.BRICK; map[y][19] = TILES.BRICK;
            map[y][22] = TILES.BRICK; map[y][23] = TILES.BRICK;
        }

        this.placeBaseAndProtection(map);
        return map;
    }

    /**
     * Place Eagle and surrounding brick bunker
     */
    placeBaseAndProtection(map) {
        // Eagle at (12, 24) to (13, 25)
        map[24][12] = TILES.EAGLE;
        map[24][13] = TILES.EAGLE;
        map[25][12] = TILES.EAGLE;
        map[25][13] = TILES.EAGLE;

        // Standard brick protection around eagle
        map[23][11] = TILES.BRICK; map[23][12] = TILES.BRICK;
        map[23][13] = TILES.BRICK; map[23][14] = TILES.BRICK;
        map[24][11] = TILES.BRICK; map[24][14] = TILES.BRICK;
        map[25][11] = TILES.BRICK; map[25][14] = TILES.BRICK;
    }

    /**
     * Procedurally generate any stage from 1 to 99999+
     */
    generateStageMap(stageNumber) {
        if (stageNumber === 1) {
            return this.getStage1Map();
        }

        const rng = new Mulberry32(stageNumber * 31337 + 777);
        const map = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill(TILES.EMPTY));

        // Determine Theme Architecture
        const themes = [
            'SYMMETRIC_COLUMNS',
            'FORTRESS_BUNKER',
            'RIVER_CROSSINGS',
            'FOREST_MAZE',
            'ICE_CORRIDORS',
            'CHECKERBOARD_COMBAT',
            'HEAVY_BASTION'
        ];
        const themeIndex = (stageNumber - 2) % themes.length;
        const theme = themes[themeIndex];

        // Density parameters based on stage number
        const density = Math.min(0.38, 0.22 + (stageNumber % 50) * 0.003);
        const hasWater = stageNumber >= 3 && (theme === 'RIVER_CROSSINGS' || rng.next() > 0.6);
        const hasIce = stageNumber >= 5 && (theme === 'ICE_CORRIDORS' || rng.next() > 0.65);
        const hasBushes = stageNumber >= 2 && (theme === 'FOREST_MAZE' || rng.next() > 0.4);
        const steelChance = Math.min(0.22, 0.05 + Math.floor(stageNumber / 5) * 0.015);

        // Generation via 2x2 blocks for authentic Battle City granularity
        for (let by = 1; by < 11; by++) { // Y blocks from 1 to 10 (each 2 tiles)
            for (let bx = 0; bx < 7; bx++) { // Symmetrical X blocks (0 to 6)
                // Exclude Spawns (Top spawns: bx=0, bx=6, and base below)
                if (by <= 1 && (bx === 0 || bx === 6)) continue;
                if (by >= 9 && (bx === 4 || bx === 5 || bx === 6)) continue; // Keep player and base path open

                const roll = rng.next();
                if (roll < density) {
                    let tile = TILES.BRICK;
                    const subRoll = rng.next();

                    if (hasWater && subRoll < 0.18) {
                        tile = TILES.WATER;
                    } else if (hasIce && subRoll >= 0.18 && subRoll < 0.32) {
                        tile = TILES.ICE;
                    } else if (hasBushes && subRoll >= 0.32 && subRoll < 0.48) {
                        tile = TILES.BUSH;
                    } else if (subRoll >= 0.48 && subRoll < 0.48 + steelChance) {
                        tile = TILES.STEEL;
                    }

                    // Shape variety: full 2x2, vertical 1x2, horizontal 2x1, or single 1x1
                    const shapeRoll = rng.next();
                    const y = by * 2;
                    const xL = bx * 2;
                    const xR = 24 - (bx * 2); // Symmetrical counterpart

                    if (shapeRoll < 0.55) {
                        // Full 2x2 block
                        for (let dy = 0; dy < 2; dy++) {
                            for (let dx = 0; dx < 2; dx++) {
                                map[y + dy][xL + dx] = tile;
                                map[y + dy][xR + dx] = tile;
                            }
                        }
                    } else if (shapeRoll < 0.8) {
                        // Vertical column 1x2
                        for (let dy = 0; dy < 2; dy++) {
                            map[y + dy][xL] = tile;
                            map[y + dy][xR + 1] = tile;
                        }
                    } else {
                        // Horizontal 2x1
                        for (let dx = 0; dx < 2; dx++) {
                            map[y][xL + dx] = tile;
                            map[y][xR + dx] = tile;
                        }
                    }
                }
            }
        }

        // Center spine / features (bx = 6, tiles 12 and 13)
        for (let by = 2; by <= 8; by++) {
            if (rng.next() < 0.45) {
                const y = by * 2;
                const tile = rng.next() < steelChance ? TILES.STEEL : TILES.BRICK;
                map[y][12] = tile; map[y][13] = tile;
                map[y + 1][12] = tile; map[y + 1][13] = tile;
            }
        }

        // Special theme adjustments
        if (theme === 'RIVER_CROSSINGS') {
            // Horizontal river across middle with bridges
            const riverY = 12;
            for (let x = 0; x < MAP_WIDTH; x++) {
                if ((x >= 5 && x <= 7) || (x >= 12 && x <= 13) || (x >= 18 && x <= 20)) {
                    // Bridges
                    map[riverY][x] = TILES.EMPTY;
                    map[riverY + 1][x] = TILES.EMPTY;
                } else {
                    map[riverY][x] = TILES.WATER;
                    map[riverY + 1][x] = TILES.WATER;
                }
            }
        } else if (theme === 'FOREST_MAZE') {
            // Add lush bushes in lanes
            for (let y = 4; y < 20; y += 3) {
                for (let x = 3; x < 23; x += 4) {
                    if (map[y][x] === TILES.EMPTY && rng.next() > 0.4) {
                        map[y][x] = TILES.BUSH;
                        map[y + 1][x] = TILES.BUSH;
                        map[y][x + 1] = TILES.BUSH;
                        map[y + 1][x + 1] = TILES.BUSH;
                    }
                }
            }
        }

        // Clear Spawns Area (guarantee unobstructed movement)
        this.clearZone(map, 0, 0, 4, 3);   // Top left spawn
        this.clearZone(map, 11, 0, 4, 3);  // Top center spawn
        this.clearZone(map, 22, 0, 4, 3);  // Top right spawn
        this.clearZone(map, 7, 23, 4, 3);   // Player spawn (8,24)

        // Always put eagle with protective fortress at bottom
        this.placeBaseAndProtection(map);

        return map;
    }

    clearZone(map, startX, startY, width, height) {
        for (let y = startY; y < startY + height; y++) {
            for (let x = startX; x < startX + width; x++) {
                if (y < MAP_HEIGHT && x < MAP_WIDTH) {
                    map[y][x] = TILES.EMPTY;
                }
            }
        }
    }

    /**
     * Generate 20 enemy queue for the given stage
     * Tank Types:
     * 0: BASIC (100 pts)
     * 1: FAST / SCOUT (200 pts)
     * 2: POWER / RAPID (300 pts)
     * 3: ARMOR / HEAVY (400 pts, 4 HP)
     */
    generateEnemyQueue(stageNumber) {
        const rng = new Mulberry32(stageNumber * 9973 + 1234);
        const queue = [];
        const total = 20;

        // Weights shift as stage advances
        let basicWeight = Math.max(2, 12 - Math.floor(stageNumber / 2));
        let fastWeight = Math.min(8, 4 + Math.floor(stageNumber / 3));
        let powerWeight = Math.min(8, 2 + Math.floor(stageNumber / 2));
        let armorWeight = Math.min(8, 2 + Math.floor(stageNumber / 1.5));

        const pool = [];
        for (let i = 0; i < basicWeight; i++) pool.push(0);
        for (let i = 0; i < fastWeight; i++) pool.push(1);
        for (let i = 0; i < powerWeight; i++) pool.push(2);
        for (let i = 0; i < armorWeight; i++) pool.push(3);

        for (let i = 0; i < total; i++) {
            const type = rng.choice(pool);
            queue.push({
                type: type,
                hasPowerup: false // set below
            });
        }

        // Exactly 3 to 4 tanks carry powerups (red flashing tanks)
        const powerupIndices = [3, 9, 15];
        if (stageNumber > 3) powerupIndices.push(18);

        powerupIndices.forEach(idx => {
            if (queue[idx]) {
                queue[idx].hasPowerup = true;
            }
        });

        return queue;
    }
}

// Global level manager instance
window.levelManager = new LevelManager();
