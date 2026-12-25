/* OvO 3D — 3B parkur (obby) oyunu
   Roblox tarzi parkur: odalarda platformlar, anahtarlar, tuzaklar, bayrak.
   Klavye: W/S ileri-geri, A/D sag-sol, Bosluk zipla, Fare bak, C kamera, R yeniden, Esc duraklat.
   Mobil: joystick + ZIPLA + parmakla kamera. */
(function () {
  'use strict';
  var THREE = window.THREE;
  var $ = function (id) { return document.getElementById(id); };
  if (!THREE) { var lm0 = $('loading-msg'); if (lm0) lm0.textContent = 'YUKLEME HATASI'; return; }

  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  if (isTouch) document.body.classList.add('touch');
  window.addEventListener('touchstart', function () { document.body.classList.add('touch'); }, { once: true, passive: true });

  // ------------------------------------------------------------------ yardimcilar
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function fmtTime(s) { var m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); }
  function C(rgb) { var c = new THREE.Color(rgb[0], rgb[1], rgb[2]); c.convertSRGBToLinear(); return c; }
  function HC(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }

  // ------------------------------------------------------------------ kayit / ayarlar
  var save = {};
  try { save = JSON.parse(localStorage.getItem('ovo3d_save_v2') || '{}') || {}; } catch (e) { save = {}; }
  if (!save.completed || typeof save.completed !== 'object') save.completed = {};
  if (!save.stars || typeof save.stars !== 'object') save.stars = {};
  for (var sk0 in save.completed) { if (save.completed[sk0] && !(save.stars[sk0] >= 1)) save.stars[sk0] = 1; }
  if (['auto', 'low', 'medium', 'high'].indexOf(save.quality) < 0) save.quality = 'auto';
  if (typeof save.sens !== 'number') save.sens = 1;
  if (typeof save.joySens !== 'number') save.joySens = 1;
  if (typeof save.fov !== 'number') save.fov = 72;
  if (typeof save.invertY !== 'boolean') save.invertY = false;
  if (typeof save.music !== 'boolean') save.music = true;
  if (typeof save.sfx !== 'boolean') save.sfx = true;
  if (save.cam !== 'first' && save.cam !== 'third') save.cam = 'third';
  if (save.theme !== 'classic' && save.theme !== 'newyear') save.theme = 'classic';
  if (save.mode !== 'parkur' && save.mode !== 'savas') save.mode = 'parkur';
  var TOTAL_LEVELS = 100;
  if (!save.lastLevel || save.lastLevel < 1 || save.lastLevel > TOTAL_LEVELS) save.lastLevel = 1;
  if (typeof save.musicVol !== 'number' || save.musicVol < 0 || save.musicVol > 1) save.musicVol = 0.7;
  if (typeof save.sfxVol !== 'number' || save.sfxVol < 0 || save.sfxVol > 1) save.sfxVol = 0.8;
  if (typeof save.bright !== 'number' || save.bright < 0.6 || save.bright > 1.5) save.bright = 1;
  if (typeof save.shadows !== 'boolean') save.shadows = true;
  if (typeof save.bloom !== 'boolean') save.bloom = true;
  if (typeof save.ragdoll !== 'boolean') save.ragdoll = true;
  if (typeof save.lavaSink !== 'boolean') save.lavaSink = true;
  if (typeof save.shake !== 'boolean') save.shake = true;
  if (typeof save.fps !== 'boolean') save.fps = false;
  if (typeof save.vibrate !== 'boolean') save.vibrate = true;
  if (save.fpsLimit !== 60 && save.fpsLimit !== 120 && save.fpsLimit !== 0) save.fpsLimit = 0;
  if (save.colorblind !== 'off' && save.colorblind !== 'deutan' && save.colorblind !== 'tritan') save.colorblind = 'off';
  if (save.weapon !== 'standart' && save.weapon !== 'hizli' && save.weapon !== 'agir') save.weapon = 'standart';
  if (typeof save.slowmo !== 'boolean') save.slowmo = true;
  if (save.joySide !== 'left' && save.joySide !== 'right') save.joySide = 'left';
  function persist() { try { localStorage.setItem('ovo3d_save_v2', JSON.stringify(save)); } catch (e) {} }
  function vib(ms) { if (!save.vibrate) return; try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

  // ------------------------------------------------------------------ ses
  var AUDIO = {}, pools = {};
  var audioFiles = { jump: 'jump.wav', jump2: 'jump2.wav', hit: 'hit.wav', clang: 'clang.wav', boing: 'boing.wav', pluck: 'pluck.wav', tap: 'tap.wav', connect: 'connect.wav', glass: 'glass.wav', dash: 'dash.wav', shoot: 'shoot.wav', hurt: 'hurt.wav', death: 'death.wav', shield: 'shield.wav', shield_hit: 'shield_hit.wav', heal: 'heal.wav', rapid: 'rapid.wav', key: 'key.wav', checkpoint: 'checkpoint.wav', gate: 'gate.wav', complete: 'complete.wav', medal: 'medal.wav', enemy_shot: 'enemy_shot.wav', enemy_down: 'enemy_down.wav', boss_hit: 'boss_hit.wav', boss_down: 'boss_down.wav', portal: 'portal.wav' };
  var VOLS = { jump: 0.35, jump2: 0.5, hit: 0.55, clang: 0.5, boing: 0.5, pluck: 0.55, tap: 0.45, connect: 0.5, glass: 0.45, dash: 0.8, shoot: 0.55, hurt: 0.58, death: 0.82, shield: 0.62, shield_hit: 0.55, heal: 0.58, rapid: 0.58, key: 0.62, checkpoint: 0.55, gate: 0.68, complete: 0.72, medal: 0.78, enemy_shot: 0.2, enemy_down: 0.6, boss_hit: 0.58, boss_down: 0.85, portal: 0.62 };
  // tek seferlik/uzun sesler tek havuzda tutulur (mobilde daha az on yukleme)
  var RARE_SFX = { death: 1, gate: 1, complete: 1, medal: 1, boss_down: 1, boss_hit: 1, portal: 1, hurt: 1, shield_hit: 1, checkpoint: 1, enemy_down: 1, jump2: 1, heal: 1, rapid: 1, shield: 1, key: 1, enemy_shot: 1 };
  // ana muzige karisan yeni muzik katmanlari (8 sn dongu)
  var MUSIC_LAYERS = [
    { key: 'pad', src: 'ovo3d/audio/music_pad.wav' },
    { key: 'bells', src: 'ovo3d/audio/music_bells.wav' },
    { key: 'bass', src: 'ovo3d/audio/music_bass.wav' },
    { key: 'xmas', src: 'ovo3d/audio/music_xmas.wav' }
  ];
  function initAudio() {
    Object.keys(audioFiles).forEach(function (k) {
      var arr = [];
      for (var i = 0; i < (RARE_SFX[k] ? 1 : 2); i++) { var a = new Audio(); a.preload = 'auto'; a.src = 'ovo3d/audio/' + audioFiles[k]; arr.push(a); }
      pools[k] = { list: arr, idx: 0 };
    });
    var mb = $('btn-mute');
    if (mb) {
      mb.textContent = save.music ? '♪' : '✕';
      mb.addEventListener('click', function () { save.music = !save.music; persist(); mb.textContent = save.music ? '♪' : '✕'; if (save.music) startMusic(); else pauseMusic(); syncSettingsUI(); });
    }
  }
  function sfx(name, vol, rate) {
    if (!save.sfx) return;
    var p = pools[name]; if (!p) return;
    try { var a = p.list[p.idx]; p.idx = (p.idx + 1) % p.list.length; a.currentTime = 0; a.playbackRate = rate || 1; a.volume = clamp((vol === undefined ? (VOLS[name] || 0.5) : vol) * save.sfxVol, 0, 1); var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  }
  // kisa sentez sesler: dusman alarmi, ayak sesi, mermi sekmasi (dosya gerektirmez)
  var actx = null;
  function synth(kind, vol) {
    if (!save.sfx) return;
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); }
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime, o = actx.createOscillator(), gn = actx.createGain(), v = clamp((vol === undefined ? 0.3 : vol) * save.sfxVol, 0, 1);
      o.connect(gn); gn.connect(actx.destination);
      if (kind === 'alarm') {
        o.type = 'square'; o.frequency.setValueAtTime(760, t); o.frequency.setValueAtTime(980, t + 0.11); o.frequency.setValueAtTime(760, t + 0.22);
        gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(v, t + 0.02); gn.gain.setValueAtTime(v, t + 0.28); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        o.start(t); o.stop(t + 0.42);
      } else if (kind === 'step') {
        o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(62, t + 0.07);
        gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        o.start(t); o.stop(t + 0.1);
      } else if (kind === 'ricochet') {
        o.type = 'sine'; o.frequency.setValueAtTime(1700, t); o.frequency.exponentialRampToValueAtTime(340, t + 0.2);
        gn.gain.setValueAtTime(v, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.start(t); o.stop(t + 0.24);
      }
    } catch (e) {}
  }
  var MUSIC_SRC = { classic: 'ovo3d/audio/music.mp3', newyear: 'ovo3d/audio/music_christmas.wav' };
  var musicTheme = 'classic';
  function setMusicTheme(theme) {
    musicTheme = theme === 'newyear' ? 'newyear' : 'classic';
    if (!AUDIO.music) return;
    var src = MUSIC_SRC[musicTheme];
    if (AUDIO.music._ovoSrc === src) return;
    var playing = !AUDIO.music.paused;
    AUDIO.music.pause(); AUDIO.music._ovoSrc = src; AUDIO.music.src = src; AUDIO.music.currentTime = 0;
    if (playing && save.music) { var p = AUDIO.music.play(); if (p && p.catch) p.catch(function () {}); }
  }
  function startMusic() {
    if (!save.music) return;
    try {
      if (!AUDIO.music) { AUDIO.music = new Audio(); AUDIO.music.preload = 'auto'; AUDIO.music.loop = true; AUDIO.music._ovoSrc = ''; }
      setMusicTheme(musicTheme);
      AUDIO.music.volume = clamp(0.5 * save.musicVol, 0, 1);
      var pr = AUDIO.music.play(); if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function pauseMusic() {
    if (AUDIO.music) { try { AUDIO.music.pause(); } catch (e) {} }
  }

  // ------------------------------------------------------------------ render / sahne
  var canvas = $('game-canvas');
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { $('loading-msg').textContent = 'WEBGL DESTEKLENMIYOR'; return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x05070d, 1);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.78;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.enabled = true;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);
  scene.fog = new THREE.Fog(0x05070d, 55, 260);

  var camera = new THREE.PerspectiveCamera(save.fov, window.innerWidth / window.innerHeight, 0.2, 900);
  camera.position.set(0, 30, 50);

  // ------------------------------------------------------------------ bloom + post isleme (yuksek kalite)
  var post = null;
  function initPost() {
    if (post) return;
    var rtOpts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false };
    if (renderer.capabilities && renderer.capabilities.isWebGL2) rtOpts.samples = 4;
    var rtScene = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    var rtBlurA = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false });
    var rtBlurB = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false });
    var brightMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
        uThreshold: { value: 0.70 },
        uKnee: { value: 0.30 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tDiffuse;',
        'uniform vec2 uTexel;',
        'uniform float uThreshold;',
        'uniform float uKnee;',
        'varying vec2 vUv;',
        'vec3 bright(vec2 uv) {',
        '  vec3 c = texture2D(tDiffuse, uv).rgb;',
        '  float l = max(c.r, max(c.g, c.b));',
        '  float w = smoothstep(uThreshold, uThreshold + uKnee, l);',
        '  return c * w;',
        '}',
        'void main() {',
        '  vec3 sum = bright(vUv) * 0.227027;',
        '  sum += (bright(vUv + vec2(uTexel.x * 1.384615, 0.0)) + bright(vUv - vec2(uTexel.x * 1.384615, 0.0))) * 0.316216;',
        '  sum += (bright(vUv + vec2(uTexel.x * 3.230769, 0.0)) + bright(vUv - vec2(uTexel.x * 3.230769, 0.0))) * 0.070270;',
        '  gl_FragColor = vec4(sum, 1.0);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false, toneMapped: false
    });
    var blurMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uTexel: { value: new THREE.Vector2(1 / 256, 1 / 256) }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tDiffuse;',
        'uniform vec2 uTexel;',
        'varying vec2 vUv;',
        'void main() {',
        '  vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;',
        '  sum += (texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 1.384615)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 1.384615)).rgb) * 0.316216;',
        '  sum += (texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 3.230769)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 3.230769)).rgb) * 0.070270;',
        '  gl_FragColor = vec4(sum, 1.0);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false, toneMapped: false
    });
    var compMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uBloomStrength: { value: 0.82 },
        uVignette: { value: 0.55 },
        uGrain: { value: 0.018 },
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(1, 1) }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tScene;',
        'uniform sampler2D tBloom;',
        'uniform float uBloomStrength;',
        'uniform float uVignette;',
        'uniform float uGrain;',
        'uniform float uTime;',
        'uniform vec2 uResolution;',
        'varying vec2 vUv;',
        'vec3 linearToSRGB(vec3 c) {',
        '  c = max(c, vec3(0.0));',
        '  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));',
        '}',
        'void main() {',
        '  vec2 uv = vUv;',
        '  vec2 dir = uv - 0.5;',
        '  float dist = length(dir);',
        '  vec2 ca = dir * dist * 0.0035;',
        '  vec3 sceneCol;',
        '  sceneCol.r = texture2D(tScene, uv + ca).r;',
        '  sceneCol.g = texture2D(tScene, uv).g;',
        '  sceneCol.b = texture2D(tScene, uv - ca).b;',
        '  vec3 bloomCol = texture2D(tBloom, uv).rgb;',
        '  vec3 col = sceneCol + bloomCol * uBloomStrength;',
        '  col = linearToSRGB(col);',
        '  float vig = 1.0 - smoothstep(0.38, 0.92, dist);',
        '  col *= mix(1.0, vig, uVignette);',
        '  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));',
        '  col = mix(vec3(lum), col, 1.08);',
        '  col = (col - 0.5) * 1.035 + 0.5;',
        '  float grain = fract(sin(dot(uv * uResolution + uTime * 60.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;',
        '  col += grain * uGrain;',
        '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false, toneMapped: false
    });
    var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), brightMat);
    quad.frustumCulled = false;
    var postScene = new THREE.Scene(); postScene.add(quad);
    var postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    post = {
      rtScene: rtScene, rtBlurA: rtBlurA, rtBlurB: rtBlurB,
      brightMat: brightMat, blurMat: blurMat, compMat: compMat,
      quad: quad, scene: postScene, cam: postCam, w: 1, h: 1,
      resize: function () {
        var size = new THREE.Vector2();
        renderer.getDrawingBufferSize(size);
        var w = Math.max(1, Math.floor(size.x)), h = Math.max(1, Math.floor(size.y));
        this.w = w; this.h = h;
        rtScene.setSize(w, h);
        var bw = Math.max(1, Math.floor(w / 2)), bh = Math.max(1, Math.floor(h / 2));
        rtBlurA.setSize(bw, bh); rtBlurB.setSize(bw, bh);
      },
      render: function (t) {
        renderer.setRenderTarget(rtScene);
        renderer.clear();
        renderer.render(scene, camera);
        quad.material = brightMat;
        brightMat.uniforms.tDiffuse.value = rtScene.texture;
        brightMat.uniforms.uTexel.value.set(1 / Math.max(1, rtScene.width), 1 / Math.max(1, rtScene.height));
        renderer.setRenderTarget(rtBlurA);
        renderer.render(postScene, postCam);
        quad.material = blurMat;
        blurMat.uniforms.tDiffuse.value = rtBlurA.texture;
        blurMat.uniforms.uTexel.value.set(1.4 / Math.max(1, rtBlurA.width), 1.4 / Math.max(1, rtBlurA.height));
        renderer.setRenderTarget(rtBlurB);
        renderer.render(postScene, postCam);
        quad.material = compMat;
        compMat.uniforms.tScene.value = rtScene.texture;
        compMat.uniforms.tBloom.value = rtBlurB.texture;
        compMat.uniforms.uTime.value = t || 0;
        compMat.uniforms.uResolution.value.set(rtScene.width, rtScene.height);
        renderer.setRenderTarget(null);
        renderer.render(postScene, postCam);
      }
    };
    post.resize();
  }
  initPost();

  // ortam haritasi: yansimalar icin yumusak gokyuzu + isik panelleri
  var envTex = null;
  function buildEnvMap() {
    try {
      var pm = new THREE.PMREMGenerator(renderer);
      var es = new THREE.Scene();
      var sg = new THREE.SphereGeometry(40, 24, 16);
      var pos = sg.attributes.position, cols = [], i, y, c;
      var cTop = new THREE.Color(0x9fc0ff), cMid = new THREE.Color(0xfff1de), cBot = new THREE.Color(0x3a3348);
      for (i = 0; i < pos.count; i++) {
        y = pos.getY(i) / 40;
        c = y > 0 ? cMid.clone().lerp(cTop, Math.pow(y, 0.65)) : cMid.clone().lerp(cBot, Math.pow(-y, 0.5));
        cols.push(c.r, c.g, c.b);
      }
      sg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      es.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      function panel(x, y2, z, w, h, col) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
        m.position.set(x, y2, z); m.lookAt(0, 0, 0); es.add(m);
      }
      panel(0, 26, 0, 26, 26, 0xffffff);
      panel(-22, 10, 14, 12, 16, 0xffe2b8);
      panel(24, 8, -10, 10, 14, 0xbcd6ff);
      var rt = pm.fromScene(es, 0.03);
      pm.dispose(); sg.dispose();
      return rt.texture;
    } catch (e) { return null; }
  }
  envTex = buildEnvMap();
  if (envTex) scene.environment = envTex;

  var hemi = new THREE.HemisphereLight(0xdce9ff, 0x4a4258, 0.42); scene.add(hemi);
  var dirLight = new THREE.DirectionalLight(0xfff3e0, 1.55); dirLight.position.set(26, 60, 24); scene.add(dirLight);
  scene.add(dirLight.target);
  var fillLight = new THREE.DirectionalLight(0xa9c8ff, 0.3); fillLight.position.set(-30, 22, -24); scene.add(fillLight);
  var rimLight = new THREE.DirectionalLight(0xffd9b0, 0.25); rimLight.position.set(-12, 14, 30); scene.add(rimLight);
  // oyuncuyu takip eden sicak isiklar (tavan lambasi hissi)
  var followLights = [];
  for (var fl = 0; fl < 2; fl++) {
    var pl0 = new THREE.PointLight(0xffe2b0, 0.55, 46, 1.6); scene.add(pl0); followLights.push(pl0);
  }
  // ------------------------------------------------------------------ oda atmosferleri (aydinlik / gunbatimi / karanlik / titreyen / neon / firtina)
  var MOODS = {
    bright:  { name: 'Aydınlık',  hemiSky: 0x9db4e0, hemiGnd: 0x1a1b28, hemiI: 0.26, dirCol: 0xbcd2ff, dirI: 0.62, fillCol: 0x6f8ec4, fillI: 0.16, rimCol: 0xffd9a8, rimI: 0.18, fogNear: 58, fogFar: 250, exp: 0.76, followCol: 0xffe3b8, followI: 0.42, followDist: 46, lampCol: 0xffe9c4, glowCol: 0xffd08a, glowOp: 0.64, bgMul: 0.48, flicker: 0, storm: 0 },
    sunset:  { name: 'Gün Batımı', hemiSky: 0xd99a70, hemiGnd: 0x2a1a2c, hemiI: 0.20, dirCol: 0xffa25c, dirI: 0.78, fillCol: 0x5b63b8, fillI: 0.18, rimCol: 0xff7a55, rimI: 0.28, fogNear: 48,  fogFar: 215, exp: 0.74, followCol: 0xffc894, followI: 0.50, followDist: 48, lampCol: 0xffd2a0, glowCol: 0xffa860, glowOp: 0.68, bgMul: 0.44, flicker: 0, storm: 0 },
    moody:   { name: 'Karanlık',  hemiSky: 0x4c5c8e, hemiGnd: 0x0d0d16, hemiI: 0.10, dirCol: 0x7f9edb, dirI: 0.28, fillCol: 0x2a3868, fillI: 0.10, rimCol: 0x7fb6e8, rimI: 0.20, fogNear: 26,  fogFar: 145, exp: 0.72, followCol: 0xffd29a, followI: 0.95, followDist: 52, lampCol: 0xffd9a6, glowCol: 0xffc070, glowOp: 0.76, bgMul: 0.22, flicker: 0, storm: 0 },
    flicker: { name: 'Titreyen',  hemiSky: 0x60718a, hemiGnd: 0x12111a, hemiI: 0.13, dirCol: 0xa9b8d8, dirI: 0.36, fillCol: 0x3a4c72, fillI: 0.12, rimCol: 0x8fc2ea, rimI: 0.18, fogNear: 32,  fogFar: 165, exp: 0.74, followCol: 0xffe6c0, followI: 0.82, followDist: 52, lampCol: 0xffe8c0, glowCol: 0xffd08a, glowOp: 0.72, bgMul: 0.30, flicker: 1, storm: 0 },
    neon:    { name: 'Siber',     hemiSky: 0x4590c8, hemiGnd: 0x1c0f32, hemiI: 0.18, dirCol: 0x6cc0e8, dirI: 0.52, fillCol: 0x7048c8, fillI: 0.22, rimCol: 0xff4fc0, rimI: 0.34, fogNear: 40,  fogFar: 190, exp: 0.76, followCol: 0x8fe0ff, followI: 0.70, followDist: 50, lampCol: 0xaee8ff, glowCol: 0x56c8ff, glowOp: 0.8, bgMul: 0.38, flicker: 0, storm: 0 },
    storm:   { name: 'Fırtına',   hemiSky: 0x3e4e72, hemiGnd: 0x0a0c16, hemiI: 0.11, dirCol: 0x86a8e8, dirI: 0.30, fillCol: 0x2a3a62, fillI: 0.11, rimCol: 0x9cc2f0, rimI: 0.22, fogNear: 28,  fogFar: 150, exp: 0.72, followCol: 0xc2d8f8, followI: 0.85, followDist: 50, lampCol: 0xcfe0ff, glowCol: 0x88b4f8, glowOp: 0.66, bgMul: 0.22, flicker: 0.35, storm: 1 }
  };
  MOODS.holiday = { name: 'Yılbaşı Gecesi', hemiSky: 0x2a3a6a, hemiGnd: 0x100a16, hemiI: 0.11, dirCol: 0x8fb8ff, dirI: 0.30, fillCol: 0x344a8a, fillI: 0.12, rimCol: 0xffc27a, rimI: 0.22, fogNear: 28, fogFar: 155, exp: 0.74, followCol: 0xffd6a0, followI: 0.82, followDist: 52, lampCol: 0xffd6a0, glowCol: 0xffc070, glowOp: 0.72, bgMul: 0.24, flicker: 0, storm: 0 };
  var MOOD_KEYS = ['bright', 'sunset', 'moody', 'flicker', 'neon', 'storm', 'holiday'];
  var curMood = MOODS.bright;
  function pickMood(n, isBoss, bi) {
    if (save.theme === 'newyear') return 'holiday';
    if (isBoss) return ['storm', 'moody', 'sunset', 'flicker', 'neon'][bi % 5] || 'storm';
    // odadan odaya hissedilir atmosfer cesitliligi (deterministik)
    var seq = worldOf(n).moods;
    return seq[(n - 1) % seq.length] || 'bright';
  }
  function applyMood(moodKey, th, misty) {
    var m = MOODS[moodKey] || MOODS.bright;
    curMood = m;
    var isLow = Q.eff === 'low';
    hemi.color.setHex(m.hemiSky); hemi.groundColor.setHex(m.hemiGnd);
    hemi.intensity = isLow ? Math.max(0.65, m.hemiI * 1.35) : m.hemiI;
    dirLight.color.setHex(m.dirCol);
    dirLight.intensity = isLow ? Math.max(0.85, m.dirI * 0.85) : m.dirI;
    fillLight.color.setHex(m.fillCol);
    fillLight.intensity = isLow ? m.fillI * 0.75 : m.fillI;
    rimLight.color.setHex(m.rimCol);
    rimLight.intensity = isLow ? m.rimI * 0.75 : m.rimI;
    followLights[0].color.setHex(m.followCol);
    followLights[0].intensity = Q.eff === 'high' ? m.followI : m.followI * 0.88;
    followLights[0].distance = m.followDist;
    followLights[1].color.setHex(m.fillCol);
    followLights[1].intensity = m.followI * 0.42;
    followLights[1].distance = m.followDist * 0.9;
    scene.fog.near = m.fogNear; scene.fog.far = m.fogFar;
    if (misty) { scene.fog.near = Math.min(scene.fog.near, 28); scene.fog.far = Math.min(scene.fog.far, 125); }
    renderer.toneMappingExposure = m.exp * save.bright;
    if (th) {
      var bgC = C(th.bg).multiplyScalar(m.bgMul);
      var fgC = C(th.fog).multiplyScalar(Math.min(1.05, m.bgMul * 1.05));
      if (misty) fgC.lerp(HC(0xc9d8ec), 0.28);
      scene.background = bgC; scene.fog.color = fgC; renderer.setClearColor(bgC, 1);
    }
  }
  function updateAtmosphere(dt) {
    var lv = G.lv; if (!lv) return;
    var m = curMood, t = G.animT, isLow = Q.eff === 'low';
    // firtina simsegi
    var bolt = 0;
    if (m.storm) {
      lv.lightningT = (lv.lightningT === undefined ? 2.5 : lv.lightningT) - dt;
      if (lv.lightningT <= 0) {
        lv.lightningFlash = 1.0;
        lv.lightningT = 2.6 + Math.random() * 4.8;
        if (G.state === 'playing' && !isLow) cam.shake = Math.max(cam.shake, 0.14);
      }
      if (lv.lightningFlash > 0) {
        lv.lightningFlash = Math.max(0, lv.lightningFlash - dt * 3.8);
        bolt = lv.lightningFlash * lv.lightningFlash;
      }
    }
    // titreyen lamba carpanı (gercekci floresan titresimi)
    var baseH = isLow ? Math.max(0.65, m.hemiI * 1.35) : m.hemiI;
    var baseD = isLow ? Math.max(0.85, m.dirI * 0.85) : m.dirI;
    var roomMul = 1;
    if (m.flicker > 0 && !isLow) {
      var fWave = Math.sin(t * 23.7) * Math.sin(t * 7.3) * Math.sin(t * 41.1);
      var drop = fWave > 0.62 ? 0.35 : (fWave < -0.72 ? 0.58 : 1.0);
      roomMul = 1 - m.flicker * (1 - drop) * 0.65;
    }
    hemi.intensity = baseH * roomMul + bolt * 1.15;
    dirLight.intensity = baseD * roomMul + bolt * 2.2;
    followLights[0].intensity = (Q.eff === 'high' ? m.followI : m.followI * 0.88) * (m.flicker > 0 ? (0.85 + 0.15 * roomMul) : 1) + bolt * 0.6;
    if (bolt > 0.01) renderer.toneMappingExposure = (m.exp + bolt * 0.24) * save.bright;
    else renderer.toneMappingExposure = m.exp * save.bright;
    // tavan lambalarini bireysel titret
    if (lv.lamps && lv.lamps.length) {
      for (var li = 0; li < lv.lamps.length; li++) {
        var lp = lv.lamps[li];
        if (m.flicker > 0 || m.storm) {
          var lw = Math.sin(t * (17 + lp.spd) + lp.ph) * Math.sin(t * (5.3 + lp.spd * 0.3) + lp.ph * 1.7);
          var on = lw > (0.58 - m.flicker * 0.14) ? 0.18 : (lw < -0.7 ? 0.52 : 1.0);
          if (bolt > 0.25) on = 1.0;
          lp.glow.material.opacity = lp.baseOp * on + bolt * 0.25;
          var br = 0.25 + 0.75 * on;
          lp.bulb.material.color.setRGB(lp.br * br, lp.bg * br, lp.bb * br);
        } else {
          lp.glow.material.opacity = lp.baseOp * (0.94 + Math.sin(t * 2.1 + lp.ph) * 0.06);
        }
      }
    }
  }

  function onResize() {
    var w = window.innerWidth, h = window.innerHeight;
    if (!(w > 0 && h > 0)) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (post) post.resize();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 120); setTimeout(onResize, 450); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);

  // ------------------------------------------------------------------ grafik kalitesi
  // Q: aktif kalite ozellikleri. perf: otomatik performans olcum sayaclari.
  var Q = { eff: 'high', dprCap: 2, shadows: true, lights: true, parts: true, env: true, shadowEvery: 1, bloom: true };
  var prMax = 1, prCur = 1;
  var perf = { acc: 0, n: 0, slow: 0, shadowFrame: 0 };
  function autoDefaultTier() {
    if (!isTouch) return 'high';
    var weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
    return weak ? 'low' : 'medium';
  }
  var autoTier = autoDefaultTier();
  function qualityEff() { return save.quality === 'auto' ? autoTier : save.quality; }
  function applyQuality() {
    var eff = qualityEff(); Q.eff = eff;
    Q.dprCap = eff === 'low' ? 0.75 : eff === 'medium' ? (isTouch ? 1.15 : 1.35) : (isTouch ? 1.5 : 2);
    Q.shadows = eff !== 'low' && save.shadows !== false; Q.lights = eff !== 'low'; Q.parts = eff !== 'low'; Q.env = eff !== 'low';
    Q.shadowEvery = eff === 'high' ? 2 : 3;
    Q.bloom = eff === 'high' && save.bloom !== false;
    // bloom + renk duzenlemesi yuksek kalitede ve ayarlarda aciksa; orta ve dusukte dogrudan cizim
    renderer.toneMappingExposure = curMood.exp * save.bright;
    prMax = Math.min(window.devicePixelRatio || 1, Q.dprCap);
    prCur = prMax; renderer.setPixelRatio(prCur); onResize();
    // doku filtreleme: dusuk kalitede daha az bellek ve daha hizli ornekleme
    var maxAn = (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 4;
    var an = Math.min(maxAn, eff === 'high' ? 8 : eff === 'medium' ? 4 : 1);
    for (var ti = 0; ti < texKeep.length; ti++) {
      var tx = texKeep[ti];
      if (tx.image && tx.image.width >= 256 && tx.anisotropy !== an) { tx.anisotropy = an; tx.needsUpdate = true; }
    }
    renderer.shadowMap.enabled = Q.shadows;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    dirLight.castShadow = Q.shadows;
    var sm = eff === 'high' ? 2048 : eff === 'medium' ? 1024 : 512;
    dirLight.shadow.mapSize.set(sm, sm);
    if ('radius' in dirLight.shadow) dirLight.shadow.radius = eff === 'high' ? 3 : 2;
    var sc = dirLight.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 5; sc.far = 150; sc.updateProjectionMatrix();
    dirLight.shadow.bias = -0.0004; dirLight.shadow.normalBias = 0.035;
    if (dirLight.shadow.map) { dirLight.shadow.map.dispose(); dirLight.shadow.map = null; }
    scene.environment = Q.env ? envTex : null;
    hemi.intensity = eff === 'low' ? 0.50 : 0.26;
    dirLight.intensity = eff === 'low' ? 0.70 : 0.62;
    fillLight.intensity = eff === 'low' ? 0.10 : 0.16;
    rimLight.intensity = eff === 'low' ? 0.05 : 0.18;
    followLights[0].visible = Q.lights; followLights[1].visible = Q.lights && eff === 'high';
    followLights[0].intensity = eff === 'high' ? 0.42 : 0.36;
    if (G.lv) { applyMood(G.lv.moodKey, G.lv.theme, G.lv.misty); applyLevelQuality(); }
  }
  function windowFlowCount(max) { return Q.eff === 'high' ? max : (Q.eff === 'medium' ? Math.floor(max * 0.5) : Math.floor(max * 0.32)); }
  function applyLevelQuality() {
    if (!G.root) return;
    G.root.traverse(function (o) {
      if (!o.userData) return;
      if (o.userData.lampLight) o.visible = Q.lights;
      if (o.userData.fx) o.visible = Q.parts;
      if (o.userData.highOnly) o.visible = Q.eff === 'high';
      if (o.userData.medOnly) o.visible = Q.eff !== 'low';
    });
    if (G.partsRoot) G.partsRoot.visible = Q.parts;
    if (G.lv && G.lv.windowFlow) {
      var wfQ = G.lv.windowFlow;
      wfQ.count = windowFlowCount(wfQ.max);
      wfQ.points.geometry.setDrawRange(0, wfQ.count);
    }
    if (Q.shadows) renderer.shadowMap.needsUpdate = true;
  }
  // Otomatik performans: kare suresi bozulursa once cozunurlugu, yetmezse kalite seviyesini dusurur.
  function autoPerf(rawDt) {
    if (save.quality !== 'auto' || !(rawDt > 0.004 && rawDt < 0.25)) return;
    if (G.state !== 'playing' && G.state !== 'dead') return;
    perf.acc += rawDt; perf.n++;
    if (perf.n < (isTouch ? 60 : 90)) return;
    var avg = perf.acc / perf.n; perf.acc = 0; perf.n = 0;
    if (avg > 0.033) {
      if (prCur > 0.72) { prCur = Math.max(0.7, prCur - 0.12); renderer.setPixelRatio(prCur); onResize(); }
      else if (avg > 0.042) {
        perf.slow++;
        if (perf.slow >= 2 && autoTier !== 'low') { perf.slow = 0; autoTier = autoTier === 'high' ? 'medium' : 'low'; applyQuality(); }
      } else perf.slow = 0;
    } else if (avg < 0.0185) {
      perf.slow = 0;
      if (prCur < prMax) { prCur = Math.min(prMax, prCur + 0.1); renderer.setPixelRatio(prCur); onResize(); }
    }
  }

  // ------------------------------------------------------------------ ortak dokular / materyal
  var texKeep = [];
  var starTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#050b1e'); gr.addColorStop(0.55, '#122a5c'); gr.addColorStop(1, '#2f5f9e');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (var n = 0; n < 5; n++) {
      var nx = Math.random() * 256, ny = Math.random() * 256, nr = 50 + Math.random() * 70;
      var rg = g.createRadialGradient(nx, ny, 0, nx, ny, nr);
      rg.addColorStop(0, 'rgba(120,150,255,0.16)'); rg.addColorStop(1, 'rgba(120,150,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
    }
    for (var i = 0; i < 220; i++) {
      var r = Math.random();
      g.fillStyle = 'rgba(255,255,255,' + (0.25 + Math.random() * 0.75).toFixed(2) + ')';
      g.beginPath(); g.arc(Math.random() * 256, Math.random() * 90, r < 0.85 ? 0.5 + Math.random() * 1.1 : 1.6 + Math.random() * 1.4, 0, 6.283); g.fill();
    }
    // ufuk parlamasi + uzak sehir silueti (pencereye derinlik verir)
    var hg = g.createLinearGradient(0, 150, 0, 256);
    hg.addColorStop(0, 'rgba(90,130,220,0)'); hg.addColorStop(0.65, 'rgba(70,105,190,0.34)'); hg.addColorStop(1, 'rgba(255,160,90,0.18)');
    g.fillStyle = hg; g.fillRect(0, 150, 256, 106);
    g.fillStyle = '#0a1738'; var bx = 0;
    while (bx < 256) { var bw = 10 + Math.random() * 18, bh = 18 + Math.random() * 32; g.fillRect(bx, 256 - bh, bw, bh); bx += bw + 1 + Math.random() * 3; }
    g.fillStyle = '#071026'; var fx = 0;
    while (fx < 256) { var fw = 14 + Math.random() * 24, fh = 8 + Math.random() * 20; g.fillRect(fx, 256 - fh, fw, fh); fx += fw + 2 + Math.random() * 4; }
    for (i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,214,140,' + (0.35 + Math.random() * 0.6).toFixed(2) + ')'; g.fillRect(Math.random() * 256, 208 + Math.random() * 42, 1.4, 1.8); }
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.userData.keep = true; texKeep.push(t); return t;
  })();
  // ------------------------------------------------------------------ gercekci dokular (prosedurel, gri tonlamali; renk malzemeden gelir)
  function mkTex(size, draw) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'); draw(g, size);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = Math.min(8, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 4);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.userData.keep = true; texKeep.push(t); return t;
  }
  function texGrain(g, S, n, a) { for (var i = 0; i < n; i++) { var v = Math.random() < 0.5 ? 255 : 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (Math.random() * a).toFixed(3) + ')'; var s = 1 + Math.random() * 2.4; g.fillRect(Math.random() * S, Math.random() * S, s, s); } }
  function texBlotch(g, S, n, a, dark) { for (var i = 0; i < n; i++) { var x = Math.random() * S, y = Math.random() * S, r = S * (0.08 + Math.random() * 0.22); var rg = g.createRadialGradient(x, y, 0, x, y, r); var v = dark ? '0,0,0' : '255,255,255'; rg.addColorStop(0, 'rgba(' + v + ',' + (Math.random() * a).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(' + v + ',0)'); g.fillStyle = rg; g.fillRect(0, 0, S, S); } }
  var plasterTex = mkTex(512, function (g, S) {
    g.fillStyle = '#c6c6c6'; g.fillRect(0, 0, S, S);
    texBlotch(g, S, 16, 0.07, true); texBlotch(g, S, 12, 0.06, false);
    g.strokeStyle = 'rgba(0,0,0,0.03)'; g.lineWidth = 2;
    for (var i = 0; i < 26; i++) { var x = Math.random() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (Math.random() - 0.5) * 30, S); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,0.11)'; g.lineWidth = 1.3;
    for (i = 0; i < 6; i++) { var cx = 40 + Math.random() * (S - 80), cy = 40 + Math.random() * (S - 80); g.beginPath(); g.moveTo(cx, cy); var px = cx, py = cy; for (var k = 0; k < 4; k++) { px += (Math.random() - 0.5) * 34; py += (Math.random() - 0.5) * 34; g.lineTo(px, py); } g.stroke(); }
    texGrain(g, S, 6400, 0.1);
  });
  var brickTex = mkTex(512, function (g, S) {
    g.fillStyle = '#8d8d8d'; g.fillRect(0, 0, S, S);
    var rows = 8, bh = S / rows, bw = S / 3;
    for (var r = 0; r < rows; r++) {
      var off = (r % 2) * bw / 2;
      for (var c = -1; c < 4; c++) {
        var v = 188 + Math.round(Math.random() * 34), x = c * bw + off + 3, y = r * bh + 3;
        var gr = g.createLinearGradient(x, y, x, y + bh - 6); gr.addColorStop(0, 'rgb(' + (v + 16) + ',' + (v + 16) + ',' + (v + 16) + ')'); gr.addColorStop(1, 'rgb(' + (v - 22) + ',' + (v - 22) + ',' + (v - 22) + ')');
        g.fillStyle = gr; g.fillRect(x, y, bw - 6, bh - 6);
        g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, y + bh - 10, bw - 6, 4); g.fillRect(x + bw - 10, y, 4, bh - 6);
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, y, bw - 6, 3);
      }
    }
    texBlotch(g, S, 16, 0.07, true); texGrain(g, S, 6000, 0.12);
  });
  var stoneTex = mkTex(512, function (g, S) {
    g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 95; i++) {
      var x = Math.random() * S, y = Math.random() * S, rx = 18 + Math.random() * 46, ry = 12 + Math.random() * 34, v = Math.random() < 0.5 ? 255 : 0;
      g.save(); g.translate(x, y); g.rotate(Math.random() * 3.14); g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.03 + Math.random() * 0.055).toFixed(3) + ')'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 6.283); g.fill(); g.restore();
    }
    g.strokeStyle = 'rgba(0,0,0,0.17)'; g.lineWidth = 1.5;
    for (i = 0; i < 10; i++) { var cx = Math.random() * S, cy = Math.random() * S; g.beginPath(); g.moveTo(cx, cy); for (var k = 0; k < 5; k++) { cx += (Math.random() - 0.5) * 74; cy += (Math.random() - 0.5) * 50; g.lineTo(cx, cy); } g.stroke(); }
    texGrain(g, S, 9000, 0.16);
  });
  var metalPanelTex = mkTex(512, function (g, S) {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, S, S);
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
      var px = x * 128 + 3, py = y * 128 + 3, v = 186 + Math.round(Math.random() * 9);
      var gr = g.createLinearGradient(px, py, px + 122, py + 122); gr.addColorStop(0, 'rgb(' + (v + 30) + ',' + (v + 30) + ',' + (v + 30) + ')'); gr.addColorStop(0.5, 'rgb(' + v + ',' + v + ',' + v + ')'); gr.addColorStop(1, 'rgb(' + (v - 26) + ',' + (v - 26) + ',' + (v - 26) + ')');
      g.fillStyle = gr; g.fillRect(px, py, 122, 122);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(px, py, 122, 3); g.fillRect(px, py, 3, 122);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(px, py + 119, 122, 3); g.fillRect(px + 119, py, 3, 122);
      for (var k = 0; k < 26; k++) { g.fillStyle = 'rgba(255,255,255,' + (0.03 + Math.random() * 0.05).toFixed(3) + ')'; g.fillRect(px + Math.random() * 118, py, 1.5, 122); }
      [[10, 10], [112, 10], [10, 112], [112, 112]].forEach(function (rv) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(px + rv[0] + 1.5, py + rv[1] + 2, 4, 0, 6.283); g.fill(); g.fillStyle = '#d6d6d6'; g.beginPath(); g.arc(px + rv[0], py + rv[1], 3.6, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(px + rv[0] - 1, py + rv[1] - 1, 1.3, 0, 6.283); g.fill(); });
    }
    texGrain(g, S, 2600, 0.08);
  });
  var woodTex = mkTex(512, function (g, S) {
    var planks = 4, ph = S / planks;
    for (var p = 0; p < planks; p++) {
      var v = 160 + Math.round(Math.random() * 34), y0 = p * ph;
      var gr = g.createLinearGradient(0, y0, S, y0 + ph); gr.addColorStop(0, 'rgb(' + v + ',' + v + ',' + v + ')'); gr.addColorStop(0.5, 'rgb(' + (v + 22) + ',' + (v + 22) + ',' + (v + 22) + ')'); gr.addColorStop(1, 'rgb(' + (v - 16) + ',' + (v - 16) + ',' + (v - 16) + ')');
      g.fillStyle = gr; g.fillRect(0, y0, S, ph);
      g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 1.4;
      for (var k = 0; k < 14; k++) { var yy = y0 + 6 + Math.random() * (ph - 12); g.beginPath(); g.moveTo(0, yy); for (var x = 0; x <= S; x += 16) g.lineTo(x, yy + Math.sin(x * 0.05 + k) * 2.6 + (Math.random() - 0.5) * 1.6); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, y0 + ph - 2.5, S, 2.5); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, y0, S, 2);
      if (Math.random() < 0.9) { var kx = 30 + Math.random() * (S - 60), ky = y0 + 14 + Math.random() * (ph - 28); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(kx, ky, 8, 4.5, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(kx, ky, 4, 2, 0, 0, 6.283); g.fill(); }
    }
    texGrain(g, S, 3200, 0.08);
  });
  var marbleTex = mkTex(512, function (g, S) {
    g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, S, S);
    texBlotch(g, S, 10, 0.06, true); texBlotch(g, S, 8, 0.1, false);
    for (var i = 0; i < 30; i++) {
      g.strokeStyle = 'rgba(40,40,40,' + (0.1 + Math.random() * 0.22).toFixed(3) + ')'; g.lineWidth = 0.8 + Math.random() * 2.4;
      var x = Math.random() * S, y = Math.random() * S; g.beginPath(); g.moveTo(x, y);
      for (var k = 0; k < 8; k++) { x += (Math.random() - 0.35) * 46; y += (Math.random() - 0.5) * 30; g.lineTo(x, y); } g.stroke();
    }
    texGrain(g, S, 2000, 0.05);
  });
  var metalDeckTex = mkTex(128, function (g, S) {
    g.fillStyle = '#bcbcbc'; g.fillRect(0, 0, S, S);
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
      var cx = x * 32 + 16 + (y % 2) * 16, cy = y * 32 + 16, a = ((x + y) % 2 ? 1 : -1) * 0.78;
      g.save(); g.translate(cx % S, cy); g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,0.34)'; g.beginPath(); g.ellipse(1.5, 2, 11, 3.6, 0, 0, 6.283); g.fill();
      g.fillStyle = '#dcdcdc'; g.beginPath(); g.ellipse(0, 0, 10.5, 3.4, 0, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-1, -1, 7, 1.7, 0, 0, 6.283); g.fill();
      g.restore();
    }
    texGrain(g, S, 500, 0.08);
  });
  var iceTex = mkTex(512, function (g, S) {
    g.fillStyle = '#d6e2ea'; g.fillRect(0, 0, S, S);
    texBlotch(g, S, 10, 0.12, false); texBlotch(g, S, 8, 0.06, true);
    for (var i = 0; i < 40; i++) {
      g.strokeStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.5).toFixed(3) + ')'; g.lineWidth = 0.8 + Math.random() * 1.8;
      var x = Math.random() * S, y = Math.random() * S; g.beginPath(); g.moveTo(x, y);
      for (var k = 0; k < 4; k++) { x += (Math.random() - 0.5) * 70; y += (Math.random() - 0.5) * 70; g.lineTo(x, y); } g.stroke();
    }
    g.strokeStyle = 'rgba(60,90,120,0.25)'; g.lineWidth = 1.2;
    for (i = 0; i < 11; i++) { var cx = Math.random() * S, cy = Math.random() * S; g.beginPath(); g.moveTo(cx, cy); for (var k2 = 0; k2 < 5; k2++) { cx += (Math.random() - 0.5) * 110; cy += (Math.random() - 0.5) * 80; g.lineTo(cx, cy); } g.stroke(); }
    texGrain(g, S, 2800, 0.12);
  });
  var stripeTex = mkTex(128, function (g, S) {
    g.fillStyle = '#e8b21c'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#1b1d24';
    for (var i = -S; i < S * 2; i += 44) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 22, 0); g.lineTo(i + 22 + S, S); g.lineTo(i + S, S); g.closePath(); g.fill(); }
    texGrain(g, S, 600, 0.14);
  });
  var trampTex = mkTex(256, function (g, S) {
    var gr = g.createRadialGradient(S / 2, S / 2, 8, S / 2, S / 2, S / 2); gr.addColorStop(0, '#2a6f8e'); gr.addColorStop(0.55, '#18465e'); gr.addColorStop(1, '#0d2a3a');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(140,230,255,0.5)'; g.lineWidth = 2;
    [22, 46, 70, 96, 122].forEach(function (r) { g.beginPath(); g.arc(S / 2, S / 2, r, 0, 6.283); g.stroke(); });
    g.strokeStyle = 'rgba(140,230,255,0.22)'; g.lineWidth = 1.5;
    for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8; g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * 16, S / 2 + Math.sin(a) * 16); g.lineTo(S / 2 + Math.cos(a) * 126, S / 2 + Math.sin(a) * 126); g.stroke(); }
    g.fillStyle = 'rgba(160,240,255,0.85)'; g.beginPath(); g.arc(S / 2, S / 2, 10, 0, 6.283); g.fill();
  });
  var crackTex = mkTex(256, function (g, S) {
    g.fillStyle = '#d8ecf8'; g.fillRect(0, 0, S, S);
    texBlotch(g, S, 10, 0.2, false);
    g.strokeStyle = 'rgba(40,70,100,0.55)'; g.lineWidth = 1.6;
    for (var i = 0; i < 10; i++) { var x = Math.random() * S, y = Math.random() * S; g.beginPath(); g.moveTo(x, y); for (var k = 0; k < 5; k++) { x += (Math.random() - 0.5) * 70; y += (Math.random() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.1;
    for (i = 0; i < 6; i++) { var x2 = Math.random() * S, y2 = Math.random() * S; g.beginPath(); g.moveTo(x2, y2); for (var k2 = 0; k2 < 4; k2++) { x2 += (Math.random() - 0.5) * 50; y2 += (Math.random() - 0.5) * 50; g.lineTo(x2, y2); } g.stroke(); }
    texGrain(g, S, 700, 0.08);
  });
  // Duvar paneli / havalandirma / uyari levhasi dokulari (daha derin ortam icin)
  var panelTex = mkTex(512, function (g, S) {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, S, S);
    for (var py = 0; py < 2; py++) for (var px = 0; px < 2; px++) {
      var x = px * 256, y = py * 256, gr = g.createLinearGradient(x, y, x, y + 256);
      gr.addColorStop(0, '#cfcfcf'); gr.addColorStop(0.5, '#b4b4b4'); gr.addColorStop(1, '#9e9e9e');
      g.fillStyle = gr; g.fillRect(x + 8, y + 8, 240, 240);
      g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(x + 8, y + 8, 240, 7); g.fillRect(x + 8, y + 8, 7, 240);
      g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(x + 8, y + 241, 240, 7); g.fillRect(x + 241, y + 8, 7, 240);
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 3; g.strokeRect(x + 28, y + 28, 200, 200);
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2; g.strokeRect(x + 33, y + 33, 190, 190);
      [[22, 22], [234, 22], [22, 234], [234, 234]].forEach(function (rv) {
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(x + rv[0] + 2, y + rv[1] + 2, 6, 0, 6.283); g.fill();
        g.fillStyle = '#d8d8d8'; g.beginPath(); g.arc(x + rv[0], y + rv[1], 5, 0, 6.283); g.fill();
      });
      g.fillStyle = 'rgba(0,0,0,0.08)'; for (var k = 0; k < 5; k++) g.fillRect(x + 46 + k * 32, y + 46, 12, 164);
    }
    texBlotch(g, S, 10, 0.09, true); texBlotch(g, S, 6, 0.05, false); texGrain(g, S, 3800, 0.1);
  });
  var ventTex = mkTex(256, function (g, S) {
    g.fillStyle = '#8b8b8b'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#5d5d5d'; g.fillRect(14, 18, 228, 220);
    g.fillStyle = '#161616';
    for (var y = 38; y < 216; y += 26) g.fillRect(30, y, 196, 13);
    g.fillStyle = '#c9c9c9'; for (y = 46; y < 216; y += 26) g.fillRect(30, y, 196, 2);
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 8; g.strokeRect(14, 18, 228, 220);
    [[26, 30], [230, 30], [26, 226], [230, 226]].forEach(function (rv) { g.fillStyle = '#d2d2d2'; g.beginPath(); g.arc(rv[0], rv[1], 5.5, 0, 6.283); g.fill(); });
    texGrain(g, S, 1200, 0.12);
  });
  var signTex = mkTex(256, function (g, S) {
    g.fillStyle = '#1b1d24'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#f1b321'; g.fillRect(10, 10, 236, 236);
    g.fillStyle = '#181a20'; g.fillRect(24, 24, 208, 208);
    g.fillStyle = '#f1b321'; g.beginPath(); g.moveTo(128, 42); g.lineTo(214, 190); g.lineTo(42, 190); g.closePath(); g.fill();
    g.fillStyle = '#181a20'; g.fillRect(120, 86, 16, 62); g.beginPath(); g.arc(128, 166, 10, 0, 6.283); g.fill();
    g.fillStyle = '#f1b321'; for (var i = 0; i < 9; i++) { g.save(); g.translate(i * 32, 206); g.rotate(-0.5); g.fillRect(0, 0, 16, 34); g.restore(); }
    texGrain(g, S, 700, 0.12);
  });
  var TEX = { plaster: plasterTex, brick: brickTex, stone: stoneTex, metal: metalPanelTex, wood: woodTex, marble: marbleTex, deck: metalDeckTex, ice: iceTex, panel: panelTex, vent: ventTex, sign: signTex };
  var lavaTexture = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = '#cf3d16'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 46; i++) {
      var x = Math.random() * 256, y = Math.random() * 256, r = 14 + Math.random() * 44;
      var rg = g.createRadialGradient(x, y, 0, x, y, r);
      var hot = Math.random() < 0.55;
      rg.addColorStop(0, hot ? 'rgba(255,214,110,0.8)' : 'rgba(96,12,8,0.6)');
      rg.addColorStop(1, hot ? 'rgba(255,180,60,0)' : 'rgba(150,20,10,0)');
      g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.userData.keep = true; texKeep.push(t); return t;
  })();
  var glowTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c); t.userData.keep = true; texKeep.push(t); return t;
  })();
  // pencere akis damlasi: dikey ince cizgi
  var rainTex = (function () {
    var c = document.createElement('canvas'); c.width = 16; c.height = 64;
    var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(5.5, 0, 5, 64);
    var t = new THREE.CanvasTexture(c); t.userData.keep = true; texKeep.push(t); return t;
  })();
  function makeGlow(color, scale, opacity) {
    var m = new THREE.SpriteMaterial({ map: glowTex, color: color, transparent: true, opacity: opacity === undefined ? 0.5 : opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    var s = new THREE.Sprite(m); s.scale.set(scale, scale, 1); return s;
  }
  // lav buhari: yumusak, hafif dokulu duman lekesi
  var steamTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 96;
    var g = c.getContext('2d');
    for (var i = 0; i < 8; i++) {
      var x = 48 + (Math.random() - 0.5) * 28, y = 48 + (Math.random() - 0.5) * 28, r = 18 + Math.random() * 24;
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.30)');
      gr.addColorStop(0.55, 'rgba(255,255,255,0.13)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
    }
    var t = new THREE.CanvasTexture(c); t.userData.keep = true; texKeep.push(t); return t;
  })();
  // lav uzerinde gecici parlak iz: sicak merkez, halka ve isinmis catlaklar
  var lavaMarkTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,220,0.95)'); gr.addColorStop(0.22, 'rgba(255,214,110,0.75)'); gr.addColorStop(0.55, 'rgba(255,120,40,0.35)'); gr.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(255,240,180,0.55)'; g.lineWidth = 3;
    for (var i = 0; i < 7; i++) {
      var a = i / 7 * 6.283 + Math.random() * 0.5;
      g.beginPath(); g.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12);
      g.lineTo(64 + Math.cos(a + 0.25) * (34 + Math.random() * 15), 64 + Math.sin(a + 0.25) * (34 + Math.random() * 15)); g.stroke();
    }
    var t = new THREE.CanvasTexture(c); t.userData.keep = true; texKeep.push(t); return t;
  })();
  // isik huzmesi + zemin isik havuzu + yilbasi penceresi dokulari
  var shaftTex = (function () {
    var c = document.createElement('canvas'); c.width = 64; c.height = 256; var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.62, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    var t = new THREE.CanvasTexture(c); t.userData.keep = true; texKeep.push(t); return t;
  })();
  var poolTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.38)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c); t.userData.keep = true; texKeep.push(t); return t;
  })();
  var snowWinTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 512; var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#030817'); gr.addColorStop(0.5, '#0b1c3f'); gr.addColorStop(1, '#1c3760');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    for (var i = 0; i < 190; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.25 + Math.random() * 0.75).toFixed(2) + ')'; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 300, Math.random() < 0.85 ? 0.7 + Math.random() * 1.4 : 2 + Math.random() * 1.6, 0, 6.283); g.fill(); }
    var mg = g.createRadialGradient(392, 104, 6, 392, 104, 78); mg.addColorStop(0, 'rgba(220,236,255,0.95)'); mg.addColorStop(0.24, 'rgba(190,220,255,0.55)'); mg.addColorStop(1, 'rgba(140,180,255,0)'); g.fillStyle = mg; g.fillRect(300, 10, 190, 190);
    g.fillStyle = 'rgba(225,240,255,0.95)'; g.beginPath(); g.arc(392, 104, 26, 0, 6.283); g.fill();
    for (i = 0; i < 140; i++) { g.fillStyle = 'rgba(235,246,255,' + (0.45 + Math.random() * 0.5).toFixed(2) + ')'; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2.6, 0, 6.283); g.fill(); }
    // uzak dag sirasi (atmosferik derinlik)
    g.fillStyle = '#27466f'; g.beginPath(); g.moveTo(0, 376); g.lineTo(70, 322); g.lineTo(128, 356); g.lineTo(198, 306); g.lineTo(262, 350); g.lineTo(332, 300); g.lineTo(404, 350); g.lineTo(470, 320); g.lineTo(512, 360); g.lineTo(512, 512); g.lineTo(0, 512); g.closePath(); g.fill();
    g.fillStyle = '#b9d3ee'; g.beginPath(); g.moveTo(0, 376); g.lineTo(70, 322); g.lineTo(90, 338); g.lineTo(62, 338); g.lineTo(0, 392); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(198, 306); g.lineTo(230, 327); g.lineTo(188, 333); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(332, 300); g.lineTo(366, 323); g.lineTo(322, 328); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,206,130,0.85)'; for (i = 0; i < 16; i++) { g.fillRect(24 + i * 31 + (i % 3) * 6, 382 + (i % 4) * 6, 3, 2); }
    g.fillStyle = '#cfe2f7'; g.beginPath(); g.moveTo(0, 420); g.quadraticCurveTo(120, 360, 240, 414); g.quadraticCurveTo(360, 458, 512, 392); g.lineTo(512, 512); g.lineTo(0, 512); g.closePath(); g.fill();
    g.fillStyle = '#e8f3ff'; g.beginPath(); g.moveTo(0, 462); g.quadraticCurveTo(150, 408, 310, 458); g.quadraticCurveTo(420, 492, 512, 450); g.lineTo(512, 512); g.lineTo(0, 512); g.closePath(); g.fill();
    for (i = 0; i < 11; i++) {
      var tx = 22 + i * 47 + (i % 2) * 9, ty = 398 - (i % 3) * 8, th = 48 + (i % 4) * 14;
      g.fillStyle = '#0d2436'; g.beginPath(); g.moveTo(tx, ty - th); g.lineTo(tx + 20, ty); g.lineTo(tx - 20, ty); g.closePath(); g.fill();
      g.fillStyle = '#e8f3ff'; g.beginPath(); g.moveTo(tx, ty - th); g.lineTo(tx + 12, ty - th * 0.62); g.lineTo(tx - 12, ty - th * 0.62); g.closePath(); g.fill();
    }
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.userData.keep = true; texKeep.push(t); return t;
  })();
  var shaftMatBase = new THREE.MeshBasicMaterial({ map: shaftTex, color: HC(0xbcd8ff), transparent: true, opacity: 0.085, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  var lampConeMatBase = new THREE.MeshBasicMaterial({ map: shaftTex, color: HC(0xffd9a0), transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  var poolMatBase = new THREE.MeshBasicMaterial({ map: poolTex, color: HC(0xbfd8ff), transparent: true, opacity: 0.17, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  var warmPoolMatBase = new THREE.MeshBasicMaterial({ map: poolTex, color: HC(0xffd9a0), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });

  // ------------------------------------------------------------------ temalar (gercekci mekanlar)
  var THEMES = [
    { name: 'Çimento Fabrikası', wallTex: 'plaster', platTex: 'metal', decor: 'factory', metal: 0.6, rough: 0.55,
      bg: [0.07, 0.09, 0.13], wall: [0.5, 0.54, 0.6], wallD: [0.32, 0.35, 0.41], plat: [0.5, 0.53, 0.58], cap: [0.62, 0.65, 0.7], side: [0.3, 0.32, 0.37], accent: [1.0, 0.62, 0.22], lava: [1.0, 0.45, 0.15], fog: [0.08, 0.1, 0.15] },
    { name: 'Eski Kütüphane', wallTex: 'plaster', platTex: 'wood', decor: 'library', metal: 0.05, rough: 0.72,
      bg: [0.09, 0.07, 0.05], wall: [0.6, 0.48, 0.34], wallD: [0.4, 0.3, 0.2], plat: [0.5, 0.36, 0.22], cap: [0.66, 0.47, 0.29], side: [0.3, 0.2, 0.12], accent: [1.0, 0.74, 0.32], lava: [0.95, 0.4, 0.2], fog: [0.11, 0.08, 0.06] },
    { name: 'Taş Kale', wallTex: 'brick', platTex: 'stone', decor: 'castle', metal: 0.05, rough: 0.8,
      bg: [0.06, 0.07, 0.11], wall: [0.46, 0.48, 0.56], wallD: [0.3, 0.32, 0.4], plat: [0.5, 0.52, 0.57], cap: [0.64, 0.66, 0.7], side: [0.3, 0.32, 0.37], accent: [1.0, 0.76, 0.32], lava: [1.0, 0.42, 0.18], fog: [0.07, 0.08, 0.13] },
    { name: 'Buz Mağarası', wallTex: 'stone', platTex: 'ice', decor: 'ice', metal: 0.1, rough: 0.25,
      bg: [0.05, 0.1, 0.16], wall: [0.42, 0.58, 0.74], wallD: [0.24, 0.37, 0.52], plat: [0.5, 0.68, 0.86], cap: [0.7, 0.86, 0.98], side: [0.26, 0.42, 0.58], accent: [0.5, 0.82, 1.0], lava: [0.2, 0.52, 0.92], fog: [0.06, 0.11, 0.18] },
    { name: 'Paslı Tersane', wallTex: 'metal', platTex: 'metal', decor: 'shipyard', metal: 0.6, rough: 0.5,
      bg: [0.08, 0.06, 0.06], wall: [0.5, 0.36, 0.28], wallD: [0.33, 0.23, 0.18], plat: [0.46, 0.38, 0.32], cap: [0.6, 0.5, 0.42], side: [0.32, 0.24, 0.19], accent: [1.0, 0.56, 0.2], lava: [0.98, 0.36, 0.1], fog: [0.09, 0.07, 0.06] },
    { name: 'Mermer Saray', wallTex: 'plaster', platTex: 'marble', decor: 'palace', metal: 0.15, rough: 0.35,
      bg: [0.06, 0.06, 0.1], wall: [0.58, 0.56, 0.66], wallD: [0.38, 0.36, 0.46], plat: [0.5, 0.48, 0.56], cap: [0.82, 0.8, 0.86], side: [0.42, 0.38, 0.34], accent: [1.0, 0.8, 0.36], lava: [0.9, 0.32, 0.42], fog: [0.08, 0.08, 0.13] },
    { name: 'Kırmızı Kanyon', wallTex: 'stone', platTex: 'stone', decor: 'canyon', metal: 0.05, rough: 0.88,
      bg: [0.12, 0.06, 0.04], wall: [0.62, 0.36, 0.25], wallD: [0.43, 0.23, 0.16], plat: [0.52, 0.33, 0.23], cap: [0.72, 0.5, 0.36], side: [0.42, 0.25, 0.17], accent: [1.0, 0.75, 0.32], lava: [1.0, 0.46, 0.14], fog: [0.15, 0.08, 0.05] },
    { name: 'Eski Rasathane', wallTex: 'plaster', platTex: 'wood', decor: 'observatory', metal: 0.25, rough: 0.5,
      bg: [0.03, 0.04, 0.1], wall: [0.28, 0.32, 0.48], wallD: [0.16, 0.19, 0.31], plat: [0.4, 0.3, 0.22], cap: [0.55, 0.42, 0.3], side: [0.2, 0.15, 0.1], accent: [0.6, 0.8, 1.0], lava: [0.3, 0.42, 1.0], fog: [0.04, 0.05, 0.11] }
  ];

  // ------------------------------------------------------------------ dunyalar (her 20 bolumde yeni dunya + yeni mekanik)
  var NEON_THEME = { name: 'Neon Şehri', wallTex: 'panel', platTex: 'metal', decor: 'observatory', metal: 0.55, rough: 0.42,
    bg: [0.03, 0.02, 0.08], wall: [0.24, 0.18, 0.44], wallD: [0.12, 0.09, 0.26], plat: [0.16, 0.2, 0.34], cap: [0.34, 0.46, 0.68], side: [0.08, 0.1, 0.2], accent: [0.25, 0.9, 1.0], lava: [0.8, 0.25, 0.9], fog: [0.04, 0.03, 0.1] };
  var WORLDS = [
    { id: 1, name: 'Çimento Fabrikası', short: 'FABRİKA', mech: 'base', mechName: 'Klasik parkur', theme: THEMES[0], moods: ['bright', 'moody', 'sunset', 'flicker', 'neon', 'bright', 'storm', 'flicker', 'sunset', 'moody'] },
    { id: 2, name: 'Buz Krallığı', short: 'BUZ KRALLIĞI', mech: 'wind', mechName: 'Rüzgâr itişi', theme: THEMES[3], moods: ['bright', 'storm', 'bright', 'flicker', 'moody', 'sunset'] },
    { id: 3, name: 'Neon Şehri', short: 'NEON ŞEHRİ', mech: 'lowgrav', mechName: 'Alçak yerçekimi', theme: NEON_THEME, moods: ['neon', 'moody', 'neon', 'storm', 'flicker'] },
    { id: 4, name: 'Kızıl Kanyon', short: 'KANYON', mech: 'updraft', mechName: 'Yükseliş akımı', theme: THEMES[6], moods: ['sunset', 'bright', 'sunset', 'storm', 'moody', 'flicker'] },
    { id: 5, name: 'Yıldız Rasathanesi', short: 'RASATHANE', mech: 'portal', mechName: 'Işınlanma halkaları', theme: THEMES[7], moods: ['moody', 'bright', 'sunset', 'neon', 'storm'] }
  ];
  function worldOf(n) { var i = Math.floor((n - 1) / 20); if (i < 0) i = 0; if (i > 4) i = 4; return WORLDS[i]; }
  // yildiz + madalya sistemi
  var MEDALS = [
    { id: 'none', name: 'Çaylak', min: 0 },
    { id: 'bronze', name: 'Bronz Madalya', min: 20 },
    { id: 'silver', name: 'Gümüş Madalya', min: 75 },
    { id: 'gold', name: 'Altın Madalya', min: 150 },
    { id: 'diamond', name: 'Elmas Madalya', min: 240 }
  ];
  function totalStars() { var s = 0; for (var k in save.stars) { var v = save.stars[k]; if (v > 0) s += Math.min(3, v); } return s; }
  function medalFor(total) { var m = MEDALS[0]; for (var i = 0; i < MEDALS.length; i++) if (total >= MEDALS[i].min) m = MEDALS[i]; return m; }
  function updateMedalUI() {
    var ts = totalStars(), md = medalFor(ts), mm = $('menu-medal');
    if (mm) mm.textContent = '★ ' + ts + ' / 300 · ' + md.name;
  }

  // ------------------------------------------------------------------ oyuncu modeli (OvO: beyaz yuvarlak kafa, kapsonlu mont, atki, eldiven, spor ayakkabi)
  var playerModel = null, fpGun = null;
  function buildPlayerModel() {
    var g = new THREE.Group();
    var white = new THREE.MeshStandardMaterial({ color: HC(0xf7f8fc), roughness: 0.28, metalness: 0.02, envMapIntensity: 0.6 });
    var cloth = new THREE.MeshStandardMaterial({ color: HC(0x27304a), roughness: 0.82, metalness: 0.02, bumpMap: TEX.plaster, bumpScale: 0.012, envMapIntensity: 0.25 });
    var clothL = new THREE.MeshStandardMaterial({ color: HC(0x3d4a6b), roughness: 0.78, metalness: 0.03, bumpMap: TEX.plaster, bumpScale: 0.012, envMapIntensity: 0.3 });
    var ink = new THREE.MeshStandardMaterial({ color: HC(0x11141f), roughness: 0.5, metalness: 0.15, envMapIntensity: 0.45 });
    var dark = new THREE.MeshStandardMaterial({ color: HC(0x05060a), roughness: 0.16, metalness: 0.1 });
    var scarfM = new THREE.MeshStandardMaterial({ color: HC(0xe2493c), roughness: 0.74, metalness: 0.02, envMapIntensity: 0.25 });
    var gold = new THREE.MeshStandardMaterial({ color: HC(0xf2b632), roughness: 0.3, metalness: 0.85, envMapIntensity: 1.0 });
    var sole = new THREE.MeshStandardMaterial({ color: HC(0xeef1f7), roughness: 0.6, metalness: 0.02 });
    var packM = new THREE.MeshStandardMaterial({ color: HC(0x1c2233), roughness: 0.78, metalness: 0.05, bumpMap: TEX.plaster, bumpScale: 0.01, envMapIntensity: 0.25 });
    var pink = new THREE.MeshStandardMaterial({ color: HC(0xff9a9e), roughness: 0.8, metalness: 0.02, emissive: HC(0x3a1518), emissiveIntensity: 0.25 });
    var hatRed = new THREE.MeshStandardMaterial({ color: HC(0xd52b3a), roughness: 0.72, metalness: 0.03, envMapIntensity: 0.3 });
    var hatWhite = new THREE.MeshStandardMaterial({ color: HC(0xf7f8fc), roughness: 0.85, metalness: 0.02, envMapIntensity: 0.3 });
    var stringM = new THREE.MeshStandardMaterial({ color: HC(0xf3e4bc), roughness: 0.8, metalness: 0.02 });
    g.userData.mats = [white, cloth, clothL, ink, dark, scarfM, gold, sole, packM, pink, hatRed, hatWhite, stringM];
    function pivot(x, y, z) { var p = new THREE.Group(); p.position.set(x, y, z); g.add(p); return p; }
    function add(parent, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (sx) m.scale.set(sx, sy, sz); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; parent.add(m); return m; }
    // kalca + kemer
    add(g, new THREE.SphereGeometry(0.34, 18, 12), ink, 0, 1.68, 0, 1.1, 0.72, 0.95);
    add(g, new THREE.TorusGeometry(0.38, 0.07, 8, 24), scarfM, 0, 1.88, 0, 1, 1, 1, Math.PI / 2);
    add(g, new THREE.BoxGeometry(0.28, 0.22, 0.12), gold, 0, 1.88, 0.38);
    // govde: kapsonlu mont
    add(g, new THREE.CylinderGeometry(0.47, 0.36, 1.12, 22), cloth, 0, 2.46, 0, 1, 1, 0.84);
    add(g, new THREE.SphereGeometry(0.45, 20, 14), cloth, 0, 2.98, 0, 1.12, 0.62, 0.86);
    add(g, new THREE.BoxGeometry(0.42, 0.62, 0.12), clothL, 0, 2.62, 0.33);
    add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), gold, 0, 2.74, 0.41, 1, 1, 1, Math.PI / 2);
    // fermuar cizgisi
    add(g, new THREE.BoxGeometry(0.05, 1.0, 0.1), ink, 0, 2.42, 0.4, 1, 1, 0.6);
    // sirt cantasi + omuz askilari + gogus rozeti + bel cantalari
    add(g, new THREE.BoxGeometry(0.72, 0.86, 0.34), packM, 0, 2.55, -0.43);
    add(g, new THREE.SphereGeometry(0.33, 16, 10), packM, 0, 2.95, -0.46, 1.02, 0.5, 0.72);
    add(g, new THREE.BoxGeometry(0.46, 0.3, 0.16), packM, 0, 2.36, -0.63);
    add(g, new THREE.TorusGeometry(0.18, 0.055, 8, 16, Math.PI), packM, 0, 3.04, -0.5, 1, 1, 1, 0, Math.PI / 2, 0);
    [-1, 1].forEach(function (sd) {
      add(g, new THREE.BoxGeometry(0.1, 0.95, 0.08), packM, sd * 0.29, 2.72, 0.39, 1, 1, 1, -0.12, 0, sd * 0.05);
      add(g, new THREE.BoxGeometry(0.2, 0.26, 0.16), packM, sd * 0.46, 1.82, 0.2, 1, 1, 1, 0, 0, sd * 0.12);
      add(g, new THREE.SphereGeometry(0.045, 8, 6), gold, sd * 0.46, 1.84, 0.29);
    });
    add(g, new THREE.CylinderGeometry(0.13, 0.13, 0.06, 20), gold, 0, 2.96, 0.43, 1, 1, 1, Math.PI / 2);
    add(g, new THREE.SphereGeometry(0.026, 8, 6), dark, -0.05, 2.97, 0.47);
    add(g, new THREE.SphereGeometry(0.026, 8, 6), dark, 0.05, 2.97, 0.47);
    add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.52, 6), stringM, -0.13, 2.82, 0.46, 1, 1, 1, 0.08, 0, 0.12);
    add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.48, 6), stringM, 0.13, 2.84, 0.46, 1, 1, 1, 0.08, 0, -0.12);
    add(g, new THREE.SphereGeometry(0.04, 8, 6), gold, -0.16, 2.57, 0.5);
    add(g, new THREE.SphereGeometry(0.04, 8, 6), gold, 0.16, 2.6, 0.5);
    // kapson / yaka
    add(g, new THREE.TorusGeometry(0.37, 0.13, 10, 24), clothL, 0, 3.12, -0.04, 1.05, 1, 1, Math.PI / 2);
    add(g, new THREE.SphereGeometry(0.3, 16, 10), clothL, 0, 3.1, -0.3, 1.1, 0.8, 0.9);
    // boyun
    add(g, new THREE.CylinderGeometry(0.17, 0.2, 0.24, 14), ink, 0, 3.22, 0);
    // kafa: beyaz yuvarlak cember kafa
    var head = add(g, new THREE.SphereGeometry(0.96, 40, 30), white, 0, 3.98, 0);
    // gozler + kaslar + yanaklar + ifadeli agiz
    var eyeL = add(g, new THREE.SphereGeometry(0.21, 18, 12), dark, -0.34, 4.08, 0.82, 0.8, 1.32, 0.45);
    var eyeR = eyeL.clone(); eyeR.position.x = 0.34; g.add(eyeR);
    add(g, new THREE.SphereGeometry(0.065, 10, 8), white, -0.27, 4.23, 0.96);
    add(g, new THREE.SphereGeometry(0.065, 10, 8), white, 0.41, 4.23, 0.96);
    var browL = add(g, new THREE.BoxGeometry(0.26, 0.06, 0.08), ink, -0.34, 4.44, 0.82, 1, 1, 0.6, -0.12, 0, 0.14);
    var browR = add(g, new THREE.BoxGeometry(0.26, 0.06, 0.08), ink, 0.34, 4.44, 0.82, 1, 1, 0.6, -0.12, 0, -0.14);
    add(g, new THREE.SphereGeometry(0.14, 12, 8), pink, -0.57, 3.8, 0.72, 1, 0.55, 0.28);
    add(g, new THREE.SphereGeometry(0.14, 12, 8), pink, 0.57, 3.8, 0.72, 1, 0.55, 0.28);
    var mouth = add(g, new THREE.TorusGeometry(0.23, 0.045, 8, 16, Math.PI), dark, 0, 3.75, 0.86, 1, 0.75, 1, -0.12, 0, Math.PI);
    // yilbasi sapi
    var santaHat = new THREE.Group(); santaHat.position.set(0, 4.83, 0); santaHat.rotation.z = 0.16; santaHat.rotation.x = -0.05; g.add(santaHat);
    add(santaHat, new THREE.ConeGeometry(0.54, 1.15, 18), hatRed, 0, 0.58, 0);
    add(santaHat, new THREE.TorusGeometry(0.62, 0.15, 10, 26), hatWhite, 0, 0.03, 0, 1, 1, 1, Math.PI / 2);
    add(santaHat, new THREE.SphereGeometry(0.19, 12, 10), hatWhite, 0.3, 1.12, 0);
    santaHat.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    // kollar: mont kolu + manzet + beyaz eldiven
    var armL = pivot(-0.5, 2.94, 0), armR = pivot(0.5, 2.94, 0);
    [armL, armR].forEach(function (arm) {
      add(arm, new THREE.SphereGeometry(0.22, 16, 12), cloth, 0, 0, 0);
      add(arm, new THREE.CylinderGeometry(0.155, 0.14, 0.62, 12), cloth, 0, -0.33, 0);
      add(arm, new THREE.SphereGeometry(0.155, 12, 10), cloth, 0, -0.64, 0);
      add(arm, new THREE.CylinderGeometry(0.14, 0.13, 0.5, 12), clothL, 0, -0.9, 0);
      add(arm, new THREE.TorusGeometry(0.14, 0.045, 8, 16), white, 0, -1.12, 0, 1, 1, 1, Math.PI / 2);
      add(arm, new THREE.SphereGeometry(0.2, 16, 12), white, 0, -1.3, 0.02, 1, 1.06, 1.08);
      add(arm, new THREE.SphereGeometry(0.09, 10, 8), white, 0.0, -1.24, 0.15, 1.3, 1, 1);
      add(arm, new THREE.SphereGeometry(0.23, 14, 10), clothL, 0, -0.02, 0, 1.06, 0.92, 1.08);
      add(arm, new THREE.BoxGeometry(0.16, 0.14, 0.05), gold, 0, -0.04, 0.21);
      add(arm, new THREE.BoxGeometry(0.2, 0.09, 0.24), clothL, 0, -1.31, 0.02);
    });
    armL.rotation.z = -0.14; armR.rotation.z = 0.14;
    // bacaklar: pantolon + atki renkli bilek + spor ayakkabi
    var legL = pivot(-0.22, 1.62, 0), legR = pivot(0.22, 1.62, 0);
    [legL, legR].forEach(function (leg) {
      add(leg, new THREE.CylinderGeometry(0.195, 0.175, 0.7, 14), cloth, 0, -0.36, 0);
      add(leg, new THREE.SphereGeometry(0.175, 12, 10), cloth, 0, -0.73, 0);
      add(leg, new THREE.CylinderGeometry(0.165, 0.15, 0.58, 14), cloth, 0, -1.03, 0);
      add(leg, new THREE.TorusGeometry(0.16, 0.05, 8, 16), scarfM, 0, -1.3, 0, 1, 1, 1, Math.PI / 2);
      add(leg, new THREE.SphereGeometry(0.2, 16, 12), ink, 0, -1.44, 0.14, 1.12, 0.72, 1.75);
      add(leg, new THREE.BoxGeometry(0.44, 0.09, 0.74), sole, 0, -1.55, 0.14);
      add(leg, new THREE.SphereGeometry(0.2, 14, 10), ink, 0, -0.76, 0.12, 1.02, 0.95, 0.78);
      add(leg, new THREE.TorusGeometry(0.2, 0.04, 8, 14), scarfM, 0, -0.76, 0.02, 1, 1, 1, Math.PI / 2);
      add(leg, new THREE.SphereGeometry(0.17, 12, 8), sole, 0, -1.44, 0.44, 1.0, 0.52, 0.8);
      add(leg, new THREE.BoxGeometry(0.3, 0.045, 0.06), sole, 0, -1.32, 0.46);
      add(leg, new THREE.BoxGeometry(0.3, 0.045, 0.06), sole, 0, -1.24, 0.42);
    });
    legL.rotation.z = -0.05; legR.rotation.z = 0.05;
    // atki: boyun halkasi + arkada ucusan uclar
    add(g, new THREE.TorusGeometry(0.45, 0.13, 10, 26), scarfM, 0, 3.14, 0.02, 1, 1, 1.05, Math.PI / 2);
    var tail = new THREE.Group(); tail.position.set(-0.34, 3.14, -0.38); g.add(tail);
    add(tail, new THREE.BoxGeometry(0.3, 0.62, 0.1), scarfM, 0, -0.28, -0.06, 1, 1, 1, -0.42, 0, 0.18);
    add(tail, new THREE.BoxGeometry(0.27, 0.5, 0.09), scarfM, 0.03, -0.74, -0.34, 1, 1, 1, -0.62, 0, 0.12);
    add(tail, new THREE.BoxGeometry(0.24, 0.13, 0.1), gold, 0.05, -0.99, -0.48, 1, 1, 1, -0.72, 0, 0.1);
    var gun = buildGunModel(); gun.position.set(0.62, 2.58, 0.5); gun.rotation.y = -0.06; gun.rotation.x = 0.02; g.add(gun);
    // Golge maliyeti: kucuk detaylar golge cizmez, ana govde ve uzuvlar cizer.
    g.traverse(function (o) {
      if (!o.isMesh) return;
      o.receiveShadow = true; o.castShadow = true;
      if (o.material && o.material.isMeshBasicMaterial) { o.castShadow = false; return; }
      if (o.geometry && o.geometry.computeBoundingSphere) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        var pr = (o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 1) * Math.max(Math.abs(o.scale.x), Math.abs(o.scale.y), Math.abs(o.scale.z));
        o.castShadow = pr > 0.17;
      }
    });
    return { group: g, head: head, armL: armL, armR: armR, legL: legL, legR: legR, scarfTail: tail, eyes: [eyeL, eyeR], eyeBaseY: 1.32, brows: [browL, browR], mouth: mouth, santaHat: santaHat, gun: gun };
  }

  // ------------------------------------------------------------------ seviye uretimi
  function buildTrampolineMesh(r, legs) {
    var g = new THREE.Group();
    var frameM = new THREE.MeshStandardMaterial({ color: HC(0x2b3242), roughness: 0.34, metalness: 0.88, envMapIntensity: 0.95 });
    var springM = new THREE.MeshStandardMaterial({ color: HC(0xc3cbdc), roughness: 0.28, metalness: 0.92, envMapIntensity: 1.0 });
    var matM = new THREE.MeshStandardMaterial({ color: HC(0xffffff), map: trampTex, roughness: 0.62, metalness: 0.05, envMapIntensity: 0.35, emissive: HC(0x0a2a3a), emissiveIntensity: 0.45 });
    var ring = new THREE.Mesh(new THREE.TorusGeometry(r - 0.1, 0.32, 10, 40), frameM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; ring.castShadow = true; ring.receiveShadow = true; g.add(ring);
    var mat = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.26, r - 0.26, 0.12, 40), matM); mat.position.y = 0.06; mat.receiveShadow = true; g.add(mat);
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      var sp = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.46, 6), springM);
      sp.position.set(Math.cos(a) * (r - 0.3), -0.02, Math.sin(a) * (r - 0.3)); sp.rotation.z = Math.cos(a) * 1.05; sp.rotation.x = -Math.sin(a) * 1.05; g.add(sp);
    }
    if (legs) {
      var rr = r * 0.74;
      for (var k = 0; k < 4; k++) {
        var aa = Math.PI / 4 + k * Math.PI / 2;
        var lg = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, legs, 8), frameM); lg.position.set(Math.cos(aa) * rr, -0.1 - legs / 2, Math.sin(aa) * rr); lg.castShadow = true; g.add(lg);
        var ft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.16, 12), frameM); ft.position.set(Math.cos(aa) * rr, -0.1 - legs, Math.sin(aa) * rr); g.add(ft);
      }
    }
    g.userData.mat = mat; g.userData.matBaseY = 0.06;
    return g;
  }
  function makePlatformVisual(pl, th) {
    var g = new THREE.Group();
    g.position.set(pl.x, pl.y, pl.z);
    if (pl.type === 'bounce') {
      var tr = buildTrampolineMesh(Math.min(pl.w, pl.d) * 0.5, 1.55);
      tr.position.y = -0.02; g.add(tr);
      var base = new THREE.Mesh(new THREE.BoxGeometry(pl.w - 1.6, 0.34, pl.d - 1.6), new THREE.MeshStandardMaterial({ color: C(th.side).multiplyScalar(0.6), roughness: 0.55, metalness: 0.5, envMapIntensity: 0.4 }));
      base.position.y = -1.42; base.receiveShadow = true; base.castShadow = true; g.add(base);
      g.userData.pad = tr.userData.mat; g.userData.pad.userData.baseY = tr.userData.matBaseY - 0.02;
      g.userData.mainMat = null; g.userData.padMat = null;
      return g;
    }
    var thick = 1.7;
    var capKey = th.platTex === 'metal' ? 'deck' : th.platTex;
    var capTex = TEX[capKey] || TEX.deck, sideTex = TEX[th.wallTex] || TEX.plaster;
    var mainMat, capMat, trimMat, mainMat0 = null, padMat0 = null;
    var topRough = th.platTex === 'wood' ? 0.66 : th.platTex === 'marble' ? 0.24 : th.platTex === 'ice' ? 0.14 : th.platTex === 'metal' ? 0.4 : 0.74;
    var topMetal = th.platTex === 'metal' ? 0.74 : th.platTex === 'ice' ? 0.18 : th.platTex === 'marble' ? 0.08 : 0.05;
    if (pl.type === 'crumble') {
      mainMat = new THREE.MeshStandardMaterial({ color: HC(0xbfe6ff), map: crackTex, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.62, emissive: HC(0x1d4a6e), emissiveIntensity: 0.5, envMapIntensity: 1.3 });
      capMat = new THREE.MeshStandardMaterial({ color: HC(0xeaf8ff), map: crackTex, roughness: 0.06, metalness: 0.12, transparent: true, opacity: 0.8, emissive: HC(0x2a6a96), emissiveIntensity: 0.45, envMapIntensity: 1.4 });
      trimMat = new THREE.MeshStandardMaterial({ color: HC(0x76bfe6), roughness: 0.25, metalness: 0.45, envMapIntensity: 0.8 });
      mainMat0 = mainMat; padMat0 = capMat;
    } else if (pl.type === 'move') {
      mainMat = new THREE.MeshStandardMaterial({ color: HC(0x4c5568), map: sideTex, bumpMap: sideTex, bumpScale: 0.04, roughness: 0.42, metalness: 0.78, envMapIntensity: 0.85 });
      capMat = new THREE.MeshStandardMaterial({ color: HC(0x808a9c), map: TEX.deck, bumpMap: TEX.deck, bumpScale: 0.06, roughness: 0.38, metalness: 0.72, envMapIntensity: 0.9 });
      trimMat = new THREE.MeshStandardMaterial({ color: HC(0xffffff), map: stripeTex, roughness: 0.45, metalness: 0.25, emissive: HC(0x2a1e00), emissiveIntensity: 0.3, envMapIntensity: 0.5 });
    } else {
      mainMat = new THREE.MeshStandardMaterial({ color: C(th.side), map: sideTex, bumpMap: sideTex, bumpScale: 0.05, roughness: 0.72, metalness: th.metal * 0.5, envMapIntensity: 0.35 });
      capMat = new THREE.MeshStandardMaterial({ color: C(th.cap), map: capTex, bumpMap: capTex, bumpScale: 0.05, roughness: topRough, metalness: topMetal, envMapIntensity: 0.55 });
      trimMat = new THREE.MeshStandardMaterial({ color: C(th.accent).multiplyScalar(0.5), roughness: 0.45, metalness: 0.45, envMapIntensity: 0.5 });
    }
    var main = new THREE.Mesh(new THREE.BoxGeometry(pl.w - 0.5, thick, pl.d - 0.5), mainMat);
    main.position.y = -thick / 2 - 0.42; main.castShadow = true; main.receiveShadow = true; g.add(main);
    var skirt = new THREE.Mesh(new THREE.BoxGeometry(pl.w - 2.2, 0.55, pl.d - 2.2), trimMat);
    skirt.position.y = -thick - 0.62; skirt.castShadow = true; g.add(skirt);
    var capGeo = new THREE.BoxGeometry(pl.w + 0.5, 0.5, pl.d + 0.5);
    var uv = capGeo.attributes.uv;
    for (var q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * (pl.w + 0.5) / 4.2, uv.getY(q) * (pl.d + 0.5) / 4.2);
    var cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = -0.25; cap.castShadow = true; cap.receiveShadow = true; g.add(cap);
    var rim = new THREE.Mesh(new THREE.BoxGeometry(pl.w + 0.9, 0.22, pl.d + 0.9), trimMat);
    rim.position.y = -0.5; rim.castShadow = true; g.add(rim);
    var rivM = new THREE.MeshStandardMaterial({ color: C(th.cap).multiplyScalar(0.5), roughness: 0.35, metalness: 0.8, envMapIntensity: 0.7 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { var rv = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), rivM); rv.position.set(c[0] * (pl.w / 2 - 0.42), 0.02, c[1] * (pl.d / 2 - 0.42)); rv.castShadow = true; g.add(rv); });
    if (pl.type === 'move') {
      var lm = new THREE.MeshBasicMaterial({ color: HC(0xffb62e), toneMapped: false });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { var l = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), lm); l.position.set(c[0] * (pl.w / 2 - 0.1), 0.04, c[1] * (pl.d / 2 - 0.1)); g.add(l); });
    }
    // ekstra detay: kose takozlari, kenar isiklari, alt destek ve alt isik
    var accentM = new THREE.MeshStandardMaterial({ color: C(th.accent), roughness: 0.35, metalness: 0.55, emissive: C(th.accent).multiplyScalar(0.35), emissiveIntensity: 0.75, envMapIntensity: 0.7 });
    var edgeM = new THREE.MeshBasicMaterial({ color: C(th.accent), toneMapped: false });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) {
      var br = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.9), trimMat); br.position.set(c[0] * (pl.w / 2 - 0.7), -0.72, c[1] * (pl.d / 2 - 0.7)); br.castShadow = true; g.add(br);
      var bolt = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), accentM); bolt.position.set(c[0] * (pl.w / 2 - 0.7), -0.43, c[1] * (pl.d / 2 - 0.7)); g.add(bolt);
    });
    var e1 = new THREE.Mesh(new THREE.BoxGeometry(pl.w * 0.62, 0.09, 0.08), edgeM); e1.position.set(0, -0.31, pl.d / 2 + 0.26); g.add(e1);
    var e2 = e1.clone(); e2.position.z = -pl.d / 2 - 0.26; g.add(e2);
    var e3 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, pl.d * 0.62), edgeM); e3.position.set(pl.w / 2 + 0.26, -0.31, 0); g.add(e3);
    var e4 = e3.clone(); e4.position.x = -pl.w / 2 - 0.26; g.add(e4);
    var beam = new THREE.Mesh(new THREE.BoxGeometry(pl.w * 0.4, 0.9, pl.d * 0.4), trimMat); beam.position.y = -thick - 1.15; beam.castShadow = true; g.add(beam);
    var ug = makeGlow(C(th.accent), Math.max(pl.w, pl.d) * 1.35, 0.2); ug.position.y = -thick - 1.7; ug.userData.fx = true; g.add(ug);
    g.userData.pad = cap; g.userData.pad.userData.baseY = -0.25;
    g.userData.mainMat = mainMat0; g.userData.padMat = padMat0;
    return g;
  }
  function setCrumbleAlpha(pl, a) {
    var u = pl.mesh.userData; if (u.mainMat) u.mainMat.opacity = 0.62 * a; if (u.padMat) u.padMat.opacity = 0.8 * a;
  }
  function buildKeyModel() {
    var g = new THREE.Group();
    var gold = new THREE.MeshStandardMaterial({ color: HC(0xffc928), roughness: 0.22, metalness: 0.95, emissive: HC(0x6a4a00), emissiveIntensity: 0.55, envMapIntensity: 1.3 });
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.3, 12, 24), gold); g.add(ring);
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.9, 12), gold); shaft.position.y = -1.55; g.add(shaft);
    var t1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.3, 0.26), gold); t1.position.set(0.45, -2.0, 0); g.add(t1);
    var t2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.26), gold); t2.position.set(0.36, -1.5, 0); g.add(t2);
    var gl = makeGlow(0xffd23f, 6.5, 0.5); g.add(gl);
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function buildFlagModel() {
    var g = new THREE.Group();
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 9.5, 12), new THREE.MeshStandardMaterial({ color: HC(0xe8ecf5), roughness: 0.3, metalness: 0.7, envMapIntensity: 0.9 })); pole.position.y = 4.75; pole.castShadow = true; g.add(pole);
    var ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshStandardMaterial({ color: HC(0xffc928), roughness: 0.25, metalness: 0.9, emissive: HC(0x4a3300), emissiveIntensity: 0.5, envMapIntensity: 1.2 })); ball.position.y = 9.7; g.add(ball);
    var clothPivot = new THREE.Group(); clothPivot.position.set(0.22, 8.6, 0); g.add(clothPivot);
    var cloth = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.3, 0.18), new THREE.MeshStandardMaterial({ color: HC(0xff5a6a), roughness: 0.6, emissive: HC(0x3a0a0e), emissiveIntensity: 0.6, envMapIntensity: 0.4 }));
    cloth.position.x = 1.8; cloth.castShadow = true; clothPivot.add(cloth);
    var cloth2 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.2), new THREE.MeshStandardMaterial({ color: HC(0xffc928), roughness: 0.5, emissive: HC(0x4a3300), emissiveIntensity: 0.5 }));
    cloth2.position.x = 0.75; clothPivot.add(cloth2);
    var gl = makeGlow(0xffe066, 9, 0.45); gl.position.set(0, 4.5, 0); g.add(gl);
    return { group: g, cloth: clothPivot };
  }
  function buildGateMesh(w, h) {
    var g = new THREE.Group();
    var postM = new THREE.MeshStandardMaterial({ color: HC(0x3a4254), map: TEX.metal, bumpMap: TEX.metal, bumpScale: 0.04, roughness: 0.38, metalness: 0.85, envMapIntensity: 0.9 });
    var slabM = new THREE.MeshStandardMaterial({ color: HC(0x5a6478), map: TEX.metal, bumpMap: TEX.metal, bumpScale: 0.04, roughness: 0.44, metalness: 0.78, envMapIntensity: 0.85 });
    var ribM = new THREE.MeshStandardMaterial({ color: HC(0x2c3342), roughness: 0.36, metalness: 0.88, envMapIntensity: 0.9 });
    var stripeM = new THREE.MeshStandardMaterial({ color: HC(0xffffff), map: stripeTex, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.4 });
    var lockM = new THREE.MeshStandardMaterial({ color: HC(0xd9a93a), roughness: 0.28, metalness: 0.92, emissive: HC(0x3a2600), emissiveIntensity: 0.35, envMapIntensity: 1.2 });
    var lampM = new THREE.MeshBasicMaterial({ color: HC(0xff5a4a), toneMapped: false });
    var postL = new THREE.Mesh(new THREE.BoxGeometry(1.2, h + 1.4, 1.7), postM); postL.position.set(-w / 2 - 0.6, (h + 1.4) / 2, 0); postL.castShadow = true; g.add(postL);
    var postR = postL.clone(); postR.position.x = w / 2 + 0.6; g.add(postR);
    var top = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 1.3, 1.7), postM); top.position.set(0, h + 0.65, 0); top.castShadow = true; g.add(top);
    [-1, 1].forEach(function (s) { var l = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), lampM); l.position.set(s * (w / 2 + 0.6), h + 1.5, 0.5); g.add(l); var gl = makeGlow(0xff5a4a, 3.2, 0.5); gl.position.copy(l.position); g.add(gl); });
    var doorPivot = new THREE.Group(); doorPivot.position.y = 0; g.add(doorPivot); g.userData.door = doorPivot;
    var slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.7), slabM);
    var uv = slab.geometry.attributes.uv; for (var q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * w / 5, uv.getY(q) * h / 5);
    slab.position.set(0, h / 2, 0); slab.castShadow = true; doorPivot.add(slab);
    var nRib = Math.max(3, Math.round(w / 2.6));
    for (var i = 0; i <= nRib; i++) { var rx = -w / 2 + 0.5 + i * (w - 1) / nRib; var rib = new THREE.Mesh(new THREE.BoxGeometry(0.42, h - 0.6, 1.0), ribM); rib.position.set(rx, h / 2, 0); rib.castShadow = true; doorPivot.add(rib); }
    [0.26, 0.74].forEach(function (fy) { var bar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.8, 1.1), ribM); bar.position.set(0, h * fy, 0); bar.castShadow = true; doorPivot.add(bar); });
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.9, 0.95), stripeM);
    var uv2 = stripe.geometry.attributes.uv; for (var q2 = 0; q2 < uv2.count; q2++) uv2.setXY(q2, uv2.getX(q2) * w / 4, uv2.getY(q2));
    stripe.position.set(0, 0.55, 0.02); doorPivot.add(stripe);
    var cy = h * 0.5;
    var lockPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.3, 28), ribM); lockPlate.rotation.x = Math.PI / 2; lockPlate.position.set(0, cy, 0.52); doorPivot.add(lockPlate);
    var lockRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.22, 12, 32), lockM); lockRing.position.set(0, cy, 0.68); doorPivot.add(lockRing);
    var lockBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 0.4), lockM); lockBody.position.set(0, cy - 0.2, 0.72); doorPivot.add(lockBody);
    var lockArc = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.14, 10, 20, Math.PI), lockM); lockArc.position.set(0, cy + 0.42, 0.72); doorPivot.add(lockArc);
    var lockHole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 10), new THREE.MeshBasicMaterial({ color: HC(0x1e1500) })); lockHole.rotation.x = Math.PI / 2; lockHole.position.set(0, cy - 0.2, 0.96); doorPivot.add(lockHole);
    return g;
  }
  function buildSawMesh(r) {
    var g = new THREE.Group();
    var metal = new THREE.MeshStandardMaterial({ color: HC(0xdfe7f2), roughness: 0.25, metalness: 0.95, envMapIntensity: 1.2 });
    var disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.6, 28), metal); disc.rotation.x = Math.PI / 2; disc.castShadow = true; g.add(disc);
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r * 0.28, 0.9, 16), new THREE.MeshStandardMaterial({ color: HC(0x8c97ad), roughness: 0.35, metalness: 0.85, envMapIntensity: 1.0 })); hub.rotation.x = Math.PI / 2; g.add(hub);
    var toothM = new THREE.MeshStandardMaterial({ color: HC(0xc2cde0), roughness: 0.3, metalness: 0.9, envMapIntensity: 1.1 });
    for (var i = 0; i < 8; i++) {
      var t = new THREE.Mesh(new THREE.ConeGeometry(r * 0.24, r * 0.46, 4), toothM);
      var a = i * Math.PI / 4;
      t.position.set(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, 0); t.rotation.z = a - Math.PI / 2; g.add(t);
    }
    return g;
  }
  function buildBarMesh(R) {
    var g = new THREE.Group();
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 2.9, 16), new THREE.MeshStandardMaterial({ color: HC(0x7a8298), roughness: 0.35, metalness: 0.8, envMapIntensity: 0.9 })); post.position.y = 1.45; post.castShadow = true; g.add(post);
    var capBall = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12), new THREE.MeshStandardMaterial({ color: HC(0xffc928), roughness: 0.25, metalness: 0.9, emissive: HC(0x4a3300), emissiveIntensity: 0.5, envMapIntensity: 1.2 })); capBall.position.y = 3.05; g.add(capBall);
    var rot = new THREE.Group(); rot.position.y = 2.9; g.add(rot);
    var beam = new THREE.Mesh(new THREE.BoxGeometry(R, 1.0, 1.25), new THREE.MeshStandardMaterial({ color: HC(0xff5a6a), roughness: 0.4, metalness: 0.2, emissive: HC(0x4a0c12), emissiveIntensity: 0.8, envMapIntensity: 0.6 }));
    beam.position.x = R / 2 + 0.5; beam.castShadow = true; rot.add(beam);
    var tip = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 1.7), new THREE.MeshStandardMaterial({ color: HC(0xffe066), roughness: 0.35, metalness: 0.2, emissive: HC(0x4a3a00), emissiveIntensity: 0.8 })); tip.position.x = R + 0.6; tip.castShadow = true; rot.add(tip);
    return { group: g, rot: rot };
  }

  var MOTIFS = ['yol', 'zikzak', 'kule', 'trambolin', 'buz', 'adalar', 'kayip', 'tuzak', 'merdiven', 'karisik'];
  var MOTIF_TR = { yol: 'Patika', zikzak: 'Zikzak', kule: 'Kule', trambolin: 'Trambolin Parkı', buz: 'Buz Yolu', adalar: 'Adalar', kayip: 'Kayan Zeminler', tuzak: 'Tuzaklı Yol', merdiven: 'Merdivenler', karisik: 'Karma', boss: 'BOSS' };
  var BOSSES = [
    { name: 'Taş Golem', body: 0x6c7078, eye: 0xffb02e, bg: [0.09, 0.07, 0.06], fog: [0.12, 0.09, 0.07], wall: [0.5, 0.42, 0.34], wallD: [0.32, 0.26, 0.2], accent: [1.0, 0.62, 0.2], lava: [1.0, 0.42, 0.12], platTex: 'stone', wallTex: 'stone', decor: 'canyon' },
    { name: 'Buz Devi', body: 0x8fd2f2, eye: 0x9fe8ff, bg: [0.05, 0.1, 0.17], fog: [0.07, 0.13, 0.21], wall: [0.42, 0.6, 0.78], wallD: [0.24, 0.38, 0.55], accent: [0.55, 0.85, 1.0], lava: [0.2, 0.55, 0.95], platTex: 'ice', wallTex: 'stone', decor: 'ice' },
    { name: 'Kor Golemi', body: 0x3a2a26, eye: 0xff7a1a, bg: [0.1, 0.05, 0.04], fog: [0.14, 0.06, 0.04], wall: [0.5, 0.3, 0.24], wallD: [0.33, 0.19, 0.15], accent: [1.0, 0.55, 0.18], lava: [1.0, 0.4, 0.08], platTex: 'metal', wallTex: 'metal', decor: 'shipyard' },
    { name: 'Fırtına Bekçisi', body: 0x4a5878, eye: 0x6fe4ff, bg: [0.05, 0.06, 0.12], fog: [0.07, 0.09, 0.16], wall: [0.4, 0.46, 0.62], wallD: [0.25, 0.29, 0.42], accent: [0.55, 0.85, 1.0], lava: [0.3, 0.5, 1.0], platTex: 'metal', wallTex: 'plaster', decor: 'observatory' },
    { name: 'Gölge Hükümdar', body: 0x1e1a2c, eye: 0xff4fa8, bg: [0.04, 0.03, 0.08], fog: [0.07, 0.05, 0.12], wall: [0.32, 0.26, 0.46], wallD: [0.19, 0.15, 0.29], accent: [1.0, 0.4, 0.75], lava: [0.75, 0.2, 0.85], platTex: 'marble', wallTex: 'brick', decor: 'palace' }
  ];

  function buildBossMesh(bi, r) {
    var bd = BOSSES[bi];
    var g = new THREE.Group();
    var accentM = new THREE.MeshBasicMaterial({ color: HC(bd.eye), toneMapped: false });
    var glowM = new THREE.MeshBasicMaterial({ color: HC(bd.eye), toneMapped: false, transparent: true, opacity: 0.8 });
    var metalM = new THREE.MeshStandardMaterial({ color: HC(0x2a2e3a), map: TEX.metal, bumpMap: TEX.metal, bumpScale: 0.04, roughness: 0.34, metalness: 0.9, envMapIntensity: 1.0 });
    var goldM = new THREE.MeshStandardMaterial({ color: HC(0xd4a23c), roughness: 0.26, metalness: 0.94, emissive: HC(0x2a1c00), emissiveIntensity: 0.4, envMapIntensity: 1.2 });
    var texKey = ['stone', 'ice', 'stone', 'metal', 'brick'][bi];
    var texCol = [0x8b909b, 0x5fa9d8, 0x4a3a34, 0x5d6f9e, 0x362c55][bi];
    var texRough = [0.9, 0.1, 0.82, 0.34, 0.62][bi];
    var texMetal = [0.04, 0.1, 0.12, 0.86, 0.18][bi];
    var tx = TEX[texKey] || TEX.stone;
    var bodyM = new THREE.MeshStandardMaterial({ color: HC(texCol), map: tx, bumpMap: tx, bumpScale: 0.06, roughness: texRough, metalness: texMetal, envMapIntensity: bi === 1 ? 0.9 : 0.7 });
    if (bi === 1) { bodyM.transparent = true; bodyM.opacity = 0.9; bodyM.emissive = HC(0x0c3050); bodyM.emissiveIntensity = 0.22; bodyM.envMapIntensity = 0.9; }
    if (bi === 4) { bodyM.emissive = HC(0x2a0f33); bodyM.emissiveIntensity = 0.4; }
    var trimM = bi === 3 ? metalM : (bi === 4 ? goldM : metalM);
    var u = { bodyM: bodyM, eyeM: accentM, fists: [], rings: [], shards: [] };
    function mkp(parent, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
      var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
      if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
      if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz;
      m.castShadow = true; parent.add(m); return m;
    }
    function mk(geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) { return mkp(g, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz); }
    var i, s;
    if (bi === 0) {
      // Tas Golem: kaya govde, gogus runesi, kaya omuzlar, dikenler, tas disler
      var body = mk(new THREE.DodecahedronGeometry(r * 1.02, 1), bodyM, 0, 0, 0, 1.12, 0.95, 1.0);
      mk(new THREE.CylinderGeometry(r * 0.5, r * 0.56, 0.34, 8), trimM, 0, -0.1, r * 0.74, 1, 1, 0.5, Math.PI / 2);
      mk(new THREE.TorusGeometry(r * 0.3, 0.13, 8, 24), accentM, 0, -0.1, r * 0.88);
      mk(new THREE.BoxGeometry(r * 0.12, r * 0.58, 0.12), accentM, 0, -0.1, r * 0.88);
      [-1, 1].forEach(function (sd) {
        mk(new THREE.DodecahedronGeometry(r * 0.55, 0), bodyM, sd * r * 1.02, r * 0.42, 0, 1.15, 0.9, 1.0);
        for (var k = 0; k < 3; k++) mk(new THREE.ConeGeometry(0.22, 0.8, 5), trimM, sd * (r * 0.85 + k * 0.28), r * 0.86 - k * 0.05, -0.1 + k * 0.12, 1, 1, 1, 0.2, 0, -sd * (0.35 + k * 0.2));
      });
      for (i = 0; i < 7; i++) { var a = (i / 7) * Math.PI * 2; mk(new THREE.ConeGeometry(0.5, 1.7, 6), trimM, Math.cos(a) * r * 0.62, r * 0.78 + (i % 2) * 0.3, Math.sin(a) * r * 0.62, 1, 1, 1, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); }
      mk(new THREE.BoxGeometry(1.1, 0.3, 0.42), trimM, -0.84, 0.86, r * 0.82, 1, 1, 1, 0, 0, -0.3);
      mk(new THREE.BoxGeometry(1.1, 0.3, 0.42), trimM, 0.84, 0.86, r * 0.82, 1, 1, 1, 0, 0, 0.3);
      mk(new THREE.BoxGeometry(1.9, 0.46, 0.4), trimM, 0, -0.78, r * 0.84);
      for (var t = -1; t <= 1; t++) mk(new THREE.BoxGeometry(0.3, 0.34, 0.46), bodyM, t * 0.55, -0.68, r * 0.88);
      u.body = body;
    } else if (bi === 1) {
      // Buz Devi: kristal govde, parlak cekirdek, buz omuzlar, tas tac
      var body1 = mk(new THREE.OctahedronGeometry(r * 1.05, 1), bodyM, 0, 0, 0, 1.0, 1.22, 1.0);
      mk(new THREE.SphereGeometry(r * 0.26, 16, 12), accentM, 0, -0.1, 0.2);
      [-1, 1].forEach(function (sd) {
        mk(new THREE.OctahedronGeometry(r * 0.42, 0), bodyM, sd * r * 0.95, r * 0.5, 0, 1, 1.7, 1, 0, 0, -sd * 0.45);
        mk(new THREE.ConeGeometry(0.34, 1.5, 5), bodyM, sd * r * 0.62, r * 1.1, -0.2, 1, 1, 1, -0.15, 0, -sd * 0.5);
        mk(new THREE.ConeGeometry(0.28, 1.2, 5), bodyM, sd * r * 0.78, r * 0.72, 0.5, 1, 1, 1, 0.5, 0, -sd * 0.8);
      });
      for (i = 0; i < 6; i++) { var a1 = (i / 6) * Math.PI * 2; mk(new THREE.ConeGeometry(0.3, 1.15 + (i % 2) * 0.45, 5), bodyM, Math.cos(a1) * r * 0.34, r * 1.02, Math.sin(a1) * r * 0.3, 1, 1, 1, Math.sin(a1) * 0.35, 0, -Math.cos(a1) * 0.35); }
      mk(new THREE.OctahedronGeometry(0.42, 0), bodyM, 0, -0.84, r * 0.82, 1.6, 0.6, 0.6);
      mk(new THREE.BoxGeometry(1.0, 0.22, 0.4), bodyM, -0.84, 0.86, r * 0.84, 1, 1, 1, 0, 0, -0.34);
      mk(new THREE.BoxGeometry(1.0, 0.22, 0.4), bodyM, 0.84, 0.86, r * 0.84, 1, 1, 1, 0, 0, 0.34);
      u.body = body1;
    } else if (bi === 2) {
      // Kor Golemi: karanlik kaya, parlayan magma catlaklari, boynuzlar, firin izgarasi
      var body2 = mk(new THREE.IcosahedronGeometry(r * 1.02, 1), bodyM, 0, 0, 0, 1.1, 0.98, 1.02);
      [[0.2, 0.9, 0.8, 0.16, 2.2, 0.25], [-0.75, 0.35, 0.85, 0.14, 1.8, -0.55], [0.8, -0.35, 0.8, 0.16, 1.7, 0.7], [-0.35, -0.95, 0.62, 0.15, 1.5, 1.1], [0.1, -0.1, 1.02, 0.2, 1.5, 1.35]].forEach(function (c) { mk(new THREE.BoxGeometry(c[3], c[4], 0.2), accentM, c[0], c[1], r * c[2], 1, 1, 1, 0, 0, c[5]); });
      [-1, 1].forEach(function (sd) {
        mk(new THREE.ConeGeometry(0.42, 1.9, 7), trimM, sd * r * 0.62, r * 1.12, 0.1, 1, 1, 1, 0.1, 0, -sd * 0.72);
        mk(new THREE.ConeGeometry(0.3, 1.2, 6), trimM, sd * r * 0.98, r * 0.72, -0.2, 1, 1, 1, 0.2, 0, -sd * 1.05);
        mk(new THREE.DodecahedronGeometry(r * 0.5, 0), bodyM, sd * r * 1.02, r * 0.35, 0, 1.1, 0.85, 1.0);
      });
      mk(new THREE.BoxGeometry(1.95, 0.62, 0.5), trimM, 0, -0.78, r * 0.82);
      for (var t2 = -2; t2 <= 2; t2++) mk(new THREE.BoxGeometry(0.16, 0.5, 0.2), accentM, t2 * 0.33, -0.78, r * 0.9);
      for (i = 0; i < 5; i++) { var a2 = Math.PI * 0.15 + (i / 4) * Math.PI * 0.7; mk(new THREE.ConeGeometry(0.4, 1.5, 5), trimM, Math.cos(a2) * r * 0.55, r * 0.45 + Math.sin(a2) * r * 0.72, -r * 0.32, 1, 1, 1, -0.7, 0, -Math.cos(a2) * 0.55); }
      u.body = body2;
    } else if (bi === 3) {
      // Firtina Bekcisi: zirhli metal govde, buyuk omuz zirhlari, migfer, simsek amblemi, yorunge halkalari
      var body3 = mk(new THREE.IcosahedronGeometry(r * 0.95, 1), bodyM, 0, 0, 0, 1.0, 1.08, 0.95);
      mk(new THREE.CylinderGeometry(r * 0.62, r * 0.5, 0.5, 6), trimM, 0, 0.12, r * 0.5, 1, 1, 0.8, Math.PI / 2);
      mk(new THREE.BoxGeometry(0.26, 1.0, 0.16), accentM, 0.08, 0.12, r * 0.86, 1, 1, 1, 0, 0, 0.45);
      mk(new THREE.BoxGeometry(0.26, 0.8, 0.16), accentM, -0.12, 0.02, r * 0.88, 1, 1, 1, 0, 0, 0.45);
      [-1, 1].forEach(function (sd) {
        mk(new THREE.SphereGeometry(r * 0.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), bodyM, sd * r * 1.0, r * 0.32, 0, 1.15, 0.9, 1.1, 0, 0, -sd * 0.3);
        mk(new THREE.ConeGeometry(0.3, 1.5, 6), trimM, sd * r * 1.2, r * 0.95, 0, 1, 1, 1, 0, 0, -sd * 0.55);
        mk(new THREE.ConeGeometry(0.24, 1.1, 6), trimM, sd * r * 1.42, r * 0.55, 0, 1, 1, 1, 0, 0, -sd * 0.95);
      });
      mk(new THREE.BoxGeometry(0.24, 1.35, 0.9), trimM, 0, r * 1.0, -0.05);
      mk(new THREE.BoxGeometry(0.16, 1.0, 0.14), accentM, 0, r * 1.05, 0.4);
      mk(new THREE.BoxGeometry(1.9, 0.22, 0.22), trimM, 0, 0.66, r * 0.82);
      for (i = 0; i < 4; i++) {
        var a3 = Math.PI * 0.25 + i * Math.PI * 0.5, cx = Math.cos(a3), cz = Math.sin(a3), ry = r * 0.7, ty = r * 0.75;
        mk(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 8), trimM, cx * ry, ty, cz * ry - 0.2, 1, 1, 1, cz * 0.45, 0, -cx * 0.45);
        mk(new THREE.SphereGeometry(0.18, 12, 10), accentM, cx * (ry + 0.7), ty + 0.7, cz * ry - 0.2 - cz * 0.7);
      }
      var ring1 = mk(new THREE.TorusGeometry(r * 1.55, 0.07, 8, 40), glowM, 0, 0, 0, 1, 1, 1, Math.PI / 2.4, 0, 0.3); u.rings.push(ring1);
      var ring2 = mk(new THREE.TorusGeometry(r * 1.75, 0.05, 8, 40), glowM, 0, 0, 0, 1, 1, 1, -Math.PI / 3, 0.5, 0); u.rings.push(ring2);
      u.body = body3;
    } else {
      // Golge Hukumdar: koyu govde, pelerin, dik yaka, maske, altin tac, yorunge kristalleri
      var body4 = mk(new THREE.SphereGeometry(r * 0.88, 22, 16), bodyM, 0, 0.05, 0, 1, 1.05, 0.95);
      var cloak = new THREE.MeshStandardMaterial({ color: HC(0x241c3d), roughness: 0.72, metalness: 0.1, map: TEX.plaster, bumpMap: TEX.plaster, bumpScale: 0.05, side: THREE.DoubleSide, envMapIntensity: 0.3 });
      mk(new THREE.ConeGeometry(r * 1.45, r * 2.3, 10, 1, true), cloak, 0, -r * 0.35, -0.1);
      [-1, 1].forEach(function (sd) { mk(new THREE.ConeGeometry(0.5, 1.8, 5, 1, true), cloak, sd * r * 0.72, r * 0.9, -0.45, 1, 1, 0.6, 0.35, 0, -sd * 0.6); });
      var boneM = new THREE.MeshStandardMaterial({ color: HC(0x9a8fbd), map: TEX.stone, bumpMap: TEX.stone, bumpScale: 0.03, roughness: 0.55, metalness: 0.12, envMapIntensity: 0.4 });
      mk(new THREE.SphereGeometry(r * 0.62, 20, 14), boneM, 0, 0.38, r * 0.52, 1, 1.05, 0.55);
      mk(new THREE.BoxGeometry(1.3, 0.34, 0.3), trimM, 0, -0.62, r * 0.86);
      for (i = -2; i <= 2; i++) mk(new THREE.ConeGeometry(0.11, 0.4, 4), boneM, i * 0.26, -0.5 + (i % 2) * 0.06, r * 0.88 + 0.12, 1, 1, 1, 0, 0, Math.PI);
      mk(new THREE.TorusGeometry(r * 0.5, 0.12, 8, 24), goldM, 0, r * 0.98, 0.1, 1, 1, 1, Math.PI / 2);
      for (i = 0; i < 7; i++) { var a4 = (i / 7) * Math.PI * 2; mk(new THREE.ConeGeometry(0.18, 0.75 + (i % 2) * 0.45, 4), goldM, Math.cos(a4) * r * 0.48, r * 1.18, Math.sin(a4) * r * 0.48 + 0.1); }
      mk(new THREE.OctahedronGeometry(0.24, 0), accentM, 0, r * 1.14, r * 0.66);
      for (i = 0; i < 6; i++) {
        var sh = mk(new THREE.OctahedronGeometry(0.34, 0), glowM, 0, 0, 0, 1, 1.8, 1);
        sh.userData = { a: i * Math.PI / 3, rad: r * 1.75, y: (i % 2 ? 0.9 : -0.4) + (i % 3) * 0.25 };
        u.shards.push(sh);
      }
      u.body = body4;
    }
    // gozler + isik halesi
    var band = bi === 3;
    var eyeY = band ? 0.68 : 0.45, eyeZ = r * 0.86, eyeW = 0.85;
    var eL = mk(new THREE.SphereGeometry(band ? 0.5 : 0.42, 16, 12), accentM, -eyeW, eyeY, eyeZ, 1.25, band ? 0.5 : 0.8, 0.5);
    var eR = eL.clone(); eR.position.x = eyeW; g.add(eR);
    var gL = makeGlow(bd.eye, 4.8, 0.6); gL.position.set(-eyeW, eyeY, eyeZ + 0.3); g.add(gL);
    var gR = makeGlow(bd.eye, 4.8, 0.6); gR.position.set(eyeW, eyeY, eyeZ + 0.3); g.add(gR);
    u.glowL = gL; u.glowR = gR;
    // yumruklar (her boss icin farkli)
    [-1, 1].forEach(function (sd) {
      var f = new THREE.Group(); f.position.set(sd * (r + 1.35), -0.4, 0.4);
      if (bi === 0) {
        mkp(f, new THREE.IcosahedronGeometry(1.05, 1), bodyM);
        for (var k = 0; k < 3; k++) mkp(f, new THREE.ConeGeometry(0.24, 0.5, 5), trimM, (k - 1) * 0.46, 0.95, 0.2, 1, 1, 1, 0, 0, (k - 1) * 0.3);
      } else if (bi === 1) {
        mkp(f, new THREE.OctahedronGeometry(1.0, 0), bodyM, 0, 0, 0, 1, 1.25, 1);
        mkp(f, new THREE.ConeGeometry(0.26, 0.8, 5), bodyM, 0.3, 0.95, 0.1, 1, 1, 1, 0, 0, -0.4);
        mkp(f, new THREE.SphereGeometry(0.34, 10, 8), glowM, 0, 0, 0.2);
      } else if (bi === 2) {
        mkp(f, new THREE.IcosahedronGeometry(1.0, 1), bodyM, 0, 0, 0, 1.08, 0.95, 1.05);
        mkp(f, new THREE.BoxGeometry(1.5, 0.16, 0.3), accentM, 0, 0.1, 0.85, 1, 1, 1, 0, 0, 0.5);
        mkp(f, new THREE.BoxGeometry(1.5, 0.16, 0.3), accentM, 0, -0.2, 0.85, 1, 1, 1, 0, 0, -0.5);
        mkp(f, new THREE.ConeGeometry(0.3, 0.7, 5), trimM, -0.5, 0.9, 0.1);
        mkp(f, new THREE.ConeGeometry(0.3, 0.7, 5), trimM, 0.5, 0.9, 0.1);
      } else if (bi === 3) {
        mkp(f, new THREE.SphereGeometry(0.95, 16, 12), bodyM, 0, 0, 0, 1.05, 0.95, 1.05);
        mkp(f, new THREE.BoxGeometry(1.7, 0.4, 0.6), trimM, 0, 0.1, 0.6);
        mkp(f, new THREE.BoxGeometry(1.2, 0.14, 0.2), accentM, 0, 0.1, 0.95);
        mkp(f, new THREE.CylinderGeometry(0.1, 0.1, 1.7, 8), trimM, 0, 1.05, 0);
      } else {
        mkp(f, new THREE.SphereGeometry(0.85, 16, 12), bodyM);
        for (var c2 = -1; c2 <= 1; c2++) mkp(f, new THREE.ConeGeometry(0.14, 0.75, 5), boneM, c2 * 0.42, -0.55, 0.55, 1, 1, 1, 1.9, 0, 0);
        mkp(f, new THREE.SphereGeometry(0.24, 10, 8), glowM, 0, 0, 0.5);
      }
      g.add(f); u.fists.push(f);
    });
    g.userData = u;
    return g;
  }

  function buildDecor(root, lv, th, rnd, R) {
    var box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 12), con = new THREE.ConeGeometry(1, 1, 10), ico = new THREE.IcosahedronGeometry(1, 0);
    function M(c, r, m) { return new THREE.MeshStandardMaterial({ color: HC(c), roughness: r === undefined ? 0.7 : r, metalness: m === undefined ? 0.05 : m, envMapIntensity: 0.4 }); }
    var mats = {
      darkM: M(0x2b303c, 0.4, 0.8), rust: M(0x7a3d22, 0.72, 0.3), steel: M(0x6d7788, 0.38, 0.8), orange: M(0xc46a1e, 0.55, 0.35), teal: M(0x1f5f66, 0.6, 0.3),
      wood: M(0x6b4726, 0.7), woodD: M(0x3e2814, 0.75), red: M(0x8c2f2a, 0.7), green: M(0x37543a, 0.72), blue: M(0x2f4468, 0.7), gold: M(0xc79a35, 0.3, 0.85), cream: M(0xbfb59c, 0.7),
      stone: M(0x7b7d84, 0.85, 0.03), brick: M(0x6c6f7a, 0.85, 0.03), rock: M(0x8a5236, 0.9, 0.02), rockD: M(0x5e3622, 0.92, 0.02), brass: M(0x9a7834, 0.32, 0.85),
      ice: new THREE.MeshStandardMaterial({ color: HC(0xbfe6ff), roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.8, emissive: HC(0x1d4a6e), emissiveIntensity: 0.5, envMapIntensity: 1.2 })
    };
    var decor = th.decor, floorY = R.floor + 0.6;
    function grp(x, z, ry) { var g = new THREE.Group(); g.position.set(x, floorY, z); g.rotation.y = ry; root.add(g); return g; }
    function lp(g, geo, mat, lx, ly, lz, sx, sy, sz, rx, ry, rz) {
      var m = new THREE.Mesh(geo, mat); m.position.set(lx, ly, lz); m.scale.set(sx, sy, sz); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz;
      m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    }
    function along(fn) {
      var s;
      for (s = R.x0 + 15; s < R.x1 - 10; s += 27) { fn(s + (rnd() - 0.5) * 7, R.z0 + 2.4, 0); fn(s + (rnd() - 0.5) * 7, R.z1 - 2.4, Math.PI); }
      for (s = R.z0 + 17; s < R.z1 - 10; s += 27) { fn(R.x0 + 2.4, s + (rnd() - 0.5) * 7, Math.PI / 2); fn(R.x1 - 2.4, s + (rnd() - 0.5) * 7, -Math.PI / 2); }
    }
    if (decor === 'factory') {
      along(function (x, z, ry) {
        var g = grp(x, z, ry), n = 1 + Math.floor(rnd() * 3), mat = rnd() < 0.5 ? mats.rust : mats.steel, k;
        for (k = 0; k < n; k++) lp(g, cyl, mat, -2 + k * 3.4, 1.7, 0.6 + (k % 2) * 1.4, 1.2, 3.4, 1.2);
        if (rnd() < 0.55) lp(g, box, mats.darkM, 2.6, 2.6, 0.4, 4.2, 2.4, 2.8);
        if (rnd() < 0.65) { lp(g, cyl, mats.steel, 0, 12 + rnd() * 5, 0.5, 0.55, 34, 0.55, 0, 0, Math.PI / 2); lp(g, cyl, mats.darkM, 0, 8.5, 0.5, 0.74, 0.8, 0.74, 0, 0, Math.PI / 2); }
        if (rnd() < 0.4) lp(g, box, mats.orange, -4.5, 0.6, 1.2, 2.2, 1.2, 2);
      });
    } else if (decor === 'library') {
      along(function (x, z, ry) {
        var g = grp(x, z, ry), w = 6.6, h = 13 + rnd() * 5, cols = [mats.red, mats.green, mats.blue, mats.cream, mats.wood], r, bx;
        lp(g, box, mats.woodD, 0, h / 2, -0.2, w, h, 1.6);
        for (r = 0; r < 4; r++) {
          var y0 = 1.6 + r * (h - 2.2) / 4;
          lp(g, box, mats.woodD, 0, y0 - 0.2, 0.72, w - 0.6, 0.3, 1.0);
          bx = -w / 2 + 0.6;
          while (bx < w / 2 - 0.8) { var bw = 0.32 + rnd() * 0.34, bh = 1.5 + rnd() * 0.9; if (rnd() < 0.82) lp(g, box, cols[Math.floor(rnd() * cols.length)], bx + bw / 2, y0 + bh / 2, 0.5, bw, bh, 0.8); bx += bw + 0.05; }
        }
        lp(g, box, mats.wood, 0, h + 0.2, -0.2, w + 0.6, 0.5, 2.0);
        if (rnd() < 0.5) lp(g, ico, mats.gold, 0, h + 1.2, 0.2, 0.65, 0.85, 0.65);
      });
    } else if (decor === 'castle') {
      along(function (x, z, ry) {
        var g = grp(x, z, ry), h = 23 + rnd() * 10, bx = -1.6 + rnd() * 1.4;
        lp(g, cyl, mats.brick, -5, h / 2, 0, 1.5, h, 1.5);
        lp(g, box, mats.darkM, -5, 0.8, 0, 4.2, 1.6, 4.2); lp(g, box, mats.darkM, -5, h, 0, 4.0, 1.0, 4.0);
        lp(g, box, mats.red, bx, 15, 1.1, 3.2, 8, 0.25);
        lp(g, box, mats.gold, bx, 16.5, 1.25, 1.2, 1.2, 0.2);
        lp(g, cyl, mats.darkM, bx, 21.2, 1.15, 0.16, 5, 0.16, 0, 0, Math.PI / 2);
      });
    } else if (decor === 'ice') {
      along(function (x, z, ry) {
        var g = grp(x, z, ry), n = 2 + Math.floor(rnd() * 3), k;
        for (k = 0; k < n; k++) { var h = 3 + rnd() * 8, r = 0.7 + rnd() * 0.9; lp(g, con, mats.ice, -3 + k * 3 + rnd() * 1.5, h / 2, 0.9 + rnd() * 1.5, r, h, r, (rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5); }
        if (rnd() < 0.6) lp(g, ico, mats.ice, 0, 16 + rnd() * 6, 1.5, 1.1, 2.2, 1.1);
      });
    } else if (decor === 'shipyard') {
      along(function (x, z, ry) {
        var g = grp(x, z, ry), w = 7 + rnd() * 2.4, h = 4.2, d = 3.6, m = rnd() < 0.4 ? mats.rust : (rnd() < 0.5 ? mats.teal : mats.orange);
        lp(g, box, m, 0, h / 2, 0.2, w, h, d);
        if (rnd() < 0.45) lp(g, box, rnd() < 0.5 ? mats.orange : mats.teal, (rnd() - 0.5) * 3, h + h / 2, 0.2, w * 0.86, h, d);
        if (rnd() < 0.6) lp(g, cyl, mats.steel, -w / 2 + 1.2, 15 + rnd() * 5, 0, 0.6, 32, 0.6, 0, 0, Math.PI / 2);
      });
    } else if (decor === 'palace') {
      along(function (x, z, ry) {
        var g = grp(x, z, ry), h = 24 + rnd() * 8;
        lp(g, cyl, mats.cream, 0, h / 2, 0, 1.25, h, 1.25);
        lp(g, box, mats.gold, 0, 0.9, 0, 3.6, 1.8, 3.6); lp(g, box, mats.gold, 0, h, 0, 3.4, 1.0, 3.4);
        if (rnd() < 0.55) { lp(g, ico, mats.cream, 0, 7.4, 1.9, 1.3, 2.0, 0.9); lp(g, cyl, mats.gold, 0, 4.4, 1.9, 1.0, 3.4, 1.0); }
      });
    } else if (decor === 'canyon') {
      along(function (x, z, ry) {
        var g = grp(x, z, ry), n = 2 + Math.floor(rnd() * 2), k;
        for (k = 0; k < n; k++) { var h = 6 + rnd() * 15, r = 2 + rnd() * 2.6; lp(g, con, k % 2 ? mats.rock : mats.rockD, -4 + k * 4.4, h / 2, 0.5, r, h, r * (0.8 + rnd() * 0.4), 0, rnd() * 3, 0); }
        if (rnd() < 0.5) lp(g, ico, mats.rockD, 2, 17 + rnd() * 5, 1.2, 3.2, 2.2, 3.2);
      });
    } else if (decor === 'observatory') {
      along(function (x, z, ry) {
        var g = grp(x, z, ry);
        if (rnd() < 0.6) {
          lp(g, cyl, mats.woodD, 0, 3.4, 0.6, 0.22, 6.8, 0.22, 0, 0, 0.3); lp(g, cyl, mats.woodD, 0, 3.4, 0.6, 0.22, 6.8, 0.22, 0, 0, -0.3); lp(g, cyl, mats.woodD, 0, 3.4, 0.6, 0.22, 6.8, 0.22, 0.32, 0, 0);
          lp(g, cyl, mats.brass, 0, 7.4, 0.6, 0.62, 5.4, 0.62, 0.9, 0.5, 0);
          lp(g, cyl, mats.darkM, 0.45, 9.4, 1.2, 0.74, 1.0, 0.74, 0.9, 0.5, 0);
        } else {
          lp(g, box, mats.woodD, 0, 9.5, 0.4, 8.4, 6.2, 0.5); lp(g, box, mats.brick, 0, 9.5, 0.68, 7.4, 5.2, 0.12);
          lp(g, box, mats.woodD, -2.4, 4.6, 0.4, 0.5, 1.6, 0.5); lp(g, box, mats.woodD, 2.4, 4.6, 0.4, 0.5, 1.6, 0.5);
        }
      });
    }
  }

  // ------------------------------------------------------------------ silah / dusman / dogal isik / yilbasi / gorunmez duvar
  function buildGunModel() {
    var g = new THREE.Group();
    var bodyM = new THREE.MeshStandardMaterial({ color: HC(0x2a3144), roughness: 0.32, metalness: 0.88, envMapIntensity: 1.0 });
    var darkM = new THREE.MeshStandardMaterial({ color: HC(0x141824), roughness: 0.5, metalness: 0.6, envMapIntensity: 0.6 });
    var accentM = new THREE.MeshStandardMaterial({ color: HC(0xffb02e), roughness: 0.3, metalness: 0.75, emissive: HC(0x6a3a00), emissiveIntensity: 0.65, envMapIntensity: 0.9 });
    var glowM = new THREE.MeshBasicMaterial({ color: HC(0x8fe9ff), toneMapped: false });
    function add(geo, mat, x, y, z, rx, ry, rz, sx, sy, sz) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz; m.castShadow = true; g.add(m); return m; }
    add(new THREE.BoxGeometry(0.36, 0.34, 1.05), bodyM, 0, 0.04, 0.28);
    add(new THREE.BoxGeometry(0.28, 0.18, 0.62), accentM, 0, 0.2, 0.32);
    add(new THREE.CylinderGeometry(0.105, 0.12, 0.9, 12), darkM, 0, 0.05, 0.98, Math.PI / 2);
    add(new THREE.TorusGeometry(0.13, 0.045, 8, 16), accentM, 0, 0.05, 1.42);
    add(new THREE.BoxGeometry(0.22, 0.46, 0.24), darkM, 0, -0.26, -0.08, 0.24);
    add(new THREE.BoxGeometry(0.18, 0.34, 0.2), darkM, 0, -0.18, 0.22, -0.18);
    add(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 10), accentM, 0.22, 0.0, 0.28, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.06, 0.12, 0.38), glowM, 0.26, 0.0, 0.3);
    add(new THREE.BoxGeometry(0.06, 0.1, 0.06), glowM, 0, 0.26, 0.86);
    add(new THREE.BoxGeometry(0.08, 0.18, 0.1), darkM, 0, 0.26, 0.42);
    var muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.05, 1.5); g.add(muzzle);
    var flash = makeGlow(0x9fe8ff, 1.9, 0); flash.position.copy(muzzle.position); g.add(flash);
    g.userData.muzzle = muzzle; g.userData.flash = flash;
    return g;
  }
  // Dusman turleri: oyuncunun karanlik tarafi. Ayni govde dili, koyu renkler ve parlak isaretler.
  var ENEMY_TYPES = {
    gunner: { armor: 0x3a4257, armor2: 0x1c2232, cloth: 0x1d2434, cloth2: 0x2c364b, scarf: 0xa31f34, sole: 0x0b0d14, visor: 0xff415a, shot: 0xff5a4a, scl: 1.08, fireMul: 0.95, spdMul: 1.0, ampMul: 1.0, hpAdd: 0, r: 2.35 },
    scout:  { armor: 0x2a4d5c, armor2: 0x122530, cloth: 0x15222c, cloth2: 0x25414f, scarf: 0x1f8fa3, sole: 0x080d12, visor: 0x6ff4ff, shot: 0x7fe8ff, scl: 1.0, fireMul: 0.62, spdMul: 1.5, ampMul: 1.18, hpAdd: -1, r: 2.1 },
    heavy:  { armor: 0x463a62, armor2: 0x251e38, cloth: 0x261e34, cloth2: 0x3d3458, scarf: 0x8a35b0, sole: 0x0c0a14, visor: 0xffb23a, shot: 0xffa23a, scl: 1.26, fireMul: 1.35, spdMul: 0.65, ampMul: 0.82, hpAdd: 2, r: 2.65 }
  };
  // Dusman geometri ve materyalleri turler arasinda paylasilir: bellek ve yukleme suresi duser.
  var _eGeoCache = {}, _eMatCache = {};
  function eGeo(key, make) { var g = _eGeoCache[key]; if (!g) { g = make(); g.userData.keep = true; _eGeoCache[key] = g; } return g; }
  function eMakeMat(key, make) { var m = _eMatCache[key]; if (!m) { m = make(); m.userData.keep = true; _eMatCache[key] = m; } return m; }
  function enemyPalette(type) {
    var T = ENEMY_TYPES[type] || ENEMY_TYPES.gunner;
    var key = 'pal_' + type;
    if (_eMatCache[key]) return _eMatCache[key];
    var pal = {
      cloth: eMakeMat('c1_' + T.cloth, function () { return new THREE.MeshStandardMaterial({ color: HC(T.cloth), roughness: 0.82, metalness: 0.03, bumpMap: TEX.plaster, bumpScale: 0.012, envMapIntensity: 0.25 }); }),
      cloth2: eMakeMat('c2_' + T.cloth2, function () { return new THREE.MeshStandardMaterial({ color: HC(T.cloth2), roughness: 0.76, metalness: 0.06, bumpMap: TEX.plaster, bumpScale: 0.01, envMapIntensity: 0.32 }); }),
      armor: eMakeMat('ar_' + T.armor, function () { return new THREE.MeshStandardMaterial({ color: HC(T.armor), roughness: 0.46, metalness: 0.45, envMapIntensity: 0.6 }); }),
      armor2: eMakeMat('a2_' + T.armor2, function () { return new THREE.MeshStandardMaterial({ color: HC(T.armor2), roughness: 0.5, metalness: 0.3, envMapIntensity: 0.45 }); }),
      scarf: eMakeMat('sc_' + T.scarf, function () { return new THREE.MeshStandardMaterial({ color: HC(T.scarf), roughness: 0.72, metalness: 0.04, emissive: HC(T.scarf), emissiveIntensity: 0.22, envMapIntensity: 0.3 }); }),
      sole: eMakeMat('so_' + T.sole, function () { return new THREE.MeshStandardMaterial({ color: HC(T.sole), roughness: 0.6, metalness: 0.05 }); }),
      ink: eMakeMat('ink', function () { return new THREE.MeshStandardMaterial({ color: HC(0x0b0e16), roughness: 0.42, metalness: 0.22, envMapIntensity: 0.4 }); }),
      visor: eMakeMat('vi_' + T.visor, function () { return new THREE.MeshBasicMaterial({ color: HC(T.visor), toneMapped: false }); }),
      gunM: eMakeMat('gm', function () { return new THREE.MeshStandardMaterial({ color: HC(0x1e2636), roughness: 0.35, metalness: 0.85 }); }),
      gunA: eMakeMat('ga_' + T.visor, function () { return new THREE.MeshStandardMaterial({ color: HC(T.visor), roughness: 0.35, metalness: 0.55, emissive: HC(T.visor), emissiveIntensity: 0.7 }); }),
      hpBg: eMakeMat('hpb', function () { return new THREE.MeshBasicMaterial({ color: HC(0x160a10), transparent: true, opacity: 0.82, depthWrite: false, depthTest: false, side: THREE.DoubleSide }); }),
      hpFill: eMakeMat('hpf_' + T.visor, function () { return new THREE.MeshBasicMaterial({ color: HC(T.visor), depthWrite: false, depthTest: false, side: THREE.DoubleSide }); })
    };
    _eMatCache[key] = pal; return pal;
  }
  function buildEnemyModel(type) {
    var T = ENEMY_TYPES[type] || ENEMY_TYPES.gunner;
    var M = enemyPalette(type);
    var g = new THREE.Group();
    function SG(key, r, ws, hs) { return eGeo('sg_' + key, function () { return new THREE.SphereGeometry(r, ws || 16, hs || 12); }); }
    function CG(key, rt, rb, h, seg) { return eGeo('cg_' + key, function () { return new THREE.CylinderGeometry(rt, rb, h, seg || 14); }); }
    function BG(key, w, h, d) { return eGeo('bg_' + key, function () { return new THREE.BoxGeometry(w, h, d); }); }
    function TG(key, r, t, rs, ts, arc) { return eGeo('tg_' + key, function () { return new THREE.TorusGeometry(r, t, rs || 8, ts || 20, arc || Math.PI * 2); }); }
    function PG(key, w, h) { return eGeo('pg_' + key, function () { return new THREE.PlaneGeometry(w, h); }); }
    function add(parent, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz, noCast) {
      var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
      if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
      if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz;
      m.castShadow = true; m.receiveShadow = true; if (noCast) m.userData.noCast = true;
      parent.add(m); return m;
    }
    // kalca + kemer
    add(g, SG('hip', 0.34, 18, 12), M.ink, 0, 1.68, 0, 1.1, 0.72, 0.95);
    add(g, TG('belt', 0.38, 0.07, 8, 22), M.armor, 0, 1.88, 0, 1, 1, 1, Math.PI / 2);
    add(g, BG('buckle', 0.28, 0.22, 0.12), M.visor, 0, 1.88, 0.38, 1, 1, 1, 0, 0, 0, true);
    // govde: kapsonlu mont (karanlik taraf)
    add(g, CG('torso', 0.47, 0.36, 1.12, 20), M.cloth, 0, 2.46, 0, 1, 1, 0.84);
    add(g, SG('shoulders', 0.45, 18, 12), M.cloth, 0, 2.98, 0, 1.12, 0.62, 0.86);
    add(g, BG('chest', 0.42, 0.62, 0.12), M.cloth2, 0, 2.62, 0.33);
    add(g, BG('zip', 0.05, 1.0, 0.1), M.ink, 0, 2.42, 0.4, 1, 1, 0.6);
    add(g, BG('emblem', 0.24, 0.08, 0.06), M.visor, 0, 2.78, 0.43, 1, 1, 1, 0, 0, 0, true);
    add(g, BG('emblem2', 0.12, 0.1, 0.06), M.visor, 0, 2.88, 0.43, 1, 1, 1, 0, 0, 0.78, true);
    var chestGlow = makeGlow(T.visor, 1.25, 0.26); chestGlow.position.set(0, 2.8, 0.54); g.add(chestGlow);
    // sirt cantasi + askilar + bel cantalari
    add(g, BG('pack', 0.72, 0.86, 0.34), M.armor2, 0, 2.55, -0.43);
    add(g, SG('packTop', 0.33, 16, 10), M.armor2, 0, 2.95, -0.46, 1.02, 0.5, 0.72);
    add(g, BG('packPocket', 0.46, 0.3, 0.16), M.cloth2, 0, 2.36, -0.63);
    add(g, TG('packHandle', 0.18, 0.055, 8, 16, Math.PI), M.armor2, 0, 3.04, -0.5, 1, 1, 1, 0, Math.PI / 2, 0);
    [-1, 1].forEach(function (sd) {
      add(g, BG('strap', 0.1, 0.95, 0.08), M.cloth2, sd * 0.29, 2.72, 0.39, 1, 1, 1, -0.12, 0, sd * 0.05);
      add(g, BG('pouch', 0.2, 0.26, 0.16), M.armor2, sd * 0.46, 1.82, 0.2, 1, 1, 1, 0, 0, sd * 0.12);
      add(g, SG('pouchGlow', 0.045, 8, 6), M.visor, sd * 0.46, 1.84, 0.29, 1, 1, 1, 0, 0, 0, true);
    });
    // kapson / yaka
    add(g, TG('hood', 0.37, 0.13, 10, 22), M.cloth2, 0, 3.12, -0.04, 1.05, 1, 1, Math.PI / 2);
    add(g, SG('hoodBack', 0.3, 16, 10), M.cloth2, 0, 3.1, -0.3, 1.1, 0.8, 0.9);
    add(g, CG('neck', 0.17, 0.2, 0.24, 14), M.ink, 0, 3.22, 0);
    // kafa: oyuncunun yuvarlak kafasi, karanlik metal ve parlak gozler
    add(g, SG('head', 0.96, 36, 26), M.armor, 0, 3.98, 0);
    add(g, eGeo('hoodCap', function () { return new THREE.SphereGeometry(1.0, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.4); }), M.cloth2, 0, 4.04, -0.05, 1.02, 1.02, 1.06);
    var eyeGeo = SG('eye', 0.21, 16, 10);
    add(g, eyeGeo, M.visor, -0.34, 4.08, 0.82, 0.8, 1.32, 0.45, 0, 0, 0, true);
    add(g, eyeGeo, M.visor, 0.34, 4.08, 0.82, 0.8, 1.32, 0.45, 0, 0, 0, true);
    add(g, SG('brow', 0.1, 8, 6), M.ink, -0.34, 4.24, 0.86, 1.2, 0.35, 0.45, 0, 0, 0, true).rotation.z = -0.22;
    add(g, SG('brow', 0.1, 8, 6), M.ink, 0.34, 4.24, 0.86, 1.2, 0.35, 0.45, 0, 0, 0, true).rotation.z = 0.22;
    add(g, TG('frown', 0.23, 0.045, 8, 16, Math.PI), M.ink, 0, 3.64, 0.86, 1, 0.75, 1, -0.12, 0, 0, true);
    var eyeGlow = makeGlow(T.visor, 1.45, 0.24); eyeGlow.position.set(0, 4.1, 0.96); g.add(eyeGlow);
    // atki: boyun halkasi + arkada ucusan uclar (karanlik taraf rengi)
    add(g, TG('scarf', 0.45, 0.13, 10, 24), M.scarf, 0, 3.14, 0.02, 1, 1, 1.05, Math.PI / 2);
    var tail = new THREE.Group(); tail.position.set(-0.3, 3.14, -0.4); g.add(tail);
    add(tail, BG('tail1', 0.3, 0.62, 0.1), M.scarf, 0, -0.28, -0.06, 1, 1, 1, -0.42, 0, 0.18);
    add(tail, BG('tail2', 0.27, 0.5, 0.09), M.scarf, 0.03, -0.74, -0.34, 1, 1, 1, -0.62, 0, 0.12);
    add(tail, BG('tailTip', 0.24, 0.13, 0.1), M.visor, 0.05, -0.99, -0.48, 1, 1, 1, -0.72, 0, 0.1, true);
    // kollar
    var armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-0.5, 2.94, 0); armR.position.set(0.5, 2.94, 0); g.add(armL); g.add(armR);
    [armL, armR].forEach(function (arm) {
      add(arm, SG('armShoulder', 0.23, 16, 12), M.cloth2, 0, 0, 0, 1.04, 0.94, 1.08);
      add(arm, CG('armUpper', 0.16, 0.145, 0.62, 12), M.cloth, 0, -0.33, 0);
      add(arm, SG('armElbow', 0.155, 12, 10), M.cloth, 0, -0.64, 0);
      add(arm, CG('armLower', 0.145, 0.13, 0.5, 12), M.cloth2, 0, -0.9, 0);
      add(arm, TG('armCuff', 0.145, 0.045, 8, 14), M.scarf, 0, -1.12, 0, 1, 1, 1, Math.PI / 2);
      add(arm, SG('armHand', 0.2, 16, 12), M.ink, 0, -1.3, 0.02, 1, 1.06, 1.08);
      add(arm, SG('armThumb', 0.09, 10, 8), M.ink, 0, -1.24, 0.15, 1.3, 1, 1);
      add(arm, BG('armPad', 0.17, 0.12, 0.06), M.visor, 0, -0.04, 0.22, 1, 1, 1, 0, 0, 0, true);
    });
    armL.rotation.x = -0.75; armL.rotation.z = -0.18; armR.rotation.x = -1.18; armR.rotation.z = 0.15;
    // silah
    var gun = new THREE.Group(); gun.position.set(0.0, -1.29, 0.12); gun.rotation.x = 1.18; armR.add(gun);
    add(gun, BG('gunBody', 0.25, 0.26, 0.9), M.gunM, 0, 0.02, 0.28);
    add(gun, BG('gunTop', 0.14, 0.12, 0.5), M.gunA, 0, 0.18, 0.3, 1, 1, 1, 0, 0, 0, true);
    add(gun, CG('gunBarrel', 0.08, 0.1, 0.7, 10), M.gunM, 0, 0.02, 0.95, 1, 1, 1, Math.PI / 2);
    add(gun, BG('gunGrip', 0.2, 0.4, 0.2), M.gunM, 0, -0.25, -0.08);
    // bacaklar
    var legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-0.22, 1.62, 0); legR.position.set(0.22, 1.62, 0); g.add(legL); g.add(legR);
    [legL, legR].forEach(function (leg) {
      add(leg, CG('legUpper', 0.195, 0.175, 0.7, 14), M.cloth, 0, -0.36, 0);
      add(leg, SG('legKnee', 0.175, 12, 10), M.cloth, 0, -0.73, 0);
      add(leg, CG('legLower', 0.165, 0.15, 0.58, 14), M.cloth2, 0, -1.03, 0);
      add(leg, TG('legCuff', 0.16, 0.05, 8, 14), M.scarf, 0, -1.3, 0, 1, 1, 1, Math.PI / 2);
      add(leg, SG('boot', 0.2, 16, 12), M.ink, 0, -1.44, 0.14, 1.12, 0.72, 1.75);
      add(leg, BG('sole', 0.44, 0.09, 0.74), M.sole, 0, -1.55, 0.14);
      add(leg, SG('legGuard', 0.2, 14, 10), M.armor, 0, -0.76, 0.12, 1.02, 0.95, 0.78);
      add(leg, TG('legStrap', 0.2, 0.04, 8, 14), M.scarf, 0, -0.76, 0.02, 1, 1, 1, Math.PI / 2);
      add(leg, BG('bootGlow', 0.2, 0.05, 0.06), M.visor, 0, -1.32, 0.46, 1, 1, 1, 0, 0, 0, true);
    });
    legL.rotation.z = -0.05; legR.rotation.z = 0.05;
    if (type === 'heavy') {
      // agir tip: buyuk omuz zirhi ve gogus plakasi
      [-1, 1].forEach(function (sd) {
        add(g, BG('heavyPad', 0.58, 0.4, 0.86), M.armor, sd * 0.62, 3.02, 0, 1, 1, 1, 0, 0, -sd * 0.12);
        add(g, BG('heavySpike', 0.2, 0.3, 0.3), M.visor, sd * 0.78, 3.28, 0.1, 1, 1, 1, 0, 0, -sd * 0.12, true);
      });
      add(g, BG('heavyChest', 0.72, 0.58, 0.16), M.armor2, 0, 2.72, 0.42);
      add(g, BG('heavyStripe', 0.46, 0.1, 0.08), M.visor, 0, 2.8, 0.51, 1, 1, 1, 0, 0, 0, true);
    } else if (type === 'scout') {
      // hizli tip: sirt anteni
      add(g, CG('scoutAnt', 0.05, 0.05, 0.85, 8), M.armor2, 0.4, 4.64, -0.18, 1, 1, 1, 0, 0, -0.25);
      add(g, SG('scoutTip', 0.1, 8, 6), M.visor, 0.52, 5.04, -0.18, 1, 1, 1, 0, 0, 0, true);
    }
    var muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.02, 1.36); gun.add(muzzle);
    var charge = makeGlow(T.shot, 2.9, 0); charge.position.copy(muzzle.position); gun.add(charge);
    var hpBar = new THREE.Group(); hpBar.position.set(0, 5.62, 0); g.add(hpBar);
    var bg = new THREE.Mesh(PG('hpBg', 1.9, 0.24), M.hpBg); bg.renderOrder = 8; hpBar.add(bg);
    var fill = new THREE.Mesh(PG('hpFill', 1.74, 0.14), M.hpFill); fill.position.z = 0.01; fill.renderOrder = 9; hpBar.add(fill);
    // Golge maliyeti: sadece belirgin parcalar golge cizsin.
    g.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.userData.noCast || (o.material && o.material.isMeshBasicMaterial)) { o.castShadow = false; return; }
      if (o.geometry && o.geometry.computeBoundingSphere) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        var rr = (o.geometry.boundingSphere ? o.geometry.boundingSphere.radius : 1) * Math.max(Math.abs(o.scale.x), Math.abs(o.scale.y), Math.abs(o.scale.z));
        o.castShadow = rr > 0.26;
      }
    });
    return { group: g, armL: armL, armR: armR, legL: legL, legR: legR, muzzle: muzzle, charge: charge, hpBar: hpBar, hpFill: fill };
  }

  function buildNaturalLighting(root, lv, th, rnd, R, winList, mLamp, moodKey) {
    var W = R.x1 - R.x0, D = R.z1 - R.z0, H = R.ceil - R.floor;
    var coneGeo = new THREE.ConeGeometry(1, 1, 10, 1, true);
    var poolGeo = new THREE.PlaneGeometry(1, 1);
    var isNY = save.theme === 'newyear';
    var winCol = isNY ? 0x9fc8ff : (moodKey === 'sunset' ? 0xffb070 : (moodKey === 'neon' ? 0x7fd8ff : 0xbfd8ff));
    var winI = isNY ? 2.5 : (moodKey === 'bright' ? 1.9 : 2.2);
    // Gercek SpotLight sayisi sinirlidir (yuksek 4, orta 2, dusuk 0). Işık seçimi duzenli degil:
    // once rastgele bir pencere, sonra birbirinden en uzak pencereler secilir; boylece siralama yapay durmaz.
    var maxWinLights = 4, i, selected = [], picked = {};
    var targetLights = Math.min(maxWinLights, winList.length);
    if (targetLights > 0) {
      var firstIdx = Math.floor(rnd() * winList.length);
      selected.push(firstIdx); picked[firstIdx] = true;
      while (selected.length < targetLights) {
        var bestI = -1, bestD = -1;
        for (i = 0; i < winList.length; i++) {
          if (picked[i]) continue;
          var minD = 1e9;
          for (var si = 0; si < selected.length; si++) {
            var sw = winList[selected[si]], cw = winList[i];
            var ddx = sw.x - cw.x, ddz = sw.z - cw.z, dd2 = ddx * ddx + ddz * ddz;
            if (dd2 < minD) minD = dd2;
          }
          minD *= 0.7 + rnd() * 0.6;
          if (minD > bestD) { bestD = minD; bestI = i; }
        }
        if (bestI < 0) break;
        selected.push(bestI); picked[bestI] = true;
      }
    }
    var warmAltCol = isNY ? 0xffe8c8 : (moodKey === 'bright' ? 0xffe6c4 : 0xffd9b0);
    var coolAltCol = isNY ? 0xd8e8ff : (moodKey === 'neon' ? 0xaee8ff : 0xdce8ff);
    // Her pencereden isik huzmesi, zemin isik havuzu ve pencere parlamasi gelir.
    // Yon, genislik, uzunluk, renk ve parlaklik pencereye gore degisir.
    winList.forEach(function (w, widx) {
      var n = new THREE.Vector3(Math.sin(w.rotY), 0, Math.cos(w.rotY));
      var reach = 8 + rnd() * 9, side = (rnd() - 0.5) * (5 + rnd() * 4);
      var tx = clamp(w.x + n.x * reach + n.z * side, R.x0 + 2, R.x1 - 2);
      var tz = clamp(w.z + n.z * reach - n.x * side, R.z0 + 2, R.z1 - 2);
      var ty = lv.lavaY + 2.5 + rnd() * 8;
      var wc = HC(winCol).clone();
      var tone = rnd();
      if (tone < 0.3) wc.lerp(HC(warmAltCol), 0.25 + rnd() * 0.3);
      else if (tone < 0.68) wc.lerp(HC(coolAltCol), 0.2 + rnd() * 0.32);
      wc.multiplyScalar(0.88 + rnd() * 0.24);
      var selIdx = selected.indexOf(widx);
      var winI2 = winI * (0.65 + rnd() * 0.55);
      var sp = null;
      if (selIdx >= 0) {
        sp = new THREE.SpotLight(wc, winI2, 72, 0.6, 0.85, 1.3);
        sp.position.set(w.x + n.x * 1.8, w.y - 0.6, w.z + n.z * 1.8);
        sp.target.position.set(tx, ty, tz);
        root.add(sp); root.add(sp.target); sp.userData.lampLight = true;
        if (selIdx >= 2) sp.userData.highOnly = true;
        if (Q.shadows && Q.eff === 'high' && selIdx === 0) { sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0008; sp.shadow.camera.near = 2; sp.shadow.camera.far = 75; }
      }
      var dir = new THREE.Vector3(tx - w.x, ty - w.y, tz - w.z); var len = dir.length() || 1; dir.normalize();
      var shaftW = 3.6 + rnd() * 3.6;
      var shaftMat = shaftMatBase.clone(); shaftMat.color.copy(wc);
      shaftMat.opacity = shaftMatBase.opacity * (0.5 + rnd() * 0.8);
      var cone = new THREE.Mesh(coneGeo, shaftMat);
      cone.scale.set(shaftW, len, shaftW);
      cone.position.set(w.x + dir.x * len * 0.5, w.y + dir.y * len * 0.5, w.z + dir.z * len * 0.5);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
      cone.userData.fx = true; root.add(cone);
      var poolMat = poolMatBase.clone(); poolMat.color.copy(wc);
      poolMat.opacity = poolMatBase.opacity * (0.55 + rnd() * 0.75);
      var poolS = 7.5 + rnd() * 6.5;
      var pool = new THREE.Mesh(poolGeo, poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(tx, lv.lavaY + 0.16, tz); pool.scale.set(poolS, poolS, 1); pool.userData.fx = true; root.add(pool);
      var glowS = 11 + rnd() * 9, glowOp = 0.17 + rnd() * 0.16;
      var wgl = makeGlow(winCol, glowS, glowOp); wgl.material.color.copy(wc);
      wgl.position.set(w.x + n.x * 0.6 + (rnd() - 0.5) * 1.2, w.y + (rnd() - 0.5) * 1.6, w.z + n.z * 0.6 + (rnd() - 0.5) * 1.2); wgl.userData.fx = true; root.add(wgl);
      lv.windowLights.push({ light: sp, cone: cone, pool: pool, glow: wgl, baseI: winI2, baseOp: cone.material.opacity, basePool: pool.material.opacity, baseGlow: glowOp, ph: rnd() * 6.28, spd: 0.55 + rnd() * 0.95, wx: w.x, wy: w.y, wz: w.z, tx: tx, ty: ty, tz: tz, rx: n.x, rz: n.z });
    });
    // pencerelerden iceri akan yagmur / kar / toz zerreleri (isik huzmesi boyunca akar)
    var flowType = isNY ? 'snow' : ((moodKey === 'storm' || moodKey === 'moody' || moodKey === 'flicker' || lv.misty) ? 'rain' : 'dust');
    var wfMax = 144, wfData = [], wfArr = new Float32Array(wfMax * 3), wfN = lv.windowLights.length;
    if (wfN > 0) {
      var wfCfg = flowType === 'rain' ? { spMin: 15, spVar: 11, size: 1.35, op: 0.82, col: winCol, tex: rainTex }
        : (flowType === 'snow' ? { spMin: 1.8, spVar: 2.6, size: 0.46, op: 0.85, col: 0xffffff, tex: glowTex }
          : { spMin: 1.0, spVar: 1.9, size: 0.42, op: 0.72, col: winCol, tex: glowTex });
      for (i = 0; i < wfMax; i++) {
        var wl0 = lv.windowLights[i % wfN];
        var pxx = wl0.rz, pzz = -wl0.rx;
        var lat = (rnd() - 0.5) * 10.4, vert = (rnd() - 0.5) * 8.4;
        var fsx = wl0.wx + pxx * lat + wl0.rx * 0.5, fsy = wl0.wy + vert, fsz = wl0.wz + pzz * lat + wl0.rz * 0.5;
        var fex = wl0.tx + pxx * lat * 1.08, fey = wl0.ty + vert * 0.55 + (flowType === 'rain' ? 0 : (rnd() - 0.5) * 2.2), fez = wl0.tz + pzz * lat * 1.08;
        var fdx = fex - fsx, fdy = fey - fsy, fdz = fez - fsz;
        var flen = Math.sqrt(fdx * fdx + fdy * fdy + fdz * fdz) || 1;
        var fp0 = { sx: fsx, sy: fsy, sz: fsz, dx: fdx, dy: fdy, dz: fdz, len: flen, p: rnd(), sp: wfCfg.spMin + rnd() * wfCfg.spVar, ph: rnd() * 6.28, sw: 0.7 + rnd() * 1.4, px: pxx, pz: pzz };
        wfData.push(fp0);
        wfArr[i * 3] = fex; wfArr[i * 3 + 1] = fey; wfArr[i * 3 + 2] = fez;
      }
      var wfGeo = new THREE.BufferGeometry(); wfGeo.setAttribute('position', new THREE.BufferAttribute(wfArr, 3));
      var wfMat = new THREE.PointsMaterial({
        map: wfCfg.tex,
        color: HC(wfCfg.col),
        size: wfCfg.size,
        transparent: true,
        opacity: wfCfg.op,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
        fog: false
      });
      var wfPts = new THREE.Points(wfGeo, wfMat); wfPts.name = 'windowFlow'; wfPts.frustumCulled = false; wfPts.updateMatrix(); wfPts.matrixAutoUpdate = false; root.add(wfPts);
      // zerre sayisi kaliteye gore applyLevelQuality icinde ayarlanir
      lv.windowFlow = { points: wfPts, data: wfData, max: wfMax, count: wfMax, type: flowType, acc: 0 };
    }
    // Lamba isiklari da hafif cesitlilik alir (yukseklik, koni genisligi, parlaklik).
    lv.lamps.forEach(function (lp, idx) {
      if (idx >= 4) return;
      var lampI = 2.1 * (0.8 + rnd() * 0.38);
      var sp = new THREE.SpotLight(HC(mLamp.lampCol), lampI, 44, 0.95, 0.6, 1.45);
      sp.position.set(lp.x, lp.y + 0.2, lp.z); sp.target.position.set(lp.x, lp.y - 15, lp.z);
      root.add(sp); root.add(sp.target); sp.userData.lampLight = true;
      if (idx >= 3) sp.userData.highOnly = true;
      if (Q.shadows && Q.eff === 'high' && idx < 1) { sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0008; sp.shadow.camera.near = 1; sp.shadow.camera.far = 50; }
      var coneW = 4.4 + rnd() * 1.6, coneLen = 9.5 + rnd() * 3.5;
      var coneMat = lampConeMatBase.clone(); coneMat.color.copy(HC(mLamp.lampCol)); coneMat.opacity = lampConeMatBase.opacity * (0.65 + rnd() * 0.55);
      var cone = new THREE.Mesh(coneGeo, coneMat); cone.scale.set(coneW, coneLen, coneW); cone.position.set(lp.x, lp.y - coneLen * 0.5, lp.z); cone.userData.fx = true; root.add(cone);
      var poolMat = warmPoolMatBase.clone(); poolMat.color.copy(HC(mLamp.glowCol)); poolMat.opacity = warmPoolMatBase.opacity * (0.65 + rnd() * 0.55);
      var poolS = 10 + rnd() * 4.5;
      var pool = new THREE.Mesh(poolGeo, poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(lp.x, lv.lavaY + 0.16, lp.z); pool.scale.set(poolS, poolS, 1); pool.userData.fx = true; root.add(pool);
      lv.lampLights.push({ light: sp, cone: cone, pool: pool, baseI: lampI, baseOp: cone.material.opacity, basePool: pool.material.opacity, ph: lp.ph, flick: moodKey === 'flicker' || moodKey === 'storm' });
    });
    // havada suzulen toz zerreleri (isik huzmelerini belli eder)
    var dn = 120, dpos = new Float32Array(dn * 3); lv.dustData = [];
    for (i = 0; i < dn; i++) {
      dpos[i * 3] = R.x0 + 4 + rnd() * (W - 8); dpos[i * 3 + 1] = R.floor + 6 + rnd() * (H * 0.68); dpos[i * 3 + 2] = R.z0 + 4 + rnd() * (D - 8);
      lv.dustData.push({ bx: dpos[i * 3], by: dpos[i * 3 + 1], bz: dpos[i * 3 + 2], ph: rnd() * 6.28, sp: 0.18 + rnd() * 0.35 });
    }
    var dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    var dmat = new THREE.PointsMaterial({ map: glowTex, color: HC(isNY ? 0xffe8c0 : 0xdce8ff), size: 0.26, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    var dust = new THREE.Points(dgeo, dmat); dust.userData.fx = true; root.add(dust); lv.dust = dust;
    // bazi bolumlerde hafif sis: buyuk yumusak duman katmanlari (performans dostu)
    lv.mistData = [];
    if (lv.misty) {
      for (i = 0; i < 9; i++) {
        var mm = new THREE.SpriteMaterial({ map: glowTex, color: HC(0xc9d8ee), transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.NormalBlending, fog: false });
        var ms = new THREE.Sprite(mm);
        var mmx = R.x0 + 10 + rnd() * Math.max(1, W - 20), mmz = R.z0 + 10 + rnd() * Math.max(1, D - 20);
        var mmy = R.floor + 4.5 + rnd() * Math.max(2, H * 0.12);
        ms.position.set(mmx, mmy, mmz); ms.scale.set(26 + rnd() * 12, 9 + rnd() * 4, 1);
        ms.userData.fx = true; root.add(ms);
        lv.mistData.push({ s: ms, bx: mmx, bz: mmz, ph: rnd() * 6.28, sp: 0.12 + rnd() * 0.16, base: 0.055 + rnd() * 0.04 });
      }
    }
  }

  function buildRoomDetails(root, lv, th, rnd, R, winList) {
    var box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 12);
    var W = R.x1 - R.x0, D = R.z1 - R.z0, H = R.ceil - R.floor, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
    var trimM = new THREE.MeshStandardMaterial({ color: C(th.wallD).multiplyScalar(0.48), roughness: 0.58, metalness: 0.25, envMapIntensity: 0.45 });
    var pipeM = new THREE.MeshStandardMaterial({ color: HC(0x2a2f3c), roughness: 0.38, metalness: 0.82, envMapIntensity: 0.7 });
    var artM = new THREE.MeshStandardMaterial({ color: C(th.accent).multiplyScalar(0.22), roughness: 0.55, metalness: 0.15, emissive: C(th.accent).multiplyScalar(0.13), emissiveIntensity: 0.55, envMapIntensity: 0.35 });
    var goldM = new THREE.MeshStandardMaterial({ color: HC(0xa8853c), roughness: 0.34, metalness: 0.85, envMapIntensity: 0.8 });
    var bx, bz;
    function addBox(x, y, z, sx, sy, sz, mat, cast) { var m = new THREE.Mesh(box, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (cast) m.castShadow = true; m.receiveShadow = true; root.add(m); return m; }
    // duvar pilasterleri
    for (bx = R.x0 + 22; bx < R.x1 - 12; bx += 30) {
      addBox(bx, R.floor + H * 0.5, R.z0 + 0.7, 2.2, H * 0.94, 1.3, trimM, true);
      addBox(bx, R.floor + H * 0.5, R.z1 - 0.7, 2.2, H * 0.94, 1.3, trimM, true);
    }
    for (bz = R.z0 + 22; bz < R.z1 - 12; bz += 30) {
      addBox(R.x0 + 0.7, R.floor + H * 0.5, bz, 1.3, H * 0.94, 2.2, trimM, true);
      addBox(R.x1 - 0.7, R.floor + H * 0.5, bz, 1.3, H * 0.94, 2.2, trimM, true);
    }
    // tavan kenar borulari + vantilator kutulari
    [R.ceil - 6.2, R.ceil - 8.6].forEach(function (py, pi) {
      var p1 = new THREE.Mesh(cyl, pipeM); p1.rotation.z = Math.PI / 2; p1.position.set(cx, py, R.z0 + 3.4 + pi * 0.8); p1.scale.set(0.34, W * 0.92, 0.34); root.add(p1);
      var p2 = p1.clone(); p2.position.z = R.z1 - 3.4 - pi * 0.8; root.add(p2);
      var p3 = new THREE.Mesh(cyl, pipeM); p3.rotation.x = Math.PI / 2; p3.position.set(R.x0 + 3.4 + pi * 0.8, py, cz); p3.scale.set(0.34, D * 0.92, 0.34); root.add(p3);
      var p4 = p3.clone(); p4.position.x = R.x1 - 3.4 - pi * 0.8; root.add(p4);
    });
    for (bx = R.x0 + 26; bx < R.x1 - 14; bx += 46) {
      addBox(bx, R.ceil - 7.4, R.z0 + 4.2, 4.2, 2.0, 1.8, pipeM, false);
      addBox(bx, R.ceil - 7.4, R.z1 - 4.2, 4.2, 2.0, 1.8, pipeM, false);
    }
    // duvar tablolari / panolar
    function addArt(wx, wy, wz, ry, ww, wh) {
      var g = new THREE.Group(); g.position.set(wx, wy, wz); g.rotation.y = ry; root.add(g);
      var fr = new THREE.Mesh(box, goldM); fr.scale.set(ww + 0.7, wh + 0.7, 0.38); fr.castShadow = true; g.add(fr);
      var pn = new THREE.Mesh(box, artM); pn.scale.set(ww, wh, 0.46); pn.position.z = 0.06; g.add(pn);
      var b1 = new THREE.Mesh(box, trimM); b1.scale.set(ww * 0.55, wh * 0.22, 0.5); b1.position.set(-ww * 0.12, wh * 0.12, 0.09); g.add(b1);
      var b2 = new THREE.Mesh(box, trimM); b2.scale.set(ww * 0.3, wh * 0.16, 0.5); b2.position.set(ww * 0.2, -wh * 0.14, 0.09); g.add(b2);
    }
    for (bx = R.x0 + 36; bx < R.x1 - 20; bx += 54) { addArt(bx, R.floor + H * 0.3, R.z0 + 0.55, 0, 5.2, 3.4); addArt(bx + 12, R.floor + H * 0.3, R.z1 - 0.55, Math.PI, 5.2, 3.4); }
    for (bz = R.z0 + 36; bz < R.z1 - 20; bz += 54) { addArt(R.x0 + 0.55, R.floor + H * 0.3, bz, Math.PI / 2, 5.2, 3.4); addArt(R.x1 - 0.55, R.floor + H * 0.3, bz + 12, -Math.PI / 2, 5.2, 3.4); }
    // pencere denizlikleri + ruzgarda hafifce salinan perdeler (ust noktadan asili)
    var curtainM = new THREE.MeshStandardMaterial({ color: C(th.accent).multiplyScalar(0.34), roughness: 0.9, metalness: 0.02, envMapIntensity: 0.2, side: THREE.DoubleSide });
    lv.curtains = [];
    winList.forEach(function (w) {
      var g = new THREE.Group(); g.position.set(w.x, w.y, w.z); g.rotation.y = w.rotY; root.add(g);
      var sill = new THREE.Mesh(box, trimM); sill.scale.set(17.6, 0.7, 1.6); sill.position.set(0, -6.0, 0.65); sill.castShadow = true; g.add(sill);
      var lint = new THREE.Mesh(box, trimM); lint.scale.set(17.8, 0.8, 1.2); lint.position.set(0, 6.0, 0.5); lint.castShadow = true; g.add(lint);
      [-1, 1].forEach(function (sd) {
        // perde ve kivrimi ayni ust pivotta: tek grup doner, cocuk matrisleri sabittir (daha az is)
        var cg = new THREE.Group(); cg.position.set(sd * 7.9, 5.4, 0.85); g.add(cg);
        var cur = new THREE.Mesh(box, curtainM); cur.scale.set(2.2, 11.6, 0.35); cur.position.set(0, -5.8, 0); cur.updateMatrix(); cur.matrixAutoUpdate = false; cg.add(cur);
        var fold = new THREE.Mesh(box, curtainM); fold.scale.set(1.0, 11.6, 0.5); fold.position.set(-sd * 1.4, -5.8, 0.10); fold.updateMatrix(); fold.matrixAutoUpdate = false; cg.add(fold);
        lv.curtains.push({ g: cg, side: sd, ph: rnd() * 6.28, amp: 0.05 + rnd() * 0.035, sp: 0.9 + rnd() * 0.6 });
      });
    });
  }

  // Duvarlara panel, ray, havalandirma ve uyari levhasi ekler: duz yuzeylere derinlik verir.
  function buildDepthDetails(root, lv, th, rnd, R) {
    var W = R.x1 - R.x0, D = R.z1 - R.z0, H = R.ceil - R.floor, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
    var panelH = Math.max(8, Math.min(32, H * 0.4)), panelBottom = R.floor + 4, panelMid = panelBottom + panelH * 0.5, panelTop = panelBottom + panelH;
    var trimM = new THREE.MeshStandardMaterial({ color: C(th.wallD).multiplyScalar(0.46), roughness: 0.55, metalness: 0.38, envMapIntensity: 0.45 });
    var panelM = new THREE.MeshStandardMaterial({ color: C(th.wallD).multiplyScalar(0.94), map: TEX.panel, bumpMap: Q.eff === 'low' ? null : TEX.panel, bumpScale: 0.16, roughness: 0.62, metalness: 0.3, envMapIntensity: 0.4 });
    var stripM = new THREE.MeshBasicMaterial({ color: C(th.accent).multiplyScalar(0.62), toneMapped: false });
    function uvBox(w, h, d, mat, rx, ry) {
      var geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
      for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rx, uv.getY(i) * ry);
      var m = new THREE.Mesh(geo, mat); m.receiveShadow = true; return m;
    }
    function rail(w, h, d, x, y, z, mat, glow) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; root.add(m);
      if (glow) { var g = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), stripM); g.position.set(x, y + h * 0.42, z); root.add(g); }
    }
    // alt duvar kaplamasi (4 duvar)
    var fb = uvBox(W - 1.6, panelH, 0.55, panelM, (W - 1.6) / 7, panelH / 7); fb.position.set(cx, panelMid, R.z0 + 0.35); root.add(fb);
    var bb = uvBox(W - 1.6, panelH, 0.55, panelM, (W - 1.6) / 7, panelH / 7); bb.position.set(cx, panelMid, R.z1 - 0.35); root.add(bb);
    var lb = uvBox(0.55, panelH, D - 1.6, panelM, (D - 1.6) / 7, panelH / 7); lb.position.set(R.x0 + 0.35, panelMid, cz); root.add(lb);
    var rb = uvBox(0.55, panelH, D - 1.6, panelM, (D - 1.6) / 7, panelH / 7); rb.position.set(R.x1 - 0.35, panelMid, cz); root.add(rb);
    // ust ray + ince isik seridi
    rail(W - 1.4, 0.55, 0.95, cx, panelTop + 0.25, R.z0 + 0.55, trimM, true);
    rail(W - 1.4, 0.55, 0.95, cx, panelTop + 0.25, R.z1 - 0.55, trimM, true);
    rail(0.95, 0.55, D - 1.4, R.x0 + 0.55, panelTop + 0.25, cz, trimM, true);
    rail(0.95, 0.55, D - 1.4, R.x1 - 0.55, panelTop + 0.25, cz, trimM, true);
    if (Q.eff === 'low') return;
    // havalandirmalar ve uyari levhalari (orta kalite ve ustu)
    var ventM = new THREE.MeshStandardMaterial({ color: C(th.wallD).multiplyScalar(0.62), map: TEX.vent, bumpMap: TEX.vent, bumpScale: 0.12, roughness: 0.48, metalness: 0.6, envMapIntensity: 0.52 });
    var signM = new THREE.MeshStandardMaterial({ color: HC(0xffffff), map: TEX.sign, emissive: HC(0xffffff), emissiveMap: TEX.sign, emissiveIntensity: 0.34, roughness: 0.55, metalness: 0.15 });
    var vy = panelTop + Math.min(10, H * 0.14);
    function vent(x, y, z, ry) {
      var v = new THREE.Mesh(new THREE.BoxGeometry(7.0, 3.4, 0.42), ventM); v.position.set(x, y, z); v.rotation.y = ry; v.castShadow = false; v.receiveShadow = true; root.add(v);
    }
    function sign(x, y, z, ry) {
      var s = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.9, 0.34), signM); s.position.set(x, y, z); s.rotation.y = ry; s.castShadow = false; root.add(s);
      var back = new THREE.Mesh(new THREE.BoxGeometry(3.3, 3.3, 0.22), trimM); back.position.set(x, y, z); back.rotation.y = ry; root.add(back);
    }
    [0.2, 0.55, 0.86].forEach(function (f) {
      var xx = R.x0 + W * f;
      vent(xx, vy, R.z0 + 0.78, 0); vent(xx, vy, R.z1 - 0.78, Math.PI);
    });
    [0.25, 0.65].forEach(function (f) {
      var zz = R.z0 + D * f;
      vent(R.x0 + 0.78, vy, zz, Math.PI / 2); vent(R.x1 - 0.78, vy, zz, -Math.PI / 2);
    });
    sign(R.x0 + W * 0.37, vy, R.z0 + 0.9, 0); sign(R.x0 + W * 0.73, vy, R.z1 - 0.9, Math.PI);
    sign(R.x0 + 0.9, vy, R.z0 + D * 0.45, Math.PI / 2); sign(R.x1 - 0.9, vy, R.z0 + D * 0.85, -Math.PI / 2);
  }

  function buildHolidayDecor(root, lv, rnd, R) {
    var W = R.x1 - R.x0, D = R.z1 - R.z0, H = R.ceil - R.floor, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, baseY = R.floor + 0.8;
    var pineM = new THREE.MeshStandardMaterial({ color: HC(0x0f3a22), roughness: 0.86, metalness: 0.02, envMapIntensity: 0.25 });
    var pine2M = new THREE.MeshStandardMaterial({ color: HC(0x165432), roughness: 0.84, metalness: 0.02, envMapIntensity: 0.25 });
    var snowM = new THREE.MeshStandardMaterial({ color: HC(0xe8f2ff), roughness: 0.6, metalness: 0.02, emissive: HC(0x2a3e5a), emissiveIntensity: 0.28, envMapIntensity: 0.5 });
    var trunkM = new THREE.MeshStandardMaterial({ color: HC(0x4a2f1a), roughness: 0.85, metalness: 0.02 });
    var giftCols = [0xd42f3c, 0x1f7a4c, 0x2f5fc4, 0xe0a62a, 0xb43aa8];
    var bulbCols = [0xff4d5e, 0xffd24a, 0x4dff9a, 0x5ac8ff, 0xff8a3a, 0xffffff];
    var boxG = new THREE.BoxGeometry(1, 1, 1), coneG = new THREE.ConeGeometry(1, 1, 14), sphG = new THREE.SphereGeometry(1, 12, 9), cylG = new THREE.CylinderGeometry(1, 1, 1, 12);
    // sus toplari ayni renk malzemesini paylasir (mobilde daha az malzeme ve cizim maliyeti)
    var ornMats = bulbCols.map(function (c) { return new THREE.MeshBasicMaterial({ color: HC(c), toneMapped: false }); });
    lv.holidayLights = [];
    function bulb(x, y, z, colHex, scale, withGlow) {
      var baseC = HC(colHex);
      var mat = new THREE.MeshBasicMaterial({ color: baseC.clone(), toneMapped: false });
      var m = new THREE.Mesh(sphG, mat); m.position.set(x, y, z); m.scale.setScalar(scale || 0.22); root.add(m);
      var glow = null;
      if (withGlow) { glow = makeGlow(colHex, 2.6, 0.38); glow.position.set(x, y, z); root.add(glow); }
      lv.holidayLights.push({ mat: mat, r: baseC.r, g: baseC.g, b: baseC.b, glow: glow, baseGlow: 0.38, ph: rnd() * 6.28, spd: 1.6 + rnd() * 2.4 });
    }
    function makeTree(h, sc) {
      var g = new THREE.Group();
      var tr = new THREE.Mesh(cylG, trunkM); tr.position.y = h * 0.1; tr.scale.set(0.62 * sc, h * 0.22, 0.62 * sc); tr.castShadow = true; g.add(tr);
      for (var l = 0; l < 4; l++) {
        var cr = (3.9 - l * 0.72) * sc, ch = (h * 0.36) * (1 - l * 0.08), cy = h * (0.18 + l * 0.17);
        var c = new THREE.Mesh(coneG, l % 2 ? pine2M : pineM); c.position.y = cy + ch * 0.5; c.scale.set(cr, ch, cr); c.castShadow = true; c.receiveShadow = true; g.add(c);
        var snowCap = new THREE.Mesh(coneG, snowM); snowCap.position.y = cy + ch * 0.76; snowCap.scale.set(cr * 0.46, ch * 0.36, cr * 0.46); g.add(snowCap);
      }
      var starM = new THREE.MeshBasicMaterial({ color: HC(0xffe066), toneMapped: false });
      var star = new THREE.Mesh(new THREE.OctahedronGeometry(0.62 * sc, 0), starM); star.position.y = h * 0.9; g.add(star);
      var stGlow = makeGlow(0xffe066, 5.5 * sc, 0.65); stGlow.position.y = h * 0.9; g.add(stGlow);
      for (var k = 0; k < 22; k++) {
        var a = rnd() * 6.28, ly = h * (0.18 + rnd() * 0.62), rr = (3.9 - (ly / h - 0.18) * 4.0) * sc * (0.62 + rnd() * 0.25);
        var om = new THREE.Mesh(sphG, ornMats[Math.floor(rnd() * ornMats.length)]);
        om.position.set(Math.cos(a) * rr, ly, Math.sin(a) * rr); om.scale.setScalar(0.2 * sc); g.add(om);
      }
      return g;
    }
    var spots = [[R.x0 + 7, R.z0 + 7], [R.x1 - 7, R.z0 + 7], [R.x0 + 7, R.z1 - 7], [R.x1 - 7, R.z1 - 7], [R.x0 + W * 0.32, R.z0 + 6], [R.x0 + W * 0.68, R.z1 - 6]];
    spots.forEach(function (p, idx) {
      var h = 17 + rnd() * 7, sc = 0.92 + rnd() * 0.24;
      var tr = makeTree(h, sc); tr.position.set(p[0], baseY, p[1]); tr.rotation.y = rnd() * 6.28; root.add(tr);
      if (idx < (Q.eff === 'high' ? 4 : 2)) { var pl = new THREE.PointLight(HC(0xffc070), 1.0, 36, 1.6); pl.position.set(p[0], baseY + h * 0.7, p[1]); pl.userData.lampLight = true; root.add(pl); }
    });
    // duvar catilari (corek otu celenkleri)
    var wreathM = new THREE.MeshStandardMaterial({ color: HC(0x165432), roughness: 0.85, metalness: 0.02 });
    var bowM = new THREE.MeshStandardMaterial({ color: HC(0xc92636), roughness: 0.5, metalness: 0.15, emissive: HC(0x3a080c), emissiveIntensity: 0.4 });
    function wreath(x, y, z, ry) {
      var g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; root.add(g);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.52, 10, 28), wreathM); g.add(ring);
      [-1, 1].forEach(function (sd) { var bow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 6), bowM); bow.position.set(sd * 0.5, -2.55, 0.3); bow.rotation.z = sd * 1.15; g.add(bow); });
      var knot = new THREE.Mesh(sphG, bowM); knot.position.set(0, -2.35, 0.35); knot.scale.setScalar(0.34); g.add(knot);
      for (var k = 0; k < 10; k++) { var a = k / 10 * 6.283 + rnd() * 0.2; var bm = new THREE.Mesh(sphG, ornMats[k % ornMats.length]); bm.position.set(Math.cos(a) * 2.35, Math.sin(a) * 2.35, 0.5); bm.scale.setScalar(0.22); g.add(bm); }
    }
    var wy = R.floor + H * 0.34;
    for (var wx = R.x0 + 30; wx < R.x1 - 20; wx += 44) { wreath(wx, wy, R.z0 + 1.1, 0); wreath(wx + 16, wy, R.z1 - 1.1, Math.PI); }
    for (var wz = R.z0 + 30; wz < R.z1 - 20; wz += 44) { wreath(R.x0 + 1.1, wy, wz, Math.PI / 2); wreath(R.x1 - 1.1, wy, wz + 16, -Math.PI / 2); }
    // ipek isiklar (tavan alti)
    var gy = R.ceil - 10.5;
    for (var gx = R.x0 + 10, gi = 0; gx < R.x1 - 6; gx += 10, gi++) { bulb(gx, gy - (gi % 2) * 1.3, R.z0 + 2.0, bulbCols[gi % bulbCols.length], 0.26, true); bulb(gx, gy - ((gi + 1) % 2) * 1.3, R.z1 - 2.0, bulbCols[(gi + 2) % bulbCols.length], 0.26, true); }
    for (var gz = R.z0 + 10, gj = 0; gz < R.z1 - 6; gz += 10, gj++) { bulb(R.x0 + 2.0, gy - (gj % 2) * 1.3, gz, bulbCols[(gj + 1) % bulbCols.length], 0.26, true); bulb(R.x1 - 2.0, gy - ((gj + 1) % 2) * 1.3, gz, bulbCols[(gj + 3) % bulbCols.length], 0.26, true); }
    // bayrak platformunda hediyeler
    if (lv.flag) {
      for (var k = 0; k < 7; k++) {
        var a = k / 7 * 6.283 + 0.4, rr = 4.6 + (k % 2) * 1.3, gs = 1.2 + rnd() * 1.2;
        var g = new THREE.Group(); g.position.set(lv.flag.x + Math.cos(a) * rr, lv.flag.y, lv.flag.z + Math.sin(a) * rr); g.rotation.y = rnd() * 1.2; root.add(g);
        var gm = new THREE.MeshStandardMaterial({ color: HC(giftCols[k % giftCols.length]), roughness: 0.55, metalness: 0.15, envMapIntensity: 0.4 });
        var bxm = new THREE.Mesh(boxG, gm); bxm.position.y = gs * 0.5; bxm.scale.set(gs * 1.15, gs, gs * 1.15); bxm.castShadow = true; bxm.receiveShadow = true; g.add(bxm);
        var ribM = new THREE.MeshStandardMaterial({ color: HC(0xffd45a), roughness: 0.3, metalness: 0.7, emissive: HC(0x4a3200), emissiveIntensity: 0.35 });
        var r1 = new THREE.Mesh(boxG, ribM); r1.position.y = gs * 0.5; r1.scale.set(gs * 0.22, gs * 1.04, gs * 1.19); g.add(r1);
        var r2 = new THREE.Mesh(boxG, ribM); r2.position.y = gs * 0.5; r2.scale.set(gs * 1.19, gs * 1.04, gs * 0.22); g.add(r2);
        var r3 = new THREE.Mesh(boxG, ribM); r3.position.y = gs + 0.03; r3.scale.set(gs * 0.38, gs * 0.16, gs * 0.24); g.add(r3);
      }
    }
    // kar taneleri
    var sn = 260, spos = new Float32Array(sn * 3); lv.snowData = [];
    for (var s = 0; s < sn; s++) {
      spos[s * 3] = R.x0 + rnd() * W; spos[s * 3 + 1] = R.floor + 4 + rnd() * H; spos[s * 3 + 2] = R.z0 + rnd() * D;
      lv.snowData.push({ sp: 1.6 + rnd() * 2.6, ph: rnd() * 6.28, dr: 0.25 + rnd() * 0.5 });
    }
    var sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
    var smat = new THREE.PointsMaterial({ map: glowTex, color: HC(0xffffff), size: 0.42, transparent: true, opacity: 0.82, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    var snow = new THREE.Points(sgeo, smat); snow.userData.fx = true; root.add(snow); lv.snow = snow;
    lv.snowBounds = { x0: R.x0 + 2, x1: R.x1 - 2, z0: R.z0 + 2, z1: R.z1 - 2, yMin: R.floor + 2, yMax: R.ceil - 2 };
  }

  function addFlagWalls(lv, pl, fd, fy) {
    var h = 20, t = 1.0, hw = pl.w / 2 + 0.6, hd = pl.d / 2 + 0.6;
    var gx = pl.x - fd[0] * 6.8, gz = pl.z - fd[1] * 6.8;
    function wall(x0, x1, z0, z1) { lv.boxes.push({ x0: x0, x1: x1, y0: fy - 0.8, y1: fy + h, z0: z0, z1: z1, alive: true, plat: null, invisible: true }); }
    if (fd[0] !== 0) {
      var backX = pl.x + fd[0] * hw;
      var xa = Math.min(gx, backX) - 0.4, xb = Math.max(gx, backX) + 0.4;
      wall(xa, xb, pl.z - hd - t, pl.z - hd);
      wall(xa, xb, pl.z + hd, pl.z + hd + t);
      if (fd[0] > 0) wall(backX, backX + t, pl.z - hd - t, pl.z + hd + t); else wall(backX - t, backX, pl.z - hd - t, pl.z + hd + t);
    } else {
      var backZ = pl.z + fd[1] * hd;
      var za = Math.min(gz, backZ) - 0.4, zb = Math.max(gz, backZ) + 0.4;
      wall(pl.x - hw - t, pl.x - hw, za, zb);
      wall(pl.x + hw, pl.x + hw + t, za, zb);
      if (fd[1] > 0) wall(pl.x - hw - t, pl.x + hw + t, backZ, backZ + t); else wall(pl.x - hw - t, pl.x + hw + t, backZ - t, backZ);
    }
  }

  function setupEnemies(lv, finishPl, isBoss, n, rnd, root, diff) {
    lv.enemies = []; lv.enemyShots = []; lv.pickups = []; lv.enemiesTotal = 0; lv.shotGeo = null;
    if (save.mode !== 'savas') return;
    var spots = [], i, j, tmp;
    if (isBoss) {
      var arena = finishPl;
      [[-11, 10], [11, 10], [-12, 5], [12, 5], [-8, 13], [8, 13]].forEach(function (s) { spots.push({ x: arena.x + s[0], z: arena.z + s[1], y: arena.y, w: 4, d: 4 }); });
      var p1 = lv.plats[1]; if (p1 && p1 !== finishPl) spots.push({ x: p1.x, z: p1.z, y: p1.y, w: Math.max(1, p1.w - 5), d: Math.max(1, p1.d - 5) });
      spots = spots.slice(0, 3 + Math.floor(n / 40));
    } else {
      var cands = [];
      for (i = 1; i < lv.plats.length; i++) {
        var pl = lv.plats[i]; if (pl === finishPl || pl.type !== 'normal' || pl.w < 8.5) continue;
        if (Math.abs(pl.x) < 24 && Math.abs(pl.z) < 24) continue;
        if (lv.pads && lv.pads.some(function (p) { return p.x === pl.x && p.z === pl.z; })) continue;
        cands.push(pl);
      }
      for (i = cands.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); tmp = cands[i]; cands[i] = cands[j]; cands[j] = tmp; }
      var count = Math.min(9, 3 + Math.floor(n / 10));
      for (i = 0; i < cands.length && spots.length < count; i++) {
        var p2 = cands[i], rx = Math.max(0, p2.w / 2 - 2.6), rz = Math.max(0, p2.d / 2 - 2.6);
        spots.push({ x: p2.x + (rnd() * 2 - 1) * Math.min(rx, 4.5), z: p2.z + (rnd() * 2 - 1) * Math.min(rz, 4.5), y: p2.y, w: Math.max(1, rx), d: Math.max(1, rz) });
      }
    }
    var shotGeo = new THREE.SphereGeometry(0.27, 10, 8); lv.shotGeo = shotGeo;
    var typeKeys = ['gunner'];
    if (n >= 5) typeKeys.push('scout');
    if (n >= 12) typeKeys.push('heavy');
    spots.forEach(function (sp, si) {
      // ilk dusmanlar garanti cesitlilik verir: once nisanci, sonra izci, sonra agir
      var type = 'gunner';
      if (si === 0) type = 'gunner';
      else if (si === 1 && typeKeys.length > 1) type = 'scout';
      else if (si === 2 && typeKeys.length > 2) type = 'heavy';
      else type = typeKeys[Math.floor(rnd() * typeKeys.length)];
      var T = ENEMY_TYPES[type], em = buildEnemyModel(type), baseHp = 3 + (n >= 45 ? 1 : 0) + (n >= 80 ? 1 : 0), hpMax = Math.max(1, baseHp + T.hpAdd);
      var en = {
        type: type, scl: T.scl, fireMul: T.fireMul, r: T.r,
        x: sp.x, z: sp.z, baseX: sp.x, baseZ: sp.z, y: sp.y, hp: hpMax, maxHp: hpMax, alive: true, hitT: 0, deadT: 0, t: 0,
        phase: rnd() * 6.28, shootT: (1.0 + rnd() * 1.8) * T.fireMul, amp: Math.min(2.7, sp.w * 0.45) * T.ampMul, spd: (0.55 + rnd() * 0.6) * T.spdMul,
        mode: 'flank', aiT: 0.8 + rnd() * 2.2, flankSide: rnd() < 0.5 ? -1 : 1, stepT: rnd() * 0.5, spotted: false,
        mesh: em.group, armL: em.armL, armR: em.armR, legL: em.legL, legR: em.legR, muzzle: em.muzzle, charge: em.charge, hpBar: em.hpBar, hpFill: em.hpFill, gunKick: 0
      };
      em.group.position.set(en.x, en.y, en.z); em.group.scale.setScalar(T.scl); root.add(em.group); lv.enemies.push(en);
    });
    for (var s = 0; s < 36; s++) {
      var sm = new THREE.Mesh(shotGeo, new THREE.MeshBasicMaterial({ color: HC(0xff6a4a), toneMapped: false }));
      var gl = makeGlow(0xff6a4a, 2.8, 0.75); sm.add(gl); sm.visible = false; root.add(sm);
      lv.enemyShots.push({ mesh: sm, glow: gl, alive: false, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dmg: 10, rad: 2.1 });
    }
    // toplanabilir guclendirmeler: can, hizli ates, kalkan
    var pkGeo = new THREE.SphereGeometry(0.72, 12, 10), rkGeo = new THREE.TorusGeometry(1.15, 0.09, 8, 22);
    for (var pi = 0; pi < 8; pi++) {
      var pg = new THREE.Group(), coreMat = new THREE.MeshStandardMaterial({ color: HC(0x4dff9a), emissive: HC(0x4dff9a), emissiveIntensity: 0.65, roughness: 0.35, metalness: 0.2 });
      var core = new THREE.Mesh(pkGeo, coreMat); pg.add(core);
      var halo = makeGlow(0x4dff9a, 5.2, 0.62); pg.add(halo);
      var ring = new THREE.Mesh(rkGeo, new THREE.MeshBasicMaterial({ color: HC(0x4dff9a), toneMapped: false })); pg.add(ring);
      pg.visible = false; root.add(pg);
      lv.pickups.push({ mesh: pg, core: core, halo: halo, ring: ring, alive: false, type: 'heal', life: 0, x: 0, y: 0, z: 0, t: 0 });
    }
    lv.enemiesTotal = lv.enemies.length;
  }

  // Dunya mekanikleri: her 20 bolumde yeni dunya + yeni mekanik
  // Ruzgar (2. dunya): yan itis | Alcak yercekimi (3. dunya) | Yukselis akimi (4. dunya) | Isinlanma halkalari (5. dunya)
  function addWorldMechanics(lv, rnd, diff, root, R, finishPl) {
    var mech = lv.mech; if (!mech || mech === 'base') return;
    var plats = lv.plats, i, pl, k;
    function isPadOrKey(p) {
      for (var q = 0; q < lv.pads.length; q++) if (Math.abs(lv.pads[q].x - p.x) < 1 && Math.abs(lv.pads[q].z - p.z) < 1) return true;
      for (q = 0; q < lv.keys.length; q++) if (Math.abs(lv.keys[q].x - p.x) < 1 && Math.abs(lv.keys[q].z - p.z) < 1) return true;
      return false;
    }
    function hasHazard(p) {
      for (var q = 0; q < lv.hazards.length; q++) { var h = lv.hazards[q]; if ((h.type === 'bar' && h.x === p.x && h.z === p.z) || (h.type === 'saw' && h.bx === p.x && h.bz === p.z)) return true; }
      return false;
    }
    if (mech === 'wind') {
      var ang = rnd() * 6.283;
      lv.wind = { x: Math.cos(ang), z: Math.sin(ang), strength: 3.0 + diff * 2.0 };
      var wn = 90, wpos = new Float32Array(wn * 3); lv.windData = [];
      for (i = 0; i < wn; i++) {
        wpos[i * 3] = R.x0 + rnd() * (R.x1 - R.x0);
        wpos[i * 3 + 1] = R.floor + 8 + rnd() * Math.max(6, R.ceil - R.floor - 14);
        wpos[i * 3 + 2] = R.z0 + rnd() * (R.z1 - R.z0);
        lv.windData.push({ sp: 12 + rnd() * 16, ph: rnd() * 6.28 });
      }
      var wgeo = new THREE.BufferGeometry(); wgeo.setAttribute('position', new THREE.BufferAttribute(wpos, 3));
      var wmat = new THREE.PointsMaterial({ map: glowTex, color: HC(0xcfe8ff), size: 0.5, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
      var wpts = new THREE.Points(wgeo, wmat); wpts.userData.fx = true; root.add(wpts);
      lv.windFx = wpts;
      var arrowM = new THREE.MeshBasicMaterial({ color: HC(0xbfe4ff), transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      var arrowG = new THREE.ConeGeometry(0.42, 1.8, 6);
      for (i = 0; i < 10; i++) {
        var ar = new THREE.Mesh(arrowG, arrowM);
        ar.position.set(R.x0 + 8 + rnd() * (R.x1 - R.x0 - 16), R.floor + 14 + rnd() * Math.min(26, Math.max(8, R.ceil - R.floor - 20)), R.z0 + 8 + rnd() * (R.z1 - R.z0 - 16));
        ar.rotation.z = -Math.PI / 2; ar.rotation.y = -ang; root.add(ar);
      }
    } else if (mech === 'updraft') {
      var uc = [];
      for (i = 2; i < plats.length - 1; i++) {
        pl = plats[i];
        if (pl.type !== 'normal' || pl === finishPl || pl.w < 8.2) continue;
        if (isPadOrKey(pl) || hasHazard(pl)) continue;
        uc.push(pl);
      }
      var want = Math.min(3, Math.max(2, Math.floor(plats.length / 9)));
      var step = Math.max(1, Math.floor(uc.length / want));
      for (i = 0; i < uc.length && lv.updrafts.length < want; i += step) {
        pl = uc[i];
        var ur = Math.min(3.4, Math.max(2.2, pl.w * 0.28)), uh = 26;
        var ug = new THREE.Group(); ug.position.set(pl.x, pl.y, pl.z);
        var colM = new THREE.MeshBasicMaterial({ color: HC(0xffc27a), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
        var col = new THREE.Mesh(new THREE.CylinderGeometry(ur * 0.75, ur, uh, 18, 1, true), colM); col.position.y = uh / 2; ug.add(col);
        var rings = [];
        for (k = 0; k < 3; k++) {
          var rm = new THREE.Mesh(new THREE.TorusGeometry(ur * 0.86, 0.12, 8, 26), new THREE.MeshBasicMaterial({ color: HC(0xffd9a0), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
          rm.rotation.x = Math.PI / 2; rm.position.y = 1 + k * 6; ug.add(rm); rings.push(rm);
        }
        var ugl = makeGlow(0xffc27a, ur * 2.6, 0.35); ugl.position.y = 1.2; ug.add(ugl);
        root.add(ug);
        lv.updrafts.push({ x: pl.x, y: pl.y, z: pl.z, r: ur, h: uh, group: ug, rings: rings, col: col, t: rnd() * 6.28 });
      }
    } else if (mech === 'portal') {
      function keyPlat(p) {
        for (var q = 0; q < lv.keys.length; q++) if (Math.abs(lv.keys[q].x - p.x) < 1 && Math.abs(lv.keys[q].z - p.z) < 1) return true;
        return false;
      }
      var elig = [], nP = plats.length - 1;
      for (var ei = 2; ei < nP; ei++) {
        var ep = plats[ei];
        if (ep.type === 'normal' && ep !== finishPl && ep.w >= 6.2 && !hasHazard(ep) && !keyPlat(ep)) elig.push(ei);
      }
      var bestA = -1, bestB = -1, bestScore = 1e9;
      for (var ai = 0; ai < elig.length; ai++) for (var bi = ai + 1; bi < elig.length; bi++) {
        var ia = elig[ai], ib = elig[bi];
        if (ib - ia < 3) continue;
        var pscore = Math.abs(ia - nP * 0.32) + Math.abs(ib - nP * 0.72);
        if (pscore < bestScore) { bestScore = pscore; bestA = ia; bestB = ib; }
      }
      var pa = bestA >= 0 ? plats[bestA] : null, pb = bestB >= 0 ? plats[bestB] : null;
      if (pa && pb && pa !== pb) {
        var cols = [0x4ad6ff, 0xff4fa8];
        var ringGeoP = new THREE.TorusGeometry(2.2, 0.2, 10, 34);
        var discGeoP = new THREE.CircleGeometry(2.05, 28);
        function mkPortal(p, idx) {
          var g = new THREE.Group(); g.position.set(p.x, p.y + 5.2, p.z);
          var rm2 = new THREE.Mesh(ringGeoP, new THREE.MeshBasicMaterial({ color: HC(cols[idx]), toneMapped: false })); g.add(rm2);
          var inner = new THREE.Mesh(discGeoP, new THREE.MeshBasicMaterial({ color: HC(cols[idx]), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); inner.position.z = -0.05; g.add(inner);
          var gl = makeGlow(cols[idx], 8.5, 0.5); g.add(gl);
          var ln = new THREE.PointLight(HC(cols[idx]), 0.9, 22, 1.6); ln.userData.lampLight = true; g.add(ln);
          root.add(g);
          return { x: p.x, y: p.y, z: p.z, r: 2.5, col: cols[idx], mesh: g, ring: rm2, glow: gl, ph: rnd() * 6.28 };
        }
        var p1 = mkPortal(pa, 0), p2 = mkPortal(pb, 1);
        p1.tx = p2.x; p1.ty = p2.y; p1.tz = p2.z; p2.tx = p1.x; p2.ty = p1.y; p2.tz = p1.z;
        lv.portals = [p1, p2];
      }
    }
  }
  function buildLevel(n) {
    // eski seviyeyi temizle
    disposeLevel();
    var rnd = mulberry32((n * 2654435761) >>> 0);
    var world = worldOf(n);
    var isBoss = n % 20 === 0;
    var bi = isBoss ? (n / 20 - 1) : -1;
    var diff = clamp((n - 1) / 99, 0, 1);
    var motif = isBoss ? 'boss' : MOTIFS[(n * 7) % MOTIFS.length];
    var th;
    if (isBoss) {
      var bd = BOSSES[bi];
      th = { name: bd.name, bg: bd.bg, fog: bd.fog, wall: bd.wall, wallD: bd.wallD, plat: [0.5, 0.5, 0.55], cap: [0.68, 0.68, 0.73], side: [0.3, 0.3, 0.35], accent: bd.accent, lava: bd.lava, wallTex: bd.wallTex, platTex: bd.platTex, decor: bd.decor, metal: 0.2, rough: 0.75 };
    }     else th = world.theme || THEMES[((n - 1) * 3) % THEMES.length];
    var root = new THREE.Group(); scene.add(root);
    var moodKey = pickMood(n, isBoss, bi);
    var misty = !isBoss && (n % 3 === 2);
    G.root = root; G.lv = { n: n, theme: th, world: world, mech: isBoss ? 'base' : world.mech, gravMul: (world.mech === 'lowgrav' && !isBoss) ? 0.72 : 1, wind: null, updrafts: [], portals: [], motif: motif, moodKey: moodKey, misty: misty, lamps: [], windowLights: [], lampLights: [], curtains: [], windowFlow: null, enemies: [], enemyShots: [], enemiesTotal: 0, holidayLights: [], dust: null, snow: null, mistData: [], lightningT: 2.2, lightningFlash: 0, boxes: [], plats: [], hazards: [], keys: [], pads: [], jumpPads: [], gate: null, flag: null, lavaY: -20, bounds: null, spawnYaw: 0, boss: null, bossLevel: isBoss };
    var lv = G.lv;
    applyMood(moodKey, th, misty);

    function addPlatform(x, y, z, size, type, depth) {
      var d = depth || size;
      var pl = { x: x, y: y, z: z, w: size, d: d, type: type || 'normal', phase: rnd() * 6.28, squash: 0, broken: false, t: 0, baseX: x, baseY: y, baseZ: z, extra: 0 };
      var box = { x0: x - size / 2, x1: x + size / 2, y1: y, y0: y - 1.7, z0: z - d / 2, z1: z + d / 2, alive: true, plat: pl };
      pl.box = box;
      var mesh = makePlatformVisual(pl, th); root.add(mesh); pl.mesh = mesh;
      lv.plats.push(pl); lv.boxes.push(box);
      return pl;
    }
    function addCheckpoint(x, y, z) {
      var padG = new THREE.Group();
      var ring = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.2, 10, 40), new THREE.MeshStandardMaterial({ color: HC(0x2f3748), roughness: 0.35, metalness: 0.85, envMapIntensity: 0.9 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; ring.receiveShadow = true; padG.add(ring);
      var padMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.62, 2.62, 0.12, 40), new THREE.MeshStandardMaterial({ color: HC(0x2f7fa8), roughness: 0.35, metalness: 0.45, emissive: HC(0x0c3a52), emissiveIntensity: 0.85, envMapIntensity: 0.9 }));
      padMesh.position.y = 0.08; padMesh.receiveShadow = true; padG.add(padMesh);
      var padGlow = makeGlow(0x4ad6ff, 6, 0.26); padGlow.position.y = 0.7; padG.add(padGlow);
      padG.position.set(x, y, z); root.add(padG);
      lv.pads.push({ x: x, y: y, z: z, mesh: padG, disc: padMesh, glow: padGlow, active: false });
    }
    function addKeyAt(x, y, z) {
      var km = buildKeyModel(); km.position.set(x, y + 3.2, z); root.add(km);
      lv.keys.push({ x: x, y: y + 3.2, z: z, mesh: km, got: false, phase: rnd() * 6.28 });
    }
    function addTramp(x, y, z, r) {
      var jp = { x: x, y: y, z: z, r: r || 3.2, press: 0 };
      var m = buildTrampolineMesh(r || 3.2, 0); m.position.set(x, y, z); root.add(m); jp.mesh = m;
      lv.jumpPads.push(jp);
    }
    function addGateAndFlag(fx, fy, fz, fd, gw, flagOff) {
      var gx = fx - fd[0] * 6.8, gz = fz - fd[1] * 6.8, gh = 9;
      var gateMesh = buildGateMesh(gw, gh);
      gateMesh.position.set(gx, fy, gz);
      if (fd[0] !== 0) gateMesh.rotation.y = Math.PI / 2; else gateMesh.rotation.y = 0;
      root.add(gateMesh);
      var gbox;
      if (fd[0] !== 0) gbox = { x0: gx - 0.9, x1: gx + 0.9, y0: fy, y1: fy + gh, z0: gz - gw / 2, z1: gz + gw / 2, alive: true, plat: null, gate: true };
      else gbox = { x0: gx - gw / 2, x1: gx + gw / 2, y0: fy, y1: fy + gh, z0: gz - 0.9, z1: gz + 0.9, alive: true, plat: null, gate: true };
      lv.boxes.push(gbox);
      lv.gate = { mesh: gateMesh, door: gateMesh.userData.door, box: gbox, open: 0, opening: false, x: gx, y: fy, z: gz };
      var ffx = fx + fd[0] * flagOff, ffz = fz + fd[1] * flagOff;
      var fm = buildFlagModel(); fm.group.position.set(ffx, fy, ffz); root.add(fm.group);
      lv.flag = { x: ffx, y: fy, z: ffz, mesh: fm.group, cloth: fm.cloth };
    }

    var LIMIT = 0, firstDir = 0, lastDir = 0, finishPl = null, segs = 0;
    if (isBoss) {
      var bd2 = BOSSES[bi];
      var AS = 34, AZ = -50;
      addPlatform(0, 0, 0, 20, 'normal');
      addPlatform(0, 0, -21, 9, 'normal', 8);
      addPlatform(0, 0, AZ, AS, 'normal', AS);
      addCheckpoint(0, 0, -21);
      addCheckpoint(0, 0, AZ + 14.8);
      addTramp(-11, 0, AZ - 10, 3.4); addTramp(11, 0, AZ - 10, 3.4);
      addTramp(-11, 0, AZ + 9, 3.4); addTramp(11, 0, AZ + 9, 3.4);
      addTramp(0, 0, AZ + 6.5, 3.0);
      finishPl = lv.plats[2]; lastDir = 3; firstDir = 3; LIMIT = 60;
      var bm = buildBossMesh(bi, 2.4); bm.position.set(0, 3.7, AZ - 2); root.add(bm);
      var bLight = new THREE.PointLight(HC(bd2.eye), 1.0, 36, 1.4); bLight.position.set(0, 4.5, AZ - 2); bLight.userData.lampLight = true; root.add(bLight);
      var bhp = 3 + Math.floor(bi / 2);
      lv.boss = { name: bd2.name, glowColor: bd2.eye, cx: 0, cz: AZ - 2, r: 2.4, baseY: 3.7, x: 0, y: 3.7, z: AZ - 2, t: 0, hp: bhp, maxHp: bhp, dead: false, deadT: 0, invuln: 0, flash: 0, shootT: 2.4, interval: 2.3 - bi * 0.2, speed: 11 + bi * 1.6, amp: 9, mesh: bm, orbs: [], bi: bi, spT: 3.8, spInterval: [6.4, 6.2, 6.2, 5.6, 5.4][bi], attacks: [], darkIn: false };
      addGateAndFlag(0, 0, -62.5, [0, -1], AS + 0.8, 0);
      addFlagWalls(lv, finishPl, [0, -1], 0);
      setupEnemies(lv, finishPl, true, n, rnd, root, diff);
      lv.spawnYaw = 0; lv.spawnFace = Math.PI;
    } else {
      segs = Math.min(32, 6 + Math.floor(n * 0.26));
      LIMIT = 46 + segs * 2.5;
      addPlatform(0, 0, 0, 20, 'normal');
      var px = 0, pz = 0, dir = 0, prevY = 0, prevSize = 20;
      var DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      var keyCount = 1 + (n % 3 === 0 ? 1 : 0) + (n >= 25 ? 1 : 0) + (n >= 55 ? 1 : 0) + (n >= 80 ? 1 : 0);
      if (keyCount > 5) keyCount = 5;
      var keyIdx = {}, cpIdx = {};
      for (var k = 0; k < keyCount; k++) keyIdx[Math.max(2, Math.min(segs - 1, Math.round(segs * (k + 1) / (keyCount + 1))))] = true;
      var cpA = Math.max(2, Math.round(segs * 0.33)), cpB = Math.max(3, Math.round(segs * 0.66)), cpC = Math.round(segs * 0.5);
      cpIdx[cpA] = true; cpIdx[cpB] = true;
      if (n >= 35 && cpC > cpA && cpC < cpB) cpIdx[cpC] = true;
      var cpD = Math.round(segs * 0.83);
      if (n >= 60 && cpD > cpB && cpD < segs - 1) cpIdx[cpD] = true;
      if (cpA >= segs - 1) delete cpIdx[cpA]; if (cpB >= segs - 1) delete cpIdx[cpB]; if (cpC >= segs - 1) delete cpIdx[cpC]; if (cpD >= segs - 1) delete cpIdx[cpD];
      var mk = clamp((n - 1) / 12, 0, 1);
      var pHaz = n <= 3 ? 0 : clamp(0.12 + diff * 0.46, 0, 0.6);
      var pMove = n <= 4 ? 0 : clamp(0.1 + diff * 0.26, 0, 0.36);
      var pCrumble = n <= 3 ? 0 : clamp(0.09 + diff * 0.27, 0, 0.36);
      var pBounce = n <= 2 ? 0 : clamp(0.09 + diff * 0.1, 0, 0.2);
      if (motif === 'trambolin') { pBounce = clamp(pBounce + 0.3 * mk, 0, 0.55); pMove *= 0.4; pCrumble *= 0.5; }
      else if (motif === 'buz') { pCrumble = clamp(pCrumble + 0.3 * mk, 0, 0.55); pMove *= 0.5; }
      else if (motif === 'kayip') { pMove = clamp(pMove + 0.32 * mk, 0, 0.55); pCrumble *= 0.5; }
      else if (motif === 'tuzak') { pHaz = clamp(pHaz + 0.25 * mk, 0, 0.62); }
      else if (motif === 'adalar') { pMove *= 0.5; pCrumble *= 0.6; }
      else if (motif === 'karisik') { pMove += 0.06 * mk; pCrumble += 0.05 * mk; pBounce += 0.04 * mk; pHaz += 0.06 * mk; }
      var yTop = motif === 'kule' ? 30 : 19;
      var specialRun = 0;
      for (var i = 1; i <= segs; i++) {
        var last = i === segs;
        var size = last ? 20 : clamp(13.6 - diff * 6.6 + (rnd() * 2 - 1) * 2.0, 6.2, 15);
        if (motif === 'adalar' && !last) size = clamp(size - 1.8, 5.6, 13);
        // yeni mekanikler (cift zipla + atilma) icin daha uzun bosluklar
        var gap = last ? 6 : clamp(5.0 + diff * 19.0 + rnd() * 3.0, 5.0, 25.5);
        if (motif === 'adalar' || motif === 'trambolin') gap = Math.min(26.5, gap + 1.5);
        // yukseklik farki once belirlenir; yukari cikisli bosluklar kisalir
        var dy = 0;
        if (motif === 'kule') dy = rnd() < 0.5 ? (diff > 0.35 ? 4 : 3) : 2;
        else if (motif === 'merdiven') dy = (i % 2 === 1) ? (diff > 0.4 ? 5 : 4) : -3;
        else if (diff > 0.1 && rnd() < 0.26 + diff * 0.14) { var dmax = 3 + Math.floor(diff * 2.4); dy = (rnd() < 0.5 ? 1 : -1) * (dmax - Math.floor(rnd() * 2)); }
        if (prevY + dy > yTop) dy = -Math.abs(dy);
        if (prevY + dy < -7) dy = Math.abs(dy);
        if (dy > 0) gap = Math.max(4.5, gap - dy * 2.0);
        gap = Math.min(gap, 26.5);
        if (cpIdx[i]) size = Math.max(size, 11.5);
        if (keyIdx[i]) size = Math.max(size, 10.5);
        var step = prevSize / 2 + gap + size / 2;
        function overlapsAny(x, z, sz) {
          for (var q = 0; q < lv.plats.length; q++) {
            var o = lv.plats[q];
            if (Math.abs(x - o.baseX) < (sz + o.w) / 2 + 3.5 && Math.abs(z - o.baseZ) < (sz + o.d) / 2 + 3.5) return true;
          }
          return false;
        }
        var cand = [], candAny = [], straightOk = false, d, nx, nz;
        for (d = 0; d < 4; d++) {
          if (d === (dir + 2) % 4) continue;
          nx = px + DIRS[d][0] * step; nz = pz + DIRS[d][1] * step;
          if (overlapsAny(nx, nz, size)) continue;
          candAny.push(d);
          if (Math.abs(nx) <= LIMIT - size / 2 && Math.abs(nz) <= LIMIT - size / 2) { cand.push(d); if (d === dir) straightOk = true; }
        }
        function tryAt(g, sz) {
          var st = prevSize / 2 + g + sz / 2;
          for (var dd = 0; dd < 4; dd++) {
            if (dd === (dir + 2) % 4) continue;
            var tx = px + DIRS[dd][0] * st, tz = pz + DIRS[dd][1] * st;
            if (!overlapsAny(tx, tz, sz)) return { d: dd, x: tx, z: tz };
          }
          return null;
        }
        var pool = cand.length ? cand : candAny, nd, fitX = null, fitZ = null, gt;
        if (pool.length === 0) {
          var fit = null;
          // once boslugu daraltarak, sonra platformu kuculterek yerlestir (asla imkansiz bosluk olusmaz)
          for (gt = gap; gt >= 3.2 && !fit; gt -= 1.0) fit = tryAt(gt, size);
          if (!fit && !last && !cpIdx[i] && !keyIdx[i]) {
            size = Math.max(6.5, size * 0.62);
            for (gt = Math.min(gap, 9) ; gt >= 3.2 && !fit; gt -= 1.0) fit = tryAt(gt, size);
          }
          if (!fit) for (gt = Math.min(gap, 8) ; gt >= 3.2 && !fit; gt -= 1.0) fit = tryAt(gt, size);
          if (!fit) { size = last ? size : 6.5; for (gt = 7; gt >= 3.2 && !fit; gt -= 1.0) fit = tryAt(gt, size); }
          if (fit) { nd = fit.d; fitX = fit.x; fitZ = fit.z; }
          else { nd = (dir + 3) % 4; fitX = px + DIRS[nd][0] * (prevSize / 2 + 6 + size / 2); fitZ = pz + DIRS[nd][1] * (prevSize / 2 + 6 + size / 2); }
        } else {
          var perp = pool.filter(function (x) { return x !== dir; });
          var leftD = (dir + 1) % 4;
          if (motif === 'kule') nd = pool.indexOf(leftD) >= 0 ? leftD : (perp.length ? perp[0] : pool[0]);
          else if (motif === 'zikzak' || motif === 'merdiven') nd = perp.length ? perp[Math.floor(rnd() * perp.length)] : (straightOk ? dir : pool[0]);
          else if (straightOk && rnd() < 0.62) nd = dir;
          else nd = perp.length ? perp[Math.floor(rnd() * perp.length)] : pool[0];
        }
        var ny = clamp(prevY + dy, -7, yTop);
        if (fitX !== null) { px = fitX; pz = fitZ; } else { px += DIRS[nd][0] * step; pz += DIRS[nd][1] * step; }
        var type = 'normal', mv = null;
        if (last || cpIdx[i] || keyIdx[i] || i <= 2) type = 'normal';
        else {
          var rr = rnd();
          if (specialRun >= 2) { type = 'normal'; specialRun = 0; }
          else if (rr < pMove) { type = 'move'; specialRun++; }
          else if (rr < pMove + pCrumble) { type = 'crumble'; specialRun++; }
          else if (rr < pMove + pCrumble + pBounce) { type = 'bounce'; specialRun++; }
          else { type = 'normal'; specialRun = 0; }
        }
        var pl = addPlatform(px, ny, pz, size, type);
        if (type === 'move') {
          // hareketli platform: hiz saniyede ~4-7 birim, genlik hedefi ulasilabilir kalsin
          var amp = Math.max(1.2, Math.min(6.0, gap * 0.55, 24 - gap - Math.max(0, dy) * 2.2));
          var alongPath = (nd % 2 === 0) ? 'x' : 'z';
          var spdWant = 3.0 + rnd() * 1.8 + diff * 1.8;
          mv = { axis: alongPath, amp: amp, w: clamp(spdWant / amp, 0.45, 2.4), ph: rnd() * 6.28 };
          pl.mv = mv; pl.extra = mv;
        }
        // tuzaklar sadece inise/kenara guvenli pay birakacak kadar genis platformlara konur
        if (!last && type === 'normal' && !cpIdx[i] && !keyIdx[i] && i >= 3 && size >= 8.0 && rnd() < pHaz) {
          if (size < 8.5 || rnd() < 0.5) {
            // platform ortasinda donen kisa bar: kenarlarda durmak guvenli, uzerinden zipla
            var Rr = size * 0.16 + 0.1;
            var bm2 = buildBarMesh(Rr);
            bm2.group.position.set(px, ny, pz); root.add(bm2.group);
            var hz = { type: 'bar', x: px, y: ny, z: pz, barY: ny + 2.6, R: Rr, speed: (1.25 + rnd() * 0.8 + diff * 0.6) * (rnd() < 0.5 ? 1 : -1), angle: rnd() * 6.28, mesh: bm2.rot, group: bm2.group };
            bm2.rot.rotation.y = hz.angle;
            lv.hazards.push(hz);
          } else {
            // kucuk testere: sadece platform merkezine yakin salinir, kenara inen oyuncuya degmez
            var r2 = 0.9, hrS = r2 + diff * 0.08;
            var sm = buildSawMesh(r2);
            var ax2 = (nd % 2 === 0) ? 'z' : 'x';
            sm.position.set(px, ny + 2.6, pz); root.add(sm);
            lv.hazards.push({ type: 'saw', bx: px, by: ny + 2.6, bz: pz, axis: ax2, amp: clamp(size / 2 - 2.65 - (hrS + 0.4), 0.05, 0.5), w: 1.5 + rnd() * 0.7 + diff * 0.4, ph: rnd() * 6.28, r: hrS, x: px, y: ny + 2.6, z: pz, angle: 0, mesh: sm });
          }
        }
        if (cpIdx[i]) addCheckpoint(px, ny, pz);
        if (keyIdx[i]) addKeyAt(px, ny, pz);
        if (i === 1) firstDir = nd;
        prevSize = size; prevY = ny; dir = nd;
        if (last) { finishPl = pl; lastDir = nd; }
      }
      // tuzak garantisi: 8+ en az 1, 25+ en az 2, 60+ en az 3 tuzak
      var needHaz = n >= 8 ? (n >= 60 ? 3 : (n >= 25 ? 2 : 1)) : 0;
      var hazPass = 0, hazMinW = [9.4, 8.0, 6.2];
      while (lv.hazards.length < needHaz && hazPass < 3) {
        var addedHaz = false;
        for (var hi = 2; hi < lv.plats.length - 1; hi++) {
          var hp0 = lv.plats[hi];
          if (hp0.type !== 'normal' || hp0.w < hazMinW[hazPass]) continue;
          // kontrol noktasi ve anahtar platformlarina asla tuzak konmaz (dogus dongusu / toplanamayan anahtar olmasin)
          if (lv.pads.some(function (p) { return p.x === hp0.x && p.z === hp0.z; })) continue;
          if (lv.keys.some(function (k) { return Math.abs(k.x - hp0.x) < 1 && Math.abs(k.z - hp0.z) < 1; })) continue;
          if (lv.hazards.some(function (h) { return (h.type === 'bar' && h.x === hp0.x && h.z === hp0.z) || (h.type === 'saw' && h.bx === hp0.x && h.bz === hp0.z); })) continue;
          if (hp0.w >= 7.6) {
            var Rr0 = hp0.w * 0.16 + 0.1, bm0 = buildBarMesh(Rr0);
            bm0.group.position.set(hp0.x, hp0.y, hp0.z); root.add(bm0.group);
            var hz0 = { type: 'bar', x: hp0.x, y: hp0.y, z: hp0.z, barY: hp0.y + 2.6, R: Rr0, speed: (1.5 + diff * 0.7) * (rnd() < 0.5 ? 1 : -1), angle: rnd() * 6.28, mesh: bm0.rot, group: bm0.group };
            bm0.rot.rotation.y = hz0.angle; lv.hazards.push(hz0); addedHaz = true;
          } else {
            // dar platformda kucuk, az salinan testere: kenarlarda 1.4 birim guvenli alan kalir
            var r2g = 0.9, hrG = r2g + diff * 0.08;
            var ampG = clamp(hp0.w / 2 - 1.5 - (hrG + 0.4), 0.02, 0.5);
            var sm0 = buildSawMesh(r2g);
            sm0.position.set(hp0.x, hp0.y + 2.6, hp0.z); root.add(sm0);
            lv.hazards.push({ type: 'saw', bx: hp0.x, by: hp0.y + 2.6, bz: hp0.z, axis: (rnd() < 0.5 ? 'x' : 'z'), amp: ampG, w: 1.5 + diff * 0.5, ph: rnd() * 6.28, r: hrG, x: hp0.x, y: hp0.y + 2.6, z: hp0.z, angle: 0, mesh: sm0 }); addedHaz = true;
          }
          break;
        }
        if (!addedHaz) hazPass++;
      }
      lv.keysTotal = lv.keys.length;
      addGateAndFlag(finishPl.x, finishPl.y, finishPl.z, DIRS[lastDir], 20.6, 5.5);
      addFlagWalls(lv, finishPl, DIRS[lastDir], finishPl.y);
      setupEnemies(lv, finishPl, false, n, rnd, root, diff);
      var fdx0 = DIRS[firstDir][0], fdz0 = DIRS[firstDir][1];
      lv.spawnYaw = Math.atan2(-fdx0, -fdz0);
      lv.spawnFace = Math.atan2(fdx0, fdz0);
    }
    lv.bounds = {
      x0: -LIMIT - 6, x1: LIMIT + 6, z0: -LIMIT - 6, z1: LIMIT + 6,
      yMin: -7, yMax: 30
    };
    lv.lavaY = -15;
    // oda olculeri: platform sinirlarindan
    var minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9, maxY = -1e9, minY = 1e9;
    lv.plats.forEach(function (p) {
      minX = Math.min(minX, p.baseX - p.w / 2); maxX = Math.max(maxX, p.baseX + p.w / 2);
      minZ = Math.min(minZ, p.baseZ - p.d / 2); maxZ = Math.max(maxZ, p.baseZ + p.d / 2);
      maxY = Math.max(maxY, p.baseY); minY = Math.min(minY, p.baseY);
    });
    var R = { x0: minX - 16, x1: maxX + 16, z0: minZ - 16, z1: maxZ + 16, floor: minY - 20, ceil: maxY + 30 };
    lv.lavaY = R.floor + 2.5;
    lv.room = R;
    addWorldMechanics(lv, rnd, diff, root, R, finishPl);

    // ---------- oda gorselleri
    var W = R.x1 - R.x0, D = R.z1 - R.z0, H = R.ceil - R.floor;
    var cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
    function texPlane(w, h, ru, rv) {
      var geo = new THREE.PlaneGeometry(w, h); var uv = geo.attributes.uv;
      for (var q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * ru, uv.getY(q) * rv);
      return geo;
    }
    var wTex = TEX[th.wallTex] || TEX.plaster;
    var wMetal = th.wallTex === 'metal' ? 0.55 : (th.wallTex === 'stone' ? 0.04 : 0.05);
    var wRough = th.wallTex === 'metal' ? 0.42 : (th.wallTex === 'stone' ? 0.9 : 0.85);
    var wallMat = new THREE.MeshStandardMaterial({ color: C(th.wall), map: wTex, bumpMap: wTex, bumpScale: 0.09, roughness: wRough, metalness: wMetal, envMapIntensity: 0.3 });
    var wallMat2 = new THREE.MeshStandardMaterial({ color: C(th.wallD), map: wTex, bumpMap: wTex, bumpScale: 0.09, roughness: wRough + 0.03, metalness: wMetal, envMapIntensity: 0.26 });
    var wallH = H + 20;
    var wB = new THREE.Mesh(texPlane(W, wallH, W / 16, wallH / 16), wallMat); wB.position.set(cx, R.floor + wallH / 2 - 0.01, R.z0); wB.receiveShadow = true; root.add(wB);
    var wF = new THREE.Mesh(texPlane(W, wallH, W / 16, wallH / 16), wallMat); wF.rotation.y = Math.PI; wF.position.set(cx, R.floor + wallH / 2 - 0.01, R.z1); wF.receiveShadow = true; root.add(wF);
    var wL = new THREE.Mesh(texPlane(D, wallH, D / 16, wallH / 16), wallMat2); wL.rotation.y = Math.PI / 2; wL.position.set(R.x0, R.floor + wallH / 2 - 0.01, cz); wL.receiveShadow = true; root.add(wL);
    var wR = new THREE.Mesh(texPlane(D, wallH, D / 16, wallH / 16), wallMat2); wR.rotation.y = -Math.PI / 2; wR.position.set(R.x1, R.floor + wallH / 2 - 0.01, cz); wR.receiveShadow = true; root.add(wR);
    // tavan
    var ceilMat = new THREE.MeshStandardMaterial({ color: C(th.wallD).multiplyScalar(0.55), roughness: 0.9, metalness: 0.05 });
    var ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilMat); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, R.ceil, cz); root.add(ceil);
    // tavan kirisleri
    var beamMat = new THREE.MeshStandardMaterial({ color: C(th.bg).multiplyScalar(0.8), roughness: 0.75, metalness: 0.1, envMapIntensity: 0.3 });
    var boxGeo = new THREE.BoxGeometry(1, 1, 1);
    var bx;
    for (bx = R.x0 + 16; bx < R.x1; bx += 34) { var b1 = new THREE.Mesh(boxGeo, beamMat); b1.position.set(bx, R.ceil - 1.2, cz); b1.scale.set(2.2, 2.4, D); b1.castShadow = true; root.add(b1); }
    for (bx = R.z0 + 16; bx < R.z1; bx += 34) { var b2 = new THREE.Mesh(boxGeo, beamMat); b2.position.set(cx, R.ceil - 1.4, bx); b2.scale.set(W, 2.2, 2.2); b2.castShadow = true; root.add(b2); }
    // duvar detaylari: baza, orta silme, kose sutunlari
    var trimWallM = new THREE.MeshStandardMaterial({ color: C(th.wallD).multiplyScalar(0.55), roughness: 0.62, metalness: 0.22, envMapIntensity: 0.45 });
    function wallStrip(y, h, t) {
      var m1 = new THREE.Mesh(boxGeo, trimWallM); m1.position.set(cx, y, R.z0 + t / 2); m1.scale.set(W, h, t); m1.receiveShadow = true; root.add(m1);
      var m2 = new THREE.Mesh(boxGeo, trimWallM); m2.position.set(cx, y, R.z1 - t / 2); m2.scale.set(W, h, t); m2.receiveShadow = true; root.add(m2);
      var m3 = new THREE.Mesh(boxGeo, trimWallM); m3.position.set(R.x0 + t / 2, y, cz); m3.scale.set(t, h, D); m3.receiveShadow = true; root.add(m3);
      var m4 = new THREE.Mesh(boxGeo, trimWallM); m4.position.set(R.x1 - t / 2, y, cz); m4.scale.set(t, h, D); m4.receiveShadow = true; root.add(m4);
    }
    wallStrip(R.floor + 3.6, 2.0, 1.0);
    wallStrip(R.floor + H * 0.58, 0.9, 0.7);
    [[R.x0 + 1.8, R.z0 + 1.8], [R.x1 - 1.8, R.z0 + 1.8], [R.x0 + 1.8, R.z1 - 1.8], [R.x1 - 1.8, R.z1 - 1.8]].forEach(function (c) {
      var pcol = new THREE.Mesh(boxGeo, trimWallM); pcol.position.set(c[0], R.floor + H / 2, c[1]); pcol.scale.set(3.2, H, 3.2); root.add(pcol);
      var pcap = new THREE.Mesh(boxGeo, trimWallM); pcap.position.set(c[0], R.floor + H * 0.58 + 0.95, c[1]); pcap.scale.set(4.0, 1.1, 4.0); root.add(pcap);
    });
    // pencereler (cerceveli, yildizli)
    var winMat = new THREE.MeshBasicMaterial({ map: save.theme === 'newyear' ? snowWinTex : starTex, toneMapped: false });
    var winList = [];
    var frameMat = new THREE.MeshStandardMaterial({ color: C(th.bg).multiplyScalar(0.65), roughness: 0.6, metalness: 0.3, envMapIntensity: 0.4 });
    var winGeo = new THREE.PlaneGeometry(1, 1);
    var wy = R.ceil - 12;
    function addWindow(x, y, z, rotY, ws, hs) {
      var sclW = ws || 1, sclH = hs || 1;
      var wg = new THREE.Group();
      var fr = new THREE.Mesh(boxGeo, frameMat); fr.scale.set(16.4, 11.4, 0.5); fr.position.z = -0.2; wg.add(fr);
      var gl = new THREE.Mesh(winGeo, winMat); gl.scale.set(15, 10, 1); gl.position.z = 0.12; wg.add(gl);
      var mull = new THREE.Mesh(boxGeo, frameMat); mull.scale.set(0.5, 10, 0.3); mull.position.z = 0.2; wg.add(mull);
      var mull2 = new THREE.Mesh(boxGeo, frameMat); mull2.scale.set(15, 0.5, 0.3); mull2.position.z = 0.2; wg.add(mull2);
      wg.position.set(x, y, z); wg.rotation.y = rotY; wg.scale.set(sclW, sclH, 1); root.add(wg);
      winList.push({ x: x, y: y, z: z, rotY: rotY, ws: sclW, hs: sclH });
    }
    // Pencereler her duvarda bagimsiz ritimde: karsilikli duvarlar hizalanmaz, boyut ve yukseklik hafif degisir.
    var wstepX = Math.max(27, (R.x1 - R.x0) / 7), wstepZ = Math.max(27, (R.z1 - R.z0) / 7);
    function wallWindows(axis, fixed, rotA, rotB) {
      var len = axis === 'x' ? (R.x1 - R.x0) : (R.z1 - R.z0);
      var start = (axis === 'x' ? R.x0 : R.z0) + 14 + rnd() * 7;
      var end = (axis === 'x' ? R.x1 : R.z1) - 14;
      var baseStep = (axis === 'x' ? wstepX : wstepZ) * (0.86 + rnd() * 0.28);
      var p = start, guard = 0;
      while (p < end && guard++ < 20) {
        var step = baseStep * (0.88 + rnd() * 0.24);
        if (!(rnd() < 0.12 && end - p > step * 1.4)) {
          var ws = 0.92 + rnd() * 0.16, hs = 0.92 + rnd() * 0.14;
          var jy = wy + (rnd() - 0.5) * 1.6;
          if (axis === 'x') {
            addWindow(p, jy, fixed[0], rotA, ws, hs);
            addWindow(p + (rnd() - 0.5) * step * 0.26, jy + (rnd() - 0.5) * 1.2, fixed[1], rotB, ws * (0.94 + rnd() * 0.12), hs);
          } else {
            addWindow(fixed[0], jy, p, rotA, ws, hs);
            addWindow(fixed[1], jy + (rnd() - 0.5) * 1.2, p + (rnd() - 0.5) * step * 0.26, rotB, ws * (0.94 + rnd() * 0.12), hs);
          }
        }
        p += step;
      }
    }
    wallWindows('x', [R.z0 + 0.3, R.z1 - 0.3], 0, Math.PI);
    wallWindows('z', [R.x0 + 0.3, R.x1 - 0.3], Math.PI / 2, -Math.PI / 2);
    // lambalar: koni abajur + ampul + isik halesi (odadan odaya renk ve titresim)
    var shadeMat = new THREE.MeshStandardMaterial({ color: HC(0x2a3145), roughness: 0.45, metalness: 0.55, envMapIntensity: 0.6, side: THREE.DoubleSide });
    var cordMat = new THREE.MeshStandardMaterial({ color: HC(0x1a1f2e), roughness: 0.7 });
    var mLamp = MOODS[moodKey] || MOODS.bright;
    var baseBulbCol = HC(mLamp.lampCol);
    var lampPos = [];
    for (bx = R.x0 + 24; bx < R.x1; bx += 48) for (var bz = R.z0 + 24; bz < R.z1; bz += 48) lampPos.push([bx, R.ceil - 7, bz]);
    while (lampPos.length > 12) lampPos = lampPos.filter(function (p, idx) { return idx % 2 === 0; });
    lampPos.forEach(function (p, li) {
      var cord = new THREE.Mesh(boxGeo, cordMat); cord.position.set(p[0], R.ceil - 3.2, p[2]); cord.scale.set(0.28, 6.4, 0.28); root.add(cord);
      var shade = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.2, 20, 1, true), shadeMat); shade.position.set(p[0], p[1] + 0.9, p[2]); root.add(shade);
      var bulbMat = new THREE.MeshBasicMaterial({ color: baseBulbCol.clone(), toneMapped: false });
      var bulb = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10), bulbMat); bulb.position.set(p[0], p[1] - 0.05, p[2]); root.add(bulb);
      var gl = makeGlow(mLamp.glowCol, 22, mLamp.glowOp); gl.position.set(p[0], p[1] - 0.1, p[2]); gl.userData.fx = true; root.add(gl);
      lv.lamps.push({ bulb: bulb, glow: gl, baseOp: mLamp.glowOp, br: baseBulbCol.r, bg: baseBulbCol.g, bb: baseBulbCol.b, ph: li * 2.13 + rnd() * 5, spd: rnd() * 14, x: p[0], y: p[1], z: p[2] });
    });
    // lav zemin (akan doku + parlaklik)
    var lavaMat = new THREE.MeshBasicMaterial({ map: lavaTexture, color: C(th.lava).multiplyScalar(0.8) });
    lavaTexture.repeat.set(Math.max(2, W / 26), Math.max(2, D / 26));
    var lava = new THREE.Mesh(new THREE.PlaneGeometry(W, D), lavaMat); lava.rotation.x = -Math.PI / 2; lava.position.set(cx, lv.lavaY, cz); root.add(lava);
    var lavaGlowMat = new THREE.MeshBasicMaterial({ color: HC(0xff9a3c), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false });
    var lava2 = new THREE.Mesh(new THREE.PlaneGeometry(W, D), lavaGlowMat); lava2.rotation.x = -Math.PI / 2; lava2.position.set(cx, lv.lavaY + 0.06, cz); root.add(lava2);
    lv.lavaMesh = lava2;

    buildDecor(root, lv, th, rnd, R);
    buildRoomDetails(root, lv, th, rnd, R, winList);
    buildDepthDetails(root, lv, th, rnd, R);
    buildNaturalLighting(root, lv, th, rnd, R, winList, mLamp, moodKey);
    if (save.theme === 'newyear') buildHolidayDecor(root, lv, rnd, R);
    lv.spawn = { x: 0, y: 0.2, z: 0 };
    applyLevelQuality();
    return lv;
  }

  function disposeLevel() {
    if (G.root) {
      scene.remove(G.root);
      G.root.traverse(function (o) {
        if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
        if (o.material) { var ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(function (m) { if (m.userData.keep) return; if (m.map && !m.map.userData.keep) m.map.dispose(); m.dispose(); }); }
      });
      G.root = null;
    }
    resetLavaFx();
    G.lv = null;
  }

  // ------------------------------------------------------------------ oyun durumu
  var G = {
    state: 'boot', level: 1, lv: null, root: null, partsRoot: null,
    time: 0, deaths: 0, keysGot: 0, deadT: 0, completeT: 0, animT: 0,
    respawn: { x: 0, y: 0.2, z: 0 }, padCount: 0, mode: save.mode, theme: save.theme, kills: 0, hitMarkerT: 0, shots: 0,
    uiCompleteShown: false, flashT: 0, hitstop: 0, rx: 0, ry: 0, rz: 0, rpX: 0, rpY: 0, rpZ: 0, fxFlip: false, slowT: 0, photoReplay: false, deathPose: null, alarmCool: 0
  };
  var P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: false, coyote: 0, jbuf: 0, standBox: null, face: 0, runPhase: 0, runDustT: 0, flipT: 0, squash: 1, hw: 1.45, h: 5.0, airJumps: 0, jumpHeld: false, dashHeld: false, dashT: 0, dashCd: 0, dashCarry: 0, dashX: 0, dashZ: 0, slip: false, inDark: false, animAir: 0, animDash: 0, animRise: 0, animRun: 0, hp: 100, maxHp: 100, hurtT: 0, rapidT: 0, shieldT: 0, shootCd: 0, gunKick: 0, muzzleT: 0, blinkT: 2.4, portalCd: 0 };
  var cam = { mode: save.cam, yaw: 0, pitch: 0.34, dist: 17, curDist: 17, tx: 0, ty: 3, tz: 0, menuT: 0, shake: 0, fovKick: 0, roll: 0 };

  var GRAV = 80, MOVE = 25, JUMP = 33, BOUNCE = 48, COYOTE = 0.16, JBUF = 0.18, STEP = 1 / 90;
  var AIR_JUMP = 29.5, DASH_SPEED = 56, DASH_TIME = 0.17, DASH_CD = 0.85, DASH_KEEP = 0.86, DASH_CARRY = 0.34;
  G.cam = cam;

  // ------------------------------------------------------------------ parçaciklar
  var PMAX = 76, RMAX = 12, TMAX = 18, parts = [], rings = [], tracers = [], pGeo = null, ringGeo = null, dropShadow = null, dropRing = null;
  var LAVAMARK_MAX = 10, LAVABUB_MAX = 24, LAVASTEAM_MAX = 14, lavaMarks = [], lavaBubbles = [], lavaSteam = [], lavaFxRoot = null;
  function initParticles() {
    pGeo = new THREE.BoxGeometry(0.55, 0.55, 0.55);
    ringGeo = new THREE.RingGeometry(0.72, 1.0, 28);
    G.partsRoot = new THREE.Group(); scene.add(G.partsRoot);
    for (var i = 0; i < PMAX; i++) {
      var m = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: HC(0xffffff), transparent: true, opacity: 1 }));
      m.visible = false; G.partsRoot.add(m);
      parts.push({ m: m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, gr: 50, size: 1 });
    }
    for (i = 0; i < RMAX; i++) {
      var rm = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: HC(0xffffff), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      rm.rotation.x = -Math.PI / 2;
      rm.visible = false; G.partsRoot.add(rm);
      rings.push({ m: rm, life: 0, max: 1, r0: 1, r1: 4 });
    }
    // iz mermileri (silah icin)
    var trGeo = new THREE.BoxGeometry(1, 1, 1);
    for (i = 0; i < TMAX; i++) {
      var tm = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ color: HC(0x9fe8ff), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      tm.visible = false; G.partsRoot.add(tm); tracers.push({ m: tm, life: 0, max: 0.09 });
    }
    // oyuncu alti dinamik golge / inis halkasi (3B derinlik algisi icin)
    var dsGeo = new THREE.CircleGeometry(1.55, 24);
    var dsMat = new THREE.MeshBasicMaterial({ color: 0x050810, transparent: true, opacity: 0.42, depthWrite: false });
    dropShadow = new THREE.Mesh(dsGeo, dsMat);
    dropShadow.rotation.x = -Math.PI / 2;
    dropShadow.visible = false;
    scene.add(dropShadow);
    var drGeo = new THREE.RingGeometry(1.25, 1.5, 28);
    var drMat = new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
    dropRing = new THREE.Mesh(drGeo, drMat);
    dropRing.rotation.x = -Math.PI / 2;
    dropRing.visible = false;
    scene.add(dropRing);
  }
  function updateDropShadow() {
    if (!dropShadow || !dropRing) return;
    var show = G.lv && (G.state === 'playing' || G.state === 'dead' || G.state === 'paused' || G.state === 'complete') && G.cam.mode === 'third';
    if (!show) { dropShadow.visible = false; dropRing.visible = false; return; }
    var bestY = -1e9, boxes = G.lv.boxes, n = boxes.length, i, b;
    for (i = 0; i < n; i++) {
      b = boxes[i]; if (!b.alive) continue;
      if (P.x + 0.6 > b.x0 && P.x - 0.6 < b.x1 && P.z + 0.6 > b.z0 && P.z - 0.6 < b.z1 && b.y1 <= P.y + 0.25 && b.y1 > bestY) {
        bestY = b.y1;
      }
    }
    if (bestY < -1e8) { dropShadow.visible = false; dropRing.visible = false; return; }
    var h = Math.max(0, P.y - bestY);
    var k = clamp(1 - h / 26, 0.28, 1);
    dropShadow.visible = true;
    dropShadow.position.set(P.x, bestY + 0.06, P.z);
    dropShadow.scale.setScalar(0.55 + 0.45 * k);
    dropShadow.material.opacity = 0.45 * k;
    // havadayken cyan inis halkasi goster
    var inAir = !P.ground && h > 0.4;
    dropRing.visible = inAir;
    if (inAir) {
      dropRing.position.set(P.x, bestY + 0.08, P.z);
      dropRing.scale.setScalar(0.75 + 0.35 * k);
      dropRing.material.opacity = clamp(0.65 * k, 0.12, 0.65);
    }
  }
  function burst(x, y, z, color, n, speed, size, life, grav) {
    if (!Q.parts) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, s = speed * (0.35 + Math.random() * 0.65);
      for (var j = 0; j < PMAX; j++) {
        var p = parts[j]; if (p.life > 0) continue;
        p.life = p.max = (life || 0.5) * (0.6 + Math.random() * 0.6); p.gr = grav === undefined ? 50 : grav; p.size = size * (0.6 + Math.random() * 0.7);
        p.vx = Math.cos(a) * s; p.vy = Math.abs(Math.sin(a)) * s + speed * 0.3; p.vz = Math.sin(a) * s;
        p.m.position.set(x, y, z); p.m.scale.setScalar(p.size); p.m.visible = true; p.m.material.color.setHex(color); p.m.material.opacity = 1;
        p.m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
        break;
      }
    }
  }
  function spawnRing(x, y, z, color, r0, r1, life) {
    if (!Q.parts || !rings.length) return;
    for (var i = 0; i < RMAX; i++) {
      var rg = rings[i]; if (rg.life > 0) continue;
      rg.life = rg.max = life || 0.36; rg.r0 = r0 || 0.8; rg.r1 = r1 || 4.2;
      rg.m.position.set(x, y, z);
      rg.m.scale.setScalar(rg.r0);
      rg.m.material.color.setHex(color);
      rg.m.material.opacity = 0.88;
      rg.m.visible = true;
      break;
    }
  }
  function updateParticles(dt) {
    for (var i = 0; i < PMAX; i++) {
      var p = parts[i]; if (p.life <= 0) continue;
      p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; }
      p.vy -= p.gr * dt; p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.m.rotation.x += dt * 6; p.m.rotation.y += dt * 5;
      var k = p.life / p.max; p.m.scale.setScalar(p.size * (0.35 + 0.65 * k)); p.m.material.opacity = Math.min(1, k * 2.2);
    }
    for (i = 0; i < RMAX; i++) {
      var rg = rings[i]; if (rg.life <= 0) continue;
      rg.life -= dt; if (rg.life <= 0) { rg.m.visible = false; continue; }
      var rk = 1 - rg.life / rg.max;
      var ease = 1 - (1 - rk) * (1 - rk);
      rg.m.scale.setScalar(rg.r0 + (rg.r1 - rg.r0) * ease);
      rg.m.material.opacity = (1 - rk) * 0.85;
    }
  }

  // ------------------------------------------------------------------ lav sicrama efektleri (parlak iz, baloncuk, buhar)
  // Havuzlar sahnede kalir; kalite seviyesine gore ayni anda daha az efekt kullanilir.
  function initLavaFx() {
    if (lavaFxRoot) return;
    lavaFxRoot = new THREE.Group(); lavaFxRoot.name = 'lavaFx'; scene.add(lavaFxRoot);
    var mGeo = new THREE.PlaneGeometry(1, 1), i;
    for (i = 0; i < LAVAMARK_MAX; i++) {
      var mm = new THREE.MeshBasicMaterial({ map: lavaMarkTex, color: HC(0xffd27a), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide });
      var mk = new THREE.Mesh(mGeo, mm); mk.rotation.x = -Math.PI / 2; mk.visible = false; mk.renderOrder = 2; lavaFxRoot.add(mk);
      lavaMarks.push({ m: mk, life: 0, max: 1, size0: 1, size1: 2, op: 1 });
    }
    var bGeo = new THREE.SphereGeometry(0.32, 8, 6);
    for (i = 0; i < LAVABUB_MAX; i++) {
      var bm = new THREE.MeshBasicMaterial({ color: HC(0xffb347), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      var bb = new THREE.Mesh(bGeo, bm); bb.visible = false; lavaFxRoot.add(bb);
      lavaBubbles.push({ m: bb, life: 0, max: 1, r: 0.5, vy: 1, popped: false });
    }
    for (i = 0; i < LAVASTEAM_MAX; i++) {
      var sm = new THREE.SpriteMaterial({ map: steamTex, color: HC(0xd8d4cc), transparent: true, opacity: 0, depthWrite: false, blending: THREE.NormalBlending });
      var ss = new THREE.Sprite(sm); ss.visible = false; lavaFxRoot.add(ss);
      lavaSteam.push({ s: ss, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size0: 1, size1: 2, op: 0.3, ph: 0 });
    }
  }
  function resetLavaFx() {
    var i;
    for (i = 0; i < lavaMarks.length; i++) { lavaMarks[i].life = 0; lavaMarks[i].m.visible = false; }
    for (i = 0; i < lavaBubbles.length; i++) { lavaBubbles[i].life = 0; lavaBubbles[i].m.visible = false; }
    for (i = 0; i < lavaSteam.length; i++) { lavaSteam[i].life = 0; lavaSteam[i].s.visible = false; }
  }
  function spawnLavaMark(x, z, lavaY, power) {
    if (!lavaFxRoot) return;
    var cap = Q.eff === 'high' ? LAVAMARK_MAX : Q.eff === 'medium' ? 6 : 4, pw = power || 1;
    for (var i = 0; i < cap; i++) {
      var f = lavaMarks[i]; if (f.life > 0) continue;
      f.max = f.life = 2.4 + Math.random() * 1.3;
      f.size0 = (1.5 + Math.random() * 0.9) * (0.85 + 0.3 * pw);
      f.size1 = f.size0 * (1.45 + Math.random() * 0.5);
      f.op = 0.6 + Math.random() * 0.35;
      f.m.position.set(x + (Math.random() - 0.5) * 1.6, lavaY + 0.15 + Math.random() * 0.04, z + (Math.random() - 0.5) * 1.6);
      f.m.rotation.set(-Math.PI / 2, 0, Math.random() * 6.28);
      f.m.scale.setScalar(f.size0);
      f.m.material.color.copy(HC(Math.random() < 0.4 ? 0xffe09a : 0xffb85c));
      f.m.material.opacity = 0; f.m.visible = true;
      return;
    }
  }
  function spawnLavaBubble(x, z, lavaY, power) {
    if (!lavaFxRoot) return;
    var cap = Q.eff === 'high' ? LAVABUB_MAX : Q.eff === 'medium' ? 12 : 6, pw = power || 1;
    for (var i = 0; i < cap; i++) {
      var f = lavaBubbles[i]; if (f.life > 0) continue;
      f.max = f.life = 0.55 + Math.random() * 0.65;
      f.r = (0.55 + Math.random() * 0.65) * (0.85 + 0.3 * pw);
      f.vy = 0.55 + Math.random() * 0.9; f.popped = false;
      f.m.position.set(x + (Math.random() - 0.5) * 2.4, lavaY + 0.12, z + (Math.random() - 0.5) * 2.4);
      f.m.scale.setScalar(f.r);
      f.m.material.color.copy(HC(Math.random() < 0.35 ? 0xffe08a : 0xffa235));
      f.m.material.opacity = 0.95; f.m.visible = true;
      return;
    }
  }
  function spawnLavaSteam(x, z, lavaY, power) {
    if (!lavaFxRoot) return;
    var cap = Q.eff === 'high' ? LAVASTEAM_MAX : Q.eff === 'medium' ? 8 : 4, pw = power || 1;
    for (var i = 0; i < cap; i++) {
      var f = lavaSteam[i]; if (f.life > 0) continue;
      f.max = f.life = 1.8 + Math.random() * 1.5;
      f.size0 = (1.4 + Math.random() * 1.0) * (0.9 + 0.25 * pw);
      f.size1 = f.size0 * (2.0 + Math.random() * 0.7);
      f.op = 0.42 + Math.random() * 0.18;
      f.vx = (Math.random() - 0.5) * 1.3; f.vz = (Math.random() - 0.5) * 1.1; f.vy = 1.45 + Math.random() * 1.3; f.ph = Math.random() * 6.28;
      f.s.position.set(x + (Math.random() - 0.5) * 2.2, lavaY + 0.35 + Math.random() * 0.25, z + (Math.random() - 0.5) * 2.2);
      f.s.material.color.copy(HC(Math.random() < 0.5 ? 0xf2f0ec : 0xe9eef2));
      f.s.material.opacity = 0; f.s.scale.setScalar(f.size0); f.s.visible = true;
      return;
    }
  }
  function lavaSplash(x, z, power, lavaY) {
    if (!lavaFxRoot) initLavaFx();
    if (typeof lavaY !== 'number') lavaY = (G.lv && typeof G.lv.lavaY === 'number') ? G.lv.lavaY : -20;
    var pw = power || 1, i;
    var marks = Q.eff === 'high' ? 3 : Q.eff === 'medium' ? 2 : 1;
    var bub = Q.eff === 'high' ? 10 : Q.eff === 'medium' ? 6 : 3;
    var stm = Q.eff === 'high' ? 6 : Q.eff === 'medium' ? 4 : 2;
    for (i = 0; i < marks; i++) spawnLavaMark(x, z, lavaY, pw);
    for (i = 0; i < bub; i++) spawnLavaBubble(x, z, lavaY, pw);
    for (i = 0; i < stm; i++) spawnLavaSteam(x, z, lavaY, pw);
  }
  function updateLavaFx(dt) {
    if (!lavaFxRoot) return;
    var i;
    for (i = 0; i < LAVAMARK_MAX; i++) {
      var f = lavaMarks[i]; if (f.life <= 0) continue;
      f.life -= dt; if (f.life <= 0) { f.m.visible = false; continue; }
      var k = f.life / f.max, age = 1 - k;
      f.m.scale.setScalar(f.size0 + (f.size1 - f.size0) * (1 - k * k));
      f.m.material.opacity = f.op * Math.min(1, age * 9) * Math.pow(k, 0.75);
    }
    for (i = 0; i < LAVABUB_MAX; i++) {
      var b = lavaBubbles[i]; if (b.life <= 0) continue;
      b.life -= dt; if (b.life <= 0) { b.m.visible = false; continue; }
      var bk = b.life / b.max, bAge = 1 - bk;
      b.m.position.y += b.vy * dt; b.vy *= Math.exp(-1.6 * dt);
      var bs = b.r * (0.6 + 0.7 * Math.sin(Math.min(1, bAge * 1.15) * Math.PI * 0.5));
      if (bk < 0.25) bs *= 0.45 + 0.55 * (bk / 0.25);
      b.m.scale.setScalar(Math.max(0.01, bs));
      b.m.material.opacity = Math.min(1, bk * 3.5);
      if (bk < 0.06 && !b.popped) {
        b.popped = true;
        if (Q.parts) spawnRing(b.m.position.x, (G.lv && typeof G.lv.lavaY === 'number') ? G.lv.lavaY + 0.17 : b.m.position.y, b.m.position.z, 0xffc46a, 0.35, 1.5, 0.28);
      }
    }
    for (i = 0; i < LAVASTEAM_MAX; i++) {
      var s = lavaSteam[i]; if (s.life <= 0) continue;
      s.life -= dt; if (s.life <= 0) { s.s.visible = false; continue; }
      var sk = s.life / s.max, sAge = 1 - sk;
      var sway = Math.sin(sAge * 5 + s.ph) * 0.25;
      s.s.position.x += (s.vx + sway) * dt; s.s.position.y += s.vy * dt; s.s.position.z += (s.vz + sway * 0.6) * dt;
      s.vy *= Math.exp(-0.45 * dt);
      var ss = s.size0 + (s.size1 - s.size0) * Math.min(1, sAge * 1.1);
      s.s.scale.set(ss * 1.15, ss, 1);
      s.s.material.opacity = s.op * Math.min(1, sAge * 6) * Math.pow(sk, 0.9);
    }
  }

  // ------------------------------------------------------------------ savas modu: silah, dusmanlar, mermiler
  var _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
  var _shDir = new THREE.Vector3(), _shOrigin = new THREE.Vector3(), _shAim = new THREE.Vector3(), _shHit = new THREE.Vector3(), _shMuzzle = new THREE.Vector3();
  function spawnTracer(a, b, color, width) {
    if (!tracers.length) return;
    var tr = null, i;
    for (i = 0; i < tracers.length; i++) if (tracers[i].life <= 0) { tr = tracers[i]; break; }
    if (!tr) tr = tracers[0];
    var tw = width || 0.075;
    tr.life = tr.max = 0.14; tr.w = tw; tr.m.visible = true; tr.m.material.color.copy(HC(color || 0x9fe8ff)); tr.m.material.opacity = 0.95;
    var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    tr.m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); tr.m.lookAt(b); tr.m.scale.set(tw, tw, len);
  }
  function updateTracers(dt) {
    for (var i = 0; i < tracers.length; i++) {
      var tr = tracers[i]; if (tr.life <= 0) continue;
      tr.life -= dt; if (tr.life <= 0) { tr.m.visible = false; continue; }
      tr.m.material.opacity = (tr.life / tr.max) * 0.95;
      var k = 1 + (1 - tr.life / tr.max) * 2.2; tr.m.scale.x = tr.w * k; tr.m.scale.y = tr.w * k;
    }
  }
  function damagePlayer(dmg) {
    if (G.state !== 'playing' || G.mode !== 'savas' || P.hurtT > 0.35) return;
    var shielded = P.shieldT > 0;
    if (shielded) dmg = Math.max(1, Math.round(dmg * 0.5));
    P.hp -= dmg; P.hurtT = 1; G.hitstop = 0.035; cam.shake = Math.max(cam.shake, 0.55); vib(45);
    sfx(shielded ? 'shield_hit' : 'hurt', shielded ? 0.55 : 0.58); burst(P.x, P.y + 2.6, P.z, shielded ? 0x5ac8ff : 0xff5468, 8, 8, 0.55, 0.35, 18);
    updateHUD();
    if (P.hp <= 0) { P.hp = 0; die(); }
  }
  function clearEnemyShots() {
    var lv = G.lv; if (!lv || !lv.enemyShots) return;
    for (var i = 0; i < lv.enemyShots.length; i++) { lv.enemyShots[i].alive = false; lv.enemyShots[i].mesh.visible = false; }
  }
  function spawnEnemyShot(en, diff, spread, dmgMul, size, color) {
    var lv = G.lv; if (!lv || !lv.enemyShots) return;
    var sh = null, i; for (i = 0; i < lv.enemyShots.length; i++) if (!lv.enemyShots[i].alive) { sh = lv.enemyShots[i]; break; }
    if (!sh) return;
    en.mesh.updateMatrixWorld(true);
    var ox = en.x, oy = en.y + 3.3, oz = en.z;
    if (en.muzzle) { en.muzzle.getWorldPosition(_v1); ox = _v1.x; oy = _v1.y; oz = _v1.z; }
    var dx = P.x - ox, dy = (P.y + 2.8) - oy, dz = P.z - oz, len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var off = spread || 0, ca = Math.cos(off), sa = Math.sin(off), hx = dx * ca + dz * sa, hz = -dx * sa + dz * ca;
    var spd = 19 + diff * 10;
    sh.alive = true; sh.life = 3.4; sh.x = ox; sh.y = oy; sh.z = oz;
    sh.vx = hx / len * spd + (Math.random() - 0.5) * 1.2; sh.vy = dy / len * spd + (Math.random() - 0.5) * 0.7; sh.vz = hz / len * spd + (Math.random() - 0.5) * 1.2;
    sh.dmg = Math.round((11 + diff * 8) * (dmgMul || 1));
    sh.rad = 2.1 * (size || 1);
    var col = color || 0xff6a4a;
    sh.mesh.scale.setScalar(size || 1);
    sh.mesh.material.color.copy(HC(col));
    if (sh.glow) sh.glow.material.color.copy(HC(col));
    sh.mesh.visible = true; sh.mesh.position.set(sh.x, sh.y, sh.z);
    sfx('enemy_shot', 0.16);
  }
  function enemyFire(en, diff) {
    if (en.type === 'scout') {
      spawnEnemyShot(en, diff, -0.07, 0.75, 0.85, 0x7fe8ff);
      spawnEnemyShot(en, diff, 0.07, 0.75, 0.85, 0x7fe8ff);
    } else if (en.type === 'heavy') {
      spawnEnemyShot(en, diff, -0.17, 1.25, 1.15, 0xffa23a);
      spawnEnemyShot(en, diff, 0, 1.25, 1.15, 0xffa23a);
      spawnEnemyShot(en, diff, 0.17, 1.25, 1.15, 0xffa23a);
    } else spawnEnemyShot(en, diff, 0, 1, 1, 0xff6a4a);
  }
  function killEnemy(en) {
    if (!en.alive) return;
    en.alive = false; en.deadT = 0; G.kills++;
    burst(en.x, en.y + 3.1, en.z, 0xffd166, 18, 13, 0.75, 0.55, 26);
    burst(en.x, en.y + 3.1, en.z, 0xff5468, 12, 11, 0.65, 0.5, 20);
    spawnRing(en.x, en.y + 0.25, en.z, 0xffd166, 0.9, 6.5, 0.42);
    sfx('enemy_down', 0.62); sfx('clang', 0.2); cam.shake = Math.max(cam.shake, 0.25);
    if (save.ragdoll !== false) {
      var kdx = en.x - P.x, kdz = en.z - P.z, kd = Math.sqrt(kdx * kdx + kdz * kdz) || 1;
      var erv = function (a) { return (Math.random() - 0.5) * a; };
      var imp = 5.4 + Math.random() * 2.2;
      var alx = en.armL ? en.armL.rotation.x : -0.75, arx = en.armR ? en.armR.rotation.x : -1.18;
      var alz = en.armL ? en.armL.rotation.z : -0.18, arz = en.armR ? en.armR.rotation.z : 0.15;
      en.ragdoll = {
        t: 0, dir: -1, ang: 0, angV: -(0.5 + Math.random() * 0.45), tilt: 0, tiltV: erv(1.7),
        drop: 0, dropV: 0, ox: 0, oz: 0,
        vx: (kdx / kd) * imp + P.vx * 0.12 + erv(1.8), vz: (kdz / kd) * imp + P.vz * 0.12 + erv(1.8),
        limbs: {
          legL: { x: 0, vx: erv(5) - 1.1, z: -0.05, vz: erv(2.6), restX: 0.16 + erv(0.2), restZ: -0.26 + erv(0.15) },
          legR: { x: 0, vx: erv(5) + 1.1, z: 0.05, vz: erv(2.6), restX: -0.2 + erv(0.2), restZ: 0.28 + erv(0.15) },
          armL: { x: alx, vx: erv(5.5) - 1.6, z: alz, vz: erv(3.8) - 1.5, restX: 0.55 + erv(0.3), restZ: -1.15 + erv(0.25) },
          armR: { x: arx, vx: erv(5.5) - 1.2, z: arz, vz: erv(3.8) + 1.5, restX: 0.42 + erv(0.3), restZ: 1.1 + erv(0.25) }
        }
      };
    } else { en.ragdoll = null; }
    if (en.hpBar) en.hpBar.visible = false;
    if (en.charge) en.charge.material.opacity = 0;
    dropPickup(en);
    updateHUD();
  }
  // Toplanabilir guclendirmeler: can, hizli ates, kalkan
  var PICKUPS = { heal: { col: 0x4dff9a }, rapid: { col: 0xffc24a }, shield: { col: 0x5ac8ff } };
  function dropPickup(en) {
    var lv = G.lv; if (!lv || !lv.pickups || !lv.pickups.length) return;
    var r = Math.random(), type = null;
    if (P.hp < 60) type = r < 0.62 ? 'heal' : (r < 0.82 ? 'rapid' : 'shield');
    else type = r < 0.28 ? 'heal' : (r < 0.56 ? 'rapid' : (r < 0.78 ? 'shield' : null));
    if (!type) return;
    for (var i = 0; i < lv.pickups.length; i++) {
      var p = lv.pickups[i]; if (p.alive) continue;
      var col = PICKUPS[type].col;
      p.alive = true; p.type = type; p.life = 14; p.t = 0; p.x = en.x; p.y = en.y + 2.0; p.z = en.z;
      p.core.material.color.copy(HC(col)); p.core.material.emissive.copy(HC(col)); p.halo.material.color.copy(HC(col)); p.ring.material.color.copy(HC(col));
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.visible = true;
      return;
    }
  }
  function collectPickup(p) {
    var col = PICKUPS[p.type].col;
    if (p.type === 'heal') P.hp = Math.min(P.maxHp, P.hp + 30);
    else if (p.type === 'rapid') P.rapidT = 8;
    else if (p.type === 'shield') P.shieldT = 6;
    burst(P.x, P.y + 2.7, P.z, col, 12, 10, 0.55, 0.4, 8);
    spawnRing(P.x, P.y + 1.0, P.z, col, 0.7, 3.4, 0.32);
    sfx(p.type === 'heal' ? 'heal' : (p.type === 'rapid' ? 'rapid' : 'shield'), 0.62); updateHUD();
  }
  function clearPickups() {
    var lv = G.lv; if (!lv || !lv.pickups) return;
    for (var i = 0; i < lv.pickups.length; i++) { lv.pickups[i].alive = false; lv.pickups[i].mesh.visible = false; }
  }
  function updatePickups(dt, playing) {
    var lv = G.lv; if (!lv || !lv.pickups) return;
    for (var i = 0; i < lv.pickups.length; i++) {
      var p = lv.pickups[i]; if (!p.alive) continue;
      p.life -= dt; if (p.life <= 0) { p.alive = false; p.mesh.visible = false; continue; }
      p.t += dt;
      p.mesh.position.set(p.x, p.y + Math.sin(p.t * 3.1) * 0.3, p.z);
      p.mesh.rotation.y += dt * 1.9; p.ring.rotation.x += dt * 1.3; p.ring.rotation.y += dt * 0.9;
      p.halo.material.opacity = 0.5 + 0.22 * Math.sin(p.t * 5.1);
      if (playing) {
        var dx = P.x - p.x, dz = P.z - p.z, dy = (P.y + 2.5) - p.y;
        if (dx * dx + dz * dz < 3.3 * 3.3 && Math.abs(dy) < 4.8) { p.alive = false; p.mesh.visible = false; collectPickup(p); }
      }
    }
  }
  function hitBossByBullet(b, point) {
    if (!b || b.dead || b.invuln > 0) return;
    b.hp--; b.invuln = 0.22; b.flash = 0.2; G.hitstop = 0.025;
    burst(point.x, point.y, point.z, b.glowColor, 10, 11, 0.6, 0.35, 20);
    sfx('boss_hit', 0.52); sfx('clang', 0.25);
    if (b.hp <= 0) {
      b.dead = true; b.deadT = 0; b.hp = 0; G.hitstop = 0.11;
      burst(b.x, b.y, b.z, b.glowColor, 34, 20, 1.3, 1.0, 20); burst(b.x, b.y, b.z, 0xffffff, 18, 16, 1.1, 0.9, 30);
      spawnRing(b.x, b.y + 0.5, b.z, 0xffffff, 1.5, 16, 0.65);
      sfx('clang', 0.6); sfx('boss_down', 0.85); cam.shake = 1.2; vib(120); clearOrbs(b); clearBossAttacks(b); openGate();
    }
    updateHUD();
  }
  // silah secenekleri: denge, hizli (seri/dusuk hasar), agir (yavas/yuksek hasar)
  var WEAPONS = {
    standart: { dmg: 1, cd: 0.19, spread: 0, col: 0x9fe8ff, kick: 0.32, w: 0.075, shake: 0.06, rate: 1, vol: 0.55 },
    hizli: { dmg: 0.65, cd: 0.085, spread: 0.035, col: 0xb8ffcf, kick: 0.18, w: 0.05, shake: 0.035, rate: 1.22, vol: 0.46 },
    agir: { dmg: 2.2, cd: 0.48, spread: 0, col: 0xffb347, kick: 0.62, w: 0.125, shake: 0.12, rate: 0.74, vol: 0.66 }
  };
  function curWeapon() { return WEAPONS[save.weapon] || WEAPONS.standart; }
  // isin ile dunya kutulari arasindaki en yakin mesafe (duvar/platform carpmasi)
  function rayWorldDist(ox, oy, oz, dx, dy, dz, maxT) {
    var lv = G.lv; if (!lv) return maxT;
    var best = maxT, i, b, tr, R = lv.room;
    if (R) {
      if (dx > 1e-6) { tr = (R.x1 - ox) / dx; if (tr > 0 && tr < best) best = tr; } else if (dx < -1e-6) { tr = (R.x0 - ox) / dx; if (tr > 0 && tr < best) best = tr; }
      if (dy > 1e-6) { tr = (R.ceil - oy) / dy; if (tr > 0 && tr < best) best = tr; } else if (dy < -1e-6) { tr = (lv.lavaY - oy) / dy; if (tr > 0 && tr < best) best = tr; }
      if (dz > 1e-6) { tr = (R.z1 - oz) / dz; if (tr > 0 && tr < best) best = tr; } else if (dz < -1e-6) { tr = (R.z0 - oz) / dz; if (tr > 0 && tr < best) best = tr; }
    }
    if (!lv.boxes) return best;
    var boxes = lv.boxes;
    for (i = 0; i < boxes.length; i++) {
      b = boxes[i]; if (!b.alive) continue;
      var tmin = 0, tmax = best, a, c, sw;
      if (Math.abs(dx) < 1e-6) { if (ox < b.x0 || ox > b.x1) continue; }
      else { a = (b.x0 - ox) / dx; c = (b.x1 - ox) / dx; if (a > c) { sw = a; a = c; c = sw; } if (a > tmin) tmin = a; if (c < tmax) tmax = c; if (tmin > tmax) continue; }
      if (Math.abs(dy) < 1e-6) { if (oy < b.y0 || oy > b.y1) continue; }
      else { a = (b.y0 - oy) / dy; c = (b.y1 - oy) / dy; if (a > c) { sw = a; a = c; c = sw; } if (a > tmin) tmin = a; if (c < tmax) tmax = c; if (tmin > tmax) continue; }
      if (Math.abs(dz) < 1e-6) { if (oz < b.z0 || oz > b.z1) continue; }
      else { a = (b.z0 - oz) / dz; c = (b.z1 - oz) / dz; if (a > c) { sw = a; a = c; c = sw; } if (a > tmin) tmin = a; if (c < tmax) tmax = c; if (tmin > tmax) continue; }
      if (tmin > 0.01 && tmin < best) best = tmin;
    }
    return best;
  }
  function shoot() {
    if (G.state !== 'playing' || G.mode !== 'savas' || !G.lv || P.shootCd > 0) return;
    var wp = curWeapon();
    P.shootCd = wp.cd * (P.rapidT > 0 ? 0.55 : 1); P.gunKick = 1; P.muzzleT = 0.085; G.shots++;
    var lv = G.lv, i, e, b = (lv.boss && !lv.boss.dead) ? lv.boss : null;
    camera.updateMatrixWorld();
    camera.getWorldDirection(_shDir);
    _shOrigin.set(P.x, P.y + 3.35, P.z);
    var hasAim = false, bestDot = 0.905;
    if (lv.enemies) for (i = 0; i < lv.enemies.length; i++) {
      e = lv.enemies[i]; if (!e.alive) continue;
      _v1.set(e.x, e.y + 2.9, e.z); _v2.copy(_v1).sub(_shOrigin); var dl = _v2.length(); if (dl < 1 || dl > 72) continue; _v2.multiplyScalar(1 / dl);
      var ddot = _v2.dot(_shDir);
      if (ddot > bestDot) { bestDot = ddot; hasAim = true; _shAim.copy(_v1); }
    }
    if (b) {
      _v1.set(b.x, b.y, b.z); _v2.copy(_v1).sub(_shOrigin); var bl = _v2.length();
      if (bl > 1 && bl < 72) { _v2.multiplyScalar(1 / bl); var bdot = _v2.dot(_shDir); if (bdot > bestDot && bdot > 0.93) { bestDot = bdot; hasAim = true; _shAim.copy(_v1); } }
    }
    if (hasAim) _shDir.copy(_shAim).sub(_shOrigin).normalize();
    var ox = _shOrigin.x, oy = _shOrigin.y, oz = _shOrigin.z, dx = _shDir.x, dy = _shDir.y, dz = _shDir.z;
    if (wp.spread) { var spA = (Math.random() - 0.5) * wp.spread * 2, spC = Math.cos(spA), spS = Math.sin(spA), sdx = dx * spC + dz * spS, sdz = -dx * spS + dz * spC; dx = sdx; dz = sdz; }
    var maxT = 72, hitT = maxT, hitEnemy = null, hitBoss = false, tx, ty, tz, t, l2, perp2;
    if (lv.enemies) for (i = 0; i < lv.enemies.length; i++) {
      e = lv.enemies[i]; if (!e.alive) continue;
      tx = e.x - ox; ty = (e.y + 2.9) - oy; tz = e.z - oz; t = tx * dx + ty * dy + tz * dz; if (t <= 0 || t >= hitT) continue;
      l2 = tx * tx + ty * ty + tz * tz; perp2 = l2 - t * t; var er = e.r * 1.15 * (e.mode === 'cover' ? 0.8 : 1); if (perp2 < er * er) { hitT = t; hitEnemy = e; hitBoss = false; }
    }
    if (b) {
      tx = b.x - ox; ty = b.y - oy; tz = b.z - oz; t = tx * dx + ty * dy + tz * dz;
      if (t > 0 && t < hitT) { l2 = tx * tx + ty * ty + tz * tz; perp2 = l2 - t * t; if (perp2 < (b.r + 1.6) * (b.r + 1.6)) { hitT = t; hitEnemy = null; hitBoss = true; } }
    }
    var hitWorld = false, wallT = rayWorldDist(ox, oy, oz, dx, dy, dz, maxT);
    if (wallT < hitT) { hitT = wallT; hitEnemy = null; hitBoss = false; hitWorld = true; }
    _shHit.copy(_shOrigin).addScaledVector(_shDir, hitT);
    var ggun = (G.cam.mode === 'first' && fpGun) ? fpGun : (playerModel && playerModel.gun ? playerModel.gun : null);
    if (ggun) { ggun.updateMatrixWorld(true); ggun.userData.muzzle.getWorldPosition(_shMuzzle); } else _shMuzzle.copy(_shOrigin);
    spawnTracer(_shMuzzle, _shHit, (hitEnemy || hitBoss) ? 0xffe066 : wp.col, wp.w);
    sfx('shoot', wp.vol, wp.rate); cam.fovKick = Math.max(cam.fovKick, wp.kick); cam.shake = Math.max(cam.shake, wp.shake);
    burst(_shMuzzle.x, _shMuzzle.y, _shMuzzle.z, wp.col, 5, 6, 0.35, 0.16, 0);
    if (hitEnemy) {
      hitEnemy.hp -= wp.dmg; hitEnemy.hitT = 0.14;
      burst(_shHit.x, _shHit.y, _shHit.z, 0xffd166, 8, 9, 0.45, 0.28, 18);
      if (hitEnemy.hp <= 0) killEnemy(hitEnemy); else { sfx('clang', 0.25); cam.shake = Math.max(cam.shake, 0.1); updateHUD(); }
    } else if (hitBoss) hitBossByBullet(b, _shHit);
    else {
      burst(_shHit.x, _shHit.y, _shHit.z, wp.col, 3, 4, 0.3, 0.18, 10);
      if (hitWorld) {
        // sekme: ses + kisa sicrayan iz
        synth('ricochet', 0.2);
        burst(_shHit.x, _shHit.y, _shHit.z, 0xffe066, 3, 6, 0.25, 0.16, 14);
        var rbAng = Math.random() * 6.283, rbLen = 2.5 + Math.random() * 2.5;
        spawnTracer(_shHit, { x: _shHit.x + Math.cos(rbAng) * rbLen, y: Math.max(_shHit.y - 1.5, _shHit.y + Math.abs(dy) * 2), z: _shHit.z + Math.sin(rbAng) * rbLen }, 0xffe066, wp.w * 0.5);
      }
    }
  }
  function updatePlayerCombat(dt) {
    if (G.mode !== 'savas') return;
    if (P.shootCd > 0) P.shootCd = Math.max(0, P.shootCd - dt);
    if (P.hurtT > 0) P.hurtT = Math.max(0, P.hurtT - dt);
    if (P.muzzleT > 0) P.muzzleT = Math.max(0, P.muzzleT - dt);
    if (P.rapidT > 0) P.rapidT = Math.max(0, P.rapidT - dt);
    if (P.shieldT > 0) P.shieldT = Math.max(0, P.shieldT - dt);
    if (G.state === 'playing' && (mouseFire || touchFire || keysDown['f'] || gp.fire) && P.shootCd <= 0 && P.dashT <= 0) shoot();
  }
  function updateEnemies(dt, playing) {
    var lv = G.lv; if (!lv || !lv.enemies || !lv.enemies.length) return;
    var diff = clamp((lv.n - 1) / 99, 0, 1), i, e;
    if (G.alarmCool > 0) G.alarmCool = Math.max(0, G.alarmCool - dt);
    for (i = 0; i < lv.enemies.length; i++) {
      e = lv.enemies[i]; e.t += dt;
      if (e.alive) {
        if (e.hitT > 0) e.hitT = Math.max(0, e.hitT - dt);
        var dx = P.x - e.x, dz = P.z - e.z, dist = Math.sqrt(dx * dx + dz * dz) || 1;
        var yaw = Math.atan2(dx, dz), cur = e.mesh.rotation.y, dyaw = yaw - cur; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
        e.mesh.rotation.y = cur + dyaw * (1 - Math.exp(-7 * dt));
        // yapay zeka: oyuncuya gore yandan kusatma (flank) ve dusuk canda siper alma
        e.aiT -= dt;
        if (e.aiT <= 0) {
          if (e.hp <= e.maxHp * 0.55 && Math.random() < 0.55) { e.mode = 'cover'; e.aiT = 2.0 + Math.random() * 2.0; }
          else { e.mode = 'flank'; e.aiT = 1.8 + Math.random() * 2.2; e.flankSide = Math.random() < 0.5 ? -1 : 1; }
        }
        var adx = P.x - e.baseX, adz = P.z - e.baseZ, ad = Math.sqrt(adx * adx + adz * adz) || 1, tgtX, tgtZ;
        if (e.mode === 'cover') { tgtX = e.baseX + (e.x - P.x) / dist * e.amp; tgtZ = e.baseZ + (e.z - P.z) / dist * e.amp; }
        else { tgtX = e.baseX + (-adz / ad) * e.flankSide * e.amp; tgtZ = e.baseZ + (adx / ad) * e.flankSide * e.amp; }
        var mdx = tgtX - e.x, mdz = tgtZ - e.z, md = Math.sqrt(mdx * mdx + mdz * mdz) || 1;
        var eSpd = (e.type === 'scout' ? 4.6 : e.type === 'heavy' ? 2.3 : 3.2) * (e.mode === 'cover' ? 1.5 : 1);
        var eMoving = false;
        if (md > 0.22) { var mStep = Math.min(md, eSpd * dt); e.x += mdx / md * mStep; e.z += mdz / md * mStep; eMoving = true; }
        e.x = clamp(e.x, e.baseX - e.amp, e.baseX + e.amp); e.z = clamp(e.z, e.baseZ - e.amp, e.baseZ + e.amp);
        if (playing) {
          if (!e.spotted && dist < 50) { e.spotted = true; if (!(G.alarmCool > 0)) { G.alarmCool = 0.7; synth('alarm', 0.2); } }
          if (dist < 32 && eMoving) {
            e.stepT -= dt;
            if (e.stepT <= 0) { e.stepT = e.type === 'heavy' ? 0.5 : e.type === 'scout' ? 0.27 : 0.36; synth('step', clamp(0.34 - dist * 0.008, 0.05, 0.3)); }
          }
        }
        var bob = e.type === 'heavy' ? 0.05 : 0.09;
        e.mesh.position.set(e.x, e.y + Math.sin(e.t * 5.2 + e.phase) * bob, e.z);
        var baseS = e.scl || 1;
        e.mesh.scale.setScalar(baseS * (e.hitT > 0 ? 1 + e.hitT * 0.55 : 1));
        e.armL.rotation.x = -0.75 + Math.sin(e.t * 2.4 + e.phase) * 0.08;
        var legAmp = e.type === 'scout' ? 0.28 : e.type === 'heavy' ? 0.1 : 0.16;
        var gait = eMoving ? 1 : 0.25, gFr = eMoving ? 9.5 : 4.2;
        e.legL.rotation.x = Math.sin(e.t * gFr + e.phase) * legAmp * gait; e.legR.rotation.x = -Math.sin(e.t * gFr + e.phase) * legAmp * gait;
        if (e.hpBar) { e.hpBar.lookAt(camera.position); var hpk = clamp(e.hp / e.maxHp, 0, 1); e.hpFill.scale.x = hpk; e.hpFill.position.x = -0.87 * (1 - hpk); e.hpBar.visible = (G.mode === 'savas' && (G.state === 'playing' || G.state === 'dead' || G.state === 'paused')); }
        if (playing && dist < 70 && e.mode !== 'cover') {
          e.shootT -= dt;
          if (e.shootT <= 0) { enemyFire(e, diff); e.shootT = clamp(2.35 - diff * 0.95, 1.05, 2.35) * (0.8 + Math.random() * 0.5) * (e.fireMul || 1); }
        }
        if (e.charge) {
          var cw = (playing && dist < 70 && e.shootT > 0 && e.shootT < 0.55) ? (1 - e.shootT / 0.55) : 0;
          e.charge.material.opacity = cw * 0.85;
        }
      } else if (e.ragdoll) {
        // dusman ragdoll: iki alt adimli yumusak govde devrilmesi, sekme ve gevsek uzuv fiziği
        e.deadT += dt;
        var er = e.ragdoll, edt = dt * 0.5, es, eli;
        var eParts = [['legL', e.legL], ['legR', e.legR], ['armL', e.armL], ['armR', e.armR]];
        for (es = 0; es < 2; es++) {
          er.t += edt;
          // yercekimi momenti: dik dururken en guclu, yere yaklastikca azalir
          var eGrav = 4.2 + 10.5 * Math.max(0.08, Math.cos(er.ang) + 0.18);
          er.angV += er.dir * eGrav * edt;
          er.angV *= Math.exp(-0.55 * edt);
          er.angV = clamp(er.angV, -11, 11);
          er.ang += er.angV * edt;
          var eLim = Math.PI * 0.5;
          if (Math.abs(er.ang) > eLim) {
            er.ang = (er.ang < 0 ? -1 : 1) * eLim;
            if (er.ang * er.angV > 0) er.angV = -er.angV * 0.26;
            if (Math.abs(er.angV) < 0.55) er.angV = 0;
          }
          // yana yatis: yay-sonum, zeminde oturur
          er.tiltV += (-er.tilt * 15 - er.tiltV * 5.2) * edt;
          er.tilt += er.tiltV * edt;
          er.tilt = clamp(er.tilt, -0.55, 0.55);
          // dusme ve sekme
          if (er.drop > 0 || er.dropV > 0) {
            er.dropV += 58 * edt; er.drop -= er.dropV * edt;
            if (er.drop <= 0) { er.drop = 0; if (er.dropV > 1.8) er.dropV = -er.dropV * 0.24; else er.dropV = 0; }
          }
          // yatay kayma + surtunme
          er.ox += er.vx * edt; er.oz += er.vz * edt;
          er.vx *= Math.exp(-4.2 * edt); er.vz *= Math.exp(-4.2 * edt);
          if (Math.abs(er.vx) < 0.04) er.vx = 0; if (Math.abs(er.vz) < 0.04) er.vz = 0;
          // uzuvlar: gecikmeli yay-sonum, yere yatinca oturur
          var eFlat = Math.min(1, Math.abs(er.ang) / eLim);
          for (eli = 0; eli < eParts.length; eli++) {
            var eKey = eParts[eli][0], EL = er.limbs[eKey];
            EL.vx += ((EL.restX - EL.x) * (30 + eFlat * 8) - EL.vx * (4.6 + eFlat * 1.6)) * edt;
            EL.x += EL.vx * edt;
            EL.vz += ((EL.restZ - EL.z) * (22 + eFlat * 6) - EL.vz * (4.2 + eFlat * 1.5)) * edt;
            EL.z += EL.vz * edt;
            EL.vx = clamp(EL.vx, -18, 18); EL.vz = clamp(EL.vz, -14, 14);
            EL.x = clamp(EL.x, -1.85, 1.85); EL.z = clamp(EL.z, -1.55, 1.55);
          }
        }
        for (eli = 0; eli < eParts.length; eli++) {
          var EL2 = er.limbs[eParts[eli][0]], EM2 = eParts[eli][1];
          EM2.rotation.x = EL2.x; EM2.rotation.z = EL2.z;
        }
        // govde yan yatinca kalinlik kadar yukselir, boylece zemine gomulmez
        var eLift = Math.abs(Math.sin(er.ang)) * 0.52;
        e.mesh.position.set(e.x + er.ox, e.y - er.drop + eLift, e.z + er.oz);
        e.mesh.rotation.x = er.ang;
        e.mesh.rotation.z = er.tilt;
        e.mesh.scale.setScalar(e.scl || 1);
        if (e.hpBar) e.hpBar.visible = false;
        if (e.charge) e.charge.material.opacity = 0;
      } else if (e.deadT < 0.7) {
        e.deadT += dt;
        var dk = clamp(1 - e.deadT / 0.55, 0, 1);
        e.mesh.scale.setScalar(Math.max(0.001, dk * (e.scl || 1))); e.mesh.rotation.z += dt * 7; e.mesh.position.y = e.y - (1 - dk) * 1.5;
        if (e.hpBar) e.hpBar.visible = false;
        if (e.charge) e.charge.material.opacity = 0;
        if (e.deadT >= 0.7) e.mesh.visible = false;
      }
    }
    var shots = lv.enemyShots;
    if (shots) for (i = 0; i < shots.length; i++) {
      var s = shots[i]; if (!s.alive) continue;
      s.life -= dt; if (s.life <= 0) { s.alive = false; s.mesh.visible = false; continue; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      s.mesh.position.set(s.x, s.y, s.z); s.mesh.rotation.y += dt * 9; s.mesh.rotation.x += dt * 6;
      if (playing) {
        var pdx = P.x - s.x, pdy = (P.y + 2.7) - s.y, pdz = P.z - s.z, rr = s.rad || 2.1;
        if (pdx * pdx + pdy * pdy + pdz * pdz < rr * rr) { s.alive = false; s.mesh.visible = false; burst(s.x, s.y, s.z, 0xff6a4a, 8, 8, 0.45, 0.3, 18); damagePlayer(s.dmg); continue; }
      }
      if (s.y < lv.lavaY - 1 || s.x < lv.room.x0 || s.x > lv.room.x1 || s.z < lv.room.z0 || s.z > lv.room.z1) { s.alive = false; s.mesh.visible = false; }
    }
  }
  function resetCombat() {
    P.hp = P.maxHp; P.hurtT = 0; P.rapidT = 0; P.shieldT = 0; P.shootCd = 0; P.gunKick = 0; P.muzzleT = 0; P.portalCd = 0;
    G.kills = 0; G.hitMarkerT = 0; G.shots = 0;
    var lv = G.lv; if (!lv) return;
    if (lv.enemies) lv.enemies.forEach(function (e) {
      e.hp = e.maxHp; e.alive = true; e.hitT = 0; e.deadT = 0; e.t = 0; e.shootT = (1.1 + Math.random() * 1.8) * (e.fireMul || 1); e.gunKick = 0; e.ragdoll = null; e.mode = 'flank'; e.aiT = 0.6 + Math.random() * 1.8; e.spotted = false; e.stepT = 0;
      e.mesh.visible = true; e.mesh.scale.setScalar(e.scl || 1); e.mesh.rotation.set(0, 0, 0); e.x = e.baseX; e.z = e.baseZ; e.mesh.position.set(e.x, e.y, e.z);
      if (e.armL) e.armL.rotation.set(-0.75, 0, -0.18); if (e.armR) e.armR.rotation.set(-1.18, 0, 0.15);
      if (e.legL) e.legL.rotation.set(0, 0, 0); if (e.legR) e.legR.rotation.set(0, 0, 0);
      if (e.hpBar) e.hpBar.visible = true;
      if (e.hpFill) { e.hpFill.scale.x = 1; e.hpFill.position.x = 0; }
      if (e.charge) e.charge.material.opacity = 0;
    });
    clearEnemyShots(); clearPickups();
  }

  // ------------------------------------------------------------------ girdi
  var keysDown = {}, joy = { x: 0, y: 0, active: false }, touchJump = false, touchDash = false, mouseFire = false, touchFire = false, lastTouchAt = 0, prevJump = false;
  var gp = { x: 0, y: 0, jump: false, dash: false, fire: false, prevStart: false, prevY: false, connected: false };
  var dragging = false, lastX = 0, lastY = 0, lookId = null, lookX = 0, lookY = 0;
  function isLocked() { return document.pointerLockElement === canvas; }
  function look(dx, dy, mul) {
    var k = 0.0022 * save.sens * (mul || 1);
    cam.yaw -= dx * k;
    var inv = save.invertY ? -1 : 1;
    if (cam.mode === 'first') cam.pitch = clamp(cam.pitch - dy * k * inv, -1.2, 1.2);
    else cam.pitch = clamp(cam.pitch + dy * k * inv, -0.18, 1.2);
  }
  function getMoveVec() {
    var ix = 0, iz = 0;
    if (keysDown['w'] || keysDown['arrowup']) iz += 1;
    if (keysDown['s'] || keysDown['arrowdown']) iz -= 1;
    if (keysDown['d'] || keysDown['arrowright']) ix += 1;
    if (keysDown['a'] || keysDown['arrowleft']) ix -= 1;
    var jx = joy.x * save.joySens, jy = -joy.y * save.joySens;
    if (Math.abs(jx) < 0.14) jx = 0; if (Math.abs(jy) < 0.14) jy = 0;
    ix += jx; iz += jy;
    ix += gp.x; iz += gp.y;
    var len = Math.sqrt(ix * ix + iz * iz);
    if (len > 1) { ix /= len; iz /= len; len = 1; }
    var sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
    var fx = -sy, fz = -cy, rx = cy, rz = -sy;
    return { x: fx * iz + rx * ix, z: fz * iz + rz * ix, len: len, strafe: ix };
  }
  function jumpWanted() { return touchJump || !!keysDown[' '] || !!keysDown['spacebar'] || gp.jump; }
  function dashWanted() { return touchDash || !!keysDown['shift'] || !!keysDown['x'] || !!keysDown['e'] || gp.dash; }
  // gamepad: sol cubuk hareket, sag cubuk bakis, A zipla, B atil, RT ates, Y kamera, Start duraklat
  function pollGamepad(dt) {
    gp.connected = false; gp.x = 0; gp.y = 0; gp.jump = false; gp.dash = false; gp.fire = false;
    if (!navigator.getGamepads) return;
    var gps = navigator.getGamepads(), g = null, i;
    for (i = 0; i < gps.length; i++) if (gps[i] && gps[i].connected) { g = gps[i]; break; }
    var gs = $('gp-state');
    if (gs && gs._gpOn !== !!g) { gs._gpOn = !!g; gs.textContent = g ? 'Gamepad bağlı: sol çubuk hareket, sağ çubuk bakış, A zıpla, B atıl, RT ateş, Y kamera, Start duraklat' : 'Takılıysa otomatik çalışır: sol çubuk hareket, sağ çubuk bakış, A zıpla, B atıl, RT ateş, Y kamera, Start duraklat'; }
    if (!g) { gp.prevStart = false; gp.prevY = false; return; }
    gp.connected = true;
    var dz = 0.2, ax = g.axes[0] || 0, ay = g.axes[1] || 0, rx = g.axes[2] || 0, ry = g.axes[3] || 0;
    gp.x = Math.abs(ax) > dz ? ax : 0; gp.y = Math.abs(ay) > dz ? -ay : 0;
    if (G.state === 'playing' && (Math.abs(rx) > 0.22 || Math.abs(ry) > 0.22)) look(rx * 560 * dt, ry * 360 * dt, 1);
    var btn = function (n) { return !!(g.buttons[n] && (g.buttons[n].pressed || g.buttons[n].value > 0.5)); };
    gp.jump = btn(0); gp.dash = btn(1) || btn(4) || btn(5); gp.fire = btn(6) || btn(7);
    var st = btn(9), yb = btn(3);
    if (st && !gp.prevStart) {
      if (G.state === 'playing') pauseGame(); else if (G.state === 'paused') resumeGame();
      else if (G.state === 'settings') closeSettings(); else if (G.state === 'menu') startLevel(save.lastLevel || 1);
    }
    if (yb && !gp.prevY && G.state === 'playing') toggleCam();
    gp.prevStart = st; gp.prevY = yb;
  }

  // ------------------------------------------------------------------ fizik
  function overlapXZ(b) { return P.x + P.hw > b.x0 && P.x - P.hw < b.x1 && P.z + P.hw > b.z0 && P.z - P.hw < b.z1 && P.y < b.y1 && P.y + P.h > b.y0; }
  function collideAxis(axis) {
    var boxes = G.lv.boxes, n = boxes.length, i, b;
    for (i = 0; i < n; i++) {
      b = boxes[i]; if (!b.alive) continue;
      if (!overlapXZ(b)) continue;
      if (axis === 0) {
        if (P.vx > 0) P.x = b.x0 - P.hw; else if (P.vx < 0) P.x = b.x1 + P.hw;
        P.vx = 0;
      } else if (axis === 2) {
        if (P.vz > 0) P.z = b.z0 - P.hw; else if (P.vz < 0) P.z = b.z1 + P.hw;
        P.vz = 0;
      }
    }
  }
  function collideY() {
    var boxes = G.lv.boxes, n = boxes.length, i, b, guard = 0, again = true;
    P.ground = false; P.standBox = null;
    while (again && guard++ < 6) {
      again = false;
      for (i = 0; i < n; i++) {
        b = boxes[i]; if (!b.alive) continue;
        if (!overlapXZ(b)) continue;
        if (P.vy <= 0) {
          P.y = b.y1;
          if (b.plat && b.plat.type === 'bounce') {
            P.vy = BOUNCE; P.ground = false; P.standBox = null; P.airJumps = 1;
            b.plat.squash = 1; sfx('boing');
            burst(P.x, P.y, P.z, 0x7dfac0, 8, 9, 0.7, 0.35, 30);
            spawnRing(P.x, P.y + 0.12, P.z, 0x7dfac0, 1.0, 4.6, 0.34);
          } else {
            if (P.vy < -22) {
              var hard = P.vy < -32;
              P.squash = hard ? 0.72 : 0.82;
              burst(P.x, P.y + 0.15, P.z, 0xe8effc, hard ? 10 : 5, hard ? 9 : 6, hard ? 0.55 : 0.4, 0.32, 22);
              if (hard) { cam.shake = Math.max(cam.shake, 0.28); sfx('tap', 0.4); spawnRing(P.x, P.y + 0.1, P.z, 0xe8effc, 0.8, 3.8, 0.3); }
            }
            P.vy = 0; P.ground = true; P.standBox = b; P.airJumps = 1;
          }
          again = true;
        } else {
          P.y = b.y0 - P.h; P.vy = 0; again = true;
        }
      }
    }
  }
  function playerTick(dt) {
    var lv = G.lv; if (!lv) return;
    var mv = getMoveVec();
    var jw = jumpWanted(), dsh = dashWanted();
    var jPress = jw && !P.jumpHeld, dPress = dsh && !P.dashHeld;
    P.jumpHeld = jw; P.dashHeld = dsh;
    if (P.dashCd > 0) P.dashCd = Math.max(0, P.dashCd - dt);
    if (P.portalCd > 0) P.portalCd = Math.max(0, P.portalCd - dt);
    // atilma (dash): basili yon varsa o yone, yoksa bakilan yone
    if (dPress && P.dashT <= 0 && P.dashCd <= 0) {
      var ddx, ddz;
      if (mv.len > 0.2) { ddx = mv.x / mv.len; ddz = mv.z / mv.len; } else { ddx = Math.sin(P.face); ddz = Math.cos(P.face); }
      P.dashX = ddx; P.dashZ = ddz; P.dashT = DASH_TIME; P.dashCd = DASH_CD; P.dashCarry = 0; P.face = Math.atan2(ddx, ddz);
      cam.fovKick = 1.25; P.squash = 0.84;
      sfx('dash', 0.82);
      burst(P.x, P.y + 1.8, P.z, 0x8fe9ff, 14, 11, 0.6, 0.34, 3);
      burst(P.x, P.y + 2.7, P.z, 0xffe066, 7, 8, 0.5, 0.28, 2);
      spawnRing(P.x, P.y + 1.2, P.z, 0x8fe9ff, 0.9, 4.8, 0.3);
      spawnRing(P.x, P.y + 0.3, P.z, 0xffe066, 0.5, 3.2, 0.24);
    }
    if (P.dashT > 0) {
      P.dashT -= dt;
      var dk = clamp(P.dashT / DASH_TIME, 0, 1);
      var ds = DASH_SPEED * (0.55 + 0.45 * dk);
      P.vx = P.dashX * ds; P.vz = P.dashZ * ds;
      burst(P.x, P.y + 1.0 + Math.random() * 2.6, P.z, 0x7fe3ff, 2, 2.2, 0.5, 0.26, 0);
      if (P.dashT <= 0) {
        // dash biterken hizi tamamen kesme: bir sure momentumu koru
        P.vx *= DASH_KEEP; P.vz *= DASH_KEEP; P.dashCarry = DASH_CARRY;
      }
    } else {
      var bAtk = (lv.boss && !lv.boss.dead) ? lv.boss : null;
      P.slip = !!(bAtk && bAtk.bi === 1 && attIceAt(bAtk, P.x, P.z));
      P.inDark = !!(bAtk && bAtk.bi === 4 && bAtk.darkIn);
      if (P.dashCarry > 0) P.dashCarry = Math.max(0, P.dashCarry - dt);
      var carrying = P.dashCarry > 0;
      if (mv.len > 0.001) {
        var mSpd = P.inDark ? 0.62 : 1;
        var tx = mv.x * MOVE * mSpd, tz = mv.z * MOVE * mSpd;
        var rate = P.ground ? (P.slip ? 3.4 : (carrying ? 5.2 : 16)) : (carrying ? 3.4 : 7);
        var t = Math.min(1, rate * dt);
        P.vx += (tx - P.vx) * t; P.vz += (tz - P.vz) * t;
      } else {
        var fr = Math.min(1, (P.ground ? (P.slip ? 1.2 : (carrying ? 2.6 : 18)) : (carrying ? 0.9 : 1.6)) * dt);
        P.vx -= P.vx * fr; P.vz -= P.vz * fr;
      }
    }
    // dunya mekanigi: ruzgar itisi (2. dunya)
    if (lv.wind) {
      var wsp = lv.wind.strength * (P.ground ? 1 : 0.55), wdot = P.vx * lv.wind.x + P.vz * lv.wind.z;
      if (wdot < wsp) { P.vx += lv.wind.x * 42 * dt; P.vz += lv.wind.z * 42 * dt; }
    }
    // zipla (basili tutunca zemine degince tekrar ziplar) + havada cifte ziplama
    if (jw) P.jbuf = JBUF; else if (P.jbuf > 0) P.jbuf -= dt;
    if (P.coyote > 0) P.coyote -= dt;
    if (P.jbuf > 0 && (P.ground || P.coyote > 0)) {
      P.vy = JUMP; P.ground = false; P.coyote = 0; P.jbuf = 0; P.squash = 0.78;
      sfx('jump'); burst(P.x, P.y + 0.2, P.z, 0xd6e4ff, 5, 7, 0.5, 0.25, 18);
    } else if (jPress && !P.ground && P.coyote <= 0 && P.airJumps > 0) {
      P.airJumps--; P.vy = AIR_JUMP; P.jbuf = 0; P.squash = 0.8; P.flipT = 0.42;
      sfx('jump2', 0.55); burst(P.x, P.y + 0.6, P.z, 0x9fe8ff, 10, 9, 0.55, 0.3, 6);
      burst(P.x, P.y + 3.2, P.z, 0xffffff, 6, 8, 0.45, 0.3, 4);
      spawnRing(P.x, P.y + 0.35, P.z, 0x9fe8ff, 0.7, 3.9, 0.32);
    }
    var gMult = (P.vy > 0 && !jw) ? 2.3 : 1;
    if (P.dashT > 0) gMult *= 0.16;
    P.vy -= GRAV * (lv.gravMul || 1) * gMult * dt; if (P.vy < -100) P.vy = -100;
    var wasGround = P.ground;

    // boss: kafasina basma
    if (lv.boss && !lv.boss.dead && G.state === 'playing') {
      var bs = lv.boss, topY = bs.y + bs.r;
      var bdx = P.x - bs.x, bdz = P.z - bs.z;
      if (P.vy < 0 && bs.invuln <= 0 && bdx * bdx + bdz * bdz < (bs.r + 1.5) * (bs.r + 1.5) && P.y > topY - 1.8 && P.y < topY + 1.2) {
        bs.hp--; bs.invuln = 0.7; bs.flash = 0.25; P.vy = 37; P.squash = 1; P.ground = false; P.airJumps = 1; P.dashCd = 0;
        sfx('clang', 0.6); sfx('boss_hit', 0.55); vib(40);
        burst(bs.x, topY, bs.z, bs.glowColor, 16, 14, 1.0, 0.6, 35);
        spawnRing(bs.x, topY + 0.2, bs.z, bs.glowColor, 1.2, 8.5, 0.4);
        cam.shake = 0.8; G.hitstop = 0.055;
        if (bs.hp <= 0) {
          bs.dead = true; bs.deadT = 0; bs.hp = 0; G.hitstop = 0.11;
          burst(bs.x, bs.y, bs.z, bs.glowColor, 34, 20, 1.3, 1.0, 20); burst(bs.x, bs.y, bs.z, 0xffffff, 18, 16, 1.1, 0.9, 30);
          spawnRing(bs.x, bs.y + 0.5, bs.z, 0xffffff, 1.5, 16, 0.65);
          sfx('clang', 0.6); sfx('boss_down', 0.85); cam.shake = 1.2; vib(120); clearOrbs(bs); clearBossAttacks(bs); openGate();
        }
        updateHUD();
      }
    }
    // X
    P.x += P.vx * dt; collideAxis(0);
    // Z
    P.z += P.vz * dt; collideAxis(2);
    // Y
    P.y += P.vy * dt; collideY();

    if (!P.ground) { if (wasGround && P.vy <= 0) P.coyote = COYOTE; } else P.coyote = COYOTE;
    if (P.ground && P.standBox && P.standBox.plat && P.standBox.plat.type === 'crumble' && !P.standBox.plat.broken) startCrumble(P.standBox.plat);
    // trambolin pedleri (boss arenasi): ustune basinca firlatir
    if (P.ground && lv.jumpPads && lv.jumpPads.length) {
      for (var ji = 0; ji < lv.jumpPads.length; ji++) {
        var jp = lv.jumpPads[ji], jdx = P.x - jp.x, jdz = P.z - jp.z;
        if (jdx * jdx + jdz * jdz < jp.r * jp.r && Math.abs(P.y - jp.y) < 0.7) {
          P.vy = BOUNCE; P.ground = false; P.squash = 1.05; P.airJumps = 1; P.dashCd = 0; jp.press = 1; sfx('boing');
          burst(jp.x, jp.y + 0.5, jp.z, 0x7dfac0, 10, 11, 0.8, 0.45, 30);
        }
      }
    }

    // dunya mekanigi: yukselis akimi (4. dunya) - sicak hava sutunu yukari kaldirir
    if (lv.updrafts && lv.updrafts.length) {
      for (var ui = 0; ui < lv.updrafts.length; ui++) {
        var ud = lv.updrafts[ui], udx = P.x - ud.x, udz = P.z - ud.z;
        if (udx * udx + udz * udz < ud.r * ud.r && P.y >= ud.y - 0.6 && P.y < ud.y + ud.h) {
          if (P.vy < 12) P.vy = 12; P.ground = false; P.airJumps = 1; P.standBox = null;
          if (G.state === 'playing' && Math.random() < dt * 7) burst(P.x, P.y + 0.4, P.z, 0xffd9a0, 2, 4, 0.4, 0.3, -12);
        }
      }
    }
    // sinir: odada kal (guvenlik)
    var R = lv.room;
    if (P.x < R.x0 + 2) { P.x = R.x0 + 2; P.vx = 0; } if (P.x > R.x1 - 2) { P.x = R.x1 - 2; P.vx = 0; }
    if (P.z < R.z0 + 2) { P.z = R.z0 + 2; P.vz = 0; } if (P.z > R.z1 - 2) { P.z = R.z1 - 2; P.vz = 0; }

    // tehlike / dusme
    if (P.y < lv.lavaY + 2.2) { die('lava'); return; }
    for (var i = 0; i < lv.hazards.length; i++) if (hazardHit(lv.hazards[i])) { die(); return; }
    // anahtarlar
    for (i = 0; i < lv.keys.length; i++) {
      var k = lv.keys[i]; if (k.got) continue;
      var kdx = P.x - k.x, kdz = P.z - k.z, kdy = (P.y + 2.5) - k.y;
      if (kdx * kdx + kdz * kdz < 3.6 * 3.6 && Math.abs(kdy) < 4.2) collectKey(k);
    }
    // kontrol noktalari
    for (i = 0; i < lv.pads.length; i++) {
      var pad = lv.pads[i]; if (pad.active) continue;
      var pdx = P.x - pad.x, pdz = P.z - pad.z;
      if (pdx * pdx + pdz * pdz < 3.6 * 3.6 && Math.abs(P.y - pad.y) < 3) activatePad(pad);
    }
    // dunya mekanigi: isinlanma halkalari (5. dunya) - halkanin icine ziplayinca esine tasir
    if (lv.portals && lv.portals.length && P.portalCd <= 0) {
      for (var pi2 = 0; pi2 < lv.portals.length; pi2++) {
        var pt = lv.portals[pi2], ptx = P.x - pt.x, ptz = P.z - pt.z;
        if (ptx * ptx + ptz * ptz < pt.r * pt.r && P.y > pt.y + 1.0 && Math.abs((P.y + 2.5) - (pt.y + 5.2)) < 2.9) {
          burst(P.x, P.y + 2.6, P.z, pt.col, 14, 10, 0.6, 0.45, 8);
          spawnRing(P.x, P.y + 0.4, P.z, pt.col, 0.8, 5.2, 0.36);
          P.x = pt.tx; P.y = pt.ty + 0.25; P.z = pt.tz; P.vx = 0; P.vz = 0; P.vy = 0; P.ground = true; P.standBox = null; P.portalCd = 1.6;
          sfx('portal', 0.62);
          burst(P.x, P.y + 2.6, P.z, pt.col, 14, 10, 0.6, 0.45, 8);
          spawnRing(P.x, P.y + 0.4, P.z, pt.col, 0.8, 5.2, 0.36);
          cam.tx = P.x; cam.tz = P.z;
          break;
        }
      }
    }
    // kapi
    if (lv.gate && !lv.gate.opening && G.keysGot >= lv.keysTotal && (!lv.boss || lv.boss.dead)) openGate();
    // bayrak: kapi tamamen acilmadan bitis sayilmaz
    var f = lv.flag, fdx = P.x - f.x, fdz = P.z - f.z;
    if (lv.gate && lv.gate.open < 1) { /* kapi kapali */ }
    else if (fdx * fdx + fdz * fdz < 4.2 * 4.2 && Math.abs(P.y - f.y) < 6.5) { completeLevel(); return; }
  }
  function hazardHit(h) {
    if (h.type === 'bar') {
      if (P.y > h.barY + 1.0 || P.y + P.h < h.barY - 1.0) return false;
      var dx = P.x - h.x, dz = P.z - h.z;
      var ddx = Math.cos(h.angle), ddz = -Math.sin(h.angle);
      var along = dx * ddx + dz * ddz, perp = -dx * ddz + dz * ddx;
      return along > -0.8 && along < h.R + 0.8 && Math.abs(perp) < 0.5 + P.hw * 0.65;
    }
    var sdx = P.x - h.x, sdz = P.z - h.z, sdy = (P.y + 2.5) - h.y;
    var rr = h.r + 0.4;
    return sdx * sdx + sdz * sdz < rr * rr && Math.abs(sdy) < h.r + 1.3;
  }
  function startCrumble(pl) {
    pl.broken = true; pl.gone = false; pl.t = 0.55; sfx('glass');
    burst(pl.x, pl.y + 0.3, pl.z, 0xaee9ff, 6, 7, 0.5, 0.3, 30);
  }
  function collectKey(k) {
    k.got = true; k.mesh.visible = false; G.keysGot++;
    sfx('key', 0.72); burst(k.x, k.y, k.z, 0xffd23f, 12, 11, 0.8, 0.5, 25);
    spawnRing(k.x, k.y - 0.5, k.z, 0xffd23f, 0.8, 4.8, 0.36);
    updateHUD();
  }
  function activatePad(pad) {
    pad.active = true;
    pad.disc.material.color.setHex(0x5cf09a); pad.disc.material.emissive.setHex(0x0c4a26); pad.glow.material.color.setHex(0x5cf09a);
    G.respawn = { x: pad.x, y: pad.y + 0.15, z: pad.z };
    sfx('checkpoint', 0.58);
    spawnRing(pad.x, pad.y + 0.18, pad.z, 0x5cf09a, 1.0, 5.5, 0.42);
    var tt = $('cp-toast'); if (tt) { tt.classList.add('show'); clearTimeout(activatePad._t); activatePad._t = setTimeout(function () { tt.classList.remove('show'); }, 1300); }
  }
  function openGate() {
    var g = G.lv.gate; g.opening = true; sfx('gate', 0.68);
    burst(g.x, g.y + 4, g.z, 0x8fe9ff, 14, 10, 0.9, 0.5, 10);
  }
  function die(reason) {
    if (G.state !== 'playing') return;
    var isLava = (reason === 'lava');
    G.state = 'dead'; G.deadT = 0; G.deaths++; P.vx = P.vy = P.vz = 0; G.hitstop = 0.05;
    G.slowT = save.slowmo !== false ? 1.3 : 0; G.photoReplay = false;
    cam.shake = isLava ? 0.55 : 1; vib(70);
    if (isLava) { sfx('death', 0.66); sfx('hurt', 0.38); } else sfx('death', 0.82);
    burst(P.x, P.y + 2.5, P.z, 0xffffff, 16, 14, 0.9, 0.55, 70); burst(P.x, P.y + 2.5, P.z, 0xffd166, 6, 10, 0.7, 0.45, 60);
    var rdir = Math.random() < 0.5 ? 1 : -1;
    var rv = function (a) { return (Math.random() - 0.5) * a; };
    // lavda olum: sert carpma yerine yumusak batis
    if (isLava && save.lavaSink !== false) {
      var lavaY = (G.lv && typeof G.lv.lavaY === 'number') ? G.lv.lavaY : (P.y - 2.2);
      G.ragdollT = 1.5;
      G.ragdoll = {
        t: 0, lava: true, dir: rdir, ang: 0, angV: rdir * 0.22, tilt: rv(0.08), tiltV: rv(0.35),
        drop: 0, dropV: 0, sinkMax: Math.max(1.0, P.y - lavaY + 6.4), sinkSpeed: 8.8,
        ox: 0, oz: 0, vx: rv(1.4), vz: rv(1.4), limbRag: save.ragdoll !== false,
        limbs: {
          legL: { x: 0, vx: rv(1.6), z: 0, vz: rv(1), restX: rdir * 0.18, restZ: -0.07 },
          legR: { x: 0, vx: rv(1.6), z: 0, vz: rv(1), restX: rdir * 0.22, restZ: 0.07 },
          armL: { x: 0, vx: rv(2.4), z: 0, vz: rv(1.4), restX: -rdir * 0.35, restZ: -1.15 },
          armR: { x: 0, vx: rv(2.4), z: 0, vz: rv(1.4), restX: -rdir * 0.35, restZ: 1.15 }
        }
      };
      G.deathPose = JSON.parse(JSON.stringify(G.ragdoll));
      burst(P.x, lavaY + 0.15, P.z, 0xffb347, 14, 8, 0.8, 0.5, 38);
      burst(P.x, lavaY + 0.15, P.z, 0xff5a1f, 10, 6, 0.9, 0.6, 30);
      spawnRing(P.x, lavaY + 0.18, P.z, 0xffb347, 0.9, 4.8, 0.45);
      lavaSplash(P.x, P.z, 1.05, lavaY);
      fadeTo(0.16, 0.25);
      return;
    }
    if (save.ragdoll === false) { G.ragdollT = 0; G.ragdoll = null; G.deathPose = null; fadeTo(0.8, 0.15); return; }
    // zemin yuksekligini bul: havada olurse model gercekten yere duser
    var floorY = P.y, lavaFloor = false;
    if (G.lv) {
      var bestFloor = -1e9;
      var bxs = G.lv.boxes || [];
      for (var bfi = 0; bfi < bxs.length; bfi++) {
        var bfb = bxs[bfi]; if (!bfb.alive) continue;
        if (P.x + 0.9 > bfb.x0 && P.x - 0.9 < bfb.x1 && P.z + 0.9 > bfb.z0 && P.z - 0.9 < bfb.z1 && bfb.y1 <= P.y + 0.2 && bfb.y1 > bestFloor) bestFloor = bfb.y1;
      }
      if (bestFloor > -1e8) floorY = bestFloor;
      else if (typeof G.lv.lavaY === 'number' && G.lv.lavaY < P.y) { floorY = G.lv.lavaY; if (save.lavaSink !== false) lavaFloor = true; }
    }
    G.ragdollT = lavaFloor ? 1.8 : 1.5;
    G.ragdoll = {
      t: 0, lava: false, lavaFloor: lavaFloor, dir: rdir, ang: 0, angV: rdir * 0.45, tilt: rv(0.12), tiltV: rv(0.5),
      drop: Math.max(0, P.y - floorY), dropV: 0,
      ox: 0, oz: 0, vx: rv(3.2), vz: rv(3.2),
      limbs: {
        legL: { x: 0, vx: rv(4), z: 0, vz: rv(2.2), restX: -rdir * (0.86 + rv(0.25)), restZ: -0.18 + rv(0.18) },
        legR: { x: 0, vx: rv(4), z: 0, vz: rv(2.2), restX: -rdir * (0.96 + rv(0.25)), restZ: 0.18 + rv(0.18) },
        armL: { x: 0, vx: rv(5), z: 0, vz: rv(3.2), restX: -rdir * (1.28 + rv(0.3)), restZ: -0.62 + rv(0.25) },
        armR: { x: 0, vx: rv(5), z: 0, vz: rv(3.2), restX: -rdir * (1.28 + rv(0.3)), restZ: 0.62 + rv(0.25) }
      }
    };
    G.deathPose = JSON.parse(JSON.stringify(G.ragdoll));
    fadeTo(0.22, 0.2);
  }
  function respawnPlayer() {
    P.x = G.respawn.x; P.y = G.respawn.y; P.z = G.respawn.z; P.vx = P.vy = P.vz = 0; P.ground = false; P.coyote = 0; P.jbuf = 0; P.standBox = null; P.airJumps = 0; P.dashT = 0; P.dashCd = 0; P.dashCarry = 0; P.jumpHeld = false; P.dashHeld = false; P.hp = P.maxHp; P.hurtT = 0; P.rapidT = 0; P.shieldT = 0; P.shootCd = 0; P.gunKick = 0; P.muzzleT = 0; cam.fovKick = 0; cam.roll = 0;     P.slip = false; P.inDark = false; P.portalCd = 0; G.flashT = 0; G.hitstop = 0; P.runDustT = 0; P.flipT = 0; P.animAir = 0; P.animDash = 0; P.animRise = 0; P.animRun = 0; G.rx = P.x; G.ry = P.y; G.rz = P.z; G.rpX = P.x; G.rpY = P.y; G.rpZ = P.z;
    G.ragdollT = 0; G.ragdoll = null;
    if (playerModel) {
      playerModel.group.rotation.x = 0; playerModel.group.rotation.z = 0;
      playerModel.legL.rotation.x = 0; playerModel.legR.rotation.x = 0;
      playerModel.legL.rotation.z = -0.05; playerModel.legR.rotation.z = 0.05;
      playerModel.armL.rotation.x = 0; playerModel.armR.rotation.x = 0;
      playerModel.armL.rotation.z = -0.14; playerModel.armR.rotation.z = 0.14;
      playerModel.head.rotation.x = 0; playerModel.head.rotation.z = 0;
      playerModel._lean = 0;
    }
    // kirilan platformlari tazele
    if (G.lv) { G.lv.plats.forEach(function (pl) { if (pl.broken) restoreCrumble(pl); }); if (G.lv.boss) { clearOrbs(G.lv.boss); clearBossAttacks(G.lv.boss); } clearEnemyShots(); }
    cam.tx = P.x; cam.ty = P.y + 3; cam.tz = P.z;
    updateHUD();
  }
  function restoreCrumble(pl) {
    pl.broken = false; pl.gone = false; pl.t = 0; pl.box.alive = true; pl.mesh.visible = true;
    pl.mesh.position.set(pl.baseX, pl.baseY, pl.baseZ);
    setCrumbleAlpha(pl, 1);
  }
  function completeLevel() {
    if (G.state !== 'playing') return;
    G.state = 'complete'; G.completeT = 0; G.uiCompleteShown = false;
    sfx('complete', 0.75);
    burst(P.x, P.y + 3, P.z, 0xffd23f, 22, 15, 1.0, 0.9, 40);
    burst(P.x, P.y + 3, P.z, 0xff5a6a, 10, 12, 0.9, 0.9, 40);
    burst(P.x, P.y + 3, P.z, 0x7fe3ff, 10, 12, 0.9, 0.9, 40);
    spawnRing(P.x, P.y + 0.4, P.z, 0xffd23f, 1.0, 9.5, 0.58);
    var rec = { t: Math.round(G.time * 10) / 10, k: G.keysTotal, d: G.deaths };
    // yildiz odulu: 1 tamamlama + 1 tum anahtarlar + 1 hic olmeden bitirme; madalya toplam yildizdan gelir
    var allKeys = (G.keysTotal === 0 || G.keysGot >= G.keysTotal);
    var gotStars = 1 + (allKeys ? 1 : 0) + (G.deaths === 0 ? 1 : 0);
    var lvKey = String(G.level), prevStars2 = save.stars[lvKey] || 0;
    var prevTotal2 = totalStars(), prevMedal2 = medalFor(prevTotal2);
    G.levelStars = Math.max(prevStars2, gotStars);
    G.newStars = G.levelStars > prevStars2;
    if (G.newStars) save.stars[lvKey] = G.levelStars;
    G.totalStars = totalStars();
    var newMedal2 = medalFor(G.totalStars);
    G.medalName = newMedal2.name;
    G.newMedal = newMedal2.id !== prevMedal2.id ? newMedal2 : null;
    if (G.newMedal) sfx('medal', 0.85); else if (G.newStars) sfx('medal', 0.45);
    var prev = save.completed[String(G.level)];
    G.newBest = !prev || rec.t < prev.t;
    if (G.newBest) {
      save.completed[String(G.level)] = rec;
      spawnRing(P.x, P.y + 1.1, P.z, 0x7fe3ff, 1.5, 12.0, 0.7);
    }
    save.lastLevel = Math.min(TOTAL_LEVELS, Math.max(save.lastLevel, G.level + 1));
    persist();
  }

  // ------------------------------------------------------------------ dinamik guncelleme + gorseller
  function updateAmbientFx(dt) {
    var lv = G.lv; if (!lv) return;
    var t = G.animT, i;
    if (lv.holidayLights) for (i = 0; i < lv.holidayLights.length; i++) {
      var hl = lv.holidayLights[i], w = 0.5 + 0.5 * Math.sin(t * hl.spd + hl.ph * 3.1), k = 0.45 + 0.55 * w;
      hl.mat.color.setRGB(hl.r * k, hl.g * k, hl.b * k);
      if (hl.glow) hl.glow.material.opacity = hl.baseGlow * (0.55 + 0.45 * w);
    }
    // toz ve kar: dusuk kalitede kapali, orta kalitede iki karede bir guncellenir
    G.fxFlip = !G.fxFlip;
    var fxNow = Q.eff === 'high' || G.fxFlip;
    if (Q.parts && fxNow && lv.dust && lv.dustData) {
      var da = lv.dust.geometry.attributes.position.array;
      for (i = 0; i < lv.dustData.length; i++) { var dd = lv.dustData[i], o = i * 3; da[o] = dd.bx + Math.cos(t * dd.sp + dd.ph) * 0.9; da[o + 1] = dd.by + Math.sin(t * dd.sp * 0.8 + dd.ph) * 1.1; da[o + 2] = dd.bz + Math.sin(t * dd.sp * 0.6 + dd.ph) * 0.9; }
      lv.dust.geometry.attributes.position.needsUpdate = true;
    }
    if (Q.parts && fxNow && lv.snow && lv.snowData && lv.snowBounds) {
      var sa = lv.snow.geometry.attributes.position.array, sb = lv.snowBounds;
      for (i = 0; i < lv.snowData.length; i++) {
        var sd = lv.snowData[i], so = i * 3;
        sa[so + 1] -= sd.sp * dt; sa[so] += Math.sin(t * 0.7 + sd.ph) * sd.dr * dt;
        if (sa[so + 1] < sb.yMin) { sa[so + 1] = sb.yMax; sa[so] = sb.x0 + Math.random() * (sb.x1 - sb.x0); sa[so + 2] = sb.z0 + Math.random() * (sb.z1 - sb.z0); }
      }
      lv.snow.geometry.attributes.position.needsUpdate = true;
    }
    // dunya mekanigi gorselleri: ruzgar parcalari, yukselis halkalari, isinlanma halkalari
    if (lv.wind && lv.windFx && lv.windData && Q.parts) {
      var wp = lv.windFx.geometry.attributes.position.array, wb = lv.room;
      for (i = 0; i < lv.windData.length; i++) {
        var wd0 = lv.windData[i], wo = i * 3, wv0 = wd0.sp * (lv.wind.strength * 0.35 + 0.8);
        wp[wo] += lv.wind.x * wv0 * dt; wp[wo + 2] += lv.wind.z * wv0 * dt;
        wp[wo + 1] += Math.sin(t * 1.4 + wd0.ph) * 0.8 * dt;
        if (wp[wo] < wb.x0 + 2 || wp[wo] > wb.x1 - 2 || wp[wo + 2] < wb.z0 + 2 || wp[wo + 2] > wb.z1 - 2) {
          wp[wo] = wb.x0 + 4 + Math.random() * (wb.x1 - wb.x0 - 8);
          wp[wo + 2] = wb.z0 + 4 + Math.random() * (wb.z1 - wb.z0 - 8);
          wp[wo + 1] = wb.floor + 8 + Math.random() * Math.max(6, wb.ceil - wb.floor - 14);
        }
      }
      lv.windFx.geometry.attributes.position.needsUpdate = true;
    }
    if (lv.updrafts) for (i = 0; i < lv.updrafts.length; i++) {
      var u0 = lv.updrafts[i]; u0.t += dt;
      for (var ur0 = 0; ur0 < u0.rings.length; ur0++) {
        var rg0 = u0.rings[ur0], ph0 = (u0.t * 0.55 + ur0 / u0.rings.length) % 1;
        rg0.position.y = 0.6 + ph0 * (u0.h - 2);
        rg0.scale.setScalar(1 - ph0 * 0.35);
        rg0.material.opacity = 0.6 * (1 - ph0 * 0.75) * (0.75 + 0.25 * Math.sin(t * 3 + u0.t));
      }
    }
    if (lv.portals) for (i = 0; i < lv.portals.length; i++) {
      var p0 = lv.portals[i];
      p0.ring.rotation.y += dt * 1.6;
      p0.ring.rotation.x = Math.sin(t * 1.1 + p0.ph) * 0.22;
      p0.glow.material.opacity = 0.42 + 0.2 * Math.sin(t * 4.2 + p0.ph);
    }
    if (lv.mistData && lv.mistData.length && Q.parts) for (i = 0; i < lv.mistData.length; i++) {
      var md = lv.mistData[i];
      md.s.position.x = md.bx + Math.sin(t * md.sp + md.ph) * 3.2;
      md.s.position.z = md.bz + Math.cos(t * md.sp * 0.8 + md.ph) * 2.2;
      md.s.material.opacity = md.base * (0.82 + 0.18 * Math.sin(t * 0.45 + md.ph));
    }
    if (lv.windowLights) for (i = 0; i < lv.windowLights.length; i++) {
      var wl = lv.windowLights[i], wsp = wl.spd || 1.1;
      var wv = 0.9 + 0.08 * Math.sin(t * wsp + wl.ph) + 0.025 * Math.sin(t * wsp * 2.3 + wl.ph * 2.1);
      if (wl.light) wl.light.intensity = wl.baseI * wv;
      wl.cone.material.opacity = wl.baseOp * (0.78 + 0.22 * wv);
      wl.pool.material.opacity = wl.basePool * (0.78 + 0.22 * wv);
      wl.glow.material.opacity = wl.baseGlow * (0.8 + 0.2 * wv);
    }
    if (lv.lampLights) for (i = 0; i < lv.lampLights.length; i++) {
      var ll = lv.lampLights[i], lw = 0.9 + 0.1 * Math.sin(t * 2.2 + ll.ph);
      if (ll.flick) { var fw = Math.sin(t * 19.3 + ll.ph) * Math.sin(t * 6.7 + ll.ph); lw = fw > 0.55 ? 0.35 : (fw < -0.7 ? 0.62 : 1.0); }
      ll.light.intensity = ll.baseI * lw; ll.cone.material.opacity = ll.baseOp * (0.55 + 0.45 * lw); ll.pool.material.opacity = ll.basePool * (0.55 + 0.45 * lw);
    }
    // perdeler: hafif esinti + ruzgar/guclu hava bolumlerinde biraz daha belirgin salinim (tum kalitelerde iki karede bir)
    if (G.fxFlip && lv.curtains && lv.curtains.length) {
      var ctWind = (lv.moodKey === 'storm' ? 1.25 : 1) * (lv.wind ? 1 + lv.wind.strength * 0.09 : 1);
      for (i = 0; i < lv.curtains.length; i++) {
        var ct = lv.curtains[i];
        var ctSway = (Math.sin(t * ct.sp + ct.ph) * 0.72 + Math.sin(t * ct.sp * 2.17 + ct.ph * 1.7) * 0.28) * ct.amp * ctWind;
        ct.g.rotation.x = ctSway * 0.8;
        ct.g.rotation.z = ctSway * 0.5 * ct.side;
      }
    }
    // pencerelerden iceri akan yagmur / kar / toz zerreleri (tum kalitelerde gorunur; orta/dusukte iki karede bir guncellenir)
    if (lv.windowFlow) {
      var wf = lv.windowFlow;
      wf.acc += dt;
      if (fxNow) {
        var wdt = wf.acc; wf.acc = 0;
        var wa = wf.points.geometry.attributes.position.array, wd = wf.data, wIsRain = wf.type === 'rain', wIsSnow = wf.type === 'snow';
        for (i = 0; i < wf.count; i++) {
          var wp0 = wd[i];
          wp0.p += wp0.sp * wdt / wp0.len;
          if (wp0.p >= 1) wp0.p -= Math.floor(wp0.p);
          var wpp = wp0.p, wsw = 0;
          if (!wIsRain) wsw = Math.sin(t * wp0.sw + wp0.ph) * (wIsSnow ? 0.55 : 0.36) * Math.min(1, wpp * 4.5);
          wa[i * 3] = wp0.sx + wp0.dx * wpp + wp0.px * wsw;
          wa[i * 3 + 1] = wp0.sy + wp0.dy * wpp + (wIsSnow ? Math.sin(t * wp0.sw * 0.72 + wp0.ph * 1.3) * 0.24 : 0);
          wa[i * 3 + 2] = wp0.sz + wp0.dz * wpp + wp0.pz * wsw;
        }
        wf.points.geometry.attributes.position.needsUpdate = true;
      }
    }
  }
  function updateDynamics(dt) {
    var lv = G.lv; if (!lv) return;
    G.animT += dt;
    var t = G.animT, i;
    updateAmbientFx(dt);
    if (lv.enemies && lv.enemies.length) updateEnemies(dt, G.state === 'playing');
    if (lv.pickups && lv.pickups.length) updatePickups(dt, G.state === 'playing');
    for (i = 0; i < lv.plats.length; i++) {
      var pl = lv.plats[i];
      if (pl.mv) {
        var m = pl.mv, nx = pl.baseX, ny = pl.baseY, nz = pl.baseZ;
        var off = Math.sin(t * m.w + m.ph) * m.amp;
        if (m.axis === 'x') nx += off; else nz += off;
        var dx = nx - pl.x, dz = nz - pl.z;
        pl.x = nx; pl.z = nz;
        pl.box.x0 += dx; pl.box.x1 += dx; pl.box.z0 += dz; pl.box.z1 += dz;
        pl.mesh.position.set(nx, ny, nz);
        if (G.state === 'playing' && P.standBox === pl.box) { P.x += dx; P.z += dz; }
      }
      if (pl.type === 'crumble' && pl.broken) {
        pl.t -= dt;
        if (!pl.gone) {
          // catlama: 0.55 sn sallan, sonra kiril
          var k = clamp(pl.t / 0.55, 0, 1);
          pl.mesh.position.x = pl.baseX + Math.sin(t * 68) * 0.14 * (1 - k);
          pl.mesh.position.z = pl.baseZ + Math.cos(t * 61) * 0.14 * (1 - k);
          pl.mesh.position.y = pl.baseY - (1 - k) * 0.45;
          setCrumbleAlpha(pl, 0.45 + 0.55 * k);
          if (pl.t <= 0) {
            pl.gone = true; pl.t = 1.7; pl.box.alive = false; pl.mesh.visible = false;
            burst(pl.x, pl.y + 0.3, pl.z, 0xaee9ff, 14, 10, 0.8, 0.5, 45);
            sfx('glass', 0.7);
          }
        } else if (pl.t <= 0) {
          restoreCrumble(pl);
        }
      }
      if (pl.squash > 0) {
        pl.squash = Math.max(0, pl.squash - dt * 4);
        var sq = 1 - Math.sin(pl.squash * Math.PI) * 0.45;
        var pd = pl.mesh.userData.pad;
        if (pd) { pd.scale.y = sq; pd.position.y = (pd.userData.baseY === undefined ? -0.25 : pd.userData.baseY) - (1 - sq) * (pl.type === 'bounce' ? 0.18 : 0.5); }
      }
    }
    for (i = 0; i < lv.hazards.length; i++) {
      var h = lv.hazards[i];
      if (h.type === 'bar') { h.angle += h.speed * dt; h.mesh.rotation.y = h.angle; }
      else {
        h.angle += 6 * dt; h.mesh.rotation.z = h.angle;
        var o = Math.sin(t * h.w + h.ph) * h.amp;
        h.x = h.bx + (h.axis === 'x' ? o : 0); h.z = h.bz + (h.axis === 'z' ? o : 0);
        h.mesh.position.set(h.x, h.y, h.z);
      }
    }
    for (i = 0; i < lv.keys.length; i++) {
      var key = lv.keys[i]; if (key.got) continue;
      key.mesh.position.y = key.y + Math.sin(t * 2.6 + key.phase) * 0.5;
      key.mesh.rotation.y = t * 2.2 + key.phase;
      if (Math.random() < dt * 2.2) burst(key.x + (Math.random() - 0.5) * 1.4, key.mesh.position.y, key.z + (Math.random() - 0.5) * 1.4, 0xffe27a, 1, 2.0, 0.25, 0.35, -4);
    }
    if (lv.gate && lv.gate.opening && lv.gate.open < 1) {
      lv.gate.open = Math.min(1, lv.gate.open + dt * 1.6);
      var e = lv.gate.open * lv.gate.open * (3 - 2 * lv.gate.open);
      lv.gate.door.position.y = e * 9.2;
      if (lv.gate.open >= 1) { lv.gate.box.alive = false; }
    }
    if (lv.flag) {
      lv.flag.cloth.rotation.y = Math.sin(t * 3.2) * 0.35;
      lv.flag.cloth.scale.x = 0.92 + Math.sin(t * 5.1) * 0.08;
    }
    for (i = 0; i < lv.pads.length; i++) {
      var pad = lv.pads[i];
      pad.mesh.rotation.y = t * 1.2;
      pad.glow.material.opacity = 0.32 + Math.sin(t * 3 + i) * 0.12;
    }
    if (lv.lavaMesh) lv.lavaMesh.material.opacity = 0.1 + Math.sin(t * 2.2) * 0.05;
    lavaTexture.offset.x = t * 0.012; lavaTexture.offset.y = t * 0.008;
    // trambolin pedleri
    if (lv.jumpPads) for (i = 0; i < lv.jumpPads.length; i++) {
      var jp = lv.jumpPads[i];
      if (jp.press > 0) {
        jp.press = Math.max(0, jp.press - dt * 4.5);
        var js = 1 - Math.sin(jp.press * Math.PI) * 0.4;
        jp.mesh.userData.mat.scale.y = Math.max(0.22, js);
        jp.mesh.userData.mat.position.y = jp.mesh.userData.matBaseY - (1 - js) * 0.16;
      }
    }
    // boss
    var b = lv.boss;
    if (b) {
      b.t += dt;
      if (b.invuln > 0) b.invuln -= dt;
      if (!b.dead) {
        b.x = b.cx + Math.sin(b.t * 0.55) * b.amp;
        b.y = b.baseY + Math.sin(b.t * 1.7) * 0.42;
        b.z = b.cz + Math.sin(b.t * 0.33) * 2;
        b.mesh.position.set(b.x, b.y, b.z);
        b.mesh.rotation.y = Math.sin(b.t * 0.4) * 0.25;
        var ud = b.mesh.userData;
        ud.body.scale.setScalar(1 + Math.sin(b.t * 3.1) * 0.02);
        ud.fists[0].position.y = -0.4 + Math.sin(b.t * 2.2) * 0.45; ud.fists[1].position.y = -0.4 + Math.sin(b.t * 2.2 + 1.6) * 0.45;
        if (ud.rings) for (var ri = 0; ri < ud.rings.length; ri++) { var rg0 = ud.rings[ri]; rg0.rotation.z += dt * (0.9 + ri * 0.6); rg0.rotation.y += dt * (ri ? -0.5 : 0.4); }
        if (ud.shards) for (var si = 0; si < ud.shards.length; si++) { var sh0 = ud.shards[si], sa0 = b.t * 1.3 + sh0.userData.a; sh0.position.set(Math.cos(sa0) * sh0.userData.rad, sh0.userData.y + Math.sin(b.t * 2 + si) * 0.45, Math.sin(sa0) * sh0.userData.rad); sh0.rotation.y += dt * 2.2; }
        if (b.flash > 0) { b.flash -= dt; ud.bodyM.emissive.setHex(0xffffff); ud.bodyM.emissiveIntensity = Math.max(0, b.flash) * 4; } else ud.bodyM.emissiveIntensity = 0;
        b.shootT -= dt;
        if (b.shootT <= 0 && G.state === 'playing') { b.shootT = b.interval; spawnOrb(b); if (b.hp < b.maxHp) spawnOrb(b); sfx('enemy_shot', 0.22); }
        b.spT -= dt;
        if (b.spT <= 0) { if (G.state === 'playing') { b.spT = b.spInterval; bossSpecial(b); } else b.spT = 0.4; }
        updateBossAttacks(b, dt);
        var ep = 0.45 + Math.sin(b.t * 4) * 0.15; ud.glowL.material.opacity = ep; ud.glowR.material.opacity = ep;
      } else if (b.deadT < 1.6) {
        b.deadT += dt;
        var dk = clamp(1 - b.deadT / 0.9, 0, 1);
        b.mesh.scale.setScalar(Math.max(0.001, dk)); b.mesh.rotation.z += dt * 6; b.mesh.position.y -= dt * 5 * (1 - dk);
        if (b.deadT > 1.0) b.mesh.visible = false;
      }
      if (b.orbs) for (var oi = 0; oi < b.orbs.length; oi++) {
        var o = b.orbs[oi]; if (!o.alive) continue;
        o.life -= dt; if (o.life <= 0) { o.alive = false; o.mesh.visible = false; continue; }
        o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
        o.mesh.position.set(o.x, o.y, o.z); o.mesh.rotation.x += dt * 3; o.mesh.rotation.y += dt * 4;
        if (G.state === 'playing' && o.x > -28 && o.x < 28 && o.z > b.cz - 19 && o.z < b.cz + 19) {
          var odx = P.x - o.x, ody = (P.y + 2.4) - o.y, odz = P.z - o.z;
          if (odx * odx + ody * ody + odz * odz < 3.2 * 3.2) { o.alive = false; o.mesh.visible = false; die(); }
        }
      }
    }
  }
  var orbGeo = null;
  function spawnOrb(b) {
    if (!orbGeo) orbGeo = new THREE.SphereGeometry(0.85, 16, 12);
    var o = null;
    for (var i = 0; i < b.orbs.length; i++) if (!b.orbs[i].alive) { o = b.orbs[i]; break; }
    if (!o) {
      if (b.orbs.length >= 14) return;
      var mesh = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: HC(b.glowColor), toneMapped: false }));
      var gl = makeGlow(b.glowColor, 5.5, 0.7); mesh.add(gl);
      G.root.add(mesh);
      o = { mesh: mesh, alive: false, life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
      b.orbs.push(o);
    }
    var sx = P.x - b.x, sy = (P.y + 2.4) - (b.y - 0.4), sz = P.z - (b.z + 1), L = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
    o.alive = true; o.life = 5.5; o.x = b.x; o.y = b.y - 0.4; o.z = b.z + 1;
    o.vx = sx / L * b.speed; o.vy = clamp(sy / L * b.speed, -3, 2.5); o.vz = sz / L * b.speed;
    o.mesh.visible = true; o.mesh.position.set(o.x, o.y, o.z);
  }
  function clearOrbs(b) {
    if (!b || !b.orbs) return;
    for (var i = 0; i < b.orbs.length; i++) { b.orbs[i].alive = false; b.orbs[i].mesh.visible = false; }
  }

  // ------------------------------------------------------------------ boss ozel saldirilari
  var darkVeilEl = null, flashEl = null, hurtVeilEl = null, darkVeilOp = 0;
  var ATT_X = 13.2, ATT_Z0 = -61.6, ATT_Z1 = -39.2;
  function attClampXZ(x, z) { return [clamp(x, -ATT_X, ATT_X), clamp(z, ATT_Z0, ATT_Z1)]; }
  function attGroundMat(color, op, add) {
    var m = new THREE.MeshBasicMaterial({ color: HC(color), transparent: true, opacity: op, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    if (add) m.blending = THREE.AdditiveBlending;
    return m;
  }
  function attRing(group, x, z, r, color, op) {
    var m = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.1, r - 0.28), r, 48), attGroundMat(color, op, true));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.09, z); group.add(m); return m;
  }
  function attDisc(group, x, z, r, color, op) {
    var m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), attGroundMat(color, op, false));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); group.add(m); return m;
  }
  function attNew(b, kind, x, z) {
    var a = { kind: kind, t: 0, x: x, z: z, group: new THREE.Group(), done: false };
    G.root.add(a.group); b.attacks.push(a); return a;
  }
  function attDispose(a) {
    if (!a || a.done) return;
    if (a.group && a.group.parent) a.group.parent.remove(a.group);
    if (a.group) a.group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (mm) { mm.dispose(); }); } });
    a.done = true; a.group = null;
  }
  function clearBossAttacks(b) {
    if (!b || !b.attacks) return;
    for (var i = 0; i < b.attacks.length; i++) attDispose(b.attacks[i]);
    b.attacks.length = 0; b.darkIn = false;
  }
  function attIceAt(b, x, z) {
    if (!b || !b.attacks) return false;
    for (var i = 0; i < b.attacks.length; i++) {
      var a = b.attacks[i];
      if (a.kind === 'ice' && a.t >= a.warn && !a.done) {
        var dx = x - a.x, dz = z - a.z, rr = a.r * 0.96;
        if (dx * dx + dz * dz < rr * rr) return true;
      }
    }
    return false;
  }

  // Tas Golem: yere tas dusurur (uyari halkasi -> dusus -> carparsa olum)
  function spawnRocks(b) {
    var pts = [[P.x, P.z]], k, ang, rad;
    for (k = 0; k < 4; k++) { ang = k * Math.PI / 2 + Math.random() * 0.8; rad = 3.8 + Math.random() * 2.2; pts.push([P.x + Math.cos(ang) * rad, P.z + Math.sin(ang) * rad]); }
    pts.push([-10 + Math.random() * 20, ATT_Z0 + Math.random() * (ATT_Z1 - ATT_Z0)]);
    for (k = 0; k < pts.length; k++) {
      var c = attClampXZ(pts[k][0], pts[k][1]);
      var a = attNew(b, 'rock', c[0], c[1]);
      a.r = 2.3; a.warn = 0.95; a.fall = 0.42; a.rest = 0.9; a.hit = false;
      a.ring = attRing(a.group, a.x, a.z, a.r, 0xffb02e, 0.75);
      var rm = new THREE.MeshStandardMaterial({ color: HC(0x7d7f86), map: TEX.stone, bumpMap: TEX.stone, bumpScale: 0.08, roughness: 0.9, metalness: 0.05 });
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rm); rock.castShadow = true; rock.position.set(a.x, 30, a.z); rock.visible = false;
      a.group.add(rock); a.rock = rock;
    }
  }
  function updateRock(a, dt, playing) {
    if (a.t < a.warn) {
      var pk = a.t / a.warn;
      a.ring.material.opacity = 0.4 + Math.sin(a.t * 18) * 0.25;
      a.ring.scale.setScalar(0.55 + pk * 0.45);
    } else if (a.t < a.warn + a.fall) {
      var f = (a.t - a.warn) / a.fall;
      if (!a.rock.visible) { a.ring.material.opacity = 0.85; a.ring.scale.setScalar(1); a.rock.visible = true; }
      a.rock.position.y = 1 + 30 * (1 - f * f);
      a.rock.rotation.x += dt * 6; a.rock.rotation.z += dt * 4.5;
    } else if (!a.hit) {
      a.hit = true; a.rock.position.y = 1.0;
      burst(a.x, 0.6, a.z, 0xd9c7a3, 14, 12, 0.7, 0.5, 38); burst(a.x, 0.6, a.z, 0xffb02e, 5, 9, 0.55, 0.4, 30);
      cam.shake = Math.max(cam.shake, 0.35); sfx('hit', 0.35);
      if (playing) { var dx = P.x - a.x, dz = P.z - a.z; if (dx * dx + dz * dz < a.r * a.r && P.y < a.r + 0.5) die(); }
    } else {
      var rk = clamp((a.t - a.warn - a.fall) / a.rest, 0, 1);
      a.rock.position.y = 1.0 - rk * rk * 3.4;
      a.rock.rotation.y += dt * 1.5;
      a.ring.material.opacity = Math.max(0, 0.5 * (1 - rk));
      if (rk >= 1) a.done = true;
    }
  }

  // Buz Devi: kaygan buz zemini (ustunde kalinca kayarsin)
  function spawnIce(b) {
    var spec = [[P.x, P.z, 4.6], null, null];
    for (var k = 1; k < 3; k++) {
      var ang = Math.random() * Math.PI * 2, rad = 5.5 + Math.random() * 2.5;
      spec[k] = [P.x + Math.cos(ang) * rad, P.z + Math.sin(ang) * rad, k === 1 ? 4.2 : 3.8];
    }
    for (k = 0; k < 3; k++) {
      var c = attClampXZ(spec[k][0], spec[k][1]);
      var a = attNew(b, 'ice', c[0], c[1]);
      a.r = spec[k][2]; a.warn = 0.9; a.life = 6.5; a.hit = false;
      a.ring = attRing(a.group, a.x, a.z, a.r, 0x9fe8ff, 0.7);
      var gm = new THREE.MeshBasicMaterial({ color: HC(0x9fe4ff), map: crackTex, transparent: true, opacity: 0, depthWrite: false });
      var disc = new THREE.Mesh(new THREE.CircleGeometry(a.r, 40), gm);
      disc.rotation.x = -Math.PI / 2; disc.position.set(a.x, 0.05, a.z); disc.visible = false; a.group.add(disc); a.disc = disc;
      var gm2 = new THREE.MeshBasicMaterial({ color: HC(0xbff0ff), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      var sheen = new THREE.Mesh(new THREE.CircleGeometry(a.r * 0.92, 40), gm2);
      sheen.rotation.x = -Math.PI / 2; sheen.position.set(a.x, 0.075, a.z); sheen.visible = false; a.group.add(sheen); a.sheen = sheen;
    }
  }
  function updateIce(a, dt) {
    if (a.t < a.warn) {
      var pk = a.t / a.warn;
      a.ring.material.opacity = 0.35 + Math.sin(a.t * 16) * 0.22;
      a.ring.scale.setScalar(0.5 + pk * 0.5);
    } else {
      if (!a.disc.visible) { a.disc.visible = true; a.sheen.visible = true; a.ring.material.opacity = 0; sfx('glass', 0.35); burst(a.x, 0.4, a.z, 0xbff0ff, 8, 7, 0.6, 0.4, 22); }
      var at = a.t - a.warn;
      var k = at < 0.25 ? at / 0.25 : (a.life - at < 0.6 ? clamp((a.life - at) / 0.6, 0, 1) : 1);
      a.disc.material.opacity = 0.86 * k;
      a.sheen.material.opacity = (0.16 + Math.sin(a.t * 5) * 0.06) * k;
      if (at >= a.life) a.done = true;
    }
  }

  // Kor Golemi: yerden ates sutunlari
  function spawnFire(b) {
    var pts = [[P.x, P.z]], k;
    for (k = 0; k < 4; k++) { var ang = k * Math.PI / 2 + Math.PI / 4 + Math.random() * 0.5, rad = 4.2 + Math.random() * 1.2; pts.push([P.x + Math.cos(ang) * rad, P.z + Math.sin(ang) * rad]); }
    for (k = 0; k < pts.length; k++) {
      var c = attClampXZ(pts[k][0], pts[k][1]);
      var a = attNew(b, 'fire', c[0], c[1]);
      a.r = 2.15; a.warn = 0.9; a.life = 0.8; a.hit = false;
      a.ring = attRing(a.group, a.x, a.z, a.r, 0xff8a2a, 0.8);
      a.disc = attDisc(a.group, a.x, a.z, a.r * 0.95, 0xff5a12, 0.12); a.disc.material.blending = THREE.AdditiveBlending;
      var pm = new THREE.MeshBasicMaterial({ color: HC(0xff5a10), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      var pil = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.0, 14, 18, 1, true), pm);
      pil.position.set(a.x, 7, a.z); pil.visible = false; a.group.add(pil); a.pil = pil;
      var cm = new THREE.MeshBasicMaterial({ color: HC(0xffe08a), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
      var core = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.0, 14, 14, 1, true), cm);
      core.position.set(a.x, 7, a.z); core.visible = false; a.group.add(core); a.core = core;
      a.glow = makeGlow(0xff9a3a, 9, 0); a.glow.position.set(a.x, 2.5, a.z); a.glow.visible = false; a.group.add(a.glow);
    }
  }
  function updateFire(a, dt, playing) {
    if (a.t < a.warn) {
      var pk = a.t / a.warn;
      a.ring.material.opacity = 0.5 + Math.sin(a.t * 20) * 0.3;
      a.ring.scale.setScalar(0.45 + pk * 0.55);
      a.disc.material.opacity = 0.06 + pk * 0.16;
    } else {
      var at = a.t - a.warn;
      if (!a.pil.visible) {
        a.pil.visible = true; a.core.visible = true; a.glow.visible = true;
        burst(a.x, 1.5, a.z, 0xff8a2a, 16, 13, 0.8, 0.55, 20); burst(a.x, 3, a.z, 0xffd27a, 8, 10, 0.6, 0.5, 10);
        cam.shake = Math.max(cam.shake, 0.45); sfx('hit', 0.35);
      }
      if (at < a.life) {
        var k = clamp(at / 0.16, 0, 1) * clamp((a.life - at) / 0.2, 0, 1);
        a.pil.material.opacity = 0.5 * k; a.core.material.opacity = 0.8 * k;
        a.pil.scale.set(0.85 + Math.sin(at * 40) * 0.08, 1, 0.85 + Math.cos(at * 35) * 0.08);
        a.glow.material.opacity = 0.5 * k;
        a.ring.material.opacity = 0.9 * k; a.disc.material.opacity = 0.35 * k;
        if (playing && !a.hit) {
          var dx = P.x - a.x, dz = P.z - a.z;
          if (dx * dx + dz * dz < a.r * a.r) { a.hit = true; die(); }
        }
      } else a.done = true;
    }
  }

  // Firtina Bekcisi: zincirleme simsek (3 vurus)
  function spawnThunder(b) {
    var a = attNew(b, 'thunder', 0, 0);
    a.warn = 0.62; a.strikeT = 0.28; a.step = 0; a.steps = 3; a.r = 2.5; a.tt = 0; a.tx = P.x; a.tz = P.z; a.hasTarget = false; a.hit = false;
    a.ring = attRing(a.group, 0, 0, a.r, 0x6fe4ff, 0.8); a.ring.visible = false;
    a.bolt = new THREE.Group(); a.bolt.visible = false; a.group.add(a.bolt);
  }
  function thunderTarget(a) {
    var c = attClampXZ(P.x + P.vx * 0.12, P.z + P.vz * 0.12);
    a.tx = c[0]; a.tz = c[1]; a.tt = 0; a.hasTarget = true; a.hit = false;
    a.ring.visible = true; a.ring.position.set(a.tx, 0.09, a.tz); a.ring.scale.setScalar(1);
  }
  function buildBolt(a) {
    while (a.bolt.children.length) { var o = a.bolt.children.pop(); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }
    var segs = 8, segH = 22 / segs, x = a.tx + (Math.random() - 0.5) * 2, z = a.tz + (Math.random() - 0.5) * 2, i;
    for (i = 0; i < segs; i++) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(0.34, segH * 1.15, 0.34), new THREE.MeshBasicMaterial({ color: HC(i % 2 ? 0xbff4ff : 0x6fe4ff), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      var nx = i === segs - 1 ? a.tx : x + (Math.random() - 0.5) * 2.6, nz = i === segs - 1 ? a.tz : z + (Math.random() - 0.5) * 2.6;
      m.position.set((x + nx) / 2, 22 - (i + 0.5) * segH, (z + nz) / 2);
      m.rotation.z = Math.atan2(nx - x, segH); m.rotation.x = -Math.atan2(nz - z, segH);
      a.bolt.add(m); x = nx; z = nz;
    }
    var gl = makeGlow(0x8fe9ff, 12, 0.8); gl.position.set(a.tx, 1.5, a.tz); a.bolt.add(gl);
  }
  function updateThunder(a, dt, playing) {
    if (!a.hasTarget) thunderTarget(a);
    a.tt += dt;
    if (a.tt < a.warn) {
      var pk = a.tt / a.warn;
      a.ring.material.opacity = 0.45 + Math.sin(a.tt * 24) * 0.3;
      a.ring.scale.setScalar(1.3 - pk * 0.3);
      a.bolt.visible = false;
    } else if (a.tt < a.warn + a.strikeT) {
      if (!a.bolt.visible) {
        buildBolt(a); a.bolt.visible = true;
        G.flashT = 0.24; cam.shake = Math.max(cam.shake, 0.5); sfx('hit', 0.45); vib(35);
        burst(a.tx, 1.0, a.tz, 0x9fe8ff, 14, 14, 0.7, 0.5, 26);
        if (playing && !a.hit) { var dx = P.x - a.tx, dz = P.z - a.tz; if (dx * dx + dz * dz < a.r * a.r) { a.hit = true; die(); } }
      }
      a.ring.material.opacity = 0.85; a.ring.scale.setScalar(1);
      a.bolt.visible = !!(Math.floor(a.tt * 60) % 3 !== 1);
    } else {
      a.bolt.visible = false; a.ring.visible = false;
      a.step++;
      if (a.step >= a.steps) a.done = true;
      else { a.hasTarget = false; a.tt = 0; a.ring.visible = true; thunderTarget(a); }
    }
  }

  // Golge Hukumdar: karanlik alan (icinde kalirsan yavasla ve perde kararir; kapaninca olum)
  function spawnDark(b) {
    var c = attClampXZ(P.x, P.z);
    var a = attNew(b, 'dark', c[0], c[1]);
    a.R = 8.5; a.r = 8.5; a.warn = 1.3; a.life = 5.2; a.darkInside = false; a.closed = false;
    a.ring = attRing(a.group, a.x, a.z, a.R, 0xff4fa8, 0.8);
    a.disc = attDisc(a.group, a.x, a.z, a.R, 0x220a3a, 0.26);
    var sm = new THREE.MeshBasicMaterial({ color: HC(0x1a0630), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    a.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), sm); a.dome.position.set(a.x, 0, a.z); a.dome.visible = false; a.dome.scale.set(a.R, a.R * 0.62, a.R); a.group.add(a.dome);
    var wm = new THREE.MeshBasicMaterial({ color: HC(0xff4fa8), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    a.sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), wm); a.sphere.position.set(a.x, 0, a.z); a.sphere.scale.set(a.R, a.R * 0.62, a.R); a.sphere.visible = false; a.group.add(a.sphere);
    a.glow = makeGlow(0xff4fa8, 16, 0); a.glow.position.set(a.x, 3, a.z); a.glow.visible = false; a.group.add(a.glow);
  }
  function updateDark(b, a, dt, playing) {
    a.darkInside = false;
    if (a.t < a.warn) {
      var pk = a.t / a.warn;
      a.ring.material.opacity = 0.45 + Math.sin(a.t * 16) * 0.3;
      a.ring.scale.setScalar(1.35 - pk * 0.35);
      a.disc.material.opacity = 0.12 + pk * 0.24;
      return;
    }
    if (!a.closed) {
      a.closed = true;
      a.ring.material.opacity = 0; a.disc.visible = false;
      a.dome.visible = true; a.sphere.visible = true; a.glow.visible = true;
      cam.shake = Math.max(cam.shake, 0.55); sfx('hit', 0.4); vib(45);
      burst(a.x, 2, a.z, 0xff4fa8, 16, 14, 0.9, 0.6, 12);
      if (playing) {
        var ddx = P.x - a.x, ddz = P.z - a.z;
        if (ddx * ddx + ddz * ddz < a.R * a.R) die();
      }
    }
    var at = a.t - a.warn, rem = a.life - at;
    if (rem <= 0) { a.done = true; return; }
    var mx = P.x - a.x, mz = P.z - a.z, ml = Math.sqrt(mx * mx + mz * mz);
    if (ml > 0.001) { var mv = Math.min(ml, 1.4 * dt); a.x += mx / ml * mv; a.z += mz / ml * mv; }
    a.x = clamp(a.x, -ATT_X, ATT_X); a.z = clamp(a.z, ATT_Z0, ATT_Z1);
    var shrink = clamp(rem / 1.3, 0, 1), kk = clamp(at / 0.25, 0, 1);
    a.r = a.R * shrink;
    a.dome.position.set(a.x, 0, a.z); a.sphere.position.set(a.x, 0, a.z); a.glow.position.set(a.x, 3, a.z);
    a.dome.scale.set(Math.max(0.01, a.r), Math.max(0.01, a.r * 0.62), Math.max(0.01, a.r));
    a.sphere.scale.set(Math.max(0.01, a.r * 1.01), Math.max(0.01, a.r * 0.63), Math.max(0.01, a.r * 1.01));
    a.dome.material.opacity = 0.62 * kk;
    a.sphere.material.opacity = (0.16 + Math.sin(at * 6) * 0.05) * shrink;
    a.glow.material.opacity = 0.5 * shrink; a.glow.scale.set(a.r * 1.9, a.r * 1.9, 1);
    var dx2 = P.x - a.x, dz2 = P.z - a.z, inside = dx2 * dx2 + dz2 * dz2 < a.r * a.r;
    a.darkInside = inside;
    if (playing && inside && shrink <= 0.02) die();
  }

  function bossSpecial(b) {
    if (!b || b.dead) return;
    if (b.bi === 0) spawnRocks(b);
    else if (b.bi === 1) spawnIce(b);
    else if (b.bi === 2) spawnFire(b);
    else if (b.bi === 3) spawnThunder(b);
    else if (b.bi === 4) spawnDark(b);
  }
  function updateBossAttacks(b, dt) {
    var list = b.attacks; if (!list) return;
    var playing = G.state === 'playing', anyDark = false;
    for (var i = list.length - 1; i >= 0; i--) {
      var a = list[i]; a.t += dt;
      if (a.kind === 'rock') updateRock(a, dt, playing);
      else if (a.kind === 'ice') updateIce(a, dt);
      else if (a.kind === 'fire') updateFire(a, dt, playing);
      else if (a.kind === 'thunder') updateThunder(a, dt, playing);
      else if (a.kind === 'dark') { updateDark(b, a, dt, playing); if (a.darkInside && !a.done) anyDark = true; }
      if (a.done) { attDispose(a); list.splice(i, 1); }
    }
    b.darkIn = anyDark;
  }

  function tick(dt) {
    updateDynamics(dt);
    if (G.state !== 'playing') return;
    G.time += dt;
    playerTick(dt);
    updatePlayerCombat(dt);
  }

  // ------------------------------------------------------------------ kamera
  // kameranin hedefe bakarken once hangi duvara/plata carptigini bulur
  function camCollisionDist(lv, ox, oy, oz, dx, dy, dz, want) {
    var t = want, margin = 0.45, R = lv.room;
    if (R) {
      if (dx > 1e-5) t = Math.min(t, (R.x1 - margin - ox) / dx); else if (dx < -1e-5) t = Math.min(t, (R.x0 + margin - ox) / dx);
      if (dz > 1e-5) t = Math.min(t, (R.z1 - margin - oz) / dz); else if (dz < -1e-5) t = Math.min(t, (R.z0 + margin - oz) / dz);
      if (dy > 1e-5) t = Math.min(t, (R.ceil - margin - oy) / dy); else if (dy < -1e-5) t = Math.min(t, (lv.lavaY + 1.2 - oy) / dy);
    }
    var boxes = lv.boxes, pad = 0.4, i, b;
    for (i = 0; i < boxes.length; i++) {
      b = boxes[i]; if (!b.alive) continue;
      var x0 = b.x0 - pad, x1 = b.x1 + pad, y0 = b.y0 - pad, y1 = b.y1 + pad, z0 = b.z0 - pad, z1 = b.z1 + pad;
      if (ox > x0 && ox < x1 && oy > y0 && oy < y1 && oz > z0 && oz < z1) continue;
      var tmin = 0, tmax = t, a, c;
      if (Math.abs(dx) < 1e-6) { if (ox < x0 || ox > x1) continue; }
      else { a = (x0 - ox) / dx; c = (x1 - ox) / dx; if (a > c) { var sw = a; a = c; c = sw; } if (a > tmin) tmin = a; if (c < tmax) tmax = c; if (tmin > tmax) continue; }
      if (Math.abs(dy) < 1e-6) { if (oy < y0 || oy > y1) continue; }
      else { a = (y0 - oy) / dy; c = (y1 - oy) / dy; if (a > c) { var sw2 = a; a = c; c = sw2; } if (a > tmin) tmin = a; if (c < tmax) tmax = c; if (tmin > tmax) continue; }
      if (Math.abs(dz) < 1e-6) { if (oz < z0 || oz > z1) continue; }
      else { a = (z0 - oz) / dz; c = (z1 - oz) / dz; if (a > c) { var sw3 = a; a = c; c = sw3; } if (a > tmin) tmin = a; if (c < tmax) tmax = c; if (tmin > tmax) continue; }
      if (tmin < t) t = tmin;
    }
    return Math.max(0.7, t - 0.2);
  }
  function updateCamera(dt) {
    var now = performance.now();
    if (G.state === 'menu' || G.state === 'levelsUI' || G.state === 'boot' || G.state === 'settings') {
      cam.menuT += dt * 0.09;
      var r = 46, a = cam.menuT + 0.6;
      camera.position.set(Math.cos(a) * r, 19 + Math.sin(cam.menuT * 0.7) * 3.5, Math.sin(a) * r);
      camera.lookAt(0, 5, 0);
      camera.fov = 60; camera.updateProjectionMatrix();
      followLights[0].position.set(10, 16, 8); followLights[1].position.set(-10, 16, -8);
      return;
    }
    if (G.state === 'loading') return;
    var rpC = (G.state === 'playing' || G.state === 'dead' || G.state === 'paused' || G.state === 'photo');
    var px = rpC ? G.rx : P.x, py = (rpC ? G.ry : P.y) + 2.9, pz = rpC ? G.rz : P.z;
    // hedef yumusatma
    var k = 1 - Math.exp(-16 * dt);
    if (G.state === 'playing' || G.state === 'dead' || G.state === 'paused') {
      cam.tx += (px - cam.tx) * k; cam.ty += (py - cam.ty) * k; cam.tz += (pz - cam.tz) * k;
    } else { cam.tx = px; cam.ty = py; cam.tz = pz; }
    var fovWant = save.fov;
    var hSpeed = Math.sqrt(P.vx * P.vx + P.vz * P.vz);
    if (G.state === 'playing') fovWant += clamp((hSpeed - 12) * 0.22, 0, 5.5);
    if (cam.fovKick > 0) { cam.fovKick = Math.max(0, cam.fovKick - dt * 5.5); fovWant += cam.fovKick * 10; }
    if (G.cam.mode === 'first' && G.state !== 'photo') {
      if (fovWant < 80) fovWant = Math.min(95, save.fov + 8);
      camera.position.set(px, py + 1.45, pz);
      var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      camera.lookAt(px - Math.sin(cam.yaw) * cp, py + 1.45 + sp, pz - Math.cos(cam.yaw) * cp);
    } else {
      var aspect = camera.aspect;
      var distWant = cam.dist * (aspect < 0.8 ? 1.25 : 1);
      var cp2 = Math.cos(cam.pitch), sp2 = Math.sin(cam.pitch);
      var dirX = Math.sin(cam.yaw) * cp2, dirY = sp2, dirZ = Math.cos(cam.yaw) * cp2;
      var hitDist = camCollisionDist(G.lv, cam.tx, cam.ty, cam.tz, dirX, dirY, dirZ, distWant);
      if (hitDist < cam.curDist) cam.curDist = hitDist;
      else cam.curDist += (hitDist - cam.curDist) * (1 - Math.exp(-8 * dt));
      camera.position.set(cam.tx + dirX * cam.curDist, cam.ty + dirY * cam.curDist, cam.tz + dirZ * cam.curDist);
      camera.lookAt(cam.tx, cam.ty + 0.6, cam.tz);
    }
    var rollWant = (G.state === 'playing' && save.shake) ? clamp(-getMoveVec().strafe * 0.022, -0.022, 0.022) : 0;
    cam.roll += (rollWant - cam.roll) * (1 - Math.exp(-10 * dt));
    if (Math.abs(cam.roll) > 0.0005) camera.rotation.z += cam.roll;
    if (Math.abs(camera.fov - fovWant) > 0.05) { camera.fov += (fovWant - camera.fov) * (1 - Math.exp(-10 * dt)); camera.updateProjectionMatrix(); }
    // kamera sarsintisi (olum / boss darbesi)
    if (cam.shake > 0) {
      cam.shake = Math.max(0, cam.shake - dt * 3.4);
      if (save.shake && G.state !== 'paused') { var sh = cam.shake * cam.shake * 0.75; camera.position.x += Math.sin(now * 0.07) * sh; camera.position.y += Math.cos(now * 0.091) * sh; }
    }
    // golge isigi ve sicak isiklar oyuncuyu takip etsin
    dirLight.position.set(P.x + 24, P.y + 54, P.z + 20);
    dirLight.target.position.set(P.x, P.y, P.z);
    dirLight.target.updateMatrixWorld();
    followLights[0].position.set(P.x + 9, P.y + 13, P.z + 7);
    followLights[1].position.set(P.x - 10, P.y + 13, P.z - 8);
  }

  function updateVisuals(dt) {
    var t = G.animT;
    if (!darkVeilEl) { darkVeilEl = $('dark-veil'); flashEl = $('flash'); hurtVeilEl = $('hurt-veil'); }
    G.flashT = Math.max(0, G.flashT - dt);
    if (flashEl) flashEl.style.opacity = (Math.min(1, G.flashT / 0.24) * 0.55).toFixed(2);
    var dkWant = (G.lv && G.lv.boss && G.lv.boss.darkIn && G.state !== 'menu' && G.state !== 'levelsUI') ? 0.92 : 0;
    darkVeilOp += (dkWant - darkVeilOp) * (1 - Math.exp(-9 * dt));
    if (darkVeilOp < 0.004) darkVeilOp = 0;
    if (darkVeilEl) darkVeilEl.style.opacity = darkVeilOp.toFixed(2);
    if (hurtVeilEl) hurtVeilEl.style.opacity = (G.mode === 'savas' ? clamp(P.hurtT * 0.9, 0, 0.82) : 0).toFixed(2);
    // oyuncu modeli
    if (playerModel) {
      var show = G.cam.mode === 'third' && (G.state === 'playing' || G.state === 'dead' || G.state === 'paused' || G.state === 'complete' || G.state === 'photo') && !(G.state === 'playing' && cam.curDist < 2.4);
      playerModel.group.visible = show;
      var combatVisible = (G.state === 'playing' || G.state === 'dead' || G.state === 'paused' || G.state === 'complete' || G.state === 'photo');
      if (playerModel.gun) playerModel.gun.visible = show && G.mode === 'savas';
      // ragdoll: govde yer cekimiyle devrilir, kollar ve bacaklar savrulup yere duser
      var ragOn = !!((G.state === 'dead' || G.state === 'photo') && G.ragdollT > 0 && G.ragdoll);
      if (ragOn) {
        G.ragdollT = Math.max(0, G.ragdollT - dt);
        var rg = G.ragdoll;
        rg.t += dt;
        if (rg.lava) {
          // lavda yumusak batis: govde hafif yatar, uzuvlar yuzer gibi gevsek kalir
          rg.drop = Math.min(rg.sinkMax, rg.drop + rg.sinkSpeed * dt * (0.72 + 0.28 * (1 - rg.drop / rg.sinkMax)));
          rg.ang += (rg.dir * 0.34 - rg.ang) * (1 - Math.exp(-2.4 * dt));
          rg.tilt += Math.sin(rg.t * 2.6) * 0.035 * dt;
          rg.ox += rg.vx * dt; rg.oz += rg.vz * dt;
          rg.vx *= Math.exp(-2.6 * dt); rg.vz *= Math.exp(-2.6 * dt);
          if (G.lv && typeof G.lv.lavaY === 'number' && rg.drop < rg.sinkMax * 0.94) {
            if (Math.random() < dt * 19) burst(G.rx + rg.ox + (Math.random() - 0.5) * 1.8, G.lv.lavaY + 0.12, G.rz + rg.oz + (Math.random() - 0.5) * 1.8, 0xffb347, 1, 3.6, 0.55, 0.3, 8);
            rg.fxT = (rg.fxT || 0) + dt; rg.stT = (rg.stT || 0) + dt;
            var bubInt = Q.eff === 'high' ? 0.075 : Q.eff === 'medium' ? 0.12 : 0.18;
            if (rg.fxT >= bubInt) { rg.fxT = 0; spawnLavaBubble(G.rx + rg.ox, G.rz + rg.oz, G.lv.lavaY, 0.95); }
            var stInt = Q.eff === 'high' ? 0.16 : Q.eff === 'medium' ? 0.24 : 0.36;
            if (rg.stT >= stInt) { rg.stT = 0; spawnLavaSteam(G.rx + rg.ox, G.rz + rg.oz, G.lv.lavaY, 0.95); }
          }
          if (rg.limbRag) {
            var lrl = [['legL', playerModel.legL], ['legR', playerModel.legR], ['armL', playerModel.armL], ['armR', playerModel.armR]];
            for (var lli = 0; lli < lrl.length; lli++) {
              var LL = rg.limbs[lrl[lli][0]], LM = lrl[lli][1];
              LL.vx += ((LL.restX - LL.x) * 24 - LL.vx * 4.2) * dt;
              LL.x += LL.vx * dt;
              LL.vz += ((LL.restZ - LL.z) * 20 - LL.vz * 3.8) * dt;
              LL.z += LL.vz * dt;
              LM.rotation.x = LL.x; LM.rotation.z = LL.z;
            }
          }
          playerModel.head.rotation.x = -rg.dir * 0.14;
          playerModel.head.rotation.z = rg.tilt * 0.4;
          playerModel.group.rotation.x = rg.ang + Math.sin(rg.t * 2.3) * 0.05;
          playerModel.group.rotation.z = rg.tilt;
          playerModel.group.position.set(G.rx + rg.ox, G.ry - rg.drop, G.rz + rg.oz);
        } else {
          // govdenin ayaklar etrafinda devrilmesi (yer cekimi momenti + zeminde sekme)
          rg.angV += rg.dir * 13 * dt;
          rg.ang += rg.angV * dt;
          var aLim = Math.PI * 0.5;
          if (rg.ang > aLim) { rg.ang = aLim; if (rg.angV > 0) rg.angV = -rg.angV * 0.24; }
          else if (rg.ang < -aLim) { rg.ang = -aLim; if (rg.angV < 0) rg.angV = -rg.angV * 0.24; }
          if (Math.abs(Math.abs(rg.ang) - aLim) < 0.02 && Math.abs(rg.angV) < 0.35) rg.angV = 0;
          // yana yatis
          rg.tiltV += -rg.tilt * 6 * dt;
          rg.tiltV *= Math.exp(-1.8 * dt);
          rg.tilt += rg.tiltV * dt;
          // zemine dusme: havada olurse model gercekten duser ve hafif seker
          var rHitLava = false;
          if (rg.drop > 0 || rg.dropV > 0) {
            rg.dropV += 58 * dt;
            rg.drop -= rg.dropV * dt;
            if (rg.drop <= 0) {
              rg.drop = 0;
              if (rg.lavaFloor && save.lavaSink !== false && G.lv && typeof G.lv.lavaY === 'number') rHitLava = true;
              else if (rg.dropV > 1.6) rg.dropV = -rg.dropV * 0.22; else rg.dropV = 0;
            }
          }
          if (rHitLava) {
            // dusmanla olup lav uzerine dusen karakter: yuzeye carpar, sonra yumusakca batar
            var hlY = G.lv.lavaY;
            var hitPow = Math.max(0.85, Math.min(1.6, Math.abs(rg.dropV) * 0.055 + 0.55));
            rg.lava = true; rg.lavaFloor = false;
            rg.drop = Math.max(0, G.ry - hlY);
            rg.sinkMax = rg.drop + 6.4;
            rg.sinkSpeed = Math.max(5.2, Math.min(11.5, Math.abs(rg.dropV) * 0.72 + 3.6));
            rg.dropV = 0; rg.angV = 0;
            if (rg.limbRag === undefined) rg.limbRag = save.ragdoll !== false;
            var fl = rg.limbs;
            fl.legL.restX = 0.2; fl.legL.restZ = -0.1;
            fl.legR.restX = -0.14; fl.legR.restZ = 0.1;
            fl.armL.restX = -0.45; fl.armL.restZ = -1.1;
            fl.armR.restX = -0.55; fl.armR.restZ = 1.1;
            G.ragdollT = Math.max(G.ragdollT, 1.1);
            burst(G.rx + rg.ox, hlY + 0.15, G.rz + rg.oz, 0xffb347, 14, 8, 0.8, 0.5, 38);
            burst(G.rx + rg.ox, hlY + 0.15, G.rz + rg.oz, 0xff5a1f, 10, 6, 0.9, 0.6, 30);
            spawnRing(G.rx + rg.ox, hlY + 0.18, G.rz + rg.oz, 0xffb347, 0.9, 4.8, 0.45);
            lavaSplash(G.rx + rg.ox, G.rz + rg.oz, hitPow, hlY);
            sfx('hurt', 0.3);
          }
          // yatay kayma
          rg.ox += rg.vx * dt; rg.oz += rg.vz * dt;
          rg.vx *= Math.exp(-3 * dt); rg.vz *= Math.exp(-3 * dt);
          // uzuvlar: yay-sonum fiziği ile gevsekce yere savrulur
          var rl = [['legL', playerModel.legL], ['legR', playerModel.legR], ['armL', playerModel.armL], ['armR', playerModel.armR]];
          for (var rli = 0; rli < rl.length; rli++) {
            var RL = rg.limbs[rl[rli][0]], RM = rl[rli][1];
            RL.vx += ((RL.restX - RL.x) * 34 - RL.vx * 5.2) * dt;
            RL.x += RL.vx * dt;
            RL.vz += ((RL.restZ - RL.z) * 26 - RL.vz * 4.6) * dt;
            RL.z += RL.vz * dt;
            RM.rotation.x = RL.x; RM.rotation.z = RL.z;
          }
          playerModel.head.rotation.x = -rg.dir * 0.28 * Math.min(1, rg.t / 0.35);
          playerModel.head.rotation.z = rg.tilt * 0.35;
          playerModel.group.rotation.x = rg.ang + rg.angV * 0.012;
          playerModel.group.rotation.z = rg.tilt;
          playerModel.group.position.set(G.rx + rg.ox, G.ry - rg.drop, G.rz + rg.oz);
        }
      }
      if (playerModel.santaHat) playerModel.santaHat.visible = save.theme === 'newyear';
      if (fpGun) fpGun.visible = G.mode === 'savas' && G.cam.mode === 'first' && combatVisible;
      var p = P;
      var speed = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
      if (speed > 1.2) p.face = Math.atan2(p.vx, p.vz);
      var cur = playerModel.group.rotation.y, d = p.face - cur; d = Math.atan2(Math.sin(d), Math.cos(d));
      playerModel.group.rotation.y = cur + d * (1 - Math.exp(-14 * dt));
      var running = p.ground && speed > 1.5 && G.state === 'playing';
      var air = !p.ground && G.state === 'playing';
      var dashing = p.dashT > 0;
      // yumusak gecis katsayilari: giris hizli, cikis yavas
      var tDash = dashing ? 1 : 0;
      p.animDash += (tDash - p.animDash) * (1 - Math.exp(-(tDash > p.animDash ? 24 : 8) * dt));
      var tAir = air ? 1 : 0;
      p.animAir += (tAir - p.animAir) * (1 - Math.exp(-(tAir > p.animAir ? 11 : 14) * dt));
      var tRise = (air && p.vy > 4) ? 1 : 0;
      p.animRise += (tRise - p.animRise) * (1 - Math.exp(-8 * dt));
      var tRun = running ? 1 : 0;
      p.animRun += (tRun - p.animRun) * (1 - Math.exp(-9 * dt));
      var dashK = p.animDash, airK = p.animAir, riseK = p.animRise, runK = p.animRun;
      if (running) p.runPhase += dt * (5.4 + speed * 0.52); else p.runPhase += dt * 1.15;
      var sw = Math.sin(p.runPhase), sw2 = Math.sin(p.runPhase + 0.35);
      var swing = runK * Math.min(1, speed / 20 + 0.2);
      // kosu salinimi
      var tl = sw * 0.95 * swing, tr = -sw * 0.95 * swing;
      var al = -sw2 * 0.9 * swing, ar = sw2 * 0.9 * swing;
      var az = 0.12 + runK * Math.abs(sw) * 0.1;
      // havada: cikarken dizler yukari + kollar yukari, duserken kollar yana acilir
      var aLegL = 0.28 + riseK * 0.52, aLegR = -0.28 - riseK * 0.32;
      var aArm = 1.5 + riseK * 0.9, aArmZ = 0.42 + (1 - riseK) * 0.2;
      tl += (aLegL - tl) * airK; tr += (aLegR - tr) * airK;
      al += (aArm - al) * airK; ar += (aArm - ar) * airK;
      az += (aArmZ - az) * airK;
      // atilma: govde one yatar, kollar geride
      tl += (1.02 - tl) * dashK; tr += (-0.78 - tr) * dashK;
      al += (-1.2 - al) * dashK; ar += (-1.2 - ar) * dashK;
      az += (0.24 - az) * dashK;
      // takla (cift zipla): yumusak baslar/biter, bacaklar toplanir
      var flipAng = 0, flipTuck = 0;
      if (p.flipT > 0) {
        p.flipT = Math.max(0, p.flipT - dt);
        var fp = 1 - p.flipT / 0.42;
        var fEase = fp * fp * (3 - 2 * fp);
        flipAng = fEase * Math.PI * 2;
        flipTuck = Math.sin(fp * Math.PI);
        tl += (1.15 - tl) * flipTuck; tr += (1.0 - tr) * flipTuck;
        al += (0.65 - al) * flipTuck; ar += (0.65 - ar) * flipTuck;
        az += (0.3 - az) * flipTuck;
      }
      // savas modu: sag kol silahi tutar
      if (G.mode === 'savas' && !dashing && flipTuck < 0.2) {
        ar += (-1.36 * (1 - airK * 0.22) - ar) * 0.86;
        az += (0.27 - az) * 0.7;
      }
      var kk = 1 - Math.exp(-20 * dt), kz = 1 - Math.exp(-13 * dt);
      if (!ragOn) {
        playerModel.legL.rotation.x += (tl - playerModel.legL.rotation.x) * kk;
        playerModel.legR.rotation.x += (tr - playerModel.legR.rotation.x) * kk;
        playerModel.armL.rotation.x += (al - playerModel.armL.rotation.x) * kk;
        playerModel.armR.rotation.x += (ar - playerModel.armR.rotation.x) * kk;
        playerModel.armL.rotation.z += (-az - playerModel.armL.rotation.z) * kz;
        playerModel.armR.rotation.z += (az - playerModel.armR.rotation.z) * kz;
      }
      // esneme: zipla/atil/inis yumusak; havada hafif uzama
      p.squash += (1 - p.squash) * (1 - Math.exp(-12 * dt));
      if (!p.ground && G.state === 'playing' && p.squash > 0.93 && p.squash < 1.04) {
        var airSq = p.vy > 6 ? 1.055 : (p.vy < -20 ? 0.955 : 1);
        p.squash += (airSq - p.squash) * (1 - Math.exp(-9 * dt));
      }
      var sq2 = p.squash;
      var breatheAmt = (!running && p.ground) ? Math.sin(G.animT * 3.1) * 0.018 : 0;
      var wide = 1 + (1 - sq2) * 0.42;
      if (!ragOn) playerModel.group.scale.set(wide - breatheAmt * 0.5, sq2 + breatheAmt, wide - breatheAmt * 0.5);
      // cizim konumu: fizik adimlari arasinda yumusak gecis
      var rpOk = (G.state === 'playing' || G.state === 'dead' || G.state === 'paused');
      var vx0 = rpOk ? G.rx : p.x, vy0 = rpOk ? G.ry : p.y, vz0 = rpOk ? G.rz : p.z;
      var bob = runK * Math.abs(sw) * 0.24;
      if (!ragOn) playerModel.group.position.set(vx0, vy0 + bob, vz0);
      // one yatis: kosu + atilma (yumusak)
      var leanWant = dashK * 0.38 + runK * clamp(speed / MOVE, 0, 1) * 0.15;
      var curLean = playerModel._lean || 0;
      curLean += (leanWant - curLean) * (1 - Math.exp(-10 * dt));
      playerModel._lean = curLean;
      if (!ragOn) {
        playerModel.group.rotation.x = curLean + flipAng;
        var swayWant = sw * 0.04 * swing + Math.sin(p.runPhase * 2) * 0.012 * runK;
        playerModel.group.rotation.z += (swayWant - playerModel.group.rotation.z) * (1 - Math.exp(-11 * dt));
        var headTiltX = airK * clamp(-p.vy * 0.006, -0.16, 0.16);
        playerModel.head.rotation.x += (headTiltX - playerModel.head.rotation.x) * kz;
        playerModel.head.rotation.z += ((sw * 0.035 * runK * (1 - airK)) - playerModel.head.rotation.z) * kz;
      }
      // yuz ifadesi + goz kirpma + yilbasi sapi + silah geri tepmesi
      var blink = 1;
      p.blinkT -= dt; if (p.blinkT <= 0) p.blinkT = 2.2 + Math.random() * 2.6;
      if (p.blinkT < 0.12) blink = 0.12;
      for (var ei = 0; ei < playerModel.eyes.length; ei++) playerModel.eyes[ei].scale.y = playerModel.eyeBaseY * blink;
      var bAng = dashK > 0.35 ? 0.34 : (airK > 0.35 ? 0.20 : (runK > 0.35 ? 0.14 : 0.02));
      playerModel.brows[0].rotation.z = 0.08 - bAng; playerModel.brows[1].rotation.z = -0.08 + bAng;
      var mouthS = 1 + dashK * 0.85 + airK * (1 - riseK) * 0.28;
      playerModel.mouth.scale.set(1 + dashK * 0.12, 0.75 * mouthS, 1);
      if (playerModel.santaHat) {
        playerModel.santaHat.visible = save.theme === 'newyear';
        playerModel.santaHat.rotation.z = 0.16 + Math.sin(G.animT * 4.1) * 0.035 + runK * Math.sin(p.runPhase) * 0.045 + dashK * 0.12;
        playerModel.santaHat.rotation.x = -0.05 - airK * 0.12 + Math.sin(G.animT * 3.3) * 0.025;
      }
      if (p.gunKick > 0) p.gunKick = Math.max(0, p.gunKick - dt * 8.5);
      var gk = p.gunKick;
      if (playerModel.gun) {
        playerModel.gun.position.z = 0.5 - gk * 0.16; playerModel.gun.rotation.x = 0.02 - gk * 0.12;
        playerModel.gun.userData.flash.material.opacity = clamp(p.muzzleT / 0.085, 0, 1) * 0.95;
      }
      if (fpGun) {
        fpGun.position.z = -1.02 + gk * 0.1; fpGun.rotation.x = 0.02 + gk * 0.1;
        fpGun.userData.flash.material.opacity = clamp(p.muzzleT / 0.085, 0, 1) * 0.95;
      }
      if (playerModel.scarfTail) {
        var flow = clamp(speed * 0.032, 0, 0.75) + airK * 0.3 + dashK * 0.7 - clamp(p.vy * 0.01, -0.22, 0.22);
        var stx = Math.sin(G.animT * 6.8) * 0.1 + Math.sin(G.animT * 13.1) * 0.04 - flow * 0.55;
        var stz = Math.sin(G.animT * 5.1) * 0.11 + Math.cos(G.animT * 10.7) * 0.035;
        var kr = 1 - Math.exp(-10 * dt);
        playerModel.scarfTail.rotation.x += (stx - playerModel.scarfTail.rotation.x) * kr;
        playerModel.scarfTail.rotation.z += (stz - playerModel.scarfTail.rotation.z) * kr;
      }
      // kosarken hafif ayak tozu
      if (running && speed > 10) {
        p.runDustT -= dt;
        if (p.runDustT <= 0) {
          p.runDustT = 0.13;
          burst(vx0, vy0 + 0.15, vz0, 0xdce6f5, 2, 3.2, 0.34, 0.28, 12);
        }
      } else p.runDustT = 0.06;
    }
    updateAtmosphere(dt);
    updateDropShadow();
    updateCamera(dt);
    updateParticles(dt);
    updateTracers(dt);
    updateLavaFx(dt);
    // HUD suresi ve guclendirme yazisi: saniyede ~12 kez guncellenir
    G.hudT = (G.hudT || 0) + dt;
    if (G.hudT >= 0.08) {
      G.hudT = 0;
      if (hudTimeEl) hudTimeEl.textContent = fmtTime(G.time);
      updateBuffHUD();
    }
    // olum / tamamlanma gecikmeleri
    if (G.state === 'dead') {
      G.deadT += dt;
      if (G.deadT > 1.15 && !(G.ragdoll && G.ragdoll.lava && G.ragdollT > 0.05)) { respawnPlayer(); G.state = 'playing'; fadeTo(0, 0.28); }
    } else if (G.state === 'complete') {
      G.completeT += dt;
      if (G.completeT > 0.6 && !G.uiCompleteShown) showComplete();
    }
  }

  // ------------------------------------------------------------------ arayuz
  function showScreen(id) {
    ['menu', 'levels', 'pause', 'complete', 'ending', 'settings'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    $('hud').classList.toggle('hidden', !(id === null && (G.state === 'playing' || G.state === 'dead' || G.state === 'paused')));
    $('btn-mute').classList.toggle('hidden', !(id === 'menu' || id === 'levels' || id === 'settings' || id === 'pause'));
  }
  function hideScreens() {
    ['menu', 'levels', 'pause', 'complete', 'ending', 'settings'].forEach(function (s) { $(s).classList.add('hidden'); });
    $('hud').classList.remove('hidden');
  }
  function fadeTo(op, dur) { var f = $('fade'); f.style.transitionDuration = (dur || 0.2) + 's'; f.style.opacity = op; }
  function updateBuffHUD() {
    var bEl = $('hud-buff'), bT = $('hud-buff-text');
    if (!bEl || !bT) return;
    var show = G.mode === 'savas' && (G.state === 'playing' || G.state === 'dead') && (P.rapidT > 0 || P.shieldT > 0);
    bEl.style.display = show ? '' : 'none';
    if (!show) return;
    var txt = '';
    if (P.rapidT > 0) txt += 'HIZLI ' + Math.ceil(P.rapidT) + 's';
    if (P.shieldT > 0) txt += (txt ? ' · ' : '') + 'KALKAN ' + Math.ceil(P.shieldT) + 's';
    if (bT.textContent !== txt) bT.textContent = txt;
  }
  function updateHUD() {
    var bl = G.lv && G.lv.bossLevel;
    $('hud-level').textContent = 'BÖLÜM ' + G.level + (bl ? ' · BOSS' : ' · ' + worldOf(G.level).short) + (G.mode === 'savas' ? ' · SAVAŞ' : '');
    $('hud-keys-text').textContent = G.keysGot + '/' + G.keysTotal;
    var showCombat = G.mode === 'savas' && (G.state === 'playing' || G.state === 'dead');
    document.body.classList.toggle('shooter', showCombat);
    var hpEl = $('hud-hp'), kEl = $('hud-kills');
    if (hpEl) { hpEl.style.display = showCombat ? '' : 'none'; var hpk = clamp(P.hp / P.maxHp, 0, 1); var hpt = $('hud-hp-text'); if (hpt) hpt.textContent = Math.ceil(P.hp); var hf = $('hud-hp-fill'); if (hf) hf.style.width = Math.round(hpk * 100) + '%'; }
    if (kEl) { kEl.style.display = showCombat ? '' : 'none'; var kt = $('hud-kills-text'); if (kt) kt.textContent = G.kills + '/' + ((G.lv && G.lv.enemiesTotal) || 0); }
    updateBuffHUD();
    var hintEl = $('hint'); if (hintEl) hintEl.innerHTML = G.mode === 'savas' ? '<b>W A S D</b> hareket &nbsp;·&nbsp; <b>Boşluk</b> zıpla &nbsp;·&nbsp; <b>Shift / X</b> atıl &nbsp;·&nbsp; <b>F / Tık</b> ateş &nbsp;·&nbsp; <b>C</b> kamera &nbsp;·&nbsp; <b>R</b> yeniden' : '<b>W A S D</b> hareket &nbsp;·&nbsp; <b>Boşluk</b> zıpla (havada tekrar: çift) &nbsp;·&nbsp; <b>Shift / X</b> atıl &nbsp;·&nbsp; <b>C</b> kamera &nbsp;·&nbsp; <b>R</b> yeniden';
    var kc = $('hud-keys'); if (kc) { kc.classList.toggle('full', G.keysTotal > 0 && G.keysGot >= G.keysTotal); kc.style.display = bl ? 'none' : ''; }
    var bb = $('boss-bar'), b2 = G.lv && G.lv.boss;
    if (bb) {
      var show = !!(b2 && !b2.dead && (G.state === 'playing' || G.state === 'dead' || G.state === 'paused'));
      bb.classList.toggle('show', show);
      if (show) { $('boss-name').textContent = b2.name + '  ·  ' + Math.max(0, b2.hp) + '/' + b2.maxHp; $('boss-fill').style.width = Math.round(Math.max(0, b2.hp) / b2.maxHp * 100) + '%'; }
    }
    var bt = $('btn-cam-text'); if (bt) bt.textContent = G.cam.mode === 'first' ? '1. ŞAHIS' : '3. ŞAHIS';
    document.body.classList.toggle('fp', G.cam.mode === 'first' && (G.state === 'playing' || G.state === 'dead'));
    $('p-cam').textContent = 'KAMERA: ' + (G.cam.mode === 'first' ? '1. ŞAHIS' : '3. ŞAHIS');
  }
  function updateCamButtons() {
    var opts = document.querySelectorAll('#menu-cam .cam-opt');
    for (var i = 0; i < opts.length; i++) opts[i].classList.toggle('active', opts[i].getAttribute('data-cam') === G.cam.mode);
    updateModeThemeUI();
  }
  function updateModeThemeUI() {
    var mo = document.querySelectorAll('#menu-mode .cam-opt'), i;
    for (i = 0; i < mo.length; i++) mo[i].classList.toggle('active', mo[i].getAttribute('data-mode') === save.mode);
    var th = document.querySelectorAll('#menu-theme .cam-opt');
    for (i = 0; i < th.length; i++) th[i].classList.toggle('active', th[i].getAttribute('data-theme') === save.theme);
  }
  function applyThemeToPlayer() { if (playerModel && playerModel.santaHat) playerModel.santaHat.visible = save.theme === 'newyear'; }
  function rebuildForModeTheme() {
    if (!G.lv) return;
    var wasActive = (G.state === 'playing' || G.state === 'paused' || G.state === 'dead');
    G.mode = save.mode; G.theme = save.theme;
    setMusicTheme(save.theme);
    buildLevel(G.level);
    resetRun();
    if (wasActive) { G.state = 'playing'; hideScreens(); fadeTo(0, 0.2); }
    applyThemeToPlayer(); updateHUD(); updateModeThemeUI();
  }
  function setGameMode(mode) {
    if (mode !== 'parkur' && mode !== 'savas') return;
    save.mode = mode; G.mode = mode; persist(); applyThemeToPlayer();
    if (G.lv) rebuildForModeTheme(); else { updateModeThemeUI(); updateHUD(); }
    syncSettingsUI();
  }
  function setGameTheme(theme) {
    if (theme !== 'classic' && theme !== 'newyear') return;
    save.theme = theme; G.theme = theme; persist(); applyThemeToPlayer();
    setMusicTheme(theme);
    if (G.lv) rebuildForModeTheme(); else { updateModeThemeUI(); updateHUD(); }
    syncSettingsUI();
  }
  function buildLevelGrid() {
    var grid = $('levels-grid'); grid.innerHTML = '';
    var doneN = 0; for (var q = 1; q <= TOTAL_LEVELS; q++) if (save.completed[String(q)]) doneN++;
    var pr = $('levels-progress'); if (pr) pr.style.width = Math.round(doneN / TOTAL_LEVELS * 100) + '%';
    var tsG = totalStars(), mdG = medalFor(tsG);
    var ls = $('levels-sub'); if (ls) ls.textContent = doneN + '/' + TOTAL_LEVELS + ' bölüm tamamlandı · ★ ' + tsG + '/300 yıldız · ' + mdG.name + ' · 5 dünya, her 20 bölümde yeni mekanik.';
    var wlEl = $('levels-worlds');
    if (wlEl) { wlEl.innerHTML = ''; var wcols = ['#9fd3ff', '#7fd8ff', '#c08cff', '#ffa070', '#ffd86a']; WORLDS.forEach(function (w) { var c = document.createElement('span'); c.className = 'world-chip'; c.innerHTML = '<i style="background:' + wcols[w.id - 1] + '"></i><b>D' + w.id + '</b> ' + w.name + ' · ' + w.mechName; wlEl.appendChild(c); }); }
    for (var i = 1; i <= TOTAL_LEVELS; i++) {
      (function (n) {
        var b = document.createElement('button');
        var isB = n % 20 === 0, wd = worldOf(n), stN = save.stars[String(n)] || 0;
        b.className = 'lv-btn w' + wd.id + (save.completed[String(n)] ? ' done' : '') + (n === G.level ? ' current' : '') + (isB ? ' boss' : '');
        b.title = (isB ? 'BOSS: ' + BOSSES[n / 20 - 1].name : wd.name + ' · ' + MOTIF_TR[MOTIFS[(n * 7) % MOTIFS.length]]) + ' · ' + (isB ? 'Boss' : wd.mechName);
        b.innerHTML = '<span>' + n + '</span>' + (isB ? '<i class="boss-mark">☠</i>' : '') + (save.completed[String(n)] ? '<span class="best">' + fmtTime(save.completed[String(n)].t) + '</span>' : '') + (stN > 0 ? '<span class="lv-stars">' + '★★★'.slice(0, stN) + '☆☆☆'.slice(0, 3 - stN) + '</span>' : '');
        b.addEventListener('click', function () { sfx('tap'); startLevel(n); });
        grid.appendChild(b);
      })(i);
    }
  }
  var uiPrev = 'menu';
  function openLevels() {
    sfx('tap'); uiPrev = (G.state === 'paused' || G.state === 'complete') ? 'pause' : 'menu';
    buildLevelGrid(); G.state = 'levelsUI'; showScreen('levels'); $('hud').classList.add('hidden'); $('btn-mute').classList.remove('hidden');
  }
  function closeLevels() {
    sfx('tap');
    if (uiPrev === 'pause' && G.lv) { G.state = 'paused'; showScreen('pause'); $('hud').classList.remove('hidden'); }
    else { showMenu(); }
  }
  function openSettings() {
    sfx('tap'); syncSettingsUI(); G.state = 'settings'; showScreen('settings'); $('hud').classList.add('hidden'); $('btn-mute').classList.remove('hidden');
  }
  function closeSettings() { sfx('tap'); showMenu(); }
  function showMenu() {
    if (document.pointerLockElement) document.exitPointerLock();
    G.state = 'menu'; G.uiCompleteShown = false;
    cam.menuT = 0; showScreen('menu'); $('hud').classList.add('hidden'); $('btn-mute').classList.remove('hidden');
    applyThemeToPlayer(); updateCamButtons(); updateModeThemeUI(); updateHUD(); updateMedalUI();
  }
  function toggleCam(silent) {
    G.cam.mode = G.cam.mode === 'third' ? 'first' : 'third';
    setCamMode(G.cam.mode);
    if (!silent) sfx('tap');
  }
  function setCamMode(mode) {
    G.cam.mode = mode; save.cam = mode; persist();
    cam.pitch = mode === 'first' ? 0 : 0.34;
    updateCamButtons(); updateHUD(); syncSettingsCam();
  }
  function startLevel(n) {
    if (G.state === 'loading') return;
    G.state = 'loading';
    ['menu', 'levels', 'pause', 'complete', 'ending', 'settings'].forEach(function (s) { $(s).classList.add('hidden'); });
    $('hud').classList.add('hidden');
    var msg = $('loading-msg'); msg.classList.remove('gone');
    if (document.pointerLockElement) document.exitPointerLock();
    G.level = n; G.mode = save.mode; G.theme = save.theme;
    setMusicTheme(save.theme);
    buildLevel(n);
    resetRun();
    applyThemeToPlayer();
    save.lastLevel = n; persist();
    G.state = 'playing';
    hideScreens(); fadeTo(1, 0);
    requestAnimationFrame(function () { fadeTo(0, 0.28); });
    msg.classList.add('gone');
    startMusic();
    if (!isTouch) { var lt = $('lock-tip'); lt.classList.add('show'); clearTimeout(startLevel._t); startLevel._t = setTimeout(function () { lt.classList.remove('show'); }, 3400); }
    updateHUD();
  }
  function resetRun() {
    var lv = G.lv; if (!lv) return;
    G.mode = save.mode; G.theme = save.theme;
    G.time = 0; G.deaths = 0; G.keysGot = 0; G.deadT = 0; G.completeT = 0; G.keysTotal = lv.keys.length; G.slowT = 0; G.photoReplay = false; G.deathPose = null;
    G.respawn = { x: lv.spawn.x, y: lv.spawn.y, z: lv.spawn.z };
    lv.keys.forEach(function (k) { k.got = false; k.mesh.visible = true; });
    lv.pads.forEach(function (p) { p.active = false; p.disc.material.color.setHex(0x4ad6ff); p.disc.material.emissive.setHex(0x0c3a52); p.glow.material.color.setHex(0x4ad6ff); });
    lv.plats.forEach(function (pl) { if (pl.broken) restoreCrumble(pl); });
    if (lv.gate) { lv.gate.opening = false; lv.gate.open = 0; lv.gate.door.position.y = 0; lv.gate.box.alive = true; }
    if (lv.boss) { var bs0 = lv.boss; bs0.hp = bs0.maxHp; bs0.dead = false; bs0.deadT = 0; bs0.invuln = 0; bs0.flash = 0; bs0.shootT = 2.4; bs0.spT = 3.8; bs0.darkIn = false; bs0.mesh.visible = true; bs0.mesh.scale.setScalar(1); bs0.mesh.rotation.set(0, 0, 0); clearOrbs(bs0); clearBossAttacks(bs0); }
    cam.shake = 0; G.flashT = 0;
    respawnPlayer();
    resetCombat();
    cam.yaw = lv.spawnYaw; cam.pitch = G.cam.mode === 'first' ? 0 : 0.34; cam.curDist = cam.dist; cam.tx = P.x; cam.ty = P.y + 3; cam.tz = P.z; P.face = lv.spawnFace;
    G.uiCompleteShown = false;
    updateHUD();
  }
  function restartLevel() {
    if (!G.lv || G.state === 'loading' || G.state === 'menu') return;
    if (document.pointerLockElement) document.exitPointerLock();
    resetRun(); G.state = 'playing'; hideScreens(); fadeTo(0, 0.25); sfx('tap');
  }
  function pauseGame() {
    if (G.state !== 'playing') return;
    G.state = 'paused';
    if (document.pointerLockElement) document.exitPointerLock();
    $('pause-sub').textContent = 'Bölüm ' + G.level + (G.mode === 'savas' ? ' · Savaş Modu' : '');
    updateHUD(); showScreen('pause'); $('hud').classList.remove('hidden');
  }
  function resumeGame() {
    if (G.state !== 'paused') return;
    G.state = 'playing'; hideScreens(); sfx('tap');
  }
  // fotograf modu: sahneyi dondurur, kamerayi serbest birakir; olumde ragdoll tekrari
  var photoPrev = null;
  function togglePhoto() {
    if (G.state === 'photo') { exitPhoto(); return; }
    if (G.state !== 'playing' && G.state !== 'paused' && G.state !== 'dead') return;
    photoPrev = G.state; G.state = 'photo';
    if (document.pointerLockElement) document.exitPointerLock();
    ['menu', 'levels', 'pause', 'complete', 'ending', 'settings'].forEach(function (s) { $(s).classList.add('hidden'); });
    document.body.classList.add('photo');
    $('hud').classList.add('hidden');
    var rp = $('photo-replay'); if (rp) rp.style.display = (photoPrev === 'dead' && G.deathPose) ? '' : 'none';
    sfx('tap', 0.35);
  }
  function exitPhoto() {
    if (G.state !== 'photo') return;
    document.body.classList.remove('photo');
    var was = photoPrev; photoPrev = null; G.photoReplay = false;
    if (was === 'dead') { G.state = 'playing'; G.ragdollT = 0; G.ragdoll = null; respawnPlayer(); fadeTo(0, 0.25); }
    else if (was === 'paused') { G.state = 'paused'; showScreen('pause'); $('hud').classList.remove('hidden'); }
    else { G.state = 'playing'; hideScreens(); }
    sfx('tap', 0.35);
  }
  function replayDeath() {
    if (G.state !== 'photo' || photoPrev !== 'dead' || !G.deathPose) return;
    G.ragdoll = JSON.parse(JSON.stringify(G.deathPose));
    G.ragdollT = 1.5; G.deadT = 0; G.photoReplay = true; G.slowT = 1.6;
    sfx('tap', 0.35);
  }
  function nextLevelNumber() {
    if (G.level < TOTAL_LEVELS) return G.level + 1;
    for (var i = 1; i <= TOTAL_LEVELS; i++) if (!save.completed[String(i)]) return i;
    return 1;
  }
  function showComplete() {
    G.uiCompleteShown = true;
    var lv = G.level;
    if (document.pointerLockElement) document.exitPointerLock();
    if (lv >= TOTAL_LEVELS) {
      var done = 0, keysSum = 0, deathsSum = 0;
      for (var i = 1; i <= TOTAL_LEVELS; i++) { var c = save.completed[String(i)]; if (c) { done++; keysSum += c.k || 0; deathsSum += c.d || 0; } }
      $('end-levels').textContent = done + '/' + TOTAL_LEVELS; $('end-keys').textContent = keysSum; $('end-deaths').textContent = deathsSum;
      var tsE = totalStars(), mdE = medalFor(tsE), esE = $('end-stars'), emE = $('end-medal');
      if (esE) esE.textContent = tsE + '/300'; if (emE) emE.textContent = '★ ' + tsE + ' yıldız · ' + mdE.name;
      updateMedalUI();
      hideScreens(); showScreen('ending'); $('hud').classList.add('hidden'); return;
    }
    var isBossLv = lv % 20 === 0;
    $('cp-sub').textContent = 'Bölüm ' + lv + (isBossLv ? ' · ' + BOSSES[lv / 20 - 1].name + ' yenildi!' : '');
    var stS = G.levelStars || save.stars[String(lv)] || 1, srEls = document.querySelectorAll('#cp-stars .star');
    for (var si = 0; si < srEls.length; si++) srEls[si].classList.toggle('on', si < stS);
    var mdEl = $('cp-medal');
    if (mdEl) { mdEl.classList.remove('new'); if (G.newMedal) mdEl.classList.add('new'); mdEl.textContent = G.newMedal ? 'YENİ MADALYA: ' + G.newMedal.name.toLocaleUpperCase('tr-TR') + ' · TOPLAM ' + totalStars() + ' ★' : 'Bu bölüm ' + stS + ' ★ · Toplam ' + totalStars() + ' ★ · ' + medalFor(totalStars()).name; }
    updateMedalUI();
    $('cp-time').textContent = fmtTime(G.time);
    $('cp-keys').textContent = isBossLv ? 'BOSS' : (G.keysTotal > 0 ? (G.keysGot + '/' + G.keysTotal) : '—');
    $('cp-deaths').textContent = G.deaths;
    var ks = $('cp-kills-stat'); if (ks) ks.style.display = G.mode === 'savas' ? '' : 'none';
    var kk = $('cp-kills'); if (kk) kk.textContent = G.kills;
    if (G.mode === 'savas') $('cp-sub').textContent = 'Bölüm ' + lv + ' · Savaş Modu' + (isBossLv ? ' · ' + BOSSES[lv / 20 - 1].name + ' yenildi!' : '');
    $('cp-next').textContent = ((lv + 1) % 20 === 0 ? 'BOSS BÖLÜMÜ →' : 'SONRAKİ BÖLÜM →');
    updateHUD();
    hideScreens(); showScreen('complete'); $('hud').classList.add('hidden');
  }

  // ------------------------------------------------------------------ ayarlar arayuzu
  function syncSettingsCam() { /* kamera ayari menude */ }
  function syncSettingsUI() {
    function segActive(id, attr, val) { var el = $(id); if (!el) return; var bs = el.querySelectorAll('button'); for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('active', bs[i].getAttribute(attr) === String(val)); }
    segActive('set-quality', 'data-q', save.quality);
    segActive('set-invert', 'data-v', save.invertY ? 1 : 0);
    segActive('set-music', 'data-v', save.music ? 1 : 0);
    segActive('set-sfx', 'data-v', save.sfx ? 1 : 0);
    segActive('set-shadows', 'data-v', save.shadows ? 1 : 0);
    segActive('set-bloom', 'data-v', save.bloom ? 1 : 0);
    segActive('set-ragdoll', 'data-v', save.ragdoll ? 1 : 0);
    segActive('set-lavasink', 'data-v', save.lavaSink ? 1 : 0);
    segActive('set-shake', 'data-v', save.shake ? 1 : 0);
    segActive('set-fps', 'data-v', save.fps ? 1 : 0);
    segActive('set-fpslimit', 'data-v', save.fpsLimit);
    segActive('set-colorblind', 'data-v', save.colorblind);
    segActive('set-weapon', 'data-v', save.weapon);
    segActive('set-slowmo', 'data-v', save.slowmo ? 1 : 0);
    segActive('set-vibrate', 'data-v', save.vibrate ? 1 : 0);
    segActive('set-joyside', 'data-v', save.joySide);
    segActive('set-mode', 'data-v', save.mode);
    segActive('set-theme', 'data-v', save.theme);
    updateModeThemeUI();
    $('set-sens').value = save.sens; $('set-sens-v').textContent = Number(save.sens).toFixed(2);
    $('set-joy').value = save.joySens; $('set-joy-v').textContent = Number(save.joySens).toFixed(2);
    $('set-fov').value = save.fov; $('set-fov-v').textContent = String(Math.round(save.fov));
    if ($('set-bright')) { $('set-bright').value = save.bright; $('set-bright-v').textContent = save.bright.toFixed(2); }
    if ($('set-musicvol')) { $('set-musicvol').value = save.musicVol; $('set-musicvol-v').textContent = Math.round(save.musicVol * 100) + '%'; }
    if ($('set-sfxvol')) { $('set-sfxvol').value = save.sfxVol; $('set-sfxvol-v').textContent = Math.round(save.sfxVol * 100) + '%'; }
  }
  // renk korlugu: sanal renk duzeltme filtresi (SVG feColorMatrix) tuvale uygulanir
  var CB_MATS = {
    deutan: [1, 0, 0, 0, 0, 0.2625, 0.7375, 0, 0, 0, -0.49, 0.49, 1, 0, 0, 0, 0, 0, 1, 0],
    tritan: [1, 0, 0, 0, 0, 0.035, 0.965, 0, 0, 0, 0, 0.3969, 0.6031, 0, 0, 0, 0, 0, 1, 0]
  };
  function applyColorblind() {
    var m = CB_MATS[save.colorblind];
    if (!m) { canvas.style.filter = ''; return; }
    var svg = $('ovo-cb-svg');
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.id = 'ovo-cb-svg'; svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
      svg.innerHTML = '<filter id="ovo-cb-filter" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=""></feColorMatrix></filter>';
      document.body.appendChild(svg);
    }
    svg.querySelector('feColorMatrix').setAttribute('values', m.join(' '));
    canvas.style.filter = 'url(#ovo-cb-filter)';
  }
  function applyUIExtras() {
    document.body.classList.toggle('joy-right', save.joySide === 'right');
    applyColorblind();
    var f = $('hud-fps'); if (f) f.style.display = save.fps ? '' : 'none';
    if (G.lv) { applyMood(G.lv.moodKey, G.lv.theme, G.lv.misty); } else renderer.toneMappingExposure = curMood.exp * save.bright;
    updateModeThemeUI();
  }
  function bindSeg(id, fn) {
    var el = $(id); if (!el) return;
    el.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
      fn(b); persist(); syncSettingsUI(); sfx('tap');
    });
  }

  // ------------------------------------------------------------------ girdi olaylari
  canvas.addEventListener('mousedown', function (e) {
    if (Date.now() - lastTouchAt < 900) return;
    if (G.state === 'photo') { dragging = true; lastX = e.clientX; lastY = e.clientY; return; }
    if (G.state !== 'playing') return;
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    if (G.mode === 'savas') { mouseFire = true; shoot(); }
    if (!isLocked()) { try { var pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(function () {}); } catch (err) {} }
    canvas.focus();
  });
  window.addEventListener('mouseup', function () { dragging = false; mouseFire = false; });
  window.addEventListener('mousemove', function (e) {
    if (G.state !== 'playing' && G.state !== 'photo') return;
    if (isLocked()) look(e.movementX || 0, e.movementY || 0, 1);
    else if (dragging) { look(e.clientX - lastX, e.clientY - lastY, 1); lastX = e.clientX; lastY = e.clientY; }
  });
  canvas.addEventListener('wheel', function (e) {
    if (G.state !== 'playing' && G.state !== 'photo') return;
    e.preventDefault();
    cam.dist = clamp(cam.dist + (e.deltaY > 0 ? 1.5 : -1.5), 8, 38);
  }, { passive: false });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('pointerlockchange', function () {
    if (!isLocked() && G.state === 'playing' && !dragging && Date.now() - lastTouchAt > 900) pauseGame();
  });
  // dokunmatik: ekrani surukleyerek kamera
  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'touch') return;
    lastTouchAt = Date.now();
    if (G.state !== 'playing' && G.state !== 'photo') return;
    lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'touch' || e.pointerId !== lookId) return;
    var dx = e.clientX - lookX, dy = e.clientY - lookY; lookX = e.clientX; lookY = e.clientY;
    if (G.state === 'playing' || G.state === 'photo') look(dx * 1.9, dy * 1.9, 1);
  });
  function endLook(e) { if (e.pointerId === lookId) lookId = null; }
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);

  // joystick
  (function () {
    var joyEl = $('joy'), knob = $('joy-knob');
    if (!joyEl || !knob) return;
    var pid = null, cxp = 0, cyp = 0, R = 44;
    function setKnob(dx, dy) { knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)'; }
    function move(e) {
      var dx = e.clientX - cxp, dy = e.clientY - cyp;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len > R) { dx = dx / len * R; dy = dy / len * R; len = R; }
      joy.x = dx / R; joy.y = dy / R; setKnob(dx * 0.82, dy * 0.82);
    }
    joyEl.addEventListener('pointerdown', function (e) {
      if (e.cancelable) e.preventDefault();
      lastTouchAt = Date.now(); pid = e.pointerId;
      var r = joyEl.getBoundingClientRect(); cxp = r.left + r.width / 2; cyp = r.top + r.height / 2; R = r.width * 0.32;
      joy.active = true; move(e);
      try { joyEl.setPointerCapture(e.pointerId); } catch (err) {}
    });
    joyEl.addEventListener('pointermove', function (e) { if (e.pointerId !== pid) return; if (e.cancelable) e.preventDefault(); lastTouchAt = Date.now(); move(e); });
    function up(e) { if (e.pointerId !== pid) return; pid = null; joy.x = 0; joy.y = 0; joy.active = false; setKnob(0, 0); }
    joyEl.addEventListener('pointerup', up);
    joyEl.addEventListener('pointercancel', up);
    joyEl.addEventListener('lostpointercapture', function (e) { if (e.pointerId !== pid) return; pid = null; joy.x = 0; joy.y = 0; joy.active = false; setKnob(0, 0); });
    joyEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  })();
  (function () {
    var db = $('t-dash'); if (!db) return;
    var pid = null;
    db.addEventListener('pointerdown', function (e) { if (e.cancelable) e.preventDefault(); lastTouchAt = Date.now(); pid = e.pointerId; touchDash = true; db.classList.add('down'); try { db.setPointerCapture(e.pointerId); } catch (err) {} });
    function up(e) { if (e && e.pointerId !== undefined && e.pointerId !== pid) return; pid = null; touchDash = false; db.classList.remove('down'); }
    db.addEventListener('pointerup', up);
    db.addEventListener('pointercancel', up);
    db.addEventListener('lostpointercapture', up);
    db.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  })();
  (function () {
    var fb = $('t-fire'); if (!fb) return;
    var pid = null;
    fb.addEventListener('pointerdown', function (e) { if (e.cancelable) e.preventDefault(); lastTouchAt = Date.now(); pid = e.pointerId; touchFire = true; fb.classList.add('down'); try { fb.setPointerCapture(e.pointerId); } catch (err) {} });
    function up(e) { if (e && e.pointerId !== undefined && e.pointerId !== pid) return; pid = null; touchFire = false; fb.classList.remove('down'); }
    fb.addEventListener('pointerup', up);
    fb.addEventListener('pointercancel', up);
    fb.addEventListener('lostpointercapture', up);
    fb.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  })();
  (function () {
    var jb = $('t-jump'); if (!jb) return;
    var pid = null;
    jb.addEventListener('pointerdown', function (e) { if (e.cancelable) e.preventDefault(); lastTouchAt = Date.now(); pid = e.pointerId; touchJump = true; jb.classList.add('down'); try { jb.setPointerCapture(e.pointerId); } catch (err) {} });
    function up(e) { if (e && e.pointerId !== undefined && e.pointerId !== pid) return; pid = null; touchJump = false; jb.classList.remove('down'); }
    jb.addEventListener('pointerup', up);
    jb.addEventListener('pointercancel', up);
    jb.addEventListener('lostpointercapture', up);
    jb.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  })();

  window.addEventListener('keydown', function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
    if (key === ' ' || key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') e.preventDefault();
    if (key === 'x') e.preventDefault();
    keysDown[key] = true;
    if (e.repeat) return;
    if (G.state === 'photo') {
      if (key === 'p' || key === 'escape') exitPhoto();
      else if (key === 'r') replayDeath();
    } else if (G.state === 'playing') {
      if (key === 'c') toggleCam();
      else if (key === 'r') restartLevel();
      else if (key === 'escape') pauseGame();
      else if (key === 'p') togglePhoto();
      else if (key === 'f' && G.mode === 'savas') shoot();
    } else if (G.state === 'paused') {
      if (key === 'escape') resumeGame();
      else if (key === 'c') toggleCam(true);
      else if (key === 'p') togglePhoto();
    } else if (key === 'escape') {
      if (G.state === 'levelsUI') closeLevels();
      else if (G.state === 'settings') closeSettings();
    }
  });
  window.addEventListener('keyup', function (e) { keysDown[e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { keysDown = {}; dragging = false; touchJump = false; touchDash = false; mouseFire = false; touchFire = false; joy.x = 0; joy.y = 0; joy.active = false; P.jumpHeld = false; P.dashHeld = false; });

  // buton baglantilari
  $('m-play').addEventListener('click', function () { sfx('tap'); startLevel(save.lastLevel || 1); });
  $('m-levels').addEventListener('click', function () { openLevels(); });
  $('m-settings').addEventListener('click', function () { openSettings(); });
  $('menu-cam').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.cam-opt') : null; if (!b) return;
    var m = b.getAttribute('data-cam'); if (G.cam.mode !== m) { setCamMode(m); sfx('tap'); }
  });
  $('menu-mode').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.cam-opt') : null; if (!b) return;
    var m = b.getAttribute('data-mode'); if (save.mode !== m) { setGameMode(m); sfx('tap'); }
  });
  $('menu-theme').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.cam-opt') : null; if (!b) return;
    var t = b.getAttribute('data-theme'); if (save.theme !== t) { setGameTheme(t); sfx('tap'); }
  });
  $('btn-cam').addEventListener('click', function () { toggleCam(); });
  $('btn-restart').addEventListener('click', function () { restartLevel(); });
  $('btn-pause').addEventListener('click', function () { pauseGame(); });
  $('btn-photo').addEventListener('click', function () { togglePhoto(); });
  $('photo-exit').addEventListener('click', function () { exitPhoto(); });
  $('photo-replay').addEventListener('click', function () { replayDeath(); });
  $('p-resume').addEventListener('click', function () { resumeGame(); });
  $('p-cam').addEventListener('click', function () { toggleCam(); });
  $('p-restart').addEventListener('click', function () { restartLevel(); });
  $('p-levels').addEventListener('click', function () { openLevels(); });
  $('p-menu').addEventListener('click', function () { sfx('tap'); showMenu(); });
  $('lv-close').addEventListener('click', function () { closeLevels(); });
  $('st-close').addEventListener('click', function () { closeSettings(); });
  $('cp-next').addEventListener('click', function () { sfx('tap'); startLevel(nextLevelNumber()); });
  $('cp-replay').addEventListener('click', function () { restartLevel(); });
  $('cp-levels').addEventListener('click', function () { openLevels(); });
  $('end-menu').addEventListener('click', function () { sfx('tap'); showMenu(); });
  $('end-levels').addEventListener('click', function () { G.state = 'menu'; openLevels(); });
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('button') : null; if (b) b.blur(); });

  bindSeg('set-quality', function (b) { save.quality = b.getAttribute('data-q'); if (save.quality === 'auto') autoTier = autoDefaultTier(); applyQuality(); });
  bindSeg('set-invert', function (b) { save.invertY = b.getAttribute('data-v') === '1'; });
  bindSeg('set-shadows', function (b) { save.shadows = b.getAttribute('data-v') === '1'; applyQuality(); });
  bindSeg('set-bloom', function (b) { save.bloom = b.getAttribute('data-v') === '1'; applyQuality(); });
  bindSeg('set-ragdoll', function (b) { save.ragdoll = b.getAttribute('data-v') === '1'; });
  bindSeg('set-lavasink', function (b) { save.lavaSink = b.getAttribute('data-v') === '1'; });
  bindSeg('set-shake', function (b) { save.shake = b.getAttribute('data-v') === '1'; });
  bindSeg('set-fps', function (b) { save.fps = b.getAttribute('data-v') === '1'; applyUIExtras(); });
  bindSeg('set-fpslimit', function (b) { save.fpsLimit = parseInt(b.getAttribute('data-v'), 10) || 0; });
  bindSeg('set-colorblind', function (b) { save.colorblind = b.getAttribute('data-v'); applyColorblind(); });
  bindSeg('set-weapon', function (b) { save.weapon = b.getAttribute('data-v'); });
  bindSeg('set-slowmo', function (b) { save.slowmo = b.getAttribute('data-v') === '1'; });
  bindSeg('set-vibrate', function (b) { save.vibrate = b.getAttribute('data-v') === '1'; if (save.vibrate) vib(30); });
  bindSeg('set-joyside', function (b) { save.joySide = b.getAttribute('data-v') === 'right' ? 'right' : 'left'; applyUIExtras(); });
  bindSeg('set-mode', function (b) { setGameMode(b.getAttribute('data-v')); });
  bindSeg('set-theme', function (b) { setGameTheme(b.getAttribute('data-v')); });
  (function () {
    var el;
    el = $('set-bright'); if (el) el.addEventListener('input', function (e) { save.bright = parseFloat(e.target.value); $('set-bright-v').textContent = save.bright.toFixed(2); renderer.toneMappingExposure = curMood.exp * save.bright; persist(); });
    el = $('set-musicvol'); if (el) el.addEventListener('input', function (e) { save.musicVol = parseFloat(e.target.value); $('set-musicvol-v').textContent = Math.round(save.musicVol * 100) + '%'; if (AUDIO.music) AUDIO.music.volume = clamp(0.5 * save.musicVol, 0, 1); persist(); });
    el = $('set-sfxvol'); if (el) el.addEventListener('input', function (e) { save.sfxVol = parseFloat(e.target.value); $('set-sfxvol-v').textContent = Math.round(save.sfxVol * 100) + '%'; sfx('tap'); persist(); });
    el = $('set-def'); if (el) el.addEventListener('click', function () {
      save.quality = 'auto'; autoTier = autoDefaultTier(); save.sens = 1; save.joySens = 1; save.fov = 72; save.invertY = false; save.music = true; save.sfx = true; save.musicVol = 0.7; save.sfxVol = 0.8; save.bright = 1; save.shadows = true; save.bloom = true; save.ragdoll = true; save.lavaSink = true; save.shake = true; save.fps = false; save.vibrate = true; save.joySide = 'left'; save.mode = 'parkur'; save.theme = 'classic'; save.fpsLimit = 0; save.colorblind = 'off'; save.weapon = 'standart'; save.slowmo = true;
      G.mode = 'parkur'; G.theme = 'classic'; applyThemeToPlayer();
      if (G.lv) { buildLevel(G.level); resetRun(); }
      persist(); applyQuality(); applyUIExtras(); syncSettingsUI(); sfx('tap');
      var db = $('btn-mute'); if (db) db.textContent = save.music ? '♪' : '✕'; if (save.music) startMusic();
      el.textContent = 'SIFIRLANDI'; setTimeout(function () { el.textContent = 'VARSAYILAN'; }, 1200);
    });
  })();
  bindSeg('set-music', function (b) { save.music = b.getAttribute('data-v') === '1'; if (save.music) startMusic(); else pauseMusic(); var mb = $('btn-mute'); if (mb) mb.textContent = save.music ? '♪' : '✕'; });
  bindSeg('set-sfx', function (b) { save.sfx = b.getAttribute('data-v') === '1'; });
  $('set-sens').addEventListener('input', function (e) { save.sens = parseFloat(e.target.value); $('set-sens-v').textContent = save.sens.toFixed(2); persist(); });
  $('set-joy').addEventListener('input', function (e) { save.joySens = parseFloat(e.target.value); $('set-joy-v').textContent = save.joySens.toFixed(2); persist(); });
  $('set-fov').addEventListener('input', function (e) { save.fov = parseInt(e.target.value, 10); $('set-fov-v').textContent = String(save.fov); persist(); });
  $('set-reset').addEventListener('click', function () { save.completed = {}; save.stars = {}; save.lastLevel = 1; persist(); updateMedalUI(); sfx('tap'); var b = $('set-reset'); b.textContent = 'SIFIRLANDI'; setTimeout(function () { b.textContent = 'SIFIRLA'; }, 1200); });

  // ------------------------------------------------------------------ ana dongu
  var lastT = 0, lastDrawT = 0, acc = 0, fpsN = 0, fpsT = 0, hudTimeEl = null, dashBtnEl = null;
  function frame(now) {
    requestAnimationFrame(frame);
    if (save.fpsLimit > 0 && now - lastDrawT < (1000 / save.fpsLimit) - 1.5) return;
    lastDrawT = now;
    var rawDt = (now - lastT) / 1000; lastT = now;
    fpsN++; fpsT += rawDt;
    if (fpsT >= 0.5) { var fe = $('hud-fps'); if (fe && save.fps) fe.textContent = Math.round(fpsN / fpsT) + ' FPS'; fpsN = 0; fpsT = 0; }
    var dt = rawDt;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.1) dt = 0.1;
    autoPerf(rawDt);
    pollGamepad(rawDt);
    var slowK = 1;
    if (G.state === 'dead' && G.slowT > 0) { G.slowT = Math.max(0, G.slowT - rawDt); slowK = 0.35; }
    if (G.state === 'playing' || G.state === 'dead' || G.state === 'complete') {
      if (G.hitstop > 0) {
        G.hitstop = Math.max(0, G.hitstop - dt);
      } else {
        acc += dt;
        var steps = 0;
        while (acc >= STEP && steps < 8) { G.rpX = P.x; G.rpY = P.y; G.rpZ = P.z; tick(G.state === 'dead' ? STEP * slowK : STEP); acc -= STEP; steps++; }
        if (steps >= 8) acc = 0;
      }
    } else { acc = 0; if (G.lv) updateDynamics(G.state === 'photo' ? 0 : Math.min(dt, 0.05)); }
    // cizim icin ara konum (fizik 90 Hz, ekran 60 Hz -> titremesiz)
    if (G.state === 'playing' || G.state === 'dead' || G.state === 'paused') {
      var ia = clamp(acc / STEP, 0, 1);
      G.rx = G.rpX + (P.x - G.rpX) * ia; G.ry = G.rpY + (P.y - G.rpY) * ia; G.rz = G.rpZ + (P.z - G.rpZ) * ia;
    } else { G.rx = P.x; G.ry = P.y; G.rz = P.z; G.rpX = P.x; G.rpY = P.y; G.rpZ = P.z; }
    var vdt = Math.min(dt, 0.05);
    if (G.state === 'dead' && slowK < 1) vdt *= 0.35;
    else if (G.state === 'photo') {
      if (G.photoReplay) { if (G.slowT > 0) { G.slowT = Math.max(0, G.slowT - rawDt); vdt *= 0.35; } else { G.photoReplay = false; vdt = 0; } }
      else vdt = 0;
    }
    updateVisuals(vdt);
    if (dashBtnEl) { var dcl = P.dashCd > 0.03; if (dashBtnEl._cool !== dcl) { dashBtnEl._cool = dcl; dashBtnEl.classList.toggle('cool', dcl); } }
    // golge haritasi: yuksek kalitede her kare, orta kalitede iki karede bir yenilenir
    if (Q.shadows) {
      perf.shadowFrame++;
      if ((perf.shadowFrame % Q.shadowEvery) === 0) renderer.shadowMap.needsUpdate = true;
    }
    if (Q.bloom) { if (!post) initPost(); post.render(G.animT); }
    else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
  }

  function boot() {
    initAudio();
    initParticles();
    initLavaFx();
    scene.add(camera);
    playerModel = buildPlayerModel(); scene.add(playerModel.group);
    fpGun = buildGunModel(); fpGun.scale.setScalar(0.62); fpGun.position.set(0.46, -0.38, -1.02); fpGun.rotation.y = Math.PI; fpGun.visible = false; camera.add(fpGun);
    applyThemeToPlayer();
    applyQuality();
    G.level = save.lastLevel || 1;
    setMusicTheme(save.theme);
    buildLevel(G.level);
    resetRun();
    G.state = 'menu';
    // arka planda kamera icin oyuncuyu baslangicta tut
    G.state = 'menu';
    var tm = $('menu-themes'); if (tm) tm.textContent = '5 dünya · her 20 bölümde yeni mekanik · 100 bölüm · 5 boss · ★ yıldız & madalya';
    showScreen('menu'); $('hud').classList.add('hidden'); $('btn-mute').classList.remove('hidden');
    syncSettingsUI(); updateCamButtons(); updateHUD(); applyUIExtras(); updateMedalUI();
    $('loading-msg').classList.add('gone');
    hudTimeEl = $('hud-time'); dashBtnEl = $('t-dash');
    lastT = performance.now();
    requestAnimationFrame(frame);
  }
  window.__OVO = { G: G, P: P, cam: cam, save: save, Q: Q, AUDIO: AUDIO, setMusicTheme: setMusicTheme, worldOf: worldOf, totalStars: totalStars, medalFor: medalFor, sfx: sfx, renderer: renderer, scene: scene, startLevel: startLevel, applyQuality: applyQuality, buildLevel: buildLevel, resetRun: resetRun, toggleCam: toggleCam, getMoveVec: getMoveVec, die: die, killEnemy: killEnemy, applyUIExtras: applyUIExtras, spawnOrb: spawnOrb, bossSpecial: bossSpecial, clearBossAttacks: clearBossAttacks, getPlayer: function () { return playerModel; }, getFpGun: function () { return fpGun; }, camera: camera, keysDown: keysDown, setGameMode: setGameMode, setGameTheme: setGameTheme, autoPerf: autoPerf, shoot: shoot, damagePlayer: damagePlayer, togglePhoto: togglePhoto, exitPhoto: exitPhoto, replayDeath: replayDeath, pollGamepad: pollGamepad, rayWorldDist: rayWorldDist, synth: synth, getEnemies: function () { return G.lv && G.lv.enemies ? G.lv.enemies : []; }, TOTAL_LEVELS: TOTAL_LEVELS, BOSSES: BOSSES, MOTIF_TR: MOTIF_TR, consts: { JUMP: JUMP, AIR_JUMP: AIR_JUMP, DASH_SPEED: DASH_SPEED, DASH_TIME: DASH_TIME, DASH_CD: DASH_CD } };
  boot();
})();
