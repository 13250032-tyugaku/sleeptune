/**
 * SleepTune - 睡眠・仮眠サポートアプリ 完全統合版
 * ・高精度4-7-8入眠呼吸法ガイド（Date.now()基準の19秒サイクル＆綺麗な改行表示）
 * ・就寝リマインダー通知（Web Notification API ＋ チャイム通知）
 * ・二度寝防止ミッション（計算問題 / 3秒長押し）
 * ・高密度アラーム音＆起床5分前からの5分間フェードイン制御
 * ・スヌーズ機能・おやすみ減光機能・PWA対応・JSONバックアップ・手動編集
 * ・9カテゴリー・多段階グレード進化バッジ（連続記録のみ5グレード[最終1年]、その他8種は各3グレード）
 */

// ==================== 1. マスター定義 ====================
const SOUND_PROFILES = {
    deep_drone: {
        id: 'deep_drone',
        title: '深海アンビエント・ドローン',
        desc: '副交感神経を優位にし、身体の重い疲労を解きほぐす低周波アンビエント音です。'
    },
    pink_rain: {
        id: 'pink_rain',
        title: '穏やかな夜雨・ピンクノイズ',
        desc: '脳内の雑念や考え事をかき消し、静かな集中と入眠を促す自然な雨音風ノイズです。'
    },
    music_box: {
        id: 'music_box',
        title: '星屑のオルゴール',
        desc: '不安や緊張を和らげる、優しい正弦波ベルのゆったりとしたランダムメロディです。'
    },
    forest_breeze: {
        id: 'forest_breeze',
        title: '静寂の森とせせらぎ',
        desc: 'ゆらぎのある柔らかな和音と風音で、目の疲れと日中のストレスを癒やします。'
    }
};

const ALARM_PROFILES = {
    gentle_bell:   { id: 'gentle_bell',   title: '高密度目覚ましベル' },
    morning_chime: { id: 'morning_chime', title: '朝露の連打チャイム' },
    soft_harp:     { id: 'soft_harp',     title: '柔らかなハープ' },
    bird_song:     { id: 'bird_song',     title: '小鳥のさえずり' }
};

const MISSION_LABELS = {
    none: '停止条件なし',
    math: '計算問題ミッション',
    hold: '3秒長押しミッション'
};

// 9カテゴリー（連続記録のみ5グレード[最終1年]、その他8カテゴリーは各3グレード = 全29グレード）
const BADGE_CATEGORIES = [
    {
        id: 'streak',
        name: '連続睡眠記録',
        icon: '🔥',
        isFiveGrade: true,
        grades: [
            { level: 1, title: 'ブロンズ（3日連続）',      target: 3,   desc: '3日連続で睡眠を記録' },
            { level: 2, title: 'シルバー（7日連続）',      target: 7,   desc: '1週間連続で睡眠を記録' },
            { level: 3, title: 'ゴールド（30日連続）',     target: 30,  desc: '1ヶ月連続で睡眠を記録' },
            { level: 4, title: 'プラチナ（100日連続）',    target: 100, desc: '100日連続で睡眠を記録' },
            { level: 5, title: 'レジェンド（365日・1年）', target: 365, desc: '1年間毎日連続で睡眠を記録！' }
        ]
    },
    {
        id: 'sleep_count',
        name: '睡眠ログ累計',
        icon: '🌙',
        grades: [
            { level: 1, title: 'ブロンズ（1回）',  target: 1,  desc: '初めての睡眠を記録' },
            { level: 2, title: 'シルバー（10回）', target: 10, desc: '睡眠を累計10回記録' },
            { level: 3, title: 'ゴールド（30回）', target: 30, desc: '睡眠を累計30回記録' }
        ]
    },
    {
        id: 'goal_count',
        name: '目標時間達成',
        icon: '🎯',
        grades: [
            { level: 1, title: 'ブロンズ（1回）',  target: 1,  desc: '目標睡眠時間を1回達成' },
            { level: 2, title: 'シルバー（5回）',  target: 5,  desc: '目標睡眠時間を5回達成' },
            { level: 3, title: 'ゴールド（20回）', target: 20, desc: '目標睡眠時間を20回達成' }
        ]
    },
    {
        id: 'fresh_wake',
        name: '最高の目覚め',
        icon: '✨',
        grades: [
            { level: 1, title: 'ブロンズ（1回）',  target: 1,  desc: 'スッキリ度5を1回獲得' },
            { level: 2, title: 'シルバー（5回）',  target: 5,  desc: 'スッキリ度5を5回獲得' },
            { level: 3, title: 'ゴールド（15回）', target: 15, desc: 'スッキリ度5を15回獲得' }
        ]
    },
    {
        id: 'early_sleep',
        name: 'シンデレラ就寝',
        icon: '🦉',
        grades: [
            { level: 1, title: 'ブロンズ（1回）',  target: 1,  desc: '23:30前に1回就寝する' },
            { level: 2, title: 'シルバー（5回）',  target: 5,  desc: '23:30前に5回就寝する' },
            { level: 3, title: 'ゴールド（15回）', target: 15, desc: '23:30前に15回就寝する' }
        ]
    },
    {
        id: 'early_wake',
        name: '早起き鳥',
        icon: '🌅',
        grades: [
            { level: 1, title: 'ブロンズ（1回）',  target: 1,  desc: '朝6:30前に1回起床する' },
            { level: 2, title: 'シルバー（5回）',  target: 5,  desc: '朝6:30前に5回起床する' },
            { level: 3, title: 'ゴールド（15回）', target: 15, desc: '朝6:30前に15回起床する' }
        ]
    },
    {
        id: 'long_sleep',
        name: 'ぐっすりロング',
        icon: '🛌',
        grades: [
            { level: 1, title: 'ブロンズ（1回）',  target: 1,  desc: '8時間以上の睡眠を1回記録' },
            { level: 2, title: 'シルバー（3回）',  target: 3,  desc: '8時間以上の睡眠を3回記録' },
            { level: 3, title: 'ゴールド（10回）', target: 10, desc: '8時間以上の睡眠を10回記録' }
        ]
    },
    {
        id: 'nap_count',
        name: 'パワーナッパー',
        icon: '☕',
        grades: [
            { level: 1, title: 'ブロンズ（1回）',  target: 1,  desc: '初めての仮眠を記録' },
            { level: 2, title: 'シルバー（5回）',  target: 5,  desc: '仮眠を累計5回実践' },
            { level: 3, title: 'ゴールド（15回）', target: 15, desc: '仮眠を累計15回実践' }
        ]
    },
    {
        id: 'sound_explorer',
        name: 'サウンド探求者',
        icon: '🎧',
        grades: [
            { level: 1, title: 'ブロンズ（2種）',  target: 2, desc: '2種類の睡眠BGMを体験' },
            { level: 2, title: 'シルバー（3種）', target: 3, desc: '3種類の睡眠BGMを体験' },
            { level: 3, title: 'ゴールド（全4種）', target: 4, desc: '全4種類の睡眠BGMを制覇' }
        ]
    }
];

// ==================== 2. 音響・アラーム・呼吸ガイド音エンジン ====================
class SleepAudioEngine {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.alarmBus = null;
        this.streamDest = null;
        this.bgAudioEl = null;
        this.wakeLock = null;

        this.activeNodes = [];
        this.intervalIds = [];
        this.isPlaying = false;
        this.alarmInterval = null;
        this.previewTimeout = null;
        this.alarmStartTimeMs = 0;
        this.alarmRampDurationMs = 5 * 60 * 1000;

        this.volume = 0.45;
        this.alarmMaxVolume = 0.95;
    }

    initContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();

            this.streamDest = this.ctx.createMediaStreamDestination();
            this.bgAudioEl = document.createElement('audio');
            this.bgAudioEl.setAttribute('playsinline', '');
            this.bgAudioEl.srcObject = this.streamDest.stream;
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        if (this.bgAudioEl && this.bgAudioEl.paused) {
            this.bgAudioEl.play().catch(() => {});
        }

        if (!this.alarmBus) {
            const compressor = this.ctx.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
            compressor.knee.setValueAtTime(10, this.ctx.currentTime);
            compressor.ratio.setValueAtTime(10, this.ctx.currentTime);
            compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
            compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

            const boostGain = this.ctx.createGain();
            boostGain.gain.setValueAtTime(1.8, this.ctx.currentTime);

            compressor.connect(boostGain);
            boostGain.connect(this.ctx.destination);
            if (this.streamDest) {
                boostGain.connect(this.streamDest);
            }
            this.alarmBus = compressor;
        }
    }

    async requestWakeLock() {
        if ('wakeLock' in navigator) {
            try {
                this.wakeLock = await navigator.wakeLock.request('screen');
            } catch {}
        }
    }

    releaseWakeLock() {
        if (this.wakeLock) {
            this.wakeLock.release().catch(() => {});
            this.wakeLock = null;
        }
    }

    updateMediaSession(title, artist = 'SleepTune') {
        if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title,
                artist,
                album: 'SleepTune 睡眠サポート'
            });
            navigator.mediaSession.playbackState = 'playing';
        }
    }

    stopSleepSound() {
        this.activeNodes.forEach(node => {
            try { node.stop(); } catch {}
            try { node.disconnect(); } catch {}
        });
        this.activeNodes = [];
        this.intervalIds.forEach(id => clearInterval(id));
        this.intervalIds = [];
        this.isPlaying = false;
    }

    setVolume(val) {
        this.volume = parseFloat(val);
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
        }
    }

    setAlarmMaxVolume(val) {
        this.alarmMaxVolume = parseFloat(val);
    }

    fadeOutAndStop(durationSeconds = 10) {
        if (!this.masterGain || !this.ctx || !this.isPlaying) return;
        const now = this.ctx.currentTime;
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + durationSeconds);
        setTimeout(() => {
            this.stopSleepSound();
            this._startSilentKeepAlive();
        }, durationSeconds * 1000);
    }

    _startSilentKeepAlive() {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.value = 30;
        gain.gain.value = 0.00001;
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        if (this.streamDest) gain.connect(this.streamDest);
        osc.start();
        this.activeNodes.push(osc);
    }

    playBreathCue(phase) {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';

        if (phase === 'inhale') {
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.linearRampToValueAtTime(330, now + 3.8);
        } else if (phase === 'hold') {
            osc.frequency.setValueAtTime(330, now);
        } else {
            osc.frequency.setValueAtTime(330, now);
            osc.frequency.linearRampToValueAtTime(196, now + 7.5);
        }

        const cueVol = Math.max(0.02, this.volume * 0.15);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(cueVol, now + 0.4);
        gain.gain.linearRampToValueAtTime(0.0001, now + (phase === 'exhale' ? 7.8 : 3.9));

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 8.0);
    }

    playReminderChime() {
        this.initContext();
        const now = this.ctx.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.001, now + idx * 0.22);
            gain.gain.exponentialRampToValueAtTime(0.25, now + idx * 0.22 + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.22 + 1.2);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.22);
            osc.stop(now + idx * 0.22 + 1.3);
        });
    }

    playSleepSound(profileId) {
        this.initContext();
        this.stopSleepSound();
        this.requestWakeLock();

        const profile = SOUND_PROFILES[profileId] || SOUND_PROFILES.deep_drone;
        this.updateMediaSession(profile.title, '睡眠サウンド再生中');

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.01, this.ctx.currentTime);
        this.masterGain.gain.linearRampToValueAtTime(this.volume, this.ctx.currentTime + 2.0);
        this.masterGain.connect(this.ctx.destination);
        if (this.streamDest) {
            this.masterGain.connect(this.streamDest);
        }

        if (profileId === 'deep_drone') this._buildDeepDrone();
        else if (profileId === 'pink_rain') this._buildPinkNoise();
        else if (profileId === 'music_box') this._buildMusicBox();
        else this._buildForestBreeze();

        this.isPlaying = true;
    }

    _buildDeepDrone() {
        [110, 164.81, 220].forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = idx === 0 ? 'sine' : 'triangle';
            osc.frequency.value = f;

            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            lfo.frequency.value = 0.08 + idx * 0.03;
            lfoGain.gain.value = 0.05;

            gain.gain.value = idx === 0 ? 0.2 : 0.07;
            lfo.connect(lfoGain);
            lfoGain.connect(gain.gain);

            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start();
            lfo.start();
            this.activeNodes.push(osc, lfo);
        });
    }

    _buildPinkNoise() {
        const bufferSize = this.ctx.sampleRate * 4;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
            b6 = white * 0.115926;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 620;

        noise.connect(filter);
        filter.connect(this.masterGain);
        noise.start();
        this.activeNodes.push(noise);
    }

    _buildMusicBox() {
        const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33];
        const playNote = () => {
            if (!this.ctx || !this.isPlaying) return;
            const freq = notes[Math.floor(Math.random() * notes.length)];
            const osc = this.ctx.createOscillator();
            const noteGain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;

            const now = this.ctx.currentTime;
            noteGain.gain.setValueAtTime(0.001, now);
            noteGain.gain.exponentialRampToValueAtTime(0.2, now + 0.08);
            noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

            osc.connect(noteGain);
            noteGain.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 3.3);
        };
        playNote();
        this.intervalIds.push(setInterval(playNote, 2500));
    }

    _buildForestBreeze() {
        this._buildPinkNoise();
        [174.61, 220.00, 261.63].forEach(f => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = f;
            gain.gain.value = 0.06;
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start();
            this.activeNodes.push(osc);
        });
    }

    // ==================== 高密度アラーム（5分間フェードイン or 即時） ====================
    startAlarm(alarmType = 'gentle_bell', options = {}) {
        const { isPreview = false, rampDurationMs = 5 * 60 * 1000, onVolumeUpdate = null } = options;

        this.initContext();
        if (!isPreview) {
            this.stopSleepSound();
            this.updateMediaSession('⏰ 起床アラーム鳴動中', 'SleepTune');
        }
        this.stopAlarm();

        this.alarmStartTimeMs = Date.now();
        this.alarmRampDurationMs = rampDurationMs;

        const triggerDensePhrase = () => {
            let ratio = 1.0;
            if (!isPreview && this.alarmRampDurationMs > 0) {
                const elapsed = Date.now() - this.alarmStartTimeMs;
                ratio = Math.min(1.0, 0.05 + (elapsed / this.alarmRampDurationMs) * 0.95);
            }

            const effectiveVolume = ratio * this.alarmMaxVolume;
            if (onVolumeUpdate) {
                onVolumeUpdate(Math.round(ratio * 100));
            }

            this._playHighDensityPhrase(alarmType, effectiveVolume);
        };

        triggerDensePhrase();
        this.alarmInterval = setInterval(triggerDensePhrase, 950);

        if (isPreview) {
            this.previewTimeout = setTimeout(() => {
                this.stopAlarm();
            }, 3000);
        }
    }

    _playHighDensityPhrase(alarmType, volScale) {
        const now = this.ctx.currentTime;

        if (alarmType === 'morning_chime') {
            const notes = [587.33, 739.99, 880.00, 1174.66, 880.00, 1174.66];
            notes.forEach((freq, i) => {
                this._richTone(freq, 'triangle', now + i * 0.11, 0.45, 0.82 * volScale);
                this._richTone(freq * 2, 'sine', now + i * 0.11, 0.35, 0.40 * volScale);
            });
        } else if (alarmType === 'soft_harp') {
            const notes = [523.25, 659.25, 783.99, 987.77, 1318.51, 1567.98, 1318.51];
            notes.forEach((freq, i) => {
                this._richTone(freq, 'triangle', now + i * 0.09, 0.55, 0.80 * volScale);
            });
        } else if (alarmType === 'bird_song') {
            [0, 0.16, 0.34, 0.52, 0.70].forEach((offset, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                const baseF = idx % 2 === 0 ? 1760 : 2217;
                osc.frequency.setValueAtTime(baseF, now + offset);
                osc.frequency.exponentialRampToValueAtTime(baseF * 1.28, now + offset + 0.06);
                osc.frequency.exponentialRampToValueAtTime(baseF * 0.92, now + offset + 0.13);

                gain.gain.setValueAtTime(0.001, now + offset);
                gain.gain.exponentialRampToValueAtTime(Math.max(0.01, 0.82 * volScale), now + offset + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);

                osc.connect(gain);
                gain.connect(this.alarmBus);
                osc.start(now + offset);
                osc.stop(now + offset + 0.15);
            });
        } else {
            [0, 0.13, 0.26, 0.39, 0.52, 0.65].forEach(offset => {
                this._richTone(1760, 'square', now + offset, 0.08, 0.65 * volScale);
                this._richTone(2637, 'triangle', now + offset, 0.08, 0.60 * volScale);
            });
        }
    }

    _richTone(freq, type, startTime, duration, peakGain) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = type;
        osc.frequency.value = freq;

        filter.type = 'lowpass';
        filter.frequency.value = 4000;

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.005, peakGain), startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.alarmBus);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.03);
    }

    stopAlarm() {
        if (this.alarmInterval) {
            clearInterval(this.alarmInterval);
            this.alarmInterval = null;
        }
        if (this.previewTimeout) {
            clearTimeout(this.previewTimeout);
            this.previewTimeout = null;
        }
        this.releaseWakeLock();
    }
}

// ==================== 3. Web Worker バックグラウンドクロック ====================
function createBackgroundTicker(onTickCallback) {
    const workerCode = `setInterval(() => self.postMessage('tick'), 1000);`;
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const worker = new Worker(URL.createObjectURL(blob));
    worker.onmessage = () => onTickCallback();
    return worker;
}

// ==================== 4. アプリ状態＆データ管理 ====================
const audioEngine = new SleepAudioEngine();
const STORAGE_KEY = 'sleeptune_records_v3';
const GOAL_KEY = 'sleeptune_goal_hours';
const REMINDER_KEY = 'sleeptune_bedtime_reminder';

let appState = {
    surveyMode: 'normal',
    activeQuestionKeys: [],
    wizardIndex: 0,

    // 就寝リマインダー通知設定
    reminderEnabled: false,
    reminderTime: '23:00',
    lastReminderDate: '',

    // 呼吸法ガイド状態 (4秒吸う -> 7秒止める -> 8秒吐く = 19秒サイクル)
    breathingActive: false,
    breathingStartMs: 0,
    breathingLastPhase: '',
    breathingTimerId: null,

    // 睡眠状態
    sleepActive: false,
    sleepStartTime: null,
    sleepStartTimeStr: '--:--',
    alarmTimeStr: '07:00',
    alarmPrestartStr: '06:55',
    alarmSoundId: 'gentle_bell',
    alarmMission: 'math',
    missionSolved: true,
    mathAnswer: 0,
    alarmTriggered: false,
    snoozeTargetHHMM: null,
    currentSoundId: 'deep_drone',
    fadeoutRemainingSec: 0,

    // 仮眠状態
    napActive: false,
    napStartTimeStr: '--:--',
    napRemainingSec: 15 * 60,
    napInitialMinutes: 15,
    napAlarmSoundId: 'gentle_bell',

    modalContext: null,
    selectedRating: 4
};

function formatHHMM(dateObj) {
    return `${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`;
}

function shiftHHMM(hhmm, deltaMinutes) {
    const [h, m] = hhmm.split(':').map(Number);
    let total = (h * 60 + m + deltaMinutes) % 1440;
    if (total < 0) total += 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function calcDurationMinutesFromTimes(startHHMM, endHHMM) {
    const [sh, sm] = startHHMM.split(':').map(Number);
    const [eh, em] = endHHMM.split(':').map(Number);
    let diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff <= 0) diff += 1440;
    return diff;
}

function getRecords() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        return [];
    }
}

function setRecords(records) {
    records.sort((a, b) => (b.date + b.startTime).localeCompare(a.date + a.startTime));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function saveOrUpdateRecord(record) {
    const records = getRecords();
    const idx = records.findIndex(r => r.id === record.id);
    if (idx >= 0) records[idx] = record;
    else records.unshift(record);
    setRecords(records);
}

function deleteRecord(id) {
    if (!confirm('この記録を削除しますか？')) return;
    setRecords(getRecords().filter(r => r.id !== id));
    renderRecords();
    renderAnalysis();
}

function getTargetHours() {
    return parseFloat(localStorage.getItem(GOAL_KEY)) || 7.0;
}

// ==================== 5. 初期化＆イベント登録 ====================
document.addEventListener('DOMContentLoaded', () => {
    registerServiceWorker();
    setupBedtimeReminder();
    startBackgroundClock();
    setupNavigation();
    setupSleepFlow();
    setupBreathingGuide();
    setupNapFlow();
    setupRecordManagement();
    setupModalFlow();

    const goalSelect = document.getElementById('target-sleep-hours');
    goalSelect.value = String(getTargetHours());
    goalSelect.addEventListener('change', (e) => {
        localStorage.setItem(GOAL_KEY, e.target.value);
        renderAnalysis();
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && (appState.sleepActive || appState.napActive)) {
            audioEngine.requestWakeLock();
        }
    });

    if (getRecords().length === 0) {
        insertInitialSamples();
    }

    renderRecords();
    renderAnalysis();
});

function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./suimin-sw.js').catch(() => {});
    }
}

// ==================== 6. 就寝リマインダー通知設定 ====================
function setupBedtimeReminder() {
    const toggle = document.getElementById('bedtime-reminder-toggle');
    const timeInput = document.getElementById('bedtime-reminder-time');
    const badge = document.getElementById('reminder-status-badge');

    try {
        const saved = JSON.parse(localStorage.getItem(REMINDER_KEY));
        if (saved) {
            appState.reminderEnabled = !!saved.enabled;
            appState.reminderTime = saved.time || '23:00';
        }
    } catch {}

    toggle.checked = appState.reminderEnabled;
    timeInput.value = appState.reminderTime;
    updateReminderBadge();

    function updateReminderBadge() {
        badge.textContent = appState.reminderEnabled ? 'ON' : 'OFF';
        badge.classList.toggle('on', appState.reminderEnabled);
    }

    function saveReminderState() {
        localStorage.setItem(REMINDER_KEY, JSON.stringify({
            enabled: appState.reminderEnabled,
            time: appState.reminderTime
        }));
    }

    toggle.addEventListener('change', async () => {
        if (toggle.checked) {
            if ('Notification' in window && Notification.permission !== 'granted') {
                const perm = await Notification.requestPermission();
                if (perm !== 'granted') {
                    alert('ブラウザの通知が許可されていないため、アプリ内チャイム通知のみで動作します。');
                }
            }
            appState.reminderEnabled = true;
        } else {
            appState.reminderEnabled = false;
        }
        updateReminderBadge();
        saveReminderState();
    });

    timeInput.addEventListener('change', () => {
        appState.reminderTime = timeInput.value;
        saveReminderState();
    });

    document.getElementById('btn-test-reminder').addEventListener('click', () => {
        fireBedtimeNotification(true);
    });
}

function fireBedtimeNotification(isTest = false) {
    audioEngine.playReminderChime();
    const title = isTest ? 'SleepTune テスト通知' : '🌙 そろそろ睡眠準備の時間です';
    const body = '画面の光を落として、アンケートから睡眠サウンドをセットしましょう。';

    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body });
    } else if (isTest) {
        alert(`${title}\n${body}`);
    }
}

// ==================== 7. バックグラウンド1秒監視ループ ====================
function startBackgroundClock() {
    const dateEl = document.getElementById('live-date');
    const clockEl = document.getElementById('live-clock');
    const dimmerClockEl = document.getElementById('dimmer-clock');
    const days = ['日', '月', '火', '水', '木', '金', '土'];

    const onEverySecond = () => {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const todayStr = `${y}-${m}-${d}`;
        dateEl.textContent = `${y}/${m}/${d} (${days[now.getDay()]})`;

        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');
        const nowHHMM = `${hh}:${mm}`;

        clockEl.textContent = `${nowHHMM}:${ss}`;
        if (dimmerClockEl) dimmerClockEl.textContent = nowHHMM;

        // 0. 就寝リマインダー通知チェック
        if (appState.reminderEnabled && !appState.sleepActive && nowHHMM === appState.reminderTime) {
            if (appState.lastReminderDate !== todayStr) {
                appState.lastReminderDate = todayStr;
                fireBedtimeNotification(false);
            }
        }

        // 1. 睡眠アラーム判定（起床5分前の prestart 時刻で5分間フェードイン開始）
        if (appState.sleepActive && !appState.alarmTriggered && parseInt(ss, 10) < 3) {
            if (nowHHMM === appState.alarmPrestartStr) {
                triggerAlarmModal('sleep', 5 * 60 * 1000);
            } else if (appState.snoozeTargetHHMM && nowHHMM === appState.snoozeTargetHHMM) {
                appState.snoozeTargetHHMM = null;
                triggerAlarmModal('sleep', 30 * 1000);
            }
        }

        // 2. 睡眠BGMフェードアウト
        if (appState.sleepActive && appState.fadeoutRemainingSec > 0) {
            appState.fadeoutRemainingSec--;
            const labelEl = document.getElementById('fadeout-remaining');
            if (appState.fadeoutRemainingSec <= 0) {
                labelEl.textContent = '音楽は自動停止しました（アラーム待機中）';
                if (!appState.breathingActive) {
                    document.getElementById('sound-orb').classList.remove('playing');
                }
                document.getElementById('btn-toggle-sleep-audio').textContent = '▶ 再生再開';
            } else if (appState.fadeoutRemainingSec === 10) {
                audioEngine.fadeOutAndStop(10);
            } else {
                labelEl.textContent = `音楽自動停止まで: 約${Math.ceil(appState.fadeoutRemainingSec / 60)}分`;
            }
        }

        // 3. 仮眠タイマーカウントダウン
        if (appState.napActive && appState.napRemainingSec > 0) {
            appState.napRemainingSec--;
            updateNapDisplay(appState.napRemainingSec);

            if (appState.napRemainingSec <= 0) {
                appState.napActive = false;
                document.getElementById('btn-start-nap').disabled = false;
                document.getElementById('btn-stop-nap').disabled = true;
                document.getElementById('nap-status-text').textContent = '仮眠終了';
                triggerAlarmModal('nap', 15 * 1000);
            }
        }
    };

    onEverySecond();
    createBackgroundTicker(onEverySecond);
}

// ==================== 8. 4-7-8 入眠呼吸法ガイド（高精度タイマー＆綺麗な改行表示） ====================
function setupBreathingGuide() {
    const toggleBtn = document.getElementById('btn-toggle-breathing');
    toggleBtn.addEventListener('click', () => {
        if (appState.breathingActive) {
            stopBreathingGuide();
        } else {
            startBreathingGuide();
        }
    });
}

function startBreathingGuide() {
    audioEngine.initContext();
    stopBreathingGuide();

    appState.breathingActive = true;
    appState.breathingStartMs = Date.now();
    appState.breathingLastPhase = '';

    const orb = document.getElementById('sound-orb');
    orb.classList.remove('playing');
    orb.classList.add('breathing-mode');

    document.getElementById('btn-toggle-breathing').textContent = '⏹ 呼吸ガイド停止';
    document.getElementById('breathing-bar-wrap').classList.remove('hidden');

    updateBreathingCycle();
    appState.breathingTimerId = setInterval(() => {
        if (appState.breathingActive) {
            updateBreathingCycle();
        }
    }, 200);
}

function stopBreathingGuide() {
    appState.breathingActive = false;
    appState.breathingLastPhase = '';
    if (appState.breathingTimerId) {
        clearInterval(appState.breathingTimerId);
        appState.breathingTimerId = null;
    }

    const orb = document.getElementById('sound-orb');
    orb.classList.remove('breathing-mode');
    orb.style.transition = '';
    orb.style.transform = '';
    if (audioEngine.isPlaying) {
        orb.classList.add('playing');
    }

    document.getElementById('orb-center-text').innerHTML = '🎵';
    document.getElementById('btn-toggle-breathing').textContent = '▶ 呼吸ガイド開始';
    document.getElementById('breathing-instruction').innerHTML =
        '寝つきが悪い時は「4秒吸う → 7秒止める → 8秒吐く」の<br>リズムに合わせて呼吸しましょう。';
    document.getElementById('breathing-bar-wrap').classList.add('hidden');
    document.getElementById('dimmer-breathing-status').textContent = '';
}

function updateBreathingCycle() {
    if (!appState.breathingActive) return;

    const elapsedMs = (Date.now() - appState.breathingStartMs) % 19000;
    const elapsedSec = elapsedMs / 1000;

    const orb = document.getElementById('sound-orb');
    const orbText = document.getElementById('orb-center-text');
    const instEl = document.getElementById('breathing-instruction');
    const barEl = document.getElementById('breathing-phase-bar');
    const dimmerBreathEl = document.getElementById('dimmer-breathing-status');

    let currentPhase = '';
    let phaseLabel = '';
    let remSec = 0;
    let progressPct = 0;
    let guideSentence = '';

    if (elapsedSec < 4.0) {
        currentPhase = 'inhale';
        phaseLabel = '吸う';
        remSec = Math.ceil(4.0 - elapsedSec);
        progressPct = (elapsedSec / 4.0) * 100;
        guideSentence = `鼻からゆっくり息を吸い込みます…（あと ${remSec}秒）`;
    } else if (elapsedSec < 11.0) {
        currentPhase = 'hold';
        phaseLabel = '止める';
        remSec = Math.ceil(11.0 - elapsedSec);
        progressPct = ((elapsedSec - 4.0) / 7.0) * 100;
        guideSentence = `息を軽く止めてリラックスします…（あと ${remSec}秒）`;
    } else {
        currentPhase = 'exhale';
        phaseLabel = '吐く';
        remSec = Math.ceil(19.0 - elapsedSec);
        progressPct = ((elapsedSec - 11.0) / 8.0) * 100;
        guideSentence = `口から細く長く息を吐き切ります…（あと ${remSec}秒）`;
    }

    if (appState.breathingLastPhase !== currentPhase) {
        appState.breathingLastPhase = currentPhase;
        audioEngine.playBreathCue(currentPhase);

        if (currentPhase === 'inhale') {
            orb.style.transition = 'transform 4s ease-out';
            orb.style.transform = 'scale(1.38)';
        } else if (currentPhase === 'hold') {
            orb.style.transition = 'transform 0.3s ease';
            orb.style.transform = 'scale(1.38)';
        } else {
            orb.style.transition = 'transform 8s ease-in-out';
            orb.style.transform = 'scale(0.86)';
        }
    }

    orbText.innerHTML = `<span class="orb-phase-label">${phaseLabel}</span><span class="orb-sec-label">${remSec}秒</span>`;
    instEl.textContent = guideSentence;
    dimmerBreathEl.textContent = `🫁 ${phaseLabel}（あと ${remSec}秒）`;
    barEl.style.width = `${Math.min(100, Math.max(0, progressPct))}%`;
}

function setupNavigation() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.target;
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            tabPanels.forEach(p => p.classList.toggle('active', p.id === targetId));

            if (targetId === 'tab-record') renderRecords();
            if (targetId === 'tab-analysis') renderAnalysis();
        });
    });
}

// ==================== 9. [睡眠] アンケート＆開始フロー ====================
function diagnoseBestSound(answers) {
    if (answers.environment === 'noisy' || answers.head === 'overthinking') return 'pink_rain';
    if (answers.mood === 'anxious' || answers.caffeine === 'caffeine') return 'music_box';
    if (answers.mood === 'stressed' || answers.head === 'eyestrain') return 'forest_breeze';
    if (answers.body === 'heavy' || answers.bath === 'cold') return 'deep_drone';
    return 'deep_drone';
}

function setupSleepFlow() {
    const startView = document.getElementById('sleep-start-view');
    const surveyView = document.getElementById('sleep-survey-view');
    const activeView = document.getElementById('sleep-active-view');
    const surveyForm = document.getElementById('sleep-survey-form');
    const dimmerOverlay = document.getElementById('night-dimmer-overlay');

    const prevBtn = document.getElementById('btn-wizard-prev');
    const nextBtn = document.getElementById('btn-wizard-next');

    document.getElementById('alarm-max-volume').addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        audioEngine.setAlarmMaxVolume(val);
        document.getElementById('alarm-vol-label').textContent = `${Math.round(val * 100)}%`;
    });

    document.getElementById('btn-open-survey').addEventListener('click', () => {
        const mode = document.querySelector('input[name="survey_mode"]:checked').value;
        appState.surveyMode = mode;
        appState.activeQuestionKeys = (mode === 'detailed')
            ? ['mood', 'head', 'body', 'caffeine', 'bath', 'environment', 'alarm_setup']
            : ['mood', 'head', 'body', 'alarm_setup'];
        appState.wizardIndex = 0;

        updateWizardUI();
        startView.classList.add('hidden');
        surveyView.classList.remove('hidden');
    });

    prevBtn.addEventListener('click', () => {
        audioEngine.stopAlarm();
        if (appState.wizardIndex > 0) {
            appState.wizardIndex--;
            updateWizardUI();
        } else {
            surveyView.classList.add('hidden');
            startView.classList.remove('hidden');
        }
    });

    nextBtn.addEventListener('click', () => {
        if (appState.wizardIndex < appState.activeQuestionKeys.length - 1) {
            appState.wizardIndex++;
            updateWizardUI();
        }
    });

    document.getElementById('btn-preview-alarm').addEventListener('click', () => {
        const selectedAlarm = document.getElementById('alarm-sound-select').value;
        audioEngine.startAlarm(selectedAlarm, { isPreview: true });
    });

    surveyForm.addEventListener('submit', (e) => {
        e.preventDefault();
        audioEngine.stopAlarm();

        const formData = new FormData(surveyForm);
        const answers = Object.fromEntries(formData.entries());
        const recommendedId = diagnoseBestSound(answers);

        const alarmTime = document.getElementById('alarm-time-input').value;
        const prestartTime = shiftHHMM(alarmTime, -5);
        const alarmSound = document.getElementById('alarm-sound-select').value;
        const missionType = document.getElementById('alarm-stop-mission').value;
        const fadeoutMins = parseInt(document.getElementById('sleep-fadeout-select').value, 10);
        const now = new Date();

        appState.currentSoundId = recommendedId;
        appState.alarmTimeStr = alarmTime;
        appState.alarmPrestartStr = prestartTime;
        appState.alarmSoundId = alarmSound;
        appState.alarmMission = missionType;
        appState.sleepActive = true;
        appState.alarmTriggered = false;
        appState.snoozeTargetHHMM = null;
        appState.sleepStartTime = now;
        appState.sleepStartTimeStr = formatHHMM(now);
        appState.fadeoutRemainingSec = fadeoutMins > 0 ? fadeoutMins * 60 : 0;

        updateSleepSoundUI(recommendedId);
        document.getElementById('manual-sound-select').value = recommendedId;
        document.getElementById('display-sleep-start-time').textContent = `開始時刻: ${appState.sleepStartTimeStr}`;
        document.getElementById('display-alarm-time').textContent = alarmTime;
        document.getElementById('display-alarm-prestart').textContent = `${prestartTime} 鳴動開始`;
        document.getElementById('display-alarm-sound-name').textContent = ALARM_PROFILES[alarmSound].title;
        document.getElementById('display-mission-tag').textContent = `🛡️ ${MISSION_LABELS[missionType]}`;
        document.getElementById('dimmer-alarm-info').textContent = `起床目標 ${alarmTime}（${prestartTime}から徐々に鳴動）`;

        const labelEl = document.getElementById('fadeout-remaining');
        labelEl.textContent = fadeoutMins > 0
            ? `音楽自動停止まで: ${fadeoutMins}分`
            : '音楽自動停止: なし（朝まで再生）';

        surveyView.classList.add('hidden');
        activeView.classList.remove('hidden');

        audioEngine.playSleepSound(recommendedId);
        document.getElementById('btn-toggle-sleep-audio').textContent = '⏸ 一時停止';
        document.getElementById('sound-orb').classList.add('playing');
    });

    document.getElementById('btn-night-dimmer').addEventListener('click', () => {
        dimmerOverlay.classList.remove('hidden');
    });
    document.getElementById('btn-exit-dimmer').addEventListener('click', () => {
        dimmerOverlay.classList.add('hidden');
    });

    document.getElementById('manual-sound-select').addEventListener('change', (e) => {
        const newId = e.target.value;
        appState.currentSoundId = newId;
        updateSleepSoundUI(newId);
        audioEngine.playSleepSound(newId);
        document.getElementById('btn-toggle-sleep-audio').textContent = '⏸ 一時停止';
        if (!appState.breathingActive) {
            document.getElementById('sound-orb').classList.add('playing');
        }
    });

    document.getElementById('btn-toggle-sleep-audio').addEventListener('click', () => {
        const btn = document.getElementById('btn-toggle-sleep-audio');
        const orb = document.getElementById('sound-orb');
        if (audioEngine.isPlaying) {
            audioEngine.stopSleepSound();
            audioEngine._startSilentKeepAlive();
            btn.textContent = '▶ 再生再開';
            orb.classList.remove('playing');
        } else {
            audioEngine.playSleepSound(appState.currentSoundId);
            btn.textContent = '⏸ 一時停止';
            if (!appState.breathingActive) orb.classList.add('playing');
        }
    });

    document.getElementById('sleep-volume').addEventListener('input', (e) => {
        audioEngine.setVolume(e.target.value);
    });

    document.getElementById('btn-wake-up-now').addEventListener('click', () => {
        audioEngine.stopSleepSound();
        stopBreathingGuide();
        dimmerOverlay.classList.add('hidden');
        appState.fadeoutRemainingSec = 0;
        openWakeModal('sleep', false);
    });

    document.getElementById('btn-cancel-sleep').addEventListener('click', () => {
        audioEngine.stopSleepSound();
        audioEngine.releaseWakeLock();
        stopBreathingGuide();
        dimmerOverlay.classList.add('hidden');
        appState.sleepActive = false;
        appState.fadeoutRemainingSec = 0;
        activeView.classList.add('hidden');
        startView.classList.remove('hidden');
    });
}

function updateWizardUI() {
    const idx = appState.wizardIndex;
    const total = appState.activeQuestionKeys.length;
    const currentKey = appState.activeQuestionKeys[idx];

    document.getElementById('wizard-step-label').textContent = `質問 ${idx + 1} / ${total}`;
    document.getElementById('wizard-progress-bar').style.width = `${((idx + 1) / total) * 100}%`;

    document.querySelectorAll('.wizard-step').forEach(el => {
        el.classList.toggle('active', el.dataset.qkey === currentKey);
    });

    const nextBtn = document.getElementById('btn-wizard-next');
    const submitBtn = document.getElementById('btn-wizard-submit');
    if (idx === total - 1) {
        nextBtn.classList.add('hidden');
        submitBtn.classList.remove('hidden');
    } else {
        nextBtn.classList.remove('hidden');
        submitBtn.classList.add('hidden');
    }
}

function updateSleepSoundUI(soundId) {
    const profile = SOUND_PROFILES[soundId];
    document.getElementById('selected-sound-title').textContent = profile.title;
    document.getElementById('selected-sound-desc').textContent = profile.desc;
}

// ==================== 10. [仮眠] タイマーフロー ====================
function setupNapFlow() {
    const presetBtns = document.querySelectorAll('.nap-preset-btn');
    const customInput = document.getElementById('nap-custom-minutes');
    const startBtn = document.getElementById('btn-start-nap');
    const stopBtn = document.getElementById('btn-stop-nap');

    document.getElementById('btn-preview-nap-alarm').addEventListener('click', () => {
        const selectedAlarm = document.getElementById('nap-alarm-select').value;
        audioEngine.startAlarm(selectedAlarm, { isPreview: true });
    });

    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (appState.napActive) return;
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const mins = parseInt(btn.dataset.minutes, 10);
            customInput.value = mins;
            updateNapDisplay(mins * 60);
        });
    });

    customInput.addEventListener('input', () => {
        if (appState.napActive) return;
        presetBtns.forEach(b => b.classList.remove('active'));
        const mins = Math.max(1, parseInt(customInput.value, 10) || 15);
        updateNapDisplay(mins * 60);
    });

    startBtn.addEventListener('click', () => {
        audioEngine.stopAlarm();
        const mins = Math.max(1, parseInt(customInput.value, 10) || 15);
        appState.napInitialMinutes = mins;
        appState.napRemainingSec = mins * 60;
        appState.napAlarmSoundId = document.getElementById('nap-alarm-select').value;
        appState.napStartTimeStr = formatHHMM(new Date());
        appState.napActive = true;

        startBtn.disabled = true;
        stopBtn.disabled = false;
        document.getElementById('nap-status-text').textContent = `仮眠中（開始 ${appState.napStartTimeStr}）...`;

        if (document.getElementById('nap-bgm-toggle').checked) {
            audioEngine.playSleepSound('forest_breeze');
        } else {
            audioEngine.initContext();
            audioEngine.requestWakeLock();
            audioEngine._startSilentKeepAlive();
            audioEngine.updateMediaSession('☕ 仮眠タイマー稼働中');
        }
    });

    stopBtn.addEventListener('click', () => {
        audioEngine.stopSleepSound();
        audioEngine.stopAlarm();
        appState.napActive = false;
        startBtn.disabled = false;
        stopBtn.disabled = true;
        const mins = Math.max(1, parseInt(customInput.value, 10) || 15);
        updateNapDisplay(mins * 60);
        document.getElementById('nap-status-text').textContent = '待機中';
    });
}

function updateNapDisplay(totalSec) {
    const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    document.getElementById('nap-countdown').textContent = `${m}:${s}`;
}

// ==================== 11. アラームモーダル＆二度寝防止ミッション ====================
function triggerAlarmModal(context, rampDurationMs) {
    stopBreathingGuide();
    document.getElementById('night-dimmer-overlay').classList.add('hidden');
    const volBadge = document.getElementById('modal-volume-meter');

    if (context === 'sleep') {
        appState.alarmTriggered = true;
        appState.fadeoutRemainingSec = 0;
        audioEngine.startAlarm(appState.alarmSoundId, {
            isPreview: false,
            rampDurationMs,
            onVolumeUpdate: (pct) => {
                volBadge.textContent = `徐々に音量上昇中: ${pct}%（目標 ${appState.alarmTimeStr}）`;
            }
        });
    } else {
        audioEngine.startAlarm(appState.napAlarmSoundId, {
            isPreview: false,
            rampDurationMs,
            onVolumeUpdate: (pct) => {
                volBadge.textContent = `仮眠アラーム音量: ${pct}%`;
            }
        });
    }
    openWakeModal(context, true);
}

function setupMissionForModal(isRinging) {
    const missionBox = document.getElementById('mission-box');
    const mathUi = document.getElementById('mission-math-ui');
    const holdUi = document.getElementById('mission-hold-ui');
    const saveBtn = document.getElementById('btn-stop-alarm-save');

    mathUi.classList.add('hidden');
    holdUi.classList.add('hidden');

    if (!isRinging || appState.alarmMission === 'none') {
        appState.missionSolved = true;
        missionBox.classList.add('hidden');
        saveBtn.disabled = false;
        saveBtn.textContent = '☀️ 起床して記録を保存';
        return;
    }

    appState.missionSolved = false;
    missionBox.classList.remove('hidden');
    saveBtn.disabled = true;
    saveBtn.textContent = '🔒 ミッションをクリアして停止';

    if (appState.alarmMission === 'math') {
        mathUi.classList.remove('hidden');
        const a = Math.floor(Math.random() * 40) + 12;
        const b = Math.floor(Math.random() * 40) + 13;
        appState.mathAnswer = a + b;
        document.getElementById('math-question-text').textContent = `${a} + ${b} = ?`;
        document.getElementById('math-answer-input').value = '';
        document.getElementById('math-feedback').textContent = '';
    } else if (appState.alarmMission === 'hold') {
        holdUi.classList.remove('hidden');
        document.getElementById('hold-progress-fill').style.width = '0%';
    }
}

function unlockAlarmMission() {
    appState.missionSolved = true;
    const saveBtn = document.getElementById('btn-stop-alarm-save');
    saveBtn.disabled = false;
    saveBtn.textContent = '☀️ クリア！アラームを止めて記録を保存';
    document.getElementById('mission-box').classList.add('hidden');
}

function openWakeModal(context, isRinging) {
    appState.modalContext = context;
    const modal = document.getElementById('alarm-modal');
    const titleEl = document.getElementById('modal-alarm-title');
    const descEl = document.getElementById('modal-alarm-desc');
    const timePill = document.getElementById('modal-time-summary');
    const snoozeBtn = document.getElementById('btn-snooze-alarm');
    const wakeStr = formatHHMM(new Date());

    if (context === 'sleep') {
        titleEl.textContent = 'おはようございます';
        descEl.textContent = isRinging
            ? `起床5分前アラームが鳴動しています。ゆっくり目を覚ましましょう。`
            : '睡眠を終了します。目覚めのスッキリ度を選んで記録しましょう。';
        timePill.textContent = `睡眠時間帯: ${appState.sleepStartTimeStr} → ${wakeStr}`;
        snoozeBtn.classList.toggle('hidden', !isRinging);
        setupMissionForModal(isRinging);
    } else {
        titleEl.textContent = '仮眠の時間です';
        descEl.textContent = `${appState.napInitialMinutes}分のパワーナップが完了しました。`;
        timePill.textContent = `仮眠時間帯: ${appState.napStartTimeStr} → ${wakeStr}`;
        snoozeBtn.classList.add('hidden');
        document.getElementById('mission-box').classList.add('hidden');
        const saveBtn = document.getElementById('btn-stop-alarm-save');
        saveBtn.disabled = false;
        saveBtn.textContent = '☀️ 起床して記録を保存';
    }

    modal.classList.remove('hidden');
}

function setupModalFlow() {
    const rateBtns = document.querySelectorAll('.rate-btn');
    rateBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            rateBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            appState.selectedRating = parseInt(btn.dataset.rate, 10);
        });
    });

    document.getElementById('btn-check-math').addEventListener('click', () => {
        const userVal = parseInt(document.getElementById('math-answer-input').value, 10);
        const fb = document.getElementById('math-feedback');
        if (userVal === appState.mathAnswer) {
            fb.textContent = '正解です！ロックを解除しました。';
            unlockAlarmMission();
        } else {
            fb.textContent = '答えが違います。もう一度計算してみてください！';
        }
    });

    const holdBtn = document.getElementById('btn-hold-unlock');
    const holdFill = document.getElementById('hold-progress-fill');
    let holdTimer = null;
    let holdStartMs = 0;

    const startHold = (e) => {
        e.preventDefault();
        if (appState.missionSolved) return;
        holdStartMs = Date.now();
        holdTimer = setInterval(() => {
            const elapsed = Date.now() - holdStartMs;
            const pct = Math.min(100, (elapsed / 3000) * 100);
            holdFill.style.width = `${pct}%`;
            if (elapsed >= 3000) {
                clearInterval(holdTimer);
                holdTimer = null;
                unlockAlarmMission();
            }
        }, 50);
    };

    const cancelHold = () => {
        if (holdTimer) {
            clearInterval(holdTimer);
            holdTimer = null;
        }
        if (!appState.missionSolved) {
            holdFill.style.width = '0%';
        }
    };

    holdBtn.addEventListener('mousedown', startHold);
    holdBtn.addEventListener('touchstart', startHold);
    holdBtn.addEventListener('mouseup', cancelHold);
    holdBtn.addEventListener('mouseleave', cancelHold);
    holdBtn.addEventListener('touchend', cancelHold);

    document.getElementById('btn-snooze-alarm').addEventListener('click', () => {
        audioEngine.stopAlarm();
        audioEngine._startSilentKeepAlive();
        audioEngine.requestWakeLock();

        const nextTime = shiftHHMM(formatHHMM(new Date()), 5);
        appState.snoozeTargetHHMM = nextTime;
        appState.alarmTriggered = false;

        document.getElementById('alarm-modal').classList.add('hidden');
        document.getElementById('display-alarm-prestart').textContent = `スヌーズ中 (${nextTime} 再鳴動)`;
    });

    document.getElementById('btn-stop-alarm-save').addEventListener('click', () => {
        audioEngine.stopAlarm();
        audioEngine.stopSleepSound();

        const now = new Date();
        const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const wakeTimeStr = formatHHMM(now);

        if (appState.modalContext === 'sleep') {
            const start = appState.sleepStartTime || new Date(now.getTime() - 7 * 3600 * 1000);
            let durationMinutes = Math.round((now - start) / 60000);
            if (durationMinutes < 1) durationMinutes = 1;

            saveOrUpdateRecord({
                id: Date.now(),
                type: 'sleep',
                date: dateStr,
                startTime: appState.sleepStartTimeStr,
                endTime: wakeTimeStr,
                durationMinutes,
                soundId: appState.currentSoundId,
                alarmSoundId: appState.alarmSoundId,
                rating: appState.selectedRating
            });

            appState.sleepActive = false;
            appState.snoozeTargetHHMM = null;
            document.getElementById('sleep-active-view').classList.add('hidden');
            document.getElementById('sleep-start-view').classList.remove('hidden');
        } else {
            saveOrUpdateRecord({
                id: Date.now(),
                type: 'nap',
                date: dateStr,
                startTime: appState.napStartTimeStr,
                endTime: wakeTimeStr,
                durationMinutes: appState.napInitialMinutes,
                soundId: 'forest_breeze',
                alarmSoundId: appState.napAlarmSoundId,
                rating: appState.selectedRating
            });
            updateNapDisplay(appState.napInitialMinutes * 60);
            document.getElementById('nap-status-text').textContent = '完了・記録済み';
        }

        document.getElementById('alarm-modal').classList.add('hidden');
        renderRecords();
        renderAnalysis();

        document.querySelector('.tab-btn[data-target="tab-record"]').click();
    });
}

// ==================== 12. [記録] 手動追加・編集・JSONバックアップ ====================
function setupRecordManagement() {
    const editModal = document.getElementById('edit-record-modal');
    const editForm = document.getElementById('edit-record-form');

    document.getElementById('btn-open-manual-record').addEventListener('click', () => {
        document.getElementById('edit-modal-title').textContent = '記録の手動追加';
        document.getElementById('edit-rec-id').value = '';
        document.getElementById('edit-rec-type').value = 'sleep';
        const now = new Date();
        document.getElementById('edit-rec-date').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        document.getElementById('edit-rec-start').value = '23:30';
        document.getElementById('edit-rec-end').value = '07:00';
        document.getElementById('edit-rec-sound').value = 'deep_drone';
        document.getElementById('edit-rec-rating').value = '4';
        editModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-edit-modal').addEventListener('click', () => {
        editModal.classList.add('hidden');
    });

    editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const idVal = document.getElementById('edit-rec-id').value;
        const type = document.getElementById('edit-rec-type').value;
        const date = document.getElementById('edit-rec-date').value;
        const startTime = document.getElementById('edit-rec-start').value;
        const endTime = document.getElementById('edit-rec-end').value;
        const soundId = document.getElementById('edit-rec-sound').value;
        const rating = parseInt(document.getElementById('edit-rec-rating').value, 10);
        const durationMinutes = calcDurationMinutesFromTimes(startTime, endTime);

        saveOrUpdateRecord({
            id: idVal ? Number(idVal) : Date.now(),
            type,
            date,
            startTime,
            endTime,
            durationMinutes,
            soundId,
            alarmSoundId: 'gentle_bell',
            rating
        });

        editModal.classList.add('hidden');
        renderRecords();
        renderAnalysis();
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
        const data = JSON.stringify(getRecords(), null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sleeptune_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    });

    document.getElementById('input-import-json').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const imported = JSON.parse(ev.target.result);
                if (Array.isArray(imported)) {
                    setRecords(imported);
                    renderRecords();
                    renderAnalysis();
                    alert(`${imported.length}件の記録を復元しました。`);
                } else {
                    alert('無効なバックアップファイルです。');
                }
            } catch {
                alert('ファイルの読み込みに失敗しました。');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    });
}

function openEditRecordModal(id) {
    const rec = getRecords().find(r => r.id === id);
    if (!rec) return;

    document.getElementById('edit-modal-title').textContent = '記録の編集';
    document.getElementById('edit-rec-id').value = rec.id;
    document.getElementById('edit-rec-type').value = rec.type;
    document.getElementById('edit-rec-date').value = rec.date;
    document.getElementById('edit-rec-start').value = rec.startTime || '23:30';
    document.getElementById('edit-rec-end').value = rec.endTime || '07:00';
    document.getElementById('edit-rec-sound').value = rec.soundId || 'deep_drone';
    document.getElementById('edit-rec-rating').value = String(rec.rating || 4);
    document.getElementById('edit-record-modal').classList.remove('hidden');
}

function formatMinutesToHM(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}時間${m}分` : `${m}分`;
}

function renderRecords() {
    const listEl = document.getElementById('record-list');
    const records = getRecords();

    if (records.length === 0) {
        listEl.innerHTML = '<p class="card-subtitle">まだ記録がありません。「＋ 手動で記録追加」または「睡眠」タブから記録できます。</p>';
        return;
    }

    listEl.innerHTML = records.map(rec => {
        const isSleep = rec.type === 'sleep';
        const badge = isSleep
            ? '<span class="record-badge badge-sleep">睡眠</span>'
            : '<span class="record-badge badge-nap">仮眠</span>';
        const soundName = SOUND_PROFILES[rec.soundId]?.title || 'ヒーリング音';
        const timeRange = (rec.startTime && rec.endTime)
            ? `${rec.startTime} 就寝 → ${rec.endTime} 起床`
            : '時刻記録なし';
        const stars = '★'.repeat(rec.rating) + '☆'.repeat(5 - rec.rating);

        return `
            <div class="record-item">
                <div>
                    <div>${badge}<span class="record-date">${rec.date}</span></div>
                    <div class="record-main-text">
                        ${formatMinutesToHM(rec.durationMinutes)}
                        <span style="font-size:0.85rem; color:#c4a862; margin-left:8px;">${stars}</span>
                    </div>
                    <div class="record-time-range">🕒 ${timeRange}</div>
                    <div class="record-sub-text">BGM: ${soundName}</div>
                </div>
                <div class="record-item-actions">
                    <button type="button" class="btn-icon-action" title="編集" onclick="openEditRecordModal(${rec.id})">✏️</button>
                    <button type="button" class="btn-icon-action delete" title="削除" onclick="deleteRecord(${rec.id})">🗑</button>
                </div>
            </div>
        `;
    }).join('');
}

function insertInitialSamples() {
    const samples = [
        { id: 1001, type: 'sleep', date: '2026-12-06', startTime: '23:45', endTime: '06:30', durationMinutes: 405, soundId: 'pink_rain', alarmSoundId: 'gentle_bell', rating: 4 },
        { id: 1002, type: 'sleep', date: '2026-12-07', startTime: '00:30', endTime: '08:30', durationMinutes: 480, soundId: 'deep_drone', alarmSoundId: 'soft_harp', rating: 5 },
        { id: 1003, type: 'nap',   date: '2026-12-08', startTime: '13:15', endTime: '13:35', durationMinutes: 20,  soundId: 'forest_breeze', alarmSoundId: 'bird_song', rating: 5 },
        { id: 1004, type: 'sleep', date: '2026-12-08', startTime: '23:20', endTime: '06:50', durationMinutes: 450, soundId: 'deep_drone', alarmSoundId: 'gentle_bell', rating: 4 }
    ];
    setRecords(samples);
}

// ==================== 13. [分析] 多段階グレード進化バッジ・傾向分析・グラフ ====================
function computeStreak(sleepRecords) {
    if (sleepRecords.length === 0) return 0;
    const uniqueDates = [...new Set(sleepRecords.map(r => r.date))].sort().reverse();
    let streak = 1;
    for (let i = 0; i < uniqueDates.length - 1; i++) {
        const d1 = new Date(uniqueDates[i]);
        const d2 = new Date(uniqueDates[i + 1]);
        const diffDays = Math.round((d1 - d2) / (1000 * 3600 * 24));
        if (diffDays === 1) streak++;
        else break;
    }
    return streak;
}

function renderAnalysis() {
    const records = getRecords();
    const sleepRecs = records.filter(r => r.type === 'sleep');
    const napRecs = records.filter(r => r.type === 'nap');
    const targetHours = getTargetHours();
    const streak = computeStreak(sleepRecs);

    document.getElementById('streak-mini-badge').textContent = `🔥 連続 ${streak}日`;

    const metrics = {
        streak: streak,
        sleep_count: sleepRecs.length,
        goal_count: sleepRecs.filter(r => r.durationMinutes >= targetHours * 60).length,
        fresh_wake: records.filter(r => r.rating === 5).length,
        early_sleep: sleepRecs.filter(r => {
            if (!r.startTime) return false;
            const [h, m] = r.startTime.split(':').map(Number);
            const mins = h * 60 + m;
            return mins >= 20 * 60 && mins < 23 * 60 + 30;
        }).length,
        early_wake: sleepRecs.filter(r => {
            if (!r.endTime) return false;
            const [h, m] = r.endTime.split(':').map(Number);
            const mins = h * 60 + m;
            return mins >= 4 * 60 && mins < 6 * 60 + 30;
        }).length,
        long_sleep: sleepRecs.filter(r => r.durationMinutes >= 480).length,
        nap_count: napRecs.length,
        sound_explorer: new Set(sleepRecs.map(r => r.soundId).filter(Boolean)).size
    };

    let totalUnlockedGrades = 0;
    const totalPossibleGrades = BADGE_CATEGORIES.reduce((sum, cat) => sum + cat.grades.length, 0);

    document.getElementById('badges-grid').innerHTML = BADGE_CATEGORIES.map(cat => {
        const currentVal = metrics[cat.id] || 0;
        let currentGrade = null;
        let nextGrade = null;

        for (const g of cat.grades) {
            if (currentVal >= g.target) {
                currentGrade = g;
                totalUnlockedGrades++;
            } else if (!nextGrade) {
                nextGrade = g;
            }
        }

        const isUnlocked = currentGrade !== null;
        const gradeLevel = currentGrade ? currentGrade.level : 0;
        const maxLevel = cat.grades.length;

        const tierBadgeText = currentGrade
            ? `Grade ${gradeLevel}/${maxLevel}・${currentGrade.title.split('（')[0]}`
            : `未獲得 (0/${maxLevel})`;

        const descText = currentGrade
            ? currentGrade.desc
            : nextGrade.desc;

        let progressPct = 100;
        let hintText = '★ 最高グレード達成！';
        if (nextGrade) {
            progressPct = Math.min(100, Math.round((currentVal / nextGrade.target) * 100));
            hintText = `次へ: ${currentVal} / ${nextGrade.target}`;
        }

        return `
            <div class="badge-card ${isUnlocked ? `unlocked grade-${gradeLevel}` : ''}">
                <div>
                    <span class="badge-tier-tag">${tierBadgeText}</span>
                    <div class="badge-icon">${cat.icon}</div>
                    <div class="badge-name">${cat.name}</div>
                    <div class="badge-desc">${descText}</div>
                </div>
                <div>
                    <div class="badge-next-hint">${hintText}</div>
                    <div class="badge-mini-progress">
                        <div class="badge-mini-fill" style="width: ${progressPct}%;"></div>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    const countPill = document.getElementById('badge-progress-count');
    if (countPill) {
        countPill.textContent = `達成グレード: ${totalUnlockedGrades} / ${totalPossibleGrades}`;
    }

    const avgSleepEl = document.getElementById('stat-avg-sleep');
    if (sleepRecs.length > 0) {
        const avgMins = Math.round(sleepRecs.reduce((s, r) => s + r.durationMinutes, 0) / sleepRecs.length);
        avgSleepEl.textContent = formatMinutesToHM(avgMins);
    } else {
        avgSleepEl.textContent = '--時間--分';
    }

    const avgRatingEl = document.getElementById('stat-avg-rating');
    if (records.length > 0) {
        const avgRate = (records.reduce((s, r) => s + r.rating, 0) / records.length).toFixed(1);
        avgRatingEl.textContent = `${avgRate} / 5.0`;
    } else {
        avgRatingEl.textContent = '-.- / 5.0';
    }

    let stdMinutes = 999;
    const rhythmEl = document.getElementById('stat-rhythm-stability');
    if (sleepRecs.length >= 2) {
        const startMins = sleepRecs.filter(r => r.startTime).map(r => {
            const [h, m] = r.startTime.split(':').map(Number);
            return h < 12 ? (h + 24) * 60 + m : h * 60 + m;
        });
        if (startMins.length >= 2) {
            const mean = startMins.reduce((a, b) => a + b, 0) / startMins.length;
            const variance = startMins.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / startMins.length;
            stdMinutes = Math.round(Math.sqrt(variance));
            if (stdMinutes <= 25) rhythmEl.textContent = `非常に安定 (±${stdMinutes}分)`;
            else if (stdMinutes <= 50) rhythmEl.textContent = `おおむね安定 (±${stdMinutes}分)`;
            else rhythmEl.textContent = `バラつき大 (±${stdMinutes}分)`;
        }
    } else {
        rhythmEl.textContent = 'データ蓄積中';
    }

    const bestSoundEl = document.getElementById('stat-best-sound');
    if (sleepRecs.length > 0) {
        const soundStats = {};
        sleepRecs.forEach(r => {
            if (!soundStats[r.soundId]) soundStats[r.soundId] = { total: 0, count: 0 };
            soundStats[r.soundId].total += r.rating;
            soundStats[r.soundId].count += 1;
        });
        let bestId = null, bestScore = -1;
        Object.entries(soundStats).forEach(([id, st]) => {
            if (st.total / st.count > bestScore) {
                bestScore = st.total / st.count;
                bestId = id;
            }
        });
        bestSoundEl.textContent = SOUND_PROFILES[bestId]?.title || '深海アンビエント';
    } else {
        bestSoundEl.textContent = 'データ不足';
    }

    const insights = [];
    if (sleepRecs.length === 0) {
        insights.push('まずは「睡眠」タブからアンケートに答えて睡眠を記録してみましょう。');
    } else {
        const avgHours = sleepRecs.reduce((s, r) => s + r.durationMinutes, 0) / sleepRecs.length / 60;
        const diffGoal = avgHours - targetHours;
        if (diffGoal >= 0) {
            insights.push(`目標の${targetHours}時間に対し、平均${avgHours.toFixed(1)}時間の睡眠を確保できています。`);
        } else {
            insights.push(`目標（${targetHours}時間）より平均${Math.abs(diffGoal).toFixed(1)}時間不足しています。就寝を30分早めるか、昼に20分の仮眠を取り入れましょう。`);
        }
        if (stdMinutes < 999 && stdMinutes > 45) {
            insights.push(`就寝時刻のブレが±${stdMinutes}分あります。寝る時間を一定にすると入眠スピードと朝の目覚めが向上します。`);
        } else if (sleepRecs.length >= 2) {
            insights.push('就寝時刻のリズムが一定に保たれており、体内時計が安定しています。');
        }
    }
    document.getElementById('analysis-insights-list').innerHTML = insights.map(t => `<li>${t}</li>`).join('');

    drawSleepChart(sleepRecs.slice(0, 7).reverse(), targetHours);
    drawWeekdayChart(sleepRecs);
}

function drawSleepChart(recentSleeps, targetHours) {
    const canvas = document.getElementById('sleepChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (recentSleeps.length === 0) {
        ctx.fillStyle = '#8c95a6';
        ctx.font = '14px "Zen Maru Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('睡眠記録が追加されるとグラフが表示されます', w / 2, h / 2);
        return;
    }

    const padL = 45, padB = 32, padT = 24, padR = 20;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const maxHours = 10;

    ctx.strokeStyle = '#222836';
    ctx.fillStyle = '#8c95a6';
    ctx.font = '11px "Zen Maru Gothic", sans-serif';
    ctx.textAlign = 'right';

    for (let hr = 0; hr <= maxHours; hr += 2) {
        const y = padT + chartH - (hr / maxHours) * chartH;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.fillText(`${hr}h`, padL - 8, y + 4);
    }

    const goalY = padT + chartH - (Math.min(maxHours, targetHours) / maxHours) * chartH;
    ctx.save();
    ctx.strokeStyle = '#6ea194';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padL, goalY);
    ctx.lineTo(w - padR, goalY);
    ctx.stroke();
    ctx.restore();

    const slotW = chartW / recentSleeps.length;
    const barW = Math.min(40, slotW * 0.55);

    recentSleeps.forEach((rec, i) => {
        const hours = Math.min(maxHours, rec.durationMinutes / 60);
        const barH = (hours / maxHours) * chartH;
        const x = padL + i * slotW + (slotW - barW) / 2;
        const y = padT + chartH - barH;

        ctx.fillStyle = hours >= targetHours ? '#6ea194' : '#6c7eb0';
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, [5, 5, 0, 0]);
        ctx.fill();

        ctx.fillStyle = '#dfe3ec';
        ctx.textAlign = 'center';
        ctx.font = 'bold 11px "Zen Maru Gothic", sans-serif';
        ctx.fillText(`${(rec.durationMinutes / 60).toFixed(1)}h`, x + barW / 2, y - 5);

        ctx.fillStyle = '#8c95a6';
        ctx.font = '11px "Zen Maru Gothic", sans-serif';
        ctx.fillText(rec.date.slice(5).replace('-', '/'), x + barW / 2, h - 10);
    });
}

function drawWeekdayChart(sleepRecs) {
    const canvas = document.getElementById('weekdayChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const dayLabels = ['月', '火', '水', '木', '金', '土', '日'];
    const sums = [0, 0, 0, 0, 0, 0, 0];
    const counts = [0, 0, 0, 0, 0, 0, 0];

    sleepRecs.forEach(r => {
        const d = new Date(r.date);
        if (!isNaN(d)) {
            const idx = (d.getDay() + 6) % 7;
            sums[idx] += r.durationMinutes / 60;
            counts[idx] += 1;
        }
    });

    const padL = 45, padB = 30, padT = 20, padR = 20;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const maxHours = 10;

    ctx.strokeStyle = '#222836';
    ctx.fillStyle = '#8c95a6';
    ctx.font = '11px "Zen Maru Gothic", sans-serif';
    ctx.textAlign = 'right';
    for (let hr = 0; hr <= maxHours; hr += 5) {
        const y = padT + chartH - (hr / maxHours) * chartH;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.fillText(`${hr}h`, padL - 8, y + 4);
    }

    const slotW = chartW / 7;
    const barW = Math.min(34, slotW * 0.5);

    dayLabels.forEach((label, i) => {
        const avg = counts[i] > 0 ? sums[i] / counts[i] : 0;
        const barH = (Math.min(maxHours, avg) / maxHours) * chartH;
        const x = padL + i * slotW + (slotW - barW) / 2;
        const y = padT + chartH - barH;

        ctx.fillStyle = i >= 5 ? '#7c8ec4' : '#4e5b85';
        if (avg > 0) {
            ctx.beginPath();
            ctx.roundRect(x, y, barW, barH, [4, 4, 0, 0]);
            ctx.fill();

            ctx.fillStyle = '#dfe3ec';
            ctx.textAlign = 'center';
            ctx.font = '10px "Zen Maru Gothic", sans-serif';
            ctx.fillText(`${avg.toFixed(1)}`, x + barW / 2, y - 4);
        }

        ctx.fillStyle = i >= 5 ? '#b4bed6' : '#8c95a6';
        ctx.textAlign = 'center';
        ctx.font = '11px "Zen Maru Gothic", sans-serif';
        ctx.fillText(label, x + barW / 2, h - 10);
    });
}