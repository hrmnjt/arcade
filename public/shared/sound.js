// A tiny WebAudio synth, shared by every game: soft plucked notes, nothing to
// download.

const VOLUME = 0.5;
const MAX_VOICES = 16;
const FRESH_MS = 250;

let context = null;
let output = null;
let voices = 0;
let muted = false;

export function setMuted(value) {
  muted = value;
}

/** Play one plucked note. `midi` is a MIDI note number (60 is middle C). */
export function note(midi, { delay = 0, length = 0.5, gain = 0.3 } = {}) {
  const pitch = 440 * 2 ** ((midi - 69) / 12);
  voice({ type: 'triangle', from: pitch, to: pitch, delay, length, gain });
}

/** A falling "bloop", for taking something away. */
export function swoop() {
  voice({ type: 'sine', from: 520, to: 180, delay: 0, length: 0.18, gain: 0.3 });
}

function voice({ type, from, to, delay, length, gain }) {
  whenReady(() => {
    if (voices >= MAX_VOICES) return;
    const start = context.currentTime + delay;
    const end = start + length;
    const osc = context.createOscillator();
    const envelope = context.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, end);

    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(gain, start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.001, end);

    osc.connect(envelope).connect(output);
    osc.start(start);
    osc.stop(end);
    voices += 1;
    osc.onended = () => {
      voices -= 1;
      envelope.disconnect();
    };
  });
}

function whenReady(play) {
  if (muted) return;
  if (!context) {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = VOLUME;
    // Ten keys at once should get louder, not crackle.
    output.connect(context.createDynamicsCompressor()).connect(context.destination);
  }
  if (context.state === 'running') {
    play();
    return;
  }
  // Browsers keep audio paused until a real key press or tap. If waking up
  // takes a while, drop the note rather than play a pile of stale ones.
  const asked = performance.now();
  context.resume().then(
    () => {
      if (performance.now() - asked < FRESH_MS) play();
    },
    () => {},
  );
}
