let ac,
  master,
  bus,
  noise,
  voice,
  mic,
  analyser,
  micData,
  permission = 0,
  voiceEnd = 0;
function initSound() {
  if (ac) {
    ac.resume();
    return;
  }
  ac = new AudioContext();
  master = ac.createGain();
  master.gain.value = volume;
  let limiter = ac.createDynamicsCompressor();
  master.connect(limiter).connect(ac.destination);
  bus = ac.createGain();
  bus.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
  let a = noise.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = rand() * 2 - 1;
  let air = ac.createBufferSource();
  air.buffer = noise;
  air.loop = true;
  let f = ac.createBiquadFilter();
  f.frequency.value = 245;
  let g = ac.createGain();
  g.gain.value = 0.17;
  air.connect(f).connect(g).connect(bus);
  air.start();
  voice = new Audio(recording);
  let filter = ac.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 330;
  let gain = ac.createGain();
  gain.gain.value = 2.1;
  ac.createMediaElementSource(voice)
    .connect(filter)
    .connect(gain)
    .connect(master);
  voice.ontimeupdate = () => {
    if (voice.currentTime >= voiceEnd) voice.pause();
  };
}
function message(second) {
  voiceEnd = second ? 21 : 11.7;
  voice.currentTime = second ? 12 : 0;
  voice.play().catch(() => {});
  sound("ping");
  say(
    "MOM  /  " +
      (second
        ? "“I didn’t send you anything. Don’t open it.”"
        : "“My baby, it’s Mom. I’m stuck outside. The power’s gone again. Please find the three keys and open the gate. Hurry.”"),
    second ? 8 : 11,
  );
}
function listen() {
  let l = ac.listener,
    dir = cam.getWorldDirection(new V());
  l.setPosition(cam.position.x, cam.position.y, cam.position.z);
  l.setOrientation(dir.x, dir.y, dir.z, 0, 1, 0);
}
function sound(type, x, y, z, scale = 1) {
  if (!ac) return;
  let out = bus;
  if (x != null) {
    out = ac.createPanner();
    out.panningModel = "HRTF";
    out.refDistance = 1.7;
    out.rolloffFactor = 0.86;
    out.setPosition(x, y, z);
    out.connect(bus);
  }
  function note(t, d, hz, end, v, attack = 0.009, kind = "sine") {
    let n = ac.currentTime + t,
      src,
      g = ac.createGain(),
      f;
    if (kind == "noise") {
      src = ac.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      f = ac.createBiquadFilter();
      f.type = "bandpass";
      src.connect(f);
      f.connect(g);
    } else {
      src = ac.createOscillator();
      src.type = kind;
      src.connect(g);
      f = src;
    }
    f.frequency.setValueAtTime(hz, n);
    f.frequency.exponentialRampToValueAtTime(end, n + d);
    g.gain.setValueAtTime(0.00001, n);
    g.gain.exponentialRampToValueAtTime(v * scale, n + attack);
    g.gain.exponentialRampToValueAtTime(0.00001, n + d);
    g.connect(out);
    src.start(n);
    src.stop(n + d + 0.01);
  }
  const hiss = (t, d, h, e, v, a) => note(t, d, h, e, v, a, "noise");
  if (type == "knock" || type == "step" || type == "slam")
    for (let t of type == "knock" ? [0, 0.26, 0.74] : [0]) {
      note(t, 0.59, 131, 39, type == "step" ? 0.24 : 0.66);
      hiss(t, 0.35, 900, 106, 0.4);
      note(t + 0.075, 0.39, 83, 49, 0.15);
    }
  if (type == "breath") {
    hiss(0, 1.5, 530, 1750, 0.22, 0.7);
    hiss(1.19, 2.5, 1220, 255, 0.29, 0.51);
  }
  if (type == "door") {
    note(0, 1.1, 367, 82, 0.064, 0.19, "triangle");
    hiss(0.04, 1, 1135, 260, 0.16, 0.18);
    note(0.6, 0.38, 110, 42, 0.33);
  }
  if (type == "glass")
    for (let j = 0; j < 15; j++)
      note(rand() * 0.45, 0.5, 1300 + rand() * 2200, 980, 0.065);
  if (type == "ring")
    for (let t of [0, 0.13, 0.26, 0.39, 0.85, 0.98, 1.11]) {
      note(t, 0.23, 901, 893, 0.16, 0.012, "triangle");
      note(t, 0.27, 1200, 1192, 0.075);
    }
  if (type == "ping") {
    note(0, 0.43, 740, 740, 0.09);
    note(0.13, 0.68, 988, 988, 0.08);
  }
  if (type == "click") hiss(0, 0.12, 2300, 410, 0.21);
  if (type == "catch") {
    hiss(0, 1.7, 1850, 92, 0.68);
    for (let i = 0; i < 5; i++)
      note(0, 2, 180 + rand() * 91, 24, 0.115, 0.03, "sawtooth");
  }
}
function silence(d) {
  let p = bus.gain,
    n = ac.currentTime;
  p.cancelScheduledValues(n);
  p.setTargetAtTime(0, n, 0.018);
  p.setTargetAtTime(1, n + d, 0.025);
}
function stopMic() {
  permission++;
  mic?.getTracks().forEach((t) => t.stop());
  mic = analyser = null;
}
async function microphone(input) {
  if (!input.checked) {
    stopMic();
    return;
  }
  initSound();
  let seq = ++permission;
  try {
    let stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, autoGainControl: false },
    });
    if (seq != permission || !input.isConnected) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    mic = stream;
    analyser = ac.createAnalyser();
    analyser.fftSize = 1024;
    micData = new Float32Array(1024);
    ac.createMediaStreamSource(mic).connect(analyser);
  } catch {
    input.checked = false;
    $("privacy").innerText = "Mic unavailable. Play without it.";
  }
}
function loud() {
  if (!analyser) return false;
  analyser.getFloatTimeDomainData(micData);
  let total = 0;
  for (let v of micData) total += v * v;
  return total > 1.2;
}
addEventListener("pagehide", stopMic);
