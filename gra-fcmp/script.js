function fixPolishDiacritics(str) {
  if (typeof str !== 'string') return str;
  return str.toLocaleUpperCase('pl-PL');
}

(function injectCleanPolishPixelFont() {
  if (typeof document === 'undefined') return;
  const fontLinkId = 'pixelify-sans-polish-link';
  let link = document.getElementById(fontLinkId);
  if (!link) {
    link = document.createElement('link');
    link.id = fontLinkId;
    document.head.appendChild(link);
  }
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700;800&family=VT323&display=swap';

  const styleId = 'silkscreen-polish-glyph-fix';
  let style = document.getElementById(styleId);
  if (!style) {
    style = document.createElement('style');
    style.id = styleId;
    document.head.appendChild(style);
  }
  style.textContent = `
    @font-face {
      font-family: 'Silkscreen';
      src: local('JetBrains Mono ExtraBold'), local('JetBrains Mono Bold'), local('Consolas Bold'), local('Lucida Console');
      font-weight: 400 800;
      unicode-range: U+0020-007E, U+00A0-017F;
    }
    body, canvas, button, input, div, span {
      font-family: 'JetBrains Mono', 'Consolas', 'Courier New', monospace !important;
      font-weight: 700;
      letter-spacing: 0.4px;
    }
  `;
  if (document.fonts && document.fonts.load) {
    document.fonts.load('800 18px "JetBrains Mono"').catch(() => {});
  }
})();

const BASE_WIDTH = 960;
const BASE_HEIGHT = 540;
const BACKGROUND_MUSIC_VOLUME = 0.18; // cicha muzyka w tle (0–1)

function jumpToEndingCreditsScene(scene) {
  if (!scene || !scene.scene) return;
  if (scene.scene.key === 'EndingCreditsScene') return;

  if (typeof scene.closePokerOverlay === 'function') {
    scene.closePokerOverlay(true);
  }
  if (typeof scene.close3DMugOverlay === 'function') {
    scene.close3DMugOverlay();
  }
  if (typeof scene.clearChoiceButtons === 'function') {
    scene.clearChoiceButtons();
  }
  if (typeof scene.clearGuideRevealBanner === 'function') {
    scene.clearGuideRevealBanner();
  }
  if (typeof scene.destroyShowcaseContainerNow === 'function') {
    scene.destroyShowcaseContainerNow();
  }
  if (typeof scene.hideRoomTooltip === 'function') {
    scene.hideRoomTooltip();
  }

  scene.isMapOpen = false;
  scene.isMapAnimating = false;
  scene.is3DMugOpen = false;
  scene.isPokerOpen = false;
  scene.questCelebrating = false;

  scene.scene.start('EndingCreditsScene', {
    preferredGuideSpeaker: scene.preferredGuideSpeaker || 'ulryk'
  });
}

(function bindInstantEndingHotkey() {
  if (typeof window === 'undefined') return;
  if (window.__fcmpEndingHotkeyBound) return;
  window.__fcmpEndingHotkeyBound = true;

  window.addEventListener('keydown', (e) => {
    const isF5 = e.key === 'F5' || e.code === 'F5' || e.keyCode === 116;
    if (!isF5) return;

    e.preventDefault();
    e.stopPropagation();

    const game = window.__FCMP_GAME__;
    if (!game || !game.scene) return;

    const activeScenes = game.scene.getScenes(true);
    const targetScene = (activeScenes && activeScenes[0])
      || game.scene.getScene('ReceptionScene')
      || game.scene.getScene('TitleScene');

    jumpToEndingCreditsScene(targetScene);
  }, true);
})();

class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  preload() {
    this.load.image('title_bg', 'assets/title_screen.png');
    this.load.image('cloud_1', 'assets/cloud_1.png');
    this.load.image('cloud_2', 'assets/cloud_2.png');
  }

  create() {
    this.isStarting = false;
    this.cloudSpeedBoost = 1;

    if (this.textures.exists('title_bg')) {
      const bg = this.add.image(BASE_WIDTH / 2, BASE_HEIGHT / 2, 'title_bg');
      bg.setDisplaySize(BASE_WIDTH, BASE_HEIGHT);
    } else {
      this.add.rectangle(BASE_WIDTH / 2, BASE_HEIGHT / 2, BASE_WIDTH, BASE_HEIGHT, 0x2b1608, 1);
    }

    if (this.textures.exists('cloud_1')) {
      this.cloud1 = this.add.image(210, 82, 'cloud_1');
      this.cloud1.setDisplaySize(290, 132);
    }

    if (this.textures.exists('cloud_2')) {
      this.cloud2 = this.add.image(745, 112, 'cloud_2');
      this.cloud2.setDisplaySize(340, 148);
    }

    const startZone = this.add.zone(BASE_WIDTH / 2, 356, 240, 76)
      .setInteractive({ useHandCursor: true });

    startZone.on('pointerdown', () => {
      if (this.isStarting) return;
      this.isStarting = true;

      this.tweens.add({
        targets: this,
        cloudSpeedBoost: 4.2,
        duration: 550,
        ease: 'Quad.easeIn'
      });

      this.tweens.add({
        targets: this.cameras.main,
        scrollY: -45,
        zoom: 1.06,
        duration: 600,
        ease: 'Sine.easeInOut'
      });

      this.time.delayedCall(260, () => {
        this.cameras.main.fadeOut(420, 43, 22, 8);
      });

      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('ReceptionScene', {
          locationId: 'recepcja',
          playDropSequence: true
        });
      });
    });
  }

  update(time, delta) {
    const dt = delta / 1000;
    const speedMult = this.cloudSpeedBoost || 1;

    if (this.cloud1) {
      this.cloud1.x += 22 * speedMult * dt;
      if (this.cloud1.x > BASE_WIDTH + 190) this.cloud1.x = -190;
    }

    if (this.cloud2) {
      this.cloud2.x -= 16 * speedMult * dt;
      if (this.cloud2.x < -210) this.cloud2.x = BASE_WIDTH + 210;
    }
  }
}

class EndingCreditsScene extends Phaser.Scene {
  constructor() {
    super('EndingCreditsScene');
  }

  init(data) {
    this.preferredGuideSpeaker = (data && data.preferredGuideSpeaker) || 'ulryk';
  }

  preload() {
    this.load.image('cloud_1', 'assets/cloud_1.png');
    this.load.image('cloud_2', 'assets/cloud_2.png');
  }

  create() {
    this.cameras.main.fadeIn(650, 43, 22, 8);

    this.buildEndingBackdropTextures();

    // Ta sama muzyczka co w całej grze gra też podczas podziękowań
    this.endingMusic = null;
    const startEndingMusic = () => {
      if (this.endingMusic || !this.cache.audio.exists('bg_music')) return;
      this.endingMusic = this.sound.add('bg_music', { loop: true, volume: 0 });
      this.endingMusic.play();
      this.tweens.add({ targets: this.endingMusic, volume: BACKGROUND_MUSIC_VOLUME, duration: 1200 });
    };
    if (this.sound.locked) this.sound.once('unlocked', startEndingMusic);
    else startEndingMusic();
    this.events.once('shutdown', () => {
      if (this.endingMusic) {
        this.endingMusic.stop();
        this.endingMusic.destroy();
        this.endingMusic = null;
      }
    });
    this.add.image(BASE_WIDTH / 2, BASE_HEIGHT / 2, 'ending_bg').setDepth(0);

    // Słońce w lewym górnym rogu (bez buźki) + delikatna poświata i smugi światła
    const sunX = 62;
    const sunY = 54;
    const sunGlow = this.add.circle(sunX, sunY, 120, 0xfff1b8, 0.20)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1);

    const sunShafts = this.add.graphics().setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    const shaftAngles = [0.12, 0.30, 0.48, 0.66, 0.84, 1.02, 1.20];
    shaftAngles.forEach((ang, i) => {
      const len = 760;
      const spread = 0.045 + (i % 3) * 0.012;
      sunShafts.fillStyle(0xfff0c0, 0.05 + (i % 2) * 0.025);
      sunShafts.beginPath();
      sunShafts.moveTo(sunX, sunY);
      sunShafts.lineTo(sunX + Math.cos(ang - spread) * len, sunY + Math.sin(ang - spread) * len);
      sunShafts.lineTo(sunX + Math.cos(ang + spread) * len, sunY + Math.sin(ang + spread) * len);
      sunShafts.closePath();
      sunShafts.fillPath();
    });

    this.tweens.add({
      targets: sunShafts,
      alpha: { from: 0.55, to: 1 },
      duration: 4200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.tweens.add({
      targets: sunGlow,
      scale: { from: 0.94, to: 1.10 },
      alpha: { from: 0.16, to: 0.28 },
      duration: 3000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.clouds = [];
    const cloudDefs = [
      { x: 260, y: 150, key: 'ending_cloud_a', speed: 11 },
      { x: 640, y: 85, key: 'ending_cloud_b', speed: 8 },
      { x: 900, y: 190, key: 'ending_cloud_c', speed: 14 },
      { x: 430, y: 255, key: 'ending_cloud_s', speed: 6 },
      { x: 120, y: 230, key: 'ending_cloud_s', speed: 5 },
      { x: 780, y: 285, key: 'ending_cloud_s', speed: 5 }
    ];


    cloudDefs.forEach((c) => {
      const img = this.add.image(c.x, c.y, c.key).setDepth(2);
      this.clouds.push({ obj: img, speed: c.speed, halfW: img.width / 2 + 20 });
    });

    this.birds = [];
    const birdConfigs = [
      { x: 260, y: 120, speed: 48, scale: 1.0, phase: 0 },
      { x: 305, y: 138, speed: 48, scale: 0.85, phase: 1.4 },
      { x: 640, y: 110, speed: 38, scale: 1.05, phase: 2.3 },
      { x: 880, y: 225, speed: 54, scale: 0.9, phase: 0.8 },
      { x: 110, y: 245, speed: 42, scale: 0.95, phase: 3.1 }
    ];

    birdConfigs.forEach((b) => {
      const g = this.add.graphics({ x: b.x, y: b.y }).setScale(b.scale).setDepth(4);
      this.birds.push({
        gfx: g,
        speed: b.speed,
        baseY: b.y,
        phase: b.phase
      });
    });

    const creditsContainer = this.add.container(BASE_WIDTH / 2, BASE_HEIGHT + 240).setDepth(10);
    this.creditsContainer = creditsContainer;
    this.endingButtons = [];
    this.endingExiting = false;

    const cardW = 720;

    const headerTag = this.add.text(0, -168, fixPolishDiacritics('★ UKOŃCZONO WSZYSTKIE ZADANIA ★'), {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '15px',
      color: '#ffd166'
    }).setOrigin(0.5);

    const dedicationTitle = this.add.text(0, -124, fixPolishDiacritics('DEDYKACJA:'), {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '21px',
      color: '#ffe6a3'
    }).setOrigin(0.5);

    const mainThanks = this.add.text(
      0,
      -34,
      fixPolishDiacritics(
        'Dla Braci za wszystko, co robicie.\n\n' +
        'Za otwarte drzwi, każdy uśmiech, wspólną modlitwę,\n' +
        'cierpliwość, dobre słowo i czas poświęcony młodym.\n' +
        'Za klimat tego miejsca, do którego zawsze chce się wracać!'
      ),
      {
        fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
        fontSize: '14px',
        color: '#fffdf7',
        align: 'center',
        lineSpacing: 7,
        wordWrap: { width: cardW - 64 }
      }
    ).setOrigin(0.5);

    const divider = this.add.rectangle(0, 68, 420, 2, 0xffd166, 0.75);

    const motto = this.add.text(0, 108, fixPolishDiacritics('POKÓJ I DOBRO!'), {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '26px',
      color: '#ffd166',
      stroke: '#1b0d05',
      strokeThickness: 3
    }).setOrigin(0.5);

    const subSign = this.add.text(0, 148, fixPolishDiacritics('Dziękujemy za wspólną wędrówkę po ośrodku FCMP'), {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '11px',
      color: '#d6c7a9'
    }).setOrigin(0.5);

    [headerTag, dedicationTitle, mainThanks, motto, subSign].forEach((t) => {
      t.setStroke('#140a04', t === motto ? 6 : 5);
      t.setShadow(2, 3, '#000000', 4, true, true);
    });
    subSign.setColor('#fff4d6');
    divider.setStrokeStyle(1, 0x140a04, 0.9);

    creditsContainer.add([
      headerTag,
      dedicationTitle,
      mainThanks,
      divider,
      motto,
      subSign
    ]);

    this.tweens.add({
      targets: creditsContainer,
      y: 235,
      duration: 5200,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.showEndingActionButtons();
      }
    });
  }

  buildEndingBackdropTextures() {
    const W = BASE_WIDTH;
    const H = BASE_HEIGHT;
    const S = 4; // 1 "piksel gry" = 4x4 piksele ekranu
    const LW = W / S;
    const LH = H / S;

    let seed = 20261216;
    const rnd = () => {
      seed |= 0;
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const BAYER = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5]
    ];
    const bayer = (x, y) => BAYER[y & 3][x & 3] / 16;

    // Rysujemy w niskiej rozdzielczości, a potem powiększamy bez wygładzania (nearest) -> prawdziwy pixel art.
    const upscaleToTexture = (key, lo, w, h) => {
      const tex = this.textures.createCanvas(key, w * S, h * S);
      const ctx = tex.context;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(lo, 0, 0, w * S, h * S);
      tex.refresh();
    };

    const drawSprite = (c, x, y, rows, palette) => {
      const w = rows[0].length;
      const h = rows.length;
      const ox = Math.round(x - w / 2);
      const oy = Math.round(y - h);
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          const ch = rows[j][i];
          if (ch === '.') continue;
          c.fillStyle = palette[ch];
          c.fillRect(ox + i, oy + j, 1, 1);
        }
      }
    };

    if (!this.textures.exists('ending_bg')) {
      const lo = document.createElement('canvas');
      lo.width = LW;
      lo.height = LH;
      const c = lo.getContext('2d');
      const px = (x, y, col) => {
        c.fillStyle = col;
        c.fillRect(Math.round(x), Math.round(y), 1, 1);
      };
      const rect = (x, y, w, h, col) => {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
      };

      // ---------- NIEBO (pasy kolorów z ditheringiem) ----------
      const skyCols = ['#2765bd', '#3377cc', '#4589d8', '#589be2', '#6fb0ea', '#8cc4f1', '#a9d7f5', '#c8e8f6', '#e4f2f0'];
      const skyH = 92;
      const bandH = skyH / skyCols.length;
      for (let y = 0; y < LH; y++) {
        for (let x = 0; x < LW; x++) {
          const pos = y / bandH + (bayer(x, y) - 0.5) * 0.95;
          const idx = Math.max(0, Math.min(skyCols.length - 1, Math.floor(pos)));
          px(x, y, skyCols[idx]);
        }
      }

      // ---------- SŁOŃCE (lewy górny róg) ----------
      const sx = 15;
      const sy = 13;
      for (let y = 0; y < 60; y++) {
        for (let x = 0; x < 70; x++) {
          const d = Math.hypot(x - sx, y - sy);
          if (d <= 5.2) px(x, y, '#fffbe2');
          else if (d <= 6.6) px(x, y, '#ffe27a');
          else if (d <= 13 && bayer(x, y) < (13 - d) / 6.4) px(x, y, '#ffeaa0');
          else if (d <= 28 && bayer(x, y) < ((28 - d) / 28) * 0.55) px(x, y, '#d6ecfa');
        }
      }

      // ---------- CIENKIE CHMURKI-SMUGI ----------
      for (let i = 0; i < 9; i++) {
        const len = 10 + Math.floor(rnd() * 22);
        const x0 = 48 + Math.floor(rnd() * (LW - len - 48));
        const y0 = 10 + Math.floor(rnd() * 46);
        rect(x0, y0, len, 1, '#b9dcf5');
        rect(x0 + 3, y0 + 1, Math.max(2, len - 8), 1, '#d3ebfa');
      }

      // ---------- GRZBIETY GÓR ----------
      const makeRidge = (base, amp, phase, f1, f2) => (x) =>
        Math.round(base - amp * (0.5 + 0.34 * Math.sin(x * f1 + phase) + 0.16 * Math.sin(x * f2 + phase * 2.3)));

      const drawMountains = (ridge, bottom, cLit, cShade, cBody, snowBelow) => {
        for (let x = 0; x < LW; x++) {
          const r = ridge(x);
          const lit = ridge(x + 4) <= ridge(x - 4);
          for (let y = r; y < bottom; y++) {
            const depth = y - r;
            let col;
            if (depth < 1) col = lit ? cLit : cBody;
            else if (lit) col = depth < 7 + ((x * 3) % 4) ? cLit : cBody;
            else col = depth < 9 ? cShade : cBody;
            // pionowe żłobienia stoku
            if (depth > 3 && (x * 5 + y * 3) % 13 === 0) col = lit ? cBody : cShade;
            px(x, y, col);
          }
          if (snowBelow && r < snowBelow) {
            const sd = Math.min(7, snowBelow - r + 1);
            for (let k = 0; k < sd; k++) {
              if (k > 1 && (x + k * 5) % 4 === 0) continue;
              px(x, r + k, lit ? '#ffffff' : '#dfe9f6');
            }
          }
        }
      };

      const far = makeRidge(74, 26, 0.7, 0.045, 0.12);
      drawMountains(far, 100, '#b6c8e2', '#7f95bb', '#95abcd', 58);

      const mid = makeRidge(84, 17, 2.4, 0.06, 0.17);
      drawMountains(mid, 104, '#8fb0b4', '#5d8290', '#739aa2', 0);

      // mgiełka u podstawy gór (dither)
      for (let y = 84; y < 100; y++) {
        for (let x = 0; x < LW; x++) {
          if (bayer(x, y) < 0.35 * (1 - Math.abs(y - 92) / 9) && (x + y) % 2 === 0) px(x, y, '#e6efe8');
        }
      }

      // ---------- DRZEWA ----------
      const treePal = { o: '#1d4a24', l: '#7dc050', g: '#47953a', d: '#2f6f2d', t: '#5b3a1e' };
      const roundTree = ['..ooo..', '.ollgo.', 'ollgggo', 'olgggdo', '.oggddo', '..odo..', '...t...', '...t...'];
      const pineTree = ['...o...', '..olo..', '.olggo.', '..ogdo.', '.olgddo', 'olgggdo', '..ogdo.', '.olgddo', 'olggddo', '...t...', '...t...'];

      // ---------- PIERWSZE WZGÓRZA + POLA ----------
      const hill1 = makeRidge(100, 9, 4.1, 0.05, 0.14);
      for (let x = 0; x < LW; x++) {
        const r = hill1(x);
        for (let y = r; y < LH; y++) {
          const d = y - r;
          px(x, y, d < 1 ? '#a5cf6a' : d < 3 ? '#86b95a' : bayer(x, y) < 0.35 ? '#7aae52' : '#86b95a');
        }
      }
      const fieldCols = [['#dcc460', '#c9b04e'], ['#6a9d45', '#5c8d3c'], ['#c9b04e', '#b79c42'], ['#8ab85a', '#79a84c']];
      for (let i = 0; i < 9; i++) {
        const fx = 8 + Math.floor(rnd() * (LW - 40));
        const fw = 16 + Math.floor(rnd() * 24);
        const fy = hill1(fx) + 5 + Math.floor(rnd() * 5);
        const [a, b] = fieldCols[i % fieldCols.length];
        for (let j = 0; j < 6; j++) {
          const shift = Math.floor(j * 0.8);
          rect(fx - shift, fy + j, fw, 1, j % 2 === 0 ? a : b);
        }
      }
      for (let x = 4; x < LW; x += 5 + Math.floor(rnd() * 7)) {
        const y = hill1(x) + 4;
        if (rnd() > 0.45) drawSprite(c, x, y, roundTree, treePal);
        else drawSprite(c, x, y, pineTree, treePal);
      }

      // ---------- DRUGIE WZGÓRZA (gęstszy las) ----------
      const hill2 = makeRidge(114, 9, 1.3, 0.04, 0.13);
      for (let x = 0; x < LW; x++) {
        const r = hill2(x);
        for (let y = r; y < LH; y++) {
          const d = y - r;
          px(x, y, d < 1 ? '#7fc153' : d < 3 ? '#5ea244' : bayer(x, y) < 0.4 ? '#4f9239' : '#5ea244');
        }
      }
      for (let x = 2; x < LW; x += 4 + Math.floor(rnd() * 6)) {
        const y = hill2(x) + 4;
        if (rnd() > 0.5) drawSprite(c, x, y, pineTree, treePal);
        else drawSprite(c, x, y, roundTree, treePal);
      }

      // ---------- ŁĄKA ----------
      const meadowTop = 118;
      for (let x = 0; x < LW; x++) {
        const edge = meadowTop + Math.round(Math.sin(x * 0.09) * 1.5 + Math.sin(x * 0.31));
        for (let y = edge; y < LH; y++) {
          const depth = (y - edge) / (LH - edge);
          const t = depth + (bayer(x, y) - 0.5) * 0.5;
          px(x, y, t < 0.3 ? '#4f9d3a' : t < 0.62 ? '#44892f' : '#38752a');
        }
      }
      // ciemna linia cienia pod lasem
      for (let x = 0; x < LW; x++) {
        const edge = meadowTop + Math.round(Math.sin(x * 0.09) * 1.5 + Math.sin(x * 0.31));
        px(x, edge, '#2f6a28');
      }

      // kępki trawy
      for (let i = 0; i < 520; i++) {
        const gx = Math.floor(rnd() * LW);
        const gy = meadowTop + 2 + Math.floor(rnd() * (LH - meadowTop - 2));
        const dark = rnd() > 0.5;
        px(gx, gy, dark ? '#2f6a28' : '#2f6a28');
        px(gx, gy - 1, dark ? '#5fae42' : '#86cf58');
        if (gy > meadowTop + 8 && rnd() > 0.45) {
          px(gx - 1, gy - 2, '#86cf58');
          px(gx + 1, gy - 2, '#5fae42');
        }
      }

      // kwiatki
      const flowerCols = ['#ffffff', '#ffe14d', '#ff6b6b', '#f7a8d8', '#b9a3ff', '#ffa94d'];
      for (let i = 0; i < 95; i++) {
        const fx = 2 + Math.floor(rnd() * (LW - 4));
        const fy = meadowTop + 4 + Math.floor(rnd() * (LH - meadowTop - 6));
        const col = flowerCols[Math.floor(rnd() * flowerCols.length)];
        if (fy > meadowTop + 12) {
          px(fx, fy, col);
          px(fx - 1, fy, col);
          px(fx + 1, fy, col);
          px(fx, fy - 1, col);
          px(fx, fy + 1, col);
          px(fx, fy, '#ffcf3a');
          px(fx, fy + 2, '#2f6a28');
        } else {
          px(fx, fy, col);
        }
      }

      upscaleToTexture('ending_bg', lo, LW, LH);
    }

    // ---------- CHMURKI W PIXEL ARCIE ----------
    const makeCloud = (key, lw, lh, circles) => {
      if (this.textures.exists(key)) return;
      const lo = document.createElement('canvas');
      lo.width = lw;
      lo.height = lh;
      const c = lo.getContext('2d');
      const flat = lh - 3;
      const mask = [];
      for (let y = 0; y < lh; y++) {
        mask[y] = [];
        for (let x = 0; x < lw; x++) {
          let inside = y <= flat;
          if (inside) {
            inside = circles.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) * 1.05) <= r);
          }
          mask[y][x] = inside;
        }
      }
      const at = (x, y) => (y >= 0 && y < lh && x >= 0 && x < lw ? mask[y][x] : false);
      for (let y = 0; y < lh; y++) {
        for (let x = 0; x < lw; x++) {
          if (!mask[y][x]) continue;
          const edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
          let col;
          if (edge) col = y > lh * 0.55 ? '#9db9dc' : '#c3dbf0';
          else if (y >= flat - 4) col = '#c3d7ee';
          else if (y >= lh * 0.52) col = '#e3eefa';
          else col = '#ffffff';
          c.fillStyle = col;
          c.fillRect(x, y, 1, 1);
        }
      }
      upscaleToTexture(key, lo, lw, lh);
    };

    makeCloud('ending_cloud_a', 74, 28, [[14, 18, 9], [26, 12, 11], [40, 9, 12], [54, 13, 10], [64, 19, 8], [38, 18, 12]]);
    makeCloud('ending_cloud_b', 84, 30, [[12, 20, 8], [26, 13, 11], [42, 9, 13], [60, 13, 11], [74, 20, 8], [44, 20, 12]]);
    makeCloud('ending_cloud_c', 56, 22, [[12, 15, 7], [24, 9, 9], [38, 11, 9], [48, 15, 6], [28, 15, 9]]);
    makeCloud('ending_cloud_s', 36, 14, [[8, 9, 5], [17, 6, 6], [27, 9, 5], [18, 9, 6]]);
  }

  showEndingActionButtons() {
    const btnY = 486;
    const btnW = 300;
    const btnH = 44;

    // Napisy odjeżdżają w górę i znikają, dopiero potem wykonujemy akcję przycisku
    const exitCredits = (afterAction) => {
      if (this.endingExiting) return;
      this.endingExiting = true;

      this.endingButtons.forEach(({ container, bg }) => {
        bg.disableInteractive();
        this.tweens.add({
          targets: container,
          alpha: 0,
          y: btnY + 40,
          duration: 450,
          ease: 'Sine.easeIn'
        });
      });

      this.tweens.add({
        targets: this.creditsContainer,
        y: -340,
        alpha: 0,
        duration: 2200,
        ease: 'Sine.easeIn',
        onComplete: () => {
          this.time.delayedCall(250, afterAction);
        }
      });
    };

    const makeActionButton = (x, label, fillNormal, fillHover, textColor, onClick) => {
      const container = this.add.container(x, btnY)
        .setDepth(20)
        .setAlpha(0)
        .setScale(0.92);

      const bg = this.add.rectangle(0, 0, btnW, btnH, fillNormal, 0.96)
        .setStrokeStyle(2.5, 0xffd166, 1)
        .setInteractive({ useHandCursor: true });

      const txt = this.add.text(0, 0, fixPolishDiacritics(label), {
        fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
        fontSize: '13px',
        color: textColor,
        align: 'center'
      }).setOrigin(0.5);

      bg.on('pointerover', () => {
        bg.setFillStyle(fillHover, 1);
        container.setScale(1.03);
      });
      bg.on('pointerout', () => {
        bg.setFillStyle(fillNormal, 0.96);
        container.setScale(1);
      });
      bg.on('pointerdown', (pointer, localX, localY, event) => {
        if (event) event.stopPropagation();
        onClick();
      });

      container.add([bg, txt]);
      this.endingButtons.push({ container, bg });

      this.tweens.add({
        targets: container,
        alpha: 1,
        scale: 1,
        duration: 280,
        ease: 'Back.easeOut'
      });
    };

    makeActionButton(
      BASE_WIDTH / 2 - 170,
      'KONTYNUUJ SWOBODNĄ GRĘ',
      0x4a2c14,
      0x6b4122,
      '#ffe9b8',
      () => exitCredits(() => {
        this.cameras.main.fadeOut(380, 43, 22, 8);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('ReceptionScene', {
            locationId: 'recepcja',
            playDropSequence: false,
            freeRoamMode: true,
            preferredGuideSpeaker: this.preferredGuideSpeaker
          });
        });
      })
    );

    makeActionButton(
      BASE_WIDTH / 2 + 170,
      'ZACZNIJ OD NOWA',
      0x4a2c14,
      0x6b4122,
      '#ffe9b8',
      () => exitCredits(() => {
        if (typeof window !== 'undefined' && window.location) {
          window.location.reload();
        } else {
          this.scene.start('TitleScene');
        }
      })
    );
  }

  update(time, delta) {
    const dt = delta / 1000;
    const tSec = time / 1000;

    if (this.clouds) {
      this.clouds.forEach((c) => {
        c.obj.x += c.speed * dt;
        if (c.obj.x > BASE_WIDTH + c.halfW) {
          c.obj.x = -c.halfW;
        }
      });
    }

    if (this.birds) {
      this.birds.forEach((b) => {
        b.gfx.x += b.speed * dt;
        b.gfx.y = b.baseY + Math.sin(tSec * 2.4 + b.phase) * 7;
        if (b.gfx.x > BASE_WIDTH + 40) {
          b.gfx.x = -40;
        }

        const flap = Math.sin(tSec * 9.5 + b.phase) * 7;
        b.gfx.clear();
        b.gfx.lineStyle(2.5, 0x2b1608, 0.9);
        // Phaser Graphics nie ma quadraticCurveTo — rysujemy skrzydła z punktów krzywej
        const wingPts = [];
        const quad = (x0, y0, cx, cy, x1, y1, steps) => {
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const u = 1 - t;
            wingPts.push(new Phaser.Math.Vector2(
              u * u * x0 + 2 * u * t * cx + t * t * x1,
              u * u * y0 + 2 * u * t * cy + t * t * y1
            ));
          }
        };
        quad(-12, flap, -6, -6, 0, 0, 8);
        quad(0, 0, 6, -6, 12, flap, 8);
        b.gfx.strokePoints(wingPts, false);
      });
    }
  }
}

class ReceptionScene extends Phaser.Scene {
  constructor() {
    super('ReceptionScene');
  }

  init(data) {
    this.initialLocationId = (data && data.locationId) || 'recepcja';
    this.startWithUlryk = Boolean(data && data.startWithUlryk);
    this.freeRoamMode = Boolean(data && data.freeRoamMode);
    this.initialPreferredGuide = (data && data.preferredGuideSpeaker) || null;
    this.playDropSequence = data && typeof data.playDropSequence === 'boolean'
      ? data.playDropSequence
      : this.initialLocationId === 'recepcja';
  }

  preload() {
    this.load.image('bg_reception', 'assets/bg_reception.png');
    this.load.image('bg_aula', 'assets/aula_bg.png');
    this.load.image('bg_korytarz', 'assets/korytarz_bg.png');
    this.load.image('bg_salonik', 'assets/salonik_bg.png');
    this.load.image('bg_jadalnia', 'assets/jadalnia_bg.png');
    this.load.image('bg_kuchnia', 'assets/kuchnia_bg.png');
    this.load.image('bg_kosciol', 'assets/kosciol_bg.png');
    this.load.image('bg_kaplica_custom', 'assets/Kaplica_bg.png');
    this.load.image('bg_zlew_kuchnia', 'assets/zlew_kuchnia.png');
    this.load.image('bg_ulryk_jadalnia', 'assets/ulryk_jadalnia.png');
    this.load.image('dialogue_box', 'assets/dialogue_box.png');

    this.mapButtonMissing = false;
    this.mapScrollMissing = false;
    this.mapScrollTwoMissing = false;
    this.triedMapTwoPngFallback = false;
    this.triedAulaJpgFallback = false;
    this.triedJadalniaJpgFallback = false;
    this.triedKuchniaJpgFallback = false;
    this.triedKosciolJpgFallback = false;
    this.triedKaplicaJpgFallback = false;
    this.triedUlrykSheetFallback = false;
    this.triedIdentyfikatorPngFallback = false;
    this.triedKubekJpgFallback = false;
    this.zgodaMissing = false;
    this.identyfikatorMissing = false;
    this.ksiazeczkaMissing = false;
    this.kubekKisielMissing = false;
    this.albertSheetMissing = false;
    this.albertSingleMissing = false;
    this.albertSurprisedMissing = false;
    this.ulrykSheetMissing = false;
    this.ulrykJadalniaMissing = false;
    this.runAudioMissing = false;

    this.volunteerFrameMissing = [false, false, false, false];
    this.volunteerFallbackStep = [0, 0, 0, 0];
    this.volunteerFallbackPaths = [
      ['assets/wolontariuszka_1.png', 'assets/wolontariuszka_mapa.png'],
      ['assets/wolontariuszka_2.png', 'assets/c386c2ff-1cb1-4923-bb53-207fb387b4d5.png'],
      ['assets/wolontariuszka_3.png', 'assets/ssss.png'],
      ['assets/wolontariuszka_4.png', 'assets/9ecfe1d9-8068-4180-bede-a2c8033f9254.png']
    ];

    this.load.on('loaderror', (file) => {
      if (file.key === 'map_button') this.mapButtonMissing = true;
      if (file.key === 'map_scroll_raw') this.mapScrollMissing = true;
      if (file.key === 'map_scroll_two_raw') {
        if (!this.triedMapTwoPngFallback) {
          this.triedMapTwoPngFallback = true;
          this.load.image('map_scroll_two_raw', 'assets/mapa_two.png');
        } else {
          this.mapScrollTwoMissing = true;
        }
      }
      if (file.key === 'bg_aula' && !this.triedAulaJpgFallback) {
        this.triedAulaJpgFallback = true;
        this.load.image('bg_aula', 'assets/aula_bg.jpg');
      }
      if (file.key === 'bg_jadalnia' && !this.triedJadalniaJpgFallback) {
        this.triedJadalniaJpgFallback = true;
        this.load.image('bg_jadalnia', 'assets/jadalnia_bg.jpg');
      }
      if (file.key === 'bg_kuchnia' && !this.triedKuchniaJpgFallback) {
        this.triedKuchniaJpgFallback = true;
        this.load.image('bg_kuchnia', 'assets/kuchnia_bg.jpg');
      }
      if (file.key === 'bg_kosciol' && !this.triedKosciolJpgFallback) {
        this.triedKosciolJpgFallback = true;
        this.load.image('bg_kosciol', 'assets/kosciol_bg.jpg');
      }
      if (file.key === 'bg_kaplica_custom' && !this.triedKaplicaJpgFallback) {
        this.triedKaplicaJpgFallback = true;
        this.load.image('bg_kaplica_custom', 'assets/Kaplica_bg.jpg');
      }
      if (file.key === 'zgoda_raw') this.zgodaMissing = true;
      if (file.key === 'identyfikator_raw') {
        if (!this.triedIdentyfikatorPngFallback) {
          this.triedIdentyfikatorPngFallback = true;
          this.load.image('identyfikator_raw', 'assets/identyfikator.png');
        } else {
          this.identyfikatorMissing = true;
        }
      }
      if (file.key === 'ksiazeczka_raw') this.ksiazeczkaMissing = true;
      if (file.key === 'kubek_kisiel_raw') {
        if (!this.triedKubekJpgFallback) {
          this.triedKubekJpgFallback = true;
          this.load.image('kubek_kisiel_raw', 'assets/kubek_kisiel.jpg');
        } else {
          this.kubekKisielMissing = true;
        }
      }
      if (file.key === 'albert_sheet_raw') this.albertSheetMissing = true;
      if (file.key === 'albert_single') this.albertSingleMissing = true;
      if (file.key === 'albert_surprised') this.albertSurprisedMissing = true;
      if (file.key === 'ulryk_sheet_raw') {
        if (!this.triedUlrykSheetFallback) {
          this.triedUlrykSheetFallback = true;
          this.load.image('ulryk_sheet_raw', 'assets/ulryk_sheet.png');
        } else {
          this.ulrykSheetMissing = true;
        }
      }
      if (file.key === 'bg_ulryk_jadalnia') this.ulrykJadalniaMissing = true;
      if (file.key === 'albert_run') this.runAudioMissing = true;

      for (let idx = 0; idx < 4; idx++) {
        const key = `volunteer_raw_${idx}`;
        if (file.key === key) {
          const alts = this.volunteerFallbackPaths[idx] || [];
          const step = this.volunteerFallbackStep[idx] || 0;
          if (step < alts.length) {
            this.volunteerFallbackStep[idx] = step + 1;
            this.load.image(key, alts[step]);
          } else {
            this.volunteerFrameMissing[idx] = true;
          }
        }
      }
    });

    this.load.image('map_button', 'assets/map_button.png');
    this.load.image('map_scroll_raw', 'assets/mapa.png');
    this.load.image('map_scroll_two_raw', 'assets/mapa_two.jpg');
    this.load.image('zgoda_raw', 'assets/zgoda.png');
    this.load.image('identyfikator_raw', 'assets/identyfikator.jpg');
    this.load.image('ksiazeczka_raw', 'assets/ksiazeczka.png');
    this.load.image('kubek_kisiel_raw', 'assets/kubek_kisiel.png');
    this.load.image('albert_sheet_raw', 'assets/albert_sheet.png');
    this.load.image('albert_single', 'assets/albert.png');
    this.load.image('albert_surprised', 'assets/albert_surprised.png');
    this.load.image('ulryk_sheet_raw', 'assets/ulryk.png');
    this.load.image('volunteer_raw_0', 'assets/wolontariuszka_mapa.png');
    this.load.image('volunteer_raw_1', 'assets/c386c2ff-1cb1-4923-bb53-207fb387b4d5.png');
    this.load.image('volunteer_raw_2', 'assets/ssss.png');
    this.load.image('volunteer_raw_3', 'assets/9ecfe1d9-8068-4180-bede-a2c8033f9254.png');
    this.load.audio('albert_run', 'assets/albert_run.mp3');
    this.load.audio('aula_music', 'assets/aula_music.mp3');
    this.load.audio('bg_music', 'assets/muzyka.mp3');
    this.load.audio('blip', 'assets/blip.mp3');
  }

  create() {
    this.cameras.main.fadeIn(350, 43, 22, 8);
    this.isRunningSequence = false;
    this.cupTableProp = null;
    this.cupSequence = ['jadalnia', 'aula', 'recepcja', 'salonik'];
    this.cupSequenceIndex = 0;
    this.allCupsWashed = false;
    this.is3DMugOpen = false;
    this.isPokerOpen = false;
    this.questStage = this.freeRoamMode ? 'free_roam' : 'visit_rooms';
    this.questCompletedRooms = new Set();
    this.questAllRoomIds = ['recepcja', 'aula', 'korytarz', 'salonik', 'jadalnia', 'kuchnia', 'kosciol', 'kaplica'];
    this.questTotalCups = 4;
    this.questWashedCups = 0;
    this.questCelebrating = false;
    this.questHudContainer = null;
    this.questHudBg = null;
    this.questHudTitle = null;
    this.questHudDetail = null;
    this.jadalniaSittingActive = false;
    this.jadalniaCardModeActive = false;
    this.ulrykSittingHotspot = null;
    this.ulrykSittingHighlight = null;
    this.isMapOpen = false;
    this.isMapAnimating = false;
    this.mapUnlocked = this.freeRoamMode || this.initialLocationId !== 'recepcja';
    this.preferredGuideSpeaker = this.initialPreferredGuide || null;
    this.hasSeenInitialSurprise = this.freeRoamMode;
    this.hasCompletedReceptionIntro = this.freeRoamMode;
    this.holdingInitialSurprised = false;
    this.visitedRooms = new Set();
    this.guideRevealContainer = null;
    this.guideRevealTimer = null;
    this.guideRevealTween = null;
    this.showDebugOutlines = false;
    this.currentLocationId = this.initialLocationId || 'recepcja';
    this.updateBackgroundMusic();
    this.currentMapFloorIndex = 0;
    this.activeSpeakerKey = 'albert';
    this.portraitSprite = null;
    this.portraitTween = null;
    this.mapButtonGlow = null;
    this.mapButtonGlowTween = null;
    this.mapButtonBaseScale = 1;
    this.itemShowcaseContainer = null;
    this.itemShowcaseNodes = [];
    this.itemShowcaseTweens = [];
    this.itemShowcaseDelayTimer = null;
    this.itemShowcaseClosing = false;
    this.choiceObjects = [];
    this.waitingForChoice = false;
    this.dialogueQueue = [];
    this.dialogueQueueIndex = 0;
    this.onQueueComplete = null;

    this.roomConfigs = {
      recepcja: {
        id: 'recepcja',
        label: 'RECEPCJA',
        bgKey: 'bg_reception',
        speakerKey: 'albert',
        lockedSpeaker: true,
        speakerName: 'Br. Albert',
        floorIndex: 0,
        dialogues: [
          {
            speaker: 'Br. Albert',
            text: 'Recepcja — tutaj się rejestrujesz, odbierasz identyfikator, sprawdzasz przydzielony pokój i możesz zajrzeć na mapę ośrodka.'
          }
        ]
      },
      aula: {
        id: 'aula',
        label: 'AULA',
        bgKey: 'bg_aula',
        speakerKey: null,
        lockedSpeaker: false,
        floorIndex: 0,
        dialoguesBySpeaker: {
          albert: [
            {
              speaker: 'Br. Albert',
              text: 'Na auli często mamy jutrznię albo spotkania.'
            },
            {
              speaker: 'Br. Albert',
              text: 'Pamiętajmy: słuchamy siebie nawzajem — jak mówię a ktoś przeszkadza, to czuję, jakby mi ktoś łupał po mózgu.'
            },
            {
              speaker: 'Br. Albert',
              text: 'Na spotkaniach bywają książeczki — za każdym razem z inną treścią, zależnie od tego, o jakim apostole są akurat dsy (np. Jan albo Judasz).',
              showcaseDelayMs: 450,
              showcaseItems: [
                {
                  cleanKey: 'ksiazeczka_clean',
                  missingFlag: 'ksiazeczkaMissing',
                  caption: 'KSIĄŻECZKA',
                  shortLabel: 'KSIĄŻECZKA'
                }
              ]
            }
          ],
          ulryk: [
            {
              speaker: 'Br. Ulryk',
              text: 'Aula — jak zbierze się tu cała ekipa, od razu czuć, że coś się dzieje.'
            },
            {
              speaker: 'Br. Ulryk',
              text: 'Na spotkaniach bywają książeczki — za każdym razem z inną treścią, zależnie od tego, o jakim apostole są akurat dsy (np. Jan albo Judasz).',
              showcaseDelayMs: 450,
              showcaseItems: [
                {
                  cleanKey: 'ksiazeczka_clean',
                  missingFlag: 'ksiazeczkaMissing',
                  caption: 'KSIĄŻECZKA',
                  shortLabel: 'KSIĄŻECZKA'
                }
              ]
            }
          ]
        }
      },
      korytarz: {
        id: 'korytarz',
        label: 'KORYTARZ',
        bgKey: 'bg_korytarz',
        speakerKey: 'ulryk',
        lockedSpeaker: true,
        speakerName: 'Br. Ulryk',
        floorIndex: 0,
        dialogues: [
          {
            speaker: 'Br. Ulryk',
            text: 'Pokój i Dobro! Korytarz łączy najważniejsze miejsca na tym poziomie.'
          }
        ]
      },
      salonik: {
        id: 'salonik',
        label: 'SALONIK',
        bgKey: 'bg_salonik',
        speakerKey: null,
        lockedSpeaker: false,
        floorIndex: 0,
        dialoguesBySpeaker: {
          albert: [
            {
              speaker: 'Br. Albert',
              text: 'Salonik z pufami — dobre miejsce na chwilę rozmowy i oddechu.'
            }
          ],
          ulryk: [
            {
              speaker: 'Br. Ulryk',
              text: 'Salonik z pufami — można tu przysiąść na chwilę i spokojnie pogadać.'
            }
          ]
        }
      },
      jadalnia: {
        id: 'jadalnia',
        label: 'JADALNIA',
        bgKey: 'bg_jadalnia',
        speakerKey: null,
        lockedSpeaker: false,
        floorIndex: 0,
        dialoguesBySpeaker: {
          albert: [
            {
              speaker: 'Br. Albert',
              text: 'Wspólny stół w jadalni to miejsce spotkań i posiłków.'
            }
          ],
          ulryk: [
            {
              speaker: 'Br. Ulryk',
              text: 'Jadalnia — przy wspólnym stole zawsze najlepiej się poznaje ludzi.'
            }
          ]
        }
      },
      kuchnia: {
        id: 'kuchnia',
        label: 'KUCHNIA',
        bgKey: 'bg_kuchnia',
        speakerKey: 'ulryk',
        lockedSpeaker: true,
        speakerName: 'Br. Ulryk',
        floorIndex: 0,
        dialogues: [
          {
            speaker: 'Br. Ulryk',
            text: 'Kuchnia — tutaj zawsze coś się dzieje i pachnie ciepłem. Zawsze znajdzie się tu coś na ząb i miejsce, żeby ogarnąć naczynia.'
          }
        ]
      },
      kosciol: {
        id: 'kosciol',
        label: 'KOŚCIÓŁ',
        bgKey: 'bg_kosciol',
        fallbackBgKey: 'bg_kaplica_custom',
        speakerKey: null,
        lockedSpeaker: false,
        floorIndex: 1,
        dialoguesBySpeaker: {
          albert: [
            {
              speaker: 'Br. Albert',
              text: 'Kościół — miejsce modlitwy i wspólnych spotkań na tym poziomie.'
            }
          ],
          ulryk: [
            {
              speaker: 'Br. Ulryk',
              text: 'Kościół — tutaj łapiemy wspólny rytm i chwilę ciszy.'
            }
          ]
        }
      },
      kaplica: {
        id: 'kaplica',
        label: 'KAPLICA ŚW. ANTONIEGO',
        bgKey: 'bg_kaplica_custom',
        speakerKey: null,
        lockedSpeaker: false,
        floorIndex: 1,
        dialoguesBySpeaker: {
          albert: [
            {
              speaker: 'Br. Albert',
              text: 'Kaplica Św. Antoniego — spokojne miejsce modlitwy i skupienia.'
            },
            {
              speaker: 'Br. Albert',
              text: 'W kaplicy na Youngach często śpiewamy piosenki, a w ciągu dni skupienia bywa modlitwa, msza, możliwość spowiedzi — zależy od danego wyjazdu.'
            }
          ],
          ulryk: [
            {
              speaker: 'Br. Ulryk',
              text: 'Kaplica Św. Antoniego — ciche miejsce, jak chcesz na chwilę wyciszyć myśli.'
            },
            {
              speaker: 'Br. Ulryk',
              text: 'W kaplicy na Youngach często śpiewamy piosenki, a w ciągu dni skupienia bywa modlitwa, msza, możliwość spowiedzi — zależy od danego wyjazdu.'
            }
          ]
        }
      }
    };

    this.mapFloors = [
      {
        id: 'floor_1',
        title: 'POZIOM 1 — OŚRODEK',
        rawKey: 'map_scroll_raw',
        cleanKey: 'map_scroll_clean',
        missingFlag: 'mapScrollMissing',
        rooms: [
          {
            id: 'aula',
            label: 'AULA',
            rx: 0.2855,
            ry: 0.371,
            rw: 0.109,
            rh: 0.114,
            message: 'Aula — tutaj odbywają się większe spotkania i wydarzenia w ośrodku.'
          },
          {
            id: 'korytarz',
            label: 'KORYTARZ',
            rx: 0.486,
            ry: 0.405,
            rw: 0.281,
            rh: 0.050,
            message: 'Korytarz — główny trakt łączący pomieszczenia na tym poziomie.'
          },
          {
            id: 'recepcja',
            label: 'RECEPCJA',
            rx: 0.6575,
            ry: 0.389,
            rw: 0.065,
            rh: 0.076,
            message: 'Recepcja FCMP.'
          },
          {
            id: 'salonik',
            label: 'SALONIK',
            rx: 0.723,
            ry: 0.403,
            rw: 0.058,
            rh: 0.048,
            message: 'Salonik z pufami.'
          },
          {
            id: 'jadalnia',
            label: 'JADALNIA',
            rx: 0.320,
            ry: 0.508,
            rw: 0.079,
            rh: 0.162,
            message: 'Jadalnia — wspólny stół.'
          },
          {
            id: 'kuchnia',
            label: 'KUCHNIA',
            rx: 0.321,
            ry: 0.628,
            rw: 0.079,
            rh: 0.063,
            message: 'Kuchnia.'
          }
        ]
      },
      {
        id: 'floor_2',
        title: 'POZIOM 2 — KOŚCIÓŁ I KAPLICA',
        rawKey: 'map_scroll_two_raw',
        cleanKey: 'map_scroll_two_clean',
        missingFlag: 'mapScrollTwoMissing',
        rooms: [
          {
            id: 'kosciol',
            label: 'KOŚCIÓŁ',
            rx: 0.408,
            ry: 0.440,
            rw: 0.351,
            rh: 0.260,
            points: [
              [0.000, 0.000],
              [1.000, 0.000],
              [1.000, 0.598],
              [0.887, 0.598],
              [0.887, 1.000],
              [0.000, 1.000]
            ],
            message: 'Kościół.'
          },
          {
            id: 'kaplica',
            label: 'KAPLICA ŚW. ANTONIEGO',
            rx: 0.646,
            ry: 0.550,
            rw: 0.208,
            rh: 0.168,
            message: 'Kaplica Św. Antoniego.'
          }
        ]
      }
    ];

    const activeRoomCfg = this.roomConfigs[this.currentLocationId] || this.roomConfigs.recepcja;
    const bgKeyToUse = this.resolveRoomBgKey(activeRoomCfg);

    this.roomBg = this.add.image(BASE_WIDTH / 2, BASE_HEIGHT / 2, bgKeyToUse);
    this.roomBg.setDisplaySize(BASE_WIDTH, BASE_HEIGHT);
    this.roomBg.setDepth(0);
    this.setRoomLookAroundBounds(0, true);

    this.prepareAlbertSpriteSheet();
    this.prepareUlrykSpriteSheet();
    this.prepareVolunteerSpriteSheets();
    this.prepareItemTextures();
    this.prepareAllMapTextures();
    this.createUI();
    this.createMapSystem();
    this.setMapUnlocked(this.mapUnlocked);

    this.setup3DMugMessageListener();
    this.events.once('shutdown', () => {
      this.cancelDialogueTyping();
      this.stopBackgroundMusic();
      if (this.mug3DMessageHandler) {
        window.removeEventListener('message', this.mug3DMessageHandler);
        this.mug3DMessageHandler = null;
      }
      this.close3DMugOverlay();
      this.closePokerOverlay(true);
    });

    this.cursors = this.input.keyboard.createCursorKeys();

    this.input.keyboard.on('keydown-F5', (event) => {
      if (event) event.preventDefault();
      jumpToEndingCreditsScene(this);
    });

    this.input.keyboard.on('keydown-LEFT', () => {
      if (!this.is3DMugOpen && !this.isPokerOpen && this.isMapOpen && !this.isMapAnimating && this.mapUnlocked) {
        this.changeMapFloor(-1);
      }
    });

    this.input.keyboard.on('keydown-RIGHT', () => {
      if (!this.is3DMugOpen && !this.isPokerOpen && this.isMapOpen && !this.isMapAnimating && this.mapUnlocked) {
        this.changeMapFloor(1);
      }
    });

    this.input.keyboard.on('keydown-ESC', () => {
      if (this.isPokerOpen) {
        this.closePokerOverlay();
        return;
      }
      if (this.is3DMugOpen) {
        this.close3DMugOverlay();
        return;
      }
      if (this.isMapOpen && !this.isMapAnimating) {
        this.closeMap();
      }
    });

    this.input.keyboard.on('keydown-G', () => {
      if (!this.is3DMugOpen && !this.isPokerOpen && this.isMapOpen && !this.isMapAnimating) {
        this.showDebugOutlines = !this.showDebugOutlines;
        this.renderMapFloor();
        this.setMapOverlayElementsVisible(true);
      }
    });

    this.input.keyboard.on('keydown-ONE', () => {
      if (!this.is3DMugOpen && !this.isPokerOpen && this.waitingForChoice && !this.isMapOpen && this.choiceObjects[0]) {
        this.choiceObjects[0].onSelect();
      }
    });

    this.input.keyboard.on('keydown-TWO', () => {
      if (!this.is3DMugOpen && !this.isPokerOpen && this.waitingForChoice && !this.isMapOpen && this.choiceObjects[1]) {
        this.choiceObjects[1].onSelect();
      }
    });

    this.input.keyboard.on('keydown-THREE', () => {
      if (!this.is3DMugOpen && !this.isPokerOpen && this.waitingForChoice && !this.isMapOpen && this.choiceObjects[2]) {
        this.choiceObjects[2].onSelect();
      }
    });

    if (this.freeRoamMode) {
      this.enterRoom(this.currentLocationId);
    } else if (this.startWithUlryk) {
      this.enterRoomWithCharacter('korytarz', 'ulryk');
    } else if (this.currentLocationId === 'recepcja') {
      this.startReceptionScript(this.playDropSequence);
    } else {
      this.enterRoom(this.currentLocationId);
    }
  }

  createQuestHud() {
    if (this.questHudContainer) {
      this.questHudContainer.destroy();
      this.questHudContainer = null;
    }

    if (this.freeRoamMode || this.questStage === 'free_roam') {
      return;
    }

    const x = 14;
    const y = 14;
    const w = 278;
    const h = 68;

    const container = this.add.container(x, y)
      .setScrollFactor(0)
      .setDepth(31);

    const bg = this.add.rectangle(0, 0, w, h, 0x2b1608, 0.92)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0xffd166, 0.95);

    const title = this.add.text(10, 8, '', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '11px',
      color: '#ffd166',
      wordWrap: { width: w - 20 }
    }).setOrigin(0, 0);

    const detail = this.add.text(10, 26, '', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '11px',
      color: '#fffdf7',
      lineSpacing: 3,
      wordWrap: { width: w - 20 }
    }).setOrigin(0, 0);

    container.add([bg, title, detail]);
    this.questHudContainer = container;
    this.questHudBg = bg;
    this.questHudTitle = title;
    this.questHudDetail = detail;
    this.updateQuestHud();
  }

  updateQuestHud() {
    if (this.freeRoamMode || this.questStage === 'free_roam') {
      if (this.questHudContainer) {
        this.questHudContainer.destroy();
        this.questHudContainer = null;
      }
      return;
    }

    if (!this.questHudTitle || !this.questHudDetail) return;

    if (this.questStage === 'visit_rooms') {
      const count = this.questCompletedRooms.size;
      const total = this.questAllRoomIds.length;
      this.questHudTitle.setText(fixPolishDiacritics('ZADANIE 1/3: POZNAJ MIEJSCA'));
      this.questHudDetail.setText(fixPolishDiacritics(`Odwiedź pomieszczenia i porozmawiaj z bratem: ${count}/${total}`));
    } else if (this.questStage === 'play_poker') {
      this.questHudTitle.setText(fixPolishDiacritics('ZADANIE 2/3: PARTYJKA W KARTY'));
      this.questHudDetail.setText(fixPolishDiacritics('Zagraj 1 rundę w pokera z Br. Ulrykiem (w jadalni)'));
    } else if (this.questStage === 'wash_cups') {
      this.questHudTitle.setText(fixPolishDiacritics('ZADANIE 3/3: PORZĄDEK Z KUBKAMI'));
      this.questHudDetail.setText(fixPolishDiacritics(`Umyj wszystkie kubki z kisielem: ${this.questWashedCups}/${this.questTotalCups}`));
    }

    if (this.questHudBg) {
      const newH = Math.max(58, this.questHudDetail.y + this.questHudDetail.height + 10);
      this.questHudBg.setSize(278, newH);
    }
  }

  markRoomTalkedWithBrother(roomId, speakerKey = 'albert') {
    if (this.freeRoamMode || this.questStage === 'free_roam') return;
    if (!roomId || !this.questAllRoomIds.includes(roomId)) return;
    const wasNew = !this.questCompletedRooms.has(roomId);
    this.questCompletedRooms.add(roomId);
    this.updateQuestHud();

    if (wasNew && this.questStage === 'visit_rooms' && this.questCompletedRooms.size >= this.questAllRoomIds.length) {
      this.completeVisitRoomsQuest(speakerKey);
    }
  }

  completeVisitRoomsQuest(speakerKey = 'albert') {
    if (this.questStage !== 'visit_rooms') return;
    this.questCelebrating = true;
    this.questStage = 'play_poker';
    this.updateQuestHud();

    const brotherKey = speakerKey === 'ulryk' ? 'ulryk' : 'albert';
    const brotherName = brotherKey === 'ulryk' ? 'Br. Ulryk' : 'Br. Albert';
    const congratsLine = brotherKey === 'ulryk'
      ? `Gratulacje! Zwiedziłeś już wszystkie ${this.questAllRoomIds.length} pomieszczeń i pogadaliśmy w każdym z nich.`
      : `Gratulacje! Odwiedziłeś już wszystkie ${this.questAllRoomIds.length} pomieszczeń i z każdym z nas porozmawiałeś.`;

    const nextTaskLine = brotherKey === 'ulryk'
      ? 'Kolejne zadanie (2/3): zagraj ze mną w jadalni jedną rundę w pokera! Kliknij na mnie przy stole w jadalni.'
      : 'Kolejne zadanie (2/3): zagraj jedną rundę w pokera z Br. Ulrykiem w jadalni! Wpadnij do niego i rozegrajcie rundę.';

    const startTransition = () => {
      this.runBrotherQuestTransition(
        brotherKey,
        brotherName,
        congratsLine,
        nextTaskLine,
        'ZADANIE 1/3 ZALICZONE!',
        'NASTĘPNE: ZAGRAJ W POKERA Z BR. ULRYKIEM'
      );
    };

    this.time.delayedCall(180, () => {
      if (this.isMapOpen && !this.isMapAnimating) {
        this.closeMap(startTransition);
      } else {
        startTransition();
      }
    });
  }

  completePokerRoundQuest() {
    if (this.freeRoamMode || this.questStage === 'wash_cups' || this.questStage === 'free_roam') return;
    this.questCelebrating = true;
    this.questStage = 'wash_cups';
    this.updateQuestHud();

    const brotherName = 'Br. Ulryk';
    const congratsLine = 'Gratulacje! Zadanie zaliczone — jedna runda w pokera za nami, ładnie rozegrane!';
    const nextTaskLine = `Następne zadanie (3/3): umyj wszystkie kubki z kisielem (${this.questWashedCups}/${this.questTotalCups})! Pierwszy kubek stoi tutaj w jadalni — kliknij go, żeby umyć w 3D.`;

    this.runBrotherQuestTransition(
      'ulryk',
      brotherName,
      congratsLine,
      nextTaskLine,
      'ZADANIE 2/3 ZALICZONE!',
      `NASTĘPNE: UMYJ KUBKI Z KISIELEM (${this.questWashedCups}/${this.questTotalCups})`
    );
  }

  completeWashCupsQuest() {
    if (this.freeRoamMode || this.questStage === 'free_roam') return;
    this.questCelebrating = true;
    this.questStage = 'free_roam';
    this.updateQuestHud();

    this.time.delayedCall(350, () => {
      this.cameras.main.fadeOut(520, 43, 22, 8);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('EndingCreditsScene', {
          preferredGuideSpeaker: this.preferredGuideSpeaker || 'ulryk'
        });
      });
    });
  }

  runBrotherQuestTransition(brotherKey, brotherName, firstLine, secondLine, bannerTitle = null, bannerSubtitle = null) {
    this.clearChoiceButtons();
    this.clearGuideRevealBanner();
    this.destroyShowcaseContainerNow();
    this.destroyUlrykSittingHotspot();
    this.jadalniaSittingActive = false;
    this.jadalniaCardModeActive = true;
    this.isRunningSequence = false;
    this.setMapUnlocked(false);

    const cfg = this.roomConfigs[this.currentLocationId] || this.roomConfigs.recepcja;
    const bgKey = this.resolveRoomBgKey(cfg);
    if (bgKey && this.textures.exists(bgKey) && this.roomBg) {
      this.roomBg.setTexture(bgKey);
      this.roomBg.setScale(1);
      this.roomBg.setDisplaySize(BASE_WIDTH, BASE_HEIGHT);
      this.roomBg.setPosition(BASE_WIDTH / 2, BASE_HEIGHT / 2);
    }

    this.syncRoomCupProp(this.currentLocationId);
    this.spawnCharacterPortrait(brotherKey);

    if (bannerTitle) {
      this.showGuideRevealBanner(bannerTitle, bannerSubtitle || 'NOWE ZADANIE W LEWYM GÓRNYM ROGU', 2100);
    }

    this.playDialogueQueue(
      [
        { speaker: brotherName, text: firstLine },
        { speaker: brotherName, text: secondLine }
      ],
      () => {
        this.questCelebrating = false;
        this.jadalniaCardModeActive = false;
        this.setMapUnlocked(true);
        if (this.currentLocationId === 'jadalnia') {
          this.enterJadalniaSittingMode();
        } else {
          const speakerKey = this.getRoomSpeakerKey(cfg);
          const dialoguesList = this.getRoomDialogues(cfg, speakerKey);
          this.enterSilentRevisitRoom(this.currentLocationId, speakerKey, dialoguesList);
        }
      }
    );
  }

  destroyUlrykSittingHotspot() {
    if (this.ulrykSittingHotspot) {
      this.ulrykSittingHotspot.destroy();
      this.ulrykSittingHotspot = null;
    }
    if (this.ulrykSittingHighlight) {
      this.ulrykSittingHighlight.destroy();
      this.ulrykSittingHighlight = null;
    }
    this.hideRoomTooltip();
  }

  enterJadalniaSittingMode() {
    this.clearChoiceButtons();
    this.clearGuideRevealBanner();
    this.destroyShowcaseContainerNow();
    this.destroyCharacterPortrait();
    this.destroyUlrykSittingHotspot();

    this.currentLocationId = 'jadalnia';
    this.updateBackgroundMusic();
    this.jadalniaSittingActive = true;
    this.jadalniaCardModeActive = false;
    this.isRunningSequence = false;
    this.setMapUnlocked(true);
    this.setDialogueVisible(false);

    const roomWidth = BASE_WIDTH;
    const roomHeight = BASE_HEIGHT;
    this.cameras.main.setBounds(0, 0, roomWidth, roomHeight);
    this.cameras.main.setScroll(0, 0);

    if (!this.ulrykJadalniaMissing && this.textures.exists('bg_ulryk_jadalnia') && this.roomBg) {
      this.roomBg.setTexture('bg_ulryk_jadalnia');
      const texImg = this.textures.get('bg_ulryk_jadalnia').getSourceImage();
      const natW = (texImg && texImg.naturalWidth) || (texImg && texImg.width) || roomWidth;
      const natH = (texImg && texImg.naturalHeight) || (texImg && texImg.height) || roomHeight;
      const scale = Math.max(roomWidth / natW, roomHeight / natH);
      this.roomBg.setScale(scale);
      this.roomBg.setPosition(roomWidth / 2, roomHeight / 2);
    }

    this.syncRoomCupProp('jadalnia');

    const cfg = this.roomConfigs.jadalnia;
    const speakerKey = 'ulryk';
    const dialoguesList = this.getRoomDialogues(cfg, speakerKey);
    this.showChoiceButtons(
      [
        {
          label: 'Co się robi w tym miejscu?',
          onSelect: () => {
            this.destroyUlrykSittingHotspot();
            this.jadalniaSittingActive = false;
            this.jadalniaCardModeActive = true;
            if (this.roomBg) {
              this.roomBg.setTexture(this.resolveRoomBgKey(cfg));
              this.roomBg.setScale(1);
              this.roomBg.setDisplaySize(roomWidth, roomHeight);
              this.roomBg.setPosition(roomWidth / 2, roomHeight / 2);
            }
            this.spawnCharacterPortrait(speakerKey);
            this.playDialogueQueue(dialoguesList, () => {
              this.jadalniaCardModeActive = false;
              this.enterJadalniaSittingMode();
            });
          }
        }
      ],
      { showDialogueBox: false }
    );

    const ux = roomWidth * 0.618;
    const uy = roomHeight * 0.612;
    const uw = roomWidth * 0.145;
    const uh = roomHeight * 0.565;

    const highlight = this.add.rectangle(ux, uy, uw, uh, 0xffdf70, 0)
      .setStrokeStyle(0, 0xfff2a6, 0)
      .setVisible(false)
      .setScrollFactor(1)
      .setDepth(8);

    const hotspot = this.add.rectangle(ux, uy, uw, uh, 0xffffff, 0.001)
      .setScrollFactor(1)
      .setDepth(9)
      .setInteractive({ useHandCursor: true });

    hotspot.on('pointerover', (pointer) => {
      if (!this.jadalniaSittingActive || this.isMapOpen || this.isPokerOpen || this.is3DMugOpen) return;
      this.roomTooltip.setText(fixPolishDiacritics('ZAGRAJ W KARTY'));
      this.roomTooltip.setVisible(true);
      this.positionTooltipNearPointer(pointer);
    });

    hotspot.on('pointermove', (pointer) => {
      if (!this.jadalniaSittingActive || !this.roomTooltip || !this.roomTooltip.visible) return;
      this.positionTooltipNearPointer(pointer);
    });

    hotspot.on('pointerout', () => {
      this.hideRoomTooltip();
    });

    hotspot.on('pointerdown', (pointer, localX, localY, event) => {
      if (event) event.stopPropagation();
      if (!this.jadalniaSittingActive || this.isMapOpen || this.isPokerOpen || this.is3DMugOpen) return;
      this.hideRoomTooltip();
      this.openJadalniaCardPrompt();
    });

    this.ulrykSittingHighlight = highlight;
    this.ulrykSittingHotspot = hotspot;
  }

  openJadalniaCardPrompt() {
    this.destroyUlrykSittingHotspot();
    this.jadalniaSittingActive = false;
    this.jadalniaCardModeActive = true;

    const cfg = this.roomConfigs.jadalnia;
    const roomWidth = BASE_WIDTH;
    const roomHeight = BASE_HEIGHT;
    const bgKey = this.resolveRoomBgKey(cfg);
    if (bgKey && this.textures.exists(bgKey) && this.roomBg) {
      this.roomBg.setTexture(bgKey);
      this.roomBg.setScale(1);
      this.roomBg.setDisplaySize(roomWidth, roomHeight);
      this.roomBg.setPosition(roomWidth / 2, roomHeight / 2);
    }

    this.spawnCharacterPortrait('ulryk');
    this.setDialogueVisible(true);
    this.showDialogue('Br. Ulryk', 'Co powiesz na partyjkę w pokera? Mogę potasować karty.');

    this.showChoiceButtons(
      [
        {
          label: 'Zagrajmy w karty!',
          onSelect: () => {
            if (!this.freeRoamMode && this.questStage === 'visit_rooms') {
              const visitedCount = this.questCompletedRooms.size;
              const totalRooms = this.questAllRoomIds.length;
              this.playDialogueQueue(
                [
                  {
                    speaker: 'Br. Ulryk',
                    text: `Najpierw odwiedź wszystkie pomieszczenia (${visitedCount}/${totalRooms}) i pogadaj w każdym z nich, a dopiero potem siadamy do kart!`
                  }
                ],
                () => {
                  this.jadalniaCardModeActive = false;
                  this.enterJadalniaSittingMode();
                }
              );
              return;
            }
            this.jadalniaCardModeActive = false;
            this.openPokerOverlay();
          }
        },
        {
          label: 'Nie ważne',
          onSelect: () => {
            this.jadalniaCardModeActive = false;
            this.enterJadalniaSittingMode();
          }
        }
      ],
      { showDialogueBox: true }
    );
  }

  openPokerOverlay() {
    if (this.isPokerOpen) return;
    this.closePokerOverlay(true);
    this.isPokerOpen = true;
    this.pokerRoundFinished = false;

    const host = document.createElement('div');
    host.id = 'poker-minigame-overlay';
    host.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:9999',
      'background-color:#120904',
      'background-image:linear-gradient(rgba(8, 4, 2, 0.56), rgba(8, 4, 2, 0.64)), url("assets/poker_bg.png")',
      'background-size:cover',
      'background-position:center',
      'background-repeat:no-repeat',
      'image-rendering:pixelated',
      'display:flex',
      'align-items:center',
      'justify-content:center'
    ].join(';');

    this.mountFallbackPokerCanvas(host);
    document.body.appendChild(host);
    this.pokerOverlayEl = host;
  }

  mountFallbackPokerCanvas(host) {
    const DECK_DIR = 'Talia_poker';
    const BACK_IMG = `${DECK_DIR}/rewers_Nuka_Cola.png`;
    const SUITS = ['pik', 'kier', 'karo', 'trefl'];
    const SUIT_SYMBOLS = { pik: '♠', kier: '♥', karo: '♦', trefl: '♣' };
    const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    const RANK_VALUE = {
      '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7,
      '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
    };

    const createDeck = () => {
      const deck = [];
      for (const s of SUITS) {
        for (const r of RANKS) {
          deck.push({
            rank: r,
            suit: s,
            val: RANK_VALUE[r],
            label: `${r}${SUIT_SYMBOLS[s]}`,
            img: `${DECK_DIR}/${r}_${s}.png`
          });
        }
      }
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      return deck;
    };

    const evaluate5 = (cards) => {
      const vals = cards.map((c) => c.val).sort((a, b) => b - a);
      const suits = cards.map((c) => c.suit);
      const isFlush = suits.every((s) => s === suits[0]);
      const uniqueVals = [...new Set(vals)];
      const isWheel = JSON.stringify(uniqueVals) === JSON.stringify([14, 5, 4, 3, 2]);
      const isStraight = uniqueVals.length === 5 && ((vals[0] - vals[4] === 4) || isWheel);

      const counts = {};
      vals.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
      const groups = Object.entries(counts)
        .map(([v, cnt]) => ({ val: Number(v), cnt }))
        .sort((a, b) => (b.cnt - a.cnt) || (b.val - a.val));

      const tieBreaker = groups.reduce((acc, g) => acc * 15 + g.val, 0);

      if (isFlush && isStraight) {
        const high = isWheel ? 5 : vals[0];
        return { score: 8 * 1e7 + high, name: high === 14 ? 'Poker królewski' : 'Poker' };
      }
      if (groups[0].cnt === 4) return { score: 7 * 1e7 + tieBreaker, name: 'Kareta' };
      if (groups[0].cnt === 3 && groups[1].cnt === 2) return { score: 6 * 1e7 + tieBreaker, name: 'Full' };
      if (isFlush) return { score: 5 * 1e7 + tieBreaker, name: 'Kolor' };
      if (isStraight) return { score: 4 * 1e7 + (isWheel ? 5 : vals[0]), name: 'Strit' };
      if (groups[0].cnt === 3) return { score: 3 * 1e7 + tieBreaker, name: 'Trójka' };
      if (groups[0].cnt === 2 && groups[1].cnt === 2) return { score: 2 * 1e7 + tieBreaker, name: 'Dwie pary' };
      if (groups[0].cnt === 2) return { score: 1 * 1e7 + tieBreaker, name: 'Para' };
      return { score: tieBreaker, name: 'Wysoka karta' };
    };

    const evaluateBestOf7 = (cards) => {
      if (cards.length < 5) return { score: 0, name: '—', best5: cards };
      let best = null;
      const n = cards.length;
      for (let a = 0; a < n - 4; a++) {
        for (let b = a + 1; b < n - 3; b++) {
          for (let c = b + 1; c < n - 2; c++) {
            for (let d = c + 1; d < n - 1; d++) {
              for (let e = d + 1; e < n; e++) {
                const combo = [cards[a], cards[b], cards[c], cards[d], cards[e]];
                const res = evaluate5(combo);
                if (!best || res.score > best.score) {
                  best = { ...res, best5: combo };
                }
              }
            }
          }
        }
      }
      return best;
    };

    const evaluatePreflopStrength = (hole) => {
      const [c1, c2] = hole;
      const high = Math.max(c1.val, c2.val);
      const low = Math.min(c1.val, c2.val);
      const isPair = c1.val === c2.val;
      const isSuited = c1.suit === c2.suit;
      const gap = high - low;
      return high + (isPair ? 14 : 0) + (isSuited ? 3 : 0) - Math.min(gap, 5);
    };

    const closeBtn = document.createElement('button');
    closeBtn.textContent = fixPolishDiacritics('X');
    closeBtn.style.cssText = [
      'position:fixed',
      'right:18px',
      'top:18px',
      'width:34px',
      'height:34px',
      'color:#fffdf7',
      'background:#7a2e22',
      'border:2px solid #ffd166',
      'border-radius:4px',
      'font-weight:bold',
      'font-size:15px',
      'cursor:pointer',
      'z-index:10001'
    ].join(';');
    closeBtn.addEventListener('click', () => {
      if (aiTimer) clearTimeout(aiTimer);
      this.closePokerOverlay();
    });

    const panel = document.createElement('div');
    panel.style.cssText = [
      'width:min(900px, 97vw)',
      'max-height:95vh',
      'overflow-y:auto',
      'padding:14px 18px',
      'background:rgba(24, 13, 6, 0.96)',
      'border:3px solid #ffd166',
      'border-radius:10px',
      'color:#fffdf7',
      'font-family:"JetBrains Mono", "Consolas", "Courier New", monospace;font-weight:700',
      'text-align:center',
      'box-shadow:0 12px 36px rgba(0,0,0,0.72)'
    ].join(';');

    const headerBar = document.createElement('div');
    headerBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;';

    const title = document.createElement('div');
    title.textContent = fixPolishDiacritics("TEXAS HOLD'EM — STOLIK W JADALNI (3 GRACZY + KRUPIER BR. ULRYK)");
    title.style.cssText = 'font-size:12px;color:#ffd166;';

    const potHud = document.createElement('div');
    potHud.style.cssText = 'font-size:12px;color:#fff3d6;background:rgba(255,209,102,0.14);padding:4px 12px;border:1px solid #ffd166;border-radius:6px;';

    headerBar.appendChild(title);
    headerBar.appendChild(potHud);

    const commentatorBox = document.createElement('div');
    commentatorBox.style.cssText = [
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'gap:12px',
      'background:rgba(46, 24, 10, 0.95)',
      'border:2px solid #ffd166',
      'border-radius:8px',
      'padding:8px 12px',
      'margin-bottom:10px',
      'text-align:left'
    ].join(';');

    const dealerBadge = document.createElement('div');
    dealerBadge.style.cssText = 'font-size:10px;color:#ffe6a3;background:rgba(255,209,102,0.12);border:1px solid rgba(255,209,102,0.5);border-radius:6px;padding:6px 10px;min-width:146px;text-align:center;line-height:1.45;';
    dealerBadge.innerHTML = '<strong style="color:#ffd166;">KRUPIER:</strong><br>Br. Ulryk<br><span style="font-size:9px;color:#d6c7a9;">(tasuje, rozdaje i prowadzi)</span>';

    const ulrykSpeechWrap = document.createElement('div');
    ulrykSpeechWrap.style.cssText = 'flex:1;';

    const ulrykSpeakerTag = document.createElement('div');
    ulrykSpeakerTag.textContent = fixPolishDiacritics('BR. ULRYK (KRUPIER) MÓWI:');
    ulrykSpeakerTag.style.cssText = 'font-size:10px;color:#ffd166;margin-bottom:3px;letter-spacing:0.5px;';

    const ulrykSpeechText = document.createElement('div');
    ulrykSpeechText.style.cssText = 'font-size:12px;color:#fffdf7;line-height:1.45;min-height:34px;';

    ulrykSpeechWrap.appendChild(ulrykSpeakerTag);
    ulrykSpeechWrap.appendChild(ulrykSpeechText);
    commentatorBox.appendChild(dealerBadge);
    commentatorBox.appendChild(ulrykSpeechWrap);

    const opponentsGrid = document.createElement('div');
    opponentsGrid.style.cssText = 'display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:12px;margin-bottom:10px;';

    const boardHeader = document.createElement('div');
    boardHeader.style.cssText = 'font-size:11px;color:#8be9fd;margin-bottom:4px;letter-spacing:1px;';
    const boardRow = document.createElement('div');
    boardRow.style.cssText = 'display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;margin-bottom:10px;padding:8px;background:rgba(19, 66, 37, 0.58);border:1px solid rgba(255,209,102,0.5);border-radius:8px;';

    const playerSection = document.createElement('div');
    playerSection.style.cssText = 'padding:8px 10px;border-radius:8px;background:rgba(255,209,102,0.07);border:1px solid rgba(255,209,102,0.45);margin-bottom:10px;';
    const playerHeader = document.createElement('div');
    playerHeader.style.cssText = 'font-size:11px;color:#ffd166;margin-bottom:6px;';
    const playerRow = document.createElement('div');
    playerRow.style.cssText = 'display:flex;gap:10px;justify-content:center;align-items:center;';
    playerSection.appendChild(playerHeader);
    playerSection.appendChild(playerRow);

    const controlsWrap = document.createElement('div');
    controlsWrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;align-items:center;';

    const betBtnsRow = document.createElement('div');
    betBtnsRow.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;';

    const raiseRow = document.createElement('div');
    raiseRow.style.cssText = 'display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;';

    const raiseSlider = document.createElement('input');
    raiseSlider.type = 'range';
    raiseSlider.style.cssText = 'width:150px;accent-color:#ffd166;cursor:pointer;';

    const raiseValLabel = document.createElement('span');
    raiseValLabel.style.cssText = 'font-size:11px;color:#ffd166;min-width:74px;';

    const newHandRow = document.createElement('div');
    newHandRow.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;';

    const SB_AMOUNT = 10;
    const BB_AMOUNT = 20;
    const seats = [
      { id: 'player', name: 'Ty', isHuman: true, skill: 'human', chips: 500, hole: [], streetBet: 0, totalHandBet: 0, folded: false, acted: false },
      { id: 'novice1', name: 'Kuba (początkujący)', isHuman: false, skill: 'novice', chips: 500, hole: [], streetBet: 0, totalHandBet: 0, folded: false, acted: false },
      { id: 'novice2', name: 'Zosia (początkująca)', isHuman: false, skill: 'novice', chips: 500, hole: [], streetBet: 0, totalHandBet: 0, folded: false, acted: false }
    ];

    let dealerIdx = 0;
    let deck = [];
    let community = [];
    let pot = 0;
    let street = 'preflop';
    let currentTurnIdx = 0;
    let aiTimer = null;

    const ulrykSay = (text) => {
      ulrykSpeechText.textContent = fixPolishDiacritics(`„${text}”`);
    };

    const makeCardNode = (card, faceUp, isPlaceholder = false, small = false) => {
      const w = small ? 58 : 74;
      const h = small ? 96 : 122;
      const wrap = document.createElement('div');
      wrap.style.cssText = [
        `width:${w}px`,
        `height:${h}px`,
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'border-radius:6px',
        isPlaceholder
          ? 'border:2px dashed rgba(255,209,102,0.35);background:rgba(0,0,0,0.22);'
          : 'border:1px solid rgba(255,209,102,0.42);background:rgba(0,0,0,0.18);'
      ].join(';');

      if (isPlaceholder) return wrap;

      const img = document.createElement('img');
      img.src = faceUp ? card.img : BACK_IMG;
      img.alt = faceUp ? card.label : 'Rewers Nuka Cola';
      img.style.cssText = [
        'max-width:100%',
        'max-height:100%',
        'width:auto',
        'height:auto',
        'object-fit:contain',
        'image-rendering:pixelated',
        'display:block',
        'user-select:none'
      ].join(';');
      img.onerror = () => {
        img.remove();
        wrap.style.background = faceUp ? '#fffdf7' : '#5e2318';
        wrap.style.color = faceUp && (card.suit === 'kier' || card.suit === 'karo') ? '#b82525' : '#1b1410';
        wrap.style.border = '2px solid #ffd166';
        wrap.style.fontSize = small ? '10px' : '12px';
        wrap.textContent = fixPolishDiacritics(faceUp ? card.label : 'NUKA');
      };

      wrap.appendChild(img);
      return wrap;
    };

    const makeBtn = (text, bg, color = '#fffdf7') => {
      const b = document.createElement('button');
      b.textContent = fixPolishDiacritics(text);
      b.style.cssText = `padding:8px 12px;background:${bg};color:${color};border:2px solid #ffd166;border-radius:6px;font-family:"JetBrains Mono", "Consolas", "Courier New", monospace;font-weight:700;font-size:11px;cursor:pointer;`;
      return b;
    };

    const btnFold = makeBtn('Fold (Pas)', '#7a2e22');
    const btnCheckCall = makeBtn('Check', '#2f5e38');
    const btnRaise = makeBtn('Bet / Raise', '#4a2610', '#ffd166');
    const btnAllIn = makeBtn('All-in', '#6b2c70');

    const btnNextHand = makeBtn('Następne rozdanie', '#2f5e38');
    const btnResetStacks = makeBtn('Nowa gra (po 500 żet.)', '#4a2610', '#ffd166');
    const btnLeave = makeBtn('Wróć do stolika', '#7a2e22');

    const streetNamesPL = {
      preflop: '1. PRE-FLOP (2 karty własne)',
      flop: '2. FLOP (3 karty wspólne)',
      turn: '3. TURN (4. karta wspólna)',
      river: '4. RIVER (5. karta wspólna)',
      showdown: 'SHOWDOWN (Odkrycie kart)',
      hand_over: 'KONIEC ROZDANIA'
    };

    const getHighestStreetBet = () => Math.max(...seats.map((s) => s.streetBet));
    const getActiveNotFolded = () => seats.filter((s) => !s.folded);
    const getSeatsAbleToAct = () => seats.filter((s) => !s.folded && s.chips > 0);

    const getRoleBadge = (seatIdx) => {
      const sbIdx = (dealerIdx + 1) % seats.length;
      const bbIdx = (dealerIdx + 2) % seats.length;
      const tags = [];
      if (seatIdx === dealerIdx) tags.push('BTN');
      if (seatIdx === sbIdx) tags.push('SB');
      if (seatIdx === bbIdx) tags.push('BB');
      return tags.length ? ` [${tags.join('/')}]` : '';
    };

    const updateUI = () => {
      const handActive = street !== 'showdown' && street !== 'hand_over';
      potHud.textContent = fixPolishDiacritics(`PULA NA STOLE: ${pot} żet.`);

      opponentsGrid.innerHTML = '';
      [1, 2].forEach((idx) => {
        const s = seats[idx];
        const isTurn = handActive && currentTurnIdx === idx && !s.folded && s.chips > 0;
        const cardBox = document.createElement('div');
        cardBox.style.cssText = [
          'padding:8px 10px',
          'border-radius:8px',
          s.folded
            ? 'background:rgba(0,0,0,0.22);border:1px solid rgba(255,255,255,0.14);opacity:0.55;'
            : isTurn
              ? 'background:rgba(255,209,102,0.18);border:2px solid #ffd166;'
              : 'background:rgba(255,255,255,0.04);border:1px solid rgba(255,209,102,0.3);'
        ].join(';');

        const nameEl = document.createElement('div');
        nameEl.style.cssText = 'font-size:10px;color:#ffe6a3;margin-bottom:2px;';
        nameEl.textContent = fixPolishDiacritics(`${s.name}${getRoleBadge(idx)}`);

        const infoEl = document.createElement('div');
        infoEl.style.cssText = 'font-size:9px;color:#d6c7a9;margin-bottom:5px;';
        infoEl.textContent = fixPolishDiacritics(s.folded
          ? `PAS | Żetony: ${s.chips}`
          : `Żetony: ${s.chips} | W rundzie: ${s.streetBet}`);

        const cardsRow = document.createElement('div');
        cardsRow.style.cssText = 'display:flex;gap:8px;justify-content:center;';
        const reveal = street === 'showdown' && !s.folded;
        s.hole.forEach((c) => {
          cardsRow.appendChild(makeCardNode(c, reveal, false, true));
        });

        cardBox.appendChild(nameEl);
        cardBox.appendChild(infoEl);
        cardBox.appendChild(cardsRow);
        opponentsGrid.appendChild(cardBox);
      });

      boardHeader.textContent = fixPolishDiacritics(`STÓŁ — ${streetNamesPL[street] || street}`);
      boardRow.innerHTML = '';
      for (let i = 0; i < 5; i++) {
        if (i < community.length) {
          boardRow.appendChild(makeCardNode(community[i], true, false, false));
        } else {
          boardRow.appendChild(makeCardNode(null, false, true, false));
        }
      }

      const me = seats[0];
      const myTurn = handActive && currentTurnIdx === 0 && !me.folded && me.chips > 0;
      playerSection.style.border = myTurn ? '2px solid #ffd166' : '1px solid rgba(255,209,102,0.4)';

      const myEval = evaluateBestOf7([...me.hole, ...community]);
      const handDesc = community.length >= 3
        ? ` | Najlepsze 5 z ${2 + community.length}: ${myEval.name}`
        : '';
      playerHeader.textContent = fixPolishDiacritics(`TY${getRoleBadge(0)} — Żetony: ${me.chips} | W rundzie: ${me.streetBet}${me.folded ? ' [SPASOWANO]' : handDesc}`);

      playerRow.innerHTML = '';
      me.hole.forEach((c) => {
        playerRow.appendChild(makeCardNode(c, true, false, false));
      });

      const highestBet = getHighestStreetBet();
      const toCall = Math.max(0, highestBet - me.streetBet);

      betBtnsRow.style.display = myTurn ? 'flex' : 'none';
      raiseRow.style.display = myTurn && me.chips > toCall ? 'flex' : 'none';
      newHandRow.style.display = !handActive ? 'flex' : 'none';

      if (myTurn) {
        if (toCall === 0) {
          btnCheckCall.textContent = fixPolishDiacritics('Check (Czekaj)');
          btnRaise.textContent = fixPolishDiacritics(`Bet ${raiseSlider.value}`);
        } else {
          const actualCall = Math.min(toCall, me.chips);
          btnCheckCall.textContent = fixPolishDiacritics(`Call ${actualCall} (Sprawdź)`);
          btnRaise.textContent = fixPolishDiacritics(`Raise do ${raiseSlider.value}`);
        }
      }

      if (!handActive) {
        const playersWithChips = seats.filter((s) => s.chips > 0).length;
        const canContinue = me.chips > 0 && playersWithChips >= 2;
        btnNextHand.style.display = canContinue ? 'inline-block' : 'none';
        btnResetStacks.style.display = !canContinue ? 'inline-block' : 'none';
        if (this.pokerRoundFinished) {
          btnLeave.style.background = '#2f5e38';
          btnLeave.style.color = '#ffd166';
          btnLeave.textContent = fixPolishDiacritics('Wróć do stolika (Zadanie zaliczone!)');
        }
      }
    };

    const syncSliderBounds = () => {
      const me = seats[0];
      const highest = getHighestStreetBet();
      const minTarget = highest === 0 ? BB_AMOUNT : highest + BB_AMOUNT;
      const maxTarget = me.streetBet + me.chips;

      if (maxTarget <= highest) {
        raiseSlider.min = String(maxTarget);
        raiseSlider.max = String(maxTarget);
        raiseSlider.value = String(maxTarget);
      } else {
        const clampedMin = Math.min(minTarget, maxTarget);
        raiseSlider.min = String(clampedMin);
        raiseSlider.max = String(maxTarget);
        raiseSlider.step = '10';
        raiseSlider.value = String(clampedMin);
      }
      raiseValLabel.textContent = fixPolishDiacritics(`${raiseSlider.value} żet.`);
    };

    raiseSlider.addEventListener('input', () => {
      raiseValLabel.textContent = fixPolishDiacritics(`${raiseSlider.value} żet.`);
      const toCall = Math.max(0, getHighestStreetBet() - seats[0].streetBet);
      btnRaise.textContent = fixPolishDiacritics(toCall === 0 ? `Bet ${raiseSlider.value}` : `Raise do ${raiseSlider.value}`);
    });

    const postChips = (seatIdx, amount) => {
      const s = seats[seatIdx];
      const actual = Math.min(amount, s.chips);
      s.chips -= actual;
      s.streetBet += actual;
      s.totalHandBet += actual;
      pot += actual;
      return actual;
    };

    const markPokerRoundDone = () => {
      this.pokerRoundFinished = true;
    };

    const finishHandSingleWinner = (winnerIdx, ulrykComment) => {
      if (aiTimer) clearTimeout(aiTimer);
      const winner = seats[winnerIdx];
      winner.chips += pot;
      pot = 0;
      street = 'hand_over';
      markPokerRoundDone();
      ulrykSay(`${ulrykComment} Runda zaliczona — kliknij „Wróć do stolika”, żeby przejść dalej!`);
      updateUI();
    };

    const runShowdown = () => {
      if (aiTimer) clearTimeout(aiTimer);
      while (community.length < 5 && deck.length > 0) {
        community.push(deck.pop());
      }
      street = 'showdown';
      markPokerRoundDone();

      const contenders = getActiveNotFolded().map((s) => ({
        seat: s,
        idx: seats.indexOf(s),
        evalRes: evaluateBestOf7([...s.hole, ...community])
      }));

      const bestScore = Math.max(...contenders.map((c) => c.evalRes.score));
      const winners = contenders.filter((c) => c.evalRes.score === bestScore);

      const share = Math.floor(pot / winners.length);
      const remainder = pot - share * winners.length;
      winners.forEach((w, i) => {
        w.seat.chips += share + (i === 0 ? remainder : 0);
      });

      const wonPot = pot;
      pot = 0;

      if (winners.length > 1) {
        const names = winners.map((w) => w.seat.name).join(' i ');
        ulrykSay(`Odkrywamy karty! Remis między: ${names} (${winners[0].evalRes.name}). Jako krupier dzielę pulę ${wonPot} żet. po równo! Runda zaliczona — kliknij „Wróć do stolika”.`);
      } else {
        const w = winners[0];
        if (w.idx === 0) {
          ulrykSay(`Odkrywamy karty! Wygrałeś tę partię i zgarniasz ${wonPot} żet.! Twój układ: ${w.evalRes.name}. Brawo! Runda zaliczona — kliknij „Wróć do stolika”.`);
        } else {
          ulrykSay(`Odkrywamy karty! Tym razem wygrywa ${w.seat.name} i zgarnia ${wonPot} żet. z układem: ${w.evalRes.name}! Runda zaliczona — kliknij „Wróć do stolika”.`);
        }
      }

      updateUI();
    };

    const findNextSeatToAct = (fromIdx) => {
      const highest = getHighestStreetBet();
      for (let step = 1; step <= seats.length; step++) {
        const idx = (fromIdx + step) % seats.length;
        const s = seats[idx];
        if (!s.folded && s.chips > 0 && (!s.acted || s.streetBet < highest)) {
          return idx;
        }
      }
      return -1;
    };

    const advanceStreetOrShowdown = () => {
      seats.forEach((s) => {
        s.streetBet = 0;
        s.acted = false;
      });

      if (street === 'preflop') {
        street = 'flop';
        community.push(deck.pop(), deck.pop(), deck.pop());
      } else if (street === 'flop') {
        street = 'turn';
        community.push(deck.pop());
      } else if (street === 'turn') {
        street = 'river';
        community.push(deck.pop());
      } else if (street === 'river') {
        runShowdown();
        return;
      }

      const ableToAct = getSeatsAbleToAct();
      if (ableToAct.length <= 1) {
        ulrykSay(`Wszyscy na all-inie — wykładam kolejne karty na stół (${streetNamesPL[street]})!`);
        updateUI();
        aiTimer = setTimeout(advanceStreetOrShowdown, 950);
        return;
      }

      const firstIdx = findNextSeatToAct(dealerIdx);
      if (firstIdx === -1) {
        advanceStreetOrShowdown();
        return;
      }

      currentTurnIdx = firstIdx;
      const actor = seats[currentTurnIdx];
      syncSliderBounds();
      updateUI();

      const streetLabel = street === 'flop' ? 'flopa (3 karty)' : street === 'turn' ? 'turna (4. kartę)' : 'rivera (5. kartę)';
      if (currentTurnIdx === 0) {
        ulrykSay(`Wykładam ${streetLabel} na stół. Teraz Twoja kolej!`);
      } else {
        ulrykSay(`Wykładam ${streetLabel} na stół. Zaczyna ${actor.name}...`);
        scheduleBotTurn(currentTurnIdx);
      }
    };

    const proceedToNextActor = (lastActorIdx) => {
      const remaining = getActiveNotFolded();
      if (remaining.length === 1) {
        const loneWinnerIdx = seats.indexOf(remaining[0]);
        if (loneWinnerIdx === 0) {
          finishHandSingleWinner(0, `Wszyscy spasowali! Wygrałeś pulę ${pot} żet. bez pokazywania kart!`);
        } else {
          finishHandSingleWinner(loneWinnerIdx, `Wszyscy spasowali — ${remaining[0].name} wygrywa i zgarnia pulę ${pot} żet.!`);
        }
        return;
      }

      const nextIdx = findNextSeatToAct(lastActorIdx);
      if (nextIdx === -1) {
        advanceStreetOrShowdown();
        return;
      }

      currentTurnIdx = nextIdx;
      syncSliderBounds();
      updateUI();

      if (currentTurnIdx === 0) {
        const toCall = Math.max(0, getHighestStreetBet() - seats[0].streetBet);
        ulrykSay(
          toCall > 0
            ? `Teraz Twoja kolej! Do wyrównania masz ${toCall} żet. (Call, Raise albo Fold).`
            : 'Teraz Twoja kolej! Możesz zaczekać (Check) albo postawić zakład (Bet).'
        );
      } else {
        scheduleBotTurn(currentTurnIdx);
      }
    };

    const scheduleBotTurn = (botIdx) => {
      if (aiTimer) clearTimeout(aiTimer);
      aiTimer = setTimeout(() => {
        if (street === 'showdown' || street === 'hand_over') return;
        const bot = seats[botIdx];
        if (bot.folded || bot.chips <= 0) {
          proceedToNextActor(botIdx);
          return;
        }

        const highest = getHighestStreetBet();
        const toCall = Math.max(0, highest - bot.streetBet);

        const strength = street === 'preflop'
          ? evaluatePreflopStrength(bot.hole)
          : (evaluateBestOf7([...bot.hole, ...community]).score / 1e7) * 6 + 10;

        bot.acted = true;

        if (toCall > 0) {
          const tooExpensive = toCall > bot.chips * 0.65;
          if ((tooExpensive && strength < 16) || (strength < 10 && toCall >= BB_AMOUNT * 2 && Math.random() < 0.55)) {
            bot.folded = true;
            ulrykSay(`${bot.name} pasuje (Fold) i oddaje karty.`);
            updateUI();
            setTimeout(() => proceedToNextActor(botIdx), 550);
            return;
          }

          if (strength >= 21 && bot.chips > toCall + BB_AMOUNT && Math.random() < 0.15) {
            const raiseExtra = Math.min(bot.chips - toCall, BB_AMOUNT);
            postChips(botIdx, toCall + raiseExtra);
            seats.forEach((s, i) => {
              if (i !== botIdx && !s.folded && s.chips > 0) s.acted = false;
            });
            ulrykSay(`${bot.name} odważnie podbija (Raise) do ${bot.streetBet} żet.!`);
            updateUI();
            setTimeout(() => proceedToNextActor(botIdx), 600);
            return;
          }

          const paid = postChips(botIdx, toCall);
          ulrykSay(`${bot.name} sprawdza za ${paid} żet. (Call).`);
          updateUI();
          setTimeout(() => proceedToNextActor(botIdx), 550);
        } else {
          if (strength >= 17 && bot.chips >= BB_AMOUNT && Math.random() < 0.22) {
            const betAmt = Math.min(bot.chips, BB_AMOUNT);
            postChips(botIdx, betAmt);
            seats.forEach((s, i) => {
              if (i !== botIdx && !s.folded && s.chips > 0) s.acted = false;
            });
            ulrykSay(`${bot.name} stawia zakład ${betAmt} żet. (Bet)!`);
            updateUI();
            setTimeout(() => proceedToNextActor(botIdx), 600);
          } else {
            ulrykSay(`${bot.name} czeka (Check).`);
            updateUI();
            setTimeout(() => proceedToNextActor(botIdx), 500);
          }
        }
      }, 720);
    };

    btnFold.addEventListener('click', () => {
      if (currentTurnIdx !== 0 || street === 'showdown' || street === 'hand_over') return;
      seats[0].folded = true;
      seats[0].acted = true;
      ulrykSay('Spasowałeś (Fold). Odbieram Twoje karty, gramy dalej!');
      updateUI();
      setTimeout(() => proceedToNextActor(0), 500);
    });

    btnCheckCall.addEventListener('click', () => {
      if (currentTurnIdx !== 0 || street === 'showdown' || street === 'hand_over') return;
      const toCall = Math.max(0, getHighestStreetBet() - seats[0].streetBet);
      seats[0].acted = true;

      if (toCall === 0) {
        ulrykSay('Zaczekałeś (Check). Zobaczmy, co zrobią Kuba i Zosia.');
      } else {
        const paid = postChips(0, toCall);
        ulrykSay(`Sprawdziłeś za ${paid} żet. (Call).`);
      }

      updateUI();
      setTimeout(() => proceedToNextActor(0), 450);
    });

    btnRaise.addEventListener('click', () => {
      if (currentTurnIdx !== 0 || street === 'showdown' || street === 'hand_over') return;
      const targetBet = Number(raiseSlider.value);
      const diff = Math.max(0, targetBet - seats[0].streetBet);
      if (diff <= 0) return;

      const wasBet = getHighestStreetBet() === 0;
      postChips(0, diff);
      seats[0].acted = true;
      seats.forEach((s, i) => {
        if (i !== 0 && !s.folded && s.chips > 0) s.acted = false;
      });

      ulrykSay(
        wasBet
          ? `Postawiłeś ${seats[0].streetBet} żet. (Bet)!`
          : `Podbiłeś stawkę do ${seats[0].streetBet} żet. (Raise)!`
      );
      updateUI();
      setTimeout(() => proceedToNextActor(0), 450);
    });

    btnAllIn.addEventListener('click', () => {
      if (currentTurnIdx !== 0 || seats[0].chips <= 0 || street === 'showdown' || street === 'hand_over') return;
      const allAmt = seats[0].chips;
      const prevHighest = getHighestStreetBet();
      postChips(0, allAmt);
      seats[0].acted = true;
      if (seats[0].streetBet > prevHighest) {
        seats.forEach((s, i) => {
          if (i !== 0 && !s.folded && s.chips > 0) s.acted = false;
        });
      }
      ulrykSay(`Wchodzisz ALL-IN za ${allAmt} żet.! Ale emocje przy stole!`);
      updateUI();
      setTimeout(() => proceedToNextActor(0), 500);
    });

    const startNewHand = (resetAll = false) => {
      if (aiTimer) clearTimeout(aiTimer);
      if (resetAll) {
        seats.forEach((s) => { s.chips = 500; });
        dealerIdx = 0;
      } else {
        for (let step = 1; step <= seats.length; step++) {
          const cand = (dealerIdx + step) % seats.length;
          if (seats[cand].chips > 0) {
            dealerIdx = cand;
            break;
          }
        }
      }

      deck = createDeck();
      community = [];
      pot = 0;
      street = 'preflop';

      seats.forEach((s) => {
        s.streetBet = 0;
        s.totalHandBet = 0;
        s.acted = false;
        if (s.chips <= 0) {
          s.folded = true;
          s.hole = [];
        } else {
          s.folded = false;
          s.hole = [deck.pop(), deck.pop()];
        }
      });

      const sbIdx = (dealerIdx + 1) % seats.length;
      const bbIdx = (dealerIdx + 2) % seats.length;
      const utgIdx = dealerIdx;

      postChips(sbIdx, SB_AMOUNT);
      postChips(bbIdx, BB_AMOUNT);

      currentTurnIdx = utgIdx;
      syncSliderBounds();
      updateUI();

      const dealerName = seats[dealerIdx].name;
      const starterName = seats[currentTurnIdx].name;
      if (currentTurnIdx === 0) {
        ulrykSay(`Potasowałem i rozdałem po 2 karty! Button ma ${dealerName}, ciemne wpłacone — teraz Twoja kolej!`);
      } else {
        ulrykSay(`Potasowałem i rozdałem po 2 karty! Button ma ${dealerName}, ciemne wpłacone — zaczyna ${starterName}.`);
        scheduleBotTurn(currentTurnIdx);
      }
    };

    btnNextHand.addEventListener('click', () => startNewHand(false));
    btnResetStacks.addEventListener('click', () => startNewHand(true));
    btnLeave.addEventListener('click', () => {
      if (aiTimer) clearTimeout(aiTimer);
      this.closePokerOverlay();
    });

    betBtnsRow.appendChild(btnFold);
    betBtnsRow.appendChild(btnCheckCall);
    betBtnsRow.appendChild(btnRaise);
    betBtnsRow.appendChild(btnAllIn);

    raiseRow.appendChild(raiseSlider);
    raiseRow.appendChild(raiseValLabel);

    newHandRow.appendChild(btnNextHand);
    newHandRow.appendChild(btnResetStacks);
    newHandRow.appendChild(btnLeave);

    controlsWrap.appendChild(betBtnsRow);
    controlsWrap.appendChild(raiseRow);
    controlsWrap.appendChild(newHandRow);

    panel.appendChild(headerBar);
    panel.appendChild(commentatorBox);
    panel.appendChild(opponentsGrid);
    panel.appendChild(boardHeader);
    panel.appendChild(boardRow);
    panel.appendChild(playerSection);
    panel.appendChild(controlsWrap);

    host.appendChild(panel);
    host.appendChild(closeBtn);
    this.pokerCleanup = () => {
      if (aiTimer) clearTimeout(aiTimer);
    };
    startNewHand(true);
  }

  closePokerOverlay(silent = false) {
    if (this.pokerCleanup) {
      this.pokerCleanup();
      this.pokerCleanup = null;
    }
    const wasRoundFinished = Boolean(this.pokerRoundFinished);
    this.isPokerOpen = false;
    this.pokerRoundFinished = false;
    this.questCelebrating = false;

    if (this.pokerOverlayEl && this.pokerOverlayEl.parentNode) {
      this.pokerOverlayEl.parentNode.removeChild(this.pokerOverlayEl);
    }
    this.pokerOverlayEl = null;

    if (silent) return;

    if (wasRoundFinished && !this.freeRoamMode && this.questStage !== 'wash_cups' && this.questStage !== 'free_roam') {
      this.questStage = 'play_poker';
      this.completePokerRoundQuest();
      return;
    }

    if (this.currentLocationId === 'jadalnia') {
      this.enterJadalniaSittingMode();
    }
  }

  setup3DMugMessageListener() {
    if (this.mug3DMessageHandler) {
      window.removeEventListener('message', this.mug3DMessageHandler);
    }
    this.mug3DMessageHandler = (event) => {
      const data = event && event.data;
      if (!data || typeof data.type !== 'string') return;
      if (data.type === 'POKER_ROUND_COMPLETED') {
        this.pokerRoundFinished = true;
        this.closePokerOverlay();
        return;
      }
      if (data.type === 'MUG_3D_WASHED') {
        this.close3DMugOverlay();
        this.clearChoiceButtons();
        this.destroyKitchenCupProp();

        const activeCupIdx = this.cupSequence.indexOf(this.currentLocationId);
        if (!this.freeRoamMode && this.questStage !== 'free_roam' && activeCupIdx === this.cupSequenceIndex && activeCupIdx !== -1) {
          this.cupSequenceIndex += 1;
          this.questWashedCups = Math.min(this.questTotalCups, this.cupSequenceIndex);
          if (this.cupSequenceIndex >= this.cupSequence.length) {
            if (this.freeRoamMode || this.questStage === 'free_roam') {
              this.cupSequenceIndex = 0;
              this.allCupsWashed = false;
            } else {
              this.allCupsWashed = true;
            }
          }
        } else if (this.questStage === 'wash_cups') {
          this.questWashedCups = Math.min(this.questTotalCups, this.questWashedCups + 1);
          if (this.questWashedCups >= this.questTotalCups) {
            this.allCupsWashed = true;
          }
        }
        this.updateQuestHud();

        if (!this.freeRoamMode && this.allCupsWashed) {
          this.completeWashCupsQuest();
          return;
        }

        const nextCupRoom = this.cupSequence[this.cupSequenceIndex] || null;
        const nextRoomLabelMap = {
          jadalnia: 'Jadalni',
          aula: 'Auli',
          recepcja: 'Recepcji',
          salonik: 'Saloniku'
        };

        const inFreeRoam = this.freeRoamMode || this.questStage === 'free_roam';
        const statusMessage = inFreeRoam
          ? 'Kubek lśni czystością! Stoi na swoim miejscu — w każdej chwili możesz go umyć ponownie.'
          : `Kubek z tego miejsca zniknął i pojawił się w: ${nextRoomLabelMap[nextCupRoom] || nextCupRoom}.`;

        const cfg = this.roomConfigs[this.currentLocationId] || this.roomConfigs.aula;
        const speakerKey = this.currentLocationId === 'jadalnia' ? 'ulryk' : this.getRoomSpeakerKey(cfg);
        const speakerName = speakerKey === 'albert' ? 'Br. Albert' : 'Br. Ulryk';
        const dialoguesList = this.getRoomDialogues(cfg, speakerKey);
        if (this.currentLocationId === 'jadalnia') {
          this.destroyUlrykSittingHotspot();
          this.jadalniaSittingActive = false;
          this.jadalniaCardModeActive = true;
          if (this.roomBg) {
            this.roomBg.setTexture(this.resolveRoomBgKey(cfg));
            this.roomBg.setScale(1);
            this.roomBg.setDisplaySize(BASE_WIDTH, BASE_HEIGHT);
            this.roomBg.setPosition(BASE_WIDTH / 2, BASE_HEIGHT / 2);
          }
          this.spawnCharacterPortrait('ulryk');
        }
        this.playDialogueQueue(
          [
            {
              speaker: speakerName,
              text: statusMessage
            }
          ],
          () => {
            this.jadalniaCardModeActive = false;
            this.enterSilentRevisitRoom(this.currentLocationId, speakerKey, dialoguesList);
          }
        );
      } else if (data.type === 'MUG_3D_CLOSED') {
        this.close3DMugOverlay();
      }
    };
    window.addEventListener('message', this.mug3DMessageHandler);
  }

  open3DMugOverlay() {
    if (this.is3DMugOpen) return;
    this.close3DMugOverlay();
    this.is3DMugOpen = true;

    const host = document.createElement('div');
    host.id = 'mug-3d-overlay';
    host.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:9999',
      'background-color:#1c1008',
      'background-image:linear-gradient(rgba(12, 7, 4, 0.34), rgba(12, 7, 4, 0.42)), url("assets/zlew_kuchnia.png")',
      'background-size:cover',
      'background-position:center',
      'background-repeat:no-repeat',
      'display:flex',
      'align-items:center',
      'justify-content:center'
    ].join(';');

    const iframe = document.createElement('iframe');
    iframe.src = 'kubek_kisiel.html';
    iframe.style.cssText = [
      'width:100%',
      'height:100%',
      'border:none',
      'background:transparent'
    ].join(';');

    iframe.addEventListener('load', () => {
      try {
        const docText = iframe.contentDocument && iframe.contentDocument.body
          ? iframe.contentDocument.body.innerText.trim()
          : '';
        if (docText.startsWith('404') || docText.toLowerCase().includes('cannot get')) {
          iframe.remove();
          this.mountFallback3DMugCanvas(host);
        }
      } catch (_) {}
    });

    iframe.addEventListener('error', () => {
      iframe.remove();
      this.mountFallback3DMugCanvas(host);
    });

    host.appendChild(iframe);
    document.body.appendChild(host);
    this.mug3DOverlayEl = host;
  }

  mountFallback3DMugCanvas(host) {
    const closeBtn = document.createElement('button');
    closeBtn.textContent = 'X';
    closeBtn.style.cssText = [
      'position:fixed',
      'right:18px',
      'top:18px',
      'width:34px',
      'height:34px',
      'color:#fffdf7',
      'background:#7a2e22',
      'border:2px solid #ffd166',
      'border-radius:4px',
      'font-weight:bold',
      'font-size:15px',
      'cursor:pointer'
    ].join(';');
    closeBtn.addEventListener('click', () => this.close3DMugOverlay());

    const hint = document.createElement('div');
    hint.textContent = 'Klikaj plamy kisielu (3), aby umyć kubek 3D!';
    hint.style.cssText = [
      'position:fixed',
      'left:16px',
      'bottom:16px',
      'padding:10px 14px',
      'color:#fffdf7',
      'background:rgba(43, 22, 8, 0.94)',
      'border:2px solid #ffd166',
      'border-radius:6px',
      'font-family:"JetBrains Mono", "Consolas", "Courier New", monospace;font-weight:700',
      'font-size:12px'
    ].join(';');

    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 360;
    c.style.cssText = 'max-width:92vw;max-height:80vh;cursor:pointer;';
    const ctx = c.getContext('2d');

    const stains = [
      { x: 240, y: 195, r: 22, cleaned: false },
      { x: 205, y: 215, r: 15, cleaned: false },
      { x: 278, y: 205, r: 17, cleaned: false }
    ];
    let angle = 0;
    let rafId = 0;

    const sinkImg = new Image();
    sinkImg.src = 'assets/zlew_kuchnia.png';

    const draw = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      if (sinkImg.complete && sinkImg.naturalWidth > 0) {
        const scale = Math.max(c.width / sinkImg.naturalWidth, c.height / sinkImg.naturalHeight);
        const dw = sinkImg.naturalWidth * scale;
        const dh = sinkImg.naturalHeight * scale;
        const dx = (c.width - dw) / 2;
        const dy = (c.height - dh) / 2;
        ctx.drawImage(sinkImg, dx, dy, dw, dh);
        ctx.fillStyle = 'rgba(14, 8, 4, 0.36)';
        ctx.fillRect(0, 0, c.width, c.height);
      }
      angle += 0.025;
      const sway = Math.sin(angle) * 14;

      ctx.strokeStyle = '#e6e2e2';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(298 + sway, 212, 34, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();

      ctx.fillStyle = '#f0eeee';
      ctx.strokeStyle = '#3b200e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(176 + sway, 136, 128, 152, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#cfcaca';
      ctx.beginPath();
      ctx.ellipse(240 + sway, 146, 56, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      stains.forEach((s) => {
        if (s.cleaned) return;
        ctx.fillStyle = '#c81d64';
        ctx.beginPath();
        ctx.arc(s.x + sway, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      rafId = requestAnimationFrame(draw);
    };
    draw();

    c.addEventListener('click', (e) => {
      const rect = c.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * c.width;
      const sy = ((e.clientY - rect.top) / rect.height) * c.height;
      const sway = Math.sin(angle) * 14;
      const target = stains.find((s) => !s.cleaned && Math.hypot(sx - (s.x + sway), sy - s.y) <= s.r + 14)
        || stains.find((s) => !s.cleaned);
      if (target) {
        target.cleaned = true;
        const left = stains.filter((s) => !s.cleaned).length;
        if (left > 0) {
          hint.textContent = `Zostało plam: ${left} — klikaj dalej!`;
        } else {
          cancelAnimationFrame(rafId);
          window.postMessage({ type: 'MUG_3D_WASHED' }, '*');
        }
      }
    });

    host.appendChild(c);
    host.appendChild(hint);
    host.appendChild(closeBtn);
    this.fallbackCleanup = () => cancelAnimationFrame(rafId);
  }

  close3DMugOverlay() {
    this.is3DMugOpen = false;
    if (this.fallbackCleanup) {
      this.fallbackCleanup();
      this.fallbackCleanup = null;
    }
    if (this.mug3DOverlayEl && this.mug3DOverlayEl.parentNode) {
      this.mug3DOverlayEl.parentNode.removeChild(this.mug3DOverlayEl);
    }
    this.mug3DOverlayEl = null;
  }

  destroyKitchenCupProp() {
    if (this.cupTableProp) {
      this.cupTableProp.destroy();
      this.cupTableProp = null;
    }
  }

  buildOutlinedCupTexture() {
    if (this.textures.exists('kubek_kisiel_outlined')) return 'kubek_kisiel_outlined';
    if (this.kubekKisielMissing || !this.textures.exists('kubek_kisiel_clean')) return null;

    const srcImg = this.textures.get('kubek_kisiel_clean').getSourceImage();
    const pad = 4;
    const w = srcImg.width + pad * 2;
    const h = srcImg.height + pad * 2;

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = w;
    srcCanvas.height = h;
    const sCtx = srcCanvas.getContext('2d');
    sCtx.imageSmoothingEnabled = false;
    sCtx.drawImage(srcImg, pad, pad);

    const sData = sCtx.getImageData(0, 0, w, h).data;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const oCtx = outCanvas.getContext('2d');
    oCtx.imageSmoothingEnabled = false;
    const outImg = oCtx.createImageData(w, h);
    const oData = outImg.data;

    const alphaAt = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return 0;
      return sData[(y * w + x) * 4 + 3];
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const a = sData[i + 3];
        if (a > 40) {
          oData[i] = sData[i];
          oData[i + 1] = sData[i + 1];
          oData[i + 2] = sData[i + 2];
          oData[i + 3] = a;
        } else {
          const hasNeighbor =
            alphaAt(x - 1, y) > 40 ||
            alphaAt(x + 1, y) > 40 ||
            alphaAt(x, y - 1) > 40 ||
            alphaAt(x, y + 1) > 40 ||
            alphaAt(x - 1, y - 1) > 40 ||
            alphaAt(x + 1, y - 1) > 40 ||
            alphaAt(x - 1, y + 1) > 40 ||
            alphaAt(x + 1, y + 1) > 40;
          if (hasNeighbor) {
            oData[i] = 28;
            oData[i + 1] = 14;
            oData[i + 2] = 6;
            oData[i + 3] = 255;
          }
        }
      }
    }

    oCtx.putImageData(outImg, 0, 0);
    const tex = this.textures.createCanvas('kubek_kisiel_outlined', w, h);
    tex.context.imageSmoothingEnabled = false;
    tex.context.drawImage(outCanvas, 0, 0);
    tex.refresh();
    return 'kubek_kisiel_outlined';
  }

  // ---------- MUZYKA W TLE ----------
  // aula -> aula_music, kaplica/kościół -> cisza, każde inne pomieszczenie -> muzyka (bg_music)
  getBackgroundMusicKeyForRoom(roomId) {
    if (roomId === 'kaplica' || roomId === 'kosciol') return null;
    if (roomId === 'aula') return 'aula_music';
    return 'bg_music';
  }

  updateBackgroundMusic() {
    const key = this.getBackgroundMusicKeyForRoom(this.currentLocationId);
    if (this.bgMusicKey === key && (key === null || (this.bgMusic && this.bgMusic.isPlaying))) return;

    if (this.sound.locked) {
      // przeglądarka blokuje dźwięk do pierwszego kliknięcia — zagramy zaraz po odblokowaniu
      if (!this.bgMusicUnlockHooked) {
        this.bgMusicUnlockHooked = true;
        this.sound.once('unlocked', () => {
          this.bgMusicUnlockHooked = false;
          this.bgMusicKey = undefined;
          this.updateBackgroundMusic();
        });
      }
      return;
    }

    this.fadeOutBackgroundMusic();
    this.bgMusicKey = key;
    if (!key || !this.cache.audio.exists(key)) return;

    const targetVolume = BACKGROUND_MUSIC_VOLUME;
    const music = this.sound.add(key, { loop: true, volume: 0 });
    this.bgMusic = music;
    music.play();
    this.tweens.add({ targets: music, volume: targetVolume, duration: 900 });
  }

  fadeOutBackgroundMusic() {
    const old = this.bgMusic;
    this.bgMusic = null;
    if (!old) return;
    this.bgMusicFading = this.bgMusicFading || [];
    this.bgMusicFading.push(old);
    this.tweens.add({
      targets: old,
      volume: 0,
      duration: 600,
      onComplete: () => {
        old.stop();
        old.destroy();
        this.bgMusicFading = this.bgMusicFading.filter((m) => m !== old);
      }
    });
  }

  stopBackgroundMusic() {
    (this.bgMusicFading || []).forEach((m) => {
      m.stop();
      m.destroy();
    });
    this.bgMusicFading = [];
    if (this.bgMusic) {
      this.bgMusic.stop();
      this.bgMusic.destroy();
      this.bgMusic = null;
    }
    this.bgMusicKey = undefined;
  }

  getActiveCupPositionForRoom(roomId) {
    const positions = {
      jadalnia: { x: 465, y: 295 },
      aula: { x: 402, y: 245 },
      recepcja: { x: 486, y: 344 },
      salonik: { x: 560, y: 326 }
    };

    // Swobodna gra: kubki stoją na stałych miejscach w każdym pokoju i można je myć w nieskończoność.
    if (this.freeRoamMode || this.questStage === 'free_roam') {
      return positions[roomId] || null;
    }

    if (this.allCupsWashed) return null;
    if (this.questStage !== 'wash_cups') return null;
    const activeTargetRoom = this.cupSequence[this.cupSequenceIndex];
    if (roomId !== activeTargetRoom) return null;
    return positions[roomId] || null;
  }

  syncRoomCupProp(roomId) {
    const pos = this.getActiveCupPositionForRoom(roomId);
    if (!pos) {
      this.destroyKitchenCupProp();
      return;
    }
    this.spawnCupAt(pos.x, pos.y);
  }

  spawnCupAt(cupX, cupY) {
    this.destroyKitchenCupProp();

    const cupContainer = this.add.container(cupX, cupY)
      .setScrollFactor(1)
      .setDepth(6);
    this.cupTableProp = cupContainer;

    const tableShadow = this.add.ellipse(0, 18, 35, 9, 0x2b1406, 0.42);
    cupContainer.add(tableShadow);

    const clickGlow = this.add.circle(0, 0, 29, 0xfff3b0, 0)
      .setStrokeStyle(2.5, 0xffe082, 0);
    cupContainer.add(clickGlow);

    const outlinedKey = this.buildOutlinedCupTexture();
    const hasCupImage = Boolean(outlinedKey) || (!this.kubekKisielMissing && this.textures.exists('kubek_kisiel_clean'));

    if (hasCupImage) {
      const cupSprite = this.add.image(0, 0, outlinedKey || 'kubek_kisiel_clean');
      const targetH = 45;
      const sc = targetH / Math.max(1, cupSprite.height);
      cupSprite.setScale(sc);
      cupContainer.add(cupSprite);
    } else {
      const mugBody = this.add.rectangle(0, 2, 34, 38, 0xfaf6ee, 1)
        .setStrokeStyle(3, 0x1c0e06, 1);
      const mugHandle = this.add.rectangle(19, 2, 10, 20, 0xfaf6ee, 0)
        .setStrokeStyle(4, 0x1c0e06, 1);
      cupContainer.add([mugHandle, mugBody]);
    }

    const hitZone = this.add.circle(0, 0, 30, 0xffffff, 0.001)
      .setInteractive({ useHandCursor: true });
    cupContainer.add(hitZone);

    hitZone.on('pointerover', () => {
      this.tweens.killTweensOf(clickGlow);
      clickGlow.setScale(1.05).setAlpha(0.35);
    });

    hitZone.on('pointerout', () => {
      this.tweens.killTweensOf(clickGlow);
      clickGlow.setAlpha(0);
    });

    hitZone.on('pointerdown', (pointer, localX, localY, event) => {
      if (event) event.stopPropagation();
      this.tweens.killTweensOf(clickGlow);
      clickGlow.setScale(0.9).setAlpha(0.5);
      this.tweens.add({
        targets: clickGlow,
        scale: 1.3,
        alpha: 0,
        duration: 240,
        ease: 'Quad.easeOut',
        onComplete: () => this.open3DMugOverlay()
      });
    });
  }

  clearGuideRevealBanner() {
    if (this.guideRevealTimer) {
      this.guideRevealTimer.remove(false);
      this.guideRevealTimer = null;
    }
    if (this.guideRevealTween) {
      this.guideRevealTween.remove();
      this.guideRevealTween = null;
    }
    if (this.guideRevealContainer) {
      this.guideRevealContainer.destroy();
      this.guideRevealContainer = null;
    }
  }

  showGuideRevealBanner(titleText, subtitleText, durationMs = 1550, onDone = null) {
    this.clearGuideRevealBanner();

    const cx = BASE_WIDTH / 2;
    const cy = 225;
    const container = this.add.container(cx, cy)
      .setScrollFactor(0)
      .setDepth(35)
      .setScale(0.65)
      .setAlpha(0);

    const glow = this.add.rectangle(0, 0, 456, 94, 0xffd166, 0.25);
    const box = this.add.rectangle(0, 0, 444, 82, 0x2b1608, 0.96)
      .setStrokeStyle(3, 0xffd166, 1);
    const sub = this.add.text(0, -16, fixPolishDiacritics(subtitleText), {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '12px',
      color: '#ffe6a3'
    }).setOrigin(0.5);
    const title = this.add.text(0, 11, fixPolishDiacritics(titleText), {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '20px',
      color: '#ffd166'
    }).setOrigin(0.5);

    container.add([glow, box, sub, title]);
    this.guideRevealContainer = container;

    this.tweens.add({
      targets: container,
      alpha: 1,
      scale: 1,
      duration: 210,
      ease: 'Back.easeOut'
    });

    this.guideRevealTween = this.tweens.add({
      targets: glow,
      alpha: { from: 0.2, to: 0.65 },
      scaleX: { from: 0.98, to: 1.03 },
      duration: 360,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.guideRevealTimer = this.time.delayedCall(durationMs, () => {
      this.guideRevealTimer = null;
      const target = this.guideRevealContainer;
      this.guideRevealContainer = null;
      if (this.guideRevealTween) {
        this.guideRevealTween.remove();
        this.guideRevealTween = null;
      }
      if (target && target.scene) {
        this.tweens.add({
          targets: target,
          alpha: 0,
          scale: 0.85,
          duration: 180,
          ease: 'Quad.easeIn',
          onComplete: () => {
            target.destroy();
            if (typeof onDone === 'function') onDone();
          }
        });
      } else if (typeof onDone === 'function') {
        onDone();
      }
    });
  }

  setMapUnlocked(unlocked) {
    this.mapUnlocked = Boolean(unlocked);
    if (this.mapButton) {
      this.mapButton.setVisible(this.mapUnlocked);
      if (this.mapButton.input) {
        this.mapButton.input.enabled = this.mapUnlocked;
      }
    }
    if (!this.mapUnlocked) {
      this.stopMapButtonGlow();
    }
  }

  triggerMapButtonGlow(durationMs = 3200) {
    if (!this.mapButton || !this.mapUnlocked) return;
    this.stopMapButtonGlow();

    const w = this.mapButton.displayWidth || 114;
    const h = this.mapButton.displayHeight || 38;
    const cx = this.mapButton.x - w / 2;
    const cy = this.mapButton.y + h / 2;

    this.mapButtonGlow = this.add.rectangle(cx, cy, w + 10, h + 8, 0xffd166, 0.22)
      .setStrokeStyle(3, 0xfff3a1, 1)
      .setScrollFactor(0)
      .setDepth(29);

    this.mapButtonGlowTween = this.tweens.add({
      targets: this.mapButtonGlow,
      alpha: { from: 0.25, to: 0.92 },
      scale: { from: 0.98, to: 1.05 },
      duration: 300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.time.delayedCall(durationMs, () => {
      this.stopMapButtonGlow();
    });
  }

  stopMapButtonGlow() {
    if (this.mapButtonGlowTween) {
      this.mapButtonGlowTween.remove();
      this.mapButtonGlowTween = null;
    }
    if (this.mapButtonGlow) {
      this.mapButtonGlow.destroy();
      this.mapButtonGlow = null;
    }
    if (this.mapButton && this.mapButtonBaseScale) {
      this.mapButton.setScale(this.mapButtonBaseScale);
    }
  }

  resolveRoomBgKey(cfg) {
    if (!cfg) return 'bg_reception';
    if (cfg.bgKey && this.textures.exists(cfg.bgKey)) return cfg.bgKey;
    if (cfg.fallbackBgKey && this.textures.exists(cfg.fallbackBgKey)) return cfg.fallbackBgKey;
    return 'bg_reception';
  }

  getRoomSpeakerKey(cfg) {
    if (!cfg) return this.preferredGuideSpeaker || 'ulryk';
    if (cfg.lockedSpeaker && cfg.speakerKey) return cfg.speakerKey;
    return this.preferredGuideSpeaker || cfg.speakerKey || 'ulryk';
  }

  getRoomDialogues(cfg, speakerKey, fallbackMessage = '') {
    if (cfg && cfg.dialoguesBySpeaker && Array.isArray(cfg.dialoguesBySpeaker[speakerKey]) && cfg.dialoguesBySpeaker[speakerKey].length > 0) {
      return cfg.dialoguesBySpeaker[speakerKey];
    }
    if (cfg && Array.isArray(cfg.dialogues) && cfg.dialogues.length > 0) {
      return cfg.dialogues;
    }
    const defaultSpeakerName = speakerKey === 'albert' ? 'Br. Albert' : 'Br. Ulryk';
    return [
      {
        speaker: defaultSpeakerName,
        text: fallbackMessage || 'Kliknij MAPĘ, aby przejść do wybranego pomieszczenia.'
      }
    ];
  }

  floodClearBorderBackground(imgData, w, h, mode = 'white') {
    const px = imgData.data;
    const isBg = (r, g, b, a) => {
      if (a < 18) return true;
      if (mode === 'dark') {
        return r < 24 && g < 24 && b < 30;
      }
      return r > 246 && g > 246 && b > 246;
    };

    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const pushIfBg = (x, y) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      const p = idx * 4;
      if (isBg(px[p], px[p + 1], px[p + 2], px[p + 3])) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      pushIfBg(0, y);
      pushIfBg(w - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;
      pushIfBg(x + 1, y);
      pushIfBg(x - 1, y);
      pushIfBg(x, y + 1);
      pushIfBg(x, y - 1);
    }

    for (let i = 0; i < w * h; i++) {
      if (visited[i]) {
        px[i * 4 + 3] = 0;
      }
    }
  }

  extractCenteredFramesFromSheet(sourceImg, expectedFrameCount, bgMode = 'white') {
    const totalW = sourceImg.width;
    const totalH = sourceImg.height;

    const workCanvas = document.createElement('canvas');
    workCanvas.width = totalW;
    workCanvas.height = totalH;
    const wCtx = workCanvas.getContext('2d');
    wCtx.imageSmoothingEnabled = false;
    wCtx.drawImage(sourceImg, 0, 0);

    try {
      const imgData = wCtx.getImageData(0, 0, totalW, totalH);
      this.floodClearBorderBackground(imgData, totalW, totalH, bgMode);
      wCtx.putImageData(imgData, 0, 0);
    } catch (_) {}

    const finalData = wCtx.getImageData(0, 0, totalW, totalH).data;
    const colHasPixels = new Uint8Array(totalW);

    for (let x = 0; x < totalW; x++) {
      for (let y = 0; y < totalH; y++) {
        if (finalData[(y * totalW + x) * 4 + 3] > 24) {
          colHasPixels[x] = 1;
          break;
        }
      }
    }

    const segments = [];
    let inSeg = false;
    let segStart = 0;

    for (let x = 0; x < totalW; x++) {
      if (colHasPixels[x] && !inSeg) {
        inSeg = true;
        segStart = x;
      } else if (!colHasPixels[x] && inSeg) {
        inSeg = false;
        if (x - segStart >= 6) {
          segments.push({ start: segStart, end: x - 1 });
        }
      }
    }
    if (inSeg && totalW - segStart >= 6) {
      segments.push({ start: segStart, end: totalW - 1 });
    }

    const extractedCanvases = [];

    if (segments.length === expectedFrameCount) {
      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        const sw = seg.end - seg.start + 1;
        const c = document.createElement('canvas');
        c.width = sw;
        c.height = totalH;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(workCanvas, seg.start, 0, sw, totalH, 0, 0, sw, totalH);
        extractedCanvases.push(c);
      }
    } else {
      const slotW = Math.floor(totalW / expectedFrameCount);
      for (let i = 0; i < expectedFrameCount; i++) {
        const sx = i * slotW;
        const sw = i === expectedFrameCount - 1 ? totalW - sx : slotW;

        const c = document.createElement('canvas');
        c.width = sw;
        c.height = totalH;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(workCanvas, sx, 0, sw, totalH, 0, 0, sw, totalH);
        extractedCanvases.push(c);
      }
    }

    let maxCharW = 1;
    const trimmedList = extractedCanvases.map((c) => {
      const ctx = c.getContext('2d');
      const px = ctx.getImageData(0, 0, c.width, c.height).data;
      let minX = c.width;
      let maxX = -1;
      let minY = c.height;
      let maxY = -1;

      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          if (px[(y * c.width + x) * 4 + 3] > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX < minX) {
        return { canvas: c, cw: c.width, ch: c.height };
      }

      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const tCanvas = document.createElement('canvas');
      tCanvas.width = cw;
      tCanvas.height = ch;
      const tCtx = tCanvas.getContext('2d');
      tCtx.imageSmoothingEnabled = false;
      tCtx.drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);

      if (cw > maxCharW) maxCharW = cw;
      return { canvas: tCanvas, cw, ch };
    });

    const padSide = 14;
    const cleanFrameW = maxCharW + padSide * 2;
    const cleanFrameH = totalH;

    const sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = cleanFrameW * expectedFrameCount;
    sheetCanvas.height = cleanFrameH;
    const sCtx = sheetCanvas.getContext('2d');
    sCtx.imageSmoothingEnabled = false;

    trimmedList.forEach((item, idx) => {
      const dx = idx * cleanFrameW + Math.floor((cleanFrameW - item.cw) / 2);
      const dy = Math.max(0, cleanFrameH - item.ch);
      sCtx.drawImage(item.canvas, dx, dy);
    });

    return {
      canvas: sheetCanvas,
      frameWidth: cleanFrameW,
      frameHeight: cleanFrameH
    };
  }

  prepareVolunteerSpriteSheets() {
    const pairs = [
      [0, 1, 'volunteer_sheet_with_map'],
      [2, 3, 'volunteer_sheet_no_map']
    ];

    pairs.forEach(([idxA, idxB, sheetKey]) => {
      const rawA = `volunteer_raw_${idxA}`;
      const rawB = `volunteer_raw_${idxB}`;
      const hasA = !this.volunteerFrameMissing[idxA] && this.textures.exists(rawA);
      const hasB = !this.volunteerFrameMissing[idxB] && this.textures.exists(rawB);

      if (!hasA && !hasB) return;
      if (this.textures.exists(sheetKey)) return;

      const makeCleanCanvas = (rawKey) => {
        const src = this.textures.get(rawKey).getSourceImage();
        const w = src.width;
        const h = src.height;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(src, 0, 0);

        try {
          const img = ctx.getImageData(0, 0, w, h);
          this.floodClearBorderBackground(img, w, h, 'white');
          ctx.putImageData(img, 0, 0);
        } catch (_) {}

        return { canvas: c, w, h };
      };

      const itemA = hasA ? makeCleanCanvas(rawA) : makeCleanCanvas(rawB);
      const itemB = hasB ? makeCleanCanvas(rawB) : itemA;

      const frameW = Math.max(itemA.w, itemB.w) + 8;
      const frameH = Math.max(itemA.h, itemB.h) + 8;

      const sheetTex = this.textures.createCanvas(`${sheetKey}_canvas`, frameW * 2, frameH);
      const sCtx = sheetTex.context;
      sCtx.imageSmoothingEnabled = false;

      sCtx.drawImage(
        itemA.canvas,
        Math.floor((frameW - itemA.w) / 2),
        Math.floor((frameH - itemA.h) / 2)
      );
      sCtx.drawImage(
        itemB.canvas,
        frameW + Math.floor((frameW - itemB.w) / 2),
        Math.floor((frameH - itemB.h) / 2)
      );

      sheetTex.refresh();
      this.textures.addSpriteSheet(sheetKey, sheetTex.getSourceImage(), {
        frameWidth: frameW,
        frameHeight: frameH
      });
    });
  }

  prepareItemTextures() {
    this.cleanCutoutTexture('zgoda_raw', 'zgoda_clean', 'zgodaMissing', 'light');
    this.cleanCutoutTexture('identyfikator_raw', 'identyfikator_clean', 'identyfikatorMissing', 'dark');
    this.cleanCutoutTexture('ksiazeczka_raw', 'ksiazeczka_clean', 'ksiazeczkaMissing', 'light');
    this.cleanCutoutTexture('kubek_kisiel_raw', 'kubek_kisiel_clean', 'kubekKisielMissing', 'dark');
    this.cleanCutoutTexture('albert_surprised', 'albert_surprised_clean', 'albertSurprisedMissing', 'light');
  }

  cleanCutoutTexture(rawKey, cleanKey, missingFlag, bgMode = 'light') {
    if (!this.textures.exists(rawKey)) {
      this[missingFlag] = true;
      return;
    }

    if (this.textures.exists(cleanKey)) {
      return;
    }

    const rawTex = this.textures.get(rawKey);
    const sourceImg = rawTex.getSourceImage();
    const w = sourceImg.width;
    const h = sourceImg.height;

    if (!w || !h) {
      this[missingFlag] = true;
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(sourceImg, 0, 0);

    try {
      const imgData = ctx.getImageData(0, 0, w, h);
      this.floodClearBorderBackground(imgData, w, h, bgMode === 'dark' ? 'dark' : 'white');
      ctx.putImageData(imgData, 0, 0);

      const px = imgData.data;
      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      let found = false;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const a = px[(y * w + x) * 4 + 3];
          if (a > 20) {
            found = true;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (found) {
        const pad = 4;
        minX = Math.max(0, minX - pad);
        minY = Math.max(0, minY - pad);
        maxX = Math.min(w - 1, maxX + pad);
        maxY = Math.min(h - 1, maxY + pad);

        const trimW = maxX - minX + 1;
        const trimH = maxY - minY + 1;
        const trimmedCanvas = document.createElement('canvas');
        trimmedCanvas.width = trimW;
        trimmedCanvas.height = trimH;
        const tCtx = trimmedCanvas.getContext('2d');
        tCtx.imageSmoothingEnabled = false;
        tCtx.drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);

        const tex = this.textures.createCanvas(cleanKey, trimW, trimH);
        tex.context.imageSmoothingEnabled = false;
        tex.context.drawImage(trimmedCanvas, 0, 0);
        tex.refresh();
        return;
      }
    } catch (_) {}

    const fallbackTex = this.textures.createCanvas(cleanKey, w, h);
    fallbackTex.context.imageSmoothingEnabled = false;
    fallbackTex.context.drawImage(canvas, 0, 0);
    fallbackTex.refresh();
  }

  clearShowcaseTweensAndTimer() {
    if (this.itemShowcaseDelayTimer) {
      this.itemShowcaseDelayTimer.remove(false);
      this.itemShowcaseDelayTimer = null;
    }
    this.itemShowcaseTweens.forEach((tw) => {
      if (tw && tw.remove) tw.remove();
    });
    this.itemShowcaseTweens = [];
  }

  destroyShowcaseContainerNow() {
    this.clearShowcaseTweensAndTimer();
    this.itemShowcaseClosing = false;
    this.itemShowcaseNodes = [];
    if (this.itemShowcaseContainer) {
      this.itemShowcaseContainer.destroy();
      this.itemShowcaseContainer = null;
    }
  }

  hideItemShowcase(onHidden = null) {
    this.clearShowcaseTweensAndTimer();

    if (!this.itemShowcaseContainer || this.itemShowcaseNodes.length === 0) {
      this.destroyShowcaseContainerNow();
      if (typeof onHidden === 'function') onHidden();
      return;
    }

    if (this.itemShowcaseClosing) {
      if (typeof onHidden === 'function') onHidden();
      return;
    }

    this.itemShowcaseClosing = true;
    const containerRef = this.itemShowcaseContainer;
    const nodesRef = [...this.itemShowcaseNodes];
    this.itemShowcaseContainer = null;
    this.itemShowcaseNodes = [];

    let completed = 0;
    const total = nodesRef.length;

    const finishOne = () => {
      completed += 1;
      if (completed >= total) {
        this.itemShowcaseClosing = false;
        if (containerRef && containerRef.scene) {
          containerRef.destroy();
        }
        if (typeof onHidden === 'function') {
          onHidden();
        }
      }
    };

    nodesRef.forEach((node, idx) => {
      if (!node || !node.scene) {
        finishOne();
        return;
      }

      const hideTween = this.tweens.add({
        targets: node,
        alpha: 0,
        scale: 0.35,
        duration: 200,
        delay: idx * 70,
        ease: 'Back.easeIn',
        onComplete: finishOne
      });
      this.itemShowcaseTweens.push(hideTween);
    });
  }

  scheduleItemShowcase(items = [], delayMs = 450) {
    this.hideItemShowcase(() => {
      if (!Array.isArray(items) || items.length === 0) return;

      this.itemShowcaseDelayTimer = this.time.delayedCall(delayMs, () => {
        this.itemShowcaseDelayTimer = null;
        this.spawnItemShowcaseNow(items);
      });
    });
  }

  spawnItemShowcaseNow(items = []) {
    this.clearShowcaseTweensAndTimer();
    this.itemShowcaseClosing = false;
    if (!Array.isArray(items) || items.length === 0) return;

    const container = this.add.container(0, 0)
      .setScrollFactor(0)
      .setDepth(16);
    this.itemShowcaseContainer = container;
    this.itemShowcaseNodes = [];

    const count = items.length;
    const baseY = 216;
    const positions = count === 1
      ? [{ x: 495, y: baseY }]
      : [
          { x: 385, y: baseY - 14 },
          { x: 545, y: baseY + 34 }
        ];

    items.forEach((itemDef, idx) => {
      const pos = positions[idx] || { x: 495, y: baseY };
      const node = this.add.container(pos.x, pos.y).setScale(0.35).setAlpha(0);
      container.add(node);
      this.itemShowcaseNodes.push(node);

      const outerGlow = this.add.circle(0, 0, 84, 0xffd166, 0.24);
      const midGlow = this.add.circle(0, 0, 71, 0xffe680, 0.34);
      const badgeCircle = this.add.circle(0, 0, 62, 0x2b1608, 0.90)
        .setStrokeStyle(3.5, 0xffd166, 1);
      const innerRing = this.add.circle(0, 0, 56, 0x2b1608, 0)
        .setStrokeStyle(1.5, 0xfff6c2, 0.8);

      node.add([outerGlow, midGlow, badgeCircle, innerRing]);

      const cleanKey = itemDef.cleanKey;
      const missing = !cleanKey || this[itemDef.missingFlag] || !this.textures.exists(cleanKey);

      if (!missing) {
        const icon = this.add.image(0, 0, cleanKey);
        const maxDim = 94;
        const scale = Math.min(maxDim / Math.max(1, icon.width), maxDim / Math.max(1, icon.height));
        icon.setScale(scale);
        node.add(icon);
      } else {
        const fallbackLabel = itemDef.shortLabel || '?';
        const fallbackW = Math.max(66, fallbackLabel.length * 10 + 18);
        const fallbackBox = this.add.rectangle(0, 0, fallbackW, 46, 0xf5dfb0, 1)
          .setStrokeStyle(2, 0x5c3619, 1);
        const fallbackTxt = this.add.text(0, 0, fallbackLabel, {
          fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
          fontSize: '12px',
          color: '#3b200e'
        }).setOrigin(0.5);
        node.add([fallbackBox, fallbackTxt]);
      }

      if (itemDef.caption) {
        const capBg = this.add.rectangle(0, 76, Math.max(84, itemDef.caption.length * 8 + 18), 22, 0x2b1608, 0.94)
          .setStrokeStyle(1.5, 0xffd166, 0.95);
        const capText = this.add.text(0, 76, itemDef.caption, {
          fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
          fontSize: '11px',
          color: '#ffd166'
        }).setOrigin(0.5);
        node.add([capBg, capText]);
      }

      const startDelay = idx * 80;

      const appearTween = this.tweens.add({
        targets: node,
        alpha: 1,
        scale: 1,
        duration: 210,
        delay: startDelay,
        ease: 'Back.easeOut'
      });

      const floatTween = this.tweens.add({
        targets: node,
        y: pos.y - 6,
        duration: 1150,
        delay: startDelay + 210,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      const pulseTween = this.tweens.add({
        targets: [outerGlow, midGlow],
        scale: 1.15,
        alpha: 0.45,
        duration: 850,
        delay: startDelay + 140,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });

      this.itemShowcaseTweens.push(appearTween, floatTween, pulseTween);
    });
  }

  prepareAllMapTextures() {
    this.mapFloors.forEach((floor) => {
      this.trimMapTexture(floor.rawKey, floor.cleanKey, floor.missingFlag);
    });
  }

  trimMapTexture(rawKey, cleanKey, missingFlag) {
    if (!this.textures.exists(rawKey)) {
      this[missingFlag] = true;
      return;
    }

    const rawTex = this.textures.get(rawKey);
    const sourceImg = rawTex.getSourceImage();
    const w = sourceImg.width;
    const h = sourceImg.height;

    if (!w || !h) {
      this[missingFlag] = true;
      return;
    }

    if (this.textures.exists(cleanKey)) {
      return;
    }

    const scanCanvas = document.createElement('canvas');
    scanCanvas.width = w;
    scanCanvas.height = h;
    const ctx = scanCanvas.getContext('2d');
    ctx.drawImage(sourceImg, 0, 0);

    let minX = 0;
    let minY = 0;
    let maxX = w - 1;
    let maxY = h - 1;

    try {
      const data = ctx.getImageData(0, 0, w, h).data;
      const cornerIdx = 0;
      const bgIsBlack =
        data[cornerIdx + 3] >= 20 &&
        data[cornerIdx] < 24 &&
        data[cornerIdx + 1] < 24 &&
        data[cornerIdx + 2] < 24;

      let found = false;
      minX = w;
      minY = h;
      maxX = 0;
      maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];

          const isWhiteBg = r > 245 && g > 245 && b > 245;
          const isBlackBg = bgIsBlack && r < 20 && g < 20 && b < 20;
          const isBackground = a < 20 || isWhiteBg || isBlackBg;

          if (!isBackground) {
            found = true;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (!found) {
        minX = 0;
        minY = 0;
        maxX = w - 1;
        maxY = h - 1;
      }
    } catch (_) {
      minX = 0;
      minY = 0;
      maxX = w - 1;
      maxY = h - 1;
    }

    const trimW = maxX - minX + 1;
    const trimH = maxY - minY + 1;

    const cleanTex = this.textures.createCanvas(cleanKey, trimW, trimH);
    const cleanCtx = cleanTex.context;
    cleanCtx.imageSmoothingEnabled = false;
    cleanCtx.drawImage(sourceImg, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
    cleanTex.refresh();
  }

  prepareAlbertSpriteSheet() {
    if (!this.textures.exists('albert_sheet_raw')) {
      this.albertSheetMissing = true;
      return;
    }

    const rawTex = this.textures.get('albert_sheet_raw');
    const sourceImg = rawTex.getSourceImage();

    if (!sourceImg.width || !sourceImg.height) {
      this.albertSheetMissing = true;
      return;
    }

    if (this.textures.exists('albert_sheet')) {
      return;
    }

    const result = this.extractCenteredFramesFromSheet(sourceImg, 3, 'white');
    const tex = this.textures.createCanvas('albert_clean_canvas', result.canvas.width, result.canvas.height);
    tex.context.imageSmoothingEnabled = false;
    tex.context.drawImage(result.canvas, 0, 0);
    tex.refresh();

    this.textures.addSpriteSheet('albert_sheet', tex.getSourceImage(), {
      frameWidth: result.frameWidth,
      frameHeight: result.frameHeight
    });
  }

  prepareUlrykSpriteSheet() {
    if (!this.textures.exists('ulryk_sheet_raw')) {
      this.ulrykSheetMissing = true;
      return;
    }

    const rawTex = this.textures.get('ulryk_sheet_raw');
    const sourceImg = rawTex.getSourceImage();

    if (!sourceImg.width || !sourceImg.height) {
      this.ulrykSheetMissing = true;
      return;
    }

    if (this.textures.exists('ulryk_sheet')) {
      return;
    }

    const totalW = sourceImg.width;
    const totalH = sourceImg.height;
    const isTwoFrames = totalW >= totalH * 1.3;
    const frameCount = isTwoFrames ? 2 : 1;
    const rawSlotW = Math.floor(totalW / frameCount);

    const trimmedFrames = [];
    let maxW = 1;
    let maxH = 1;

    for (let i = 0; i < frameCount; i++) {
      const sx = i * rawSlotW;
      const sw = i === frameCount - 1 ? totalW - sx : rawSlotW;

      const c = document.createElement('canvas');
      c.width = sw;
      c.height = totalH;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sourceImg, sx, 0, sw, totalH, 0, 0, sw, totalH);

      try {
        const imgData = ctx.getImageData(0, 0, sw, totalH);
        this.floodClearBorderBackground(imgData, sw, totalH, 'white');
        ctx.putImageData(imgData, 0, 0);
      } catch (_) {}

      const px = ctx.getImageData(0, 0, sw, totalH).data;
      let minX = sw;
      let maxX = -1;
      let minY = totalH;
      let maxY = -1;

      for (let y = 0; y < totalH; y++) {
        for (let x = 0; x < sw; x++) {
          if (px[(y * sw + x) * 4 + 3] > 24) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (maxX >= minX && maxY >= minY) {
        const cw = maxX - minX + 1;
        const ch = maxY - minY + 1;
        const tCanvas = document.createElement('canvas');
        tCanvas.width = cw;
        tCanvas.height = ch;
        const tCtx = tCanvas.getContext('2d');
        tCtx.imageSmoothingEnabled = false;
        tCtx.drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);

        if (cw > maxW) maxW = cw;
        if (ch > maxH) maxH = ch;
        trimmedFrames.push({ canvas: tCanvas, cw, ch });
      } else {
        if (sw > maxW) maxW = sw;
        if (totalH > maxH) maxH = totalH;
        trimmedFrames.push({ canvas: c, cw: sw, ch: totalH });
      }
    }

    const padX = 16;
    const padY = 12;
    const finalFrameW = maxW + padX * 2;
    const finalFrameH = maxH + padY * 2;

    const sheetTex = this.textures.createCanvas('ulryk_clean_canvas', finalFrameW * frameCount, finalFrameH);
    const sCtx = sheetTex.context;
    sCtx.imageSmoothingEnabled = false;

    trimmedFrames.forEach((item, idx) => {
      const dx = idx * finalFrameW + Math.floor((finalFrameW - item.cw) / 2);
      const dy = Math.floor((finalFrameH - item.ch) / 2);
      sCtx.drawImage(item.canvas, dx, dy);
    });

    sheetTex.refresh();
    this.textures.addSpriteSheet('ulryk_sheet', sheetTex.getSourceImage(), {
      frameWidth: finalFrameW,
      frameHeight: finalFrameH
    });
  }

  clearChoiceButtons() {
    this.waitingForChoice = false;
    this.choiceObjects.forEach((entry) => {
      if (entry.bg) entry.bg.destroy();
      if (entry.label) entry.label.destroy();
    });
    this.choiceObjects = [];
    if (this.nextIndicator && this.dialogBox && this.dialogBox.visible) {
      this.nextIndicator.setVisible(true);
    }
  }

  playDialogueQueue(items, onComplete = null) {
    this.clearChoiceButtons();
    this.hideItemShowcase();
    this.dialogueQueue = Array.isArray(items) ? items : [];
    this.dialogueQueueIndex = 0;
    this.onQueueComplete = typeof onComplete === 'function' ? onComplete : null;

    if (this.dialogueQueue.length === 0) {
      this.hideItemShowcase();
      if (this.onQueueComplete) {
        const cb = this.onQueueComplete;
        this.onQueueComplete = null;
        cb();
      }
      return;
    }

    this.setDialogueVisible(true);
    const first = this.dialogueQueue[0];
    this.showDialogue(first.speaker, first.text, {
      holdSurprisedUntilNext: first.holdSurprisedUntilNext,
      showcaseItems: first.showcaseItems,
      showcaseDelayMs: first.showcaseDelayMs,
      volunteerPose: first.volunteerPose,
      smoothPortraitEnter: first.smoothPortraitEnter,
      onEnter: first.onEnter
    });
  }

  showChoiceButtons(choices, options = {}) {
    this.clearChoiceButtons();
    this.waitingForChoice = true;
    const showDialogueBox = Boolean(options.showDialogueBox);
    this.setDialogueVisible(showDialogueBox);
    if (this.nextIndicator) {
      this.nextIndicator.setVisible(false);
    }

    const count = choices.length;
    const rowHeight = count >= 3 ? 36 : 42;
    const gap = count >= 3 ? 7 : 9;
    const totalH = count * rowHeight + (count - 1) * gap;
    const maxBottomY = showDialogueBox ? 362 : 445;
    const defaultStartY = showDialogueBox ? 242 : 402;
    const startY = Math.min(defaultStartY, maxBottomY - totalH);

    choices.forEach((choice, idx) => {
      const y = startY + idx * (rowHeight + gap) + rowHeight / 2;
      const boxW = showDialogueBox ? Math.min(BASE_WIDTH - 120, 740) : 450;
      const centerX = showDialogueBox ? BASE_WIDTH / 2 : 265;

      const bg = this.add.rectangle(centerX, y, boxW, rowHeight, 0x2b1608, 0.94)
        .setStrokeStyle(2, 0xffd166, 1)
        .setScrollFactor(0)
        .setDepth(32)
        .setInteractive({ useHandCursor: true });

      const label = this.add.text(centerX - boxW / 2 + 18, y, fixPolishDiacritics(`${idx + 1}. ${choice.label}`), {
        fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
        fontSize: count >= 3 ? '14px' : '16px',
        color: '#fffdf7',
        wordWrap: { width: boxW - 36 }
      })
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(33);

      const trigger = () => {
        if (!this.waitingForChoice || this.isMapOpen) return;
        this.clearChoiceButtons();
        if (typeof choice.onSelect === 'function') {
          choice.onSelect();
        }
      };

      bg.on('pointerover', () => {
        bg.setFillStyle(0x4a2610, 0.98);
        label.setColor('#ffd166');
      });

      bg.on('pointerout', () => {
        bg.setFillStyle(0x2b1608, 0.94);
        label.setColor('#fffdf7');
      });

      bg.on('pointerdown', (pointer, localX, localY, event) => {
        if (event) event.stopPropagation();
        trigger();
      });

      this.choiceObjects.push({ bg, label, onSelect: trigger });
    });
  }

  enterSilentRevisitRoom(roomId, speakerKey, dialoguesList) {
    if (roomId === 'jadalnia' && !this.jadalniaCardModeActive) {
      this.enterJadalniaSittingMode();
      return;
    }
    this.syncRoomCupProp(roomId);
    this.isRunningSequence = false;
    this.setMapUnlocked(true);
    this.dialogueQueue = [];
    this.dialogueQueueIndex = 0;
    this.onQueueComplete = null;
    this.dialogues = [];
    this.dialogueIndex = 0;

    this.spawnCharacterPortrait(speakerKey);
    this.setDialogueVisible(false);

    this.showChoiceButtons(
      [
        {
          label: 'Co się robi w tym miejscu?',
          onSelect: () => {
            this.playDialogueQueue(dialoguesList, () => {
              this.enterSilentRevisitRoom(roomId, speakerKey, dialoguesList);
            });
          }
        }
      ],
      { showDialogueBox: false }
    );
  }

  startRevisitReceptionDialogue() {
    this.markRoomTalkedWithBrother('recepcja', 'albert');
    if (this.questCelebrating) return;
    const cfg = this.roomConfigs.recepcja;
    const dialoguesList = this.getRoomDialogues(
      cfg,
      'albert',
      'Recepcja — tutaj się rejestrujesz, odbierasz identyfikator i możesz otworzyć mapę ośrodka.'
    );
    this.enterSilentRevisitRoom('recepcja', 'albert', dialoguesList);
  }

  startReceptionScript(withDropAndRun = true) {
    this.clearChoiceButtons();
    this.clearGuideRevealBanner();
    this.destroyShowcaseContainerNow();
    this.destroyKitchenCupProp();
    this.dialogueQueue = [];
    this.dialogueQueueIndex = 0;
    this.onQueueComplete = null;
    this.visitedRooms.add('recepcja');

    if (this.freeRoamMode || this.hasCompletedReceptionIntro) {
      this.startRevisitReceptionDialogue();
      return;
    }

    this.setMapUnlocked(false);
    this.preferredGuideSpeaker = null;

    const allowInitialSurprise = !this.hasSeenInitialSurprise;
    if (allowInitialSurprise) {
      this.hasSeenInitialSurprise = true;
    }

    const beginIntroDialogue = () => {
      this.isRunningSequence = false;
      this.holdingInitialSurprised = allowInitialSurprise;
      this.setDialogueVisible(true);
      this.nextIndicator.setVisible(true);

      this.playDialogueQueue(
        [
          {
            speaker: 'Br. Albert',
            text: 'A to ty, czekaliśmy na ciebie! Już myślałem, że znowu coś się stało, a tu proszę — jesteś!',
            holdSurprisedUntilNext: allowInitialSurprise
          },
          {
            speaker: 'Br. Albert',
            text: 'Powiedz mi od razu: to są dni skupienia Young, czy normalne dsy?',
            holdSurprisedUntilNext: false,
            onEnter: () => {
              this.holdingInitialSurprised = false;
              this.hasCompletedReceptionIntro = true;
            }
          }
        ],
        () => {
          this.holdingInitialSurprised = false;
          this.hasCompletedReceptionIntro = true;
          this.presentEventTypeChoices();
        }
      );
    };

    if (!withDropAndRun) {
      beginIntroDialogue();
      return;
    }

    this.isRunningSequence = true;
    this.setDialogueVisible(true);
    this.nextIndicator.setVisible(false);
    this.speakerText.setText('');
    this.dialogText.setText('...');

    this.time.delayedCall(260, () => {
      this.cameras.main.shake(480, 0.014);
      this.dialogText.setText('*trzęsienie — lądujesz na recepcji FCMP...*');

      this.time.delayedCall(520, () => {
        this.dialogText.setText('*przybiega lekko wystraszony br. Albert...*');

        const fallbackTimer = this.time.delayedCall(1800, beginIntroDialogue);

        if (!this.runAudioMissing && this.cache.audio.exists('albert_run')) {
          const sound = this.sound.add('albert_run', { volume: 1.8 });
          sound.once('complete', () => {
            if (fallbackTimer) fallbackTimer.remove(false);
            beginIntroDialogue();
          });
          const played = sound.play();
          if (!played) {
            if (fallbackTimer) fallbackTimer.remove(false);
            this.time.delayedCall(1100, beginIntroDialogue);
          } else if (sound.duration > 0) {
            fallbackTimer.delay = Math.round(sound.duration * 1000) + 100;
          }
        } else {
          fallbackTimer.delay = 1100;
        }
      });
    });
  }

  presentBlindChoiceBeforeMap(mode = 'young') {
    this.hideItemShowcase();
    this.setMapUnlocked(false);
    this.spawnCharacterPortrait('albert');
    this.showDialogue(
      'Br. Albert',
      'Zanim włączymy mapę — wybierz sobie w ciemno jedną z opcji, żeby losowo dobrać drobne wtrącenia po drodze. Obaj jesteśmy tu po prostu dla was.'
    );

    const pickBlindOption = () => {
      const drawnSpeaker = Phaser.Utils.Array.GetRandom(['albert', 'ulryk']);
      this.preferredGuideSpeaker = drawnSpeaker;

      const isAlbert = drawnSpeaker === 'albert';
      const drawnLabel = isAlbert ? 'BR. ALBERT' : 'BR. ULRYK';
      const catchphrase = isAlbert
        ? 'Los padł na mnie! Zgarniam pałeczkę — pokażę ci, co się święci na kolejnych salach.'
        : 'Oho, los wskazał na mnie! Biorę to na klatę — zaraz obadamy resztę ośrodka.';
      const bridgeLine = isAlbert
        ? 'Zaraz podbije też wolontariuszka i dorzuci mapę, żeby było łatwiej nawigować.'
        : 'Za chwilę podchodzi wolontariuszka z mapą, więc będziesz mieć pełen podgląd terenu.';

      this.isRunningSequence = true;
      this.showDialogue('', '*losowanie przewodnika...*');
      if (this.nextIndicator) this.nextIndicator.setVisible(false);

      this.showGuideRevealBanner('LOSOWANIE...', 'WYBÓR W CIEMNO', 850, () => {
        this.spawnCharacterPortrait(drawnSpeaker);
        this.showGuideRevealBanner(`PROWADZI: ${drawnLabel}`, 'WYLOSOWANY PRZEWODNIK', 1450, () => {
          this.isRunningSequence = false;
          this.playDialogueQueue(
            [
              {
                speaker: isAlbert ? 'Br. Albert' : 'Br. Ulryk',
                text: catchphrase
              },
              {
                speaker: isAlbert ? 'Br. Albert' : 'Br. Ulryk',
                text: bridgeLine
              }
            ],
            () => {
              this.presentVolunteerAndMap(mode);
            }
          );
        });
      });
    };

    this.showChoiceButtons(
      [
        { label: 'Opcja A', onSelect: pickBlindOption },
        { label: 'Opcja B', onSelect: pickBlindOption },
        { label: 'Opcja C', onSelect: pickBlindOption }
      ],
      { showDialogueBox: true }
    );
  }

  presentVolunteerAndMap(mode = 'young') {
    this.playDialogueQueue(
      [
        {
          speaker: 'Wolontariuszka',
          text: 'Cześć! Przekazuję ci mapę ośrodka.',
          volunteerPose: 'with_map',
          smoothPortraitEnter: true,
          onEnter: () => {
            this.spawnCharacterPortrait('volunteer', 'with_map', true);
          }
        },
        {
          speaker: 'Wolontariuszka',
          text: 'Jeśli nie wiesz, gdzie iść, luknij sobie!!',
          volunteerPose: 'no_map',
          onEnter: () => {
            this.setMapUnlocked(true);
            this.spawnCharacterPortrait('volunteer', 'no_map');
            this.triggerMapButtonGlow(2800);
          }
        }
      ],
      () => {
        this.spawnCharacterPortrait('albert');
        this.presentFurtherReceptionChoices(mode);
      }
    );
  }

  presentEventTypeChoices() {
    this.hideItemShowcase();
    this.showDialogue(
      'Br. Albert',
      'Powiedz mi od razu: to są dni skupienia Young, czy normalne dsy?'
    );
    this.showChoiceButtons(
      [
        {
          label: 'Dni skupienia Young.',
          onSelect: () => {
            this.setMapUnlocked(false);
            const randomYoungRoom = Phaser.Utils.Array.GetRandom(['Anioł przyjaźni', 'Anioł humoru']);
            this.playDialogueQueue(
              [
                {
                  speaker: 'Br. Albert',
                  text: 'Świetnie, Young! Przy rejestracji oddajesz zgody na udział i dostajesz identyfikator z swoim imieniem i nazwiskiem.',
                  showcaseDelayMs: 450,
                  showcaseItems: [
                    {
                      cleanKey: 'zgoda_clean',
                      missingFlag: 'zgodaMissing',
                      caption: 'ZGODA',
                      shortLabel: 'ZGODA'
                    },
                    {
                      cleanKey: 'identyfikator_clean',
                      missingFlag: 'identyfikatorMissing',
                      caption: 'IDENTYFIKATOR',
                      shortLabel: 'ID'
                    }
                  ]
                },
                {
                  speaker: 'Br. Albert',
                  text: `Twój pokój dzisiaj to „${randomYoungRoom}”...`
                },
                {
                  speaker: 'Br. Albert',
                  text: '...na każdych drzwiach wisi karteczka z imieniem i nazwiskiem, więc trafisz bez problemu.'
                }
              ],
              () => {
                this.presentBlindChoiceBeforeMap('young');
              }
            );
          }
        },
        {
          label: 'Normalne dsy.',
          onSelect: () => {
            this.setMapUnlocked(false);
            this.playDialogueQueue(
              [
                {
                  speaker: 'Br. Albert',
                  text: 'Super, normalne dsy! Tu też dostajesz identyfikator z imieniem, a pokoje mają wywieszoną karteczkę z imieniem i nazwiskiem — np. pokój humoru.',
                  showcaseDelayMs: 450,
                  showcaseItems: [
                    {
                      cleanKey: 'identyfikator_clean',
                      missingFlag: 'identyfikatorMissing',
                      caption: 'IDENTYFIKATOR',
                      shortLabel: 'ID'
                    }
                  ]
                },
                {
                  speaker: 'Br. Albert',
                  text: 'Rozgość się i zobacz, jak tu jest.'
                },
                {
                  speaker: 'Br. Albert',
                  text: 'Masz mapę w prawym górnym rogu — klikaj miejsca i zobacz, co zazwyczaj się w nich dzieje.',
                  onEnter: () => {
                    this.setMapUnlocked(true);
                    this.triggerMapButtonGlow(3200);
                  }
                }
              ],
              () => {
                this.presentFurtherReceptionChoices('normal');
              }
            );
          }
        }
      ],
      { showDialogueBox: true }
    );
  }

  presentFurtherReceptionChoices(mode = 'young') {
    this.hideItemShowcase();
    this.showDialogue(
      'Br. Albert',
      'Masz jeszcze jakieś pytania na start?'
    );
    this.showChoiceButtons(
      [
        {
          label: 'Pokój i Dobro! Gdzie mogę odstawić bagaże?',
          onSelect: () => {
            this.playDialogueQueue(
              [
                {
                  speaker: 'Br. Albert',
                  text: 'Bagaże odstaw w swoim pokoju — sprawdź karteczkę z imieniem i nazwiskiem na drzwiach,'
                },
                {
                  speaker: 'Br. Albert',
                  text: 'a potem śmiało zwiedzaj.'
                }
              ],
              () => {
                this.presentFurtherReceptionChoices(mode);
              }
            );
          }
        },
        {
          label: 'Co tu się zazwyczaj dzieje?',
          onSelect: () => {
            this.playDialogueQueue(
              [
                {
                  speaker: 'Br. Albert',
                  text: 'Każde dsy są inne, dlatego w tej becie pokazujemy pomieszczenia i to, co zazwyczaj się w nich dzieje —'
                },
                {
                  speaker: 'Br. Albert',
                  text: 'jutrznia, konferencje, kaplica, salonik z pufami, wspólny stół, kuchnia i cały ten klimat.'
                }
              ],
              () => {
                this.presentFurtherReceptionChoices(mode);
              }
            );
          }
        },
        {
          label: 'Nie mam już pytań.',
          onSelect: () => {
            this.startUlrykReceptionEncounter();
          }
        }
      ],
      { showDialogueBox: true }
    );
  }

  startUlrykReceptionEncounter() {
    this.hideItemShowcase();
    this.setDialogueVisible(true);
    this.nextIndicator.setVisible(true);
    this.spawnCharacterPortrait('ulryk');
    this.markRoomTalkedWithBrother('recepcja', 'ulryk');

    this.playDialogueQueue(
      [
        {
          speaker: '',
          text: '*Podchodzi br. Ulryk z kubkiem.*'
        },
        {
          speaker: 'Br. Ulryk',
          text: 'Cześć. W dzień gadamy normalnie, ale jak jest cisza nocna, to trzymamy się tego — każdy musi odpocząć. Jakby co, jestem w pobliżu.'
        }
      ],
      () => {
        this.presentUlrykChoices();
      }
    );
  }

  presentUlrykChoices() {
    this.hideItemShowcase();
    this.showDialogue(
      'Br. Ulryk',
      'Cześć. W dzień gadamy normalnie, ale jak jest cisza nocna, to trzymamy się tego — każdy musi odpocząć. Jakby co, jestem w pobliżu.'
    );
    this.showChoiceButtons(
      [
        {
          label: 'A co dobrego brat pije? Ciekawie wygląda.',
          onSelect: () => {
            this.playDialogueQueue(
              [
                {
                  speaker: 'Br. Ulryk',
                  text: 'Yerba mate - fajnie stawia na nogi i jest smaczna.'
                }
              ],
              () => {
                this.presentUlrykChoices();
              }
            );
          }
        },
        {
          label: 'A jak brat gra w karty? Zdarza się w ogóle zagrać?',
          onSelect: () => {
            this.playDialogueQueue(
              [
                {
                  speaker: 'Br. Ulryk',
                  text: 'Czasem zdarzy się zagrać z ekipą, jak jest na to czas i luz —'
                },
                {
                  speaker: 'Br. Ulryk',
                  text: 'zazwyczaj w kuchni jak wpadniesz, to może zagramy partyjkę w pokera, gdzie ja będę krupierem.'
                }
              ],
              () => {
                this.presentUlrykChoices();
              }
            );
          }
        },
        {
          label: 'Nie mam już pytań.',
          onSelect: () => {
            this.setMapUnlocked(true);
            this.triggerMapButtonGlow(3200);
            this.playDialogueQueue(
              [
                {
                  speaker: 'Br. Ulryk',
                  text: 'W takim razie czas użyć mapy w prawym górnym rogu i zacząć zwiedzać kolejne miejsca — kliknij, gdzie cię ciągnie!'
                }
              ],
              () => {
                this.presentUlrykChoices();
              }
            );
          }
        }
      ],
      { showDialogueBox: true }
    );
  }

  destroyCharacterPortrait() {
    if (this.portraitTween) {
      this.portraitTween.remove();
      this.portraitTween = null;
    }
    if (this.portraitSprite) {
      this.portraitSprite.destroy();
      this.portraitSprite = null;
    }
    this.albert = null;
  }

  applyUniformPortraitScale(targetHeight) {
    if (!this.portraitSprite) return;
    const h = this.portraitSprite.height || this.portraitSprite.displayHeight || 1;
    const uniformScale = targetHeight / Math.max(1, h);
    this.portraitSprite.setScale(uniformScale, uniformScale);
  }

  resolveSurprisedTextureKey() {
    if (!this.albertSurprisedMissing && this.textures.exists('albert_surprised_clean')) {
      return 'albert_surprised_clean';
    }
    if (!this.albertSurprisedMissing && this.textures.exists('albert_surprised')) {
      return 'albert_surprised';
    }
    return null;
  }

  spawnCharacterPortrait(characterKey = 'albert', volunteerPose = 'with_map', smoothEnter = true, options = {}) {
    const useSurprised = Boolean(options.surprised && characterKey === 'albert');
    const surprisedKey = useSurprised ? this.resolveSurprisedTextureKey() : null;
    const hasCustomSurprised = Boolean(useSurprised && surprisedKey);

    const currentKey = this.portraitSprite && this.portraitSprite.texture ? this.portraitSprite.texture.key : null;
    const isCurrentSurprised = currentKey === 'albert_surprised_clean' || currentKey === 'albert_surprised';

    const isSameCharacterAlreadySpawned =
      this.portraitSprite &&
      this.portraitSprite.scene &&
      this.activeSpeakerKey === characterKey &&
      characterKey !== 'volunteer' &&
      !hasCustomSurprised &&
      !isCurrentSurprised;

    if (isSameCharacterAlreadySpawned) {
      return;
    }

    this.destroyCharacterPortrait();
    this.activeSpeakerKey = characterKey;

    const portraitX = Math.round(BASE_WIDTH * 0.74);
    const portraitY = Math.round(BASE_HEIGHT * 0.74);
    const targetPortraitHeight = Math.round(BASE_HEIGHT * 0.96);
    const startY = smoothEnter ? portraitY + 10 : portraitY;
    const startAlpha = smoothEnter ? 0 : 1;

    if (characterKey === 'volunteer') {
      const sheetKey = volunteerPose === 'no_map'
        ? (this.textures.exists('volunteer_sheet_no_map') ? 'volunteer_sheet_no_map' : 'volunteer_sheet_with_map')
        : (this.textures.exists('volunteer_sheet_with_map') ? 'volunteer_sheet_with_map' : 'volunteer_sheet_no_map');

      if (sheetKey && this.textures.exists(sheetKey)) {
        this.portraitSprite = this.add.sprite(portraitX, startY, sheetKey, 0)
          .setScrollFactor(0)
          .setDepth(10)
          .setAlpha(startAlpha)
          .setInteractive({ useHandCursor: true });

        this.applyUniformPortraitScale(targetPortraitHeight);

        const animKey = `${sheetKey}_anim`;
        if (!this.anims.exists(animKey)) {
          this.anims.create({
            key: animKey,
            frames: this.anims.generateFrameNumbers(sheetKey, { start: 0, end: 1 }),
            frameRate: 4,
            repeat: -1
          });
        }
        this.attachPortraitTweens(portraitY, smoothEnter);
        return;
      }
    }

    if (characterKey === 'ulryk') {
      if (!this.ulrykSheetMissing && this.textures.exists('ulryk_sheet')) {
        const totalFrames = this.textures.get('ulryk_sheet').frameTotal;
        const maxIdx = Math.max(0, totalFrames - 1);
        this.portraitSprite = this.add.sprite(portraitX, startY, 'ulryk_sheet', 0)
          .setScrollFactor(0)
          .setDepth(10)
          .setAlpha(startAlpha)
          .setInteractive({ useHandCursor: true });

        this.applyUniformPortraitScale(targetPortraitHeight);

        if (!this.anims.exists('ulryk_speak')) {
          this.anims.create({
            key: 'ulryk_speak',
            frames: this.anims.generateFrameNumbers('ulryk_sheet', { start: 0, end: maxIdx }),
            frameRate: 4,
            repeat: -1
          });
        }
        this.attachPortraitTweens(portraitY, smoothEnter);
        return;
      }
    }

    if (hasCustomSurprised) {
      this.portraitSprite = this.add.image(portraitX, startY, surprisedKey)
        .setScrollFactor(0)
        .setDepth(10)
        .setAlpha(startAlpha)
        .setInteractive({ useHandCursor: true });

      this.applyUniformPortraitScale(targetPortraitHeight);
      this.albert = this.portraitSprite;
      this.attachPortraitTweens(portraitY, smoothEnter);
      return;
    }

    let activeKey = 'fallback_albert';
    if (!this.albertSheetMissing && this.textures.exists('albert_sheet')) {
      activeKey = 'albert_sheet';
    } else if (!this.albertSingleMissing && this.textures.exists('albert_single')) {
      this.portraitSprite = this.add.image(portraitX, startY, 'albert_single')
        .setScrollFactor(0)
        .setDepth(10)
        .setAlpha(startAlpha)
        .setInteractive({ useHandCursor: true });

      this.applyUniformPortraitScale(targetPortraitHeight);
      this.albert = this.portraitSprite;
      this.attachPortraitTweens(portraitY, smoothEnter);
      return;
    } else {
      this.createFallbackAlbertTexture();
    }

    const totalFrames = this.textures.get(activeKey).frameTotal;
    const maxIndex = Math.max(0, totalFrames - 1);
    const startFrame = useSurprised ? maxIndex : 0;

    this.portraitSprite = this.add.sprite(portraitX, startY, activeKey, startFrame)
      .setScrollFactor(0)
      .setDepth(10)
      .setAlpha(startAlpha)
      .setInteractive({ useHandCursor: true });

    this.applyUniformPortraitScale(targetPortraitHeight);

    if (!this.anims.exists('albert_speak')) {
      this.anims.create({
        key: 'albert_speak',
        frames: this.anims.generateFrameNumbers(activeKey, { start: 0, end: maxIndex }),
        frameRate: 4,
        repeat: -1
      });
    }

    this.albert = this.portraitSprite;
    this.attachPortraitTweens(portraitY, smoothEnter);
  }

  attachPortraitTweens(portraitY, smoothEnter = false) {
    const startIdleFloat = () => {
      if (!this.portraitSprite || !this.portraitSprite.scene) return;
      this.portraitTween = this.tweens.add({
        targets: this.portraitSprite,
        y: portraitY - 4,
        duration: 1050,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    };

    if (smoothEnter || this.portraitSprite.alpha < 1) {
      const fadeDuration = smoothEnter ? 240 : 140;
      this.tweens.add({
        targets: this.portraitSprite,
        alpha: 1,
        y: portraitY,
        duration: fadeDuration,
        ease: smoothEnter ? 'Sine.easeOut' : 'Linear',
        onComplete: startIdleFloat
      });
    } else {
      startIdleFloat();
    }

    this.portraitSprite.on('pointerdown', () => {
      if (this.dialogBox && this.dialogBox.visible) {
        this.advanceDialogue();
      }
    });
  }

  createFallbackAlbertTexture() {
    if (this.textures.exists('fallback_albert')) return;

    const canvas = this.textures.createCanvas('fallback_albert', 96, 48);
    const ctx = canvas.context;
    const modes = ['closed', 'small', 'open'];

    for (let f = 0; f < 3; f++) {
      const ox = f * 32;
      const mode = modes[f];

      ctx.fillStyle = '#3b2314';
      ctx.fillRect(ox + 10, 6, 12, 5);

      ctx.fillStyle = '#f2c38b';
      ctx.fillRect(ox + 11, 10, 10, 9);

      ctx.fillStyle = '#1c120b';
      ctx.fillRect(ox + 13, 13, 2, 2);
      ctx.fillRect(ox + 17, 13, 2, 2);

      if (mode === 'closed') {
        ctx.fillStyle = '#1c120b';
        ctx.fillRect(ox + 15, 17, 2, 1);
      } else if (mode === 'small') {
        ctx.fillStyle = '#7a2e22';
        ctx.fillRect(ox + 15, 16, 2, 2);
      } else {
        ctx.fillStyle = '#7a2e22';
        ctx.fillRect(ox + 14, 16, 4, 2);
      }

      ctx.fillStyle = '#5e381e';
      ctx.fillRect(ox + 8, 19, 16, 22);

      ctx.fillStyle = '#f4efe6';
      ctx.fillRect(ox + 8, 30, 16, 2);
      ctx.fillRect(ox + 11, 32, 2, 7);
      ctx.fillRect(ox + 12, 34, 2, 2);
      ctx.fillRect(ox + 12, 37, 2, 2);
    }

    canvas.refresh();
    this.textures.addSpriteSheet('fallback_albert', canvas.getSourceImage(), {
      frameWidth: 32,
      frameHeight: 48
    });
  }

  setRoomLookAroundBounds(extraPanX = 0, centerCamera = true) {
    const roomWidth = BASE_WIDTH;
    const roomHeight = BASE_HEIGHT;

    if (this.roomBg) {
      this.roomBg.setScale(1);
      this.roomBg.setDisplaySize(roomWidth, roomHeight);
      this.roomBg.setPosition(roomWidth / 2, roomHeight / 2);
    }

    this.cameras.main.setBounds(0, 0, roomWidth, roomHeight);
    this.cameras.main.setScroll(0, 0);
    return roomWidth;
  }

  enterRoom(roomId, fallbackMessage = '') {
    this.questCelebrating = false;
    this.jadalniaSittingActive = false;
    this.jadalniaCardModeActive = false;
    this.destroyUlrykSittingHotspot();
    this.clearChoiceButtons();
    this.clearGuideRevealBanner();
    this.destroyShowcaseContainerNow();
    this.dialogueQueue = [];
    this.dialogueQueueIndex = 0;
    this.onQueueComplete = null;
    this.currentLocationId = roomId;
    this.updateBackgroundMusic();

    if (roomId === 'recepcja') {
      const cfg = this.roomConfigs.recepcja;
      const resolvedBg = this.resolveRoomBgKey(cfg);
      if (resolvedBg && this.textures.exists(resolvedBg) && this.roomBg) {
        this.roomBg.setTexture(resolvedBg);
      }
      if (this.freeRoamMode) {
        this.syncRoomCupProp('recepcja');
        this.startRevisitReceptionDialogue();
      } else {
        this.destroyKitchenCupProp();
        this.startReceptionScript(false);
      }
      return;
    }

    this.setMapUnlocked(true);
    const cfg = this.roomConfigs[roomId];
    const resolvedBg = this.resolveRoomBgKey(cfg);

    if (resolvedBg && this.textures.exists(resolvedBg) && this.roomBg) {
      this.roomBg.setTexture(resolvedBg);
      this.setRoomLookAroundBounds(roomId === 'jadalnia' ? 0 : 110, true);
    }

    this.syncRoomCupProp(roomId);

    const speakerKey = roomId === 'jadalnia' ? 'ulryk' : this.getRoomSpeakerKey(cfg);
    const dialoguesList = this.getRoomDialogues(cfg, speakerKey, fallbackMessage);
    const alreadyVisited = this.freeRoamMode || this.visitedRooms.has(roomId);

    const onJadalniaIntroDone = () => {
      if (roomId === 'jadalnia') {
        this.enterJadalniaSittingMode();
      } else {
        this.enterSilentRevisitRoom(roomId, speakerKey, dialoguesList);
      }
    };

    if (alreadyVisited) {
      onJadalniaIntroDone();
      return;
    }

    this.visitedRooms.add(roomId);
    this.isRunningSequence = false;
    this.spawnCharacterPortrait(speakerKey);
    this.dialogues = [];
    this.dialogueIndex = 0;

    this.playDialogueQueue(dialoguesList, () => {
      this.markRoomTalkedWithBrother(roomId, speakerKey);
      if (this.questCelebrating) return;
      onJadalniaIntroDone();
    });
  }

  enterRoomWithCharacter(roomId, characterKey) {
    this.questCelebrating = false;
    this.clearChoiceButtons();
    this.clearGuideRevealBanner();
    this.destroyShowcaseContainerNow();
    this.setMapUnlocked(true);
    this.dialogueQueue = [];
    this.dialogueQueueIndex = 0;
    this.onQueueComplete = null;
    this.currentLocationId = roomId;
    this.updateBackgroundMusic();
    const cfg = this.roomConfigs[roomId];
    const resolvedBg = this.resolveRoomBgKey(cfg);

    if (resolvedBg && this.textures.exists(resolvedBg) && this.roomBg) {
      this.roomBg.setTexture(resolvedBg);
      this.setRoomLookAroundBounds(roomId === 'jadalnia' ? 0 : 110, true);
    }

    this.syncRoomCupProp(roomId);

    const dialoguesList = this.getRoomDialogues(cfg, characterKey, 'Pokój i Dobro!');
    const alreadyVisited = this.freeRoamMode || this.visitedRooms.has(roomId);

    if (alreadyVisited) {
      this.enterSilentRevisitRoom(roomId, characterKey, dialoguesList);
      return;
    }

    this.visitedRooms.add(roomId);
    this.isRunningSequence = false;
    this.spawnCharacterPortrait(characterKey);
    this.dialogues = [];
    this.dialogueIndex = 0;

    this.playDialogueQueue(dialoguesList, () => {
      this.markRoomTalkedWithBrother(roomId, characterKey);
      if (this.questCelebrating) return;
      this.enterSilentRevisitRoom(roomId, characterKey, dialoguesList);
    });
  }

  applyMapFloorTexture() {
    const centerX = BASE_WIDTH / 2;
    const centerY = Math.round(BASE_HEIGHT * 0.50);
    const floor = this.mapFloors[this.currentMapFloorIndex];
    const isMissing = !floor || this[floor.missingFlag] || !this.textures.exists(floor.cleanKey);

    if (this.mapScrollImage) {
      this.mapScrollImage.destroy();
      this.mapScrollImage = null;
    }

    if (!isMissing) {
      this.mapScrollImage = this.add.image(centerX, centerY, floor.cleanKey)
        .setScrollFactor(0)
        .setDepth(41)
        .setVisible(this.isMapOpen);

      const maxH = 524;
      const baseScale = maxH / this.mapScrollImage.height;
      this.mapScrollScaleX = baseScale * 1.24;
      this.mapScrollScaleY = baseScale * 1.03;
      this.mapScrollImage.setScale(this.mapScrollScaleX, this.mapScrollScaleY);

      this.mapDisplayW = this.mapScrollImage.width * this.mapScrollScaleX;
      this.mapDisplayH = this.mapScrollImage.height * this.mapScrollScaleY;
    } else {
      this.mapDisplayW = 670;
      this.mapDisplayH = 490;
      this.mapScrollScaleX = 1;
      this.mapScrollScaleY = 1;
      this.mapScrollImage = this.add.rectangle(centerX, centerY, this.mapDisplayW, this.mapDisplayH, 0xe8cfa0, 1)
        .setStrokeStyle(4, 0x5c3619, 1)
        .setScrollFactor(0)
        .setDepth(41)
        .setVisible(this.isMapOpen);
    }

    this.mapLeft = centerX - this.mapDisplayW / 2;
    this.mapTop = centerY - this.mapDisplayH / 2;
  }

  createMapSystem() {
    this.mapBackdrop = this.add.rectangle(BASE_WIDTH / 2, BASE_HEIGHT / 2, BASE_WIDTH, BASE_HEIGHT, 0x000000, 0.58)
      .setScrollFactor(0)
      .setDepth(40)
      .setVisible(false)
      .setInteractive();

    this.mapBackdrop.on('pointerdown', () => {
      if (this.isMapOpen && !this.isMapAnimating) {
        this.closeMap();
      }
    });

    const centerX = BASE_WIDTH / 2;
    const centerY = Math.round(BASE_HEIGHT * 0.50);

    this.applyMapFloorTexture();

    const titleX = centerX;
    const titleY = this.mapTop + this.mapDisplayH * 0.245;

    this.mapFloorTitleShadow = this.add.rectangle(titleX + 2, titleY + 3, 272, 30, 0x2b1608, 0.45)
      .setScrollFactor(0)
      .setDepth(43)
      .setVisible(false);

    this.mapFloorTitleFrame = this.add.rectangle(titleX, titleY, 272, 30, 0xf5dfb0, 1)
      .setStrokeStyle(3, 0x5c3619, 1)
      .setScrollFactor(0)
      .setDepth(43)
      .setVisible(false);

    this.mapFloorTitleInnerBorder = this.add.rectangle(titleX, titleY, 262, 20, 0xf5dfb0, 0)
      .setStrokeStyle(1, 0xc89d54, 0.85)
      .setScrollFactor(0)
      .setDepth(44)
      .setVisible(false);

    this.mapFloorTitleText = this.add.text(titleX, titleY + 1, '', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '14px',
      color: '#3b200e'
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(44)
      .setVisible(false);

    const outsideCloseX = Math.min(BASE_WIDTH - 24, this.mapLeft + this.mapDisplayW + 18);
    const outsideCloseY = Math.max(24, this.mapTop + 14);

    this.mapCloseBtn = this.add.rectangle(outsideCloseX, outsideCloseY, 32, 32, 0x7a2e22, 1)
      .setStrokeStyle(2, 0x3b1710, 1)
      .setScrollFactor(0)
      .setDepth(46)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });

    this.mapCloseLabel = this.add.text(outsideCloseX, outsideCloseY, 'X', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '15px',
      color: '#fffdf7'
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(47)
      .setVisible(false);

    this.mapCloseBtn.on('pointerover', () => this.mapCloseBtn.setFillStyle(0x9c3b2c));
    this.mapCloseBtn.on('pointerout', () => this.mapCloseBtn.setFillStyle(0x7a2e22));
    this.mapCloseBtn.on('pointerdown', (pointer, localX, localY, event) => {
      if (event) event.stopPropagation();
      if (this.isMapOpen && !this.isMapAnimating) {
        this.closeMap();
      }
    });

    const leftArrowX = this.mapLeft + this.mapDisplayW * 0.11;
    const rightArrowX = this.mapLeft + this.mapDisplayW * 0.89;
    const arrowsY = centerY;

    this.prevArrowBg = this.add.rectangle(leftArrowX, arrowsY, 32, 36, 0x693e1e, 0.92)
      .setStrokeStyle(2, 0x381e0b, 1)
      .setScrollFactor(0)
      .setDepth(45)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });

    this.prevArrowLabel = this.add.text(leftArrowX, arrowsY, '←', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '18px',
      color: '#ffe6a3'
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(46)
      .setVisible(false);

    this.prevArrowBg.on('pointerover', () => this.prevArrowBg.setFillStyle(0x875128, 1));
    this.prevArrowBg.on('pointerout', () => this.prevArrowBg.setFillStyle(0x693e1e, 0.92));
    this.prevArrowBg.on('pointerdown', (pointer, localX, localY, event) => {
      if (event) event.stopPropagation();
      if (this.isMapOpen && !this.isMapAnimating) {
        this.changeMapFloor(-1);
      }
    });

    this.nextArrowBg = this.add.rectangle(rightArrowX, arrowsY, 32, 36, 0x693e1e, 0.92)
      .setStrokeStyle(2, 0x381e0b, 1)
      .setScrollFactor(0)
      .setDepth(45)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });

    this.nextArrowLabel = this.add.text(rightArrowX, arrowsY, '→', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '18px',
      color: '#ffe6a3'
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(46)
      .setVisible(false);

    this.nextArrowBg.on('pointerover', () => this.nextArrowBg.setFillStyle(0x875128, 1));
    this.nextArrowBg.on('pointerout', () => this.nextArrowBg.setFillStyle(0x693e1e, 0.92));
    this.nextArrowBg.on('pointerdown', (pointer, localX, localY, event) => {
      if (event) event.stopPropagation();
      if (this.isMapOpen && !this.isMapAnimating) {
        this.changeMapFloor(1);
      }
    });

    this.roomTooltip = this.add.text(0, 0, '', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '14px',
      color: '#fff3b0',
      backgroundColor: '#2b1608',
      padding: { x: 8, y: 4 }
    })
      .setOrigin(0.5, 1)
      .setScrollFactor(0)
      .setDepth(50)
      .setVisible(false);

    this.mapRoomObjects = [];
  }

  syncFloorTitleFrame() {
    if (!this.mapFloorTitleText || !this.mapFloorTitleFrame) return;
    const textW = Math.max(210, this.mapFloorTitleText.width + 32);
    const frameH = 30;
    this.mapFloorTitleFrame.setSize(textW, frameH);
    this.mapFloorTitleInnerBorder.setSize(textW - 10, frameH - 10);
    this.mapFloorTitleShadow.setSize(textW, frameH);
  }

  positionTooltipNearPointer(pointer) {
    if (!this.roomTooltip || !this.roomTooltip.visible) return;
    const x = Phaser.Math.Clamp(pointer.x, 70, BASE_WIDTH - 70);
    const y = Phaser.Math.Clamp(pointer.y - 14, 34, BASE_HEIGHT - 20);
    this.roomTooltip.setPosition(x, y);
  }

  hideRoomTooltip() {
    if (this.roomTooltip) {
      this.roomTooltip.setVisible(false);
      this.roomTooltip.setText('');
    }
  }

  clearMapRoomObjects() {
    this.mapRoomObjects.forEach((obj) => obj.destroy());
    this.mapRoomObjects = [];
    this.hideRoomTooltip();
  }

  renderMapFloor() {
    this.clearMapRoomObjects();
    this.applyMapFloorTexture();

    const floor = this.mapFloors[this.currentMapFloorIndex];
    if (!floor) return;

    const titleY = this.mapTop + this.mapDisplayH * 0.245;
    this.mapFloorTitleShadow.setPosition(BASE_WIDTH / 2 + 2, titleY + 3);
    this.mapFloorTitleFrame.setPosition(BASE_WIDTH / 2, titleY);
    this.mapFloorTitleInnerBorder.setPosition(BASE_WIDTH / 2, titleY);
    this.mapFloorTitleText.setPosition(BASE_WIDTH / 2, titleY + 1).setText(fixPolishDiacritics(floor.title));
    this.syncFloorTitleFrame();

    const hasPrev = this.currentMapFloorIndex > 0;
    const hasNext = this.currentMapFloorIndex < this.mapFloors.length - 1;
    this.prevArrowBg.setVisible(this.isMapOpen && hasPrev);
    this.prevArrowLabel.setVisible(this.isMapOpen && hasPrev);
    this.nextArrowBg.setVisible(this.isMapOpen && hasNext);
    this.nextArrowLabel.setVisible(this.isMapOpen && hasNext);

    floor.rooms.forEach((room) => {
      const rx = this.mapLeft + this.mapDisplayW * room.rx;
      const ry = this.mapTop + this.mapDisplayH * room.ry;
      const rw = this.mapDisplayW * room.rw;
      const rh = this.mapDisplayH * room.rh;
      const isCurrent = room.id === this.currentLocationId;

      const baseFill = this.showDebugOutlines ? 0xff4d4d : (isCurrent ? 0xffb74d : 0xffdf70);
      const baseStroke = this.showDebugOutlines ? 0xff1744 : (isCurrent ? 0xffe082 : 0xfff2a6);
      const baseFillAlpha = this.showDebugOutlines ? 0.14 : (isCurrent ? 0.20 : 0);
      const baseStrokeAlpha = this.showDebugOutlines ? 0.9 : (isCurrent ? 0.85 : 0);

      let highlight;
      if (Array.isArray(room.points) && room.points.length >= 3) {
        const leftX = rx - rw / 2;
        const topY = ry - rh / 2;
        const localPoints = room.points.map(([px, py]) => new Phaser.Geom.Point(px * rw, py * rh));

        highlight = this.add.polygon(leftX, topY, localPoints, baseFill, baseFillAlpha)
          .setOrigin(0, 0)
          .setStrokeStyle(2, baseStroke, baseStrokeAlpha)
          .setScrollFactor(0)
          .setDepth(44)
          .setVisible(this.isMapOpen)
          .setInteractive(new Phaser.Geom.Polygon(localPoints), Phaser.Geom.Polygon.Contains, {
            useHandCursor: true
          });
      } else {
        highlight = this.add.rectangle(rx, ry, rw, rh, baseFill, baseFillAlpha)
          .setStrokeStyle(2, baseStroke, baseStrokeAlpha)
          .setScrollFactor(0)
          .setDepth(44)
          .setVisible(this.isMapOpen)
          .setInteractive({ useHandCursor: true });
      }

      highlight.on('pointerover', (pointer) => {
        highlight.setFillStyle(0xffdf70, 0.36);
        highlight.setStrokeStyle(2, 0xfff6c2, 0.98);
        this.roomTooltip.setText(fixPolishDiacritics(isCurrent ? `${room.label} (TU JESTEŚ)` : room.label));
        this.roomTooltip.setVisible(true);
        this.positionTooltipNearPointer(pointer);
      });

      highlight.on('pointermove', (pointer) => {
        this.positionTooltipNearPointer(pointer);
      });

      highlight.on('pointerout', () => {
        highlight.setFillStyle(baseFill, baseFillAlpha);
        highlight.setStrokeStyle(2, baseStroke, baseStrokeAlpha);
        this.hideRoomTooltip();
      });

      highlight.on('pointerdown', (pointer, localX, localY, event) => {
        if (event) event.stopPropagation();
        if (this.isMapAnimating) return;
        this.hideRoomTooltip();
        this.selectRoomFromMap(room);
      });

      this.mapRoomObjects.push(highlight);
    });
  }

  setMapOverlayElementsVisible(visible) {
    const hasPrev = this.currentMapFloorIndex > 0;
    const hasNext = this.currentMapFloorIndex < this.mapFloors.length - 1;

    this.mapFloorTitleShadow.setVisible(visible);
    this.mapFloorTitleFrame.setVisible(visible);
    this.mapFloorTitleInnerBorder.setVisible(visible);
    this.mapFloorTitleText.setVisible(visible);
    this.mapCloseBtn.setVisible(visible);
    this.mapCloseLabel.setVisible(visible);
    this.prevArrowBg.setVisible(visible && hasPrev);
    this.prevArrowLabel.setVisible(visible && hasPrev);
    this.nextArrowBg.setVisible(visible && hasNext);
    this.nextArrowLabel.setVisible(visible && hasNext);
    this.mapRoomObjects.forEach((obj) => obj.setVisible(visible));
    if (!visible) {
      this.hideRoomTooltip();
    }
  }

  changeMapFloor(delta) {
    const nextIdx = this.currentMapFloorIndex + delta;
    if (nextIdx < 0 || nextIdx >= this.mapFloors.length) return;
    this.currentMapFloorIndex = nextIdx;
    this.renderMapFloor();
    this.setMapOverlayElementsVisible(true);
  }

  openMap() {
    if (!this.mapUnlocked || this.isMapOpen || this.isMapAnimating) return;
    this.hideRoomTooltip();
    this.stopMapButtonGlow();
    this.isMapOpen = true;
    this.isMapAnimating = true;

    this.destroyShowcaseContainerNow();

    this.choiceObjects.forEach((entry) => {
      if (entry.bg) entry.bg.setVisible(false);
      if (entry.label) entry.label.setVisible(false);
    });

    this.renderMapFloor();
    this.setMapOverlayElementsVisible(false);

    const targetScaleX = this.mapScrollScaleX || 1;
    const targetScaleY = this.mapScrollScaleY || 1;

    this.mapBackdrop.setVisible(true).setAlpha(0);
    this.mapScrollImage.setVisible(true).setScale(targetScaleX * 0.14, targetScaleY);

    this.tweens.add({
      targets: this.mapBackdrop,
      alpha: 0.58,
      duration: 180,
      ease: 'Linear'
    });

    this.tweens.add({
      targets: this.mapScrollImage,
      scaleX: targetScaleX,
      scaleY: targetScaleY,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.setMapOverlayElementsVisible(true);
        this.isMapAnimating = false;
      }
    });
  }

  closeMap(onClosedCallback) {
    if (!this.isMapOpen || this.isMapAnimating) return;
    this.isMapAnimating = true;

    this.setMapOverlayElementsVisible(false);

    const fullScaleX = this.mapScrollScaleX || 1;
    const fullScaleY = this.mapScrollScaleY || 1;

    this.tweens.add({
      targets: this.mapScrollImage,
      scaleX: fullScaleX * 0.14,
      scaleY: fullScaleY,
      duration: 170,
      ease: 'Quad.easeIn'
    });

    this.tweens.add({
      targets: this.mapBackdrop,
      alpha: 0,
      duration: 170,
      ease: 'Linear',
      onComplete: () => {
        this.mapScrollImage.setScale(fullScaleX, fullScaleY).setVisible(false);
        this.mapBackdrop.setVisible(false);
        this.isMapOpen = false;
        this.isMapAnimating = false;
        if (this.waitingForChoice) {
          this.choiceObjects.forEach((entry) => {
            if (entry.bg) entry.bg.setVisible(true);
            if (entry.label) entry.label.setVisible(true);
          });
        }
        if (typeof onClosedCallback === 'function') {
          onClosedCallback();
        }
      }
    });
  }

  selectRoomFromMap(room) {
    this.closeMap(() => {
      this.enterRoom(room.id, room.message);
    });
  }

  update() {
    if (this.isMapOpen || this.is3DMugOpen || this.isPokerOpen) return;

    const boundsW = this.cameras.main.getBounds().width || BASE_WIDTH;
    const maxScrollX = Math.max(0, boundsW - BASE_WIDTH);
    if (maxScrollX <= 0) return;

    const pointer = this.input.activePointer;
    const edgeZone = 115;
    let moveX = 0;

    if (pointer && pointer.isDown && pointer.x !== pointer.downX) {
      const dragDelta = (pointer.prevPosition.x - pointer.x) * 1.15;
      moveX += dragDelta;
    } else if (pointer && pointer.x >= 0 && pointer.x <= BASE_WIDTH) {
      if (pointer.x < edgeZone) {
        const ratio = (edgeZone - pointer.x) / edgeZone;
        moveX -= 2.2 + ratio * 4.2;
      } else if (pointer.x > BASE_WIDTH - edgeZone) {
        const ratio = (pointer.x - (BASE_WIDTH - edgeZone)) / edgeZone;
        moveX += 2.2 + ratio * 4.2;
      }
    }

    if (this.cursors) {
      if (this.cursors.left.isDown) moveX -= 5;
      if (this.cursors.right.isDown) moveX += 5;
    }

    if (moveX !== 0) {
      this.cameras.main.scrollX = Phaser.Math.Clamp(
        this.cameras.main.scrollX + moveX,
        0,
        maxScrollX
      );
    }
  }

  createUI() {
    if (!this.mapButtonMissing && this.textures.exists('map_button')) {
      const mapBtn = this.add.image(BASE_WIDTH - 20, 14, 'map_button')
        .setOrigin(1, 0)
        .setScrollFactor(0)
        .setDepth(30)
        .setInteractive({ useHandCursor: true });

      const desiredWidth = 114;
      const baseScale = desiredWidth / Math.max(1, mapBtn.width);
      this.mapButtonBaseScale = baseScale;
      mapBtn.setScale(baseScale);

      mapBtn.on('pointerover', () => mapBtn.setTint(0xfff3d6));
      mapBtn.on('pointerout', () => {
        mapBtn.clearTint();
        mapBtn.setScale(this.mapButtonBaseScale);
      });
      mapBtn.on('pointerdown', () => {
        mapBtn.setScale(this.mapButtonBaseScale * 0.96);
      });
      mapBtn.on('pointerup', () => {
        mapBtn.setScale(this.mapButtonBaseScale);
        if (!this.mapUnlocked) return;
        if (this.isMapOpen) {
          this.closeMap();
        } else {
          this.openMap();
        }
      });

      this.mapButton = mapBtn;
    }

    this.dialogBox = this.add.image(BASE_WIDTH / 2, BASE_HEIGHT / 2, 'dialogue_box')
      .setDisplaySize(BASE_WIDTH, BASE_HEIGHT)
      .setScrollFactor(0)
      .setDepth(20)
      .setInteractive({ useHandCursor: true });

    this.speakerText = this.add.text(56, 400, '', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '20px',
      color: '#ffd166',
      stroke: '#2b1608',
      strokeThickness: 3
    })
      .setScrollFactor(0)
      .setDepth(21);

    this.dialogText = this.add.text(56, 430, '', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '18px',
      color: '#fffdf7',
      stroke: '#2b1608',
      strokeThickness: 3,
      lineSpacing: 4,
      wordWrap: { width: BASE_WIDTH - 136 }
    })
      .setScrollFactor(0)
      .setDepth(21);

    this.nextIndicator = this.add.text(BASE_WIDTH - 52, 492, '▼', {
      fontFamily: '"JetBrains Mono", "Consolas", "Courier New", monospace', fontStyle: 'bold',
      fontSize: '18px',
      color: '#ffd166'
    })
      .setOrigin(1, 1)
      .setScrollFactor(0)
      .setDepth(21);

    this.dialogBox.on('pointerdown', () => {
      if (this.isRunningSequence || this.isMapOpen || this.is3DMugOpen || this.waitingForChoice) return;
      this.advanceDialogue();
    });

    this.createQuestHud();
  }

  setDialogueVisible(visible) {
    if (!this.dialogBox) return;
    this.dialogBox.setVisible(visible);
    this.speakerText.setVisible(visible);
    this.dialogText.setVisible(visible);
    this.nextIndicator.setVisible(visible && !this.waitingForChoice);
  }

  // ---------- EFEKT PISANIA DIALOGU ----------
  startDialogueTyping(fullText) {
    this.cancelDialogueTyping();
    const total = fullText.length;
    if (total === 0) return;

    // Tempo dobrane do długości: krótkie kwestie ~32 ms/znak, długie przyspieszają (całość maks. ~2,2 s)
    const interval = Math.max(14, Math.min(32, Math.floor(2200 / total)));
    const blipRate = Math.max(1.2, Math.min(2.5, 420 / (interval * 2.5)));

    this.dialogTyping = true;
    this.dialogTypingFull = fullText;
    this.dialogTypingIndex = 0;
    this.dialogTypingLastShown = '';
    this.dialogText.setText('');

    this.dialogTypingTimer = this.time.addEvent({
      delay: interval,
      loop: true,
      callback: () => {
        // ktoś inny zmienił tekst w międzyczasie -> przerywamy bez nadpisywania
        if (this.dialogText.text !== this.dialogTypingLastShown) {
          this.cancelDialogueTyping();
          return;
        }
        this.dialogTypingIndex += 1;
        const shown = this.dialogTypingFull.slice(0, this.dialogTypingIndex);
        this.dialogTypingLastShown = shown;
        this.dialogText.setText(shown);

        const ch = this.dialogTypingFull.charAt(this.dialogTypingIndex - 1);
        if (ch.trim() !== '' && !this.sound.locked && this.cache.audio.exists('blip')) {
          this.sound.play('blip', { volume: 0.22, rate: blipRate + Math.random() * 0.15 });
        }

        if (this.dialogTypingIndex >= this.dialogTypingFull.length) {
          this.cancelDialogueTyping();
        }
      }
    });
  }

  finishDialogueTyping() {
    if (!this.dialogTyping) return;
    const full = this.dialogTypingFull;
    this.cancelDialogueTyping();
    this.dialogText.setText(full);
  }

  cancelDialogueTyping() {
    if (this.dialogTypingTimer) {
      this.dialogTypingTimer.remove(false);
      this.dialogTypingTimer = null;
    }
    this.dialogTyping = false;
  }

  advanceDialogue() {
    if (this.isRunningSequence || this.isMapOpen || this.is3DMugOpen || this.waitingForChoice) return;

    // Kliknięcie w trakcie pisania pokazuje od razu cały tekst (drugie kliknięcie przechodzi dalej)
    if (this.dialogTyping) {
      this.finishDialogueTyping();
      return;
    }

    if (this.dialogueQueue && this.dialogueQueue.length > 0) {
      if (this.dialogueQueueIndex + 1 < this.dialogueQueue.length) {
        this.dialogueQueueIndex += 1;
        const nextItem = this.dialogueQueue[this.dialogueQueueIndex];
        if (!nextItem.holdSurprisedUntilNext) {
          this.holdingInitialSurprised = false;
          this.hasCompletedReceptionIntro = true;
        }
        this.showDialogue(nextItem.speaker, nextItem.text, {
          holdSurprisedUntilNext: nextItem.holdSurprisedUntilNext,
          showcaseItems: nextItem.showcaseItems,
          showcaseDelayMs: nextItem.showcaseDelayMs,
          volunteerPose: nextItem.volunteerPose,
          smoothPortraitEnter: nextItem.smoothPortraitEnter,
          onEnter: nextItem.onEnter
        });
        return;
      }

      if (typeof this.onQueueComplete === 'function') {
        const cb = this.onQueueComplete;
        this.dialogueQueue = [];
        this.dialogueQueueIndex = 0;
        this.onQueueComplete = null;
        this.hideItemShowcase(() => cb());
        return;
      }
    }

    if (!this.dialogues || this.dialogues.length === 0) return;
    if (this.dialogueIndex + 1 < this.dialogues.length) {
      this.dialogueIndex += 1;
      const item = this.dialogues[this.dialogueIndex];
      this.showDialogue(item.speaker, item.text, {
        holdSurprisedUntilNext: item.holdSurprisedUntilNext,
        showcaseItems: item.showcaseItems,
        showcaseDelayMs: item.showcaseDelayMs,
        volunteerPose: item.volunteerPose,
        smoothPortraitEnter: item.smoothPortraitEnter,
        onEnter: item.onEnter
      });
      return;
    }

    const cfg = this.roomConfigs[this.currentLocationId];
    const speakerKey = this.getRoomSpeakerKey(cfg);
    const dialoguesList = this.getRoomDialogues(cfg, speakerKey);
    this.hideItemShowcase(() => {
      this.enterSilentRevisitRoom(this.currentLocationId, speakerKey, dialoguesList);
    });
  }

  showDialogue(speaker, text, options = {}) {
    if (!options.holdSurprisedUntilNext) {
      this.holdingInitialSurprised = false;
    }
    const showInitialSurprised = Boolean(options.holdSurprisedUntilNext && this.holdingInitialSurprised);

    if (this.activeSpeakerKey === 'albert') {
      this.spawnCharacterPortrait('albert', 'with_map', true, {
        surprised: showInitialSurprised
      });
    }

    if (typeof options.onEnter === 'function') {
      options.onEnter();
    }

    const hasSpeaker = Boolean(speaker && String(speaker).trim().length > 0);
    this.speakerText.setVisible(hasSpeaker);
    this.speakerText.setText(fixPolishDiacritics(speaker || ''));

    const safeText = String(text || '');
    const isVeryLong = safeText.length > 135;
    const isLong = safeText.length > 95;

    let currentFontSize = isVeryLong ? 15 : (isLong ? 16 : 18);
    let currentLineSpacing = isVeryLong ? 3 : 4;
    const startY = isVeryLong ? 423 : (isLong ? 426 : 430);

    this.dialogText.setStyle({
      fontSize: `${currentFontSize}px`,
      lineSpacing: currentLineSpacing,
      wordWrap: { width: BASE_WIDTH - 136 }
    });
    this.dialogText.setPosition(56, startY);
    this.dialogText.setText(fixPolishDiacritics(safeText));

    const maxBottomY = 502;
    while (this.dialogText.y + this.dialogText.height > maxBottomY && currentFontSize > 13) {
      currentFontSize -= 1;
      currentLineSpacing = 2;
      this.dialogText.setStyle({
        fontSize: `${currentFontSize}px`,
        lineSpacing: currentLineSpacing,
        wordWrap: { width: BASE_WIDTH - 136 }
      });
      this.dialogText.setY(Math.max(418, maxBottomY - this.dialogText.height));
    }

    this.startDialogueTyping(this.dialogText.getWrappedText(this.dialogText.text).join('\n'));

    this.syncRoomCupProp(this.currentLocationId);

    if (Array.isArray(options.showcaseItems) && options.showcaseItems.length > 0) {
      const delayMs = typeof options.showcaseDelayMs === 'number' ? options.showcaseDelayMs : 450;
      this.scheduleItemShowcase(options.showcaseItems, delayMs);
    } else {
      this.hideItemShowcase();
    }

    if (!this.portraitSprite) return;

    if (this.talkTimer) {
      this.talkTimer.remove(false);
    }

    if (showInitialSurprised) {
      if (this.portraitSprite.anims) {
        this.portraitSprite.stop();
      }
      const key = this.portraitSprite.texture ? this.portraitSprite.texture.key : '';
      if (key !== 'albert_surprised_clean' && key !== 'albert_surprised' && typeof this.portraitSprite.setFrame === 'function') {
        const maxIndex = Math.max(0, this.portraitSprite.texture.frameTotal - 1);
        this.portraitSprite.setFrame(maxIndex);
      }
      return;
    }

    if (!this.portraitSprite.anims) {
      return;
    }

    if (this.activeSpeakerKey === 'volunteer') {
      const sheetKey = this.portraitSprite.texture && this.portraitSprite.texture.key;
      const animKey = `${sheetKey}_anim`;
      if (animKey && this.anims.exists(animKey)) {
        this.portraitSprite.play(animKey);
        this.talkTimer = this.time.delayedCall(1000, () => {
          if (this.portraitSprite && this.portraitSprite.anims) {
            this.portraitSprite.stop();
            this.portraitSprite.setFrame(0);
          }
        });
      }
      return;
    }

    if (this.activeSpeakerKey === 'ulryk') {
      this.portraitSprite.play('ulryk_speak');
      this.talkTimer = this.time.delayedCall(2200, () => {
        if (this.portraitSprite && this.portraitSprite.anims) {
          this.portraitSprite.stop();
          this.portraitSprite.setFrame(0);
        }
      });
      return;
    }

    this.portraitSprite.play('albert_speak');
    this.talkTimer = this.time.delayedCall(2200, () => {
      if (this.portraitSprite && this.portraitSprite.anims) {
        this.portraitSprite.stop();
        this.portraitSprite.setFrame(0);
      }
    });
  }
}

const config = {
  type: Phaser.AUTO,
  width: BASE_WIDTH,
  height: BASE_HEIGHT,
  parent: 'game-container',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [TitleScene, ReceptionScene, EndingCreditsScene]
};

// Ciemnobrązowe tło strony (boki i góra wokół gry), bez białych pasów i przewijania
(function applyPageBackground() {
  const bg = '#1b1410';
  [document.documentElement, document.body].forEach((el) => {
    el.style.background = bg;
    el.style.margin = '0';
    el.style.padding = '0';
    el.style.width = '100%';
    el.style.height = '100%';
    el.style.overflow = 'hidden';
  });
  const host = document.getElementById('game-container');
  const fitHost = () => {
    if (!host) return;
    // window.innerHeight = faktycznie widoczna wysokość (na telefonach 100vh zawiera schowany pasek adresu i ucina dół)
    const vv = window.visualViewport;
    const w = Math.round(vv ? vv.width : window.innerWidth);
    const h = Math.round(vv ? vv.height : window.innerHeight);
    host.style.width = `${w}px`;
    host.style.height = `${h}px`;
    const game = window.__FCMP_GAME__;
    if (game && game.scale) game.scale.refresh();
  };
  if (host) {
    host.style.background = bg;
    host.style.margin = '0';
    host.style.padding = '0';
    host.style.position = 'fixed';
    host.style.left = '0';
    host.style.top = '0';
    fitHost();
    window.addEventListener('resize', fitHost);
    window.addEventListener('orientationchange', () => setTimeout(fitHost, 250));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitHost);
  }
})();

window.__FCMP_GAME__ = new Phaser.Game(config);
