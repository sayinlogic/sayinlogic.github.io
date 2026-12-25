'use strict';
(() => {
/* ------------------------------------------------------------------
   CYBERSPINE
   Tek oyunculu hayatta kalma arenası + aynı klavyede iki kişilik mod.
   ------------------------------------------------------------------ */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const siteLanding = document.getElementById('siteLanding');
const gameView = document.getElementById('gameView');
const joyPads = Array.from(document.querySelectorAll('.joy'));
const padDashes = Array.from(document.querySelectorAll('.tc-dash'));
const menu = document.getElementById('menu');
const gameOver = document.getElementById('gameOver');
const nameInput = document.getElementById('playerName');
const p2Input = document.getElementById('player2Name');
const bestEl = document.getElementById('bestScore');
const finalScoreEl = document.getElementById('finalScore');
const newRecordEl = document.getElementById('newRecord');
const duelResultEl = document.getElementById('duelResult');
const duelNoteEl = document.getElementById('duelNote');
const toastEl = document.getElementById('toast');
const bgMusic = document.getElementById('bgMusic');
const fullscreenButton = document.getElementById('fullscreenButton');
const ovoView = document.getElementById('ovoView');
const ovoFrame = document.getElementById('ovoFrame');
const ovoExternal = document.getElementById('ovoExternal');
const ovoFullscreenButton = document.getElementById('ovoFullscreen');
const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
const p2Field = document.getElementById('p2Field');
const modeHint = document.getElementById('modeHint');
const toggleBotsButton = document.getElementById('toggleBots');
const toggleLasersButton = document.getElementById('toggleLasers');
const toggleBossesButton = document.getElementById('toggleBosses');
const cheatDock = document.getElementById('cheatDock');
const cheatToggle = document.getElementById('cheatToggle');
const cheatPanel = document.getElementById('cheatPanel');
const cheatInput = document.getElementById('cheatInput');
const cheatApply = document.getElementById('cheatApply');
const cheatHint = document.getElementById('cheatHint');
const soundToggle = document.getElementById('soundToggle');
const pauseOverlay = document.getElementById('pauseOverlay');
const pauseBtn = document.getElementById('pauseBtn');
const resumeBtn = document.getElementById('resumeBtn');
const pauseRestartBtn = document.getElementById('pauseRestartBtn');
const pauseMenuBtn = document.getElementById('pauseMenuBtn');
const backToSitePause = document.getElementById('backToSitePause');
const achievementsBar = document.getElementById('achievementsBar');

/* ---------------------------- matematik ---------------------------- */

const TAU = Math.PI * 2;
const rand = (a, b) => Math.random() * (b - a) + a;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const V = (x = 0, y = 0) => ({ x, y });
const add = (a, b) => V(a.x + b.x, a.y + b.y);
const sub = (a, b) => V(a.x - b.x, a.y - b.y);
const mul = (a, s) => V(a.x * s, a.y * s);
const len = a => Math.hypot(a.x, a.y);
const norm = a => { const l = len(a); return l ? mul(a, 1 / l) : V(1, 0); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;
const lerpV = (a, b, t) => V(lerp(a.x, b.x, t), lerp(a.y, b.y, t));

function rotate(v, deg) {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return V(v.x * c - v.y * s, v.x * s + v.y * c);
}

function withAlpha(hex, alpha) {
  const raw = String(hex).replace('#', '');
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const themes = [
  { name: 'Siber Neon', head: '#00ffaa', body: '#00b4d8', border: '#00f0ff', bg: '#0a0f1a', grid: '#14233c' },
  { name: 'Toprak Kahvesi', head: '#e6be8c', body: '#a06432', border: '#d28c50', bg: '#1c120c', grid: '#37261c' },
  { name: 'Pembe Sakura', head: '#fff5fb', body: '#ff69b4', border: '#ffb6c1', bg: '#190c14', grid: '#321928' },
  { name: 'Neon Matrix', head: '#32ff32', body: '#00c850', border: '#00ff64', bg: '#05140a', grid: '#0f2814' },
  { name: 'Alev Kırmızı', head: '#ffc800', body: '#ff3c00', border: '#ff6400', bg: '#190a0a', grid: '#321414' },
  { name: 'Gece Moru', head: '#f064ff', body: '#a020f0', border: '#c850ff', bg: '#120a1a', grid: '#231432' }
];

const IS_TOUCH_DEVICE = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || matchMedia('(pointer: coarse)').matches;
const isMobileLayout = () => IS_TOUCH_DEVICE || W <= 760;

/* ----------------------------- durum ------------------------------ */

let W = innerWidth, H = innerHeight, dpr = 1, worldScale = 1, playerSpacing = 18;
// Görsel ölçek tek yerden yönetilir; tek kişilik ve 2 kişilik mod birebir aynı
// değerleri kullanır. Arena iki modda da ekranın tamamına sabitlendiği için
// kamera kaymaz, yakınlaşmaz; bütün arena her zaman kadrajdadır.
const ENTITY = .6, ENTITY_MOBILE = .44;
let entityScale = ENTITY;
let themeIndex = 0, theme = themes[0], state = 'menu', mode = 'solo';
// Menüdeki arena kuralları: botlar, lazerler ve bosslar iki modda da kapatılabilir.
let botsOff = false, lasersOff = false, bossesOff = false;
// Öğretici tur: adım durumu ve bitiş bayrağı (bkz. "öğretici tur" bölümü).
let tutorial = false, tutStep = 0, tutStart = null;
let tutProgress = { dash: false, food: 0, power: false, combo: 0 };
// Hangi adımlar gerçekten tamamlandı? "ADIMI GEÇ"/"TÜMÜNÜ ATLA" ile geçilen
// adımlar burada false kalır; özet kartı yanlışlıkla "beş adım bitti" demez.
let tutDone = [];
let playerName = 'Oyuncu', player2Name = 'Oyuncu 2';
let score = 0;
let highScore = Number(localStorage.getItem('cyberspineHighScore') || 0);
let highName = localStorage.getItem('cyberspineHighName') || '';

let players = [], bots = [], boss = null, foods = [], mines = [], shockMines = [], powerups = [], lasers = [], particles = [], effects = [];
let frame = 0, arenaStage = 0, arenaRect = { x: 20, y: 20, w: W - 40, h: H - 40 };
let outsideFrames = 0, nextBossScore = 150, bossLevel = 0;
let empTimer = 0, slowTimer = 0, pickupText = '', pickupTimer = 0, combo = 0, comboTimer = 0, comboBest = 0;
let paused = false;
let immortal = false, tenfold = false, cheatBuffer = '';
// Hile kullanılan tur ayrı işaretlenir; skoru rekor sayılmaz.
let cheatUsed = false;
let mouse = V(W / 2, H / 2);
let keys = {};
// Dokunmatik kontroller: her oyuncunun kendi analog joystick'i var.
// Çubuk merkezden ne kadar uzaksa yön o kadar net, hız o kadar yüksektir.
let joyState = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
const JOY_DEAD = .18;

// Tek klavye tablosu: hareket ve DASH aynı yerden okunur, tuşlar birbirine karışmaz.
// Klavye olayları e.code ile saklanır; bu yüzden burada da fiziksel tuş kodları var.
// 2 kişilik modda P1 WASD, P2 HJKL; ok tuşları da P2'yi hareket ettirir.
const KEYMAP = {
  solo: [{
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
    left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    dash: ['Space', 'ShiftLeft', 'ShiftRight']
  }],
  duo: [
    { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], dash: ['Space'] },
    { up: ['KeyK', 'ArrowUp'], down: ['KeyJ', 'ArrowDown'], left: ['KeyH', 'ArrowLeft'], right: ['KeyL', 'ArrowRight'], dash: ['ShiftLeft', 'ShiftRight'] }
  ]
};

function keyBindings(index) {
  return (mode === 'duo' ? KEYMAP.duo : KEYMAP.solo)[index];
}

function isDown(codes) {
  return codes.some(code => keys[code]);
}

function clearPads() {
  joyState = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  joyPads.forEach(pad => {
    const knob = pad.querySelector('.joy-knob');
    if (knob) knob.style.transform = '';
    pad.classList.remove('is-held');
  });
}
let toastTimer = 0, audioCtx = null, shake = 0, flash = 0;
let muted = localStorage.getItem('cyberspineMuted') === '1';
let mobileStartPending = false, mobileFullscreenPending = false;

const MAX_PARTICLES = IS_TOUCH_DEVICE ? 260 : 760;
const MAX_EFFECTS = IS_TOUCH_DEVICE ? 110 : 260;

// Elenme nedeni oyuncuya açıkça söylenir.
const DEATH_LABELS = {
  arena: 'ARENA DIŞINA ÇIKTI',
  border: 'ARENA SINIRINA ÇARPTI',
  mine: 'MAYINA ÇARPTI',
  bot: 'BOTLARA ÇARPTI',
  laser: 'LAZERE YAKALANDI',
  boss: 'BOSS\'A ÇARPTI',
  player: 'RAKİBE ÇARPTI'
};

/* ------------------------- ölçek / görünüm ------------------------ */

function resize() {
  const box = gameView.getBoundingClientRect();
  W = Math.max(320, Math.round(box.width || document.documentElement.clientWidth || innerWidth));
  H = Math.max(240, Math.round(box.height || document.documentElement.clientHeight || innerHeight));
  // Mobilde ölçeği genişliğe değil kısa kenara bağla; yatay telefonda oyun alanı sıkışmasın.
  // Ölçek ekranın kısa kenarına bağlıdır. Arena artık iki modda da tam ekran
  // olduğu için telefonda hızlar da küçülür; oyun kaçmıyor, sıkışmıyor.
  worldScale = isMobileLayout() ? clamp(Math.min(W, H) / 620, .52, .74) : 1;
  entityScale = isMobileLayout() ? ENTITY_MOBILE : ENTITY;
  playerSpacing = 13 * worldScale * (isMobileLayout() ? .8 : 1);
  dpr = Math.min(devicePixelRatio || 1, IS_TOUCH_DEVICE ? 1.5 : 2);
  canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (state === 'menu') mouse = V(W / 2, H / 2);
  syncDevicePresentation();
}

function syncDevicePresentation() {
  const active = !gameView.classList.contains('hidden');
  const portrait = active && IS_TOUCH_DEVICE && W < H;
  gameView.classList.toggle('needs-landscape', portrait);
  if (portrait) { keys = {}; clearPads(); }
  if (fullscreenButton) {
    const canFullscreen = typeof gameView.requestFullscreen === 'function';
    fullscreenButton.classList.toggle('hidden', !active || !IS_TOUCH_DEVICE || !canFullscreen || !!document.fullscreenElement);
  }
}

addEventListener('resize', resize);
addEventListener('orientationchange', resize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
document.addEventListener('fullscreenchange', resize);
resize();

/* ---------------------------- ses / UI ---------------------------- */

function sound(freq = 440, duration = .08, type = 'square', endFreq = null, volume = .065) {
  if (muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), audioCtx.currentTime + duration);
    g.gain.setValueAtTime(volume, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + duration);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + duration);
  } catch (error) { /* ses desteklenmiyorsa oyun sessiz devam eder */ }
}

// Tek ses düğmesi: hem efektleri hem arka plan müziğini kapatır.
// Tercih localStorage'da tutulur; sayfa yeniden açıldığında korunur.
function syncSound() {
  if (soundToggle) {
    soundToggle.textContent = muted ? 'SESSİZ' : 'SES';
    soundToggle.classList.toggle('is-muted', muted);
    soundToggle.setAttribute('aria-pressed', muted ? 'true' : 'false');
    const label = muted ? 'Sesi aç' : 'Sesi kapat';
    soundToggle.setAttribute('aria-label', label);
    soundToggle.title = label;
  }
  if (!bgMusic) return;
  bgMusic.muted = muted;
  if (muted) { bgMusic.pause(); return; }
  // Sesi geri açmak, açık oyunda müziği kaldığı yerden sürdürür.
  if (!gameView.classList.contains('hidden')) {
    const playResult = bgMusic.play();
    if (playResult && typeof playResult.catch === 'function') playResult.catch(() => {});
  }
}
syncSound();
if (soundToggle) soundToggle.addEventListener('click', () => {
  muted = !muted;
  localStorage.setItem('cyberspineMuted', muted ? '1' : '0');
  syncSound();
  if (!muted) sound(620, .08, 'sine', 900, .05);
});

function eatSound(comboCount = 1) {
  const base = 620 + Math.min(comboCount, 6) * 40;
  sound(base, .12, 'sine', base * 1.7, .11);
  sound(920, .075, 'triangle', 1380, .045);
}

function toast(text) {
  toastEl.textContent = text;
  toastEl.style.opacity = '1';
  toastTimer = 110;
}

function bestText() {
  bestEl.textContent = `EN YÜKSEK SKOR: ${highScore ? `${highName || 'Oyuncu'}, ${highScore}` : 'Henüz kayıt yok'}`;
}
bestText();

/* Son beş tek oyunculu tur tarayıcıda saklanır; site sayfasındaki tabloya yazılır. */
const RUNS_KEY = 'cyberspineRuns';
function loadRuns() {
  try {
    const data = JSON.parse(localStorage.getItem(RUNS_KEY) || '[]');
    return Array.isArray(data) ? data.slice(0, 5) : [];
  } catch (error) { return []; }
}
function saveRun(name, score, cheat) {
  const runs = [{ name, score, cheat: !!cheat, at: Date.now() }, ...loadRuns()].slice(0, 5);
  try { localStorage.setItem(RUNS_KEY, JSON.stringify(runs)); } catch (error) { /* depolama kapalıysa sessiz geç */ }
  renderRuns();
}
function renderRuns() {
  const list = document.getElementById('runsList');
  if (!list) return;
  list.textContent = '';
  const runs = loadRuns();
  if (!runs.length) {
    const empty = document.createElement('li');
    empty.className = 'runs-empty';
    empty.textContent = 'Henüz kayıt yok; ilk turunu oyna';
    list.append(empty);
    return;
  }
  runs.forEach((run, index) => {
    const row = document.createElement('li');
    row.className = 'run-row';
    const rank = document.createElement('span');
    rank.className = 'run-rank';
    rank.textContent = String(index + 1);
    const player = document.createElement('span');
    player.className = 'run-name';
    player.textContent = run.name || 'Oyuncu';
    const points = document.createElement('span');
    points.className = 'run-score';
    points.textContent = String(run.score ?? 0);
    const date = document.createElement('span');
    date.className = 'run-date';
    date.textContent = new Date(run.at || Date.now()).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + (run.cheat ? ' (hileli)' : '');
    row.append(rank, player, points, date);
    list.append(row);
  });
}
renderRuns();

/* --------------------------- yardımcılar -------------------------- */

function pointInArena(p, margin = 0) {
  return p.x >= arenaRect.x + margin && p.x <= arenaRect.x + arenaRect.w - margin &&
    p.y >= arenaRect.y + margin && p.y <= arenaRect.y + arenaRect.h - margin;
}

function randomArenaPoint(m = 48) {
  return V(
    rand(arenaRect.x + m, Math.max(arenaRect.x + m, arenaRect.x + arenaRect.w - m)),
    rand(arenaRect.y + m, Math.max(arenaRect.y + m, arenaRect.y + arenaRect.h - m))
  );
}

function initialArenaRect() {
  // Arena iki modda da ekranın tamamına sabitlenir: bütün alan her zaman
  // kadrajda, kamera ne kayar ne yakınlaşır.
  return { x: 20, y: 20, w: W - 40, h: H - 40 };
}

function makeSpine(pos, count = 20, spacing = 18) {
  return Array.from({ length: count }, (_, i) => V(pos.x, pos.y + i * spacing));
}

function followSpine(spine, spacing) {
  for (let i = 1; i < spine.length; i++) {
    const d = sub(spine[i - 1], spine[i]);
    spine[i] = sub(spine[i - 1], mul(norm(d), spacing));
  }
}

function spawnParticle(pos, color, count = 1) {
  for (let i = 0; i < count; i++) {
    particles.push({
      p: { x: pos.x, y: pos.y },
      v: V(rand(-2.2, 2.2), rand(-2.2, 2.2)),
      life: rand(16, 32), max: 32,
      r: rand(2, 4), color
    });
  }
}

function ring(pos, color, text = '', radius = 80) {
  effects.push({ p: { x: pos.x, y: pos.y }, color, text, radius, life: 30, max: 30 });
}

function newFood() {
  const p = randomArenaPoint();
  return { x: p.x, y: p.y, ph: rand(0, TAU) };
}

function newMine() {
  const p = randomArenaPoint();
  return { x: p.x, y: p.y, ph: rand(0, TAU) };
}

// Boss turuna özel şok mayını: oyuncuya zarar vermez, boss'u üzerine
// çarptırmak boss'un canını götürür. Boss'un hemen dibinde doğmasın.
const SHOCK_PER_BOSS = 2;
function newShockMine(away) {
  let p = randomArenaPoint(64);
  for (let i = 0; i < 24 && away && dist(p, away) < 190 * worldScale; i++) p = randomArenaPoint(64);
  return { x: p.x, y: p.y, ph: rand(0, TAU), hit: 0 };
}

function foodNear(pos) {
  return {
    x: clamp(pos.x + rand(-60, 60), arenaRect.x + 24, arenaRect.x + arenaRect.w - 24),
    y: clamp(pos.y + rand(-60, 60), arenaRect.y + 24, arenaRect.y + arenaRect.h - 24),
    ph: rand(0, TAU)
  };
}

/* ---------------------------- varlıklar --------------------------- */

function makePlayer(index, pos, name, headColor, bodyColor) {
  const spine = makeSpine(pos, 20, playerSpacing);
  return {
    index, name, headColor, bodyColor, spine,
    legs: [
      { side: -1, idx: 3, foot: { ...spine[3] } },
      { side: 1, idx: 3, foot: { ...spine[3] } },
      { side: -1, idx: 13, foot: { ...spine[13] } },
      { side: 1, idx: 13, foot: { ...spine[13] } }
    ],
    alive: true, deadAt: 0, deathCause: '', grace: 150, dir: V(0, -1),
    score: 0, combo: 0, comboTimer: 0, comboBest: 0,
    dashTimer: 0, dashCooldown: 0, speedTimer: 0, shieldTimer: 0, magnetTimer: 0,
    outsideFrames: 0
  };
}

function makeBot(id, x, y) {
  const colors = [['#ff3c5a', '#c82846'], ['#ffa500', '#cc7700'], ['#8a2be2', '#6414b4']][id - 1];
  const spacing = 10.5 * worldScale * (isMobileLayout() ? .8 : 1);
  const spine = makeSpine(V(x, y), 14, spacing);
  return {
    id, spine, alive: true, score: 0, speed: 12 * worldScale,
    respawn: 0, delay: 180, dir: V(0, -1), aiTimer: 0, aiDirection: V(0, -1),
    legs: [2, 8].flatMap(idx => [-1, 1].map(side => ({ side, idx, foot: { ...spine[idx] } }))),
    headColor: colors[0], bodyColor: colors[1], targetIndex: (id - 1) % 3
  };
}

// Boss'un doğacağı nokta oyunculardan uzağa seçilir. Önceden en yakın
// oyuncunun tam üstüne doğuyordu; 2 kişilik modda boss gelir gelmez P1/P2
// anında çarpıp eleniyordu. Şimdi aday noktalar arasından gövdesi
// oyunculardan en uzak olanı seçilir.
function bossSpawnPoint() {
  const margin = 60 * worldScale;
  const candidates = [
    V(arenaRect.x + arenaRect.w * .5, arenaRect.y + arenaRect.h * .14),
    V(arenaRect.x + arenaRect.w * .2, arenaRect.y + arenaRect.h * .16),
    V(arenaRect.x + arenaRect.w * .8, arenaRect.y + arenaRect.h * .16),
    V(arenaRect.x + arenaRect.w * .5, arenaRect.y + arenaRect.h * .4),
    V(arenaRect.x + arenaRect.w * .18, arenaRect.y + arenaRect.h * .58),
    V(arenaRect.x + arenaRect.w * .82, arenaRect.y + arenaRect.h * .58)
  ];
  let best = null, bestClearance = -1;
  for (const raw of candidates) {
    const point = V(
      clamp(raw.x, arenaRect.x + margin, arenaRect.x + arenaRect.w - margin),
      clamp(raw.y, arenaRect.y + margin, arenaRect.y + arenaRect.h - margin)
    );
    // Kafa kadar gövde de oyuncuya değmemeli: kaba gövde çizgisi üzerinden
    // bütün oyuncu gövdelerine olan en kısa mesafe ölçülür.
    const body = makeSpine(point, 16, 16 * worldScale);
    let clearance = Infinity;
    for (const player of players) {
      if (!player.alive) continue;
      for (const seg of player.spine) {
        for (const part of body) clearance = Math.min(clearance, dist(part, seg));
      }
    }
    if (clearance > bestClearance) { bestClearance = clearance; best = point; }
  }
  return best || V(arenaRect.x + arenaRect.w * .5, arenaRect.y + arenaRect.h * .14);
}

// Boss turunu başlatan tek yer: normal akış ve "cyberboss" hilesi aynı
// kurulumu kullanır, böylece şok mayınları ve ipucu hep birlikte gelir.
function spawnBoss() {
  bossLevel++;
  boss = makeBoss(bossLevel, bossSpawnPoint());
  // Doğar doğmaz çarpma olmasın diye kısa bir güvenlik penceresi.
  boss.spawnGrace = 75;
  // Boss turunun kendi mayınları: yalnızca boss'a zarar verir.
  shockMines = Array.from({ length: SHOCK_PER_BOSS }, () => newShockMine(boss.spine[0]));
  pickupText = "ŞOK MAYINI: Boss'u çarptır (-3)";
  pickupTimer = 300;
  sound(120, .4, 'sawtooth', 65);
  shake = Math.max(shake, 7);
  return bossLevel;
}

function makeBoss(level, start) {
  const colors = [['#ff375f', '#820028'], ['#ff9123', '#913700'], ['#be4bff', '#4b147d'], ['#1ee1ff', '#004b91'], ['#ffeb41', '#876900'], ['#50ff7d', '#006e37']][(level - 1) % 6];
  const count = Math.min(35 + (level - 1) * 3, 65);
  const spacing = (14 + Math.min(level - 1, 8) * .45) * worldScale * (isMobileLayout() ? .82 : 1);
  const startPos = start || V(W / 2, Math.max(70, H * .14));
  const spine = makeSpine(startPos, count, spacing);
  return {
    level, scale: Math.min(1 + (level - 1) * .09, 1.8), spacing, spine,
    alive: true, rewarded: false,
    max: 12 + (level - 1) * 5, hp: 12 + (level - 1) * 5,
    speed: Math.min(3.6 + (level - 1) * .35, 6.5) * worldScale,
    headColor: colors[0], bodyColor: colors[1],
    phase: 1, state: 'stalk', timer: 0, cooldown: 150, hitCooldown: 0,
    flash: 0, turn: 0, spawnGrace: 0,
    legs: [4, 15, 25].flatMap(idx => [-1, 1].map(side => ({ idx, side, foot: { ...startPos } })))
  };
}

function makePower() {
  const types = ['SPEED', 'SHIELD', 'BONUS', 'MAGNET', 'EMP', 'NOVA', 'SLOW'];
  const t = types[Math.floor(Math.random() * types.length)];
  const info = {
    SPEED: ['#00ff78', 'H'], SHIELD: ['#00b4ff', 'K'], BONUS: ['#ff00ff', '+'],
    MAGNET: ['#ffbe28', 'M'], EMP: ['#ff5a23', 'E'], NOVA: ['#f5f5ff', 'N'],
    SLOW: ['#a77dff', 'Z']
  }[t];
  const p = randomArenaPoint();
  return { p, type: t, color: info[0], label: info[1], pulse: rand(0, TAU) };
}

function makeLasers() {
  // Lazerler arenaya oranlı yerleşir; iki modda da aynı desen kullanılır.
  const ax = arenaRect.x, ay = arenaRect.y, aw = arenaRect.w, ah = arenaRect.h;
  return [
    { a: V(ax + aw * .12, ay + ah * .25), b: V(ax + aw * .88, ay + ah * .25), timer: 0, active: 110, off: 110, isActive: false, charge: 0 },
    { a: V(ax + aw * .25, ay + ah * .22), b: V(ax + aw * .25, ay + ah * .88), timer: 0, active: 110, off: 110, isActive: false, charge: 0 },
    { a: V(ax + aw * .75, ay + ah * .28), b: V(ax + aw * .75, ay + ah * .88), timer: 0, active: 110, off: 110, isActive: false, charge: 0 }
  ];
}

/* --------------------------- mod seçimi --------------------------- */

function setMode(next) {
  mode = next === 'duo' ? 'duo' : 'solo';
  modeButtons.forEach(button => {
    const on = button.dataset.mode === mode;
    button.classList.toggle('is-active', on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (p2Field) p2Field.classList.toggle('hidden', mode !== 'duo');
  if (modeHint) {
    modeHint.textContent = mode === 'duo'
      ? 'Son ayakta kalan kazanır. Birinci oyuncu WASD ve BOŞLUK, ikinci oyuncu HJKL ya da ok tuşları ve SHIFT'
      : 'Klavye ya da fareyle yön ver. DASH için SPACE veya SHIFT';
  }
}

modeButtons.forEach(button => button.addEventListener('click', () => {
  if (state !== 'menu') return;
  setMode(button.dataset.mode);
  sound(420, .05, 'sine', 560, .04);
}));
setMode('solo');

function syncArenaRules() {
  const rules = [
    [toggleBotsButton, botsOff, 'Botlar'],
    [toggleLasersButton, lasersOff, 'Lazerler'],
    [toggleBossesButton, bossesOff, 'Bosslar']
  ];
  rules.forEach(([button, off, label]) => {
    if (!button) return;
    button.setAttribute('aria-pressed', off ? 'true' : 'false');
    const stateEl = button.querySelector('small');
    if (stateEl) stateEl.textContent = `${label}: ${off ? 'Kapalı' : 'Açık'}`;
  });
}

function toggleArenaRule(rule) {
  if (state !== 'menu') return;
  if (rule === 'bots') botsOff = !botsOff;
  else if (rule === 'lasers') lasersOff = !lasersOff;
  else bossesOff = !bossesOff;
  syncArenaRules();
  sound(botsOff || lasersOff || bossesOff ? 320 : 480, .07, 'sine', 620, .05);
}

if (toggleBotsButton) toggleBotsButton.addEventListener('click', () => toggleArenaRule('bots'));
if (toggleLasersButton) toggleLasersButton.addEventListener('click', () => toggleArenaRule('lasers'));
if (toggleBossesButton) toggleBossesButton.addEventListener('click', () => toggleArenaRule('bosses'));
syncArenaRules();

/* ------------------------------ hileler ---------------------------- */

// Klavyeden gizli yazım ve mobil hile paneli aynı kodu kullanır.
const CHEATS = {
  cybergod: () => {
    immortal = !immortal;
    return `ÖLÜMSÜZLÜK ${immortal ? 'AÇIK' : 'KAPALI'}`;
  },
  tenfold: () => {
    tenfold = !tenfold;
    return `10X SKOR ${tenfold ? 'AÇIK' : 'KAPALI'}`;
  },
  cyberboss: () => {
    if (boss && (boss.alive || !boss.rewarded)) return 'BOSS ZATEN ARENADA';
    return `CYBER BOSS ${spawnBoss()} ÇAĞRILDI`;
  },
  cybershield: () => {
    const alive = players.filter(p => p.alive);
    if (!alive.length) return 'OYUN BAŞLAMADI';
    alive.forEach(p => { p.shieldTimer = Math.max(p.shieldTimer, 600); });
    return 'KALKAN: 10 sn dokunulmazlık';
  },
  cybernova: () => {
    const cleared = mines.length;
    mines.forEach(m => spawnParticle(m, '#f5f5ff', 5));
    mines = [];
    players.forEach(p => { if (p.alive) p.score += cleared * 5; });
    return `NOVA: ${cleared} mayın temizlendi, +${cleared * 5} puan`;
  },
  cyberrich: () => {
    players.forEach(p => { if (p.alive) p.score += 250; });
    return 'BONUS: +250 PUAN';
  }
};

// Tek giriş noktası: kodu çözer, sonucu hem panelde hem oyun içinde gösterir.
function applyCheat(raw) {
  const code = String(raw || '').toLowerCase().replace(/[^a-z]/g, '');
  let message = 'HİLE KODU YAZ';
  if (code) {
    if (!CHEATS[code]) message = `BİLİNMEYEN KOD: ${code.slice(0, 18)}`;
    else if (state !== 'game') message = 'HİLELER OYUN İÇİNDE ÇALIŞIR';
    else { message = CHEATS[code](); cheatUsed = true; }
  }
  if (cheatHint) cheatHint.textContent = message;
  toast(message);
  return message;
}

function submitCheat() {
  if (!cheatInput) return;
  applyCheat(cheatInput.value);
  cheatInput.value = '';
}

function toggleCheatPanel(open) {
  if (!cheatPanel || !cheatToggle) return;
  const show = typeof open === 'boolean' ? open : cheatPanel.classList.contains('hidden');
  cheatPanel.classList.toggle('hidden', !show);
  cheatToggle.setAttribute('aria-expanded', show ? 'true' : 'false');
  if (show && cheatInput) setTimeout(() => cheatInput.focus(), 80);
}

if (cheatToggle) cheatToggle.addEventListener('click', () => toggleCheatPanel());
if (cheatApply) cheatApply.addEventListener('click', submitCheat);
if (cheatInput) {
  cheatInput.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    submitCheat();
  });
}
if (cheatDock) cheatDock.addEventListener('pointerdown', e => e.stopPropagation());

/* ---------------------------- oyun akışı -------------------------- */

function resetGame() {
  gameView.classList.add('is-playing');
  gameView.classList.toggle('duo-mode', mode === 'duo');
  frame = 0; arenaStage = 0; arenaRect = initialArenaRect();
  nextBossScore = 150; bossLevel = 0; boss = null; shockMines = [];
  empTimer = 0; slowTimer = 0; pickupText = ''; pickupTimer = 0; paused = false;
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  immortal = false; tenfold = false; cheatBuffer = ''; cheatUsed = false;
  shake = 0; flash = 0; outsideFrames = 0;
  combo = 0; comboTimer = 0; comboBest = 0;

  // Doğma noktaları arenaya oranlı: iki modda da aynı yeri ve aynı mesafeyi verir.
  const arenaPoint = (fx, fy) => V(arenaRect.x + arenaRect.w * fx, arenaRect.y + arenaRect.h * fy);
  const soloPos = arenaPoint(.5, .5);
  const p1Pos = mode === 'duo' ? arenaPoint(.4, .46) : soloPos;
  // 2 kişilik modda renkler sabit: P1 asit yeşili, P2 sıcak pembe.
  // Böylece iki yılan aynı ekranda ilk bakışta ayrılır.
  const p1Head = mode === 'duo' ? '#ccff3d' : theme.head;
  const p1Body = mode === 'duo' ? '#36cc4e' : theme.body;
  players = [makePlayer(0, p1Pos, playerName, p1Head, p1Body)];

  if (mode === 'duo') {
    const p2Pos = arenaPoint(.6, .54);
    players.push(makePlayer(1, p2Pos, player2Name, '#ffb3f5', '#ff2f9e'));
  }

  // Öğretici turda tehlike katmanları kapalı, yem bol: beş adım sakin arenada.
  foods = Array.from({ length: tutorial ? 10 : mode === 'duo' ? 7 : 5 }, newFood);
  mines = tutorial ? [] : Array.from({ length: mode === 'duo' ? 3 : 2 }, newMine);
  powerups = tutorial ? [makePower()] : mode === 'duo' ? [makePower(), makePower()] : [makePower()];
  // Menüden kapatılan tehlike katmanları iki modda da devre dışı kalır.
  lasers = tutorial || lasersOff ? [] : makeLasers();

  // Açılışta kimse doğduğu yerde mayına ya da güçlendirmeye yapışık başlamasın.
  const safeSpawn = 140 * worldScale;
  const relocate = point => {
    for (let i = 0; i < 40; i++) {
      if (players.every(p => dist(point, p.spine[0]) > safeSpawn)) break;
      const next = randomArenaPoint();
      point.x = next.x; point.y = next.y;
    }
  };
  mines.forEach(relocate);
  powerups.forEach(powerup => relocate(powerup.p));

  const starts = [arenaPoint(.18, .18), arenaPoint(.82, .26), arenaPoint(.5, .82)];
  bots = tutorial || botsOff ? [] : starts.map((p, i) => makeBot(i + 1, p.x, p.y));

  particles = [];
  effects = [];
  clearPads();
  state = 'game';
  menu.classList.add('hidden');
  gameOver.classList.add('hidden');
  if (duelResultEl) { duelResultEl.classList.add('hidden'); duelResultEl.textContent = ''; }
  if (duelNoteEl) { duelNoteEl.classList.add('hidden'); duelNoteEl.textContent = ''; }
  if (finalScoreEl) finalScoreEl.classList.remove('duo-score');
  toast(tutorial ? 'ÖĞRETİCİ TUR BAŞLADI' : mode === 'duo' ? 'ARENA BAŞLADI! SON AYAKTA KALAN KAZANIR' : 'ARENA BAŞLADI!');
  sound(500, .1, 'sine', 800);
}

function leadScore() {
  return players.reduce((best, p) => Math.max(best, p.score), 0);
}

function endGame() {
  if (state !== 'game') return;
  state = 'over';

  if (mode === 'duo' && players.length > 1) {
    const [p1, p2] = players;
    // Kural: tur, ilk elenenle biter ve son ayakta kalan kazanır.
    const survivor = players.find(p => p.alive) || null;
    const winner = survivor || (p1.score === p2.score ? null : (p1.score > p2.score ? p1 : p2));
    if (!cheatUsed && winner) unlockAchievement('duelist');
    score = Math.max(p1.score, p2.score);
    saveRun(winner ? winner.name : 'Berabere', score, cheatUsed);

    if (finalScoreEl) {
      finalScoreEl.textContent = '';
      finalScoreEl.classList.add('duo-score');
      players.forEach(player => {
        const line = document.createElement('span');
        line.className = `score-line ${player.index === 0 ? 'p1' : 'p2'}`;
        const name = document.createElement('b');
        name.textContent = player.name;
        const value = document.createElement('i');
        value.textContent = String(player.score);
        line.append(name, value);
        finalScoreEl.append(line);
      });
    }
    if (duelResultEl) {
      duelResultEl.textContent = winner ? `KAZANAN: ${winner.name}` : 'BERABERE, İKİSİ DE AYNI SKORDA';
      duelResultEl.classList.remove('hidden');
    }
    if (duelNoteEl) {
      const fallen = players.find(p => !p.alive);
      duelNoteEl.textContent = fallen ? `${fallen.name} ELENDİ / ${fallen.deathCause}` : '';
      duelNoteEl.classList.toggle('hidden', !fallen);
    }
    if (newRecordEl) {
      newRecordEl.textContent = cheatUsed ? '⚠ HİLELİ TUR' : '';
      newRecordEl.classList.toggle('is-cheat', cheatUsed);
    }
  } else {
    const solo = players[0];
    score = solo.score;
    saveRun(solo.name, solo.score, cheatUsed);
    const isNew = !cheatUsed && score > highScore;
    if (isNew) {
      highScore = score; highName = solo.name;
      localStorage.setItem('cyberspineHighScore', String(highScore));
      localStorage.setItem('cyberspineHighName', highName);
    }
    if (finalScoreEl) {
      finalScoreEl.classList.remove('duo-score');
      finalScoreEl.textContent = `${solo.name}, skor ${solo.score}, en iyi combo ${solo.comboBest}${cheatUsed ? ', hileli' : ''}`;
    }
    if (newRecordEl) {
      newRecordEl.textContent = cheatUsed
        ? '⚠ HİLELİ TUR, REKOR SAYILMADI'
        : (isNew ? '✦ YENİ REKOR!' : `Rekor: ${highName || 'Oyuncu'}, ${highScore}`);
      newRecordEl.classList.toggle('is-cheat', cheatUsed);
    }
    if (duelResultEl) { duelResultEl.classList.add('hidden'); duelResultEl.textContent = ''; }
    if (duelNoteEl) {
      duelNoteEl.textContent = solo.deathCause ? `Tur sonu: ${solo.deathCause}` : '';
      duelNoteEl.classList.toggle('hidden', !solo.deathCause);
    }
  }

  bestText();
  // Dokunmatik kontroller sonuç panelinin üstünde kalmasın.
  gameView.classList.remove('is-playing');
  gameOver.classList.remove('hidden');
  sound(240, .25, 'sawtooth', 70);
}

/* ---------------------------- öğretici tur ------------------------ */

// Öğretici turda bot, mayın, lazer ve boss yok; arena daralmıyor ve oyuncu
// elenemiyor ve arenadan çıkamıyor. Beş adım bitince asıl arena başlıyor.
// Skor bu turda rekor sayılmaz çünkü tur hiç bitmiyor.
const TUT_STEPS = [
  {
    id: 'move',
    title: 'Hareket',
    text: 'WASD, ok tuşları, fare ya da joystick ile yön ver. Yılan başını arenada gezdir; gövde başını takip eder.',
    hint: () => 'Biraz uzaklaş',
    done: () => !!tutStart && !!players[0] && dist(players[0].spine[0], tutStart) > 150
  },
  {
    id: 'food',
    title: 'Yem topla',
    text: 'Parlayan noktalara dokun. Her yem puan verir ve gövdeni bir boğum uzatır; gövde uzadıkça manevra alanı daralır.',
    hint: () => `${Math.min(tutProgress.food, 3)} / 3 yem`,
    done: () => tutProgress.food >= 3
  },
  {
    id: 'dash',
    title: 'Dash',
    text: 'SPACE ya da SHIFT ile kısa süreli hızlan. Dash sırasında mayın ve lazer sana işlemez; sıkıştığında kaçış için kullan.',
    hint: () => `${tutProgress.dash ? 1 : 0} / 1 dash`,
    done: () => tutProgress.dash
  },
  {
    id: 'combo',
    title: 'Combo serisi',
    text: "Yemleri arka arkaya topla: seri 2,5 saniye içinde sürerse combo büyür. Dörtlü seride puan çarpanı x2 olur. Önüne dizilen dört yemi sırayla topla.",
    hint: () => `${Math.min(tutProgress.combo, 4)} / 4 combo`,
    done: () => tutProgress.combo >= 4
  },
  {
    id: 'power',
    title: 'Güçlendirme',
    text: 'Halkalı simgeye dokun: hız, kalkan, bonus puan, mıknatıs, EMP ya da nova. Etkisi birkaç saniye sürer, sonra yeni simge doğar.',
    hint: () => `${tutProgress.power ? 1 : 0} / 1 güç`,
    done: () => tutProgress.power
  }
];

const tutorialCard = document.getElementById('tutorialCard');
const tutorialKicker = document.getElementById('tutorialKicker');
const tutorialTitleEl = document.getElementById('tutorialTitle');
const tutorialTextEl = document.getElementById('tutorialText');
const tutorialBar = document.getElementById('tutorialBar');
const tutorialPrimary = document.getElementById('tutorialPrimary');
const tutorialNext = document.getElementById('tutorialNext');
const tutorialExit = document.getElementById('tutorialExit');
const tutorialGoalEl = document.getElementById('tutorialGoal');
const tutorialStepsEl = document.getElementById('tutorialSteps');
const tutorialStatusEl = document.getElementById('tutorialStatus');
const startTutorialButton = document.getElementById('startTutorial');

function tutorialCompletedCount() {
  let total = 0;
  for (let i = 0; i < TUT_STEPS.length; i++) if (tutDone[i]) total++;
  return total;
}

function renderTutorialSteps() {
  if (!tutorialStepsEl) return;
  const items = TUT_STEPS.map((step, i) => {
    const done = !!tutDone[i];
    const skipped = !done && i < tutStep;
    const item = document.createElement('li');
    item.className = done ? 'done' : skipped ? 'skipped' : i === tutStep ? 'current' : '';
    if (i === tutStep) item.setAttribute('aria-current', 'step');
    const mark = document.createElement('i');
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = done ? '✓' : skipped ? '–' : '';
    const label = document.createElement('span');
    label.textContent = skipped ? `${step.title} (atlandı)` : step.title;
    item.append(mark, label);
    return item;
  });
  tutorialStepsEl.replaceChildren(...items);
}

// HEDEF satırı her karede sayaçla güncellenir; ekran okuyucuya ise yalnızca
// adım değişiminde tek parça duyuru gider (tutorialStatus).
function renderTutorialGoal() {
  if (!tutorialGoalEl) return;
  if (tutStep >= TUT_STEPS.length) {
    const completed = tutorialCompletedCount();
    const text = completed === TUT_STEPS.length
      ? 'TÜM ADIMLAR TAMAM'
      : 'BAZI ADIMLAR TAMAM';
    if (tutorialGoalEl.textContent !== text) tutorialGoalEl.textContent = text;
    return;
  }
  const text = `Hedef: ${TUT_STEPS[tutStep].hint()}`;
  if (tutorialGoalEl.textContent !== text) tutorialGoalEl.textContent = text;
}

function renderTutorial() {
  if (!tutorialCard) return;
  tutorialCard.classList.remove('hidden');
  const finished = tutStep >= TUT_STEPS.length;
  const completed = tutorialCompletedCount();
  const skippedCount = TUT_STEPS.length - completed;
  if (finished) {
    tutorialKicker.textContent = skippedCount === 0 ? 'ÖĞRETİCİ TAMAM' : 'ÖĞRETİCİ ÖZET';
    tutorialTitleEl.textContent = completed === 0 ? 'Öğreticiyi atladın' : 'Artık hazırsın';
    const arenaNote = 'Arenada botlar, mayınlar, lazerler ve Cyber Boss seni bekliyor; skorun rekor sayılır.';
    tutorialTextEl.textContent = completed === 0
      ? `Hiçbir adımı tamamlamadın. ${arenaNote} İstersen TEKRAR ile öğreticiyi baştan oynayabilirsin.`
      : completed === TUT_STEPS.length
        ? `Rehberi tamamladın. ${arenaNote}`
        : `Bazı adımları atladın ama arenaya çıkmaya hazırsın. ${arenaNote}`;
    tutorialBar.style.width = `${Math.round(completed / TUT_STEPS.length * 100)}%`;
    tutorialPrimary.textContent = 'OYUNA BAŞLA';
    if (tutorialNext) tutorialNext.textContent = 'TEKRAR';
  } else {
    const step = TUT_STEPS[tutStep];
    tutorialKicker.textContent = 'ÖĞRETİCİ';
    tutorialTitleEl.textContent = step.title;
    tutorialTextEl.textContent = step.text;
    tutorialBar.style.width = `${Math.round(tutStep / TUT_STEPS.length * 100)}%`;
    tutorialPrimary.textContent = 'TÜMÜNÜ ATLA';
    if (tutorialNext) tutorialNext.textContent = 'ADIMI GEÇ';
  }
  if (tutorialStatusEl) {
    tutorialStatusEl.textContent = finished
      ? (skippedCount === 0
        ? 'Öğretici tamamlandı, beş adım bitti'
        : `Öğretici özeti: ${completed} adım tamamlandı, ${skippedCount} adım atlandı`)
      : `Adım ${tutStep + 1}/${TUT_STEPS.length}, ${TUT_STEPS[tutStep].title}: ${TUT_STEPS[tutStep].text}`;
  }
  renderTutorialGoal();
  renderTutorialSteps();
}

function hideTutorialCard() {
  if (tutorialCard) tutorialCard.classList.add('hidden');
}

// Combo adımı: dört yem oyuncunun baktığı yöne dizilir; seri tek nefeste kurulur.
// O yönde arena duvarına yer kalmıyorsa sırayla yan/arka yönler denenir, böylece
// yemler duvara sıkışıp ulaşılamaz hale gelmez.
function clusterTutorialFoods() {
  const player = players[0];
  if (!player || !foods.length) return;
  const head = player.spine[0];
  const gap = 42 * worldScale;
  const margin = 56 * worldScale;
  const minX = arenaRect.x + margin;
  const maxX = arenaRect.x + arenaRect.w - margin;
  const minY = arenaRect.y + margin;
  const maxY = arenaRect.y + arenaRect.h - margin;
  const heading = player.dir && (player.dir.x || player.dir.y) ? player.dir : V(1, 0);
  const candidates = [
    heading,
    V(-heading.y, heading.x),
    V(heading.y, -heading.x),
    V(-heading.x, -heading.y),
    V(1, 0), V(0, 1), V(-1, 0), V(0, -1)
  ];
  const fits = (d) => {
    const tipX = head.x + d.x * gap * 4;
    const tipY = head.y + d.y * gap * 4;
    return tipX >= minX && tipX <= maxX && tipY >= minY && tipY <= maxY;
  };
  const dir = candidates.find(fits) || heading;
  for (let i = 0; i < 4 && i < foods.length; i++) {
    foods[i] = V(
      clamp(head.x + dir.x * gap * (i + 1), minX, maxX),
      clamp(head.y + dir.y * gap * (i + 1), minY, maxY)
    );
  }
}

// Güçlendirme adımı: simge oyuncunun ulaşabileceği bir yere taşınır.
function placeTutorialPower() {
  const player = players[0];
  if (!player || !powerups.length) return;
  const head = player.spine[0];
  const spot = V(
    clamp(head.x + 150 * worldScale, arenaRect.x + 70, arenaRect.x + arenaRect.w - 70),
    clamp(head.y - 90 * worldScale, arenaRect.y + 70, arenaRect.y + arenaRect.h - 70)
  );
  powerups[0] = { ...powerups[0], p: spot };
}

// Adım geçişi tek yerden yürür: otomatik tamamlama, "ADIMI GEÇ" ve
// "TÜMÜNÜ ATLA" aynı kurulumu (güç simgesi, combo yemleri) kullanır.
function enterTutorialStep(next, announce = false) {
  tutStep = Math.max(0, Math.min(TUT_STEPS.length, next));
  const step = TUT_STEPS[tutStep];
  if (step && step.id === 'power') {
    // Önceki adımlarda alınmış bir güçlendirme bu adımı kendiliğinden bitirmesin:
    // simge yeniden yerleştirilir ve oyuncu onu toplar.
    tutProgress.power = false;
    placeTutorialPower();
  }
  if (step && step.id === 'combo') {
    // Önceki adımlarda kurulmuş bir seri adımı kendiliğinden bitirmesin:
    // sayaç bu adımda sıfırdan başlar, dört yem yeniden toplanır.
    if (players[0]) players[0].combo = 0;
    clusterTutorialFoods();
  }
  renderTutorial();
  if (!announce) return;
  sound(680, .09, 'sine', 920, .05);
  if (!step) { toast('ÖĞRETİCİ TAMAM!'); return; }
  toast(`ADIM ${tutStep + 1}: ${step.title.toUpperCase()}`);
}

function updateTutorial() {
  if (!tutorial) return;
  // Öğreticide arena sınırı öldürmez ama oyuncuyu da dışarı salmaz: baş ve gövde
  // içeri çekilir, yön içeri çevrilir. Aksi halde yılan ekrandan çıkıp
  // yerleştirilen yemlere ulaşılamıyordu.
  const tutPlayer = players[0];
  if (tutPlayer && tutPlayer.spine.length) {
    const pad = 22 * worldScale;
    const insideX = clamp(tutPlayer.spine[0].x, arenaRect.x + pad, arenaRect.x + arenaRect.w - pad);
    const insideY = clamp(tutPlayer.spine[0].y, arenaRect.y + pad, arenaRect.y + arenaRect.h - pad);
    const dx = tutPlayer.spine[0].x - insideX;
    const dy = tutPlayer.spine[0].y - insideY;
    if (dx !== 0 || dy !== 0) {
      tutPlayer.spine.forEach(seg => { seg.x -= dx; seg.y -= dy; });
      if (dx !== 0) tutPlayer.dir = V(dx > 0 ? -1 : 1, 0);
      else tutPlayer.dir = V(0, dy > 0 ? -1 : 1);
    }
  }
  if (tutStep >= TUT_STEPS.length) return;
  if (players[0]) tutProgress.combo = players[0].combo;
  renderTutorialGoal();
  const step = TUT_STEPS[tutStep];
  if (!step || !step.done()) return;
  tutDone[tutStep] = true;
  enterTutorialStep(tutStep + 1, true);
}

function startTutorial() {
  // Öğretici tek oyunculu kurallarla çalışır; 2 kişilik seçimi sonraki tura kalır.
  setMode('solo');
  tutorial = true;
  tutStep = 0;
  tutDone = TUT_STEPS.map(() => false);
  tutProgress = { dash: false, food: 0, power: false, combo: 0 };
  playerName = (nameInput.value.trim() || 'Oyuncu').slice(0, 18);
  resetGame();
  const player = players[0];
  tutStart = player ? V(player.spine[0].x, player.spine[0].y) : null;
  renderTutorial();
  // Odak kart başlığına gider: ekran okuyucu ilk adımı baştan okur.
  if (tutorialTitleEl) tutorialTitleEl.focus();
  toast('ÖĞRETİCİ TUR BAŞLADI');
  startMusicFromGesture();
}

function leaveTutorial() {
  tutorial = false;
  tutStep = 0;
  tutDone = [];
  tutProgress = { dash: false, food: 0, power: false, combo: 0 };
  keys = {};
  clearPads();
  hideTutorialCard();
  gameView.classList.remove('is-playing');
  gameOver.classList.add('hidden');
  menu.classList.remove('hidden');
  state = 'menu';
  bestText();
  // Odak menüdeki ÖĞRETİCİ girişine geri döner.
  if (startTutorialButton) startTutorialButton.focus();
}

if (startTutorialButton) startTutorialButton.addEventListener('click', startTutorial);

// Öğretici kartı açıkken Escape kartı kapatıp menüye döner (OvO rehberiyle aynı).
document.addEventListener('keydown', e => {
  if (!tutorial || !tutorialCard || tutorialCard.classList.contains('hidden')) return;
  if (e.key !== 'Escape' && e.key !== 'Esc') return;
  e.preventDefault();
  e.stopPropagation();
  leaveTutorial();
});
if (tutorialPrimary) tutorialPrimary.addEventListener('click', () => {
  if (tutStep >= TUT_STEPS.length) start();
  else { enterTutorialStep(TUT_STEPS.length); sound(560, .1, 'sine', 760, .05); }
});
if (tutorialNext) tutorialNext.addEventListener('click', () => {
  if (tutStep >= TUT_STEPS.length) startTutorial();
  else { enterTutorialStep(tutStep + 1); sound(620, .08, 'sine', 780, .05); }
});
if (tutorialExit) tutorialExit.addEventListener('click', leaveTutorial);

function startMusicFromGesture() {
  if (!bgMusic) return;
  bgMusic.volume = .4;
  bgMusic.muted = muted;
  if (muted) { bgMusic.pause(); return; }
  const playResult = bgMusic.play();
  if (playResult && typeof playResult.catch === 'function') {
    playResult.catch(() => toast('Müzik tarayıcı tarafından engellendi; tekrar BAŞLA düğmesine bas.'));
  }
}

function start(skipMusic = false) {
  // Asıl tur her zaman öğretici bayrağı temiz başlar.
  tutorial = false; tutStep = 0; tutDone = []; tutProgress = { dash: false, food: 0, power: false, combo: 0 }; tutStart = null;
  hideTutorialCard();
  playerName = (nameInput.value.trim() || 'Oyuncu').slice(0, 18);
  if (mode === 'duo' && p2Input) player2Name = (p2Input.value.trim() || 'Oyuncu 2').slice(0, 18);
  resetGame();
  if (!skipMusic) startMusicFromGesture();
}

document.getElementById('startBtn').addEventListener('click', () => start());
document.getElementById('restartBtn').addEventListener('click', () => {
  resetGame();
  if (bgMusic && bgMusic.paused && !muted) startMusicFromGesture();
  sound(500, .1, 'sine', 800);
});
document.getElementById('menuBtn').addEventListener('click', () => {
  tutorial = false; tutStep = 0; hideTutorialCard();
  gameView.classList.remove('is-playing');
  gameOver.classList.add('hidden'); menu.classList.remove('hidden'); state = 'menu'; bestText();
});
nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') start(); });
if (p2Input) p2Input.addEventListener('keydown', e => { if (e.key === 'Enter') start(); });

/* ----------------------- tam ekran / site akışı -------------------- */

function requestMobileFullscreen() {
  let request;
  try { request = gameView.requestFullscreen ? gameView.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve(); }
  catch (error) { request = Promise.reject(error); }
  return Promise.resolve(request).catch(() => null).then(async () => {
    try { if (screen.orientation && typeof screen.orientation.lock === 'function') await screen.orientation.lock('landscape'); }
    catch (error) { /* Desteklenmeyen tarayıcılarda oyuncu telefonu kendisi yatay çevirir. */ }
  });
}

function openGame(nextMode) {
  if (nextMode === 'solo' || nextMode === 'duo') setMode(nextMode);
  clearPads();
  siteLanding.classList.add('hidden');
  gameView.classList.remove('hidden', 'is-playing');
  gameOver.classList.add('hidden');
  menu.classList.remove('hidden');
  state = 'menu';
  tutorial = false; tutStep = 0; hideTutorialCard();
  document.body.classList.add('mobile-game-active');
  if (IS_TOUCH_DEVICE) {
    // Ses iznini doğrudan kullanıcı dokunuşu sırasında al; fullscreen beklerken kaybolmasın.
    startMusicFromGesture();
    // Menü açık kalır; telefonda da mod ve oyuncu adı seçilebilsin.
    mobileStartPending = false; mobileFullscreenPending = true;
    resize();
    requestMobileFullscreen().finally(() => {
      mobileFullscreenPending = false;
      resize();
      syncDevicePresentation();
    });
  } else {
    // Masaüstünde de menü açık kalır; mod ve oyuncu adı seçilebilsin.
    startMusicFromGesture();
    resize();
    bestText();
  }
}

const shareScoreBtn = document.getElementById('shareScoreBtn');
if (shareScoreBtn) {
  shareScoreBtn.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    const msg = mode === 'duo'
      ? `CYBERSPINE 2 kişilik arenada ${score} skora ulaştım! Sen de dene: ${url}`
      : `CYBERSPINE'da ${score} skor yaptım! Geçebilir misin? ${url}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'CYBERSPINE Skorum', text: msg, url });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(msg);
      toast('SKOR KOPYALANDI! ARKADAŞINA GÖNDER');
    } catch {
      toast(msg);
    }
  });
}

function setPaused(nextPaused) {
  if (state !== 'game' || tutorial) return;
  paused = !!nextPaused;
  if (pauseOverlay) pauseOverlay.classList.toggle('hidden', !paused);
  if (paused) {
    keys = {};
    clearPads();
    if (bgMusic && !bgMusic.paused) bgMusic.volume = .15;
    if (resumeBtn) resumeBtn.focus();
  } else {
    if (bgMusic && !muted) {
      bgMusic.volume = .4;
      if (bgMusic.paused) startMusicFromGesture();
    }
  }
  sound(paused ? 320 : 540, .08, 'sine', paused ? 240 : 720, .05);
}

if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
if (resumeBtn) resumeBtn.addEventListener('click', () => setPaused(false));
if (pauseRestartBtn) pauseRestartBtn.addEventListener('click', () => {
  paused = false;
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  resetGame();
  if (bgMusic && !muted) { bgMusic.volume = .4; if (bgMusic.paused) startMusicFromGesture(); }
});
if (pauseMenuBtn) pauseMenuBtn.addEventListener('click', () => {
  paused = false;
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  gameView.classList.remove('is-playing');
  menu.classList.remove('hidden');
  state = 'menu';
  bestText();
});
if (backToSitePause) backToSitePause.addEventListener('click', returnToSite);

const ACHIEVEMENTS = [
  { id: 'first_score', label: '50+ Skor', title: 'İlk Adım' },
  { id: 'combo_master', label: '5x Kombo', title: 'Kombo Ustası' },
  { id: 'boss_slayer', label: 'Boss Yen', title: 'Boss Avcısı' },
  { id: 'survivor_60', label: '60 sn Kal', title: 'Hayatta Kalan' },
  { id: 'duelist', label: '2P Galibiyet', title: 'Düello Galibi' }
];
let unlockedAch = (() => {
  try { return new Set(JSON.parse(localStorage.getItem('cyberspineAchievements') || '[]')); }
  catch { return new Set(); }
})();

function renderAchievements() {
  if (!achievementsBar) return;
  achievementsBar.innerHTML = '';
  ACHIEVEMENTS.forEach(a => {
    const span = document.createElement('span');
    const on = unlockedAch.has(a.id);
    span.className = `ach-badge${on ? ' is-unlocked' : ''}`;
    span.title = `${a.title}: ${a.label}`;
    span.textContent = `${on ? '★' : '☆'} ${a.title}`;
    achievementsBar.append(span);
  });
}

function unlockAchievement(id) {
  if (cheatUsed || tutorial || unlockedAch.has(id)) return;
  const ach = ACHIEVEMENTS.find(a => a.id === id);
  if (!ach) return;
  unlockedAch.add(id);
  try { localStorage.setItem('cyberspineAchievements', JSON.stringify([...unlockedAch])); } catch {}
  renderAchievements();
  toast(`BAŞARIM AÇILDI: ${ach.title.toUpperCase()}`);
  sound(680, .16, 'triangle', 1020, .06);
}
renderAchievements();

function returnToSite() {
  keys = {};
  clearPads();
  paused = false;
  if (pauseOverlay) pauseOverlay.classList.add('hidden');
  tutorial = false; tutStep = 0; hideTutorialCard();
  mobileStartPending = false; mobileFullscreenPending = false;
  gameView.classList.remove('is-playing', 'needs-landscape', 'duo-mode');
  state = 'menu';
  menu.classList.add('hidden'); gameOver.classList.add('hidden');
  gameView.classList.add('hidden'); siteLanding.classList.remove('hidden');
  document.body.classList.remove('mobile-game-active');
  if (bgMusic) { bgMusic.pause(); bgMusic.currentTime = 0; }
  try { if (screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock(); } catch (error) { /* yoksay */ }
  if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const launchButtons = [
  ['playNow', 'solo'], ['headerPlay', 'solo'], ['bottomPlay', 'solo'],
  ['playCyber', 'solo'], ['playHeroCard', 'solo'], ['playDuo', 'duo'], ['playDuoHero', 'duo'],
  ['playLive', 'solo'], ['playLiveDuo', 'duo']
];
launchButtons.forEach(([id, nextMode]) => {
  const button = document.getElementById(id);
  if (button) button.addEventListener('click', () => openGame(nextMode));
});

/* ---------------------------- OvO Classic ------------------------- */

function openOvo(options = {}) {
  // Oyun, ovo.sb3'ten üretilmiş yerel oynatıcıdan açılır. TurboWarp embed'i
  // ovo.sb3 dosyasını başka bir alan adından çekemediği için oyun hiç
  // yüklenmiyordu; yerel oynatıcı aynı kaynaktan geldiği için sorunsuz açılır.
  // Sabit sürüm sorgusu tarayıcının eski oynatıcıyı önbellekten göstermesini önler.
  const playerUrl = new URL('ovo/player.html?v=ovo-zone-20261205', window.location.href).href;
  if (ovoExternal) ovoExternal.href = playerUrl;
  if (ovoFrame) ovoFrame.src = playerUrl;
  siteLanding.classList.add('hidden');
  ovoView.classList.remove('hidden');
  ovoView.classList.remove('ovo-expanded');
  document.body.classList.add('mobile-game-active');
  closeOvoCoach(false);

  // Tam ekranı kullanıcı isteğine bırakıyoruz. Otomatik tam ekran, özellikle
  // masaüstünde oyunu beklenmedik biçimde kaplıyordu. Sahne kendi oranında açılır.
  const forceTutorial = options === true || options.forceTutorial === true;
  let seen = false;
  try { seen = localStorage.getItem(OVO_TUTORIAL_KEY) === '1'; } catch (error) { /* depolama kapalıysa sessiz geç */ }
  if (forceTutorial || !seen) openOvoTutorial(playOvoButton);
  else hideOvoTutorial(false);
}

// OvO sahnesi 16:9 yatay olduğu için açılışta yatay yön kilidi istenir.
function requestOvoLandscape() {
  let request;
  try { request = ovoView.requestFullscreen ? ovoView.requestFullscreen({ navigationUI: 'hide' }) : Promise.reject(new Error('fullscreen yok')); }
  catch (error) { request = Promise.reject(error); }
  return Promise.resolve(request)
    .catch(() => ovoView.classList.add('ovo-expanded'))
    .then(async () => {
      try { if (screen.orientation && typeof screen.orientation.lock === 'function') await screen.orientation.lock('landscape'); }
      catch (error) { /* Desteklenmeyen tarayıcıda oyuncu telefonu kendisi yatay çevirir. */ }
    });
}

function closeOvo() {
  try { if (screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock(); } catch (error) { /* yoksay */ }
  if (document.fullscreenElement === ovoView && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  if (ovoFrame) ovoFrame.src = 'about:blank';
  hideOvoTutorial(false);
  closeOvoCoach(false);
  ovoView.classList.add('hidden');
  ovoView.classList.remove('ovo-expanded');
  siteLanding.classList.remove('hidden');
  document.body.classList.remove('mobile-game-active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleOvoFullscreen() {
  if (document.fullscreenElement === ovoView) {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
    ovoView.classList.remove('ovo-expanded');
    try { if (screen.orientation && typeof screen.orientation.unlock === 'function') screen.orientation.unlock(); } catch (error) { /* yoksay */ }
    return;
  }
  requestOvoLandscape();
}

document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement !== ovoView) ovoView.classList.remove('ovo-expanded');
});

const playOvoButton = document.getElementById('playOvo');
const playOvoTutorialButton = document.getElementById('playOvoTutorial');
const closeOvoButton = document.getElementById('closeOvo');
if (playOvoButton) playOvoButton.addEventListener('click', () => openOvo());
if (playOvoTutorialButton) playOvoTutorialButton.addEventListener('click', () => openOvo({ forceTutorial: true }));
if (closeOvoButton) closeOvoButton.addEventListener('click', closeOvo);
if (ovoFullscreenButton) ovoFullscreenButton.addEventListener('click', toggleOvoFullscreen);

/* ------------------------ OvO öğretici katmanı --------------------- */

// İlk açılışta gösterilen rehber ve ardından açılabilen serbest pratik kartı.
// Oyun Scratch oynatıcısının içinde çalıştığı için rehber, oyunu kapatmadan
// üst katmanda ilerler; kullanıcı istediği zaman adımlar arasında gezinebilir.
const OVO_TUTORIAL_KEY = 'ovoTutorialSeenV2';
const OVO_TUTORIAL = [
  {
    rail: 'Başlangıç',
    kicker: 'BAŞLANGIÇ',
    title: 'Önce hedefi gör.',
    text: 'OvO, kısa bölümlerden oluşan bir parkur oyunu. Her bölümde sağdaki bayrağa ulaşmaya çalışırsın. Kontroller basit; zor olan doğru zamanlama.',
    goal: 'Rehber kısa sürer, sonunda oyunun içinde denersin.',
    visual: '<div class="tut-checks"><span>Bölümü seç</span><span>Engelleri aş</span><span>Bayrağa ulaş</span></div><span class="tut-flag">⚑</span>'
  },
  {
    rail: 'Yürü',
    kicker: 'HAREKET',
    title: 'Sağa ve sola yürü.',
    text: 'Klavyede A / D veya yön tuşlarını kullan. Telefonda sol alttaki joystick\'i sağa ya da sola it; karakter durana kadar itmeye devam etmen gerekmez.',
    goal: 'Karakteri birkaç adım yürüt.',
    visual: '<span class="tut-key">A</span><span class="tut-key">D</span><span class="tut-arrow">veya</span><div class="tut-stick is-right"><i></i></div><span class="tut-visual-note">Yön tuşları<br>ya da joystick</span>'
  },
  {
    rail: 'Zıpla',
    kicker: 'ZIPLAMA',
    title: 'Boşlukları zıplayarak geç.',
    text: 'Klavyede W veya yukarı yön tuşuyla zıpla. Joystick\'te yukarı itmek aynı işi yapar. Zıplarken yön vermeye devam edebilirsin.',
    goal: 'Bir kez zıpla.',
    visual: '<span class="tut-key">W</span><span class="tut-key">↑</span><span class="tut-arrow">veya</span><div class="tut-stick is-up"><i></i></div><span class="tut-visual-note">Yukarı it<br>zıplamak için</span>'
  },
  {
    rail: 'Eğil',
    kicker: 'EĞİLME',
    title: 'Dar geçitlerde eğil.',
    text: 'Klavyede S veya aşağı yön tuşuyla eğil. Alçak tavanların altından geçerken bu hareketi kullan. Joystick\'i aşağı itmek de yeterli.',
    goal: 'Eğilme hareketini dene.',
    visual: '<span class="tut-key">S</span><span class="tut-key">↓</span><span class="tut-arrow">veya</span><div class="tut-stick is-down"><i></i></div><span class="tut-visual-note">Aşağı it<br>eğilmek için</span>'
  },
  {
    rail: 'Başla',
    kicker: 'HAZIRSIN',
    title: 'Şimdi sıra sende.',
    text: 'Ortadaki PLAY düğmesine basıp kolay bir bölüm seç. Takılırsan bu rehberi sağ üstteki ÖĞRETİCİ düğmesinden yeniden açabilirsin. Ses için oyuna bir kez tıkla.',
    goal: 'Pratik moduyla oyunun içinde dene.',
    visual: '<div class="tut-checks"><span>PLAY\'e bas</span><span>Kolay bölümü seç</span><span>Bayrağa ulaş</span></div><span class="tut-flag">⚑</span>'
  }
];
const OVO_COACH_STEPS = [
  { title: 'Oyuna gir', text: 'Ortadaki PLAY düğmesine tıkla, ardından kolay bir bölüm seç.' },
  { title: 'Sağa yürü', text: 'A / D ya da yön tuşlarıyla birkaç adım sağa yürü. Telefonda joystick\'i kullan.' },
  { title: 'İlk boşluğu geç', text: 'Zıplamak için W ya da yukarı yön tuşuna bas. Hareket halindeyken zıplamayı dene.' },
  { title: 'Alçak geçitten geç', text: 'S ya da aşağı yön tuşuyla eğil ve engelin altından geç.' },
  { title: 'Bölümü tamamla', text: 'Bayrağa ulaş. Bir sonraki bölümde aynı hareketleri daha hızlı kullanacaksın.' }
];

const ovoTutorialEl = document.getElementById('ovoTutorial');
const ovoTutKicker = document.getElementById('ovoTutKicker');
const ovoTutTitle = document.getElementById('ovoTutTitle');
const ovoTutText = document.getElementById('ovoTutText');
const ovoTutBar = document.getElementById('ovoTutBar');
const ovoTutNext = document.getElementById('ovoTutNext');
const ovoTutPrev = document.getElementById('ovoTutPrev');
const ovoTutSkip = document.getElementById('ovoTutSkip');
const ovoTutLive = document.getElementById('ovoTutLive');
const ovoTutRail = document.getElementById('ovoTutRail');
const ovoTutVisual = document.getElementById('ovoTutVisual');
const ovoTutGoal = document.getElementById('ovoTutGoal');
const ovoTutorialButton = document.getElementById('ovoTutorialBtn');
const ovoCoach = document.getElementById('ovoCoach');
const ovoCoachTitle = document.getElementById('ovoCoachTitle');
const ovoCoachText = document.getElementById('ovoCoachText');
const ovoCoachDone = document.getElementById('ovoCoachDone');
const ovoCoachClose = document.getElementById('ovoCoachClose');
let ovoTutStep = 0;
let ovoCoachStep = 0;
let ovoTutOpener = null;

function rememberOvoTutorial() {
  try { localStorage.setItem(OVO_TUTORIAL_KEY, '1'); } catch (error) { /* depolama kapalıysa sessiz geç */ }
}

// Adım listesi bir kez kurulur; her adımda yeniden çizmek klavye odağını
// kaybettiriyordu. Yalnızca seçili adımın işaretleri güncellenir.
function buildOvoTutorialRail() {
  if (!ovoTutRail || ovoTutRail.children.length) return;
  OVO_TUTORIAL.forEach((item, index) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.step = String(index);
    button.textContent = item.rail;
    button.addEventListener('click', () => {
      ovoTutStep = index;
      renderOvoTutorial();
    });
    li.append(button);
    ovoTutRail.append(li);
  });
}

function updateOvoTutorialRail() {
  if (!ovoTutRail) return;
  buildOvoTutorialRail();
  Array.from(ovoTutRail.querySelectorAll('button')).forEach((button, index) => {
    button.classList.toggle('is-current', index === ovoTutStep);
    button.classList.toggle('is-done', index < ovoTutStep);
    if (index === ovoTutStep) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}

function renderOvoTutorial() {
  if (!ovoTutTitle) return;
  const step = OVO_TUTORIAL[ovoTutStep] || OVO_TUTORIAL[0];
  const last = ovoTutStep >= OVO_TUTORIAL.length - 1;
  ovoTutKicker.textContent = step.kicker;
  ovoTutTitle.textContent = step.title;
  ovoTutText.textContent = step.text;
  ovoTutGoal.textContent = `Hedef: ${step.goal}`;
  ovoTutVisual.innerHTML = step.visual;
  ovoTutBar.style.width = `${Math.round((ovoTutStep + 1) / OVO_TUTORIAL.length * 100)}%`;
  ovoTutNext.textContent = last ? 'PRATİK MODU' : 'DEVAM';
  ovoTutPrev.disabled = ovoTutStep === 0;
  updateOvoTutorialRail();
  if (ovoTutLive) ovoTutLive.textContent = `Adım ${ovoTutStep + 1}/${OVO_TUTORIAL.length}, ${step.title}: ${step.text}`;
}

function openOvoTutorial(opener = null) {
  if (!ovoTutorialEl) return;
  closeOvoCoach(false);
  ovoTutOpener = opener || document.activeElement;
  ovoTutStep = 0;
  renderOvoTutorial();
  ovoTutorialEl.classList.remove('hidden');
  if (ovoTutTitle) ovoTutTitle.focus();
}

function hideOvoTutorial(restoreFocus = true) {
  if (!ovoTutorialEl) return;
  const wasOpen = !ovoTutorialEl.classList.contains('hidden');
  ovoTutorialEl.classList.add('hidden');
  if (wasOpen && restoreFocus) {
    const visible = el => !!el && el.isConnected && el.offsetParent !== null;
    const target = visible(ovoTutOpener) ? ovoTutOpener : (visible(ovoTutorialButton) ? ovoTutorialButton : null);
    if (target) target.focus();
  }
  ovoTutOpener = null;
}

function dismissOvoTutorial() {
  rememberOvoTutorial();
  hideOvoTutorial();
}

function startOvoPractice() {
  rememberOvoTutorial();
  hideOvoTutorial(false);
  ovoCoachStep = 0;
  renderOvoCoach();
  if (ovoCoach) {
    ovoCoach.classList.remove('hidden');
    if (ovoCoachDone) ovoCoachDone.focus();
  }
}

function renderOvoCoach() {
  if (!ovoCoach) return;
  const step = OVO_COACH_STEPS[ovoCoachStep] || OVO_COACH_STEPS[0];
  ovoCoachTitle.textContent = step.title;
  ovoCoachText.textContent = step.text;
  ovoCoachDone.textContent = ovoCoachStep >= OVO_COACH_STEPS.length - 1 ? 'BİTİR' : 'YAPTIM';
}

function closeOvoCoach(restoreFocus = true) {
  if (!ovoCoach) return;
  const wasOpen = !ovoCoach.classList.contains('hidden');
  ovoCoach.classList.add('hidden');
  if (wasOpen && restoreFocus && ovoTutorialButton) ovoTutorialButton.focus();
}

if (ovoTutNext) ovoTutNext.addEventListener('click', () => {
  if (ovoTutStep >= OVO_TUTORIAL.length - 1) startOvoPractice();
  else { ovoTutStep++; renderOvoTutorial(); }
});
if (ovoTutPrev) ovoTutPrev.addEventListener('click', () => {
  if (ovoTutStep <= 0) return;
  ovoTutStep--;
  renderOvoTutorial();
});
if (ovoTutSkip) ovoTutSkip.addEventListener('click', dismissOvoTutorial);
if (ovoTutorialButton) ovoTutorialButton.addEventListener('click', () => openOvoTutorial(ovoTutorialButton));
if (ovoCoachDone) ovoCoachDone.addEventListener('click', () => {
  if (ovoCoachStep >= OVO_COACH_STEPS.length - 1) closeOvoCoach();
  else { ovoCoachStep++; renderOvoCoach(); }
});
if (ovoCoachClose) ovoCoachClose.addEventListener('click', () => closeOvoCoach());

// Rehber açıkken Escape kapatır, Tab diyaloğun düğmeleri arasında döner.
// Pratik kartı modal değil; yine de Escape ile kapanması beklenir.
document.addEventListener('keydown', e => {
  if (!ovoTutorialEl || ovoTutorialEl.classList.contains('hidden')) {
    if ((e.key === 'Escape' || e.key === 'Esc') && ovoCoach && !ovoCoach.classList.contains('hidden')) {
      e.preventDefault();
      closeOvoCoach();
    }
    return;
  }
  if (e.key === 'Escape' || e.key === 'Esc') {
    e.preventDefault();
    e.stopPropagation();
    dismissOvoTutorial();
    return;
  }
  if (e.key !== 'Tab') return;
  const items = Array.from(ovoTutorialEl.querySelectorAll('button')).filter(button => !button.disabled);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === ovoTutTitle)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});
document.getElementById('backToSiteMenu').addEventListener('click', returnToSite);
document.getElementById('backToSiteOver').addEventListener('click', returnToSite);
document.getElementById('exitGameBtn').addEventListener('click', returnToSite);
if (fullscreenButton) fullscreenButton.addEventListener('click', () => requestMobileFullscreen().finally(() => { resize(); syncDevicePresentation(); }));
const rotateBackButton = document.getElementById('rotateBackButton');
if (rotateBackButton) rotateBackButton.addEventListener('click', returnToSite);

/* ----------------------- site canlılık katmanı -------------------- */

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;

// Aynı karede en fazla bir kez çalışan küçük zamanlayıcı.
function rafThrottle(paint) {
  let queued = false;
  return () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; paint(); });
  };
}

// 1) Üstteki ilerleme çubuğu ve kaydırınca koyulaşan başlık.
const scrollProgressEl = document.getElementById('scrollProgress');
const paintScroll = rafThrottle(() => {
  const y = window.scrollY || 0;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  if (scrollProgressEl) scrollProgressEl.style.transform = `scaleX(${clamp(y / max, 0, 1).toFixed(4)})`;
  document.body.classList.toggle('is-scrolled', y > 24);
});
addEventListener('scroll', paintScroll, { passive: true });
addEventListener('resize', paintScroll);
paintScroll();

// 2) Bölümler ve kartlar kaydırınca yumuşakça belirsin.
const REVEAL_SELECTOR = '.section-kicker,.section-title-line,.section-heading-row,' +
  '.game-card,.about-strip,.feature-card,.control-block,.developer-panel,' +
  '.final-cta h2,.final-cta p,.final-cta .primary-button';
if (!reduceMotion && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('reveal-ready');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  document.querySelectorAll(REVEAL_SELECTOR).forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--reveal-delay', `${(i % 6) * .05}s`);
    observer.observe(el);
  });
  // Oyun kartonları da site kaydırınca belirsin.
  document.querySelectorAll('.game-card').forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--reveal-delay', `${(i % 3) * .05}s`);
    observer.observe(el);
  });
}

// 3) Kahraman görselinde imleci takip eden ışık ve hafif eğim.
const heroArt = document.querySelector('.hero-art');
if (heroArt && finePointer && !reduceMotion) {
  const rest = { x: .76, y: .8 };
  const spot = { x: rest.x, y: rest.y };
  const paintHero = rafThrottle(() => {
    heroArt.style.setProperty('--spot-x', `${(spot.x * 100).toFixed(1)}%`);
    heroArt.style.setProperty('--spot-y', `${(spot.y * 100).toFixed(1)}%`);
    heroArt.style.setProperty('--tilt-x', `${((spot.y - .5) * -5).toFixed(2)}deg`);
    heroArt.style.setProperty('--tilt-y', `${((spot.x - .5) * 7).toFixed(2)}deg`);
  });
  const aim = (x, y) => { spot.x = x; spot.y = y; paintHero(); };
  heroArt.addEventListener('pointermove', e => {
    const rect = heroArt.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    aim(clamp((e.clientX - rect.left) / rect.width, 0, 1), clamp((e.clientY - rect.top) / rect.height, 0, 1));
  });
  heroArt.addEventListener('pointerleave', () => aim(rest.x, rest.y));
}

/* ------------------------------ yapay zekâ ------------------------ */

function nearestPlayerPoint(from) {
  let best = null, bestDist = Infinity;
  players.forEach(player => {
    if (!player.alive) return;
    const d = dist(from, player.spine[0]);
    if (d < bestDist) { bestDist = d; best = player.spine[0]; }
  });
  return best;
}

function botDirection(bot) {
  const head = bot.spine[0];
  let target = foods[bot.targetIndex % Math.max(1, foods.length)] || head;
  const prey = nearestPlayerPoint(head);
  if (prey && dist(head, prey) < 300 * worldScale) target = prey;

  const targetDir = norm(sub(target, head));
  const cur = norm(bot.aiDirection || bot.dir);
  const preySpines = players.filter(p => p.alive).map(p => p.spine);
  const otherSpines = bots.filter(o => o !== bot && o.alive).map(o => o.spine);
  const bossSpines = boss && boss.alive ? [boss.spine] : [];
  let best = cur, bestScore = -Infinity;

  for (const angle of [-75, -50, -30, -15, 0, 15, 30, 50, 75]) {
    const d = rotate(cur, angle);
    let s = (d.x * targetDir.x + d.y * targetDir.y) * 48 + (d.x * cur.x + d.y * cur.y) * 16;
    for (const ahead of [35, 70, 110, 145].map(n => n * worldScale)) {
      const p = add(head, mul(d, ahead));
      const margin = Math.min(
        p.x - arenaRect.x, arenaRect.x + arenaRect.w - p.x,
        p.y - arenaRect.y, arenaRect.y + arenaRect.h - p.y
      );
      const edge = 65 * worldScale;
      if (margin < edge) s -= (edge - margin) * 1.25;
      for (const mine of mines) {
        const dm = dist(p, mine);
        if (dm < edge) s -= (edge - dm) * 1.4;
      }
      for (const other of [...preySpines, ...otherSpines, ...bossSpines]) {
        for (const seg of other) {
          const dd = dist(p, seg), bodyGap = 34 * worldScale;
          if (dd < bodyGap) s -= (bodyGap - dd) * 1.7;
        }
      }
      for (const seg of bot.spine.slice(5)) {
        const dd = dist(p, seg), selfGap = 25 * worldScale;
        if (dd < selfGap) s -= (selfGap - dd) * 2;
      }
    }
    s += (dist(head, target) - dist(add(head, mul(d, 70 * worldScale)), target)) * .08;
    if (s > bestScore) { bestScore = s; best = d; }
  }
  return norm(best);
}

function updateBot(bot) {
  if (!bot.alive) {
    bot.respawn++;
    if (bot.respawn >= bot.delay) {
      const p = randomArenaPoint(100);
      bot.spine = makeSpine(p, 14, 12 * worldScale);
      bot.alive = true; bot.respawn = 0; bot.dir = V(0, -1);
      bot.aiTimer = 0; bot.aiDirection = V(0, -1);
      bot.legs.forEach(leg => { leg.foot = { ...p }; });
    }
    return;
  }

  bot.speed = (empTimer > 0 ? 5 : 10.5) * (slowTimer > 0 ? .45 : 1) * worldScale;
  // Bot yönü her 4 oyun karesinde bir hesaplanır.
  if (bot.aiTimer <= 0) { bot.aiDirection = botDirection(bot); bot.aiTimer = 4; }
  else bot.aiTimer--;

  const desired = { ...bot.aiDirection };
  const head = bot.spine[0];
  const m = 80 * worldScale;
  if (head.x < arenaRect.x + m) desired.x += (arenaRect.x + m - head.x) / 20;
  if (head.x > arenaRect.x + arenaRect.w - m) desired.x -= (head.x - (arenaRect.x + arenaRect.w - m)) / 20;
  if (head.y < arenaRect.y + m) desired.y += (arenaRect.y + m - head.y) / 20;
  if (head.y > arenaRect.y + arenaRect.h - m) desired.y -= (head.y - (arenaRect.y + arenaRect.h - m)) / 20;

  bot.dir = norm(lerpV(bot.dir, norm(desired), .28));
  bot.spine[0] = lerpV(head, add(head, mul(bot.dir, bot.speed)), .35);

  const obstacles = [
    ...players.filter(p => p.alive).map(p => p.spine),
    ...bots.filter(o => o !== bot && o.alive).map(o => o.spine),
    ...(boss && boss.alive ? [boss.spine] : [])
  ];
  for (const other of obstacles) {
    if (other.some(p => dist(bot.spine[0], p) < 12)) {
      bot.alive = false; bot.respawn = 0;
      spawnParticle(bot.spine[0], bot.bodyColor, 10);
      break;
    }
  }

  followSpine(bot.spine, 12 * worldScale);
  for (const leg of bot.legs) {
    if (leg.idx >= bot.spine.length) continue;
    const a = bot.spine[leg.idx];
    const d = norm(sub(bot.spine[leg.idx - 1], a));
    const side = V(-d.y * leg.side, d.x * leg.side);
    leg.foot = lerpV(leg.foot, add(a, mul(side, 19 * worldScale * (isMobileLayout() ? .78 : 1))), .25);
  }

  for (let i = 0; i < foods.length; i++) {
    if (dist(bot.spine[0], foods[i]) < 20) {
      bot.score++;
      foods[i] = newFood();
      bot.spine.push({ ...bot.spine[bot.spine.length - 1] });
      break;
    }
  }
}

function updateBoss() {
  if (!boss || !boss.alive) return;
  const b = boss;
  const target = nearestPlayerPoint(b.spine[0]) || V(W / 2, H * .3);
  b.phase = b.hp <= 3 ? 3 : b.hp <= 7 ? 2 : 1;
  if (b.hitCooldown > 0) b.hitCooldown--;
  if (b.flash > 0) b.flash--;
  if (b.spawnGrace > 0) b.spawnGrace--;
  const head = b.spine[0];
  b.speed = Math.min(6.5, (3.6 + (b.level - 1) * .35) * (1 + .12 * (b.phase - 1))) * (slowTimer > 0 ? .45 : 1) * worldScale;
  b.turn += .055 * b.phase;

  if (b.state === 'warning') {
    b.timer--;
    b.attackDir = norm(sub(target, head));
    if (b.timer <= 0) {
      b.state = 'charge';
      b.timer = 24 + b.phase * 4;
      b.attackDir = norm(sub(target, head));
    }
  } else if (b.state === 'charge') {
    b.spine[0] = add(head, mul(b.attackDir, (9 + b.phase * 1.7) * worldScale));
    if (--b.timer <= 0) { b.state = 'recover'; b.timer = 38; }
  } else if (b.state === 'recover') {
    if (--b.timer <= 0) { b.state = 'stalk'; b.cooldown = Math.max(75, 150 - b.phase * 22); }
  } else {
    const d = norm(sub(target, head));
    const side = mul(V(-d.y, d.x), Math.sin(b.turn) * .28);
    b.spine[0] = add(head, mul(norm(add(d, side)), b.speed));
    if (b.cooldown > 0) b.cooldown--;
    if (b.cooldown <= 0) {
      b.state = 'warning';
      b.timer = b.phase === 1 ? 42 : b.phase === 2 ? 34 : 28;
    }
  }

  b.spine[0].x = clamp(b.spine[0].x, 35, W - 35);
  b.spine[0].y = clamp(b.spine[0].y, 75, H - 35);

  for (const mine of [...mines]) {
    if (dist(b.spine[0], mine) < 35 * b.scale) {
      b.hp = Math.max(0, b.hp - 1);
      mines.splice(mines.indexOf(mine), 1);
      let p = randomArenaPoint(55);
      if (dist(p, b.spine[0]) < 100) p = randomArenaPoint(55);
      mines.push({ x: p.x, y: p.y, ph: rand(0, TAU) });
      b.flash = 8;
      if (b.hp <= 0) b.alive = false;
      break;
    }
  }

  // Şok mayınları: oyuncuya dokunmak zararsız, boss'un üzerine çarpması can götürür.
  const shockReach = (16 + 13 * b.scale) * worldScale * entityScale + 6;
  for (const shock of shockMines) {
    if (shock.hit > 0) { shock.hit--; continue; }
    if (dist(b.spine[0], shock) >= shockReach) continue;
    b.hp = Math.max(0, b.hp - 3);
    b.flash = 12;
    ring(shock, '#7cf7ff', 'BOSS -3', 130);
    spawnParticle(shock, '#9ff6ff', 28);
    shake = Math.max(shake, 10);
    flash = Math.max(flash, .5);
    sound(90, .3, 'sawtooth', 240, .085);
    Object.assign(shock, newShockMine(b.spine[0]), { hit: 40 });
    if (b.hp <= 0) b.alive = false;
    break;
  }

  followSpine(b.spine, b.spacing);
  for (const leg of b.legs) {
    if (leg.idx >= b.spine.length) continue;
    const a = b.spine[leg.idx];
    const d = norm(sub(b.spine[leg.idx - 1], a));
    leg.foot = lerpV(leg.foot, add(a, mul(V(-d.y * leg.side, d.x * leg.side), 30 * worldScale * (isMobileLayout() ? .8 : 1))), .25);
  }
}

/* ----------------------------- oyuncular --------------------------- */

function dashFor(player) {
  if (state !== 'game' || !player || !player.alive) return;
  if (player.dashCooldown > 0) return;
  player.dashTimer = 12;
  player.dashCooldown = 60;
  if (tutorial) tutProgress.dash = true;
  sound(500, .18, 'square', 400);
}

function stepPlayer(player) {
  if (!player.alive) return;

  if (player.grace > 0) player.grace--;
  if (player.dashTimer > 0) player.dashTimer--;
  if (player.dashCooldown > 0) player.dashCooldown--;
  if (player.speedTimer > 0) player.speedTimer--;
  if (player.shieldTimer > 0) player.shieldTimer--;
  if (player.magnetTimer > 0) player.magnetTimer--;
  if (player.comboTimer > 0 && --player.comboTimer === 0) player.combo = 0;

  const head = player.spine[0];
  const move = V(0, 0);
  const joy = joyState[player.index] || joyState[0];
  const joyPower = Math.min(1, Math.hypot(joy.x, joy.y));

  // Her oyuncu yalnızca kendi tuş bloğuna tepki verir (bkz. KEYMAP).
  const bind = keyBindings(player.index);
  if (isDown(bind.left)) move.x--;
  if (isDown(bind.right)) move.x++;
  if (isDown(bind.up)) move.y--;
  if (isDown(bind.down)) move.y++;

  // Dokunmatik joystick klavyeyle aynı yöne eklenir; çubuğu basılı tutmak yeterli.
  if (joyPower > 0) { move.x += joy.x; move.y += joy.y; }
  let hasInput = len(move) > 0;

  // Tek oyunculu masaüstü modunda fare de yön verir.
  if (!hasInput && player.index === 0 && mode === 'solo' && !IS_TOUCH_DEVICE) {
    const toMouse = sub(mouse, head);
    if (len(toMouse) > 6) { move.x = toMouse.x; move.y = toMouse.y; hasInput = true; }
  }

  if (hasInput && len(move) > 0) player.dir = norm(move);

  const dir = player.dir || V(0, -1);
  const speedMult = player.dashTimer > 0 ? 3.2 : player.speedTimer > 0 ? 1.5 : 1;
  // Girdi yokken oyuncu kendi kendine süzülüp arenadan çıkmasın (2 kişilik mobilde
  // iki oyuncu da hiç dokunmadan yukarı kayıyordu). DASH girdi olmadan da hareket ettirir.
  const moving = hasInput || player.dashTimer > 0;
  // Joystick merkeze yakınken daha yavaş, kenara doğru tam hız.
  const inputPower = joyPower > 0 ? clamp(joyPower, .6, 1) : 1;
  const speed = 18 * worldScale * speedMult * (moving ? inputPower : 0);
  const target = add(head, mul(dir, speed));
  const ease = player.dashTimer > 0 ? .3 : hasInput ? .35 : .22;
  player.spine[0] = lerpV(head, target, ease);
  followSpine(player.spine, playerSpacing);

  for (const leg of player.legs) {
    if (leg.idx >= player.spine.length) continue;
    const a = player.spine[leg.idx];
    const d = norm(sub(player.spine[leg.idx - 1], a));
    const side = V(-d.y * leg.side, d.x * leg.side);
    const foot = add(a, mul(side, 42 * worldScale * (isMobileLayout() ? .78 : 1)));
    leg.foot = lerpV(leg.foot, foot, .2);
  }

  if (player.dashTimer > 0 && frame % 2 === 0) {
    spawnParticle(player.spine[player.spine.length - 1], player.headColor, 1);
  }

  if (player.magnetTimer > 0) {
    for (const f of foods) {
      const d = sub(head, f), l = len(d);
      if (l > 1 && l < 360 * worldScale) {
        const pull = norm(d);
        f.x += pull.x * Math.min(2.4 * worldScale, l);
        f.y += pull.y * Math.min(2.4 * worldScale, l);
      }
    }
  }
}

function killPlayer(player, cause = 'arena') {
  if (!player.alive || immortal || player.grace > 0) return;
  player.alive = false;
  player.deadAt = frame;
  player.deathCause = DEATH_LABELS[cause] || DEATH_LABELS.arena;
  spawnParticle(player.spine[0], player.bodyColor, 26);
  spawnParticle(player.spine[0], '#ffffff', 10);
  ring(player.spine[0], '#ff5f7a', '', 120);
  shake = 12; flash = .4;
  sound(210, .28, 'sawtooth', 70);

  if (mode === 'duo') toast(`${player.name.toUpperCase()} ELENDİ / ${player.deathCause}`);
  endGame();
}

// Çarpışma yarıçapları görsel boyutlardan türetilir: yılan kafası + mayın/lazer
// yarısı. Böylece küçülen görsellerle temas sınırı aynı yere denk gelir.
function headHitRadius() {
  const size = worldScale * entityScale;
  return 6.2 * size + (isMobileLayout() ? 2.5 : 4);
}

function mineHitRadius() {
  return headHitRadius() + 13 * worldScale * entityScale;
}

function laserHitRadius() {
  return headHitRadius() + Math.max(1.5, 4 * worldScale * entityScale);
}

function checkHazards(player) {
  // Öğretici turda eleme yok: oyuncu sakin sakin adımları deniyor.
  if (tutorial) return;
  if (!player.alive || player.grace > 0 || player.shieldTimer > 0) return;
  const head = player.spine[0];

  if (!pointInArena(head)) {
    player.outsideFrames++;
    if (player.outsideFrames >= 120 && player.dashTimer <= 0) { killPlayer(player, 'arena'); return; }
  } else player.outsideFrames = 0;

  if (!isMobileLayout() &&
    (head.x <= 10 || head.x >= W - 10 || head.y <= 10 || head.y >= H - 10) &&
    player.dashTimer <= 0) { killPlayer(player, 'border'); return; }

  if (player.dashTimer > 0) return;

  const mineReach = mineHitRadius();
  for (const mine of mines) if (dist(head, mine) < mineReach) { killPlayer(player, 'mine'); return; }
  for (const bot of bots) if (bot.alive && bot.spine.some(p => dist(head, p) < 14)) { killPlayer(player, 'bot'); return; }
  for (const laser of lasers) if (laser.isActive && frame > 180 && laserHit(head, laser.a, laser.b)) { killPlayer(player, 'laser'); return; }
  if (mode === 'duo') {
    for (const other of players) {
      if (other !== player && other.alive && other.spine.some(p => dist(head, p) < 14)) {
        killPlayer(player, 'player');
        return;
      }
    }
  }
}

function interactBoss() {
  if (!boss || !boss.alive) return;
  const b = boss;
  for (const player of players) {
    if (!player.alive || player.grace > 0 || player.shieldTimer > 0) continue;
    const bd = Math.min(...b.spine.map(p => dist(player.spine[0], p)));
    if (player.dashTimer > 0 && bd < 34 && b.hitCooldown === 0) {
      b.hp = Math.max(0, b.hp - (b.phase === 3 ? 2 : 1));
      b.hitCooldown = 32;
      b.flash = 10;
      ring(b.spine[0], '#ffbe28', 'VURUŞ!');
      spawnParticle(b.spine[0], '#ff9c32', 12);
      shake = Math.max(shake, 6);
      sound(180, .1, 'square', 90);
      if (b.hp <= 0) b.alive = false;
      break;
    }
    if (bd < 16 && player.dashTimer <= 0 && b.spawnGrace <= 0) { killPlayer(player, 'boss'); break; }
  }
}

function collectFood(player) {
  if (!player.alive) return;
  for (let i = 0; i < foods.length; i++) {
    if (dist(player.spine[0], foods[i]) >= 20) continue;
    player.combo++;
    player.comboTimer = 150;
    player.comboBest = Math.max(player.comboBest, player.combo);
    const mult = Math.min(5, 1 + Math.floor((player.combo - 1) / 3));
    const points = (tenfold ? 10 : 1) * mult;
    player.score += points;
    ring(foods[i], '#ffd232', `+${points}`, 42);
    if (player.combo >= 2) ring(player.spine[0], '#3cffd2', `COMBO x${mult}`, 55);
    spawnParticle(foods[i], '#ffd232', 5);
    foods[i] = newFood();
    player.spine.push({ ...player.spine[player.spine.length - 1] });
    eatSound(player.combo);
    if (tutorial) tutProgress.food++;
    return;
  }
}

// Toplama mesafesi görselin dış kenarından türetilir: 23 birim gövde
// + 3 birim nabız payı + 14 birim altıgen halka. Mobilde ikon küçüldüğü
// için mesafe de daralır; "görselden uzaktan aldı" hissi kalmaz.
function powerupPickupRadius() {
  return 40 * worldScale * entityScale + (isMobileLayout() ? 7 : 5);
}

function collectPowerups(player) {
  if (!player.alive) return;
  const reach = powerupPickupRadius();
  for (const powerup of [...powerups]) {
    if (dist(player.spine[0], powerup.p) >= reach) continue;
    ring(powerup.p, powerup.color, `${powerup.type} ALINDI!`, 100);
    spawnParticle(powerup.p, powerup.color, 16);

    switch (powerup.type) {
      case 'SPEED': player.speedTimer = 300; pickupText = 'HIZ: Hareket hızını %50 artırır (5 sn)'; break;
      case 'SHIELD': player.shieldTimer = 300; pickupText = 'KALKAN: Gövde, arena ve lazer koruması (5 sn)'; break;
      case 'BONUS': player.score += 15; pickupText = 'BONUS: Anlık +15 puan'; break;
      case 'MAGNET': player.magnetTimer = 420; pickupText = 'MIKNATIS: Yiyecekleri çeker (7 sn)'; break;
      case 'EMP': empTimer = 300; pickupText = 'EMP: Botları yavaşlatır (5 sn)'; break;
      case 'NOVA': {
        const cleared = mines.filter(m => dist(player.spine[0], m) <= 260);
        player.score += cleared.length * 5;
        cleared.forEach(m => spawnParticle(m, '#f5f5ff', 5));
        mines = mines.filter(m => dist(player.spine[0], m) > 260);
        pickupText = `NOVA: ${cleared.length} mayın temizlendi, +${cleared.length * 5} puan`;
        break;
      }
      case 'SLOW': slowTimer = 300; pickupText = 'ZAMAN YAVAŞ: Botlar ve boss yavaşlar (5 sn)'; break;
    }

    pickupTimer = 180;
    powerups.splice(powerups.indexOf(powerup), 1);
    powerups.push(makePower());
    sound(140, .28, 'sine', 260);
    toast(pickupText);
    if (tutorial) tutProgress.power = true;
    return;
  }
}

/* ---------------------------- çarpışma ---------------------------- */

function laserHit(p, a, b) {
  const ab = sub(b, a);
  const den = ab.x * ab.x + ab.y * ab.y;
  const reach = laserHitRadius();
  if (!den) return dist(p, a) < reach;
  const t = clamp(((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / den, 0, 1);
  return dist(p, add(a, mul(ab, t))) < reach;
}

/* ----------------------------- güncelleme -------------------------- */

function updateLasers() {
  if (slowTimer > 0 && frame % 2 === 1) return;
  const minX = arenaRect.x + 28, maxX = arenaRect.x + arenaRect.w - 28;
  const minY = arenaRect.y + 28, maxY = arenaRect.y + arenaRect.h - 28;
  lasers.forEach(laser => {
    laser.timer++;
    if (laser.timer % 180 === 0) {
      if (Math.random() < .5) {
        const y = rand(minY, Math.max(minY + 10, maxY));
        laser.a = V(minX, y); laser.b = V(maxX, y);
      } else {
        const x = rand(minX, Math.max(minX + 10, maxX));
        laser.a = V(x, minY); laser.b = V(x, maxY);
      }
    }
    const cycle = laser.timer % (laser.active + laser.off);
    laser.isActive = cycle < laser.active;
    laser.charge = !laser.isActive && cycle > laser.active + laser.off - 34;
  });
}

function update() {
  if (state !== 'game' || paused) return;
  frame++;

  const elapsed = frame / 60;
  // Öğretici turda arena sabit kalır; asıl turda ilk 45 saniye sabit, sonra yavaş daralır.
  if (tutorial) {
    arenaStage = 0;
    arenaRect = initialArenaRect();
  } else {
    const shrinkStep = 45;
    const shrinkLimit = Math.min(W, H) * .28;
    const shrinkInterval = 24;
    arenaStage = elapsed < 45 ? 0 : Math.min(1 + Math.floor((elapsed - 45) / shrinkInterval), Math.max(1, Math.floor(shrinkLimit / shrinkStep)));
    const inset = Math.min(arenaStage * shrinkStep, shrinkLimit);
    const baseArena = initialArenaRect();
    const nextRect = {
      x: baseArena.x + inset,
      y: baseArena.y + inset,
      w: Math.max(100, baseArena.w - inset * 2),
      h: Math.max(100, baseArena.h - inset * 2)
    };
    if (nextRect.w !== arenaRect.w) { shake = Math.max(shake, 4); }
    arenaRect = nextRect;
  }

  if (arenaStage > 0 && frame % 120 === 0) {
    foods = foods.map(f => pointInArena(f) ? f : newFood());
    mines = mines.map(m => pointInArena(m) ? m : newMine());
    shockMines = shockMines.map(m => pointInArena(m) ? m : newShockMine());
    powerups.forEach(p => { if (!pointInArena(p.p)) p.p = randomArenaPoint(); });
  }

  if (!tutorial && !bossesOff && leadScore() >= nextBossScore && (!boss || (!boss.alive && boss.rewarded))) {
    const level = spawnBoss();
    toast(`CYBER BOSS ${level} GELDİ!`);
  }

  bots.forEach(updateBot);
  updateBoss();

  if (boss && !boss.alive && !boss.rewarded) {
    boss.rewarded = true;
    const point = boss.spine[0];
    players.forEach(player => { if (player.alive) player.score += 200; });
    nextBossScore = leadScore() + 150;
    shockMines = [];
    ring(point, '#ff466a', 'BOSS YENİLDİ +200', 190);
    spawnParticle(point, '#ff466a', 28);
    for (let i = 0; i < 8; i++) foods.push(foodNear(point));
    shake = Math.max(shake, 8);
    sound(300, .3, 'sine', 600);
    unlockAchievement('boss_slayer');
  }

  updateLasers();
  players.forEach(stepPlayer);
  players.forEach(checkHazards);
  interactBoss();
  players.forEach(collectFood);
  players.forEach(collectPowerups);
  updateTutorial();

  if (empTimer > 0) empTimer--;
  if (slowTimer > 0) slowTimer--;
  if (pickupTimer > 0) pickupTimer--;
  if (toastTimer > 0 && --toastTimer === 0) toastEl.style.opacity = '0';

  if (leadScore() >= 50) unlockAchievement('first_score');
  if (players.some(p => p.combo >= 5)) unlockAchievement('combo_master');
  if (frame >= 3600) unlockAchievement('survivor_60');

  particles.forEach(p => { p.p = add(p.p, p.v); p.life--; p.v.x *= .985; p.v.y *= .985; });
  particles = particles.filter(p => p.life > 0).slice(-MAX_PARTICLES);
  effects.forEach(e => e.life--);
  effects = effects.filter(e => e.life > 0).slice(-MAX_EFFECTS);

  if (shake > .3) shake *= .88; else shake = 0;
  if (flash > 0) flash *= .9; else flash = 0;

  // Yeni değerler HUD'da ve site vitrininde tutarlı kalsın.
  score = leadScore();
  combo = players[0] ? players[0].combo : 0;
  comboTimer = players[0] ? players[0].comboTimer : 0;
  comboBest = players[0] ? players[0].comboBest : 0;
  outsideFrames = players[0] ? players[0].outsideFrames : 0;
}

/* ----------------------------- çizim ------------------------------ */

function drawSpine(spine, bodyColor, headColor, r = 6, glow = true) {
  const compact = isMobileLayout();
  const outline = compact ? 1.25 : 2;
  const minRadius = compact ? 2 : 3;
  const headExtra = compact ? 2.5 : 4;
  const segRadius = i => i === 0 ? r + headExtra : Math.max(minRadius, r - i * (compact ? .1 : .12));

  if (glow) {
    ctx.save();
    ctx.shadowBlur = compact ? 10 : 18;
    ctx.shadowColor = withAlpha(headColor, .65);
    for (let i = Math.min(4, spine.length - 1); i >= 0; i--) {
      const p = spine[i];
      ctx.fillStyle = i === 0 ? headColor : bodyColor;
      ctx.beginPath(); ctx.arc(p.x, p.y, segRadius(i), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  for (let i = spine.length - 1; i >= (glow ? 5 : 0); i--) {
    const p = spine[i];
    const rad = segRadius(i);
    ctx.fillStyle = 'rgba(4,10,16,.88)';
    ctx.beginPath(); ctx.arc(p.x, p.y, rad + outline, 0, TAU); ctx.fill();
    ctx.fillStyle = i === 0 ? headColor : bodyColor;
    ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, TAU); ctx.fill();
  }

  // Yön ve gözler: gövdenin nereye gittiği ilk iki boğumdan okunur.
  const head = spine[0];
  const neck = spine[Math.min(1, spine.length - 1)] || head;
  const forward = norm(sub(head, neck));
  const side = V(-forward.y, forward.x);
  const eyeR = Math.max(1.6, r * .24);
  for (const s of [-1, 1]) {
    const ex = head.x + forward.x * r * .2 + side.x * s * r * .46;
    const ey = head.y + forward.y * r * .2 + side.y * s * r * .46;
    ctx.fillStyle = '#f7ffff';
    ctx.beginPath(); ctx.arc(ex, ey, eyeR, 0, TAU); ctx.fill();
    ctx.fillStyle = '#08131f';
    ctx.beginPath(); ctx.arc(ex + forward.x * eyeR * .45, ey + forward.y * eyeR * .45, eyeR * .55, 0, TAU); ctx.fill();
  }
}

function drawLegs(spine, legs, color, width = 3) {
  for (const leg of legs) {
    if (leg.idx >= spine.length) continue;
    const a = spine[leg.idx];
    const mid = lerpV(a, leg.foot, .5);
    mid.y -= 6 * leg.side;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(mid.x, mid.y);
    ctx.lineTo(leg.foot.x, leg.foot.y);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(leg.foot.x, leg.foot.y, width + 1, 0, TAU); ctx.fill();
  }
  ctx.lineCap = 'butt';
}

function text(str, x, y, size = 14, color = '#effaff', align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px "Segoe UI", Arial, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function rounded(x, y, w, h, r, fill, stroke = null) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}

function drawArena() {
  ctx.save();
  ctx.fillStyle = 'rgba(255,35,55,.16)';
  ctx.beginPath();
  ctx.rect(-6000, -6000, 12000, 12000);
  ctx.rect(arenaRect.x, arenaRect.y, arenaRect.w, arenaRect.h);
  ctx.fill('evenodd');
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = withAlpha(theme.border, .85);
  ctx.lineWidth = 3;
  ctx.shadowBlur = 16;
  ctx.shadowColor = withAlpha(theme.border, .55);
  ctx.strokeRect(arenaRect.x, arenaRect.y, arenaRect.w, arenaRect.h);
  ctx.restore();

  const bracket = 30;
  const corners = [
    [arenaRect.x, arenaRect.y, 1, 1],
    [arenaRect.x + arenaRect.w, arenaRect.y, -1, 1],
    [arenaRect.x, arenaRect.y + arenaRect.h, 1, -1],
    [arenaRect.x + arenaRect.w, arenaRect.y + arenaRect.h, -1, -1]
  ];
  ctx.strokeStyle = withAlpha(theme.head, .95);
  ctx.lineWidth = 5;
  ctx.lineCap = 'square';
  corners.forEach(([x, y, sx, sy]) => {
    ctx.beginPath();
    ctx.moveTo(x + sx * bracket, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * bracket);
    ctx.stroke();
  });
  ctx.lineCap = 'butt';
}

function drawFoods() {
  // Bütün arena nesneleri yılanlarla aynı görsel ölçeği kullanır.
  const size = worldScale * entityScale;
  foods.forEach(f => {
    const pulse = 1 + Math.sin(frame * .08 + f.ph) * .12;
    const radius = 9.6 * size * pulse;
    ctx.save();
    ctx.shadowBlur = 16;
    ctx.shadowColor = '#ffc800';
    ctx.fillStyle = '#ffd447';
    ctx.beginPath(); ctx.arc(f.x, f.y, radius, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.arc(f.x - radius * .3, f.y - radius * .3, radius * .28, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,40,.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(f.x, f.y, radius + 9 * size, 0, TAU); ctx.stroke();
  });
}

function drawMines() {
  const size = worldScale * entityScale;
  mines.forEach(mine => {
    const r = 13 * size;
    ctx.save();
    ctx.translate(mine.x, mine.y);
    ctx.rotate(frame * .02 + mine.ph);
    ctx.strokeStyle = 'rgba(255,90,110,.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * .9, Math.sin(a) * r * .9);
      ctx.lineTo(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5);
      ctx.stroke();
    }
    ctx.restore();

    const pr = r + Math.sin(frame * .1 + mine.ph) * 1.2;
    ctx.fillStyle = '#c83250';
    ctx.beginPath(); ctx.arc(mine.x, mine.y, pr, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff8da0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath(); ctx.arc(mine.x - pr * .3, mine.y - pr * .3, pr * .24, 0, TAU); ctx.fill();
  });
}

// Şok mayınları yalnızca boss turunda görünür; kırmızı mayınlardan rengi,
// hedef halkası ve "BOSS" etiketiyle ayrılır.
function drawShockMines() {
  if (!shockMines.length) return;
  const size = worldScale * entityScale;
  shockMines.forEach(mine => {
    const r = 16 * size * (1 + Math.sin(frame * .12 + mine.ph) * .1);

    ctx.save();
    ctx.strokeStyle = 'rgba(124,247,255,.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 7]);
    ctx.lineDashOffset = -frame * .7;
    ctx.beginPath(); ctx.arc(mine.x, mine.y, r * 2.1, 0, TAU); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(mine.x, mine.y);
    ctx.rotate(-frame * .045 + mine.ph);
    ctx.strokeStyle = 'rgba(255,158,60,.9)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.55, i * TAU / 4 + .16, i * TAU / 4 + 1.3);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.shadowBlur = 22;
    ctx.shadowColor = '#5ff0ff';
    ctx.fillStyle = '#0c3a49';
    ctx.beginPath(); ctx.arc(mine.x, mine.y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7cf7ff';
    ctx.beginPath(); ctx.arc(mine.x, mine.y, r * .6, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(233,255,255,.95)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mine.x, mine.y, r, 0, TAU); ctx.stroke();
    text('BOSS', mine.x, mine.y - r * 2.7, Math.max(7, 6 * size + 4), 'rgba(160,248,255,.9)', 'center', '900');
  });
}

function drawPowerups() {
  const size = worldScale * entityScale;
  powerups.forEach(powerup => {
    powerup.pulse += .06;
    const r = (23 + Math.sin(powerup.pulse) * 3) * size;

    // Dış hale: yetenekler arenada daha parlak ve daha büyük okunur.
    const halo = ctx.createRadialGradient(powerup.p.x, powerup.p.y, r * .5, powerup.p.x, powerup.p.y, r * 2.5);
    halo.addColorStop(0, withAlpha(powerup.color, .34));
    halo.addColorStop(.55, withAlpha(powerup.color, .14));
    halo.addColorStop(1, withAlpha(powerup.color, 0));
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(powerup.p.x, powerup.p.y, r * 2.5, 0, TAU); ctx.fill();

    ctx.save();
    ctx.translate(powerup.p.x, powerup.p.y);
    ctx.rotate(powerup.pulse * .4);
    ctx.strokeStyle = withAlpha(powerup.color, .8);
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 14;
    ctx.shadowColor = powerup.color;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      const x = Math.cos(a) * (r + 14 * size), y = Math.sin(a) * (r + 14 * size);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowBlur = 30;
    ctx.shadowColor = powerup.color;
    ctx.fillStyle = powerup.color;
    ctx.beginPath(); ctx.arc(powerup.p.x, powerup.p.y, r, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.fillStyle = 'rgba(255,255,255,.32)';
    ctx.beginPath();
    ctx.arc(powerup.p.x - r * .28, powerup.p.y - r * .32, r * .46, 0, TAU);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(powerup.p.x, powerup.p.y, r, 0, TAU); ctx.stroke();
    text(powerup.label, powerup.p.x, powerup.p.y + 4, Math.max(9, 18 * size), '#0b1622', 'center', '900');
  });
}

function drawLasers() {
  const size = worldScale * entityScale;
  const liveWidth = Math.max(3, 8 * size);
  const chargeWidth = Math.max(1.5, 3 * size);
  lasers.forEach(laser => {
    ctx.save();
    if (laser.isActive) {
      ctx.strokeStyle = 'rgba(255,22,78,.95)';
      ctx.lineWidth = liveWidth;
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#ff164e';
    } else if (laser.charge) {
      ctx.strokeStyle = 'rgba(255,180,30,.8)';
      ctx.lineWidth = chargeWidth;
      ctx.setLineDash([9, 10]);
    } else {
      ctx.strokeStyle = 'rgba(120,45,66,.45)';
      ctx.lineWidth = chargeWidth;
    }
    ctx.beginPath();
    ctx.moveTo(laser.a.x, laser.a.y);
    ctx.lineTo(laser.b.x, laser.b.y);
    ctx.stroke();
    ctx.restore();

    if (laser.isActive) {
      [laser.a, laser.b].forEach(p => {
        ctx.fillStyle = '#ff8b9d';
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(3, 9 * size), 0, TAU); ctx.fill();
      });
    }
  });
}

function drawBoss() {
  if (!boss || !boss.alive) return;

  drawLegs(boss.spine, boss.legs, boss.state === 'warning' ? '#ffb41e' : '#b00045', 4 * worldScale * entityScale);
  drawSpine(boss.spine, boss.bodyColor, boss.flash ? '#ffffff' : boss.headColor, 13 * boss.scale * worldScale * entityScale);

  if (boss.state === 'warning') {
    const head = boss.spine[0];
    const target = nearestPlayerPoint(head);
    if (!target) return;
    const lineEnd = add(head, mul(norm(sub(target, head)), 170 * worldScale));
    ctx.strokeStyle = 'rgba(255,71,47,.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(head.x, head.y);
    ctx.lineTo(lineEnd.x, lineEnd.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawPlayers() {
  players.forEach(player => {
    if (!player.alive) return;
    const head = player.spine[0];

    drawLegs(player.spine, player.legs, player.bodyColor, 2.6 * worldScale * entityScale);
    drawSpine(player.spine, player.bodyColor, player.headColor, 6.2 * worldScale * entityScale);

    if (player.shieldTimer > 0 || player.dashTimer > 0) {
      ctx.strokeStyle = player.dashTimer > 0 ? '#ff4fe0' : withAlpha('#5fe3ff', .9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 22 * entityScale, 0, TAU);
      ctx.stroke();
    }

    if (mode === 'duo') {
      text(player.index === 0 ? 'P1' : 'P2', head.x, head.y - 22, 11, withAlpha(player.headColor, .95), 'center', '900');
    }
    if (player.combo >= 2 && player.comboTimer > 0) {
      const mult = Math.min(5, 1 + Math.floor((player.combo - 1) / 3));
      text(`x${mult}`, head.x, head.y - 38, 13, '#46ffd2', 'center', '900');
    }
    if (player.outsideFrames > 0) {
      text('DÖN!', head.x, head.y - 52, 12, '#ff697d', 'center', '900');
    }
  });
}

// Arka plan (renk geçişi + ortam ışığı) her karede yeniden üretilmez;
// yalnızca ölçü, tema veya piksel oranı değişince bir kez çizilip önbelleğe
// alınır. Böylece her karede iki tam ekran gradyan oluşturma yükü kalkar.
let bgLayer = null;
function backgroundLayer() {
  const key = `${W}x${H}x${themeIndex}x${dpr}`;
  if (bgLayer && bgLayer.key === key) return bgLayer.canvas;
  const layer = document.createElement('canvas');
  // Ana canvas ile birebir aynı piksel ölçüsü: aksi halde yarım piksel
  // ölçekleme için yeniden örnekleme yapılır.
  layer.width = Math.floor(W * dpr);
  layer.height = Math.floor(H * dpr);
  const g = layer.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, theme.bg);
  bg.addColorStop(1, '#05070c');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const ambient = g.createRadialGradient(W * .5, H * .38, 0, W * .5, H * .38, Math.max(W, H) * .7);
  ambient.addColorStop(0, withAlpha(theme.head, .09));
  ambient.addColorStop(.55, withAlpha(theme.bg, .0));
  ambient.addColorStop(1, 'rgba(0,0,0,.45)');
  g.fillStyle = ambient;
  g.fillRect(0, 0, W, H);

  bgLayer = { key, canvas: layer };
  return layer;
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(backgroundLayer(), 0, 0, W, H);

  // Izgara tek yol halinde çizilir: onlarca ayrı stroke yerine iki stroke.
  const offset = (frame * .5) % 40;
  ctx.strokeStyle = withAlpha(theme.grid, .55);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < W; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = -40 + offset; y < H; y += 40) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();

  // Kamera sabit: bütün arena 1:1 ölçekte, kaydırmasız çizilir.
  ctx.save();
  if (shake > .4) ctx.translate(rand(-shake, shake) * .6, rand(-shake, shake) * .6);

  if (state === 'game' || state === 'over') {
    drawArena();
    drawFoods();
    drawMines();
    drawShockMines();
    drawLasers();
    drawPowerups();

    bots.forEach(bot => {
      if (!bot.alive) return;
      drawLegs(bot.spine, bot.legs, '#9b344d', 3 * worldScale * entityScale);
      drawSpine(bot.spine, bot.bodyColor, bot.headColor, 6.6 * worldScale * entityScale);
    });

    drawBoss();
    drawPlayers();

    particles.forEach(p => {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.p.x, p.p.y, p.r, 0, TAU); ctx.fill();
    });
    ctx.globalAlpha = 1;

    effects.forEach(e => {
      const progress = 1 - e.life / e.max;
      ctx.globalAlpha = e.life / e.max;
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.p.x, e.p.y, Math.max(1, e.radius * progress), 0, TAU); ctx.stroke();
      if (e.text) text(e.text, e.p.x, e.p.y - 25 - progress * 28, 14, e.color, 'center', '800');
    });
    ctx.globalAlpha = 1;

    ctx.restore();
    drawHud();
  } else {
    ctx.restore();
  }

  if (flash > .02) {
    ctx.fillStyle = `rgba(255,60,80,${flash * .22})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/* ------------------------------ HUD ------------------------------- */

function themeHitBox(i) {
  if (isMobileLayout()) {
    const size = 14, gap = 4, total = 6 * size + 5 * gap;
    const start = Math.max(116, (W - total) / 2);
    return { x: start + i * (size + gap) - 3, y: 7, w: size + 6, h: 24 };
  }
  return { x: W - 260 + (i % 3) * 34, y: 16 + Math.floor(i / 3) * 34, w: 30, h: 30 };
}

function powersOf(player) {
  if (!player) return [];
  const list = [];
  if (player.speedTimer > 0) list.push(['HIZ', player.speedTimer, '#7cf7a8']);
  if (player.shieldTimer > 0) list.push(['KALKAN', player.shieldTimer, '#6fd6ff']);
  if (player.magnetTimer > 0) list.push(['MIKNATIS', player.magnetTimer, '#ffd166']);
  if (player.index === 0 && empTimer > 0) list.push(['EMP', empTimer, '#ff8a5c']);
  if (player.index === 0 && slowTimer > 0) list.push(['ZAMAN YAVAŞ', slowTimer, '#c4a6ff']);
  return list;
}

function drawThemeSwatches(compact) {
  themes.forEach((t, i) => {
    if (compact) {
      const start = Math.max(116, (W - (6 * 14 + 5 * 4)) / 2);
      const x = start + i * 18;
      rounded(x, 12, 14, 14, 4, t.head, i === themeIndex ? '#ffffff' : 'rgba(113,139,155,.75)');
    } else {
      const x = W - 260 + (i % 3) * 34;
      const y = 16 + Math.floor(i / 3) * 34;
      rounded(x, y, 27, 27, 6, t.head, i === themeIndex ? '#ffffff' : 'rgba(89,107,122,.8)');
    }
  });
}

function drawBossBar(compact) {
  if (!boss || !boss.alive) return;
  const bw = Math.min(compact ? 220 : 380, W - 130);
  const bx = (W - bw) / 2;
  const by = compact ? 96 : H - 66;

  text(`CYBER BOSS ${boss.level} / FAZ ${boss.phase}`, W / 2, by - 8, compact ? 9 : 12, '#ff9aa8', 'center', '900');
  rounded(bx, by, bw, 14, 7, 'rgba(28,28,38,.9)', 'rgba(255,120,140,.55)');
  rounded(bx + 2, by + 2, Math.max(0, (bw - 4) * boss.hp / boss.max), 10, 5, '#ff2d50');
  text(`${boss.hp}/${boss.max}`, W / 2, by + 11, 10, '#ffe6ea', 'center', '900');
}

/* Mobil HUD kartının ölçüsü tek yerde tanımlıdır: hem çizim hem de hile
   panelinin üst boşluğu (CSS --hud-card-bottom) aynı sayılardan türetilir,
   böylece kart yüksekliği değişince panel kendiliğinden kayar. */
const HUD_CARD_TOP = 8, HUD_CARD_HEIGHT = 72;
gameView.style.setProperty('--hud-card-bottom', `${HUD_CARD_TOP + HUD_CARD_HEIGHT}px`);

function drawHud() {
  if (!players.length) return;

  if (isMobileLayout()) {
    const compact = true;
    const p1 = players[0];
    const p2 = players[1];
    const cardW = mode === 'duo' ? 150 : 104;

    rounded(8, HUD_CARD_TOP, cardW, HUD_CARD_HEIGHT, 9, 'rgba(5,15,28,.84)', 'rgba(0,234,255,.4)');
    text('SKOR', 16, 24, 9, '#8fb8c9', 'left', '800');
    if (mode === 'duo' && p2) {
      text(`P1 ${p1.score}`, 16, 45, 16, '#ffffff', 'left', '900');
      text(`P2 ${p2.score}`, 16, 66, 14, '#9fe6ff', 'left', '900');
    } else {
      text(String(p1.score), 16, 47, 20, '#ffffff', 'left', '900');
      text(p1.dashCooldown === 0 ? 'DASH HAZIR' : `DASH ${Math.ceil(p1.dashCooldown / 60)}s`, 16, 66, 9, p1.dashCooldown === 0 ? '#7cf7a8' : '#a8bdca', 'left', '800');
    }

    drawThemeSwatches(compact);
    drawBossBar(compact);

    if (mode === 'duo' && p2) {
      text(`P1 ${p1.dashCooldown === 0 ? 'DASH ✓' : 'DASH ' + Math.ceil(p1.dashCooldown / 60) + 's'}`, 12, 96, 9, '#9adfb0', 'left', '800');
      // 2. oyuncu da kendi DASH'inin hazır olup olmadığını görebilsin.
      text(`P2 ${p2.dashCooldown === 0 ? 'DASH ✓' : 'DASH ' + Math.ceil(p2.dashCooldown / 60) + 's'}`, W - 12, 96, 9, '#b9c9ff', 'right', '800');
    } else if (p1.combo >= 2 && p1.comboTimer > 0) {
      text(`COMBO x${Math.min(5, 1 + Math.floor((p1.combo - 1) / 3))}`, W / 2, 94, 12, '#46ffd2', 'center', '900');
    }
    if (p1.outsideFrames > 0) text('GÜVENLİ ALANA DÖN!', W / 2, 114, 11, '#ff697d', 'center', '900');
    if (pickupTimer > 0) text(pickupText.split(':')[0], W / 2, H * .18, 11, '#ffe49b', 'center', '800');
    return;
  }

  const p1 = players[0];
  const chips = powersOf(p1);
  const cardW = 312;
  const cardH = 150 + chips.length * 22 + (pickupTimer > 0 ? 22 : 0) + bots.length * 20 + 26;

  rounded(12, 12, cardW, cardH, 12, 'rgba(7,17,30,.86)', withAlpha(theme.border, .32));
  ctx.fillStyle = withAlpha(p1.headColor, .85);
  ctx.fillRect(20, 22, 3, cardH - 20);

  text(mode === 'duo' ? 'BİRİNCİ OYUNCU' : 'OYUNCU', 32, 38, 10, '#8fb6c8', 'left', '900');
  text(p1.name.toUpperCase(), 32, 62, 16, p1.headColor, 'left', '900');
  text(`SKOR: ${p1.score}`, 32, 92, 20, '#ffffff', 'left', '900');
  text(p1.dashCooldown === 0 ? 'DASH [HAZIR]' : `DASH [${Math.ceil(p1.dashCooldown / 60)}s]`, 32, 116, 12, p1.dashCooldown === 0 ? '#7cf7a8' : '#8ba0ae', 'left', '800');

  let y = 140;
  chips.forEach(chip => { text(`${chip[0]} ${(chip[1] / 60).toFixed(1)}s`, 32, y, 12, chip[2]); y += 22; });
  if (pickupTimer > 0) { text(pickupText.slice(0, 34), 32, y, 10, '#ffe49b'); y += 22; }
  text(arenaStage === 0 ? `ARENA: Daralma ${Math.max(1, Math.ceil(45 - frame / 60))} sn` : `ARENA AŞAMASI: ${arenaStage}`, 32, y + 4, 11, arenaStage ? '#ff697d' : '#b9d3df'); y += 26;
  bots.forEach((bot, i) => {
    text(bot.alive ? `BOT ${i + 1} SKOR: ${bot.score}` : `BOT ${i + 1} yeniden doğuyor`, 32, y, 11, bot.alive ? bot.headColor : '#8399a8');
    y += 20;
  });
  text(`TEMA: ${theme.name} / 1-6`, 32, y + 2, 11, '#dfeef7');

  drawThemeSwatches(false);
  drawBossBar(false);

  if (mode === 'duo' && players[1]) {
    const p2 = players[1];
    const chips2 = powersOf(p2);
    const w = 300;
    const h = 116 + chips2.length * 22;
    const x = W - w - 12;
    const top = 100;

    rounded(x, top, w, h, 12, 'rgba(7,17,30,.86)', 'rgba(120,160,255,.36)');
    ctx.fillStyle = withAlpha(p2.headColor, .85);
    ctx.fillRect(x + 8, top + 10, 3, h - 20);
    text('İKİNCİ OYUNCU', x + 20, top + 26, 10, '#9fb6ff', 'left', '900');
    text(p2.name.toUpperCase(), x + 20, top + 50, 16, p2.headColor, 'left', '900');
    text(`SKOR: ${p2.score}`, x + 20, top + 80, 20, '#ffffff', 'left', '900');
    text(p2.dashCooldown === 0 ? 'DASH [HAZIR]' : `DASH [${Math.ceil(p2.dashCooldown / 60)}s]`, x + 20, top + 104, 12, p2.dashCooldown === 0 ? '#7cf7a8' : '#8ba0ae', 'left', '800');
    let y2 = top + 126;
    chips2.forEach(chip => { text(`${chip[0]} ${(chip[1] / 60).toFixed(1)}s`, x + 20, y2, 12, chip[2]); y2 += 22; });
  }

  if (p1.combo >= 2 && p1.comboTimer > 0 && mode === 'solo') {
    text(`COMBO x${Math.min(5, 1 + Math.floor((p1.combo - 1) / 3))}  (${p1.combo})`, W - 20, 128, 18, '#46ffd2', 'right', '900');
  }
  const outsidePlayer = players.find(p => p.alive && p.outsideFrames > 0);
  if (outsidePlayer) {
    const label = mode === 'duo' ? `${outsidePlayer.name.toUpperCase()}: GÜVENLİ ALANA DÖN!` : 'UYARI: GÜVENLİ ALANA DÖN!';
    text(`${label} ${Math.ceil((120 - outsidePlayer.outsideFrames) / 60)}`, W / 2, 120, 18, '#ff596b', 'center', '900');
  }
  if (!IS_TOUCH_DEVICE && W > 700) {
    const hint = mode === 'duo'
      ? 'P1 WASD ve BOŞLUK, P2 HJKL ya da ok tuşları ve SHIFT / Tema için 1-6'
      : 'Fareyle yön ver, DASH için SPACE veya SHIFT / Tema için 1-6';
    text(hint, W / 2, H - 34, 12, '#8197a9', 'center');
  }
}

/* ---------------------------- zamanlayıcı ------------------------- */

const FIXED_STEP = 1000 / 60;
const MAX_FRAME_TIME = 100;
const MAX_UPDATES_PER_DRAW = 6;
let accumulator = 0, lastTimestamp = null;

function loop(timestamp) {
  // Site sayfasındayken oyun sahnesi kapalı: boşuna çizim yapılmaz,
  // sekmeye arka planda 60 fps canvas yükü binmez.
  if (gameView.classList.contains('hidden')) {
    lastTimestamp = timestamp;
    accumulator = 0;
    requestAnimationFrame(loop);
    return;
  }
  if (lastTimestamp === null) lastTimestamp = timestamp;
  const elapsed = clamp(timestamp - lastTimestamp, 0, MAX_FRAME_TIME);
  lastTimestamp = timestamp;
  accumulator += elapsed;
  let updates = 0;
  while (accumulator >= FIXED_STEP && updates < MAX_UPDATES_PER_DRAW) {
    if (state === 'game' && !gameView.classList.contains('needs-landscape')) update();
    accumulator -= FIXED_STEP;
    updates++;
  }
  // Sekme arka planda kaldıysa biriken zamanı boşalt; oyun geri dönünce zıplamasın.
  if (updates === MAX_UPDATES_PER_DRAW && accumulator >= FIXED_STEP) accumulator = 0;
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ----------------------------- girdiler --------------------------- */

addEventListener('mousemove', e => { mouse = V(e.clientX, e.clientY); });

// Form alanına yazarken oyun kısayolları ve gizli hile tamponu devre dışı kalır.
function isTypingTarget(target) {
  return !!target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || '');
}

addEventListener('keydown', e => {
  if (isTypingTarget(e.target)) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;

  if (state === 'game' && !e.repeat) {
    if ((e.code === 'KeyP' || e.code === 'Escape') && !tutorial && (!cheatPanel || cheatPanel.classList.contains('hidden'))) {
      e.preventDefault();
      setPaused(!paused);
      return;
    }
    if (paused) return;
    // DASH da aynı tablodan dağıtılır: P1 BOŞLUK, P2 SHIFT. Tek oyuncuda sadece P1.
    (mode === 'duo' ? players : players.slice(0, 1)).forEach((player, index) => {
      if (keyBindings(index).dash.includes(e.code)) dashFor(player);
    });
  }

  if (state === 'game' && !paused && /^[a-z]$/i.test(e.key)) {
    cheatBuffer = (cheatBuffer + e.key.toLowerCase()).slice(-20);
    if (Object.keys(CHEATS).some(code => cheatBuffer.endsWith(code))) {
      const code = cheatBuffer;
      cheatBuffer = '';
      applyCheat(code);
    }
  }

  if (/^[1-6]$/.test(e.key)) {
    themeIndex = Number(e.key) - 1;
    theme = themes[themeIndex];
    if (players[0] && mode !== 'duo') { players[0].headColor = theme.head; players[0].bodyColor = theme.body; }
  }
});

addEventListener('keyup', e => {
  keys[e.code] = false;
});

addEventListener('blur', () => { keys = {}; clearPads(); });

canvas.addEventListener('pointerdown', e => {
  if (state !== 'game') return;
  const point = V(e.clientX, e.clientY);
  for (let i = 0; i < themes.length; i++) {
    const box = themeHitBox(i);
    if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) {
      themeIndex = i;
      theme = themes[i];
      if (players[0] && mode !== 'duo') { players[0].headColor = theme.head; players[0].bodyColor = theme.body; }
      return;
    }
  }
});

/* Dokunmatik joystick: parmak basılı tutuldukça analog yön vektörü uygulanır.
   Her joystick kendi dokunuşunu yakalar; iki oyuncu aynı anda kullanabilir. */
function bindJoystick(pad) {
  const index = Number(pad.dataset.player) || 0;
  const knob = pad.querySelector('.joy-knob');
  let pointerId = null;

  const aim = e => {
    const rect = pad.getBoundingClientRect();
    if (!rect.width) return;
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    const limit = rect.width * .30;
    if (d < 1) { joyState[index].x = 0; joyState[index].y = 0; if (knob) knob.style.transform = ''; return; }
    const nx = dx / d, ny = dy / d;
    const reach = Math.min(d, limit);
    const strength = reach / limit;
    if (strength < JOY_DEAD) {
      joyState[index].x = 0; joyState[index].y = 0;
    } else {
      const scaled = (strength - JOY_DEAD) / (1 - JOY_DEAD);
      joyState[index].x = nx * scaled;
      joyState[index].y = ny * scaled;
    }
    if (knob) knob.style.transform = `translate(${(nx * reach).toFixed(1)}px,${(ny * reach).toFixed(1)}px)`;
  };

  pad.addEventListener('pointerdown', e => {
    if (state !== 'game') return;
    e.preventDefault();
    pointerId = e.pointerId;
    pad.classList.add('is-held');
    try { pad.setPointerCapture(pointerId); } catch (error) { /* yoksay */ }
    aim(e);
  });
  pad.addEventListener('pointermove', e => {
    if (pointerId === null || e.pointerId !== pointerId) return;
    e.preventDefault();
    aim(e);
  });
  const release = e => {
    if (pointerId !== null && e && e.pointerId !== undefined && e.pointerId !== pointerId) return;
    pointerId = null;
    joyState[index].x = 0; joyState[index].y = 0;
    pad.classList.remove('is-held');
    if (knob) knob.style.transform = '';
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => pad.addEventListener(type, release));
  pad.addEventListener('contextmenu', e => e.preventDefault());
}
joyPads.forEach(bindJoystick);

padDashes.forEach(button => {
  const index = Number(button.dataset.player) || 0;
  button.addEventListener('pointerdown', e => {
    if (state !== 'game') return;
    e.preventDefault();
    dashFor(players[index]);
    button.classList.add('is-held');
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type =>
    button.addEventListener(type, () => button.classList.remove('is-held')));
  button.addEventListener('contextmenu', e => e.preventDefault());
});

})();

/* ------------------------ Oynanış videoları ------------------------ */

// Oynanış kartları videoyu sayfa içinde açar; kaynak yalnızca istendiğinde yüklenir.
(() => {
  const modal = document.getElementById('videoModal');
  const player = document.getElementById('videoPlayer');
  const titleEl = document.getElementById('videoModalTitle');
  const closeBtn = document.getElementById('videoModalClose');
  if (!modal || !player || !closeBtn) return;
  let opener = null;

  function openVideo(trigger) {
    const src = trigger.getAttribute('data-video');
    if (!src) return;
    const poster = trigger.getAttribute('data-poster');
    opener = trigger;
    if (poster) player.poster = poster; else player.removeAttribute('poster');
    player.src = src;
    if (titleEl) titleEl.textContent = trigger.getAttribute('data-title') || 'Oynanış';
    modal.classList.remove('hidden');
    document.body.classList.add('video-open');
    const playResult = player.play();
    if (playResult && typeof playResult.catch === 'function') playResult.catch(() => {});
    closeBtn.focus();
  }

  function closeVideo() {
    player.pause();
    player.removeAttribute('src');
    player.load();
    modal.classList.add('hidden');
    document.body.classList.remove('video-open');
    if (opener) opener.focus();
    opener = null;
  }

  document.querySelectorAll('.video-frame[data-video]').forEach((button) => {
    const preview = button.querySelector('.video-preview');
    if (preview) {
      button.addEventListener('mouseenter', () => {
        const p = preview.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      });
      button.addEventListener('mouseleave', () => {
        preview.pause();
      });
    }
    button.addEventListener('click', () => openVideo(button));
  });
  closeBtn.addEventListener('click', closeVideo);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeVideo(); });
  document.addEventListener('keydown', (event) => {
    if (modal.classList.contains('hidden')) return;
    if (event.key === 'Escape' || event.key === 'Esc') { event.preventDefault(); closeVideo(); }
  });
})();

/* ------------------------ Gezinme ------------------------ */

(() => {
  const header = document.querySelector('.site-header');
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('mainNav');
  if (!header || !toggle || !nav) return;

  const setOpen = (open) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  };
  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    setOpen(!header.classList.contains('is-open'));
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', (event) => {
    if (header.classList.contains('is-open') && !header.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  const desktopQuery = matchMedia('(min-width: 821px)');
  if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', () => { if (desktopQuery.matches) setOpen(false); });

  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const sections = links.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const visible = new Map();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0));
      let activeId = '';
      let best = 0;
      visible.forEach((ratio, id) => { if (ratio > best) { best = ratio; activeId = id; } });
      if (!activeId) return;
      links.forEach(link => {
        if (link.getAttribute('href') === `#${activeId}`) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-20% 0px -55% 0px', threshold: [0, .2, .5, .8] });
    sections.forEach(section => observer.observe(section));
  }
})();
