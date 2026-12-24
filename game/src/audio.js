// Synthesised vale music and small honest sounds: a plucked road-song loop,
// a delivery chime, a bike bell and rain. No audio files, no network.

export function createAudio() {
  return { ctx: null, muted: false, nextNote: 0, step: 0 };
}

const ROAD_SONG = [392, 440, 494, 587, 494, 440, 392, 330, 349, 392, 440, 494, 440, 392, 330, 294];

function ensureContext(audio) {
  if (!audio.ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio.ctx = new Ctor();
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function pluck(audio, freq, when, gainValue, type = 'triangle') {
  const ctx = audio.ctx;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.9);
  osc.connect(gain).connect(ctx.destination);
  osc.start(when);
  osc.stop(when + 1);
}

// Called from the game loop; schedules the next plucked note when due.
export function stepMusic(audio, time) {
  if (audio.muted || !audio.ctx) return;
  if (time < audio.nextNote) return;
  audio.nextNote = time + 0.42;
  const freq = ROAD_SONG[audio.step % ROAD_SONG.length];
  audio.step += 1;
  pluck(audio, freq, audio.ctx.currentTime, 0.045);
  if (audio.step % 4 === 0) pluck(audio, freq / 2, audio.ctx.currentTime, 0.03, 'sine');
}

export function startAudio(audio) {
  ensureContext(audio);
}

export function deliveryChime(audio) {
  if (audio.muted || !ensureContext(audio)) return;
  const now = audio.ctx.currentTime;
  [659, 784, 988, 1319].forEach((freq, i) => pluck(audio, freq, now + i * 0.11, 0.07));
}

export function stampSparkle(audio) {
  if (audio.muted || !ensureContext(audio)) return;
  const now = audio.ctx.currentTime;
  pluck(audio, 1568, now, 0.05, 'sine');
  pluck(audio, 2093, now + 0.07, 0.04, 'sine');
}

export function bikeBell(audio) {
  if (audio.muted || !ensureContext(audio)) return;
  const now = audio.ctx.currentTime;
  pluck(audio, 1976, now, 0.06, 'sine');
  pluck(audio, 1976, now + 0.16, 0.05, 'sine');
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted ? 'Sound off.' : 'Sound on — the road-song resumes.';
}
