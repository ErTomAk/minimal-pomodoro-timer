/* =============================================
   POMODORO TIMER — APP LOGIC
   ============================================= */

// ---- Configuration ----
const MODES = {
  study:        { label: 'Studio',       duration: 25 * 60 },
  'short-break': { label: 'Pausa Breve', duration: 5 * 60 },
  'long-break':  { label: 'Pausa Lunga', duration: 15 * 60 },
};

const TOTAL_CYCLES = 4;

// ---- State ----
let currentMode = 'study';
let timeLeft = MODES.study.duration;
let totalTime = MODES.study.duration;
let isRunning = false;
let intervalId = null;
let completedPomodoros = 0;
let audioCtx = null;

// ---- DOM References ----
const app = document.getElementById('app');
const timerDisplay = document.getElementById('timer-display');
const progressFill = document.getElementById('progress-fill');
const btnMain = document.getElementById('btn-main');
const btnMainLabel = document.getElementById('btn-main-label');
const playIcon = document.getElementById('play-icon');
const pauseIcon = document.getElementById('pause-icon');
const btnReset = document.getElementById('btn-reset');
const mascot = document.getElementById('mascot');
const mascotWrapper = document.getElementById('mascot-wrapper');
const zzz = document.getElementById('zzz');
const eyesOpen = document.getElementById('eyes-open');
const eyesClosed = document.getElementById('eyes-closed');
const mouthSmile = document.getElementById('mouth-smile');
const mouthSleep = document.getElementById('mouth-sleep');
const timerWrapper = document.getElementById('timer-wrapper');
const cycleLabel = document.getElementById('cycle-label');
const modeTabs = document.getElementById('mode-tabs');

// Background layers
const bgLayers = {
  study: document.getElementById('bg-study'),
  'short-break': document.getElementById('bg-short-break'),
  'long-break': document.getElementById('bg-long-break'),
};

// Cycle dots
const dots = [
  document.getElementById('dot-0'),
  document.getElementById('dot-1'),
  document.getElementById('dot-2'),
  document.getElementById('dot-3'),
];

// Mode tab buttons
const tabButtons = {
  study: document.getElementById('tab-study'),
  'short-break': document.getElementById('tab-short-break'),
  'long-break': document.getElementById('tab-long-break'),
};

// ---- Progress Ring Setup ----
const RADIUS = 105;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
progressFill.style.strokeDasharray = CIRCUMFERENCE;
progressFill.style.strokeDashoffset = '0';

// ---- Initialize ----
function init() {
  updateDisplay();
  updateProgressRing();
  updateCycleDots();
  updateModeUI(currentMode);
  setMascotIdle();

  // Event listeners
  btnMain.addEventListener('click', toggleTimer);
  btnReset.addEventListener('click', resetTimer);

  // Mode tab clicks
  modeTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.mode-tab');
    if (!tab) return;
    const mode = tab.dataset.mode;
    if (mode && mode !== currentMode) {
      switchMode(mode);
    }
  });

  // Update page title
  updatePageTitle();
}

// ---- Timer Controls ----
function toggleTimer() {
  if (isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  if (timeLeft <= 0) return;

  // Ensure audio context is ready (needs user gesture)
  ensureAudioContext();

  isRunning = true;
  updateButtonState();
  setMascotIdle();
  timerWrapper.classList.add('running');

  intervalId = setInterval(() => {
    timeLeft--;
    updateDisplay();
    updateProgressRing();
    updatePageTitle();

    if (timeLeft <= 0) {
      clearInterval(intervalId);
      intervalId = null;
      isRunning = false;
      timerWrapper.classList.remove('running');
      onTimerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  isRunning = false;
  clearInterval(intervalId);
  intervalId = null;
  updateButtonState();
  setMascotSleeping();
  timerWrapper.classList.remove('running');
  updatePageTitle();
}

function resetTimer() {
  isRunning = false;
  clearInterval(intervalId);
  intervalId = null;

  timeLeft = MODES[currentMode].duration;
  totalTime = MODES[currentMode].duration;

  updateDisplay();
  updateProgressRing();
  updateButtonState();
  setMascotIdle();
  timerWrapper.classList.remove('running');
  updatePageTitle();
}

// ---- Timer Complete ----
function onTimerComplete() {
  playChime();
  setMascotJumping();

  if (currentMode === 'study') {
    // Mark pomodoro as completed
    completedPomodoros++;
    updateCycleDots();

    // Animate the just-completed dot
    const dotIndex = completedPomodoros - 1;
    if (dotIndex < TOTAL_CYCLES && dots[dotIndex]) {
      dots[dotIndex].classList.add('just-completed');
      setTimeout(() => dots[dotIndex].classList.remove('just-completed'), 600);
    }

    // After mascot jump, switch to break
    setTimeout(() => {
      if (completedPomodoros >= TOTAL_CYCLES) {
        // Long break after 4 pomodoros
        switchMode('long-break');
        completedPomodoros = 0;
      } else {
        switchMode('short-break');
      }
    }, 800);
  } else {
    // Break is over, back to study
    setTimeout(() => {
      if (currentMode === 'long-break') {
        completedPomodoros = 0;
      }
      switchMode('study');
      updateCycleDots();
    }, 800);
  }
}

// ---- Mode Switching ----
function switchMode(mode) {
  currentMode = mode;
  timeLeft = MODES[mode].duration;
  totalTime = MODES[mode].duration;
  isRunning = false;
  clearInterval(intervalId);
  intervalId = null;

  updateModeUI(mode);
  updateDisplay();
  updateProgressRing();
  updateButtonState();
  updateCycleDots();
  setMascotIdle();
  timerWrapper.classList.remove('running');
  updatePageTitle();
}

function updateModeUI(mode) {
  // Background layers
  Object.keys(bgLayers).forEach((key) => {
    bgLayers[key].classList.toggle('active', key === mode);
  });

  // App class for theming
  app.className = 'app';
  app.classList.add(`mode-${mode}`);

  // Tab buttons
  Object.keys(tabButtons).forEach((key) => {
    tabButtons[key].classList.toggle('active', key === mode);
  });
}

// ---- Display Updates ----
function updateDisplay() {
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  timerDisplay.textContent =
    String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}

function updateProgressRing() {
  const progress = timeLeft / totalTime;
  const offset = CIRCUMFERENCE * (1 - progress);
  progressFill.style.strokeDashoffset = offset;
}

function updateButtonState() {
  if (isRunning) {
    btnMainLabel.textContent = 'Pausa';
    playIcon.style.display = 'none';
    pauseIcon.style.display = 'block';
  } else {
    btnMainLabel.textContent = 'Avvia';
    playIcon.style.display = 'block';
    pauseIcon.style.display = 'none';
  }
}

function updateCycleDots() {
  dots.forEach((dot, i) => {
    dot.classList.remove('completed', 'active');
    if (i < completedPomodoros) {
      dot.classList.add('completed');
    } else if (i === completedPomodoros && currentMode === 'study') {
      dot.classList.add('active');
    }
  });

  const cycleNum = Math.min(completedPomodoros + 1, TOTAL_CYCLES);
  cycleLabel.textContent = `Ciclo ${cycleNum} di ${TOTAL_CYCLES}`;
}

function updatePageTitle() {
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const time = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  const modeLabel = MODES[currentMode].label;
  const status = isRunning ? '▶' : '⏸';
  document.title = `${status} ${time} — ${modeLabel} | Pomodoro`;
}

// ---- Mascot States ----
function setMascotIdle() {
  mascot.className = 'mascot';
  zzz.classList.remove('active');
  eyesOpen.style.display = '';
  eyesClosed.style.display = 'none';
  mouthSmile.style.display = '';
  mouthSleep.style.display = 'none';
}

function setMascotSleeping() {
  mascot.className = 'mascot sleeping';
  zzz.classList.add('active');
  eyesOpen.style.display = 'none';
  eyesClosed.style.display = '';
  mouthSmile.style.display = 'none';
  mouthSleep.style.display = '';
}

function setMascotJumping() {
  mascot.className = 'mascot jumping';
  zzz.classList.remove('active');
  eyesOpen.style.display = '';
  eyesClosed.style.display = 'none';
  mouthSmile.style.display = '';
  mouthSleep.style.display = 'none';

  // Return to idle after animation
  setTimeout(() => {
    mascot.classList.remove('jumping');
  }, 600);
}

// ---- Sound (Web Audio API) ----
function ensureAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playChime() {
  ensureAudioContext();

  const now = audioCtx.currentTime;

  // Three-note ascending arpeggio: C5 → E5 → G5 (major chord)
  const notes = [523.25, 659.25, 783.99];
  const noteDelay = 0.16;
  const duration = 1.8;

  notes.forEach((freq, i) => {
    const startTime = now + i * noteDelay;

    // Fundamental oscillator
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;

    // Harmonic for richness
    const osc2 = audioCtx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = freq * 2;

    // Gain nodes
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    const gain2 = audioCtx.createGain();
    gain2.gain.setValueAtTime(0, startTime);
    gain2.gain.linearRampToValueAtTime(0.04, startTime + 0.02);
    gain2.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.6);

    // Connect
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);

    // Play
    osc.start(startTime);
    osc.stop(startTime + duration);

    osc2.start(startTime);
    osc2.stop(startTime + duration * 0.6);
  });
}

// ---- Keyboard Shortcuts ----
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    toggleTimer();
  } else if (e.code === 'KeyR') {
    resetTimer();
  }
});

// ---- Start ----
init();
