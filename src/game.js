(() => {
  'use strict';

  // ───────────────────────── Constants ─────────────────────────
  const W = 1280, H = 720;
  const GOAL = { l: 265, r: 1005, t: 40, b: 292 };
  GOAL.cx = (GOAL.l + GOAL.r) / 2;
  const SPOT = { x: 632, y: 628 };
  const BALL_R0 = 16, BALL_R1 = 9;
  const KEEPER_HOME = { x: GOAL.cx, y: GOAL.b - 87 };
  const SHOOTER_REST = { x: 455, y: 712, s: 0.98 };
  const SHOOTER_KICK = { x: 560, y: 668, s: 0.9 };
  const PLAYER_RUN = 0.55, CPU_RUN = 1.0, CPU_READY = 0.9, RESULT_TIME = 1.9;
  const MENU_BTN = { x: 26, y: 62, w: 82, h: 70 };
  const SOUND_BTN = { x: 1150, y: 64, w: 84, h: 66 };
  const FONT = '"Arial Black", Impact, "Segoe UI", sans-serif';

  const KITS = {
    playerShooter: { shirt: '#151515', sash: '#ff7a12', shorts: '#111', socks: '#111', skin: '#d9a57b', hair: '#5a3b22', number: '#ff7a12', boot: '#f2f2f2' },
    cpuShooter: { shirt: '#f2f2f2', sash: '#1f5fd1', shorts: '#1f5fd1', socks: '#f2f2f2', skin: '#8d5a3b', hair: '#1a1009', number: '#1f5fd1', boot: '#111' },
    cpuKeeper: { shirt: '#3fe0e6', shorts: '#111', socks: '#111', skin: '#8d5a3b', hair: '#1a1009', glove: '#b7f34a' },
    playerKeeper: { shirt: '#ff7a12', shorts: '#151515', socks: '#ff7a12', skin: '#d9a57b', hair: '#5a3b22', glove: '#ffffff' },
  };

  // Selectable national teams. rating (1-5) drives opponent picking; level drives difficulty.
  const TEAMS = [
    { name: 'BRAZIL', tag: 'BRA', rating: 5, shirt: '#ffdf00', sash: '#009c3b', shorts: '#002776', socks: '#ffffff', skin: '#8d5a3b', hair: '#1a1009', number: '#009c3b', boot: '#ffdf00', gk: '#5ad16b', glove: '#111111', flag: { type: 'brazil' } },
    { name: 'ARGENTINA', tag: 'ARG', rating: 5, shirt: '#75aadb', sash: '#ffffff', shorts: '#111111', socks: '#ffffff', skin: '#e0ac69', hair: '#3b2414', number: '#0b2f6b', boot: '#111111', gk: '#2f7d4f', glove: '#ffffff', flag: { type: 'sun' } },
    { name: 'FRANCE', tag: 'FRA', rating: 5, shirt: '#002654', sash: '#ed2939', shorts: '#ffffff', socks: '#ed2939', skin: '#8d5524', hair: '#111111', number: '#ffffff', boot: '#ffffff', gk: '#e8e8e8', glove: '#111111', flag: { type: 'v', colors: ['#002395', '#ffffff', '#ed2939'] } },
    { name: 'SPAIN', tag: 'ESP', rating: 4, shirt: '#c60b1e', sash: '#ffc400', shorts: '#003da5', socks: '#c60b1e', skin: '#f1c27d', hair: '#7a4a1d', number: '#ffc400', boot: '#ffffff', gk: '#3fe0e6', glove: '#ffffff', flag: { type: 'h', colors: ['#aa151b', '#f1bf00', '#aa151b'] } },
    { name: 'GERMANY', tag: 'GER', rating: 4, shirt: '#ffffff', sash: '#111111', shorts: '#111111', socks: '#ffffff', skin: '#ffdbac', hair: '#d9b25f', number: '#111111', boot: '#111111', gk: '#2ecc71', glove: '#ffffff', flag: { type: 'h', colors: ['#000000', '#dd0000', '#ffce00'] } },
    { name: 'ENGLAND', tag: 'ENG', rating: 4, shirt: '#ffffff', sash: '#c8102e', shorts: '#0b1f4b', socks: '#ffffff', skin: '#c68642', hair: '#4a2c12', number: '#0b1f4b', boot: '#ffffff', gk: '#7ee04a', glove: '#111111', flag: { type: 'cross' } },
    { name: 'PORTUGAL', tag: 'POR', rating: 4, shirt: '#c8102e', sash: '#006847', shorts: '#006847', socks: '#c8102e', skin: '#8d5a3b', hair: '#1a1009', number: '#ffd21f', boot: '#ffd21f', gk: '#9ccf3c', glove: '#111111', flag: { type: 'portugal' } },
    { name: 'NETHERLANDS', tag: 'NED', rating: 4, shirt: '#f36c21', sash: '#ffffff', shorts: '#111111', socks: '#f36c21', skin: '#ffdbac', hair: '#aa3333', number: '#111111', boot: '#111111', gk: '#1f5fd1', glove: '#ffffff', flag: { type: 'h', colors: ['#ae1c28', '#ffffff', '#21468b'] } },
  ];

  function teamKits(t) {
    return {
      shooter: { shirt: t.shirt, sash: t.sash, shorts: t.shorts, socks: t.socks, skin: t.skin, hair: t.hair, number: t.number, boot: t.boot },
      keeper: { shirt: t.gk, shorts: '#111', socks: '#111', skin: t.skin, hair: t.hair, glove: t.glove },
    };
  }

  // ───────────────────────── Helpers ─────────────────────────
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeOutBack = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
  const sum = (arr) => arr.reduce((a, b) => a + (b ? 1 : 0), 0);
  const hit = (r, p) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const hitPad = (r, p, pad) => p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;

  const isTouch = (() => {
    try {
      return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    } catch (_) {
      return 'ontouchstart' in window;
    }
  })();
  try { document.body.classList.toggle('touch', isTouch); } catch (_) { /* no-op */ }

  // Light haptics on phones/tablets (silently ignored where unsupported).
  function vibrate(pattern) {
    if (!isTouch) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) { /* no-op */ }
  }

  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function ellipse(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); }
  function poly(g, pts) {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  }
  function stroke(g, pts) { poly(g, pts); g.stroke(); }

  // ───────────────────────── Canvas setup ─────────────────────────
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const stage = document.getElementById('stage') || document.body;
  // The canvas fills the whole screen; the 16:9 world is centred inside it.
  // Letterbox bands are painted with stretched edge slices of the pitch art.
  const view = { w: W, h: H, s: 1, ox: 0, oy: 0, dpr: 1 };
  function resize() {
    const rect = stage.getBoundingClientRect();
    const vw = Math.max(1, rect.width || window.innerWidth);
    const vh = Math.max(1, rect.height || window.innerHeight);
    const s = Math.min(vw / W, vh / H);
    // Cap DPR and total backing pixels: high-DPR phones and ultrawides are costly.
    const budget = 8400000;
    const dpr = Math.max(0.6, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(budget / (vw * vh))));
    canvas.style.width = vw + 'px';
    canvas.style.height = vh + 'px';
    canvas.width = Math.max(1, Math.round(vw * dpr));
    canvas.height = Math.max(1, Math.round(vh * dpr));
    Object.assign(view, { w: vw, h: vh, s, ox: (vw - W * s) / 2, oy: (vh - H * s) / 2, dpr });
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  resize();

  function offscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w * 2; c.height = h * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);
    return [c, g];
  }

  // ───────────────────────── Static art ─────────────────────────
  function makeCrowd() {
    const [c, g] = offscreen(W, 175);
    g.fillStyle = '#1b3324';
    g.fillRect(0, 0, W, 175);
    const shirts = ['#e94b3c', '#f4c430', '#3a7bd5', '#2ecc71', '#9b59b6', '#ffffff', '#ff8c1a', '#1abc9c', '#e84393', '#2c3e50', '#27ae60', '#5dade2'];
    const skins = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#5c3a21'];
    const hairs = ['#2b1a0e', '#4a2c12', '#111', '#7a4a1d', '#d9b25f', '#3b2414', '#a33'];
    for (let row = 0; row < 8; row++) {
      const y = row * 21 - 2;
      for (let x = -12 + (row % 2) * 11; x < W + 20; x += 22) {
        const px = x + rand(-3, 3), py = y + rand(-2, 2);
        const skin = pick(skins);
        g.fillStyle = pick(shirts);
        rr(g, px - 11, py + 13, 22, 28, 8);
        g.fill();
        if (Math.random() < 0.14) {
          g.strokeStyle = skin; g.lineWidth = 4; g.lineCap = 'round';
          stroke(g, [px - 9, py + 17, px - 15, py - 4]);
          stroke(g, [px + 9, py + 17, px + 15, py - 4]);
        }
        g.fillStyle = skin;
        circle(g, px, py + 6, 8);
        g.fillStyle = pick(hairs);
        g.beginPath(); g.arc(px, py + 5, 8.5, Math.PI * 1.05, Math.PI * 1.95); g.fill();
      }
    }
    const shade = g.createLinearGradient(0, 0, 0, 175);
    shade.addColorStop(0, 'rgba(0,0,0,0.35)');
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, W, 175);
    return c;
  }

  function makeField() {
    const [c, g] = offscreen(W, H);
    // pitch with perspective mowing stripes
    let y = 222, h = 15, i = 0;
    while (y < H) {
      g.fillStyle = i % 2 ? '#4fae36' : '#449f2e';
      g.fillRect(0, y, W, h + 1);
      y += h; h *= 1.22; i++;
    }
    for (let k = 0; k < 14000; k++) {
      const x = Math.random() * W, yy = 222 + Math.random() * (H - 222);
      const sz = 0.8 + (yy - 222) / 200;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(0,40,0,0.10)' : 'rgba(255,255,200,0.06)';
      g.fillRect(x, yy, sz, sz * 2.6);
    }
    // advertising boards
    g.fillStyle = '#111';
    g.fillRect(0, 150, 640, 74);
    g.fillStyle = '#ff7a12';
    g.fillRect(640, 150, 640, 74);
    g.fillRect(0, 150, 640, 3);
    g.fillRect(0, 221, 640, 3);
    g.font = `italic 900 40px ${FONT}`;
    g.textBaseline = 'middle';
    g.fillStyle = '#ff9a2e';
    g.fillText('PENALTY SHOOTOUT', 60, 188);
    g.fillStyle = '#111';
    g.fillText('PENALTY SHOOTOUT', 770, 188);
    const bs = g.createLinearGradient(0, 224, 0, 240);
    bs.addColorStop(0, 'rgba(0,0,0,0.35)');
    bs.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = bs;
    g.fillRect(0, 224, W, 16);
    // pitch markings
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.fillRect(0, GOAL.b - 2, W, 4);
    g.fillRect(0, 403, W, 5);
    ellipse(g, SPOT.x, SPOT.y + 10, 16, 6);
    return c;
  }

  function makeNet() {
    const [c, g] = offscreen(W, H);
    const { l, r, t, b } = GOAL;
    // ground shadow inside goal
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(l, b - 16, r - l, 16);
    g.save();
    g.beginPath();
    g.rect(l, t, r - l, b - t);
    g.clip();
    g.fillStyle = 'rgba(255,255,255,0.07)';
    g.fillRect(l, t, r - l, b - t);
    g.strokeStyle = 'rgba(255,255,255,0.62)';
    g.lineWidth = 1.2;
    const span = b - t;
    for (let d = -span; d < r - l + span; d += 12) {
      stroke(g, [l + d, t, l + d + span, b]);
      stroke(g, [l + d, t, l + d - span, b]);
    }
    // back-of-net depth lines
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 2;
    stroke(g, [l + 22, t + 16, r - 22, t + 16]);
    stroke(g, [l, t, l + 22, t + 16, l + 22, b - 10]);
    stroke(g, [r, t, r - 22, t + 16, r - 22, b - 10]);
    g.restore();
    return c;
  }

  const crowdArt = makeCrowd();
  const fieldArt = makeField();
  const netArt = makeNet();

  // ───────────────────────── Sound ─────────────────────────
  const Sound = {
    ac: null, master: null, on: true, noise: null,
    init() {
      if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = (this.ac = new AC());
      this.master = ac.createGain();
      this.master.gain.value = this.on ? 0.7 : 0;
      this.master.connect(ac.destination);
      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      // crowd ambience
      const src = ac.createBufferSource();
      src.buffer = buf; src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.5;
      const g = ac.createGain();
      g.gain.value = 0.05;
      src.connect(f).connect(g).connect(this.master);
      src.start();
    },
    toggle() {
      this.on = !this.on;
      if (this.master) this.master.gain.setTargetAtTime(this.on ? 0.7 : 0, this.ac.currentTime, 0.05);
    },
    burst(dur, freq, vol, type = 'bandpass', q = 0.8) {
      if (!this.ac) return;
      const ac = this.ac, t = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = this.noise; src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f).connect(g).connect(this.master);
      src.start(t);
      src.stop(t + dur + 0.05);
    },
    tone(type, f0, f1, dur, vol) {
      if (!this.ac) return;
      const ac = this.ac, t = ac.currentTime;
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.05);
    },
    kick() { this.tone('sine', 170, 45, 0.18, 0.9); this.burst(0.08, 2500, 0.2, 'highpass'); },
    cheer() { this.burst(2.6, 1000, 0.55); this.burst(2.0, 2600, 0.16); },
    ooh() { this.burst(1.3, 420, 0.42, 'lowpass', 1); },
    save() { this.tone('sine', 130, 60, 0.15, 0.6); this.ooh(); },
    post() { this.tone('triangle', 1250, 1150, 0.7, 0.35); this.tone('sine', 2500, 2400, 0.4, 0.12); this.ooh(); },
    whistle() {
      if (!this.ac) return;
      const ac = this.ac, t = ac.currentTime;
      const o = ac.createOscillator();
      o.frequency.value = 2850;
      const lfo = ac.createOscillator();
      lfo.frequency.value = 32;
      const lg = ac.createGain();
      lg.gain.value = 140;
      lfo.connect(lg).connect(o.frequency);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
      g.gain.setValueAtTime(0.18, t + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(g).connect(this.master);
      o.start(t); lfo.start(t);
      o.stop(t + 0.6); lfo.stop(t + 0.6);
    },
  };

  // ───────────────────────── Game state ─────────────────────────
  const state = {
    phase: 'menu', // menu | aim | power | runup | cpuReady | cpuRunup | flight | result | over
    turn: 'shoot', // shoot | keep
    level: 1,
    teamIdx: 0,
    team: null,
    opponent: null,
    match: null,
    resultVs: null,
    winner: null,
    phaseT: 0,
    time: 0,
    paused: false,
    orientationPaused: false,
    shots: { player: [], cpu: [] },
    points: 0,
    aim: { x: GOAL.cx + 180, y: 120 },
    power: 0,
    pendingShot: null,
    cpuShot: null,
    kickTime: 0,
    banner: null,
    toast: null,
    celebrate: 0,
  };

  const keeper = { x: KEEPER_HOME.x, y: KEEPER_HOME.y, theta: 0, dive: 0, anim: null, dived: false, pendingDive: null, kit: KITS.cpuKeeper };
  const shooter = { x: SHOOTER_REST.x, y: SHOOTER_REST.y, s: SHOOTER_REST.s, kick: 0, step: 0, lean: 0, kit: KITS.playerShooter };
  const ball = { x: SPOT.x, y: SPOT.y, r: BALL_R0, mode: 'rest', spin: 0, alpha: 1, inNet: false };
  const mouse = { x: GOAL.cx, y: 150 };
  const keys = new Set();
  let pointerDown = false;
  let uiButtons = [];

  // ───────────────────── Progress persistence + matchup ─────────────────────
  function loadInt(k, d, min, max) {
    try {
      const v = parseInt(localStorage.getItem(k), 10);
      return Number.isFinite(v) ? clamp(v, min, max) : d;
    } catch (_) { return d; }
  }
  function save(k, v) { try { localStorage.setItem(k, String(v)); } catch (_) {} }

  // effective difficulty: level + opponent strength
  function diffLevel() {
    const r = state.opponent ? state.opponent.rating : 1;
    return Math.max(0.5, state.level + (r - 2) * 0.5);
  }

  function pickOpponent() {
    const lo = Math.max(1, state.level - 1), hi = Math.min(5, state.level + 1);
    const pool = TEAMS.filter((t) => t !== state.team && t.rating >= lo && t.rating <= hi);
    const fb = TEAMS.filter((t) => t !== state.team);
    state.opponent = pick(pool.length ? pool : fb);
    state.resultVs = state.opponent;
  }

  function buildMatch() {
    state.match = { player: teamKits(state.team), cpu: teamKits(state.opponent) };
  }

  function selectTeam(i) {
    state.teamIdx = i;
    state.team = TEAMS[i];
    save('pen_team_v2', i);
    pickOpponent();
    Sound.tone('square', 520, 780, 0.08, 0.18);
  }

  function toMenu() { pickOpponent(); buildMatch(); setPhase('menu'); }

  // boot: restore saved progress and set up the first matchup
  state.level = loadInt('pen_level', 1, 1, 99);
  state.points = loadInt('pen_points', 0, 0, 99999999);
  state.teamIdx = loadInt('pen_team_v2', 0, 0, TEAMS.length - 1);
  state.team = TEAMS[state.teamIdx];
  pickOpponent();
  buildMatch();

  function resetKeeper(kit) {
    Object.assign(keeper, { x: KEEPER_HOME.x, y: KEEPER_HOME.y, theta: 0, dive: 0, anim: null, dived: false, pendingDive: null, kit });
  }
  function resetShooter(kit) {
    Object.assign(shooter, { x: SHOOTER_REST.x, y: SHOOTER_REST.y, s: SHOOTER_REST.s, kick: 0, step: 0, lean: 0, kit });
  }
  function resetBall() {
    Object.assign(ball, { x: SPOT.x, y: SPOT.y, r: BALL_R0, mode: 'rest', alpha: 1, inNet: false, shadowX: SPOT.x, shadowY: SPOT.y + 12 });
  }

  function setPhase(p) { state.phase = p; state.phaseT = 0; }

  function newGame() {
    if (!state.opponent || state.opponent === state.team) pickOpponent();
    buildMatch();
    state.shots = { player: [], cpu: [] };
    state.paused = false;
    state.banner = null;
    state.toast = null;
    state.winner = null;
    Sound.whistle();
    startShootTurn();
  }

  function startShootTurn() {
    state.turn = 'shoot';
    resetKeeper(state.match.cpu.keeper);
    resetShooter(state.match.player.shooter);
    resetBall();
    state.power = 0;
    setPhase('aim');
  }

  function startKeepTurn() {
    state.turn = 'keep';
    resetKeeper(state.match.player.keeper);
    resetShooter(state.match.cpu.shooter);
    resetBall();
    state.cpuShot = chooseCpuShot();
    const off = state.cpuShot.T.x - GOAL.cx;
    shooter.lean = clamp(off / 340, -1, 1) * 0.045; // a subtle tell in his body shape
    setPhase('cpuReady');
  }

  function decided() {
    const p = sum(state.shots.player), c = sum(state.shots.cpu);
    const pn = state.shots.player.length, cn = state.shots.cpu.length;
    if (pn <= 5 && cn <= 5) {
      if (p + (5 - pn) < c) return true;
      if (c + (5 - cn) < p) return true;
      if (pn === 5 && cn === 5) return p !== c;
      return false;
    }
    return pn === cn && p !== c; // sudden death
  }

  function endGame() {
    const p = sum(state.shots.player), c = sum(state.shots.cpu);
    state.winner = p > c ? 'player' : 'cpu';
    state.resultVs = state.opponent;
    if (state.winner === 'player') {
      state.points += 500 + state.level * 100;
      state.level += 1; // level up — next opponent will be stronger
      save('pen_level', state.level);
      save('pen_points', state.points);
      pickOpponent();
      state.celebrate = 3;
      Sound.cheer();
    } else {
      save('pen_points', state.points);
    }
    Sound.whistle();
    setPhase('over');
  }

  function nextTurn() {
    if (decided()) return endGame();
    if (state.turn === 'shoot') startKeepTurn();
    else startShootTurn();
  }

  // ───────────────────────── Shooting (player) ─────────────────────────
  function wobble(t) {
    const A = 12 + (state.phase === 'power' ? state.power * 22 : 0);
    return { x: Math.sin(t * 2.3) * A + Math.sin(t * 5.3) * A * 0.35, y: Math.cos(t * 1.9) * A * 0.8 };
  }

  function setAim(p) {
    state.aim.x = clamp(p.x, GOAL.l - 90, GOAL.r + 90);
    state.aim.y = clamp(p.y, GOAL.t - 70, GOAL.b - 12);
  }

  function beginPower() {
    if (state.phase !== 'aim') return;
    state.power = 0;
    setPhase('power');
  }

  function releaseShot() {
    if (state.phase !== 'power') return;
    const w = wobble(state.time);
    const p = state.power;
    let tx = state.aim.x + w.x, ty = state.aim.y + w.y;
    if (p > 0.8) { ty -= (p - 0.8) * 520; tx += rand(-1, 1) * (p - 0.8) * 160; } // blasted it
    if (p < 0.35) ty += (0.35 - p) * 170; // scuffed it
    ty = Math.min(ty, GOAL.b - BALL_R1);
    state.pendingShot = { T: { x: tx, y: ty }, dur: lerp(1.0, 0.5, p), arc: lerp(45, 14, p), power: p };
    setPhase('runup');
  }

  function planCpuKeeper(T, power) {
    const d = diffLevel();
    const guessP = clamp((0.28 + (1 - power) * 0.32) * (0.55 + d * 0.15), 0, 0.92); // reads your shot more at higher levels
    let target;
    if (Math.random() < guessP) target = { x: T.x + rand(-60, 60), y: T.y + rand(-45, 45) };
    else if (Math.random() < 0.2) target = { x: GOAL.cx + rand(-30, 30), y: rand(110, 230) };
    else {
      const side = Math.random() < 0.5 ? -1 : 1;
      target = { x: GOAL.cx + side * rand(160, 340), y: rand(70, 280) };
    }
    const react = clamp(1.4 - d * 0.06, 0.7, 1.4); // dives earlier at higher levels
    keeper.pendingDive = { at: state.time + rand(0.04, 0.16) * react, target, dur: clamp(0.38 - d * 0.02, 0.24, 0.38) };
  }

  // ───────────────────────── Keeping (player) ─────────────────────────
  function chooseCpuShot() {
    const d = diffLevel();
    const overP = clamp(0.07 - d * 0.007, 0.015, 0.07);   // over the bar
    const wideP = clamp(0.13 - d * 0.012, 0.03, 0.13);    // wide
    const cornerExp = clamp(0.6 - d * 0.035, 0.28, 0.6);  // hugs the corners more at higher levels
    const sp = clamp(1 - (d - 1) * 0.035, 0.72, 1);       // faster shots at higher levels
    let x, y;
    const roll = Math.random();
    if (roll < overP) {
      x = rand(GOAL.l + 60, GOAL.r - 60);
      y = GOAL.t - rand(28, 70);
    } else if (roll < overP + wideP) {
      x = Math.random() < 0.5 ? GOAL.l - rand(28, 70) : GOAL.r + rand(28, 70);
      y = rand(GOAL.t + 30, GOAL.b - 20);
    } else {
      const side = Math.random() < 0.5 ? -1 : 1;
      x = GOAL.cx + side * Math.pow(Math.random(), cornerExp) * (GOAL.r - GOAL.cx - 32);
      y = rand(GOAL.t + 26, GOAL.b - BALL_R1 - 2);
      if (d >= 3 && Math.random() < (d - 2) * 0.12) y = rand(GOAL.t + 26, GOAL.t + 84); // top bins
    }
    return { T: { x, y }, dur: rand(0.68 * sp, 0.84 * sp), arc: rand(14, 40), miss: roll < overP + wideP };
  }

  function timeToKick() {
    if (state.phase === 'cpuReady') return CPU_READY - state.phaseT + CPU_RUN;
    if (state.phase === 'cpuRunup') return CPU_RUN - state.phaseT;
    return 0;
  }

  function clampDive(p) {
    return { x: clamp(p.x, GOAL.l - 40, GOAL.r + 40), y: clamp(p.y, GOAL.t - 20, GOAL.b) };
  }

  function playerDive(T) {
    if (state.turn !== 'keep' || keeper.dived) return;
    if (!['cpuReady', 'cpuRunup', 'flight'].includes(state.phase)) return;
    if (timeToKick() > 0.3 && !state.cpuShot.miss && Math.random() < clamp(0.75 + (diffLevel() - 1) * 0.04, 0, 0.95)) {
      // went too early — the taker reads it and goes the other way
      let side = T.x < GOAL.cx - 60 ? 1 : T.x > GOAL.cx + 60 ? -1 : Math.random() < 0.5 ? -1 : 1;
      state.cpuShot.T.x = GOAL.cx + side * rand(170, 330);
      state.toast = { text: 'TOO EARLY — HE READ YOUR DIVE', t: 0 };
    }
    startDive(keeper, T, 0.3);
  }

  // ───────────────────────── Keeper ─────────────────────────
  function divePose(T) {
    const dx = T.x - KEEPER_HOME.x;
    const theta = clamp(dx / 280, -1, 1) * 1.35;
    let x = T.x - 100 * Math.sin(theta);
    let y = T.y + 100 * Math.cos(theta);
    x = clamp(x, KEEPER_HOME.x - 215, KEEPER_HOME.x + 215);
    const maxY = GOAL.b - Math.max(85 * Math.cos(theta), 24);
    y = clamp(y, 125, maxY);
    return { x, y, theta, dive: 1 };
  }

  function startDive(k, T, dur) {
    if (k.anim) return;
    k.anim = { from: { x: k.x, y: k.y, theta: k.theta, dive: k.dive }, to: divePose(T), t: 0, dur, hold: 0 };
    k.dived = true;
  }

  function keeperHits(k, bx, by, br) {
    const dx = bx - k.x, dy = by - k.y;
    const c = Math.cos(k.theta), s = Math.sin(k.theta);
    const lx = dx * c + dy * s, ly = -dx * s + dy * c;
    const top = lerp(-80, -134, k.dive);
    const cy = clamp(ly, top, 86);
    const reach = clamp(1 + (diffLevel() - 1) * 0.045, 0.95, 1.3); // bigger frame at higher levels
    return Math.hypot(lx, ly - cy) < (lerp(34, 24, k.dive) + br) * reach;
  }

  function updateKeeper(dt) {
    const k = keeper;
    if (k.pendingDive && state.time >= k.pendingDive.at) {
      startDive(k, k.pendingDive.target, k.pendingDive.dur);
      k.pendingDive = null;
    }
    if (k.anim) {
      const a = k.anim;
      if (a.t < 1) {
        a.t = Math.min(1, a.t + dt / a.dur);
        const e = easeOut(a.t);
        k.x = lerp(a.from.x, a.to.x, e);
        k.y = lerp(a.from.y, a.to.y, e);
        k.theta = lerp(a.from.theta, a.to.theta, e);
        k.dive = lerp(a.from.dive, 1, e);
      } else {
        a.hold += dt;
        if (a.hold > 0.3) {
          const gy = GOAL.b - Math.max(85 * Math.abs(Math.cos(k.theta)), 22);
          k.y = lerp(k.y, gy, Math.min(1, dt * 6));
        }
      }
    } else {
      k.x = KEEPER_HOME.x + Math.sin(state.time * 2.4) * 10;
      k.y = KEEPER_HOME.y - Math.abs(Math.cos(state.time * 4.8)) * 3;
      k.theta = 0;
      k.dive = 0;
    }
  }

  // ───────────────────────── Ball ─────────────────────────
  function launch(shot) {
    Object.assign(ball, {
      mode: 'flight', S: { x: SPOT.x, y: SPOT.y }, T: shot.T, t: 0, dur: shot.dur, arc: shot.arc,
      spinSpeed: rand(10, 18) * (Math.random() < 0.5 ? -1 : 1), alpha: 1, inNet: false,
    });
    state.kickTime = state.time;
    Sound.kick();
    vibrate(14);
    setPhase('flight');
  }

  function classify(T, r) {
    const postL = GOAL.l - 3, postR = GOAL.r + 3, bar = GOAL.t - 1;
    if (T.y < bar - r - 5 || T.x < postL - r - 5 || T.x > postR + r + 5) return 'miss';
    if (Math.abs(T.x - postL) < r + 5 || Math.abs(T.x - postR) < r + 5 || Math.abs(T.y - bar) < r + 5) return 'post';
    return 'goal';
  }

  function updateBall(dt) {
    const b = ball;
    if (b.mode === 'flight') {
      b.t += dt / b.dur;
      const t = Math.min(b.t, 1);
      const p = 1 - Math.pow(1 - t, 1.35);
      b.x = lerp(b.S.x, b.T.x, p);
      b.y = lerp(b.S.y, b.T.y, p) - b.arc * Math.sin(Math.PI * t);
      b.r = lerp(BALL_R0, BALL_R1, p);
      b.shadowX = b.x;
      b.shadowY = lerp(b.S.y + 12, GOAL.b + 3, p);
      b.spin += dt * b.spinSpeed;
      if (t >= 0.84 && keeperHits(keeper, b.x, b.y, b.r)) return resolveShot('save');
      if (b.t >= 1) resolveShot(classify(b.T, b.r));
    } else if (b.mode === 'free') {
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.spin += dt * b.vx * 0.03;
      if (b.inNet) b.x = clamp(b.x, GOAL.l + 26, GOAL.r - 26);
      if (b.y > b.floor) {
        b.y = b.floor;
        b.vy *= -0.38;
        b.vx *= 0.7;
        if (Math.abs(b.vy) < 30) b.vy = 0;
      }
      b.r = lerp(b.r, b.targetR, Math.min(1, dt * 3));
      b.shadowX = b.x;
      b.shadowY = b.floor + b.r * 0.8;
    } else if (b.mode === 'fade') {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.r = Math.max(4, b.r - dt * 6);
      b.alpha = Math.max(0, b.alpha - dt * 2.2);
      b.shadowY = null;
    }
  }

  function resolveShot(outcome) {
    if (state.phase !== 'flight') return;
    setPhase('result');
    const b = ball;
    const shooting = state.turn === 'shoot';
    const scored = outcome === 'goal';

    if (shooting) {
      state.shots.player.push(scored);
      if (scored) {
        const corner = Math.abs(b.T.x - GOAL.cx) > 260 || b.T.y < GOAL.t + 60;
        state.points += 100 + (corner ? 50 : 0);
        if (corner) state.toast = { text: 'TOP BINS +50', t: 0 };
      }
    } else {
      state.shots.cpu.push(scored);
      if (outcome === 'save') state.points += 150;
    }

    if (outcome === 'goal') {
      Object.assign(b, { mode: 'free', inNet: true, vx: (b.T.x - b.S.x) * 0.08, vy: -70, floor: GOAL.b - 16, targetR: 8 });
    } else if (outcome === 'save') {
      const dir = Math.sign(b.x - keeper.x) || 1;
      Object.assign(b, { mode: 'free', vx: dir * rand(250, 420), vy: rand(-380, -200), floor: rand(340, 430), targetR: 13 });
    } else if (outcome === 'post') {
      const side = b.T.x < GOAL.cx ? -1 : 1;
      if (Math.abs(b.T.y - GOAL.t) < b.r + 6 && b.T.x > GOAL.l && b.T.x < GOAL.r) {
        Object.assign(b, { mode: 'fade', vx: side * 60, vy: -260 });
      } else {
        Object.assign(b, { mode: 'free', vx: side * 230, vy: -140, floor: GOAL.b + 30, targetR: 10 });
      }
    } else {
      Object.assign(b, { mode: 'fade', vx: (b.T.x - b.S.x) * 0.3, vy: (b.T.y - b.S.y) * 0.3 });
    }

    let text, color;
    if (shooting) {
      [text, color] = { goal: ['GOAL!', '#ffd21f'], save: ['SAVED!', '#ff5a4a'], miss: ['MISSED!', '#ff5a4a'], post: ['OFF THE POST!', '#ff5a4a'] }[outcome];
    } else {
      [text, color] = { goal: ['THEY SCORE', '#ff5a4a'], save: ['GREAT SAVE!', '#7ee04a'], miss: ['HE MISSED!', '#7ee04a'], post: ['OFF THE POST!', '#7ee04a'] }[outcome];
    }
    state.banner = { text, color, t: 0 };

    const good = shooting ? scored : !scored;
    if (good) { state.celebrate = 1.8; vibrate([18, 30, 22]); } else vibrate(45);
    if (outcome === 'goal') Sound.cheer();
    else if (outcome === 'save') { Sound.save(); if (!shooting) Sound.cheer(); }
    else if (outcome === 'post') Sound.post();
    else Sound.ooh();
  }

  // ───────────────────────── Shooter animation ─────────────────────────
  function poseShooter(p) {
    const m = easeInOut(Math.min(p / 0.72, 1));
    shooter.x = lerp(SHOOTER_REST.x, SHOOTER_KICK.x, m);
    shooter.y = lerp(SHOOTER_REST.y, SHOOTER_KICK.y, m);
    shooter.s = lerp(SHOOTER_REST.s, SHOOTER_KICK.s, m);
    shooter.step = p < 0.72 ? p * 20 : 0;
    shooter.kick = p < 0.72 ? 0 : ((p - 0.72) / 0.28) * 0.5;
  }

  function followThrough() {
    const e = state.time - state.kickTime;
    shooter.kick = e < 0.2 ? 0.5 + (e / 0.2) * 0.5 : Math.max(0, 1 - Math.max(0, e - 0.45) / 0.4);
  }

  // ───────────────────────── Update ─────────────────────────
  function update(dt) {
    state.time += dt;
    if (state.paused) return;
    state.phaseT += dt;
    if (state.banner) state.banner.t += dt;
    if (state.toast) { state.toast.t += dt; if (state.toast.t > 1.8) state.toast = null; }
    if (state.celebrate > 0) state.celebrate -= dt;
    updateKeeper(dt);
    updateBall(dt);

    switch (state.phase) {
      case 'aim':
      case 'power': {
        const v = 430 * dt;
        if (keys.has('ArrowLeft') || keys.has('KeyA')) state.aim.x -= v;
        if (keys.has('ArrowRight') || keys.has('KeyD')) state.aim.x += v;
        if (keys.has('ArrowUp') || keys.has('KeyW')) state.aim.y -= v;
        if (keys.has('ArrowDown') || keys.has('KeyS')) state.aim.y += v;
        setAim(state.aim);
        if (state.phase === 'power') {
          const ph = (state.phaseT % 1.6) / 0.8;
          state.power = ph <= 1 ? ph : 2 - ph;
        }
        break;
      }
      case 'runup': {
        const p = state.phaseT / PLAYER_RUN;
        poseShooter(Math.min(p, 1));
        if (p >= 1) {
          const shot = state.pendingShot;
          launch(shot);
          planCpuKeeper(shot.T, shot.power);
        }
        break;
      }
      case 'cpuReady':
        if (state.phaseT >= CPU_READY) setPhase('cpuRunup');
        break;
      case 'cpuRunup': {
        const p = state.phaseT / CPU_RUN;
        poseShooter(Math.min(p, 1));
        if (p >= 1) launch(state.cpuShot);
        break;
      }
      case 'flight':
        followThrough();
        break;
      case 'result':
        followThrough();
        if (state.phaseT >= RESULT_TIME) nextTurn();
        break;
    }
  }

  // ───────────────────────── Drawing ─────────────────────────
  function drawBall() {
    const b = ball;
    if (b.alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = b.alpha;
    if (b.shadowY != null) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ellipse(ctx, b.shadowX, b.shadowY, b.r * 1.15, b.r * 0.42);
    }
    ctx.translate(b.x, b.y);
    const gr = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, b.r * 0.1, 0, 0, b.r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(1, '#c9c9c9');
    ctx.fillStyle = gr;
    circle(ctx, 0, 0, b.r);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(b.spin);
    ctx.fillStyle = '#222';
    const pent = (cx, cy, s) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        ctx.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s);
      }
      ctx.fill();
    };
    pent(0, 0, b.r * 0.36);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      pent(Math.cos(a) * b.r * 0.92, Math.sin(a) * b.r * 0.92, b.r * 0.3);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawKeeper() {
    const k = keeper, kit = k.kit, d = k.dive;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ellipse(ctx, k.x, GOAL.b + 3, 30 + d * 50, 6);
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.theta);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // legs
    for (const s of [-1, 1]) {
      const hx = s * 12, hy = 18;
      const fx = s * lerp(20, 8, d), fy = 84;
      const kx = lerp(hx, fx, 0.5) + s * lerp(5, 0, d), ky = 52;
      ctx.strokeStyle = kit.skin; ctx.lineWidth = 14;
      stroke(ctx, [hx, hy, kx, ky]);
      ctx.strokeStyle = kit.socks; ctx.lineWidth = 13;
      stroke(ctx, [kx, ky, fx, fy - 4]);
      ctx.fillStyle = '#111';
      ellipse(ctx, fx + s * 3, fy, 10, 5);
    }
    ctx.fillStyle = kit.shorts;
    rr(ctx, -23, -4, 46, 32, 7);
    ctx.fill();
    // torso
    ctx.fillStyle = kit.shirt;
    rr(ctx, -27, -58, 54, 62, 13);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    rr(ctx, 6, -58, 21, 62, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.font = `900 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', 0, -28);
    // head
    ctx.fillStyle = kit.skin;
    circle(ctx, 0, -72, 14);
    ctx.fillStyle = kit.hair;
    ctx.beginPath(); ctx.arc(0, -74, 14.5, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    // arms
    for (const s of [-1, 1]) {
      const sx = s * 22, sy = -48;
      const ex = s * lerp(42, 20, d), ey = lerp(-28, -94, d);
      const hx = s * lerp(46, 13, d), hy = lerp(-6, -130, d);
      ctx.strokeStyle = kit.shirt; ctx.lineWidth = 12;
      stroke(ctx, [sx, sy, ex, ey, hx, hy]);
      ctx.fillStyle = kit.glove;
      circle(ctx, hx, hy, 9);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPosts() {
    const { l, r, t, b } = GOAL;
    ctx.fillStyle = '#f5f5f5';
    ctx.fillRect(l - 8, t - 6, 10, b - t + 6);
    ctx.fillRect(r - 2, t - 6, 10, b - t + 6);
    ctx.fillRect(l - 8, t - 6, r - l + 16, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(l - 2, t + 4, 4, b - t - 4);
    ctx.fillRect(r + 4, t + 4, 4, b - t - 4);
    ctx.fillRect(l + 2, t + 1, r - l - 4, 3);
  }

  function drawShooter() {
    const sh = shooter, kit = sh.kit;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.scale(sh.s, sh.s);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, 10, 0, 95, 16);
    ctx.transform(1, 0, -sh.lean, 1, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const swing = Math.sin(sh.kick * Math.PI);
    const liftL = Math.max(0, Math.sin(sh.step)) * 28;
    const liftR = Math.max(0, -Math.sin(sh.step)) * 28;
    const legs = [
      { hx: -30, hy: -205, kx: -36, ky: -112 - liftL * 0.5, fx: -38, fy: -8 - liftL },
      { hx: 30, hy: -205, kx: 36 + 40 * sh.kick, ky: -112 - 30 * swing - liftR * 0.5, fx: 38 + 75 * sh.kick, fy: -8 - 62 * swing - liftR },
    ];
    for (const L of legs) {
      ctx.strokeStyle = kit.skin; ctx.lineWidth = 40;
      stroke(ctx, [L.hx, L.hy, L.kx, L.ky]);
      ctx.strokeStyle = kit.socks; ctx.lineWidth = 36;
      stroke(ctx, [lerp(L.kx, L.fx, 0.12), lerp(L.ky, L.fy, 0.12), L.fx, L.fy - 14]);
      ctx.fillStyle = kit.boot;
      ellipse(ctx, L.fx, L.fy - 4, 26, 15);
      ctx.fillStyle = '#111';
      ellipse(ctx, L.fx, L.fy + 2, 24, 8);
    }
    // shorts
    ctx.fillStyle = kit.shorts;
    poly(ctx, [-64, -262, 64, -262, 70, -182, 6, -176, 0, -196, -6, -176, -70, -182]);
    ctx.closePath();
    ctx.fill();
    // torso
    const torso = () => {
      ctx.beginPath();
      ctx.moveTo(-60, -408);
      ctx.quadraticCurveTo(-82, -404, -76, -370);
      ctx.lineTo(-62, -250);
      ctx.lineTo(62, -250);
      ctx.lineTo(76, -370);
      ctx.quadraticCurveTo(82, -404, 60, -408);
      ctx.closePath();
    };
    torso();
    ctx.fillStyle = kit.shirt;
    ctx.fill();
    ctx.save();
    torso();
    ctx.clip();
    ctx.strokeStyle = kit.sash; ctx.lineWidth = 26; ctx.lineCap = 'butt';
    stroke(ctx, [-38, -420, 26, -240]);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(-80, -410, 50, 170);
    ctx.restore();
    ctx.fillStyle = kit.number;
    ctx.font = `900 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.85;
    ctx.fillText('10', 14, -326);
    ctx.globalAlpha = 1;
    // arms
    const armSwing = Math.sin(sh.step) * 14;
    const kickArm = swing * 30;
    for (const s of [-1, 1]) {
      const sx = s * 70, sy = -390;
      const ex = s * (90 + (s > 0 ? kickArm : 0)), ey = -315 + s * armSwing - (s < 0 ? kickArm : 0);
      const hx = s * (86 + (s > 0 ? kickArm * 1.6 : 0)), hy = -240 - s * armSwing - (s < 0 ? kickArm * 1.5 : 0);
      ctx.strokeStyle = kit.skin; ctx.lineWidth = 25;
      stroke(ctx, [sx, sy, ex, ey, hx, hy]);
      ctx.strokeStyle = kit.shirt; ctx.lineWidth = 34;
      stroke(ctx, [sx, sy, lerp(sx, ex, 0.5), lerp(sy, ey, 0.5)]);
      ctx.fillStyle = kit.skin;
      circle(ctx, hx, hy, 14);
    }
    // neck + head (seen from behind)
    ctx.fillStyle = kit.skin;
    ctx.fillRect(-17, -432, 34, 30);
    ellipse(ctx, -34, -452, 7, 11);
    ellipse(ctx, 34, -452, 7, 11);
    ctx.fillStyle = kit.hair;
    ellipse(ctx, 0, -458, 35, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ellipse(ctx, -10, -478, 14, 10);
    ctx.restore();
  }

  function drawAim() {
    if (state.turn !== 'shoot' || !['aim', 'power'].includes(state.phase)) return;
    const w = wobble(state.time);
    const rx = state.aim.x + w.x, ry = state.aim.y + w.y;
    // arrow from the ball toward the target
    const ang = Math.atan2(ry - SPOT.y, rx - SPOT.x);
    const len = 150 + state.power * 90;
    const ex = SPOT.x + Math.cos(ang) * len, ey = SPOT.y + Math.sin(ang) * len;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 9;
    stroke(ctx, [SPOT.x + Math.cos(ang) * 22, SPOT.y + Math.sin(ang) * 22, ex, ey]);
    ctx.strokeStyle = '#ffe81a';
    ctx.lineWidth = 5;
    stroke(ctx, [SPOT.x + Math.cos(ang) * 22, SPOT.y + Math.sin(ang) * 22, ex, ey]);
    ctx.translate(ex, ey);
    ctx.rotate(ang);
    ctx.fillStyle = '#ffe81a';
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    poly(ctx, [10, 0, -16, -13, -10, 0, -16, 13]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // target reticle
    ctx.fillStyle = '#e8201a';
    circle(ctx, rx, ry, 25);
    ctx.fillStyle = '#ffe81a';
    circle(ctx, rx, ry, 20);
    ctx.fillStyle = '#e8201a';
    circle(ctx, rx, ry, 10);
    // power meter
    if (state.phase === 'power') {
      const bx = 780, by = 486, bw = 26, bh = 154;
      textOutlined('POWER', bx + bw / 2, by - 16, `900 15px ${FONT}`, '#fff', 4);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      rr(ctx, bx - 4, by - 4, bw + 8, bh + 8, 8);
      ctx.fill();
      const gr = ctx.createLinearGradient(0, by + bh, 0, by);
      gr.addColorStop(0, '#3fd14a');
      gr.addColorStop(0.6, '#ffe81a');
      gr.addColorStop(1, '#ff3b2f');
      ctx.fillStyle = gr;
      ctx.fillRect(bx, by + bh * (1 - state.power), bw, bh * state.power);
      // sweet spot band
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx - 2, by + bh * (1 - 0.8), bw + 4, bh * (0.8 - 0.45));
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx - 6, by + bh * (1 - state.power) - 2, bw + 12, 4);
    }
  }

  function drawDiveCursor() {
    if (state.turn !== 'keep' || keeper.dived || state.paused) return;
    if (!['cpuReady', 'cpuRunup', 'flight'].includes(state.phase)) return;
    const p = clampDive(mouse);
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    circle(ctx, p.x, p.y, 4);
    ctx.restore();
  }

  function textOutlined(text, x, y, font, fill, strokeW = 6, align = 'center', maxWidth) {
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = strokeW;
    ctx.strokeText(text, x, y, maxWidth);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y, maxWidth);
  }

  function drawMenuIcon() {
    const { x, y } = MENU_BTN;
    for (let i = 0; i < 3; i++) {
      const yy = y + 6 + i * 21;
      ctx.fillStyle = '#20206a';
      rr(ctx, x + 2, yy - 2, 78, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      rr(ctx, x + 6, yy + 1, 13, 13, 3);
      ctx.fill();
      rr(ctx, x + 24, yy + 1, 52, 13, 4);
      ctx.fill();
    }
  }

  function drawSoundIcon() {
    const { x, y } = SOUND_BTN;
    ctx.save();
    ctx.translate(x + 10, y + 10);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 3;
    poly(ctx, [0, 14, 14, 14, 32, 0, 32, 46, 14, 32, 0, 32]);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (Sound.on) {
      for (const r of [12, 24]) {
        ctx.beginPath();
        ctx.arc(34, 23, r, -0.9, 0.9);
        ctx.stroke();
      }
    } else {
      stroke(ctx, [44, 12, 64, 34]);
      stroke(ctx, [64, 12, 44, 34]);
    }
    ctx.restore();
  }

  function drawScoreboard() {
    const x0 = 928, w = 322;
    const pn = state.shots.player.length, cn = state.shots.cpu.length;
    const offset = Math.max(0, Math.max(pn, cn) - 5);
    const dots = (arr, y, isNext) => {
      for (let i = 0; i < 5; i++) {
        const idx = offset + i;
        const v = arr[idx];
        ctx.fillStyle = v === undefined ? 'rgba(0,40,0,0.45)' : v ? '#7ee04a' : '#e5463b';
        rr(ctx, x0 + 16 + i * 48, y, 40, 15, 7);
        ctx.fill();
        if (isNext && idx === arr.length) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          rr(ctx, x0 + 16 + i * 48, y, 40, 15, 7);
          ctx.stroke();
        }
      }
    };
    const inPlay = !['menu', 'over'].includes(state.phase);
    dots(state.shots.player, 556, inPlay && state.turn === 'shoot');
    dots(state.shots.cpu, 684, inPlay && state.turn === 'keep');
    const row = (name, score, y, flag) => {
      ctx.fillStyle = 'rgba(25,70,15,0.82)';
      rr(ctx, x0, y, w, 44, 22);
      ctx.fill();
      ctx.fillStyle = '#9ccf3c';
      rr(ctx, x0 + w - 82, y, 82, 44, 22);
      ctx.fill();
      if (flag) drawFlag(flag, x0 + 10, y + 7, 34, 30);
      textOutlined(name, x0 + w - 96, y + 23, `900 30px ${FONT}`, '#fff', 4, 'right');
      textOutlined(String(score), x0 + w - 41, y + 23, `900 30px ${FONT}`, '#fff', 4, 'center');
    };
    const showVs = state.phase === 'over' && state.resultVs ? state.resultVs : state.opponent;
    row(state.team ? state.team.tag : 'YOU', sum(state.shots.player), 580, state.team && state.team.flag);
    row(showVs ? showVs.tag : 'CPU', sum(state.shots.cpu), 632, showVs && showVs.flag);
  }

  function drawHUD() {
    drawMenuIcon();
    drawSoundIcon();
    textOutlined(`LEVEL ${state.level}  ·  POINTS: ${state.points}`, 30, 662, `900 30px ${FONT}`, '#fff', 5, 'left');
    drawScoreboard();

    if (!['menu', 'over'].includes(state.phase)) {
      const round = Math.max(state.shots.player.length, state.shots.cpu.length) + (state.turn === 'shoot' ? 1 : 0);
      const sudden = round > 5;
      const label = (state.turn === 'shoot' ? 'YOUR KICK' : "YOU'RE IN GOAL") + ` · ${sudden ? 'SUDDEN DEATH' : 'ROUND ' + round}`;
      ctx.font = `900 ${isTouch ? 20 : 18}px ${FONT}`;
      const tw = ctx.measureText(label).width + 36;
      ctx.fillStyle = state.turn === 'shoot' ? 'rgba(20,20,20,0.82)' : 'rgba(255,122,18,0.92)';
      rr(ctx, 640 - tw / 2, 4, tw, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 640, 21);

      let hint = '';
      if (state.phase === 'aim') hint = isTouch ? 'HOLD & DRAG TO AIM  ·  RELEASE TO SHOOT' : 'Move to aim  ·  Hold click / Space to power  ·  Release to shoot';
      else if (state.phase === 'power') hint = isTouch ? 'RELEASE IN THE WHITE BOX — TOO MUCH SAILS OVER' : 'Release inside the white box — too much power and it flies over';
      else if (state.turn === 'keep' && !keeper.dived && state.phase !== 'result') hint = isTouch ? 'TAP WHERE YOU WANT TO DIVE — TIME IT RIGHT!' : 'Click in the goal to dive (or ← → ↑ ↓)  ·  Wait for the kick!';
      if (hint) textOutlined(hint, 640, 702, `800 ${isTouch ? 20 : 17}px ${FONT}`, '#fff', 4);
    }

    if (state.banner && state.banner.t < 1.8) {
      const t = state.banner.t;
      const s = t < 0.3 ? easeOutBack(t / 0.3) : 1;
      ctx.save();
      ctx.globalAlpha = t > 1.4 ? Math.max(0, 1 - (t - 1.4) / 0.4) : 1;
      ctx.translate(640, 345);
      ctx.scale(s, s);
      ctx.rotate(-0.05);
      textOutlined(state.banner.text, 0, 0, `italic 900 104px ${FONT}`, state.banner.color, 14);
      ctx.restore();
    }
    if (state.toast) {
      ctx.save();
      ctx.globalAlpha = state.toast.t > 1.3 ? Math.max(0, 1 - (state.toast.t - 1.3) / 0.5) : 1;
      textOutlined(state.toast.text, 640, 450, `900 26px ${FONT}`, '#ffe81a', 6);
      ctx.restore();
    }
  }

  function drawStars(x, y, rating, align = 'left') {
    ctx.font = `900 20px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < rating ? '#ffd21f' : 'rgba(255,255,255,0.22)';
      const sx = align === 'left' ? x + i * 22 : x - (4 - i) * 22;
      ctx.fillText('★', sx, y);
    }
  }

  function drawFlag(flag, x, y, w, h) {
    if (!flag) return;
    const bands = (colors, dir) => {
      const n = colors.length;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = colors[i];
        if (dir === 'v') ctx.fillRect(x + (w * i) / n, y, w / n + 0.5, h);
        else ctx.fillRect(x, y + (h * i) / n, w, h / n + 0.5);
      }
    };
    const cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    rr(ctx, x, y, w, h, 3);
    ctx.clip();
    switch (flag.type) {
      case 'brazil':
        ctx.fillStyle = '#009c3b';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#ffdf00';
        poly(ctx, [cx, y + h * 0.12, x + w * 0.9, cy, cx, y + h * 0.88, x + w * 0.1, cy]);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#002776';
        circle(ctx, cx, cy, Math.min(w, h) * 0.22);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, h * 0.05);
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(w, h) * 0.15, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'sun':
        bands(['#74acdf', '#ffffff', '#74acdf'], 'h');
        ctx.fillStyle = '#f6b40e';
        circle(ctx, cx, cy, Math.min(w, h) * 0.17);
        break;
      case 'cross':
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#c8102e';
        {
          const t = Math.max(3, w * 0.16);
          ctx.fillRect(cx - t / 2, y, t, h);
          ctx.fillRect(x, cy - t / 2, w, t);
        }
        break;
      case 'portugal':
        ctx.fillStyle = '#006847';
        ctx.fillRect(x, y, w * 0.4, h);
        ctx.fillStyle = '#c8102e';
        ctx.fillRect(x + w * 0.4, y, w * 0.6, h);
        ctx.fillStyle = '#ffd21f';
        circle(ctx, x + w * 0.4, cy, Math.min(w, h) * 0.24);
        ctx.fillStyle = '#c8102e';
        circle(ctx, x + w * 0.4, cy, Math.min(w, h) * 0.12);
        break;
      default:
        bands(flag.colors || ['#ffffff'], flag.type === 'v' ? 'v' : 'h');
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1.5;
    rr(ctx, x, y, w, h, 3);
    ctx.stroke();
  }

  function drawTeamCard(t, x, y, w, h, selected) {
    const hover = hit({ x, y, w, h }, mouse);
    ctx.fillStyle = selected ? 'rgba(255,122,18,0.22)' : hover ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.45)';
    rr(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ff7a12' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = selected ? 4 : 2;
    rr(ctx, x, y, w, h, 14);
    ctx.stroke();
    // mini jersey
    const jx = x + 14, jy = y + 24, jw = 56, jh = 88;
    ctx.fillStyle = t.shirt;
    rr(ctx, jx, jy, jw, jh, 9);
    ctx.fill();
    ctx.save();
    rr(ctx, jx, jy, jw, jh, 9);
    ctx.clip();
    ctx.strokeStyle = t.sash;
    ctx.lineWidth = 13;
    stroke(ctx, [jx - 6, jy + jh + 6, jx + jw + 6, jy - 6]);
    ctx.restore();
    ctx.fillStyle = t.number;
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('10', jx + jw / 2, jy + jh / 2 + 2);
    // flag badge
    drawFlag(t.flag, x + w - 60, y + 8, 46, 22);
    // name + rating
    textOutlined(t.name, x + 84, y + 42, `900 22px ${FONT}`, '#fff', 4, 'left', w - 150);
    drawStars(x + 84, y + 74, t.rating);
    textOutlined(`RATING ${t.rating}/5`, x + 84, y + 104, `800 14px ${FONT}`, 'rgba(255,255,255,0.75)', 3, 'left');
  }

  function drawVsPanel(cx, y) {
    const w = 860, h = 96, x = cx - w / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 16);
    ctx.stroke();
    const side = (t, isLeft) => {
      const tx = isLeft ? x + 30 : x + w - 30;
      const align = isLeft ? 'left' : 'right';
      textOutlined(isLeft ? 'YOU' : 'OPPONENT · AUTO-PICKED', tx, y + 22, `900 14px ${FONT}`, isLeft ? '#ff7a12' : '#ff5a4a', 3, align);
      textOutlined(t.name, tx, y + 50, `900 26px ${FONT}`, '#fff', 4, align);
      drawFlag(t.flag, isLeft ? x + 30 : x + w - 74, y + 64, 44, 26);
      drawStars(isLeft ? x + 84 : x + w - 84, y + 77, t.rating, isLeft ? 'left' : 'right');
    };
    side(state.team, true);
    textOutlined('VS', cx, y + h / 2, `italic 900 44px ${FONT}`, '#ffd21f', 8);
    side(state.opponent, false);
  }

  function drawMenu() {
    textOutlined('PENALTY SHOOTOUT', 640, 60, `italic 900 62px ${FONT}`, '#ffd21f', 12);
    textOutlined(`LEVEL ${state.level}   ·   POINTS ${state.points}   ·   WIN TO LEVEL UP`, 640, 114, `800 22px ${FONT}`, '#9ccf3c', 4);
    textOutlined('CHOOSE YOUR NATION', 640, 150, `900 24px ${FONT}`, '#fff', 5);
    uiButtons = [];
    const cw = 290, ch = 138, gap = 14, cols = 4;
    const x0 = (W - (cols * cw + (cols - 1) * gap)) / 2, y0 = 168;
    TEAMS.forEach((t, i) => {
      const x = x0 + (i % cols) * (cw + gap);
      const y = y0 + Math.floor(i / cols) * (ch + gap);
      drawTeamCard(t, x, y, cw, ch, state.team === t);
      uiButtons.push({ x, y, w: cw, h: ch, action: () => selectTeam(i) });
    });
    const vy = y0 + 2 * (ch + gap) + 8;
    drawVsPanel(640, vy);
    const bw = 320, bh = 62, bx = 640 - bw / 2, by = vy + 108;
    const hover = hitPad({ x: bx, y: by, w: bw, h: bh }, mouse, isTouch ? 8 : 0);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    rr(ctx, bx, by + 5, bw, bh, 29);
    ctx.fill();
    ctx.fillStyle = hover ? '#ffa04a' : '#ff7a12';
    rr(ctx, bx, by, bw, bh, 29);
    ctx.fill();
    textOutlined('START MATCH', bx + bw / 2, by + bh / 2 + 1, `900 30px ${FONT}`, '#fff', 4);
    uiButtons.push({ x: bx, y: by, w: bw, h: bh, action: newGame });
    if (isTouch) {
      textOutlined('DRAG TO AIM  ·  RELEASE TO SHOOT  ·  TAP TO DIVE', 640, 676, `800 20px ${FONT}`, 'rgba(255,255,255,0.92)', 4);
      textOutlined('WIN MATCHES TO LEVEL UP — STRONGER NATIONS AWAIT', 640, 706, `800 18px ${FONT}`, 'rgba(255,255,255,0.8)', 4);
    } else {
      textOutlined('AIM & HOLD to power up  ·  RELEASE inside the white box to shoot  ·  DIVE to keep', 640, 672, `800 16px ${FONT}`, 'rgba(255,255,255,0.9)', 4);
      textOutlined('Opponent scales with your level — higher levels face stronger, sharper keepers and strikers', 640, 700, `800 16px ${FONT}`, 'rgba(255,255,255,0.8)', 4);
    }
  }

  function drawOverlay(title, lines, buttons, titleColor = '#ffd21f') {
    const top = 360 - (lines.length * 34 + 200) / 2;
    textOutlined(title, 640, top + 40, `italic 900 76px ${FONT}`, titleColor, 12);
    lines.forEach((l, i) => {
      const [text, color = '#fff', size = 22] = Array.isArray(l) ? l : [l];
      textOutlined(text, 640, top + 112 + i * 34, `800 ${size}px ${FONT}`, color, 4);
    });
    uiButtons = [];
    const bw = 230, bh = 62, gap = 24;
    const total = buttons.length * bw + (buttons.length - 1) * gap;
    buttons.forEach((b, i) => {
      const x = 640 - total / 2 + i * (bw + gap), y = top + 130 + lines.length * 34;
      const hover = hitPad({ x, y, w: bw, h: bh }, mouse, isTouch ? 6 : 0);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      rr(ctx, x, y + 5, bw, bh, 31);
      ctx.fill();
      ctx.fillStyle = hover ? '#ffa04a' : '#ff7a12';
      rr(ctx, x, y, bw, bh, 31);
      ctx.fill();
      textOutlined(b.label, x + bw / 2, y + bh / 2 + 1, `900 ${b.label.length > 9 ? 21 : 28}px ${FONT}`, '#fff', 4);
      uiButtons.push({ x, y, w: bw, h: bh, action: b.action });
    });
  }

  function render() {
    const { w: vw, h: vh, s, ox, oy, dpr } = view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    const bounce = state.celebrate > 0 ? Math.abs(Math.sin(state.time * 14)) * 5 : 0;
    const ww = W * s, wh = H * s;
    const aw = crowdArt.width;

    // Fill letterbox bands with stretched edge slices so phones get a full-bleed pitch.
    if (ox > 0.5) {
      const cy = oy + (-10 - bounce) * s, chh = 175 * s;
      ctx.drawImage(crowdArt, 0, 0, 2, crowdArt.height, 0, cy, ox + 1, chh);
      ctx.drawImage(crowdArt, aw - 2, 0, 2, crowdArt.height, ox + ww - 1, cy, ox + 1, chh);
      ctx.drawImage(fieldArt, 0, 0, 2, fieldArt.height, 0, oy, ox + 1, wh);
      ctx.drawImage(fieldArt, aw - 2, 0, 2, fieldArt.height, ox + ww - 1, oy, ox + 1, wh);
    }
    if (oy > 0.5) {
      ctx.fillStyle = '#1b3324';
      ctx.fillRect(0, 0, vw, oy + 1);
      const pg = ctx.createLinearGradient(0, oy + wh, 0, vh);
      pg.addColorStop(0, '#449f2e');
      pg.addColorStop(1, '#3a8c27');
      ctx.fillStyle = pg;
      ctx.fillRect(0, oy + wh - 1, vw, oy + 1);
    }

    // World at its native 16:9 geometry.
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(s, s);
    ctx.drawImage(crowdArt, 0, -10 - bounce, W, 175);
    ctx.drawImage(fieldArt, 0, 0, W, H);
    ctx.drawImage(netArt, 0, 0, W, H);
    if (ball.inNet) drawBall();
    drawKeeper();
    drawPosts();
    if (!ball.inNet) drawBall();
    drawDiveCursor();
    drawShooter();
    drawAim();
    drawHUD();
    ctx.restore();

    // Full-screen shade under menu / result / pause panels.
    const overlay = state.phase === 'menu' || state.phase === 'over' || state.paused;
    if (overlay) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = state.phase === 'menu' ? 'rgba(4,18,9,0.78)' : 'rgba(4,18,9,0.72)';
      ctx.fillRect(0, 0, vw, vh);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(s, s);
    }

    uiButtons = [];
    if (state.phase === 'menu') {
      drawMenu();
    } else if (state.phase === 'over') {
      const p = sum(state.shots.player), c = sum(state.shots.cpu);
      const won = state.winner === 'player';
      const vs = state.resultVs || state.opponent;
      if (won) {
        drawOverlay('LEVEL CLEARED!', [
          [`YOU ${p} – ${c} ${vs ? vs.tag : ''}`, '#fff', 34],
          [`LEVEL ${state.level} UNLOCKED`, '#ffd21f', 30],
          [`NEXT OPPONENT: ${state.opponent.name} ${'★'.repeat(state.opponent.rating)}`, '#ff9a2e', 22],
          [`POINTS: ${state.points}`, '#9ccf3c', 22],
        ], [
          { label: 'NEXT MATCH', action: newGame },
          { label: 'CHANGE TEAM', action: toMenu },
        ], '#7ee04a');
      } else {
        drawOverlay('YOU LOSE', [
          [`YOU ${p} – ${c} ${vs ? vs.tag : ''}`, '#fff', 34],
          [`STUCK ON LEVEL ${state.level} — TRY AGAIN`, '#ffd21f', 24],
          [`POINTS: ${state.points}`, '#9ccf3c', 22],
        ], [
          { label: 'RETRY', action: newGame },
          { label: 'CHANGE TEAM', action: toMenu },
        ], '#ff5a4a');
      }
    } else if (state.paused) {
      drawOverlay('PAUSED', [
        [`YOU ${sum(state.shots.player)} – ${sum(state.shots.cpu)} ${state.opponent ? state.opponent.tag : 'CPU'}`, '#fff', 24],
        [`LEVEL ${state.level}`, '#ffd21f', 22],
      ], [
        { label: 'RESUME', action: () => (state.paused = false) },
        { label: 'RESTART', action: newGame },
        { label: 'CHANGE TEAM', action: () => { state.paused = false; toMenu(); } },
      ], '#fff');
    }
    if (overlay) ctx.restore();
  }

  // ───────────────────────── Input ─────────────────────────
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    const vx = ((e.clientX - r.left) * view.w) / r.width;
    const vy = ((e.clientY - r.top) * view.h) / r.height;
    return { x: (vx - view.ox) / view.s, y: (vy - view.oy) / view.s };
  }
  const overlayActive = () => state.phase === 'menu' || state.phase === 'over' || state.paused;
  const inGame = () => !['menu', 'over'].includes(state.phase);

  // Portrait phones get a rotate prompt; pause so no shot is lost while turning.
  const portraitMq = window.matchMedia('(orientation: portrait)');
  const coarseMq = window.matchMedia('(pointer: coarse)');
  function rotateBlocked() {
    return isTouch && portraitMq.matches && (coarseMq.matches || view.w <= 600);
  }

  // Force landscape on mobile like a native game: fullscreen + Screen Orientation
  // lock. Browsers require a user gesture, so this fires on the first tap.
  const canForceLandscape = isTouch && coarseMq.matches && (() => {
    try {
      return !!(document.documentElement.requestFullscreen && screen.orientation && screen.orientation.lock);
    } catch (_) {
      return false;
    }
  })();
  try { document.body.classList.toggle('can-lock', canForceLandscape); } catch (_) { /* no-op */ }
  if (canForceLandscape) {
    const t = document.getElementById('rotateTitle');
    const s = document.getElementById('rotateSub');
    if (t) t.textContent = 'Tap to play';
    if (s) s.textContent = 'The game switches to landscape automatically.';
  }

  let immersiveOn = false;
  let immersiveTries = 0;
  let immersiveOptOut = false;
  function lockLandscape() {
    try {
      if (!screen.orientation || !screen.orientation.lock) return;
      const p = screen.orientation.lock('landscape');
      if (p && p.catch) p.catch(() => { /* not supported here */ });
    } catch (_) { /* not supported here */ }
  }
  function enterImmersive() {
    if (!canForceLandscape) return;
    const blocked = rotateBlocked();
    // In landscape, only auto-enter once — don't fight a user who left fullscreen.
    if (!blocked && (immersiveOn || immersiveOptOut)) return;
    if (immersiveTries >= 3) return;
    immersiveTries++;
    const el = document.documentElement;
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        immersiveOn = true;
        lockLandscape();
        return;
      }
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) {
        immersiveOn = true;
        lockLandscape();
        return;
      }
      const p = el.requestFullscreen
        ? el.requestFullscreen({ navigationUI: 'hide' })
        : el.webkitRequestFullscreen();
      if (p && p.then) {
        p.then(() => {
          immersiveOn = true;
          immersiveOptOut = false;
          lockLandscape();
          setTimeout(resize, 200);
        }).catch(() => { /* blocked — keep the rotate prompt */ });
      } else {
        immersiveOn = true;
        immersiveOptOut = false;
        lockLandscape();
      }
    } catch (_) { /* no-op */ }
  }
  function onFullscreenChange() {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      immersiveOn = true;
      immersiveOptOut = false;
      immersiveTries = 0;
      lockLandscape();
    } else {
      immersiveOn = false;
      if (rotateBlocked()) {
        immersiveTries = 0;
        immersiveOptOut = false;
      } else {
        immersiveOptOut = true;
      }
    }
    setTimeout(resize, 200);
  }
  document.addEventListener('fullscreenchange', onFullscreenChange);
  document.addEventListener('webkitfullscreenchange', onFullscreenChange);
  window.addEventListener('pointerdown', enterImmersive, { passive: true });
  window.addEventListener('click', enterImmersive);

  function syncOrientation() {
    if (rotateBlocked()) {
      if (inGame() && !state.paused) { state.paused = true; state.orientationPaused = true; }
    } else if (state.orientationPaused) {
      state.orientationPaused = false;
      if (inGame()) state.paused = false;
    }
    resize();
  }
  try {
    portraitMq.addEventListener('change', syncOrientation);
    coarseMq.addEventListener('change', syncOrientation);
  } catch (_) {
    try { portraitMq.addListener(syncOrientation); } catch (__) { /* old browsers */ }
  }
  window.addEventListener('orientationchange', () => setTimeout(syncOrientation, 150));
  syncOrientation();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && inGame() && !state.paused) state.paused = true;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('dblclick', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    if (e.cancelable) e.preventDefault();
    Sound.init();
    const p = toLogical(e);
    Object.assign(mouse, p);
    pointerDown = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    const pad = isTouch ? 10 : 0;
    if (hitPad(MENU_BTN, p, pad)) { if (inGame()) state.paused = !state.paused; return; }
    if (hitPad(SOUND_BTN, p, pad)) { Sound.toggle(); return; }
    if (overlayActive()) {
      const b = uiButtons.find((b) => hitPad(b, p, isTouch ? 6 : 0));
      if (b) { vibrate(8); b.action(); }
      return;
    }
    if (state.turn === 'shoot' && state.phase === 'aim') {
      if (e.pointerType !== 'mouse') setAim(p);
      beginPower();
    } else if (state.turn === 'keep') {
      playerDive(clampDive(p));
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = toLogical(e);
    Object.assign(mouse, p);
    if (state.paused) return;
    if (state.turn === 'shoot' && (state.phase === 'aim' || state.phase === 'power') && (e.pointerType === 'mouse' || pointerDown)) setAim(p);
  });

  const endPointer = () => {
    pointerDown = false;
    if (!state.paused && state.phase === 'power') releaseShot();
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    Sound.init();
    const repeat = e.repeat;
    keys.add(e.code);
    if ((e.code === 'Escape' || e.code === 'KeyP') && inGame()) { state.paused = !state.paused; return; }
    if (e.code === 'KeyM') { Sound.toggle(); return; }
    if (overlayActive()) {
      if ((e.code === 'Space' || e.code === 'Enter') && !repeat) {
        if (state.phase === 'menu') newGame();
        else if (uiButtons[0]) uiButtons[0].action();
      }
      return;
    }
    if (repeat) return;
    if (state.turn === 'shoot') {
      if (e.code === 'Space' || e.code === 'Enter') beginPower();
    } else {
      const cx = GOAL.cx;
      const vy = keys.has('ArrowUp') || keys.has('KeyW') ? 80 : keys.has('ArrowDown') || keys.has('KeyS') ? 268 : 180;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') playerDive({ x: cx - 300, y: vy });
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') playerDive({ x: cx + 300, y: vy });
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') playerDive({ x: cx, y: 70 });
      else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Space') playerDive({ x: cx, y: 250 });
    }
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if ((e.code === 'Space' || e.code === 'Enter') && state.phase === 'power' && !state.paused) releaseShot();
  });

  window.addEventListener('blur', () => {
    keys.clear();
    if (inGame()) state.paused = true;
  });

  // ───────────────────────── Loop ─────────────────────────
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // debug hook for testing in the console
  window.__penalty = { state, keeper, ball, newGame, toMenu, selectTeam, pickOpponent, TEAMS };
})();
