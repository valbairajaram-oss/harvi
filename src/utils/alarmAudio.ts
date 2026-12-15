let intervalId: number | null = null;
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSingleTone(tone = 'chime') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes =
    tone === 'urgent' ? [980, 780, 980] : tone === 'bell' ? [660, 880] : [784, 988, 1175];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tone === 'urgent' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.16);
    gain.gain.setValueAtTime(0.22, now + idx * 0.16);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.16);
    osc.stop(now + idx * 0.16 + 0.26);
  });
}

export function startAlarmLoop(tone = 'chime') {
  if (intervalId !== null) return;
  playSingleTone(tone);
  intervalId = window.setInterval(() => playSingleTone(tone), 1800);
}

export function stopAlarmLoop() {
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
}
