const SAMPLE_LIBRARY = {
  kitName: "Foundation Kit",
  samples: [
    { id: "pad-01", key: "1", title: "Kick", url: "audio/kick.wav" },
    { id: "pad-02", key: "2", title: "Snare", url: "audio/snare.wav" },
    {
      id: "pad-03",
      key: "3",
      title: "Closed Hat",
      url: "audio/hihat-closed.wav"
    },
    { id: "pad-04", key: "4", title: "Open Hat", url: "audio/hihat-open.wav" },
    { id: "pad-05", key: "Q", title: "Clap", url: "audio/clap.wav" },
    { id: "pad-06", key: "W", title: "Rim", url: "audio/rim.wav" },
    { id: "pad-07", key: "E", title: "Tom Low", url: "audio/tom-low.wav" },
    { id: "pad-08", key: "R", title: "Tom Mid", url: "audio/tom-mid.wav" },
    { id: "pad-09", key: "A", title: "Tom High", url: "audio/tom-high.wav" },
    { id: "pad-10", key: "S", title: "Crash", url: "audio/crash.wav" },
    { id: "pad-11", key: "D", title: "Ride", url: "audio/ride.wav" },
    { id: "pad-12", key: "F", title: "Shaker", url: "audio/shaker.wav" },
    { id: "pad-13", key: "Z", title: "Perc 1", url: "audio/perc-1.wav" },
    { id: "pad-14", key: "X", title: "Perc 2", url: "audio/perc-2.wav" },
    { id: "pad-15", key: "C", title: "Vox Chop", url: "audio/vox-chop.wav" },
    { id: "pad-16", key: "V", title: "FX Hit", url: "audio/fx-hit.wav" }
  ]
};

const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const audioContext = AudioContextClass
  ? new AudioContextClass({ latencyHint: "interactive" })
  : null;

const masterGainNode = audioContext ? audioContext.createGain() : null;

if (masterGainNode) {
  masterGainNode.gain.value = 0.8;
  masterGainNode.connect(audioContext.destination);
}

const sampleByKey = new Map(SAMPLE_LIBRARY.samples.map((sample) => [sample.key, sample]));
const sampleById = new Map(SAMPLE_LIBRARY.samples.map((sample) => [sample.id, sample]));
const sampleBuffers = new Map();
const padById = new Map();
const glowTimers = new WeakMap();

const padGrid = document.getElementById("padGrid");
const statusText = document.getElementById("statusText");
const volumeControl = document.getElementById("volumeControl");
const volumeValue = document.getElementById("volumeValue");

function setStatus(message) {
  if (statusText) {
    statusText.textContent = message;
  }
}

function buildPadGrid() {
  if (!padGrid) {
    return;
  }

  const fragment = document.createDocumentFragment();

  SAMPLE_LIBRARY.samples.forEach((sample, index) => {
    const pad = document.createElement("button");
    pad.type = "button";
    pad.className = "pad";
    pad.dataset.sampleId = sample.id;
    pad.dataset.key = sample.key;
    pad.setAttribute("aria-label", `${sample.title} on key ${sample.key}`);

    pad.innerHTML = `
      <span class="pad-key">${sample.key}</span>
      <span class="pad-title">${sample.title}</span>
      <span class="pad-id">${String(index + 1).padStart(2, "0")}</span>
    `;

    pad.addEventListener("animationend", (event) => {
      if (event.animationName === "pad-glow") {
        pad.classList.remove("is-playing");
      }
    });

    padById.set(sample.id, pad);
    fragment.appendChild(pad);
  });

  padGrid.innerHTML = "";
  padGrid.appendChild(fragment);
}

function glowPad(sampleId) {
  const pad = padById.get(sampleId);

  if (!pad) {
    return;
  }

  const previousTimer = glowTimers.get(pad);

  if (previousTimer) {
    clearTimeout(previousTimer);
  }

  pad.classList.remove("is-playing");
  void pad.offsetWidth;
  pad.classList.add("is-playing");

  const timer = setTimeout(() => {
    pad.classList.remove("is-playing");
  }, 280);

  glowTimers.set(pad, timer);
}

async function ensureAudioReady() {
  if (!audioContext) {
    setStatus("Web Audio API is not supported in this browser.");
    return false;
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  return true;
}

function playSample(sample) {
  if (!audioContext || !masterGainNode) {
    return;
  }

  const buffer = sampleBuffers.get(sample.id);

  if (!buffer) {
    return;
  }

  const sourceNode = audioContext.createBufferSource();
  sourceNode.buffer = buffer;
  sourceNode.connect(masterGainNode);
  sourceNode.start(0);
}

async function triggerSample(sample) {
  if (!sample) {
    return;
  }

  glowPad(sample.id);

  try {
    const isReady = await ensureAudioReady();

    if (!isReady) {
      return;
    }

    playSample(sample);
  } catch (error) {
    console.error("Could not play sample:", error);
    setStatus("Audio engine blocked. Click or tap once, then try again.");
  }
}

async function fetchAndDecodeSample(sample) {
  if (!audioContext) {
    return false;
  }

  try {
    const response = await fetch(sample.url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const fileBuffer = await response.arrayBuffer();
    const decodedBuffer = await audioContext.decodeAudioData(fileBuffer.slice(0));
    sampleBuffers.set(sample.id, decodedBuffer);

    return true;
  } catch (error) {
    console.warn(`Failed to load ${sample.url}:`, error.message);
    return false;
  }
}

async function preloadSamples() {
  if (!audioContext) {
    setStatus("Web Audio API is not supported in this browser.");

    if (volumeControl) {
      volumeControl.disabled = true;
    }

    return;
  }

  setStatus("Loading samples...");

  const results = await Promise.all(
    SAMPLE_LIBRARY.samples.map((sample) => fetchAndDecodeSample(sample))
  );
  const loadedCount = results.filter(Boolean).length;

  if (loadedCount === SAMPLE_LIBRARY.samples.length) {
    setStatus(`Ready: ${loadedCount}/${SAMPLE_LIBRARY.samples.length} samples loaded.`);
    return;
  }

  setStatus(
    `Ready with missing files: ${loadedCount}/${SAMPLE_LIBRARY.samples.length} loaded. Check the audio/ folder.`
  );
}

function updateMasterVolume(rawValue) {
  if (!masterGainNode || !audioContext) {
    return;
  }

  const numericValue = Number(rawValue);
  const normalizedVolume = Number.isFinite(numericValue)
    ? Math.min(1, Math.max(0, numericValue / 100))
    : 0.8;

  masterGainNode.gain.setTargetAtTime(normalizedVolume, audioContext.currentTime, 0.015);

  if (volumeValue) {
    volumeValue.textContent = `${Math.round(normalizedVolume * 100)}%`;
  }
}

function bindVolumeControl() {
  if (!volumeControl) {
    return;
  }

  volumeControl.addEventListener("input", (event) => {
    updateMasterVolume(event.target.value);
  });

  updateMasterVolume(volumeControl.value);
}

function bindPadEvents() {
  if (!padGrid) {
    return;
  }

  padGrid.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }

    const pad = event.target.closest(".pad");

    if (!pad) {
      return;
    }

    const sample = sampleById.get(pad.dataset.sampleId);
    void triggerSample(sample);
  });

  document.addEventListener("keydown", (event) => {
    if (event.repeat) {
      return;
    }

    const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
    const sample = sampleByKey.get(key);

    if (!sample) {
      return;
    }

    event.preventDefault();
    void triggerSample(sample);
  });
}

function init() {
  if (!padGrid) {
    console.error("Missing #padGrid element in the page.");
    return;
  }

  buildPadGrid();
  bindPadEvents();
  bindVolumeControl();
  void preloadSamples();
}

init();
