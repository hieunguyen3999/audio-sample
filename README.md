# Web Audio Sampler

A responsive 16-pad drum sampler built with the Web Audio API.

## Features

- Dynamic 16-pad rendering from a single sample data model
- Keyboard mapping and pointer interaction
- Low-latency playback with one AudioContext and BufferSource nodes
- Global master volume slider
- Glassmorphism-inspired production dashboard UI
- Glow feedback animation when pads are triggered

## Project Structure

.
|-- index.html
|-- assets/
| |-- css/
| | `-- style.css
|   `-- js/
| `-- app.js
|-- audio/
|   `-- (put your 16 .wav files here)
`-- README.md

## Sample Naming

The app expects these files inside the audio folder:

- kick.wav
- snare.wav
- hihat-closed.wav
- hihat-open.wav
- clap.wav
- rim.wav
- tom-low.wav
- tom-mid.wav
- tom-high.wav
- crash.wav
- ride.wav
- shaker.wav
- perc-1.wav
- perc-2.wav
- vox-chop.wav
- fx-hit.wav

## Run

1. Serve the project with any local web server.
2. Open index.html in your browser.
3. Click pads or use keys 1-4, Q-R, A-F, Z-V.

## Notes

- Autoplay policies may suspend audio until the first user interaction.
- If any sample is missing, status text will report how many files loaded.
