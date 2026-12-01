(() => {
'use strict';
const TAU = Math.PI * 2;
const W = 400, H = 700, CX = 200, CY = 285, R = 105;
const DEPTH = 24, HIT_Y = CY + R - DEPTH, READY_Y = 530, SPEED = 2200;
const GAP = 0.175, REVIVE_COST = 10;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

const SKINS = [
  {id:'oddiy',  name:'Oddiy',   price:0,   blade:'#d7dee5', edge:'#8d9aa8', handle:'#8a5a33', dot:'#e9c58e'},
  {id:'chust',  name:'Chust',   price:15,  blade:'#e8eef2', edge:'#7f93a3', handle:'#1c1c22', dot:'#f3ead7'},
  {id:'feruza', name:'Feruza',  price:30,  blade:'#dff7f4', edge:'#5fa9a3', handle:'#13867c', dot:'#f2b33d'},
  {id:'anor',   name:'Anor',    price:50,  blade:'#f1d9dc', edge:'#a8626d', handle:'#8f1d33', dot:'#ffd1d8'},
  {id:'zar',    name:'Zarrin',  price:80,  blade:'#ffe39a', edge:'#b8861f', handle:'#5a3410', dot:'#ffd35c'},
  {id:'tun',    name:'Tungi',   price:120, blade:'#56657d', edge:'#aee8ff', handle:'#251d4a', dot:'#8fe3ff'}
];

/* ---------- saqlash ---------- */
const KEY = 'pichoqboz.v1';
const save = {best:0, bestStage:1, coins:0, owned:['oddiy'], skin:'oddiy', sound:true};
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const skin = () => SKINS.find(s => s.id === save.skin) || SKINS[0];

/* ---------- ovoz ---------- */
let ac = null;
function audio() {
  if (!save.sound) return null;
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (e) { return null; }
  return ac;
}
function tone(freq, dur, type, vol, to, delay = 0) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to || freq, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, cut) {
  const a = audio(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
const sfx = {
  throw: () => noise(0.09, 0.12, 3500),
  hit:   () => { tone(170, 0.12, 'triangle', 0.35, 60); noise(0.06, 0.25, 1400); },
  clang: () => { tone(1500, 0.35, 'square', 0.12, 700); tone(2300, 0.25, 'sine', 0.12, 1800); },
  coin:  () => { tone(880, 0.09, 'sine', 0.2); tone(1320, 0.14, 'sine', 0.2, 1320, 0.08); },
  win:   () => { noise(0.35, 0.35, 900); [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.15, f, 0.12 + i * 0.09)); }
};

/* ---------- chizish: pichoq ---------- */
function drawKnife(c, s) {              // uchi (0,0) da, dastasi pastga
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(10, 14, 11, 40, 8, 70);
  c.lineTo(-8, 70);
  c.bezierCurveTo(-8, 42, -9, 20, 0, 0);
  c.fillStyle = s.blade; c.fill();
  c.lineWidth = 1.5; c.strokeStyle = s.edge; c.stroke();
  c.beginPath(); c.moveTo(-1, 12); c.quadraticCurveTo(2, 36, 1, 66); c.stroke();
  c.fillStyle = s.dot; c.fillRect(-10, 69, 20, 7);
  c.beginPath(); c.roundRect ? c.roundRect(-8, 76, 16, 46, [2, 2, 8, 8]) : c.rect(-8, 76, 16, 46);
  c.fillStyle = s.handle; c.fill();
  c.fillStyle = s.dot;
  for (const y of [86, 99, 112]) { c.beginPath(); c.arc(0, y, 2.6, 0, TAU); c.fill(); }
}

/* ---------- chizish: nishonlar ---------- */
const TS = (R + 4) * 2;
function makeTarget(kind) {
  const cv = document.createElement('canvas'); cv.width = cv.height = TS * 3;
  const c = cv.getContext('2d'); c.scale(3, 3); c.translate(TS / 2, TS / 2);
  const disc = (r, fill) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = fill; c.fill(); };
  const ring = (r, col, w) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  const around = (n, fn) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * TAU); fn(i); c.restore(); } };
  if (kind === 'yogoch') {
    disc(R, '#6b4124'); disc(R - 9, '#d9a766');
    for (let r = 14; r < R - 14; r += 14) ring(r + rand(-2, 2), '#b27e45', rand(2, 4));
    c.strokeStyle = '#8f5f32'; c.lineWidth = 2;
    around(6, () => { c.beginPath(); c.moveTo(rand(10, 30), 0); c.lineTo(rand(55, R - 12), rand(-5, 5)); c.stroke(); });
    disc(7, '#8f5f32');
  } else if (kind === 'tarvuz') {
    disc(R, '#1f6b3a'); disc(R - 7, '#cfe8b0'); disc(R - 14, '#e23d52'); disc(R - 40, '#ee5666');
    c.fillStyle = '#2a1014';
    around(12, i => { c.beginPath(); c.ellipse(i % 2 ? 68 : 50, 0, 6, 3.5, 0, 0, TAU); c.fill(); });
  } else if (kind === 'non') {
    disc(R, '#b9691f'); disc(R - 8, '#e59a3c'); disc(R - 30, '#f2bd69'); disc(46, '#e8a44a'); ring(46, '#b9691f', 4);
    c.fillStyle = '#a85c1c';
    for (const [r, n] of [[10, 5], [23, 11], [35, 17]]) around(n, () => { c.beginPath(); c.arc(r, 0, 2.4, 0, TAU); c.fill(); });
    c.fillStyle = '#4a2a10';
    for (let i = 0; i < 45; i++) { const a = rand(0, TAU), r = rand(52, R - 12); c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, 2.6, 1.4, a, 0, TAU); c.fill(); }
  } else { // lagan
    disc(R, '#0f4f7a'); disc(R - 8, '#f1ecda'); disc(R - 16, '#1d86a8'); disc(R - 40, '#f1ecda');
    c.fillStyle = '#f1ecda';
    around(16, () => { c.beginPath(); c.ellipse(R - 28, 0, 9, 5, 0, 0, TAU); c.fill(); });
    c.fillStyle = '#0f4f7a';
    around(8, () => { c.beginPath(); c.ellipse(38, 0, 22, 10, 0, 0, TAU); c.fill(); });
    c.fillStyle = '#35c2b5';
    around(8, () => { c.beginPath(); c.arc(40, 0, 4, 0, TAU); c.fill(); });
    disc(15, '#f2b33d'); disc(6, '#0f4f7a');
  }
  return cv;
}
const BOSSES = [
  {kind:'tarvuz', name:'Katta tarvuz', chip:'#e23d52'},
  {kind:'non',    name:'Patir non',    chip:'#e59a3c'},
  {kind:'lagan',  name:'Rishton lagani', chip:'#1d86a8'}
];

function drawPom(c) {                    // anor, markazi (0,0), toji -y tomonda
  c.fillStyle = '#a81f38';
  c.beginPath(); c.moveTo(-6, -9); c.lineTo(-7, -19); c.lineTo(-2, -14); c.lineTo(0, -20); c.lineTo(2, -14); c.lineTo(7, -19); c.lineTo(6, -9); c.fill();
  c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fillStyle = '#e0435a'; c.fill();
  c.lineWidth = 1.5; c.strokeStyle = '#7d1226'; c.stroke();
  c.beginPath(); c.arc(-4, -3, 3.5, 0, TAU); c.fillStyle = '#ff9aa8'; c.fill();
}

/* ---------- holat ---------- */
let state = 'menu', stage = 1, score = 0, left = 0, total = 0;
let rot = 0, omega = 0, t = 0, pattern = null, target = null;
let stuck = [], poms = [], parts = [], shards = [], falling = null;
let fly = null, queued = false, wait = 0, shake = 0, bump = 0, flash = 0, revived = false, banner = 0;

const isBoss = n => n % 5 === 0;
const boss = n => BOSSES[(n / 5 - 1) % BOSSES.length];

function makePattern(n) {
  const base = Math.min(1.5 + n * 0.09, 2.9), dir = Math.random() < 0.5 ? -1 : 1;
  let type = 'bir';
  if (n >= 3) { const list = ['bir', 'tolqin', 'qaytar', 'toxta', 'tebran']; type = list[Math.floor(rand(0, Math.min(n - 1, list.length)))]; }
  if (isBoss(n)) type = ['qaytar', 'tebran', 'toxta'][(n / 5 - 1) % 3];
  return {type, base: base * dir, period: rand(1.8, 2.8)};
}
function speedAt(p, x) {
  const w = x * TAU / p.period;
  switch (p.type) {
    case 'tolqin': return p.base * (1 + 0.6 * Math.sin(w));
    case 'qaytar': return p.base * Math.max(-1, Math.min(1, 3 * Math.sin(w / 2)));
    case 'toxta':  return p.base * Math.max(0, Math.min(1.5, 0.7 + 1.5 * Math.sin(w)));
    case 'tebran': return p.base * 1.5 * Math.sin(w * 0.7) + p.base * 0.35;
    default:       return p.base;
  }
}

function freeAngle(taken, gap) {
  for (let i = 0; i < 60; i++) { const a = rand(0, TAU); if (taken.every(b => angDiff(a, b) > gap)) return a; }
  return null;
}

function loadStage(n) {
  stage = n; t = 0; rot = rand(0, TAU); pattern = makePattern(n);
  target = makeTarget(isBoss(n) ? boss(n).kind : 'yogoch');
  total = left = isBoss(n) ? 9 + Math.min(3, n / 5 - 1) : Math.min(5 + Math.floor(n / 2) + Math.floor(rand(0, 2)), 10);
  stuck = []; poms = []; shards = []; fly = null; falling = null; queued = false;
  const taken = [];
  const pre = n < 2 ? 0 : Math.floor(rand(0, Math.min(4, 1 + n / 3)));
  for (let i = 0; i < pre; i++) { const a = freeAngle(taken, 0.5); if (a !== null) { taken.push(a); stuck.push({a, own:false}); } }
  const count = isBoss(n) ? 3 : (n === 1 ? 1 : Math.floor(rand(0, 2.6)));
  for (let i = 0; i < count; i++) { const a = freeAngle(taken, 0.5); if (a !== null) { taken.push(a); poms.push(a); } }
  banner = isBoss(n) ? 1.8 : 0;
  state = 'play';
  updateHud();
}

function updateHud() {
  $('score').textContent = score;
  $('coins').textContent = save.coins;
  $('stageName').textContent = isBoss(stage) ? boss(stage).name : stage + '-bosqich';
  const pos = (stage - 1) % 5;
  $('dots').innerHTML = [0,1,2,3,4].map(i => '<i class="' + (i <= pos ? 'on' : '') + '"></i>').join('');
}

function burst(x, y, color, n, sp = 260) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(sp * 0.3, sp);
    parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rand(0.35, 0.7), max: 0.7, r: rand(2, 4.5), color});
  }
}

function throwKnife() {
  if (state !== 'play') return;
  if (fly) { queued = true; return; }
  if (left <= 0) return;
  left--; fly = {y: READY_Y}; sfx.throw();
}

function impact(over) {
  const local = Math.PI / 2 - (rot - omega * over);
  if (stuck.some(k => angDiff(k.a, local) < GAP)) {
    falling = {x: CX, y: HIT_Y + 20, vx: rand(-220, 220), vy: 260, a: 0, va: rand(8, 14) * (Math.random() < 0.5 ? -1 : 1)};
    fly = null; queued = false; state = 'fail'; wait = 0.9; shake = 10; flash = 0.35;
    burst(CX, CY + R + 25, '#ffe9a8', 16, 330); sfx.clang();
    return;
  }
  const hit = poms.findIndex(a => angDiff(a, local) < 0.19);
  if (hit >= 0) {
    poms.splice(hit, 1); save.coins++; persist(); sfx.coin();
    burst(CX, CY + R + 14, '#e0435a', 18);
  }
  stuck.push({a: local, own:true});
  fly = null; score++; bump = 9; sfx.hit();
  burst(CX, CY + R, isBoss(stage) ? boss(stage).chip : '#d9a766', 8, 180);
  if (left === 0) clearStage();
  updateHud();
}

function clearStage() {
  state = 'clear'; wait = 1.15; shake = 8; queued = false; sfx.win();
  if (isBoss(stage)) { save.coins += 5; persist(); }
  const n = 7, offset = rand(0, TAU);
  for (let i = 0; i < n; i++) {
    const a0 = offset + i / n * TAU, a1 = offset + (i + 1) / n * TAU, m = (a0 + a1) / 2 + rot;
    shards.push({a0, a1, rot, x: CX, y: CY, vx: Math.cos(m) * rand(130, 280), vy: Math.sin(m) * rand(130, 280) - 220, va: rand(-5, 5)});
  }
  for (const k of stuck) {
    const m = k.a + rot, r = R - DEPTH;
    shards.push({knife: k.own, x: CX + Math.cos(m) * r, y: CY + Math.sin(m) * r, rot: m - Math.PI / 2,
      vx: Math.cos(m) * rand(200, 380), vy: Math.sin(m) * rand(200, 380) - 250, va: rand(-9, 9)});
  }
  for (const a of poms) burst(CX + Math.cos(a + rot) * (R + 14), CY + Math.sin(a + rot) * (R + 14), '#e0435a', 8);
  stuck = []; poms = [];
}

function gameOver() {
  state = 'over';
  const record = score > save.best;
  save.best = Math.max(save.best, score);
  save.bestStage = Math.max(save.bestStage, stage);
  persist();
  $('overTitle').textContent = record ? 'Yangi rekord!' : 'Pichoq pichoqqa tegdi';
  $('finalScore').textContent = score;
  $('finalLine').textContent = stage + "-bosqichgacha yetdingiz. Rekord: " + save.best;
  $('reviveBtn').hidden = revived;
  $('reviveBtn').disabled = save.coins < REVIVE_COST;
  $('reviveBtn').textContent = 'Davom etish (' + REVIVE_COST + ' anor, sizda ' + save.coins + ')';
  show('over');
}

/* ---------- yangilash va chizish ---------- */
function update(dt) {
  if (state === 'pause') return;
  if (state === 'play' || state === 'fail' || state === 'over') {
    t += dt; omega = speedAt(pattern || {type:'bir', base:1}, t); rot += omega * dt;
  } else if (state === 'menu') { rot += dt; }
  if (state === 'play' && fly) {
    fly.y -= SPEED * dt;
    if (fly.y <= HIT_Y) {
      impact((HIT_Y - fly.y) / SPEED);
      if (queued && state === 'play') { queued = false; throwKnife(); }
    }
  }
  if (state === 'fail' || state === 'clear') {
    wait -= dt;
    if (wait <= 0) state === 'fail' ? gameOver() : loadStage(stage + 1);
  }
  if (falling) { falling.vy += 1500 * dt; falling.x += falling.vx * dt; falling.y += falling.vy * dt; falling.a += falling.va * dt; }
  for (const s of shards) { s.vy += 1100 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.va * dt; }
  for (const p of parts) { p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  parts = parts.filter(p => p.life > 0);
  shake = Math.max(0, shake - 40 * dt); bump = Math.max(0, bump - 90 * dt);
  flash = Math.max(0, flash - dt); banner = Math.max(0, banner - dt);
}

const cv = $('game'), g = cv.getContext('2d');
let view = {s:1, x:0, y:0, w:W, h:H, d:1};
function resize() {
  const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2.5);
  cv.width = Math.max(1, r.width * d); cv.height = Math.max(1, r.height * d);
  const hud = 62, from = 68, span = H - from;          // tepada hisob uchun joy qoladi
  const s = Math.min(r.width / W, (r.height - hud) / span);
  view = {s, x:(r.width - W * s) / 2, y:hud + (r.height - hud - span * s) / 2 - from * s, w:r.width, h:r.height, d};
}

function render() {
  g.setTransform(view.d, 0, 0, view.d, 0, 0);
  g.clearRect(0, 0, view.w, view.h);
  g.translate(view.x + rand(-shake, shake) * 0.5, view.y + rand(-shake, shake) * 0.5);
  g.scale(view.s, view.s);
  if (state === 'menu' || !target) return;

  const glow = g.createRadialGradient(CX, CY, 40, CX, CY, 230);
  glow.addColorStop(0, isBoss(stage) ? 'rgba(224,67,90,.28)' : 'rgba(53,194,181,.22)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow; g.fillRect(CX - 230, CY - 230, 460, 460);

  if (state !== 'clear') {
    g.save(); g.translate(CX, CY - bump);
    for (const k of stuck) {
      g.save(); g.rotate(rot + k.a - Math.PI / 2); g.translate(0, R - DEPTH);
      drawKnife(g, k.own ? skin() : SKINS[0]); g.restore();
    }
    g.save(); g.rotate(rot); g.drawImage(target, -TS / 2, -TS / 2, TS, TS); g.restore();
    for (const a of poms) { g.save(); g.rotate(rot + a + Math.PI / 2); g.translate(0, -R - 12); drawPom(g); g.restore(); }
    g.restore();
  }
  for (const s of shards) {
    g.save(); g.translate(s.x, s.y); g.rotate(s.rot);
    if (s.a0 === undefined) drawKnife(g, s.knife ? skin() : SKINS[0]);
    else { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R + 2, s.a0, s.a1); g.closePath(); g.clip(); g.drawImage(target, -TS / 2, -TS / 2, TS, TS); }
    g.restore();
  }
  if (fly) { g.save(); g.translate(CX, fly.y); drawKnife(g, skin()); g.restore(); }
  else if (state === 'play' && left > 0) { g.save(); g.translate(CX, READY_Y); drawKnife(g, skin()); g.restore(); }
  if (falling) { g.save(); g.translate(falling.x, falling.y); g.rotate(falling.a); g.translate(0, -60); drawKnife(g, skin()); g.restore(); }

  for (let i = 0; i < total; i++) {                  // qolgan pichoqlar
    g.save(); g.translate(18, 668 - i * 27); g.rotate(Math.PI / 4); g.scale(0.27, 0.27); g.translate(0, -61);
    g.globalAlpha = i < left ? 1 : 0.2; drawKnife(g, skin()); g.restore();
  }
  for (const p of parts) { g.globalAlpha = Math.min(1, p.life / 0.4); g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
  g.globalAlpha = 1;

  g.textAlign = 'center';
  if (banner > 0) {
    g.globalAlpha = Math.min(1, banner); g.fillStyle = '#f2b33d'; g.font = '800 22px Unbounded, sans-serif';
    g.fillText('BOSS: ' + boss(stage).name, CX, 686); g.globalAlpha = 1;
  } else if (state === 'clear' && isBoss(stage)) {
    g.fillStyle = '#f2b33d'; g.font = '800 22px Unbounded, sans-serif'; g.fillText('Boss yengildi! +5 anor', CX, CY);
  } else if (stage === 1 && left === total && state === 'play') {
    g.fillStyle = '#9db6c9'; g.font = '700 16px Manrope, sans-serif'; g.fillText('Otish uchun bosing', CX, 686);
  }
  if (flash > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(255,255,255,' + flash + ')'; g.fillRect(0, 0, cv.width, cv.height); }
}

/* ---------- menyu rasmi ---------- */
const hero = $('hero').getContext('2d'), heroTarget = makeTarget('lagan');
function renderHero() {
  hero.setTransform(1, 0, 0, 1, 0, 0); hero.clearRect(0, 0, 300, 300);
  hero.translate(150, 150); hero.scale(0.72, 0.72); hero.rotate(rot * 0.7);
  for (let i = 0; i < 5; i++) { hero.save(); hero.rotate(i / 5 * TAU); hero.translate(0, R - DEPTH); drawKnife(hero, skin()); hero.restore(); }
  hero.drawImage(heroTarget, -TS / 2, -TS / 2, TS, TS);
}

/* ---------- ekranlar ---------- */
function show(name) {
  for (const id of ['menu', 'shop', 'pause', 'over']) $(id).hidden = id !== name;
  $('hud').hidden = name === 'menu' || name === 'shop';
}
function start() { score = 0; revived = false; parts = []; show(null); loadStage(1); document.activeElement.blur(); }
function toMenu() {
  if (score > save.best) { save.best = score; persist(); }
  state = 'menu'; parts = []; show('menu');
  $('bestLine').textContent = save.best ? 'Rekord: ' + save.best + ' · Anorlar: ' + save.coins : '';
}
function pause() { if (state === 'play') { state = 'pause'; show('pause'); } }
function resume() { if (state === 'pause') { state = 'play'; show(null); document.activeElement.blur(); } }

function buildShop() {
  $('shopCoins').textContent = save.coins;
  const grid = $('shopGrid'); grid.innerHTML = '';
  for (const s of SKINS) {
    const own = save.owned.includes(s.id), on = save.skin === s.id;
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', on);
    b.className = 'btn item w-100 h-100 d-flex flex-column align-items-center gap-1 px-1 ' + (on ? 'btn-outline-info active' : 'btn-outline-light');
    const c = document.createElement('canvas'); c.width = 88; c.height = 200;
    const x = c.getContext('2d'); x.translate(44, 8); x.scale(1.5, 1.5); drawKnife(x, s);
    const label = document.createElement('span'); label.textContent = s.name;
    const info = document.createElement('small'); info.textContent = on ? 'Tanlangan' : own ? 'Tanlash' : s.price + ' anor';
    b.append(c, label, info);
    b.onclick = () => {
      if (!own) {
        if (save.coins < s.price) { $('msg').textContent = 'Yana ' + (s.price - save.coins) + ' anor kerak.'; return; }
        save.coins -= s.price; save.owned.push(s.id); sfx.coin(); $('msg').textContent = s.name + ' pichog\'i sizniki!';
      }
      save.skin = s.id; persist(); buildShop();
    };
    const cell = document.createElement('div'); cell.className = 'col';
    cell.append(b); grid.append(cell);
  }
}

const soundLabel = () => document.querySelectorAll('.soundBtn').forEach(b => b.textContent = 'Ovoz: ' + (save.sound ? 'yoqilgan' : "o'chirilgan"));
document.querySelectorAll('.soundBtn').forEach(b => b.onclick = () => { save.sound = !save.sound; persist(); soundLabel(); sfx.coin(); });
document.querySelectorAll('.menuBtn').forEach(b => b.onclick = toMenu);
$('playBtn').onclick = start;
$('againBtn').onclick = start;
$('shopBtn').onclick = () => { buildShop(); show('shop'); };
$('backBtn').onclick = toMenu;
$('pauseBtn').onclick = pause;
$('resumeBtn').onclick = resume;
$('reviveBtn').onclick = () => {
  if (revived || save.coins < REVIVE_COST) return;
  save.coins -= REVIVE_COST; persist(); revived = true;
  left++; falling = null; state = 'play'; show(null); updateHud(); document.activeElement.blur();
};

cv.addEventListener('pointerdown', e => { e.preventDefault(); throwKnife(); });
window.addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { state === 'pause' ? resume() : pause(); return; }
  if ((e.code === 'Space' || e.code === 'Enter') && state === 'play' && e.target.tagName !== 'BUTTON') {
    e.preventDefault(); if (!e.repeat) throwKnife();
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
new ResizeObserver(resize).observe(cv);

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  update(dt); render();
  if (!$('menu').hidden) renderHero();
  requestAnimationFrame(loop);
}
resize(); soundLabel(); toMenu(); requestAnimationFrame(loop);
})();
