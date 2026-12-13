// Web Audio 신시사이저: 효과음 + 칩튠 음악 시퀀서 (외부 음원 파일 없음)

export interface Track {
  wave: 'pulse' | 'pulse25' | 'pulse12' | 'triangle' | 'sine' | 'sawtooth' | 'noise';
  vol: number;
  notes: string;
}
export interface Song {
  bpm: number;
  loop: boolean;
  tracks: Track[];
}

const NOTE_IDX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function noteFreq(tok: string): number | null {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(tok);
  if (!m) return null;
  let n = NOTE_IDX[m[1]];
  if (m[2] === '#') n++;
  if (m[2] === 'b') n--;
  const midi = (parseInt(m[3], 10) + 1) * 12 + n;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private noiseBuf!: AudioBuffer;
  private waves: Record<string, PeriodicWave> = {};
  muted = false;
  private song: Song | null = null;
  private songId = '';
  private pendingSong = '';
  private songs: Record<string, Song> = {};
  private step = 0;
  private nextTime = 0;
  private timer = 0;
  private parsed: { tokens: string[] }[] = [];
  private onMuteChange: ((m: boolean) => void)[] = [];
  /** 사용자 음소거와 별개로 소리를 잠시 막는 이유들 (광고, 포털 설정) */
  private holds = new Set<string>();

  private get silent() {
    return this.muted || this.holds.size > 0;
  }
  hold(reason: string, on: boolean) {
    if (on) this.holds.add(reason);
    else this.holds.delete(reason);
    if (this.ctx) this.master.gain.setTargetAtTime(this.silent ? 0 : 0.55, this.ctx.currentTime, 0.03);
  }

  register(songs: Record<string, Song>) {
    this.songs = songs;
  }

  /** 사용자 입력(클릭/키) 이후에만 호출 — 브라우저 자동재생 정책 */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.silent ? 0 : 0.55;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(ctx.destination);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.55;
    this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.9;
    this.sfxBus.connect(this.master);
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.waves.pulse = this.pulse(0.5);
    this.waves.pulse25 = this.pulse(0.25);
    this.waves.pulse12 = this.pulse(0.125);
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (this.pendingSong) {
      const id = this.pendingSong;
      this.pendingSong = '';
      this.play(id, true);
    }
  }

  private pulse(duty: number) {
    const n = 40;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let i = 1; i < n; i++) real[i] = ((2 / (i * Math.PI)) * Math.sin(i * Math.PI * duty));
    return this.ctx!.createPeriodicWave(real, imag);
  }

  toggleMute() {
    this.setMuted(!this.muted);
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(this.silent ? 0 : 0.55, this.ctx.currentTime, 0.03);
    this.onMuteChange.forEach((f) => f(m));
  }
  onMute(f: (m: boolean) => void) {
    this.onMuteChange.push(f);
  }

  // ───────── 기본 음원 ─────────
  tone(freq: number, t: number, dur: number, wave: string, vol: number, bus: GainNode, slideTo?: number, attack = 0.005) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    if (wave.startsWith('pulse')) o.setPeriodicWave(this.waves[wave] ?? this.waves.pulse);
    else o.type = wave as OscillatorType;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(t: number, dur: number, vol: number, bus: GainNode, filter: BiquadFilterType = 'highpass', freq = 6000, freqTo?: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, t);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  // ───────── 효과음 ─────────
  sfx(name: string) {
    if (!this.ctx || this.silent) return;
    const t = this.ctx.currentTime + 0.005;
    const b = this.sfxBus;
    const T = (f: number, dt: number, d: number, w = 'pulse25', v = 0.12, s?: number) => this.tone(f, t + dt, d, w, v, b, s);
    switch (name) {
      case 'cursor': T(1320, 0, 0.035, 'pulse25', 0.06); break;
      case 'confirm': T(988, 0, 0.05, 'pulse25', 0.09); T(1480, 0.05, 0.07, 'pulse25', 0.09); break;
      case 'cancel': T(740, 0, 0.05, 'pulse25', 0.08); T(494, 0.05, 0.07, 'pulse25', 0.08); break;
      case 'buzz': T(140, 0, 0.14, 'pulse', 0.08); T(130, 0.07, 0.12, 'pulse', 0.06); break;
      case 'talk': T(880 + Math.random() * 60, 0, 0.025, 'triangle', 0.05); break;
      case 'slash': this.noise(t, 0.14, 0.35, b, 'bandpass', 5000, 1200); break;
      case 'hit': this.noise(t, 0.1, 0.4, b, 'lowpass', 3000, 400); T(200, 0, 0.12, 'pulse', 0.12, 60); break;
      case 'crit': this.noise(t, 0.18, 0.5, b, 'lowpass', 5000, 300); T(260, 0, 0.18, 'pulse', 0.14, 50); T(1760, 0.02, 0.12, 'pulse25', 0.07); break;
      case 'hurt': this.noise(t, 0.16, 0.4, b, 'lowpass', 1800, 200); T(160, 0, 0.18, 'sawtooth', 0.09, 50); break;
      case 'miss': this.noise(t, 0.12, 0.15, b, 'highpass', 2500, 8000); break;
      case 'fire':
        this.noise(t, 0.5, 0.45, b, 'bandpass', 400, 2400);
        T(110, 0, 0.45, 'sawtooth', 0.06, 70);
        break;
      case 'thunder':
        this.noise(t, 0.08, 0.6, b, 'highpass', 1500);
        this.noise(t + 0.06, 0.6, 0.5, b, 'lowpass', 1600, 120);
        T(70, 0.05, 0.5, 'sawtooth', 0.1, 40);
        break;
      case 'ice': T(1760, 0, 0.3, 'sine', 0.08, 2640); this.noise(t, 0.3, 0.2, b, 'highpass', 6000); break;
      case 'heal': [523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.06, 0.18, 'triangle', 0.1)); break;
      case 'shield': T(400, 0, 0.35, 'sine', 0.12, 1100); T(600, 0.08, 0.3, 'triangle', 0.06, 1500); break;
      case 'poison': T(300, 0, 0.3, 'pulse', 0.06, 180); T(260, 0.1, 0.3, 'pulse', 0.05, 150); break;
      case 'dark': T(220, 0, 0.6, 'sawtooth', 0.07, 55); this.noise(t, 0.6, 0.25, b, 'bandpass', 300, 900); break;
      case 'die': this.noise(t, 0.35, 0.35, b, 'lowpass', 2500, 200); T(500, 0, 0.35, 'pulse25', 0.08, 90); break;
      case 'levelup':
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => T(f, i * 0.07, 0.14, 'pulse25', 0.09));
        break;
      case 'encounter':
        T(220, 0, 0.35, 'pulse', 0.08, 880);
        this.noise(t, 0.35, 0.2, b, 'bandpass', 800, 4000);
        T(1320, 0.3, 0.1, 'pulse25', 0.08);
        break;
      case 'chest': [784, 988, 1175, 1568].forEach((f, i) => T(f, i * 0.07, 0.12, 'pulse25', 0.09)); break;
      case 'coin': T(1976, 0, 0.06, 'pulse25', 0.07); T(2637, 0.06, 0.16, 'pulse25', 0.07); break;
      case 'warp': this.noise(t, 0.45, 0.25, b, 'bandpass', 300, 3000); T(300, 0, 0.4, 'sine', 0.08, 900); break;
      case 'spring': [1047, 1319, 1568, 2093, 2637].forEach((f, i) => T(f, i * 0.08, 0.3, 'sine', 0.07)); break;
      case 'item': T(880, 0, 0.08, 'triangle', 0.1); T(1320, 0.08, 0.14, 'triangle', 0.1); break;
      case 'run': this.noise(t, 0.3, 0.2, b, 'highpass', 1500, 6000); [660, 550, 440].forEach((f, i) => T(f, i * 0.06, 0.06, 'pulse25', 0.06)); break;
      case 'gameover': [392, 370, 349, 330, 262].forEach((f, i) => T(f, i * 0.22, 0.3, 'triangle', 0.13)); break;
      case 'bump': T(110, 0, 0.06, 'pulse', 0.05); break;
      case 'inn': [523, 659, 784, 659, 784, 1047].forEach((f, i) => T(f, i * 0.16, 0.22, 'triangle', 0.11)); break;
    }
  }

  // ───────── 음악 ─────────
  play(id: string, force = false) {
    if (!force && id === this.songId && this.song) return;
    this.stopMusic();
    this.songId = id;
    if (!this.ctx) {
      this.pendingSong = id;
      return;
    }
    const s = this.songs[id];
    if (!s) return;
    this.song = s;
    this.parsed = s.tracks.map((tr) => ({ tokens: tr.notes.trim().split(/\s+/) }));
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicBus.gain.setValueAtTime(0.55, this.ctx.currentTime);
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = 0;
    this.song = null;
    this.songId = '';
    this.pendingSong = '';
  }

  get current() {
    return this.songId || this.pendingSong;
  }

  private schedule() {
    const ctx = this.ctx;
    const s = this.song;
    if (!ctx || !s) return;
    const stepDur = 60 / s.bpm / 2; // 8분음표
    const len = Math.max(...this.parsed.map((p) => p.tokens.length));
    // 탭이 오래 비활성이었다면 따라잡지 말고 현재 시점부터
    if (this.nextTime < ctx.currentTime - 0.3) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.15) {
      if (this.step >= len) {
        if (!s.loop) {
          this.stopMusic();
          return;
        }
        this.step = 0;
      }
      s.tracks.forEach((tr, ti) => {
        const toks = this.parsed[ti].tokens;
        const tok = toks[this.step % toks.length];
        if (!tok || tok === '.' || tok === '-') return;
        const t = this.nextTime;
        if (tr.wave === 'noise') {
          if (tok === 'h') this.noise(t, 0.04, tr.vol * 0.6, this.musicBus, 'highpass', 7000);
          else if (tok === 'o') this.noise(t, 0.16, tr.vol * 0.5, this.musicBus, 'highpass', 6000);
          else if (tok === 's') this.noise(t, 0.12, tr.vol, this.musicBus, 'bandpass', 1800, 900);
          else if (tok === 'k') this.tone(130, t, 0.14, 'sine', tr.vol * 2.2, this.musicBus, 45, 0.002);
          return;
        }
        const f = noteFreq(tok);
        if (!f) return;
        let hold = 1;
        while (toks[(this.step + hold) % toks.length] === '-' && hold < toks.length) hold++;
        const dur = hold * stepDur * 0.95;
        this.tone(f, t, dur, tr.wave, tr.vol, this.musicBus, undefined, 0.01);
      });
      this.nextTime += stepDur;
      this.step++;
    }
  }
}

export const audio = new AudioEngine();
