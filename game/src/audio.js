// System 15: procedural WebAudio, no audio files.
export function createAudio(log) {
  const say = typeof log === 'function' ? log : () => {};
  let ctx = null, master = null, windG = null, windF = null, engOsc = null, engG = null, musG = null, pad = null, mel = null, mStep = -1;
  const CH = [[110, 164.81, 220], [87.31, 110, 130.81], [130.81, 164.81, 196], [98, 123.47, 146.83]], MEL = [440, 523.25, 659.25, 587.33, 523.25, 440, 392, 329.63];
  let muted = false, on = false, stepAcc = 0, stepAlt = false, evCount = 0, steps = 0;
  const ui = document.getElementById('ui');
  const chip = document.createElement('div');
  chip.id = 'audio-chip';
  chip.style.cssText = 'position:fixed;right:14px;top:288px;z-index:20;background:rgba(16,25,35,.9);border:1px solid #344b5c;border-radius:8px;color:#4dd9e8;font:600 11px Rajdhani,Arial,sans-serif;letter-spacing:.12em;padding:5px 9px;cursor:pointer';
  chip.textContent = 'AUDIO ON [M]';
  chip.onclick = () => toggle();
  if (ui) ui.appendChild(chip); else document.body.appendChild(chip);

  function tone(f0, f1, dur, type, g) {
    if (!ctx || muted) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    gn.gain.setValueAtTime(0, t);
    gn.gain.linearRampToValueAtTime(g || 0.12, t + 0.008);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, fc, g) {
    if (!ctx || muted) return;
    const t = ctx.currentTime, len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fc;
    const gn = ctx.createGain(); gn.gain.value = g;
    s.connect(f); f.connect(gn); gn.connect(master);
    s.start(t);
  }
  function unlock() {
    if (on) { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const wsrc = ctx.createBufferSource(); wsrc.buffer = buf; wsrc.loop = true;
      windF = ctx.createBiquadFilter(); windF.type = 'lowpass'; windF.frequency.value = 320;
      windG = ctx.createGain(); windG.gain.value = 0.035;
      wsrc.connect(windF); windF.connect(windG); windG.connect(master); wsrc.start();
      engOsc = ctx.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 45;
      const engF = ctx.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 260;
      engG = ctx.createGain(); engG.gain.value = 0;
      engOsc.connect(engF); engF.connect(engG); engG.connect(master); engOsc.start();
      musG = ctx.createGain(); musG.gain.value = 0.09;
      const mF = ctx.createBiquadFilter(); mF.type = 'lowpass'; mF.frequency.value = 600;
      pad = [];
      for (const f of [110, 164.81, 220]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(mF); o.start(); pad.push(o); }
      mF.connect(musG); musG.connect(master);
      mel = ctx.createOscillator(); mel.type = 'sine'; mel.frequency.value = 440;
      const mg = ctx.createGain(); mg.gain.value = 0.05; mel.connect(mg); mg.connect(master); mel.start();
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lg = ctx.createGain(); lg.gain.value = 0.025;
      lfo.connect(lg); lg.connect(musG.gain); lfo.start();
      on = true;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (e) { ctx = null; }
  }
  function toggle() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.9;
    chip.textContent = muted ? 'AUDIO MUTED [M]' : 'AUDIO ON [M]';
    say(muted ? 'Audio muted. Press M to unmute.' : 'Audio on.');
    return muted;
  }
  function event(name, arg) {
    evCount++;
    if (name === 'unlock') { unlock(); return; }
    if (!ctx) return;
    if (name === 'ui') tone(1250, 0, 0.06, 'sine', 0.1);
    else if (name === 'scan') {
      tone(280, 1400, 0.4, 'sine', 0.14);
      if (arg === 'STRONG') setTimeout(() => { tone(1760, 0, 0.12, 'sine', 0.12); tone(2093, 0, 0.18, 'sine', 0.1); }, 320);
    } else if (name === 'collect') {
      tone(660, 0, 0.12, 'sine', 0.14);
      setTimeout(() => tone(880, 0, 0.16, 'sine', 0.14), 70);
    } else if (name === 'warn') {
      tone(440, 0, 0.14, 'square', 0.07);
      setTimeout(() => tone(440, 0, 0.14, 'square', 0.07), 180);
    } else if (name === 'storm') {
      noise(0.9, 900, 0.2);
      tone(180, 90, 0.9, 'sawtooth', 0.08);
    } else if (name === 'discovery') {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0, 0.22, 'sine', 0.13), i * 90));
    } else if (name === 'over') tone(330, 110, 1.1, 'sawtooth', 0.1);
  }
  function update(dt, speed, driving, storm) {
    if (!ctx) return;
    const t = ctx.currentTime, a = Math.abs(speed);
    const st = Math.floor(t / 2.4) % 8;
    if (st !== mStep) { mStep = st; const c = CH[st >> 1]; pad.forEach((o, i) => o.frequency.setTargetAtTime(c[i], t, 0.4)); mel.frequency.setTargetAtTime(MEL[st], t, 0.3); }
    if (driving) {
      engG.gain.setTargetAtTime(a > 0.3 ? Math.min(0.16, 0.03 + a * 0.009) : 0.02, t, 0.1);
      engOsc.frequency.setTargetAtTime(42 + a * 5.5, t, 0.1);
    } else engG.gain.setTargetAtTime(0, t, 0.15);
    windG.gain.setTargetAtTime((storm ? 0.11 : 0.045) + 0.025 * Math.sin(t * 0.45), t, 0.5);
    windF.frequency.setTargetAtTime((storm ? 850 : 300) + 120 * Math.sin(t * 0.23 + 1), t, 0.5);
    if (!driving && speed > 0.5) {
      stepAcc += speed * dt;
      const stride = speed > 5 ? 0.95 : 0.7;
      if (stepAcc >= stride) {
        stepAcc -= stride; stepAlt = !stepAlt; steps++;
        noise(0.08, stepAlt ? 380 : 320, 0.16);
      }
    } else stepAcc = 0;
  }
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyM') toggle();
    else if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  });
  window.addEventListener('pointerdown', () => {
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  });
  return {
    event, update, unlock, toggle,
    get muted() { return muted; },
    get started() { return on; },
    get events() { return evCount; },
    state() {
      return {
        on, muted, ctx: !!ctx, ctxState: ctx ? ctx.state : 'none',
        wind: windG ? +windG.gain.value.toFixed(3) : 0,
        music: musG ? +musG.gain.value.toFixed(3) : 0,
        engine: engG ? +engG.gain.value.toFixed(3) : 0,
        engFreq: engOsc ? Math.round(engOsc.frequency.value) : 0, events: evCount, steps,
      };
    },
  };
}
