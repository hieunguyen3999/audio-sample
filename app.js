const SAMPLE_PADS = [
  { key: "1", name: "Kick", file: "audio/kick.wav" },
  { key: "2", name: "Snare", file: "audio/snare.wav" },
  { key: "3", name: "Closed Hat", file: "audio/hihat-closed.wav" },
  { key: "4", name: "Open Hat", file: "audio/hihat-open.wav" },
  { key: "Q", name: "Clap", file: "audio/clap.wav" },
  { key: "W", name: "Rim", file: "audio/rim.wav" },
  { key: "E", name: "Tom Low", file: "audio/tom-low.wav" },
  { key: "R", name: "Tom Mid", file: "audio/tom-mid.wav" },
  { key: "A", name: "Tom High", file: "audio/tom-high.wav" },
  { key: "S", name: "Crash", file: "audio/crash.wav" },
  { key: "D", name: "Ride", file: "audio/ride.wav" },
  { key: "F", name: "Shaker", file: "audio/shaker.wav" },
  { key: "Z", name: "Perc 1", file: "audio/perc-1.wav" },
  { key: "X", name: "Perc 2", file: "audio/perc-2.wav" },
  { key: "C", name: "Vox Chop", file: "audio/vox-chop.wav" },
  { key: "V", name: "FX Hit", file: "audio/fx-hit.wav" }
];

const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const audioContext = AudioContextClass
  ? new AudioContextClass({ latencyHint: "interactive" })
  : null;

const sampleByKey = new Map(SAMPLE_PADS.map((sample) => [sample.key, sample]));
const sampleBuffers = new Map();
const padByKey = new Map();
const activeTimers = new WeakMap();

const padGrid = document.getElementById("padGrid");
const statusText = document.getElementById("statusText");

function setStatus(message) {
  statusText.textContent = message;
}

function renderPads() {
  const fragment = document.createDocumentFragment();

  SAMPLE_PADS.forEach((sample, index) => {
    const pad = document.createElement("button");
    pad.type = "button";
    pad.className = "pad";
    pad.dataset.key = sample.key;
    pad.setAttribute("aria-label", `${sample.name} sample on key ${sample.key}`);

    pad.innerHTML = `
      <span class="pad-key">${sample.key}</span>
      <span class="pad-name">${sample.name}</span>
      <span class="pad-id">Pad ${String(index + 1).padStart(2, "0")}</span>
    `;

    fragment.appendChild(pad);
    padByKey.set(sample.key, pad);
  });

  padGrid.appendChild(fragment);
}

function animatePad(key) {
  const pad = padByKey.get(key);

  if (!pad) {
    return;
  }

  const existingTimer = activeTimers.get(pad);

  if (existingTimer) {
    clearTimeout(existingTimer);
  }

  pad.classList.add("active");

  const timer = setTimeout(() => {
    pad.classList.remove("active");
  }, 120);

  activeTimers.set(pad, timer);
}

async function ensureAudioContextRunning() {
  if (!audioContext) {
    return false;
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  return true;
}

function playBuffer(key) {
  const buffer = sampleBuffers.get(key);

  if (!buffer || !audioContext) {
    return;
  }

  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);
  source.start(0);
}

async function triggerPad(key) {
  const normalizedKey = key.toUpperCase();

  if (!sampleByKey.has(normalizedKey)) {
    return;
  }

  animatePad(normalizedKey);

  try {
    const canPlay = await ensureAudioContextRunning();

    if (!canPlay) {
      setStatus("Web Audio API is not supported in this browser.");
      return;
    }

    playBuffer(normalizedKey);
  } catch (error) {
    console.error("Could not play sample:", error);
    setStatus("Audio engine blocked. Interact with the page and try again.");
  }
}

async function loadSample(sample) {
  try {
    const response = await fetch(sample.file);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
    sampleBuffers.set(sample.key, audioBuffer);

    return true;
  } catch (error) {
    console.warn(`Failed to load ${sample.file}:`, error.message);
    return false;
  }
}

async function preloadSamples() {
  if (!audioContext) {
    setStatus("Web Audio API is not supported in this browser.");
    return;
  }

  setStatus("Loading samples...");

  const results = await Promise.all(SAMPLE_PADS.map((sample) => loadSample(sample)));
  const loadedCount = results.filter(Boolean).length;

  if (loadedCount === SAMPLE_PADS.length) {
    setStatus(`Ready: ${loadedCount}/${SAMPLE_PADS.length} samples loaded.`);
    return;
  }

  setStatus(
    `Ready with missing files: ${loadedCount}/${SAMPLE_PADS.length} loaded. Add your sample files in /audio.`
  );
}

function bindEvents() {
  padGrid.addEventListener("click", (event) => {
    const pad = event.target.closest(".pad");

    if (!pad) {
      return;
    }

    void triggerPad(pad.dataset.key);
  });

  document.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;

    if (!sampleByKey.has(key)) {
      return;
    }

    event.preventDefault();
    void triggerPad(key);
  });
}

function init() {
  renderPads();
  bindEvents();
  void preloadSamples();
}

init();
