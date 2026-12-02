/**
 * BATTLE CITY - UI Controller & Modal System
 * Handles HUD, Menus, Modals (Accounts, Ranking, Stage Select), Audio toggles, Touch Controls
 */

class UIManager {
    constructor() {
        this.currentRankTab = 'highScore';
        this.includeBotsInRank = true;
        this.initDOMElements();
        this.bindEvents();
        this.updateHUD();
        this.renderAccountsList();
    }

    initDOMElements() {
        // Screens & Overlays
        this.mainMenu = document.getElementById('mainMenu');
        this.gameWrapper = document.getElementById('gameWrapper');
        this.pauseModal = document.getElementById('pauseModal');
        this.stageClearModal = document.getElementById('stageClearModal');
        this.gameOverModal = document.getElementById('gameOverModal');
        this.accountsModal = document.getElementById('accountsModal');
        this.rankingModal = document.getElementById('rankingModal');
        this.stageSelectModal = document.getElementById('stageSelectModal');
        this.helpModal = document.getElementById('helpModal');
        this.profileModal = document.getElementById('profileModal');
        this.workshopModal = document.getElementById('workshopModal');

        // HUD Elements
        this.hudPlayerName = document.getElementById('hudPlayerName');
        this.hudScore = document.getElementById('hudScore');
        this.hudHighScore = document.getElementById('hudHighScore');
        this.hudLives = document.getElementById('hudLives');
        this.hudStage = document.getElementById('hudStage');
        this.hudEnemyGrid = document.getElementById('hudEnemyGrid');
        this.hudCoins = document.getElementById('hudCoins');
        this.hudWeapon = document.getElementById('hudWeapon');
        this.hudAirstrikes = document.getElementById('hudAirstrikes');
        this.hudShields = document.getElementById('hudShields');

        // Audio controls
        this.btnSoundToggle = document.getElementById('btnSoundToggle');
        this.soundSlider = document.getElementById('soundSlider');

        // Mobile touch controls
        this.touchControls = document.getElementById('touchControls');
    }

    returnToMenu() {
        this.hideAllModals();
        this.gameWrapper.classList.add('hidden');
        this.mainMenu.classList.remove('hidden');
        const btnTopBack = document.getElementById('btnTopBackMenu');
        if (btnTopBack) btnTopBack.classList.add('hidden');
        window.game.state = GAME_STATES.MENU;
        window.retroAudio.stopEngine();
        this.updateMenuUserProfile();
    }

    launchGame(stageNum = 1) {
        this.hideAllModals();
        this.mainMenu.classList.add('hidden');
        this.gameWrapper.classList.remove('hidden');
        const btnTopBack = document.getElementById('btnTopBackMenu');
        if (btnTopBack) btnTopBack.classList.remove('hidden');
        window.game.startNewGame(stageNum);
    }

    bindEvents() {
        // Back to Menu buttons
        const btnTopBack = document.getElementById('btnTopBackMenu');
        if (btnTopBack) {
            btnTopBack.addEventListener('click', () => this.returnToMenu());
        }
        const btnHudBack = document.getElementById('btnHudBackMenu');
        if (btnHudBack) {
            btnHudBack.addEventListener('click', () => this.returnToMenu());
        }
        const btnHudPause = document.getElementById('btnHudPause');
        if (btnHudPause) {
            btnHudPause.addEventListener('click', () => window.game.togglePause());
        }

        // Main Menu buttons
        document.getElementById('btnStartGame').addEventListener('click', () => {
            this.launchGame(1);
        });

        const btnOpenWorkshop = document.getElementById('btnOpenWorkshop');
        if (btnOpenWorkshop) {
            btnOpenWorkshop.addEventListener('click', () => {
                this.openWorkshopModal();
            });
        }

        const btnTopWorkshop = document.getElementById('btnTopWorkshop');
        if (btnTopWorkshop) {
            btnTopWorkshop.addEventListener('click', () => {
                this.openWorkshopModal();
            });
        }

        const btnHudWorkshop = document.getElementById('btnHudWorkshop');
        if (btnHudWorkshop) {
            btnHudWorkshop.addEventListener('click', () => {
                this.openWorkshopModal();
            });
        }

        const btnPauseWorkshop = document.getElementById('btnPauseWorkshop');
        if (btnPauseWorkshop) {
            btnPauseWorkshop.addEventListener('click', () => {
                this.openWorkshopModal();
            });
        }

        const btnTallyWorkshop = document.getElementById('btnTallyWorkshop');
        if (btnTallyWorkshop) {
            btnTallyWorkshop.addEventListener('click', () => {
                this.openWorkshopModal();
            });
        }

        // Workshop Tabs
        const workshopTabs = document.querySelectorAll('.workshop-tab-btn');
        workshopTabs.forEach(btn => {
            btn.addEventListener('click', () => {
                workshopTabs.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const tab = btn.dataset.tab;
                const tabWeapons = document.getElementById('workshopTabWeapons');
                const tabUpgrades = document.getElementById('workshopTabUpgrades');
                const tabAbilities = document.getElementById('workshopTabAbilities');
                if (tabWeapons) tabWeapons.classList.toggle('hidden', tab !== 'weapons');
                if (tabUpgrades) tabUpgrades.classList.toggle('hidden', tab !== 'upgrades');
                if (tabAbilities) tabAbilities.classList.toggle('hidden', tab !== 'abilities');
            });
        });

        document.getElementById('btnOpenStageSelect').addEventListener('click', () => {
            this.openStageSelectModal();
        });

        document.getElementById('btnOpenAccounts').addEventListener('click', () => {
            this.openAccountsModal();
        });

        document.getElementById('btnOpenRanking').addEventListener('click', () => {
            this.openRankingModal();
        });

        document.getElementById('btnOpenHelp').addEventListener('click', () => {
            this.helpModal.classList.remove('hidden');
        });

        // Top bar buttons
        document.getElementById('btnMenuRanking').addEventListener('click', () => {
            this.openRankingModal();
        });
        document.getElementById('btnMenuAccount').addEventListener('click', () => {
            this.openAccountsModal();
        });

        // Sound toggle
        this.btnSoundToggle.addEventListener('click', () => {
            const muted = !window.retroAudio.muted;
            window.retroAudio.setMuted(muted);
            this.btnSoundToggle.textContent = muted ? '🔇 MUDO' : '🔊 SOM';
            window.storageManager.settings.soundMuted = muted;
            window.storageManager.saveSettings();
        });

        if (this.soundSlider) {
            this.soundSlider.addEventListener('input', (e) => {
                const vol = parseFloat(e.target.value);
                window.retroAudio.setVolume(vol);
                window.storageManager.settings.soundVolume = vol;
                window.storageManager.saveSettings();
            });
        }

        // CRT Scanline toggle
        const crtToggle = document.getElementById('crtToggle');
        if (crtToggle) {
            crtToggle.addEventListener('change', (e) => {
                const canvasBox = document.getElementById('canvasContainer');
                if (e.target.checked) {
                    canvasBox.classList.add('crt-scanlines');
                } else {
                    canvasBox.classList.remove('crt-scanlines');
                }
                window.storageManager.settings.crtScanlines = e.target.checked;
                window.storageManager.saveSettings();
            });
        }

        // Pause Modal buttons
        document.getElementById('btnResume').addEventListener('click', () => {
            window.game.togglePause();
        });
        document.getElementById('btnRestartStage').addEventListener('click', () => {
            this.pauseModal.classList.add('hidden');
            window.game.loadStage(window.game.stage);
        });
        document.getElementById('btnQuitToMenu').addEventListener('click', () => {
            this.returnToMenu();
        });

        // Game Over Buttons
        document.getElementById('btnRetryGameOver').addEventListener('click', () => {
            this.gameOverModal.classList.add('hidden');
            window.game.startNewGame(window.game.stage);
        });
        document.getElementById('btnMenuGameOver').addEventListener('click', () => {
            this.returnToMenu();
        });

        // Stage Clear Button
        document.getElementById('btnNextStage').addEventListener('click', () => {
            this.stageClearModal.classList.add('hidden');
            window.game.advanceToNextStage();
        });

        // Account Creation Form
        document.getElementById('formCreateAccount').addEventListener('submit', (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('inputNewUsername');
            const colorInput = document.getElementById('inputTankColor');
            const res = window.storageManager.createAccount(nameInput.value, colorInput.value);

            if (res.success) {
                nameInput.value = '';
                this.showFloatingToast(`Perfil "${res.user.username}" criado com sucesso!`);
                this.renderAccountsList();
                this.updateMenuUserProfile();
                this.updateHUD();
            } else {
                alert(res.message);
            }
        });

        // Export / Import JSON
        document.getElementById('btnExportData').addEventListener('click', () => {
            const data = window.storageManager.exportJSON();
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `battle_city_backup_${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
        });

        document.getElementById('inputImportData').addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const res = window.storageManager.importJSON(ev.target.result);
                if (res.success) {
                    alert(`Sucesso! ${res.count} contas importadas.`);
                    this.renderAccountsList();
                    this.updateMenuUserProfile();
                } else {
                    alert(res.message);
                }
            };
            reader.readAsText(file);
        });

        // Ranking Tabs
        const rankTabs = document.querySelectorAll('.rank-tab-btn');
        rankTabs.forEach(btn => {
            btn.addEventListener('click', (e) => {
                rankTabs.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentRankTab = btn.dataset.tab;
                this.renderRankingTable();
            });
        });

        const toggleBots = document.getElementById('toggleBotsCheckbox');
        if (toggleBots) {
            toggleBots.addEventListener('change', (e) => {
                this.includeBotsInRank = e.target.checked;
                this.renderRankingTable();
            });
        }

        // Modal Close Buttons
        document.querySelectorAll('.close-modal-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.closest('.modal-overlay').classList.add('hidden');
            });
        });

        // Stage Select Form
        document.getElementById('btnJumpStage').addEventListener('click', () => {
            const input = document.getElementById('inputStageNumber');
            const stageNum = parseInt(input.value, 10);
            if (stageNum >= 1 && stageNum <= 99999) {
                this.stageSelectModal.classList.add('hidden');
                this.launchGame(stageNum);
            } else {
                alert('Por favor insira uma fase válida entre 1 e 99999!');
            }
        });

        // Touch Virtual D-Pad
        this.setupTouchControls();

        // Initial menu update
        this.updateMenuUserProfile();
    }

    setupTouchControls() {
        const dpadBtns = document.querySelectorAll('.dpad-btn');
        dpadBtns.forEach(btn => {
            const dir = parseInt(btn.dataset.dir, 10);
            const startHandler = (e) => {
                e.preventDefault();
                window.retroAudio.init();
                window.game.inputDirection = dir;
            };
            const endHandler = (e) => {
                e.preventDefault();
                if (window.game.inputDirection === dir) {
                    window.game.inputDirection = null;
                }
            };
            btn.addEventListener('touchstart', startHandler, { passive: false });
            btn.addEventListener('touchend', endHandler, { passive: false });
            btn.addEventListener('mousedown', startHandler);
            btn.addEventListener('mouseup', endHandler);
            btn.addEventListener('mouseleave', endHandler);
        });

        const fireBtn = document.getElementById('btnTouchFire');
        if (fireBtn) {
            const fireStart = (e) => {
                e.preventDefault();
                window.retroAudio.init();
                window.game.isShootPressed = true;
            };
            const fireEnd = (e) => {
                e.preventDefault();
                window.game.isShootPressed = false;
            };
            fireBtn.addEventListener('touchstart', fireStart, { passive: false });
            fireBtn.addEventListener('touchend', fireEnd, { passive: false });
            fireBtn.addEventListener('mousedown', fireStart);
            fireBtn.addEventListener('mouseup', fireEnd);
        }

        const pauseBtn = document.getElementById('btnTouchPause');
        if (pauseBtn) {
            pauseBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.game.togglePause();
            });
        }

        const airstrikeBtn = document.getElementById('btnTouchAirstrike');
        if (airstrikeBtn) {
            airstrikeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.retroAudio.init();
                window.game.triggerAirstrike();
            });
        }

        const shieldBtn = document.getElementById('btnTouchShield');
        if (shieldBtn) {
            shieldBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.retroAudio.init();
                window.game.triggerEmergencyShield();
            });
        }

        const weaponBtn = document.getElementById('btnTouchWeapon');
        if (weaponBtn) {
            weaponBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.retroAudio.init();
                window.game.switchPlayerWeapon();
            });
        }
    }

    hideAllModals() {
        document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden'));
    }

    updateMenuUserProfile() {
        const user = window.storageManager.getActiveUser();
        const displayElem = document.getElementById('activeUserDisplay');
        if (!displayElem) return;

        if (user) {
            displayElem.innerHTML = `
                <div class="user-badge" style="border-color: ${user.color};">
                    <span class="user-tank-icon" style="background-color: ${user.color};"></span>
                    <div class="user-info">
                        <strong class="user-name">${user.username}</strong>
                        <span class="user-record">🏆 Recorde: ${user.highScore.toLocaleString()} pts | 🚩 Fase Máx: ${user.maxStage} | 🪙 Moedas: ${(user.coins || 0).toLocaleString()}</span>
                    </div>
                </div>
            `;
        }
    }

    updateHUD() {
        const user = window.storageManager.getActiveUser();
        if (this.hudPlayerName && user) {
            this.hudPlayerName.textContent = user.username;
            this.hudPlayerName.style.color = user.color;
        }

        if (this.hudScore) {
            this.hudScore.textContent = window.game.score.toString().padStart(6, '0');
        }
        if (this.hudHighScore && user) {
            const hs = Math.max(user.highScore, window.game.score);
            this.hudHighScore.textContent = hs.toString().padStart(6, '0');
        }
        if (this.hudLives && window.game.player) {
            this.hudLives.textContent = Math.max(0, window.game.player.lives);
        }
        if (this.hudStage) {
            this.hudStage.textContent = window.game.stage;
        }

        // Coins & Weapon & Skills
        if (this.hudCoins && user) {
            this.hudCoins.textContent = `🪙 ${(user.coins || 0).toLocaleString()}`;
        }
        if (this.hudWeapon && user) {
            const curW = (window.game.player && window.game.player.weapon) || user.equippedWeapon || 'cannon';
            const wDef = window.WEAPONS_CATALOG ? window.WEAPONS_CATALOG[curW] : null;
            if (wDef) {
                this.hudWeapon.textContent = `${wDef.icon} ${wDef.name.toUpperCase()}`;
            }
        }
        if (this.hudAirstrikes && user) {
            const strikes = (user.specialAbilities && user.specialAbilities.airstrikeCharges) || 0;
            this.hudAirstrikes.textContent = `💣 x${strikes}`;
        }
        if (this.hudShields && user) {
            const shields = (user.specialAbilities && user.specialAbilities.shieldCharges) || 0;
            this.hudShields.textContent = `🛡️ x${shields}`;
        }

        // Render remaining enemy tank icons in the HUD grid
        if (this.hudEnemyGrid) {
            const totalRemaining = window.game.enemyQueue.length + window.game.enemies.length + window.game.spawnAnimationQueue.length;
            let html = '';
            for (let i = 0; i < totalRemaining; i++) {
                html += '<span class="hud-tank-icon"></span>';
            }
            this.hudEnemyGrid.innerHTML = html;
        }
    }

    showPauseMenu(show) {
        if (show) {
            this.pauseModal.classList.remove('hidden');
        } else {
            this.pauseModal.classList.add('hidden');
        }
    }

    showStageClearTally(stage, runStats) {
        this.stageClearModal.classList.remove('hidden');

        document.getElementById('tallyStageTitle').textContent = `FASE ${stage} CONCLUÍDA!`;

        const kills = runStats.kills;
        const basicPts = kills.basic * 100;
        const fastPts = kills.fast * 200;
        const powerPts = kills.power * 300;
        const armorPts = kills.armor * 400;
        const totalKills = kills.basic + kills.fast + kills.power + kills.armor;

        document.getElementById('tallyBasicCount').textContent = kills.basic;
        document.getElementById('tallyBasicPts').textContent = `${basicPts} PTS`;

        document.getElementById('tallyFastCount').textContent = kills.fast;
        document.getElementById('tallyFastPts').textContent = `${fastPts} PTS`;

        document.getElementById('tallyPowerCount').textContent = kills.power;
        document.getElementById('tallyPowerPts').textContent = `${powerPts} PTS`;

        document.getElementById('tallyArmorCount').textContent = kills.armor;
        document.getElementById('tallyArmorPts').textContent = `${armorPts} PTS`;

        document.getElementById('tallyTotalKills').textContent = totalKills;
        document.getElementById('tallyTotalScore').textContent = `${window.game.score} PTS`;

        const bonusCoins = runStats.stageClearCoins || (100 + stage * 15);
        const tallyCoinsElem = document.getElementById('tallyCoinsBonus');
        if (tallyCoinsElem) {
            tallyCoinsElem.textContent = bonusCoins;
        }

        window.retroAudio.playBonus();
    }

    showGameOverModal(reason, score, stage) {
        this.gameOverModal.classList.remove('hidden');
        document.getElementById('gameOverReason').textContent = reason;
        document.getElementById('gameOverScore').textContent = `${score.toLocaleString()} PTS`;
        document.getElementById('gameOverStage').textContent = `FASE ${stage}`;
    }

    openAccountsModal() {
        this.renderAccountsList();
        this.accountsModal.classList.remove('hidden');
    }

    renderAccountsList() {
        const listContainer = document.getElementById('accountsList');
        if (!listContainer) return;

        const accounts = window.storageManager.accounts;
        const activeUser = window.storageManager.getActiveUser();

        let html = '';
        accounts.forEach(acc => {
            const isActive = activeUser && activeUser.id === acc.id;
            html += `
                <div class="account-card ${isActive ? 'active-account' : ''}">
                    <div class="account-avatar" style="background-color: ${acc.color};"></div>
                    <div class="account-details">
                        <div class="account-header">
                            <span class="account-name">${acc.username}</span>
                            ${isActive ? '<span class="active-badge">ATIVO</span>' : ''}
                        </div>
                        <div class="account-meta">
                            <span>🏆 Recorde: ${acc.highScore.toLocaleString()}</span>
                            <span>🚩 Fase Máx: ${acc.maxStage}</span>
                            <span>🎖️ Kills: ${acc.tanksDestroyed.total}</span>
                        </div>
                    </div>
                    <div class="account-actions">
                        ${!isActive ? `<button class="btn-retro btn-sm btn-select-user" data-id="${acc.id}">Selecionar</button>` : ''}
                        <button class="btn-retro btn-sm btn-view-profile" data-id="${acc.id}">Perfil</button>
                        ${accounts.length > 1 ? `<button class="btn-retro btn-sm btn-danger btn-delete-user" data-id="${acc.id}">🗑️</button>` : ''}
                    </div>
                </div>
            `;
        });

        listContainer.innerHTML = html;

        // Bind account action buttons
        listContainer.querySelectorAll('.btn-select-user').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                const user = window.storageManager.switchUser(id);
                if (user) {
                    this.showFloatingToast(`Perfil alterado para ${user.username}!`);
                    this.renderAccountsList();
                    this.updateMenuUserProfile();
                    this.updateHUD();
                }
            });
        });

        listContainer.querySelectorAll('.btn-view-profile').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                this.openProfileModal(id);
            });
        });

        listContainer.querySelectorAll('.btn-delete-user').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                if (confirm('Tem certeza que deseja apagar este perfil? Os dados serão perdidos!')) {
                    const res = window.storageManager.deleteAccount(id);
                    if (res.success) {
                        this.renderAccountsList();
                        this.updateMenuUserProfile();
                        this.updateHUD();
                    } else {
                        alert(res.message);
                    }
                }
            });
        });
    }

    openProfileModal(userId) {
        const user = window.storageManager.accounts.find(a => a.id === userId);
        if (!user) return;

        const modal = this.profileModal;
        document.getElementById('profileUsername').textContent = user.username;
        document.getElementById('profileUsername').style.color = user.color;
        document.getElementById('profileHighScore').textContent = user.highScore.toLocaleString();
        document.getElementById('profileMaxStage').textContent = user.maxStage;
        document.getElementById('profileGamesPlayed').textContent = user.gamesPlayed;
        document.getElementById('profileGamesWon').textContent = user.gamesWon;
        document.getElementById('profileTotalKills').textContent = user.tanksDestroyed.total;

        const accuracy = user.shotsFired > 0 ? Math.round((user.shotsHit / user.shotsFired) * 100) : 0;
        document.getElementById('profileAccuracy').textContent = `${accuracy}%`;

        // Kills by type
        document.getElementById('profileBasicKills').textContent = user.tanksDestroyed.basic;
        document.getElementById('profileFastKills').textContent = user.tanksDestroyed.fast;
        document.getElementById('profilePowerKills').textContent = user.tanksDestroyed.power;
        document.getElementById('profileArmorKills').textContent = user.tanksDestroyed.armor;

        // Achievements list
        const achList = document.getElementById('profileAchievementsList');
        let achHtml = '';
        ACHIEVEMENTS_DEF.forEach(def => {
            const has = user.achievements.some(a => a.id === def.id);
            achHtml += `
                <div class="achievement-item ${has ? 'unlocked' : 'locked'}">
                    <span class="ach-icon">${def.icon}</span>
                    <div class="ach-info">
                        <strong>${def.title}</strong>
                        <p>${def.desc}</p>
                    </div>
                    <span class="ach-status">${has ? '✅ Desbloqueado' : '🔒 Bloqueado'}</span>
                </div>
            `;
        });
        achList.innerHTML = achHtml;

        modal.classList.remove('hidden');
    }

    openRankingModal() {
        this.renderRankingTable();
        this.rankingModal.classList.remove('hidden');
    }

    renderRankingTable() {
        const tbody = document.getElementById('rankingTableBody');
        if (!tbody) return;

        const data = window.storageManager.getLeaderboard(this.currentRankTab, this.includeBotsInRank);

        let html = '';
        data.forEach(item => {
            let medal = `#${item.rank}`;
            if (item.rank === 1) medal = '🥇 1º';
            else if (item.rank === 2) medal = '🥈 2º';
            else if (item.rank === 3) medal = '🥉 3º';

            html += `
                <tr class="${item.isActiveUser ? 'current-user-row' : ''} ${item.isBot ? 'bot-row' : ''}">
                    <td class="rank-pos">${medal}</td>
                    <td class="rank-user">
                        <span class="user-dot" style="background-color: ${item.color};"></span>
                        <strong>${item.username}</strong>
                        ${item.isBot ? '<span class="tag-bot">BOT</span>' : ''}
                        ${item.isActiveUser ? '<span class="tag-you">VOCÊ</span>' : ''}
                    </td>
                    <td class="rank-score">${item.highScore.toLocaleString()}</td>
                    <td class="rank-stage">${item.maxStage}</td>
                    <td class="rank-kills">${item.totalKills}</td>
                    <td class="rank-acc">${item.accuracy}%</td>
                </tr>
            `;
        });

        tbody.innerHTML = html;
    }

    openStageSelectModal() {
        const user = window.storageManager.getActiveUser();
        const maxStage = user ? user.maxStage : 1;

        document.getElementById('inputStageNumber').max = 99999;
        document.getElementById('inputStageNumber').value = 1;

        // Quick Stage Grid (First 20 stages or unlocked)
        const grid = document.getElementById('stageQuickGrid');
        let html = '';
        for (let s = 1; s <= Math.max(15, maxStage + 3); s++) {
            const isUnlocked = s <= maxStage;
            html += `
                <button class="stage-btn ${isUnlocked ? 'unlocked' : 'locked'}" data-stage="${s}">
                    ${s}
                </button>
            `;
        }
        grid.innerHTML = html;

        grid.querySelectorAll('.stage-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const s = parseInt(btn.dataset.stage, 10);
                this.stageSelectModal.classList.add('hidden');
                this.launchGame(s);
            });
        });

        this.stageSelectModal.classList.remove('hidden');
    }

    showAchievementUnlocked(ach) {
        const toast = document.createElement('div');
        toast.className = 'achievement-toast animate-slide-in';
        toast.innerHTML = `
            <div class="ach-toast-icon">${ach.icon}</div>
            <div class="ach-toast-text">
                <span class="ach-toast-title">CONQUISTA DESBLOQUEADA!</span>
                <strong class="ach-toast-name">${ach.title}</strong>
            </div>
        `;
        document.body.appendChild(toast);
        window.retroAudio.playBonus();

        setTimeout(() => {
            toast.classList.add('animate-slide-out');
            setTimeout(() => toast.remove(), 500);
        }, 4000);
    }

    showFloatingToast(message) {
        const toast = document.createElement('div');
        toast.className = 'floating-toast animate-fade';
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.remove();
        }, 2500);
    }

    openWorkshopModal(activeTab = 'weapons') {
        const user = window.storageManager.getActiveUser();
        if (!user) return;

        const coinElem = document.getElementById('workshopCoinBalance');
        if (coinElem) {
            coinElem.textContent = `🪙 ${(user.coins || 0).toLocaleString()} MOEDAS`;
        }

        // Activate tab buttons & panes
        const workshopTabs = document.querySelectorAll('.workshop-tab-btn');
        workshopTabs.forEach(b => {
            b.classList.toggle('active', b.dataset.tab === activeTab);
        });
        const tabWeapons = document.getElementById('workshopTabWeapons');
        const tabUpgrades = document.getElementById('workshopTabUpgrades');
        const tabAbilities = document.getElementById('workshopTabAbilities');
        if (tabWeapons) tabWeapons.classList.toggle('hidden', activeTab !== 'weapons');
        if (tabUpgrades) tabUpgrades.classList.toggle('hidden', activeTab !== 'upgrades');
        if (tabAbilities) tabAbilities.classList.toggle('hidden', activeTab !== 'abilities');

        this.renderWorkshopWeapons();
        this.renderWorkshopUpgrades();
        this.renderWorkshopAbilities();

        this.workshopModal.classList.remove('hidden');
    }

    renderWorkshopWeapons() {
        const grid = document.getElementById('workshopWeaponsGrid');
        if (!grid || !window.WEAPONS_CATALOG) return;
        const user = window.storageManager.getActiveUser();
        if (!user) return;

        let html = '';
        for (const [key, w] of Object.entries(window.WEAPONS_CATALOG)) {
            const isUnlocked = user.unlockedWeapons && user.unlockedWeapons.includes(w.id);
            const isEquipped = (window.game.player && window.game.player.weapon === w.id) || (!window.game.player && user.equippedWeapon === w.id);

            let actionBtn = '';
            if (isEquipped) {
                actionBtn = `<button class="btn-retro btn-sm btn-gold" disabled style="opacity:0.9;">EQUIPADA ✅</button>`;
            } else if (isUnlocked) {
                actionBtn = `<button class="btn-retro btn-sm btn-primary btn-equip-weapon" data-id="${w.id}">EQUIPAR</button>`;
            } else {
                const canAfford = user.coins >= w.price;
                actionBtn = `<button class="btn-retro btn-sm btn-gold btn-buy-weapon" data-id="${w.id}" ${canAfford ? '' : 'style="opacity:0.6;"'}>COMPRAR (🪙 ${w.price})</button>`;
            }

            html += `
                <div class="workshop-card ${isEquipped ? 'equipped-card' : ''}">
                    <div class="workshop-card-header">
                        <span class="workshop-item-icon">${w.icon}</span>
                        <div>
                            <div class="workshop-item-name">${w.name}</div>
                            <div class="workshop-item-stat">${w.dpsLabel}</div>
                        </div>
                    </div>
                    <p class="workshop-item-desc">${w.desc}</p>
                    <div style="font-size:8px; color:var(--cyan); margin-bottom:10px;">★ ${w.special}</div>
                    <div class="workshop-card-actions">
                        ${actionBtn}
                    </div>
                </div>
            `;
        }
        grid.innerHTML = html;

        grid.querySelectorAll('.btn-equip-weapon').forEach(btn => {
            btn.addEventListener('click', () => {
                const wid = btn.dataset.id;
                const res = window.storageManager.equipWeapon(wid);
                if (res.success) {
                    if (window.game.player) {
                        window.game.player.weapon = wid;
                    }
                    window.retroAudio.playUpgrade();
                    this.showFloatingToast(`Arma ${window.WEAPONS_CATALOG[wid].name} equipada!`);
                    this.openWorkshopModal('weapons');
                    this.updateHUD();
                }
            });
        });

        grid.querySelectorAll('.btn-buy-weapon').forEach(btn => {
            btn.addEventListener('click', () => {
                const wid = btn.dataset.id;
                const res = window.storageManager.buyWeapon(wid);
                if (res.success) {
                    if (window.game.player) {
                        window.game.player.weapon = wid;
                    }
                    window.retroAudio.playUpgrade();
                    this.showFloatingToast(`Arma ${window.WEAPONS_CATALOG[wid].name} comprada e equipada!`);
                    this.openWorkshopModal('weapons');
                    this.updateHUD();
                } else {
                    alert(res.message);
                }
            });
        });
    }

    renderWorkshopUpgrades() {
        const grid = document.getElementById('workshopUpgradesGrid');
        if (!grid || !window.UPGRADES_CATALOG) return;
        const user = window.storageManager.getActiveUser();
        if (!user) return;

        let html = '';
        for (const [key, u] of Object.entries(window.UPGRADES_CATALOG)) {
            const currentLvl = (user.upgrades && user.upgrades[u.id]) || 0;
            const isMax = currentLvl >= u.maxLevel;
            const nextPrice = isMax ? 0 : u.prices[currentLvl];
            const canAfford = !isMax && user.coins >= nextPrice;

            let pipsHtml = '<div class="upgrade-pips">';
            for (let i = 0; i < u.maxLevel; i++) {
                pipsHtml += `<span class="pip ${i < currentLvl ? 'active' : ''}"></span>`;
            }
            pipsHtml += '</div>';

            let actionBtn = '';
            if (isMax) {
                actionBtn = `<button class="btn-retro btn-sm" disabled style="opacity:0.6;">NÍVEL MÁXIMO (NV ${u.maxLevel})</button>`;
            } else {
                actionBtn = `<button class="btn-retro btn-sm btn-gold btn-buy-upgrade" data-id="${u.id}" ${canAfford ? '' : 'style="opacity:0.6;"'}>MELHORAR (🪙 ${nextPrice})</button>`;
            }

            html += `
                <div class="workshop-card">
                    <div class="workshop-card-header">
                        <span class="workshop-item-icon">${u.icon}</span>
                        <div>
                            <div class="workshop-item-name">${u.name}</div>
                            <div class="workshop-item-stat">Nível ${currentLvl} / ${u.maxLevel}</div>
                        </div>
                    </div>
                    ${pipsHtml}
                    <p class="workshop-item-desc">${u.desc}</p>
                    <div class="workshop-card-actions">
                        ${actionBtn}
                    </div>
                </div>
            `;
        }
        grid.innerHTML = html;

        grid.querySelectorAll('.btn-buy-upgrade').forEach(btn => {
            btn.addEventListener('click', () => {
                const uid = btn.dataset.id;
                const res = window.storageManager.buyUpgrade(uid);
                if (res.success) {
                    if (window.game.player) {
                        window.game.player.applyAccountUpgrades(res.user);
                    }
                    window.retroAudio.playUpgrade();
                    this.showFloatingToast(`${window.UPGRADES_CATALOG[uid].name} melhorado para Nível ${res.newLevel}!`);
                    this.openWorkshopModal('upgrades');
                    this.updateHUD();
                } else {
                    alert(res.message);
                }
            });
        });
    }

    renderWorkshopAbilities() {
        const grid = document.getElementById('workshopAbilitiesGrid');
        if (!grid || !window.ABILITIES_CATALOG) return;
        const user = window.storageManager.getActiveUser();
        if (!user) return;

        let html = '';
        for (const [key, a] of Object.entries(window.ABILITIES_CATALOG)) {
            const chargeKey = key === 'airstrike' ? 'airstrikeCharges' : 'shieldCharges';
            const charges = (user.specialAbilities && user.specialAbilities[chargeKey]) || 0;
            const canAfford = user.coins >= a.price;

            html += `
                <div class="workshop-card">
                    <div class="workshop-card-header">
                        <span class="workshop-item-icon">${a.icon}</span>
                        <div>
                            <div class="workshop-item-name">${a.name}</div>
                            <div class="workshop-item-stat" style="color:var(--cyan);">Em estoque: ${charges} cargas</div>
                        </div>
                    </div>
                    <p class="workshop-item-desc">${a.desc}</p>
                    <div class="workshop-card-actions">
                        <button class="btn-retro btn-sm btn-gold btn-buy-ability" data-id="${a.id}" ${canAfford ? '' : 'style="opacity:0.6;"'}>COMPRAR +1 (🪙 ${a.price})</button>
                    </div>
                </div>
            `;
        }
        grid.innerHTML = html;

        grid.querySelectorAll('.btn-buy-ability').forEach(btn => {
            btn.addEventListener('click', () => {
                const aid = btn.dataset.id;
                const res = window.storageManager.buyAbility(aid);
                if (res.success) {
                    window.retroAudio.playUpgrade();
                    this.showFloatingToast(`+1 Carga de ${window.ABILITIES_CATALOG[aid].name} adquirida!`);
                    this.openWorkshopModal('abilities');
                    this.updateHUD();
                } else {
                    alert(res.message);
                }
            });
        });
    }
}

// Global UI instance initialized safely
function initTankGameApp() {
    if (!window.uiManager) {
        window.uiManager = new UIManager();
        if (window.game) {
            window.game.startLoop();
        }
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTankGameApp);
} else {
    initTankGameApp();
}
