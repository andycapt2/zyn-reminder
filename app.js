(() => {
  const DURATION_SECONDS = 20 * 60; // 20 minutes
  const RING_CIRCUMFERENCE = 2 * Math.PI * 146; // matches r="146" in SVG

  // DOM Elements
  const canButton = document.getElementById("can-button");
  const timerDisplay = document.getElementById("timer-display");
  const tapHint = document.getElementById("tap-hint");
  const statusText = document.getElementById("status-text");
  const progressCircle = document.getElementById("progress-circle");
  const pauseBtn = document.getElementById("pause-btn");
  const resetBtn = document.getElementById("reset-btn");
  const testSoundBtn = document.getElementById("test-sound-btn");
  const alarmModal = document.getElementById("alarm-modal");
  const dismissAlarmBtn = document.getElementById("dismiss-alarm-btn");
  const flavorLabel = document.getElementById("flavor-label");
  const swatches = document.querySelectorAll(".swatch");

  // Timer State
  let remainingSeconds = DURATION_SECONDS;
  let endTimeMs = null;
  let intervalId = null;
  let isRunning = false;
  let isPaused = false;

  // Web Audio API State
  let audioCtx = null;
  let alarmLoopId = null;

  function initAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playBeepBurst() {
    initAudioContext();
    const now = audioCtx.currentTime;
    const notes = [880, 1108.73, 1318.51, 1760]; // A5, C#6, E6, A6 chime

    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);

      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.32, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.35);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.38);
    });

    if (navigator.vibrate) {
      navigator.vibrate([250, 120, 250, 120, 400]);
    }
  }

  function startAlarmLoop() {
    stopAlarmLoop();
    playBeepBurst();
    alarmLoopId = setInterval(playBeepBurst, 1600);
  }

  function stopAlarmLoop() {
    if (alarmLoopId) {
      clearInterval(alarmLoopId);
      alarmLoopId = null;
    }
    if (navigator.vibrate) {
      navigator.vibrate(0);
    }
  }

  function formatTime(totalSecs) {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function updateUI() {
    timerDisplay.textContent = formatTime(remainingSeconds);

    const fractionRemaining = remainingSeconds / DURATION_SECONDS;
    const offset = RING_CIRCUMFERENCE * (1 - fractionRemaining);
    progressCircle.style.strokeDashoffset = offset;
  }

  function startTimer() {
    // Unlock audio on user gesture so mobile browsers allow alarm playback later
    initAudioContext();

    if (isRunning) return;

    if (remainingSeconds <= 0) {
      remainingSeconds = DURATION_SECONDS;
    }

    isRunning = true;
    isPaused = false;
    endTimeMs = Date.now() + remainingSeconds * 1000;

    canButton.classList.add("running");
    tapHint.textContent = "RUNNING";
    statusText.textContent = "Countdown active — keep this tab open for alarm";
    pauseBtn.disabled = false;
    pauseBtn.textContent = "Pause";
    resetBtn.disabled = false;

    tick();
    intervalId = setInterval(tick, 250);
  }

  function pauseTimer() {
    if (!isRunning) return;
    isRunning = false;
    isPaused = true;
    clearInterval(intervalId);
    intervalId = null;

    remainingSeconds = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
    canButton.classList.remove("running");
    tapHint.textContent = "TAP TO RESUME";
    statusText.textContent = "Timer paused";
    pauseBtn.textContent = "Resume";
    updateUI();
  }

  function resetTimer() {
    isRunning = false;
    isPaused = false;
    clearInterval(intervalId);
    intervalId = null;
    stopAlarmLoop();

    remainingSeconds = DURATION_SECONDS;
    endTimeMs = null;

    canButton.classList.remove("running");
    tapHint.textContent = "TAP TO START";
    statusText.textContent = "Tap the can to start your 20-minute countdown";
    pauseBtn.disabled = true;
    pauseBtn.textContent = "Pause";
    resetBtn.disabled = true;
    alarmModal.classList.add("hidden");
    updateUI();
  }

  function handleTimerComplete() {
    isRunning = false;
    isPaused = false;
    clearInterval(intervalId);
    intervalId = null;
    remainingSeconds = 0;
    updateUI();

    canButton.classList.remove("running");
    tapHint.textContent = "DONE";
    statusText.textContent = "20 minutes complete!";
    pauseBtn.disabled = true;

    alarmModal.classList.remove("hidden");
    startAlarmLoop();
  }

  function tick() {
    const secsLeft = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
    if (secsLeft !== remainingSeconds) {
      remainingSeconds = secsLeft;
      updateUI();
    }
    if (remainingSeconds <= 0) {
      handleTimerComplete();
    }
  }

  // Event Listeners
  canButton.addEventListener("click", () => {
    if (!isRunning) {
      startTimer();
    } else {
      pauseTimer();
    }
  });

  pauseBtn.addEventListener("click", () => {
    if (isRunning) {
      pauseTimer();
    } else if (isPaused) {
      startTimer();
    }
  });

  resetBtn.addEventListener("click", resetTimer);

  testSoundBtn.addEventListener("click", () => {
    playBeepBurst();
  });

  dismissAlarmBtn.addEventListener("click", () => {
    stopAlarmLoop();
    alarmModal.classList.add("hidden");
    resetTimer();
  });

  // Flavor / Color Theme Switcher
  swatches.forEach((swatch) => {
    swatch.addEventListener("click", () => {
      swatches.forEach((s) => s.classList.remove("active"));
      swatch.classList.add("active");

      const theme = swatch.dataset.theme;
      const label = swatch.dataset.label;
      document.documentElement.setAttribute("data-theme", theme);
      flavorLabel.textContent = label;
    });
  });

  // Ensure accurate time sync when returning to the mobile browser tab
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && isRunning) {
      tick();
    }
  });

  // Initial render
  progressCircle.style.strokeDasharray = RING_CIRCUMFERENCE;
  updateUI();
})();
