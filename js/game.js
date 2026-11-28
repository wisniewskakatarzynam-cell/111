/**
 * KOZMINSKI ESCAPE: POLOWANIE NA ECTS
 * Główny silnik gry (js/game.js)
 * Akademia Leona Koźmińskiego (ALK) w Warszawie
 */

(function () {
  'use strict';

  // --- Elementy DOM ---
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD
  const ectsCounterEl = document.getElementById('ects-counter');
  const ectsProgressBarEl = document.getElementById('ects-progress-bar');
  const staminaBarEl = document.getElementById('stamina-bar');
  const staminaStatusEl = document.getElementById('stamina-status-text');
  const campusStatusEl = document.getElementById('campus-status');
  const audioToggleBtn = document.getElementById('btn-audio-toggle');
  const audioIconEl = document.getElementById('audio-icon');
  const pauseToggleBtn = document.getElementById('btn-pause-toggle');
  const pauseIconEl = document.getElementById('pause-icon');

  // Dymek profesora
  const speechBubbleEl = document.getElementById('speech-bubble');
  const professorQuoteEl = document.getElementById('professor-quote');

  // Wskaźnik bonusu
  const buffIndicatorEl = document.getElementById('active-buff-indicator');
  const buffIconEl = document.getElementById('buff-icon');
  const buffNameEl = document.getElementById('buff-name');
  const buffTimerEl = document.getElementById('buff-timer');

  // Modale
  const startModal = document.getElementById('start-modal');
  const gameOverModal = document.getElementById('game-over-modal');
  const victoryModal = document.getElementById('victory-modal');

  // Przyciski modali
  const btnStartGame = document.getElementById('btn-start-game');
  const btnRestartGame = document.getElementById('btn-restart-game');
  const btnVictoryRestart = document.getElementById('btn-victory-restart');

  // Statystyki końcowe
  const failEctsEl = document.getElementById('fail-ects-score');
  const failTimeEl = document.getElementById('fail-time-score');
  const failCoffeesEl = document.getElementById('fail-coffees-score');
  const victoryEctsEl = document.getElementById('victory-ects-score');
  const victoryTimeEl = document.getElementById('victory-time-score');

  // Przyciski dotykowe (#mobile-controls)
  const btnUp = document.getElementById('btn-up');
  const btnDown = document.getElementById('btn-down');
  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnSprint = document.getElementById('btn-sprint');

  // Przycisk Artylerii (odrzut profesora do kąta mapy)
  const btnArtillery = document.getElementById('btn-artillery');
  const artilleryStatusBadge = document.getElementById('artillery-status-badge');
  const btnMobileArtillery = document.getElementById('btn-mobile-artillery');

  // Elementy UI Dynamicznej Pogody Gemini
  const gameAppEl = document.getElementById('game-app');
  const weatherIconEl = document.getElementById('weather-icon');
  const weatherLabelEl = document.getElementById('weather-label');
  const weatherDescEl = document.getElementById('weather-description');
  const weatherModifiersEl = document.getElementById('weather-modifiers');
  const btnWeatherRefresh = document.getElementById('btn-weather-refresh');
  const weatherRefreshLabelEl = document.getElementById('weather-refresh-label');
  const weatherToastEl = document.getElementById('weather-toast');
  const weatherToastIconEl = document.getElementById('weather-toast-icon');
  const weatherToastTitleEl = document.getElementById('weather-toast-title');
  const weatherToastDescEl = document.getElementById('weather-toast-desc');
  const weatherErrorBannerEl = document.getElementById('weather-error-banner');
  const weatherErrorTextEl = document.getElementById('weather-error-text');

  let artilleryCooldown = 0;
  const ARTILLERY_COOLDOWN_TIME = 10.0;
  let screenShakeDuration = 0;
  let blastParticles = [];

  // --- Stan Rozgrywki ---
  const TARGET_ECTS = 30;
  let gameState = 'START'; // 'START', 'PLAYING', 'PAUSED', 'GAMEOVER', 'VICTORY'
  let ectsCollected = 0;
  let coffeesDrunk = 0;
  let startTime = 0;
  let elapsedTime = 0;
  let lastFrameTime = performance.now();
  let currentZoneName = 'Zielone Patio ALK';

  // --- Dynamiczna Pogoda Gemini ---
  const WEATHER_PRESETS = {
    rain: {
      icon: '🌧️',
      defaultLabel: 'Deszcz',
      defaultDesc: 'Deszczowa szaruga — śliska posadzka na Patio ALK i narzekający profesor.',
      modifiers: ['Patio: Śliskie tarcie', 'Profesor: Marudzi częściej']
    },
    sunny: {
      icon: '☀️',
      defaultLabel: 'Słońce',
      defaultDesc: 'Złociste promienie słońca — pewny chód studenta i łagodniejszy egzaminator.',
      modifiers: ['Chód: +12% · Stamina: +25%', 'Egzaminator: Łagodniejszy']
    },
    snow: {
      icon: '❄️',
      defaultLabel: 'Śnieg',
      defaultDesc: 'Prószący śnieg i zimowe zaspy wokół Budynku D spowalniają krok.',
      modifiers: ['Budynek D: Zaspy śnieżne', 'Opady: Prószący śnieg']
    },
    night: {
      icon: '🌙',
      defaultLabel: 'Noc',
      defaultDesc: 'Nocne zakuwanie w bibliotece pod osłoną gwiazd.',
      modifiers: ['Biblioteka: +35% Staminy', 'Noc: Mniejszy zasięg wzroku']
    },
    cloudy: {
      icon: '☁️',
      defaultLabel: 'Zachmurzenie',
      defaultDesc: 'Umiarkowana aura i standardowe warunki na kampusie ALK.',
      modifiers: ['Tarcie: 100%', 'Egzaminator: Standard']
    }
  };

  let currentWeather = 'cloudy';
  let isFetchingWeather = false;
  let weatherAutoTimer = 0;
  const WEATHER_AUTO_INTERVAL = 28.0;
  let weatherManualCooldown = 0;
  let weatherToastTimer = null;
  let weatherErrorTimer = null;

  // Cząsteczki i elementy środowiskowe pogody
  const rainParticles = Array.from({ length: 110 }, () => ({
    x: Math.random() * 840,
    y: Math.random() * 540,
    len: 10 + Math.random() * 12,
    speed: 7 + Math.random() * 5
  }));

  const snowParticles = Array.from({ length: 90 }, () => ({
    x: Math.random() * 800,
    y: Math.random() * 540,
    r: 1.5 + Math.random() * 2.5,
    speedY: 0.7 + Math.random() * 1.1,
    swayOffset: Math.random() * Math.PI * 2
  }));

  const starParticles = Array.from({ length: 65 }, () => ({
    x: Math.random() * 800,
    y: Math.random() * 540,
    r: 0.8 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2
  }));

  // Zimowe zaspy wokół Budynku D (x: 0..260, y: 0..260)
  const snowdrifts = [
    { x: 38, y: 120, rx: 32, ry: 20 },
    { x: 115, y: 42, rx: 38, ry: 22 },
    { x: 225, y: 78, rx: 34, ry: 24 },
    { x: 105, y: 222, rx: 42, ry: 22 },
    { x: 220, y: 205, rx: 32, ry: 20 }
  ];

  // Sterowanie
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false
  };

  // Cytaty Profesora z ALK
  const quotes = [
    "„Panie Kowalski! Termin oddania eseju minął wczoraj o północy!”",
    "„Czy pan myśli, że zaliczy pan Finanse Behawioralne bieganiem po Patio?!”",
    "„W Dziekanacie już drukują dla pana protokół wrześniowy!”",
    "„Proszę się natychmiast zatrzymać, Egzamin z Mikroekonomii nie poczeka!”",
    "„Gdzie jest pańska analiza SWOT i bibliografia w formacie APA?!”",
    "„Widzę pana za automatem z kawą w Budynku D!”",
    "„Brak obecności na wykładzie oznacza zerówkę!”",
    "„Kolego, punkty ECTS same się nie obronią!”"
  ];
  const rainQuotes = [
    "„Znowu leje na tym Patio! Moja teczka z poprawkami zaraz przemoknie!”",
    "„Kto zostawił otwarte drzwi do Budynku D w taką ulewę?!”",
    "„Ślisko na posadzce, a pan biega jakby sesja poprawkowa nie istniała!”",
    "„W taką deszczową szarugę nawet espresso z Bistro nie poprawia mi humoru!”",
    "„Przemoczone buty i jeszcze pan ucieka przed wpisem do indeksu!”"
  ];
  const sunnyQuotes = [
    "„Ładna pogoda na Patio, więc dam panu chwilę oddechu... ale tylko chwilę!”",
    "„Słońce świeci nad Koźmińskim, a pan dalej bez zaliczenia z Finansów!”"
  ];
  let quoteTimer = 0;
  let quoteDisplayTime = 0;

  // Strefy Kampusu ALK
  const zones = [
    { name: "Budynek D · Katedra Finansów", x: 0, y: 0, w: 260, h: 260, color: "#0d1b33" },
    { name: "Budynek A · Aula Główna", x: 540, y: 0, w: 260, h: 260, color: "#10213d" },
    { name: "Zielone Patio ALK", x: 260, y: 140, w: 280, h: 260, color: "#063022" },
    { name: "Budynek C · Biblioteka i Dziekanat", x: 0, y: 280, w: 260, h: 260, color: "#0f1d38" },
    { name: "Kawiarnia & Bistro Koźmiński", x: 540, y: 280, w: 260, h: 260, color: "#25180d" }
  ];

  // Ściany i Przeszkody w Kampusie (kolizje)
  const obstacles = [
    // Budynek D: meble katedry
    { x: 50, y: 50, w: 50, h: 35, label: "Katedra ALK" },
    { x: 150, y: 120, w: 40, h: 60, label: "Sala D-101" },
    // Budynek A: aula
    { x: 610, y: 60, w: 70, h: 35, label: "Rektorat" },
    { x: 690, y: 140, w: 45, h: 50, label: "Gabloty ALK" },
    // Zielone Patio: donice z roślinnością
    { x: 310, y: 190, w: 45, h: 35, label: "Patio ALK" },
    { x: 445, y: 190, w: 45, h: 35, label: "Patio ALK" },
    { x: 375, y: 310, w: 50, h: 35, label: "Ławka Patio" },
    // Budynek C: regały
    { x: 60, y: 350, w: 60, h: 45, label: "Biblioteka" },
    { x: 160, y: 420, w: 45, h: 50, label: "Dziekanat" },
    // Bistro ALK: kawiarnia
    { x: 600, y: 360, w: 50, h: 45, label: "Lada Bistro" },
    { x: 700, y: 410, w: 45, h: 45, label: "Stoliki Bistro" }
  ];

  // Gracz (Student)
  const player = {
    x: 400,
    y: 270,
    vx: 0,
    vy: 0,
    radius: 14,
    baseSpeed: 3.2,
    sprintSpeed: 5.6,
    stamina: 100,
    maxStamina: 100,
    staminaDrain: 28,
    staminaRegen: 20,
    isExhausted: false,
    speedBuffDuration: 0,
    shieldBuffDuration: 0,
    direction: { x: 0, y: 1 }
  };

  // Egzaminator (Profesor)
  // Bezpieczna pozycja startowa z dala od wszelkich przeszkód
  const professor = {
    x: 670,
    y: 90,
    radius: 15,
    speed: 2.3,
    baseSpeed: 2.3,
    alertSpeed: 3.6,
    isChasing: false,
    direction: { x: -1, y: 0 },
    patrolTarget: { x: 120, y: 220 },
    patrolTimer: 0,
    freezeDuration: 0, // Cyber-freeze
    stepCycle: 0
  };

  // Przedmioty do zebrania
  let items = [];

  function spawnItems() {
    items = [];
    for (let i = 0; i < 14; i++) {
      spawnItem('ECTS');
    }
    for (let i = 0; i < 3; i++) {
      spawnItem('COFFEE');
    }
    for (let i = 0; i < 2; i++) {
      spawnItem('SHIELD');
    }
  }

  function spawnItem(type) {
    let valid = false;
    let x = 0, y = 0;
    let tries = 0;

    while (!valid && tries < 100) {
      tries++;
      x = 35 + Math.random() * (canvas.width - 70);
      y = 35 + Math.random() * (canvas.height - 70);

      const collidesObstacle = obstacles.some(obs =>
        x > obs.x - 18 && x < obs.x + obs.w + 18 &&
        y > obs.y - 18 && y < obs.y + obs.h + 18
      );

      const tooClose = items.some(item => {
        const dx = item.x - x;
        const dy = item.y - y;
        return Math.sqrt(dx * dx + dy * dy) < 32;
      });

      if (!collidesObstacle && !tooClose) {
        valid = true;
      }
    }

    if (valid) {
      items.push({
        x: x,
        y: y,
        radius: type === 'ECTS' ? 10 : 12,
        type: type,
        pulseOffset: Math.random() * Math.PI * 2
      });
    }
  }

  // --- Zarządzanie stanem i modalami ---
  function showModal(modal) {
    [startModal, gameOverModal, victoryModal].forEach(m => m.classList.add('hidden'));
    if (modal) {
      modal.classList.remove('hidden');
    }
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  function triggerProfessorQuote(text) {
    let pool = quotes;
    if (!text) {
      if (currentWeather === 'rain') {
        pool = rainQuotes;
      } else if (currentWeather === 'sunny' && Math.random() < 0.5) {
        pool = sunnyQuotes;
      }
    }
    const quote = text || pool[Math.floor(Math.random() * pool.length)];
    professorQuoteEl.textContent = quote;
    speechBubbleEl.classList.remove('hidden-dialogue');
    quoteDisplayTime = 4.2;

    // Po trudnym pytaniu profesor na moment zamiera (cyber-freeze)
    if (Math.random() < 0.45 && gameState === 'PLAYING') {
      professor.freezeDuration = 1.8;
      if (window.SoundSystem) window.SoundSystem.play('freeze');
    }
  }

  function isInPatioZone(x, y) {
    return x >= 260 && x <= 540 && y >= 140 && y <= 400;
  }

  function isInLibraryZone(x, y) {
    return x >= 0 && x <= 260 && y >= 280 && y <= 540;
  }

  function isInSnowdrift(x, y) {
    if (currentWeather !== 'snow') return false;
    return snowdrifts.some((d) => {
      const dx = (x - d.x) / d.rx;
      const dy = (y - d.y) / d.ry;
      return dx * dx + dy * dy <= 1.0;
    });
  }

  function renderModifierChips(modifiers) {
    if (!weatherModifiersEl) return;
    weatherModifiersEl.replaceChildren();
    modifiers.forEach((modText) => {
      const chip = document.createElement('span');
      chip.className = 'weather-mod-chip';
      chip.textContent = modText;
      weatherModifiersEl.appendChild(chip);
    });
  }

  function showWeatherToast(icon, label, description) {
    if (!weatherToastEl) return;
    if (weatherToastIconEl) weatherToastIconEl.textContent = icon;
    if (weatherToastTitleEl) weatherToastTitleEl.textContent = `Gemini AI: ${label}`;
    if (weatherToastDescEl) weatherToastDescEl.textContent = description;

    weatherToastEl.classList.remove('hidden');
    if (weatherToastTimer) clearTimeout(weatherToastTimer);
    weatherToastTimer = setTimeout(() => {
      weatherToastEl.classList.add('hidden');
    }, 3800);
  }

  function showWeatherError(message) {
    if (!weatherErrorBannerEl || !weatherErrorTextEl) return;
    weatherErrorTextEl.textContent = message;
    weatherErrorBannerEl.classList.remove('hidden');
    if (weatherErrorTimer) clearTimeout(weatherErrorTimer);
    weatherErrorTimer = setTimeout(() => {
      weatherErrorBannerEl.classList.add('hidden');
    }, 6000);
  }

  function applyWeatherDecision(decision, announce = true) {
    const weatherKey = WEATHER_PRESETS[decision.weather] ? decision.weather : 'cloudy';
    const preset = WEATHER_PRESETS[weatherKey];
    const changed = weatherKey !== currentWeather;
    currentWeather = weatherKey;

    document.body.dataset.weather = weatherKey;
    if (gameAppEl) gameAppEl.dataset.weather = weatherKey;

    const label = decision.label || preset.defaultLabel;
    const description = decision.description || preset.defaultDesc;

    if (weatherIconEl) weatherIconEl.textContent = preset.icon;
    if (weatherLabelEl) weatherLabelEl.textContent = label;
    if (weatherDescEl) weatherDescEl.textContent = description;
    renderModifierChips(preset.modifiers);

    if (announce) {
      showWeatherToast(preset.icon, label, description);
      if (window.SoundSystem && changed) {
        window.SoundSystem.play('weather');
      }
      if (gameState === 'PLAYING' && decision.professorQuote) {
        triggerProfessorQuote(decision.professorQuote);
      }
    }
  }

  async function requestGeminiWeather(forceChange = false) {
    if (isFetchingWeather) return;
    if (forceChange && weatherManualCooldown > 0) return;

    isFetchingWeather = true;
    if (forceChange) weatherManualCooldown = 3.0;

    if (btnWeatherRefresh) {
      btnWeatherRefresh.disabled = true;
      btnWeatherRefresh.classList.add('is-loading');
    }
    if (weatherRefreshLabelEl) {
      weatherRefreshLabelEl.textContent = 'Analiza Gemini...';
    }
    if (weatherErrorBannerEl) {
      weatherErrorBannerEl.classList.add('hidden');
    }

    try {
      const response = await fetch('/api/weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ectsCollected,
          zone: currentZoneName,
          currentWeather,
          elapsedSeconds: Math.floor(elapsedTime),
          forceChange
        })
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || `Błąd serwera (${response.status})`);
      }

      applyWeatherDecision(payload, true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Nie udało się pobrać pogody z Gemini.';
      showWeatherError(msg);
    } finally {
      isFetchingWeather = false;
      if (btnWeatherRefresh) {
        btnWeatherRefresh.disabled = false;
        btnWeatherRefresh.classList.remove('is-loading');
      }
      if (weatherRefreshLabelEl) {
        weatherRefreshLabelEl.textContent = 'Zmień aurę (G)';
      }
    }
  }

  function startGame() {
    gameState = 'PLAYING';
    ectsCollected = 0;
    coffeesDrunk = 0;
    startTime = performance.now();
    elapsedTime = 0;
    weatherAutoTimer = 0;
    quoteTimer = 0;

    if (ectsCounterEl) ectsCounterEl.textContent = '0';
    if (ectsProgressBarEl) ectsProgressBarEl.style.width = '0%';
    if (pauseIconEl) pauseIconEl.textContent = '⏸';
    if (buffIndicatorEl) buffIndicatorEl.classList.add('hidden');

    // Reset gracza
    player.x = 400;
    player.y = 270;
    player.vx = 0;
    player.vy = 0;
    player.stamina = player.maxStamina;
    player.isExhausted = false;
    player.speedBuffDuration = 0;
    player.shieldBuffDuration = 0;

    // Reset profesora na otwartej przestrzeni
    professor.x = 670;
    professor.y = 90;
    professor.speed = professor.baseSpeed;
    professor.isChasing = false;
    professor.freezeDuration = 0;
    professor.patrolTarget = { x: 120, y: 220 };

    // Zapewnienie, że profesor nie koliduje z żadną przeszkodą
    freePositionIfNeeded(professor);

    // Wygenerowanie przedmiotów na mapie (ECTS, Kawa, Legitymacja)
    spawnItems();

    // Reset Artylerii
    artilleryCooldown = 0;
    screenShakeDuration = 0;
    blastParticles = [];
    if (artilleryStatusBadge) {
      artilleryStatusBadge.textContent = 'GOTOWA';
      artilleryStatusBadge.classList.add('ready');
    }
    if (btnArtillery) {
      btnArtillery.classList.remove('on-cooldown');
      btnArtillery.disabled = false;
    }
    if (btnMobileArtillery) {
      btnMobileArtillery.classList.remove('on-cooldown');
      btnMobileArtillery.disabled = false;
    }

    // Ukrycie modali
    showModal(null);
    triggerProfessorQuote("„Rozpoczynamy kolokwium z Zasad Ekonomii! Nikomu nie pozwolę uciec!”");

    if (window.SoundSystem) {
      window.SoundSystem.init();
    }

    // Decyzja Gemini o pogodzie na starcie semestru
    requestGeminiWeather(false);
  }

  function gameOver() {
    gameState = 'GAMEOVER';
    failEctsEl.textContent = ectsCollected;
    failTimeEl.textContent = formatTime(elapsedTime);
    failCoffeesEl.textContent = coffeesDrunk;
    showModal(gameOverModal);

    if (window.SoundSystem) {
      window.SoundSystem.play('hit');
    }
  }

  function victory() {
    gameState = 'VICTORY';
    victoryEctsEl.textContent = TARGET_ECTS;
    victoryTimeEl.textContent = formatTime(elapsedTime);
    showModal(victoryModal);

    if (window.SoundSystem) {
      window.SoundSystem.play('win');
    }
  }

  // --- Obsługa Sterowania Klawiaturą ---
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.up = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.down = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') keys.sprint = true;

    // Klawisz R: Artyleria (odrzut profesora)
    if (e.code === 'KeyR') fireArtillery();

    // Klawisz G: Poproś Gemini o nową pogodę
    if (e.code === 'KeyG') requestGeminiWeather(true);

    if (e.code === 'KeyM') toggleAudio();
    if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.up = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.down = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'Space') keys.sprint = false;
  });

  // Tworzenie cząsteczek eksplozji retro
  function createBlast(x, y) {
    const colors = ['#f2a900', '#ffc740', '#ef4444', '#f8fafc', '#dc2626'];
    for (let i = 0; i < 22; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 4.5;
      blastParticles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.5 + Math.random() * 0.35,
        maxLife: 0.85
      });
    }
  }

  // Funkcja Artylerii - odrzuca wykładowcę w najdalszy kąt mapy
  function fireArtillery() {
    if (gameState !== 'PLAYING' || artilleryCooldown > 0) return;

    // 4 bezpieczne narożniki mapy (Budynek D, Aula Główna, Biblioteka/Dziekanat, Bistro)
    const corners = [
      { x: 45, y: 135, name: "Narożnik Budynku D" },
      { x: 745, y: 55, name: "Narożnik Auli Głównej" },
      { x: 50, y: 490, name: "Narożnik Dziekanatu" },
      { x: 745, y: 490, name: "Narożnik Bistro ALK" }
    ];

    // Znajdź narożnik najbardziej oddalony od studenta dla maksymalnego bezpieczeństwa
    let farthestCorner = corners[0];
    let maxDist = -1;
    for (const c of corners) {
      const d = Math.hypot(player.x - c.x, player.y - c.y);
      if (d > maxDist) {
        maxDist = d;
        farthestCorner = c;
      }
    }

    // Dawna pozycja do fali uderzeniowej
    const oldX = professor.x;
    const oldY = professor.y;

    // Przemieszczenie profesora w wybrany kąt
    professor.x = farthestCorner.x;
    professor.y = farthestCorner.y;
    professor.direction = { x: 0, y: 0 };
    professor.patrolTarget = { x: canvas.width / 2, y: canvas.height / 2 };
    freePositionIfNeeded(professor);

    // Zamrożenie i dezorientacja po uderzeniu fali
    professor.freezeDuration = 2.4;
    professor.isChasing = false;

    // Wstrząs ekranu i efekty wizualne
    screenShakeDuration = 0.45;
    createBlast(oldX, oldY);
    createBlast(farthestCorner.x, farthestCorner.y);

    // Efekt dźwiękowy artylerii
    if (window.SoundSystem) {
      window.SoundSystem.play('artillery');
    }

    // Zabawna reakcja profesora w dymku dialogowym
    const artilleryQuotes = [
      "„Co to za nalot?! Kto zatwierdził manewr artyleryjski w Budynku D?!”",
      "„Znowu remont w Dziekanacie?! Zostałem odrzucony na drugi koniec kampusu!”",
      "„Zarządzenie Rektora: Natychmiastowa dyslokacja do kąta sali!”",
      "„Panie Kowalski! Użycie artylerii na kolokwium jest niezgodne z regulaminem ALK!”",
      "„Ewakuacja do narożnika! Zabezpieczyć protokoły egzaminacyjne!”"
    ];
    triggerProfessorQuote(artilleryQuotes[Math.floor(Math.random() * artilleryQuotes.length)]);

    // Rozpoczęcie cooldownu
    artilleryCooldown = ARTILLERY_COOLDOWN_TIME;
  }

  // --- Obsługa Przycisków Dotykowych (#mobile-controls) ---
  function bindTouchBtn(element, keyName) {
    if (!element) return;
    const startHandler = (e) => {
      e.preventDefault();
      keys[keyName] = true;
      element.classList.add('active');
    };
    const endHandler = (e) => {
      e.preventDefault();
      keys[keyName] = false;
      element.classList.remove('active');
    };

    element.addEventListener('pointerdown', startHandler);
    element.addEventListener('pointerup', endHandler);
    element.addEventListener('pointercancel', endHandler);
    element.addEventListener('pointerleave', endHandler);
  }

  bindTouchBtn(btnUp, 'up');
  bindTouchBtn(btnDown, 'down');
  bindTouchBtn(btnLeft, 'left');
  bindTouchBtn(btnRight, 'right');
  bindTouchBtn(btnSprint, 'sprint');

  // Podpięcie przycisków Artylerii
  if (btnArtillery) {
    btnArtillery.addEventListener('click', fireArtillery);
  }
  if (btnMobileArtillery) {
    btnMobileArtillery.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      fireArtillery();
    });
  }

  // Przełącznik Dźwięku
  function toggleAudio() {
    if (window.SoundSystem) {
      const isMuted = window.SoundSystem.toggleMute();
      audioIconEl.textContent = isMuted ? '🔇' : '🔊';
      audioToggleBtn.title = isMuted ? "Włącz dźwięk (M)" : "Wycisz dźwięk (M)";
    }
  }
  audioToggleBtn.addEventListener('click', toggleAudio);

  // Przełącznik Pauzy
  function togglePause() {
    if (gameState === 'PLAYING') {
      gameState = 'PAUSED';
      pauseIconEl.textContent = '▶';
    } else if (gameState === 'PAUSED') {
      gameState = 'PLAYING';
      pauseIconEl.textContent = '⏸';
      lastFrameTime = performance.now();
    }
  }
  pauseToggleBtn.addEventListener('click', togglePause);

  // Przyciski Modali i Pogody Gemini
  btnStartGame.addEventListener('click', startGame);
  btnRestartGame.addEventListener('click', startGame);
  btnVictoryRestart.addEventListener('click', startGame);
  if (btnWeatherRefresh) {
    btnWeatherRefresh.addEventListener('click', () => requestGeminiWeather(true));
  }

  // --- Kolizje prostokąt - okrąg ---
  function checkCircleRectCollision(cx, cy, cr, rx, ry, rw, rh) {
    const testX = Math.max(rx, Math.min(cx, rx + rw));
    const testY = Math.max(ry, Math.min(cy, ry + rh));
    const distX = cx - testX;
    const distY = cy - testY;
    return (distX * distX + distY * distY) < (cr * cr);
  }

  function isPositionBlocked(x, y, radius) {
    // Krawędzie canvasu
    if (x - radius < 10 || x + radius > canvas.width - 10 ||
        y - radius < 10 || y + radius > canvas.height - 10) {
      return true;
    }
    // Przeszkody
    for (const obs of obstacles) {
      if (checkCircleRectCollision(x, y, radius, obs.x, obs.y, obs.w, obs.h)) {
        return true;
      }
    }
    return false;
  }

  function freePositionIfNeeded(entity) {
    if (!isPositionBlocked(entity.x, entity.y, entity.radius)) return;
    // Jeśli z jakiegoś powodu byt utknął w przeszkodzie, wypchnij go
    for (let r = 5; r <= 80; r += 5) {
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
        const nx = entity.x + Math.cos(angle) * r;
        const ny = entity.y + Math.sin(angle) * r;
        if (!isPositionBlocked(nx, ny, entity.radius)) {
          entity.x = nx;
          entity.y = ny;
          return;
        }
      }
    }
  }

  function updateWeatherParticles(dt) {
    if (currentWeather === 'rain') {
      const scale = dt * 60;
      for (const drop of rainParticles) {
        drop.x -= drop.speed * 0.35 * scale;
        drop.y += drop.speed * 1.45 * scale;
        if (drop.y > canvas.height) {
          drop.y = -15;
          drop.x = Math.random() * (canvas.width + 80);
        }
        if (drop.x < -20) {
          drop.x = canvas.width + 10;
        }
      }
    } else if (currentWeather === 'snow') {
      const scale = dt * 60;
      const nowSec = performance.now() * 0.002;
      for (const flake of snowParticles) {
        flake.y += flake.speedY * scale;
        flake.x += Math.sin(nowSec + flake.swayOffset) * 0.45 * scale;
        if (flake.y > canvas.height + 5) {
          flake.y = -6;
          flake.x = Math.random() * canvas.width;
        }
        if (flake.x < 0) flake.x = canvas.width;
        if (flake.x > canvas.width) flake.x = 0;
      }
    }
  }

  // --- Aktualizacja Fizyki & Logiki Gry ---
  function update(dt) {
    if (weatherManualCooldown > 0) {
      weatherManualCooldown = Math.max(0, weatherManualCooldown - dt);
    }
    updateWeatherParticles(dt);

    if (gameState !== 'PLAYING') return;

    elapsedTime = (performance.now() - startTime) / 1000;

    // Cykliczna decyzja pogodowa Gemini w trakcie rozgrywki
    weatherAutoTimer += dt;
    if (weatherAutoTimer >= WEATHER_AUTO_INTERVAL) {
      weatherAutoTimer = 0;
      requestGeminiWeather(true);
    }

    // 0. Obsługa cooldownu Artylerii i wstrząsu ekranu
    if (artilleryCooldown > 0) {
      artilleryCooldown -= dt;
      if (artilleryCooldown <= 0) {
        artilleryCooldown = 0;
        if (artilleryStatusBadge) {
          artilleryStatusBadge.textContent = 'GOTOWA';
          artilleryStatusBadge.classList.add('ready');
        }
        if (btnArtillery) {
          btnArtillery.classList.remove('on-cooldown');
          btnArtillery.disabled = false;
        }
        if (btnMobileArtillery) {
          btnMobileArtillery.classList.remove('on-cooldown');
          btnMobileArtillery.disabled = false;
        }
      } else {
        if (artilleryStatusBadge) {
          artilleryStatusBadge.textContent = `${Math.ceil(artilleryCooldown)}s`;
          artilleryStatusBadge.classList.remove('ready');
        }
        if (btnArtillery) {
          btnArtillery.classList.add('on-cooldown');
          btnArtillery.disabled = true;
        }
        if (btnMobileArtillery) {
          btnMobileArtillery.classList.add('on-cooldown');
          btnMobileArtillery.disabled = true;
        }
      }
    } else {
      if (artilleryStatusBadge && !artilleryStatusBadge.classList.contains('ready')) {
        artilleryStatusBadge.textContent = 'GOTOWA';
        artilleryStatusBadge.classList.add('ready');
      }
    }

    if (screenShakeDuration > 0) {
      screenShakeDuration -= dt;
    }

    // Aktualizacja cząsteczek eksplozji
    for (let i = blastParticles.length - 1; i >= 0; i--) {
      const p = blastParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt;
      if (p.life <= 0) {
        blastParticles.splice(i, 1);
      }
    }

    // 1. Dymek z wypowiedziami profesora (w deszczu narzeka częściej)
    if (quoteDisplayTime > 0) {
      quoteDisplayTime -= dt;
      if (quoteDisplayTime <= 0) {
        speechBubbleEl.classList.add('hidden-dialogue');
      }
    }
    const quoteInterval = currentWeather === 'rain' ? 5.2 : 8.5;
    quoteTimer += dt;
    if (quoteTimer > quoteInterval) {
      quoteTimer = 0;
      triggerProfessorQuote();
    }

    // 2. Obsługa staminy i sprintu gracza (modyfikowana przez pogodę)
    const isSprintKey = keys.sprint;
    const isMoving = keys.up || keys.down || keys.left || keys.right;
    let staminaRegenMult = 1.0;
    if (currentWeather === 'sunny') {
      staminaRegenMult = 1.25;
    } else if (currentWeather === 'night' && isInLibraryZone(player.x, player.y)) {
      staminaRegenMult = 1.35; // Nocne zakuwanie w bibliotece
    }

    let isSprinting = false;
    if (isSprintKey && isMoving && player.stamina > 0 && !player.isExhausted) {
      isSprinting = true;
      player.stamina -= player.staminaDrain * dt;
      if (player.stamina <= 0) {
        player.stamina = 0;
        player.isExhausted = true;
      }
    } else {
      player.stamina += player.staminaRegen * staminaRegenMult * dt;
      if (player.stamina >= player.maxStamina) {
        player.stamina = player.maxStamina;
        player.isExhausted = false;
      } else if (player.stamina > 25) {
        player.isExhausted = false;
      }
    }

    // Pasek staminy w HUD
    const staminaPercent = (player.stamina / player.maxStamina) * 100;
    staminaBarEl.style.width = `${staminaPercent}%`;
    if (player.isExhausted) {
      staminaBarEl.classList.add('exhausted');
      staminaStatusEl.textContent = 'WYCZERPANY!';
      staminaStatusEl.style.color = '#ef4444';
    } else {
      staminaBarEl.classList.remove('exhausted');
      staminaStatusEl.textContent = isSprinting ? 'SPRINTUJESZ!' : 'GOTOWY (SHIFT)';
      staminaStatusEl.style.color = isSprinting ? '#ffc740' : '#10b981';
    }

    // 3. Obsługa buffów gracza + modyfikatorów pogodowych
    let speedMultiplier = 1.0;
    if (player.speedBuffDuration > 0) {
      player.speedBuffDuration -= dt;
      speedMultiplier = 1.55;
    }
    if (player.shieldBuffDuration > 0) {
      player.shieldBuffDuration -= dt;
    }

    if (currentWeather === 'sunny') {
      speedMultiplier *= 1.12; // Pewny chód studenta w słońcu
    } else if (currentWeather === 'snow' && isInSnowdrift(player.x, player.y)) {
      speedMultiplier *= 0.72; // Zimowe zaspy wokół Budynku D
    }

    // Aktualizacja wskaźnika aktywnego buffa w HUD
    if (player.speedBuffDuration > 0) {
      buffIndicatorEl.classList.remove('hidden');
      buffIconEl.textContent = '☕';
      buffNameEl.textContent = 'Espresso ALK (+55% prędkości)';
      buffTimerEl.textContent = `${Math.ceil(player.speedBuffDuration)}s`;
    } else if (player.shieldBuffDuration > 0) {
      buffIndicatorEl.classList.remove('hidden');
      buffIconEl.textContent = '🪪';
      buffNameEl.textContent = 'Legitymacja ALK (Nietykalność)';
      buffTimerEl.textContent = `${Math.ceil(player.shieldBuffDuration)}s`;
    } else {
      buffIndicatorEl.classList.add('hidden');
    }

    // 4. Ruch Gracza (Studenta) z uwzględnieniem śliskiej posadzki na Patio podczas deszczu
    let moveX = 0;
    let moveY = 0;
    if (keys.up) moveY -= 1;
    if (keys.down) moveY += 1;
    if (keys.left) moveX -= 1;
    if (keys.right) moveX += 1;

    if (moveX !== 0 && moveY !== 0) {
      moveX *= 0.7071;
      moveY *= 0.7071;
    }

    const currentSpeed = (isSprinting ? player.sprintSpeed : player.baseSpeed) * speedMultiplier;
    const desiredVx = moveX * currentSpeed;
    const desiredVy = moveY * currentSpeed;

    const onSlipperyPatio = currentWeather === 'rain' && isInPatioZone(player.x, player.y);
    if (onSlipperyPatio) {
      // Zmniejszone tarcie na śliskim Patio ALK: poślizg i bezwładność
      player.vx = player.vx * 0.90 + desiredVx * 0.14;
      player.vy = player.vy * 0.90 + desiredVy * 0.14;
    } else {
      player.vx = desiredVx;
      player.vy = desiredVy;
    }

    const targetX = player.x + player.vx;
    const targetY = player.y + player.vy;

    if (moveX !== 0 || moveY !== 0) {
      player.direction.x = moveX;
      player.direction.y = moveY;
    }

    // Odrębne testowanie osi X i Y dla płynnego ślizgania się po ścianach
    if (!isPositionBlocked(targetX, player.y, player.radius)) {
      player.x = targetX;
    } else {
      player.vx = 0;
    }
    if (!isPositionBlocked(player.x, targetY, player.radius)) {
      player.y = targetY;
    } else {
      player.vy = 0;
    }

    // 5. Aktualizacja strefy kampusu w HUD
    for (const z of zones) {
      if (player.x >= z.x && player.x <= z.x + z.w && player.y >= z.y && player.y <= z.y + z.h) {
        currentZoneName = z.name;
        let zoneDisplay = z.name;
        if (onSlipperyPatio) {
          zoneDisplay += ' · ŚLISKO!';
        } else if (currentWeather === 'snow' && isInSnowdrift(player.x, player.y)) {
          zoneDisplay += ' · ZASPA!';
        } else if (currentWeather === 'night' && isInLibraryZone(player.x, player.y)) {
          zoneDisplay += ' · ZAKUWANIE (+35% Staminy)';
        }
        campusStatusEl.textContent = zoneDisplay;
        break;
      }
    }

    // 6. RUCH I SZTUCZNA INTELIGENCJA PROFESORA (EGZAMINATORA)
    // Sprawdzenie stanu zamrożenia (cyber-freeze)
    if (professor.freezeDuration > 0) {
      professor.freezeDuration -= dt;
      // Podczas zamrożenia profesor nie porusza się
    } else {
      const distToPlayer = Math.hypot(player.x - professor.x, player.y - professor.y);
      const profSpeedMult =
        currentWeather === 'sunny'
          ? 0.85 // Łagodniejszy egzaminator w słońcu
          : currentWeather === 'snow' && isInSnowdrift(professor.x, professor.y)
          ? 0.82
          : 1.0;
      const detectRadius =
        currentWeather === 'sunny' ? 210 : currentWeather === 'night' ? 220 : 260;

      // Wykrycie gracza: goni, chyba że gracz ma aktywną tarczę legitymacji
      if (player.shieldBuffDuration > 0) {
        professor.isChasing = false;
        professor.speed = professor.baseSpeed * 0.75 * profSpeedMult;
      } else if (distToPlayer < detectRadius) {
        professor.isChasing = true;
        professor.speed = professor.alertSpeed * profSpeedMult;
      } else {
        professor.isChasing = false;
        professor.speed = professor.baseSpeed * profSpeedMult;
      }

      // Wybór celu ruchu profesora
      let profTargetX = player.x;
      let profTargetY = player.y;

      if (!professor.isChasing) {
        // Płynny patrol po kampusie
        professor.patrolTimer += dt;
        const distToPatrol = Math.hypot(professor.patrolTarget.x - professor.x, professor.patrolTarget.y - professor.y);

        if (distToPatrol < 40 || professor.patrolTimer > 7.0) {
          professor.patrolTimer = 0;
          // Wybierz nowy, gwarantowanie wolny punkt w kampusie
          const patrolSpots = [
            { x: 120, y: 100 },
            { x: 670, y: 100 },
            { x: 400, y: 160 },
            { x: 400, y: 380 },
            { x: 130, y: 460 },
            { x: 670, y: 460 }
          ];
          const nextSpot = patrolSpots[Math.floor(Math.random() * patrolSpots.length)];
          professor.patrolTarget = nextSpot;
        }

        profTargetX = professor.patrolTarget.x;
        profTargetY = professor.patrolTarget.y;
      }

      // Algorytm omijania przeszkód dla Profesora (Raycast Steering)
      const baseAngle = Math.atan2(profTargetY - professor.y, profTargetX - professor.x);
      const angleOffsets = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, Math.PI / 2, -Math.PI / 2];
      let moved = false;

      for (const offset of angleOffsets) {
        const testAngle = baseAngle + offset;
        const stepDist = professor.speed;
        const nextX = professor.x + Math.cos(testAngle) * stepDist;
        const nextY = professor.y + Math.sin(testAngle) * stepDist;

        if (!isPositionBlocked(nextX, nextY, professor.radius)) {
          professor.x = nextX;
          professor.y = nextY;
          professor.direction.x = Math.cos(testAngle);
          professor.direction.y = Math.sin(testAngle);
          moved = true;
          break;
        }
      }

      // Jeśli profesor został zablokowany, awaryjnie spróbuj wolnej pozycji
      if (!moved) {
        freePositionIfNeeded(professor);
      }

      professor.stepCycle += dt * 8;
    }

    // 7. Sprawdzenie złapania studenta przez Profesora
    const currentDist = Math.hypot(player.x - professor.x, player.y - professor.y);
    if (currentDist < player.radius + professor.radius) {
      if (player.shieldBuffDuration <= 0 && professor.freezeDuration <= 0) {
        gameOver();
        return;
      }
    }

    // 8. Zbieranie przedmiotów
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      const dist = Math.hypot(player.x - item.x, player.y - item.y);

      if (dist < player.radius + item.radius) {
        if (item.type === 'ECTS') {
          ectsCollected++;
          ectsCounterEl.textContent = ectsCollected;
          const pct = Math.min(100, (ectsCollected / TARGET_ECTS) * 100);
          ectsProgressBarEl.style.width = `${pct}%`;

          // Odtwórz 8-bitowy dwuton monety
          if (window.SoundSystem) window.SoundSystem.play('ects');

          if (ectsCollected >= TARGET_ECTS) {
            victory();
            return;
          }
          // Spawnowanie kolejnego punktu ECTS
          spawnItem('ECTS');
        } else if (item.type === 'COFFEE') {
          coffeesDrunk++;
          player.speedBuffDuration = 6.0;
          player.stamina = player.maxStamina;

          // Odtwórz dźwięk przyspieszenia
          if (window.SoundSystem) window.SoundSystem.play('coffee');
          triggerProfessorQuote("„Kawa nie pomoże panu napisać kolokwium szybciej!”");
          setTimeout(() => spawnItem('COFFEE'), 11000);
        } else if (item.type === 'SHIELD') {
          player.shieldBuffDuration = 5.0;

          // Odtwórz akord sinusoidalny tarczy
          if (window.SoundSystem) window.SoundSystem.play('shield');
          triggerProfessorQuote("„Legitymacja ważna, ale niech pan uważa na frekwencję!”");
          setTimeout(() => spawnItem('SHIELD'), 15000);
        }

        items.splice(i, 1);
      }
    }
  }

  // --- Renderowanie Świata Gry (Canvas 2D) ---
  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    if (screenShakeDuration > 0) {
      const shakeMag = Math.min(10, screenShakeDuration * 16);
      const sx = (Math.random() - 0.5) * shakeMag;
      const sy = (Math.random() - 0.5) * shakeMag;
      ctx.translate(sx, sy);
    }

    // 1. Tło Kampusu - Poszczególne Budynki i Strefy
    for (const z of zones) {
      ctx.fillStyle = z.color;
      ctx.fillRect(z.x, z.y, z.w, z.h);

      // Kafelkowany wzór posadzki uczelnianej
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      ctx.strokeRect(z.x, z.y, z.w, z.h);

      // Etykieta strefy
      ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
      ctx.font = "bold 11px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(z.name.toUpperCase(), z.x + 14, z.y + 24);
    }

    // 2. Zielone Patio ALK - Trawa i Centralna Strefa
    ctx.fillStyle = currentWeather === 'rain' ? "rgba(16, 185, 129, 0.24)" : "rgba(16, 185, 129, 0.18)";
    ctx.fillRect(260, 140, 280, 260);

    // Śliska posadzka i kałuże na Patio podczas deszczu
    if (currentWeather === 'rain') {
      ctx.save();
      ctx.fillStyle = "rgba(96, 165, 250, 0.16)";
      ctx.strokeStyle = "rgba(147, 197, 253, 0.35)";
      ctx.lineWidth = 1.2;
      const puddles = [
        { x: 325, y: 245, rx: 30, ry: 14 },
        { x: 475, y: 280, rx: 34, ry: 16 },
        { x: 375, y: 365, rx: 28, ry: 12 }
      ];
      for (const p of puddles) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Zimowe zaspy wokół Budynku D podczas śniegu
    if (currentWeather === 'snow') {
      ctx.save();
      for (const d of snowdrifts) {
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(224, 242, 254, 0.34)";
        ctx.fill();
        ctx.strokeStyle = "rgba(186, 230, 253, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "rgba(224, 242, 254, 0.75)";
        ctx.font = "bold 8px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("❄️ ZASPA", d.x, d.y);
      }
      ctx.restore();
    }

    // Nocne ciepłe światło lampki w Bibliotece (Budynek C)
    if (currentWeather === 'night') {
      const libGlow = ctx.createRadialGradient(130, 410, 12, 130, 410, 145);
      libGlow.addColorStop(0, "rgba(251, 191, 36, 0.28)");
      libGlow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = libGlow;
      ctx.fillRect(0, 280, 260, 260);
    }

    // Herb / Fontanna w centrum Patio
    ctx.beginPath();
    ctx.arc(400, 270, 28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 34, 68, 0.75)";
    ctx.fill();
    ctx.strokeStyle = "#f2a900";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#ffc740";
    ctx.font = "bold 13px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ALK", 400, 270);

    // 3. Przeszkody Kampusu (Biurka, Stoły, Donice Patio)
    for (const obs of obstacles) {
      // Cień retro pod przeszkodą
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(obs.x + 4, obs.y + 4, obs.w, obs.h);

      // Korpus przeszkody
      ctx.fillStyle = "#001a33";
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

      // Ramka mebla
      ctx.strokeStyle = obs.label.includes("Patio") ? "#10b981" : "rgba(242, 169, 0, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

      // Opis mebla
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.font = "9px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(obs.label, obs.x + obs.w / 2, obs.y + obs.h / 2);
    }

    // 4. Przedmioty do zebrania (ECTS, Kawa, Legitymacja)
    const timeNow = performance.now() * 0.0035;
    for (const item of items) {
      const pulse = Math.sin(timeNow + item.pulseOffset) * 2.2;
      const r = item.radius + pulse;

      // Złocista lub kolorowa poświata wokół przedmiotu
      ctx.beginPath();
      ctx.arc(item.x, item.y, r + 5, 0, Math.PI * 2);
      if (item.type === 'ECTS') {
        ctx.fillStyle = "rgba(242, 169, 0, 0.3)";
      } else if (item.type === 'COFFEE') {
        ctx.fillStyle = "rgba(245, 158, 11, 0.35)";
      } else {
        ctx.fillStyle = "rgba(0, 75, 135, 0.4)";
      }
      ctx.fill();

      // Ikona przedmiotu
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${Math.floor(r * 1.55)}px sans-serif`;
      let icon = "📜";
      if (item.type === 'COFFEE') icon = "☕";
      if (item.type === 'SHIELD') icon = "🪪";
      ctx.fillText(icon, item.x, item.y);
    }

    // 5. Rysowanie Profesora (Egzaminatora) - Płynny ruch
    // Cień profesora
    ctx.beginPath();
    ctx.ellipse(professor.x, professor.y + 12, professor.radius, professor.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fill();

    // Pole czujności profesora w trybie pościgu
    if (professor.isChasing) {
      ctx.beginPath();
      ctx.arc(professor.x, professor.y, 230, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(220, 38, 38, 0.2)";
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Efekt zamrożenia (cyber-freeze)
    if (professor.freezeDuration > 0) {
      ctx.beginPath();
      ctx.arc(professor.x, professor.y, professor.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
      ctx.fill();

      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 13px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("❄️ FREEZE", professor.x, professor.y - 25);
    }

    // Ciało profesora
    ctx.beginPath();
    ctx.arc(professor.x, professor.y, professor.radius, 0, Math.PI * 2);
    ctx.fillStyle = professor.isChasing ? "#dc2626" : "#002244";
    ctx.fill();
    ctx.strokeStyle = "#f2a900";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Awatar profesora
    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("👨‍🏫", professor.x, professor.y - 1);

    // Czerwona teczka z poprawkami
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(professor.x + 8, professor.y + 3, 9, 6);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.strokeRect(professor.x + 8, professor.y + 3, 9, 6);

    // Wykrzyknik czujności nad głową
    if (professor.isChasing && professor.freezeDuration <= 0) {
      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 16px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("!", professor.x, professor.y - 24);
    }

    // 6. Rysowanie Gracza (Studenta)
    // Cień studenta
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 11, player.radius, player.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fill();

    // Tarcza legitymacji studenckiej
    if (player.shieldBuffDuration > 0) {
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.radius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
      ctx.fill();
    }

    // Sylwetka studenta
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fillStyle = player.speedBuffDuration > 0 ? "#f2a900" : "#004b87";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Awatar studenta
    ctx.font = "15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🧑‍🎓", player.x, player.y - 1);

    // 7. Rysowanie cząsteczek eksplozji Artylerii
    for (const p of blastParticles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // Przywrócenie transformacji ekranu (screen shake)

    // 8. Efekty pogodowe nad światem gry (Deszcz, Słońce, Śnieg, Noc, Zachmurzenie)
    renderWeatherOverlay();

    // Ekran pauzy
    if (gameState === 'PAUSED') {
      ctx.fillStyle = "rgba(10, 17, 40, 0.75)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#ffc740";
      ctx.font = "bold 26px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("PAUZA", canvas.width / 2, canvas.height / 2 - 12);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "13px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("Wciśnij P lub ESC aby kontynuować", canvas.width / 2, canvas.height / 2 + 20);
    }
  }

  function renderWeatherOverlay() {
    const now = performance.now() * 0.001;

    if (currentWeather === 'rain') {
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.24)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = "rgba(147, 197, 253, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (const drop of rainParticles) {
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.len * 0.28, drop.y + drop.len);
      }
      ctx.stroke();
      ctx.restore();
    } else if (currentWeather === 'sunny') {
      ctx.save();
      const sunGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      sunGrad.addColorStop(0, "rgba(253, 224, 71, 0.16)");
      sunGrad.addColorStop(0.5, "rgba(251, 191, 36, 0.05)");
      sunGrad.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Złociste promienie słońca
      ctx.fillStyle = "rgba(253, 224, 71, 0.08)";
      for (let i = 0; i < 3; i++) {
        const offset = Math.sin(now * 0.5 + i) * 18;
        ctx.beginPath();
        ctx.moveTo(140 + i * 210 + offset, 0);
        ctx.lineTo(240 + i * 210 + offset, 0);
        ctx.lineTo(420 + i * 210 + offset, canvas.height);
        ctx.lineTo(290 + i * 210 + offset, canvas.height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (currentWeather === 'snow') {
      ctx.save();
      ctx.fillStyle = "rgba(186, 230, 253, 0.08)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "rgba(240, 249, 255, 0.85)";
      for (const flake of snowParticles) {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (currentWeather === 'night') {
      ctx.save();
      // Nocna osłona z jasnym kręgiem widoczności wokół studenta
      const nightMask = ctx.createRadialGradient(
        player.x,
        player.y,
        70,
        player.x,
        player.y,
        360
      );
      nightMask.addColorStop(0, "rgba(2, 6, 23, 0.08)");
      nightMask.addColorStop(0.55, "rgba(2, 6, 23, 0.42)");
      nightMask.addColorStop(1, "rgba(2, 6, 23, 0.72)");
      ctx.fillStyle = nightMask;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Migoczące gwiazdy nad kampusem
      for (const star of starParticles) {
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(now * 2.2 + star.phase));
        ctx.fillStyle = `rgba(224, 231, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (currentWeather === 'cloudy') {
      ctx.save();
      const drift = (now * 16) % (canvas.width + 320);
      ctx.fillStyle = "rgba(148, 163, 184, 0.06)";
      ctx.beginPath();
      ctx.ellipse(drift - 160, 140, 180, 65, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(((drift + 360) % (canvas.width + 320)) - 160, 390, 210, 75, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // --- Główna Pętla Gry ---
  function gameLoop(currentTimestamp) {
    const dt = Math.min((currentTimestamp - lastFrameTime) / 1000, 0.1);
    lastFrameTime = currentTimestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  // Inicjalizacja domyślnego stanu pogody w UI i start pętli gry
  applyWeatherDecision({ weather: 'cloudy' }, false);
  requestAnimationFrame(gameLoop);
})();
