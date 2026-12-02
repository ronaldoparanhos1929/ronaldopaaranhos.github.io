/**
 * BATTLE CITY - Account, Stats & Ranking Storage Manager
 * Handles multi-user profiles, achievements, ranking, and persistence in localStorage.
 */

const STORAGE_KEYS = {
    ACCOUNTS: 'tank_game_accounts_v1',
    ACTIVE_USER: 'tank_game_active_user_v1',
    SETTINGS: 'tank_game_settings_v1'
};

const BOT_RIVALS = [
    {
        id: 'bot_1',
        username: 'PixelGeneral_84',
        color: '#e74c3c',
        isBot: true,
        highScore: 38400,
        maxStage: 18,
        totalScore: 142000,
        gamesPlayed: 54,
        coins: 4800,
        equippedWeapon: 'laser',
        unlockedWeapons: ['cannon', 'twin', 'laser'],
        upgrades: { armor: 3, speed: 2, bulletSpeed: 3, fireRate: 2, baseDefense: 1, initialLives: 1, magnet: 1 },
        specialAbilities: { airstrikeCharges: 2, shieldCharges: 1 },
        tanksDestroyed: { basic: 120, fast: 85, power: 65, armor: 48, total: 318 },
        powerupsCollected: 45,
        shotsFired: 980,
        shotsHit: 686,
        createdAt: Date.now() - 86400000 * 30
    },
    {
        id: 'bot_2',
        username: 'IronEagle_90',
        color: '#3498db',
        isBot: true,
        highScore: 24500,
        maxStage: 12,
        totalScore: 89000,
        gamesPlayed: 32,
        coins: 2400,
        equippedWeapon: 'twin',
        unlockedWeapons: ['cannon', 'twin'],
        upgrades: { armor: 2, speed: 1, bulletSpeed: 2, fireRate: 1, baseDefense: 1, initialLives: 0, magnet: 0 },
        specialAbilities: { airstrikeCharges: 1, shieldCharges: 1 },
        tanksDestroyed: { basic: 80, fast: 50, power: 35, armor: 25, total: 190 },
        powerupsCollected: 28,
        shotsFired: 620,
        shotsHit: 410,
        createdAt: Date.now() - 86400000 * 20
    },
    {
        id: 'bot_3',
        username: 'ViperSniper',
        color: '#9b59b6',
        isBot: true,
        highScore: 16200,
        maxStage: 8,
        totalScore: 54000,
        gamesPlayed: 21,
        coins: 1200,
        equippedWeapon: 'spread',
        unlockedWeapons: ['cannon', 'spread'],
        upgrades: { armor: 1, speed: 2, bulletSpeed: 1, fireRate: 1, baseDefense: 0, initialLives: 0, magnet: 1 },
        specialAbilities: { airstrikeCharges: 1, shieldCharges: 0 },
        tanksDestroyed: { basic: 60, fast: 40, power: 20, armor: 15, total: 135 },
        powerupsCollected: 18,
        shotsFired: 410,
        shotsHit: 310,
        createdAt: Date.now() - 86400000 * 10
    },
    {
        id: 'bot_4',
        username: 'Recruta_Zero',
        color: '#1abc9c',
        isBot: true,
        highScore: 6800,
        maxStage: 4,
        totalScore: 18000,
        gamesPlayed: 14,
        coins: 350,
        equippedWeapon: 'cannon',
        unlockedWeapons: ['cannon'],
        upgrades: { armor: 0, speed: 0, bulletSpeed: 0, fireRate: 0, baseDefense: 0, initialLives: 0, magnet: 0 },
        specialAbilities: { airstrikeCharges: 0, shieldCharges: 0 },
        tanksDestroyed: { basic: 35, fast: 15, power: 8, armor: 4, total: 62 },
        powerupsCollected: 8,
        shotsFired: 280,
        shotsHit: 140,
        createdAt: Date.now() - 86400000 * 5
    }
];

// WORKSHOP & ARSENAL CATALOG
const WEAPONS_CATALOG = {
    cannon: {
        id: 'cannon',
        name: 'Canhão Padrão',
        icon: '💥',
        price: 0,
        desc: 'Canhão de tiro único original e confiável.',
        dpsLabel: '1x Dano | Alcance Total',
        special: 'Padrão Clássico'
    },
    twin: {
        id: 'twin',
        name: 'Canhão Duplo',
        icon: '♊',
        price: 350,
        desc: 'Dispara 2 projéteis paralelos lado a lado em faixa dupla.',
        dpsLabel: '2x Projéteis | Faixa Larga',
        special: 'Disparo Paralelo'
    },
    spread: {
        id: 'spread',
        name: 'Escopeta Tripla',
        icon: '🔱',
        price: 750,
        desc: 'Dispara 3 tiros em leque angular (15°), varrendo grupos de tanques.',
        dpsLabel: '3x Disparos | Cobertura Angular',
        special: 'Varrer Múltiplos Alvos'
    },
    laser: {
        id: 'laser',
        name: 'Laser de Plasma',
        icon: '⚡',
        price: 1200,
        desc: 'Feixe de energia perfurante que atravessa tanques e paredes.',
        dpsLabel: 'Perfurante | Alta Velocidade',
        special: 'Perfuração em Linha Reta'
    },
    missile: {
        id: 'missile',
        name: 'Lança-Mísseis',
        icon: '🚀',
        price: 1800,
        desc: 'Foguetes pesados que detonam uma explosão em área ao acertar.',
        dpsLabel: 'Explosivo em Raio | Dano Massivo',
        special: 'Dano de Área 40px'
    }
};

const UPGRADES_CATALOG = {
    armor: {
        id: 'armor',
        name: 'Blindagem de Titânio',
        icon: '🛡️',
        maxLevel: 5,
        prices: [200, 450, 800, 1300, 2000],
        desc: '+1 Ponto de Escudo por nível. Aguenta tiros antes de perder vidas!'
    },
    speed: {
        id: 'speed',
        name: 'Motor Turbinado',
        icon: '⚙️',
        maxLevel: 5,
        prices: [150, 300, 550, 900, 1400],
        desc: '+12% de velocidade de movimento do tanque por nível.'
    },
    fireRate: {
        id: 'fireRate',
        name: 'Recarga Rápida',
        icon: '⚡',
        maxLevel: 5,
        prices: [180, 380, 680, 1100, 1600],
        desc: '-15% de intervalo entre disparos (atire em rajadas mais velozes).'
    },
    bulletSpeed: {
        id: 'bulletSpeed',
        name: 'Propulsor de Balas',
        icon: '💨',
        maxLevel: 5,
        prices: [150, 320, 580, 900, 1300],
        desc: '+20% na velocidade dos projéteis disparados.'
    },
    baseDefense: {
        id: 'baseDefense',
        name: 'Bunker da Águia',
        icon: '🦅',
        maxLevel: 3,
        prices: [300, 750, 1500],
        desc: 'A base inicia protegida com paredes de Aço Indestrutível!'
    },
    initialLives: {
        id: 'initialLives',
        name: 'Tanques Reserva',
        icon: '❤️',
        maxLevel: 3,
        prices: [250, 650, 1400],
        desc: 'Inicie cada partida com +1 vida extra (até 6 vidas!).'
    },
    magnet: {
        id: 'magnet',
        name: 'Ímã Magnético',
        icon: '🧲',
        maxLevel: 3,
        prices: [200, 500, 1000],
        desc: 'Atrai moedas e itens caídos no mapa diretamente para seu tanque!'
    }
};

const ABILITIES_CATALOG = {
    airstrike: {
        id: 'airstrike',
        name: 'Ataque Aéreo (Tecla Q)',
        icon: '💣',
        price: 150,
        desc: 'Chama um bombardeio aéreo massivo que destrói inimigos na tela!'
    },
    shield: {
        id: 'shield',
        name: 'Escudo Emergencial (Tecla E)',
        icon: '🛡️',
        price: 100,
        desc: 'Ativa invulnerabilidade impenetrável imediata por 6 segundos!'
    }
};

window.WEAPONS_CATALOG = WEAPONS_CATALOG;
window.UPGRADES_CATALOG = UPGRADES_CATALOG;
window.ABILITIES_CATALOG = ABILITIES_CATALOG;

const ACHIEVEMENTS_DEF = [
    { id: 'first_kill', title: 'Primeiro Disparo', desc: 'Destrua o primeiro tanque inimigo', icon: '🎯' },
    { id: 'stage_5', title: 'Oficial de Tanque', desc: 'Alcance a Fase 5', icon: '🎖️' },
    { id: 'stage_10', title: 'Comandante de Divisão', desc: 'Alcance a Fase 10', icon: '⭐' },
    { id: 'stage_25', title: 'Lenda Blindada', desc: 'Alcance a Fase 25', icon: '👑' },
    { id: 'score_10k', title: 'Pontuação de Elite', desc: 'Atinja 10.000 pontos em uma partida', icon: '💎' },
    { id: 'score_50k', title: 'Mestre da Destruição', desc: 'Atinja 50.000 pontos em uma partida', icon: '🏆' },
    { id: 'heavy_hunter', title: 'Caçador de Titãs', desc: 'Destrua 25 tanques pesados (armadura)', icon: '🛡️' },
    { id: 'power_collector', title: 'Colecionador de Suprimentos', desc: 'Colete 20 power-ups', icon: '⚡' },
    { id: 'eagle_hero', title: 'Guardião da Base', desc: 'Vença 5 fases consecutivas com a base intacta', icon: '🦅' },
    { id: 'sharpshooter', title: 'Tiro Certeiro', desc: 'Alcance precisão de tiro acima de 70%', icon: '🔥' }
];

class StorageManager {
    constructor() {
        this.accounts = [];
        this.activeUserId = null;
        this.settings = {
            soundVolume: 0.7,
            soundMuted: false,
            crtScanlines: true,
            highDifficulty: false
        };
        this.load();
    }

    load() {
        // Load Settings
        try {
            const rawSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
            if (rawSettings) {
                this.settings = { ...this.settings, ...JSON.parse(rawSettings) };
            }
        } catch (e) {
            console.error('Error loading settings', e);
        }

        // Load Accounts
        try {
            const rawAccounts = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
            if (rawAccounts) {
                this.accounts = JSON.parse(rawAccounts);
                // Migrate accounts to include shop, coins, and equipment fields
                for (const acc of this.accounts) {
                    if (acc.coins === undefined) acc.coins = 200;
                    if (!acc.equippedWeapon) acc.equippedWeapon = 'cannon';
                    if (!acc.unlockedWeapons) acc.unlockedWeapons = ['cannon'];
                    if (!acc.upgrades) acc.upgrades = { armor: 0, speed: 0, bulletSpeed: 0, fireRate: 0, baseDefense: 0, initialLives: 0, magnet: 0 };
                    if (!acc.specialAbilities) acc.specialAbilities = { airstrikeCharges: 1, shieldCharges: 1 };
                }
            } else {
                // Initial Default User
                const defaultUser = this.createAccountRecord('Jogador 1', '#f1c40f');
                this.accounts = [defaultUser];
                this.saveAccounts();
            }
        } catch (e) {
            console.error('Error loading accounts', e);
            this.accounts = [this.createAccountRecord('Jogador 1', '#f1c40f')];
        }

        // Load Active User
        try {
            const activeId = localStorage.getItem(STORAGE_KEYS.ACTIVE_USER);
            if (activeId && this.accounts.some(a => a.id === activeId)) {
                this.activeUserId = activeId;
            } else if (this.accounts.length > 0) {
                this.activeUserId = this.accounts[0].id;
            }
        } catch (e) {
            this.activeUserId = this.accounts[0]?.id;
        }
    }

    createAccountRecord(username, color = '#f1c40f') {
        return {
            id: 'user_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            username: username.trim(),
            color: color,
            isBot: false,
            coins: 200, // 200 initial coins bonus
            equippedWeapon: 'cannon',
            unlockedWeapons: ['cannon'],
            upgrades: {
                armor: 0,
                speed: 0,
                bulletSpeed: 0,
                fireRate: 0,
                baseDefense: 0,
                initialLives: 0,
                magnet: 0
            },
            specialAbilities: {
                airstrikeCharges: 1,
                shieldCharges: 1
            },
            highScore: 0,
            totalScore: 0,
            maxStage: 1,
            gamesPlayed: 0,
            gamesWon: 0,
            gamesLost: 0,
            tanksDestroyed: { basic: 0, fast: 0, power: 0, armor: 0, total: 0 },
            powerupsCollected: 0,
            shotsFired: 0,
            shotsHit: 0,
            achievements: [],
            createdAt: Date.now(),
            lastPlayed: Date.now()
        };
    }

    saveAccounts() {
        try {
            localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(this.accounts));
        } catch (e) {
            console.error('Error saving accounts', e);
        }
    }

    saveSettings() {
        try {
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
        } catch (e) {
            console.error('Error saving settings', e);
        }
    }

    saveActiveUser() {
        if (this.activeUserId) {
            localStorage.setItem(STORAGE_KEYS.ACTIVE_USER, this.activeUserId);
        }
    }

    getActiveUser() {
        let user = this.accounts.find(a => a.id === this.activeUserId);
        if (!user && this.accounts.length > 0) {
            user = this.accounts[0];
            this.activeUserId = user.id;
            this.saveActiveUser();
        }
        return user;
    }

    addCoins(amount) {
        const user = this.getActiveUser();
        if (!user) return 0;
        user.coins = Math.max(0, (user.coins || 0) + amount);
        this.saveAccounts();
        return user.coins;
    }

    buyWeapon(weaponId) {
        const user = this.getActiveUser();
        if (!user) return { success: false, message: 'Nenhum usuário ativo.' };

        const weapon = WEAPONS_CATALOG[weaponId];
        if (!weapon) return { success: false, message: 'Arma não encontrada no catálogo.' };

        if (user.unlockedWeapons && user.unlockedWeapons.includes(weaponId)) {
            return { success: false, message: 'Esta arma já foi desbloqueada!' };
        }

        if (user.coins < weapon.price) {
            return { success: false, message: `Moedas insuficientes! Você precisa de mais ${weapon.price - user.coins} 🪙.` };
        }

        user.coins -= weapon.price;
        if (!user.unlockedWeapons) user.unlockedWeapons = ['cannon'];
        user.unlockedWeapons.push(weaponId);
        user.equippedWeapon = weaponId; // auto equip on purchase
        this.saveAccounts();

        return { success: true, user, weapon };
    }

    equipWeapon(weaponId) {
        const user = this.getActiveUser();
        if (!user) return { success: false, message: 'Nenhum usuário ativo.' };

        if (!user.unlockedWeapons || !user.unlockedWeapons.includes(weaponId)) {
            return { success: false, message: 'Você precisa comprar esta arma primeiro!' };
        }

        user.equippedWeapon = weaponId;
        this.saveAccounts();
        return { success: true, user, equippedWeapon: weaponId };
    }

    buyUpgrade(upgradeId) {
        const user = this.getActiveUser();
        if (!user) return { success: false, message: 'Nenhum usuário ativo.' };

        const item = UPGRADES_CATALOG[upgradeId];
        if (!item) return { success: false, message: 'Equipamento não encontrado.' };

        if (!user.upgrades) {
            user.upgrades = { armor: 0, speed: 0, bulletSpeed: 0, fireRate: 0, baseDefense: 0, initialLives: 0, magnet: 0 };
        }

        const currentLvl = user.upgrades[upgradeId] || 0;
        if (currentLvl >= item.maxLevel) {
            return { success: false, message: 'Este equipamento já está no nível máximo!' };
        }

        const price = item.prices[currentLvl];
        if (user.coins < price) {
            return { success: false, message: `Moedas insuficientes! Falta ${price - user.coins} 🪙.` };
        }

        user.coins -= price;
        user.upgrades[upgradeId] = currentLvl + 1;
        this.saveAccounts();

        return { success: true, user, newLevel: user.upgrades[upgradeId] };
    }

    buyAbility(abilityId) {
        const user = this.getActiveUser();
        if (!user) return { success: false, message: 'Nenhum usuário ativo.' };

        const ability = ABILITIES_CATALOG[abilityId];
        if (!ability) return { success: false, message: 'Habilidade não encontrada.' };

        if (!user.specialAbilities) {
            user.specialAbilities = { airstrikeCharges: 1, shieldCharges: 1 };
        }

        if (user.coins < ability.price) {
            return { success: false, message: `Moedas insuficientes! Falta ${ability.price - user.coins} 🪙.` };
        }

        const key = abilityId === 'airstrike' ? 'airstrikeCharges' : 'shieldCharges';
        user.coins -= ability.price;
        user.specialAbilities[key] = (user.specialAbilities[key] || 0) + 1;
        this.saveAccounts();

        return { success: true, user, charges: user.specialAbilities[key] };
    }

    createAccount(username, color) {
        if (!username || !username.trim()) {
            return { success: false, message: 'Nome de usuário não pode ser vazio!' };
        }
        const cleanName = username.trim();
        if (cleanName.length < 2 || cleanName.length > 18) {
            return { success: false, message: 'O nome deve ter entre 2 e 18 caracteres!' };
        }
        if (this.accounts.some(a => a.username.toLowerCase() === cleanName.toLowerCase())) {
            return { success: false, message: 'Já existe um perfil com esse nome!' };
        }

        const newUser = this.createAccountRecord(cleanName, color);
        this.accounts.push(newUser);
        this.activeUserId = newUser.id;
        this.saveAccounts();
        this.saveActiveUser();
        return { success: true, user: newUser };
    }

    switchUser(userId) {
        const target = this.accounts.find(a => a.id === userId);
        if (target) {
            this.activeUserId = target.id;
            target.lastPlayed = Date.now();
            this.saveAccounts();
            this.saveActiveUser();
            return target;
        }
        return null;
    }

    deleteAccount(userId) {
        if (this.accounts.length <= 1) {
            return { success: false, message: 'Você não pode apagar o único perfil existente!' };
        }
        this.accounts = this.accounts.filter(a => a.id !== userId);
        if (this.activeUserId === userId) {
            this.activeUserId = this.accounts[0].id;
            this.saveActiveUser();
        }
        this.saveAccounts();
        return { success: true };
    }

    updateStatsAfterGame({
        score = 0,
        stageReached = 1,
        isWin = false,
        isGameOver = false,
        kills = { basic: 0, fast: 0, power: 0, armor: 0 },
        powerups = 0,
        shots = 0,
        hits = 0
    }) {
        const user = this.getActiveUser();
        if (!user) return [];

        user.lastPlayed = Date.now();
        user.gamesPlayed++;
        if (isWin) user.gamesWon++;
        if (isGameOver) user.gamesLost++;

        if (score > user.highScore) {
            user.highScore = score;
        }
        user.totalScore += score;

        if (stageReached > user.maxStage) {
            user.maxStage = stageReached;
        }

        // Kills tally
        user.tanksDestroyed.basic += (kills.basic || 0);
        user.tanksDestroyed.fast += (kills.fast || 0);
        user.tanksDestroyed.power += (kills.power || 0);
        user.tanksDestroyed.armor += (kills.armor || 0);
        user.tanksDestroyed.total += ((kills.basic || 0) + (kills.fast || 0) + (kills.power || 0) + (kills.armor || 0));

        user.powerupsCollected += powerups;
        user.shotsFired += shots;
        user.shotsHit += hits;

        // Check Achievements
        const newlyUnlocked = this.checkAchievements(user, { score, stageReached, shots, hits });

        this.saveAccounts();
        return newlyUnlocked;
    }

    checkAchievements(user, currentRun) {
        const unlocked = [];
        const has = (id) => user.achievements.some(a => a.id === id);
        const grant = (id) => {
            if (!has(id)) {
                const def = ACHIEVEMENTS_DEF.find(a => a.id === id);
                if (def) {
                    const entry = { id: def.id, title: def.title, desc: def.desc, icon: def.icon, unlockedAt: Date.now() };
                    user.achievements.push(entry);
                    unlocked.push(entry);
                }
            }
        };

        if (user.tanksDestroyed.total >= 1) grant('first_kill');
        if (user.maxStage >= 5) grant('stage_5');
        if (user.maxStage >= 10) grant('stage_10');
        if (user.maxStage >= 25) grant('stage_25');
        if (user.highScore >= 10000 || currentRun.score >= 10000) grant('score_10k');
        if (user.highScore >= 50000 || currentRun.score >= 50000) grant('score_50k');
        if (user.tanksDestroyed.armor >= 25) grant('heavy_hunter');
        if (user.powerupsCollected >= 20) grant('power_collector');

        if (currentRun.shots >= 20 && (currentRun.hits / currentRun.shots) >= 0.7) {
            grant('sharpshooter');
        }

        return unlocked;
    }

    getLeaderboard(sortBy = 'highScore', includeBots = true) {
        let list = [...this.accounts];
        if (includeBots) {
            list = list.concat(BOT_RIVALS);
        }

        list.sort((a, b) => {
            if (sortBy === 'highScore') {
                return b.highScore - a.highScore;
            } else if (sortBy === 'maxStage') {
                return b.maxStage - a.maxStage;
            } else if (sortBy === 'totalKills') {
                return (b.tanksDestroyed.total || 0) - (a.tanksDestroyed.total || 0);
            } else if (sortBy === 'accuracy') {
                const accA = a.shotsFired > 0 ? (a.shotsHit / a.shotsFired) : 0;
                const accB = b.shotsFired > 0 ? (b.shotsHit / b.shotsFired) : 0;
                return accB - accA;
            }
            return b.highScore - a.highScore;
        });

        return list.map((item, index) => {
            const accuracy = item.shotsFired > 0 ? Math.round((item.shotsHit / item.shotsFired) * 100) : 0;
            return {
                rank: index + 1,
                id: item.id,
                username: item.username,
                color: item.color,
                isBot: !!item.isBot,
                isActiveUser: item.id === this.activeUserId,
                highScore: item.highScore,
                maxStage: item.maxStage,
                totalKills: item.tanksDestroyed.total || 0,
                accuracy: accuracy,
                achievementsCount: (item.achievements || []).length
            };
        });
    }

    exportJSON() {
        return JSON.stringify({
            accounts: this.accounts,
            settings: this.settings,
            exportDate: new Date().toISOString()
        }, null, 2);
    }

    importJSON(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (!data.accounts || !Array.isArray(data.accounts)) {
                return { success: false, message: 'Arquivo JSON inválido (formato de contas não reconhecido).' };
            }
            this.accounts = data.accounts;
            if (data.settings) this.settings = { ...this.settings, ...data.settings };
            if (this.accounts.length > 0) {
                this.activeUserId = this.accounts[0].id;
            }
            this.saveAccounts();
            this.saveSettings();
            this.saveActiveUser();
            return { success: true, count: this.accounts.length };
        } catch (e) {
            return { success: false, message: 'Erro ao processar JSON: ' + e.message };
        }
    }
}

// Global storage manager instance
window.storageManager = new StorageManager();
