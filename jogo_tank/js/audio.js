/**
 * BATTLE CITY / TANK 1990 - Web Audio API Synthesizer
 * 8-Bit Retro Sound Effects & Jingles
 */

class RetroAudio {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.volume = 0.5;
        this.engineOsc = null;
        this.engineGain = null;
        this.isEngineRunning = false;
    }

    init() {
        try {
            if (!this.ctx) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (AudioContext) {
                    this.ctx = new AudioContext();
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        } catch (e) {
            console.warn("AudioContext init error:", e);
        }
    }

    setMuted(muted) {
        this.muted = muted;
        if (this.muted && this.engineGain && this.ctx) {
            this.engineGain.gain.setValueAtTime(0, this.ctx.currentTime);
        }
    }

    setVolume(val) {
        this.volume = Math.max(0, Math.min(1, val));
    }

    // Play retro shoot sound
    playShoot() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(700, t);
        osc.frequency.exponentialRampToValueAtTime(120, t + 0.12);

        gain.gain.setValueAtTime(0.3 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.12);
    }

    // Metallic bullet hitting steel
    playSteelHit() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(1400, t);
        osc.frequency.setValueAtTime(1800, t + 0.04);
        osc.frequency.setValueAtTime(1200, t + 0.08);

        gain.gain.setValueAtTime(0.35 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.1);
    }

    // Bullet hitting brick wall
    playBrickHit() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const bufferSize = this.ctx.sampleRate * 0.08;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 600;

        const gain = this.ctx.createGain();
        const t = this.ctx.currentTime;
        gain.gain.setValueAtTime(0.3 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        noise.start(t);
    }

    // Tank explosion
    playExplosion(isLarge = false) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const duration = isLarge ? 0.45 : 0.25;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-3 * (i / bufferSize));
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isLarge ? 400 : 800, this.ctx.currentTime);
        filter.frequency.linearRampToValueAtTime(60, this.ctx.currentTime + duration);

        const gain = this.ctx.createGain();
        const t = this.ctx.currentTime;
        gain.gain.setValueAtTime(0.6 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        noise.start(t);

        // Sub bass thump for large explosion
        if (isLarge) {
            const osc = this.ctx.createOscillator();
            const bassGain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(110, t);
            osc.frequency.exponentialRampToValueAtTime(25, t + duration);
            bassGain.gain.setValueAtTime(0.5 * this.volume, t);
            bassGain.gain.exponentialRampToValueAtTime(0.01, t + duration);
            osc.connect(bassGain);
            bassGain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + duration);
        }
    }

    // Powerup appears
    playPowerupSpawn() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const notes = [440, 554, 659, 880];
        const t = this.ctx.currentTime;
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            const start = t + idx * 0.06;
            gain.gain.setValueAtTime(0.25 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + 0.08);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + 0.08);
        });
    }

    // Collect powerup
    playPowerupPick() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
        const t = this.ctx.currentTime;
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.value = freq;
            const start = t + idx * 0.05;
            gain.gain.setValueAtTime(0.25 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + 0.1);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + 0.1);
        });
    }

    // Bonus 1-UP life
    playExtraLife() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const notes = [330, 392, 659, 523, 587, 784];
        const t = this.ctx.currentTime;
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.value = freq;
            const start = t + idx * 0.08;
            gain.gain.setValueAtTime(0.3 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + 0.14);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + 0.14);
        });
    }

    // Classic Battle City Stage Start Jingle!
    playStageStart() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        // Battle City intro melody: D4, F4, D4, G4, F4, D4, C4, D4...
        const melody = [
            { f: 293.66, d: 0.12 }, // D4
            { f: 349.23, d: 0.12 }, // F4
            { f: 293.66, d: 0.12 }, // D4
            { f: 392.00, d: 0.18 }, // G4
            { f: 349.23, d: 0.18 }, // F4
            { f: 293.66, d: 0.18 }, // D4
            { f: 261.63, d: 0.15 }, // C4
            { f: 293.66, d: 0.35 }  // D4 (hold)
        ];

        let offset = 0;
        melody.forEach(note => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.value = note.f;

            const start = t + offset;
            gain.gain.setValueAtTime(0.35 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + note.d);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(start);
            osc.stop(start + note.d);
            offset += note.d + 0.03;
        });
    }

    // Game Over descending sound
    playGameOver() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const notes = [440, 415, 392, 370, 349, 311, 261];
        let offset = 0;
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.value = freq;
            const start = t + offset;
            const dur = idx === notes.length - 1 ? 0.6 : 0.14;
            gain.gain.setValueAtTime(0.35 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + dur);
            offset += dur + 0.02;
        });
    }

    // Base Destroyed Dramatic sound
    playBaseDestroyed() {
        this.playExplosion(true);
        setTimeout(() => this.playExplosion(true), 250);
        setTimeout(() => this.playGameOver(), 600);
    }

    // Coin collection chime
    playCoin() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(987.77, t); // B5
        osc.frequency.setValueAtTime(1318.51, t + 0.07); // E6

        gain.gain.setValueAtTime(0.25 * this.volume, t);
        gain.gain.setValueAtTime(0.25 * this.volume, t + 0.07);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.28);
    }

    // Shop purchase / upgrade fanfare
    playUpgrade() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const notes = [392.00, 493.88, 587.33, 783.99]; // G4, B4, D5, G5
        const t = this.ctx.currentTime;
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            const start = t + idx * 0.06;
            gain.gain.setValueAtTime(0.3 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.01, start + 0.12);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + 0.12);
        });
    }

    // Laser beam shot
    playLaser() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1200, t);
        osc.frequency.exponentialRampToValueAtTime(200, t + 0.18);

        gain.gain.setValueAtTime(0.28 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.18);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.18);
    }

    // Missile launch
    playMissile() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, t);
        osc.frequency.linearRampToValueAtTime(550, t + 0.12);

        gain.gain.setValueAtTime(0.35 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.22);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.22);
    }

    // Air strike whistle & barrage
    playAirstrike() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1600, t);
        osc.frequency.exponentialRampToValueAtTime(200, t + 0.4);

        gain.gain.setValueAtTime(0.4 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.4);

        setTimeout(() => this.playExplosion(true), 380);
        setTimeout(() => this.playExplosion(true), 550);
        setTimeout(() => this.playExplosion(true), 720);
    }

    // Emergency shield activate
    playShield() {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.linearRampToValueAtTime(880, t + 0.15);
        osc.frequency.linearRampToValueAtTime(600, t + 0.3);

        gain.gain.setValueAtTime(0.3 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + 0.3);
    }

    // Engine loop for moving player
    startEngine() {
        if (this.isEngineRunning || this.muted) return;
        this.init();
        if (!this.ctx) return;
        try {
            const t = this.ctx.currentTime;
            this.engineOsc = this.ctx.createOscillator();
            this.engineGain = this.ctx.createGain();

            this.engineOsc.type = 'triangle';
            this.engineOsc.frequency.setValueAtTime(45, t);

            this.engineGain.gain.setValueAtTime(0.08 * this.volume, t);

            this.engineOsc.connect(this.engineGain);
            this.engineGain.connect(this.ctx.destination);

            this.engineOsc.start(t);
            this.isEngineRunning = true;
        } catch (e) {
            console.warn("Engine audio init error", e);
        }
    }

    setEngineMoving(moving) {
        if (!this.engineOsc || !this.engineGain || this.muted) return;
        const t = this.ctx.currentTime;
        if (moving) {
            this.engineOsc.frequency.linearRampToValueAtTime(80, t + 0.05);
            this.engineGain.gain.linearRampToValueAtTime(0.12 * this.volume, t + 0.05);
        } else {
            this.engineOsc.frequency.linearRampToValueAtTime(45, t + 0.05);
            this.engineGain.gain.linearRampToValueAtTime(0.06 * this.volume, t + 0.05);
        }
    }

    stopEngine() {
        if (!this.isEngineRunning) return;
        try {
            if (this.engineOsc) {
                this.engineOsc.stop();
                this.engineOsc.disconnect();
            }
            if (this.engineGain) {
                this.engineGain.disconnect();
            }
        } catch (e) {}
        this.engineOsc = null;
        this.engineGain = null;
        this.isEngineRunning = false;
    }
}

// Global audio instance
window.retroAudio = new RetroAudio();
