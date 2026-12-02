/* Original eight-bar office score. Audio is synthesized locally from notes and percussion. */
const Sound = (() => {
  'use strict';
  const sampleRate = 22050;
  const changes = [
    { bass: 45, keys: [60, 64, 67, 71] }, { bass: 50, keys: [60, 64, 66, 69] },
    { bass: 43, keys: [59, 62, 66, 69] }, { bass: 48, keys: [59, 62, 64, 67] },
    { bass: 45, keys: [60, 64, 67, 71] }, { bass: 50, keys: [60, 64, 66, 69] },
    { bass: 40, keys: [59, 62, 64, 67] }, { bass: 43, keys: [59, 62, 64, 69] }
  ];
  // Written phrases, including rests. Notes are positioned on eighth notes within a bar.
  const phrases = [
    [[0, 76, 1.45], [3, 74, .65], [5, 71, 1.25]], [[1, 69, 1], [4, 74, 1.8]],
    [[0, 71, 1.3], [3, 69, .6], [5, 67, 1.4]], [[2, 64, .9], [4, 67, 2]],
    [[0, 72, 1.1], [3, 76, .7], [5, 79, 1.25]], [[1, 78, 1.05], [4, 74, 2]],
    [[0, 71, 1.45], [4, 67, .8], [6, 64, .8]], [[2, 67, 1.4], [5, 69, 1.35]]
  ];
  const moods = {
    office: {bpm: 82, shift: 0, melody: 1, rhythm: 1},
    together: {bpm: 88, shift: 2, melody: 1.12, rhythm: 1.1},
    obsolete: {bpm: 76, shift: -2, melody: .76, rhythm: .7},
    bubble: {bpm: 68, shift: -3, melody: .74, rhythm: .30},
    last: {bpm: 84, shift: -2, melody: .84, rhythm: .83},
    behind: {bpm: 73, shift: 0, melody: .78, rhythm: .55}
  };

  function instrument(kind, note, duration) {
    const samples = new Float32Array(Math.ceil(duration * sampleRate));
    const frequency = 440 * 2 ** ((note - 69) / 12);
    const period = 2 * Math.PI * frequency;
    let noise = 97531, previousNoise = 0, previousHigh = 0;
    for (let k = 0; k < samples.length; k++) {
      const t = k / sampleRate;
      const phase = t * period;
      const release = Math.min(1, (duration - t) / .12);
      let signal, amplitude;
      switch (kind) {
        case 'keys':
          // Tines retain a little midrange after their initial bell-like attack.
          signal = Math.sin(phase + .24 * Math.exp(-t * 6) * Math.sin(phase * 2)) +
            .27 * Math.sin(phase * 2.002) + .15 * Math.exp(-t * 5) * Math.sin(phase * 3.01);
          amplitude = Math.min(1, t / .009) * (.69 * Math.exp(-t * 3.6) + .31 * Math.exp(-t * 1.5));
          break;
        case 'lead':
          signal = Math.sin(phase + .42 * Math.exp(-t * 4.3) * Math.sin(phase * 2)) +
            .22 * Math.sin(phase * 2.003) + .09 * Math.sin(phase * 3);
          amplitude = Math.min(1, t / .018) * (.77 * Math.exp(-t * 2.3) + .23 * Math.exp(-t * .95));
          break;
        case 'bass':
          signal = .80 * Math.sin(phase) + .45 * Math.sin(phase * 2) + .17 * Math.sin(phase * 3);
          amplitude = Math.min(1, t / .012) * Math.exp(-t * 3.2);
          break;
        case 'kick':
          signal = Math.sin(2 * Math.PI * (66 * t + 2.7 * (1 - Math.exp(-t * 35))));
          amplitude = Math.min(1, t / .004) * Math.exp(-t * 14);
          break;
        default: {
          noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
          const white = noise / 2147483648 - 1;
          const high = white - previousNoise;
          previousNoise = white;
          previousHigh += .35 * (high - previousHigh);
          const rim = kind === 'rim';
          signal = rim ? .42 * Math.sin(2 * Math.PI * 880 * t) + .65 * previousHigh :
            .4 * high + .3 * previousHigh;
          amplitude = Math.min(1, t / .003) * Math.exp(-t * (rim ? 38 : 54));
        }
      }
      samples[k] = signal * amplitude * release;
    }
    return samples;
  }

  function compose(context, name) {
    const m = moods[name], beat = 60 / m.bpm;
    const length = Math.round(32 * beat * sampleRate);
    const buffer = context.createBuffer(2, length, sampleRate);
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
    const notes = new Map();
    function play(kind, note, when, duration, level, pan = 0) {
      const key = kind + '/' + note + '/' + duration;
      if (!notes.has(key)) notes.set(key, instrument(kind, note, duration));
      const data = notes.get(key);
      const start = Math.round(when * sampleRate) % length;
      const l = level * (1 - pan * .35), r = level * (1 + pan * .35);
      for (let i = 0, j = start; i < data.length; i++) {
        left[j] += l * data[i];
        right[j] += r * data[i];
        if (++j === length) j = 0; // Decays carry over the loop boundary.
      }
    }
    for (let b = 0; b < 8; b++) {
      const t = b * 4 * beat, chord = changes[b];
      const pulse = name === 'last', sparse = name === 'bubble';
      const swing = pulse ? 0 : .034;
      chord.keys.forEach((note, j) => {
        const shifted = note + m.shift;
        play('keys', shifted, t + .008 * j, 2.05, .12, (j - 1.5) * .34);
        const reply = sparse && b % 2 === 1 ? .042 : .071;
        play('keys', shifted, t + beat * 2.5 + swing + .008 * j, .99, reply, (1.5 - j) * .25);
      });
      play('bass', chord.bass + m.shift, t, 1.02, .25, -.06);
      if (!sparse) play('bass', chord.bass + m.shift + (b % 2 ? 7 : 12), t + 2 * beat, .68, .17, -.04);
      const phrase = pulse ? [[0, 72, .95], [2, 67, .85], [4, 72, .95], [6, 67, .85]] : phrases[b];
      phrase.forEach(([step, note, hold], j) => {
        if (sparse && j === 1) return;
        const when = t + step * beat / 2 + (step % 2 ? swing : 0) + .045;
        play('lead', note + m.shift, when, hold * beat + .18, .18 * m.melody, .13);
        play('lead', note + m.shift, when + beat * .75, hold * beat + .18, .038 * m.melody, -.56);
      });
      play('kick', 0, t, .26, .22 * m.rhythm);
      if (!sparse && b % 2 === 0) play('kick', 0, t + beat * 2.5 + swing, .26, .16 * m.rhythm);
      for (let step = 0; step < 8; step++) {
        if (sparse && step % 2 === 0) continue;
        const when = t + step * beat / 2 + (step % 2 ? swing : 0);
        play('hat', 0, when, .13, (step % 2 ? .045 : .027) * m.rhythm, .53);
        if (step === 2 || step === 6) play('rim', 0, when, .17, .13 * m.rhythm, -.36);
      }
    }
    // Keep the score present on small speakers without sacrificing headroom for mail chimes.
    let sum = 0;
    for (let k = 0; k < length; k++) sum += (left[k] ** 2 + right[k] ** 2) / 2;
    const scale = .14 / Math.sqrt(sum / length);
    function masterSample(value) {
      const v = value * scale, a = Math.abs(v);
      return a < .47 ? v : Math.sign(v) * (.47 + .30 * Math.tanh((a - .47) / .30));
    }
    for (let k = 0; k < length; k++) {
      left[k] = masterSample(left[k]); right[k] = masterSample(right[k]);
    }
    return buffer;
  }

  let ctx, master, playing, prepared, enabled = true, activated = false, scene = 'office';
  let preparedScene = '', offset = 0;
  function stopMusic(remember = true) {
    if (!playing) return;
    const {source, gain, began, startAt} = playing, now = ctx.currentTime;
    playing = null;
    offset = remember ? (startAt + Math.max(0, now - began)) % source.buffer.duration : 0;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + .042);
    source.stop(now + .045);
  }
  function startMusic() {
    if (!ctx || ctx.state !== 'running' || document.hidden || !enabled || playing) return;
    if (preparedScene !== scene) {
      prepared = compose(ctx, scene);
      preparedScene = scene;
    }
    const source = ctx.createBufferSource(), gain = ctx.createGain(), now = ctx.currentTime;
    source.buffer = prepared;
    source.loop = true;
    source.connect(gain); gain.connect(master);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + .055);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    playing = {source, gain, began: now, startAt: offset};
    source.start(now, offset);
  }
  function wake(event) {
    if (event?.isTrusted || navigator.userActivation?.isActive) activated = true;
    if (!enabled || document.hidden || !activated) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!ctx || ctx.state === 'closed') {
        ctx = new Audio(); master = ctx.createGain();
        master.gain.value = .94; master.connect(ctx.destination);
        ctx.onstatechange = startMusic;
        prepared = null; preparedScene = ''; playing = null;
      }
      if (ctx.state === 'running') startMusic();
      else ctx.resume().then(startMusic).catch(() => {});
    } catch { /* The next trusted interaction can retry after an audio device change. */ }
  }
  // Leave the device connected. A radio switch only changes the mix and stops
  // the score at its current beat. System interruptions are handled by wake().
  function syncOutput(event) {
    const audible = enabled && !document.hidden;
    if (ctx && ctx.state !== 'closed') {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(audible ? .94 : 0, now + .012);
    }
    if (audible) wake(event);
    else stopMusic();
  }
  function set(value) {
    enabled = Boolean(value);
    syncOutput();
  }
  function fx(kind) {
    if (!enabled || document.hidden) return;
    wake();
    if (!ctx || !activated) return;
    const notes = {click:[71], open:[64,71], mail:[79,86], gain:[72,76,79], loss:[70,65], unlock:[67,71,74,79], cat:[55,57,55]}[kind] || [71];
    notes.forEach((note, i) => {
      const voice = ctx.createOscillator(), env = ctx.createGain(), now = ctx.currentTime + .015 + i * .075;
      const cat = kind === 'cat', click = kind === 'click', duration = click ? .075 : .22;
      voice.type = cat || click ? 'triangle' : 'sine';
      voice.frequency.value = 440 * 2 ** ((note - 69) / 12);
      env.gain.setValueAtTime(.0001, now);
      env.gain.exponentialRampToValueAtTime(click ? .095 : .19, now + .008);
      env.gain.exponentialRampToValueAtTime(.0001, now + duration);
      voice.connect(env); env.connect(master);
      voice.onended = () => { voice.disconnect(); env.disconnect(); };
      voice.start(now); voice.stop(now + duration + .008);
    });
  }
  // A touch's pointerdown can precede user activation on mobile. Retry on release,
  // keyboard, and accessible clicks, including after a platform audio interruption.
  for (const event of ['pointerup','keydown','click'])
    document.addEventListener(event, wake, {capture: true, passive: true});
  document.addEventListener('visibilitychange', () => syncOutput());
  window.addEventListener('pageshow', () => syncOutput());
  return {
    wake, set, fx, init(value) { enabled = Boolean(value); },
    scene(value) {
      const next = Object.hasOwn(moods, value) ? value : 'office';
      if (next === scene) return;
      stopMusic(false); offset = 0; scene = next; startMusic();
    }
  };
})();
