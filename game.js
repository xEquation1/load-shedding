// Each gate release draws on a separate four-and-a-half minute backup cycle.
const interval = 270;
let cycle = 0,
  caller = null,
  callDue = 192,
  ringAt = 0,
  deadline = 0,
  faceSeen = false,
  warned = false,
  reprieve = 0,
  cutAt = 0;
function remaining() {
  return Math.max(0, Math.ceil(cycle + interval - time));
}
function countdown(n) {
  return Math.floor(n / 60) + "∶" + String(n % 60).padStart(2, "0");
}
function hangup() {
  if (caller) caller.led.visible = false;
  caller = null;
  callDue = time + 39 + rand() * 28;
}
function calls() {
  if (used === 3) return;
  if (
    !caller &&
    time > callDue &&
    time > reprieve &&
    remaining() > 32 &&
    voice.paused
  ) {
    caller = pick(phones.filter((p) => dist(p, player()) > 5));
    deadline = time + 27;
    ringAt = time;
    caller.led.visible = true;
    if (voice.paused) say("Answer the phone. Quickly.", 6);
  }
  if (!caller) return;
  if (time > deadline) {
    hangup();
    sound("ring", x, 1.6, z);
    attract(x, z, 36);
    say("It hears you.", 3);
  } else if (time > ringAt) {
    sound("ring", caller.x, 1.45, caller.z);
    ringAt = time + 4.3;
  }
}
let mode = "title",
  volume = 0.68,
  sensitivity = 1,
  reduced = false,
  started = false,
  pausedVoice = false;
let x = -5.3,
  z = 8,
  yaw = -Math.PI / 2,
  pitch = 0,
  crouch = false,
  hidden = null,
  held = {},
  time = 0,
  charge = 82,
  on = true,
  bob = 0,
  stride = 0,
  keys = 0,
  used = 0,
  second = false,
  erased = false,
  secret = false,
  glass = 3,
  subUntil = 0,
  notice = "",
  near = null,
  active = null,
  pin = "",
  flash = 0,
  scareAt = Infinity,
  ghost = 0,
  behind = false,
  room = -1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  player = () => ({ x, z });
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const texts = [
  "Mom saved every tea bag after Dad lost his job. This one’s wet. Still warm.",
  "Something has chewed through the lid. The teeth marks are on the inside.",
  "The dial’s stuck on a station that reads out the names of missing children.",
  "Our Sunday record. Dad scratched a warning into the vinyl. “It learns a voice by listening.”",
  "A strand of black hair runs from the soap all the way into the drain.",
  "The prescription says to take one whenever I hear my mother downstairs.",
  "“Third night. I hid in the same place. Tonight it knocked.”",
  "The hands go backwards whenever I hold my breath.",
  "A tiny version of the bus to Park Station. A figure sits in every window. All facing me.",
  "Perfect attendance. I remember missing the whole winter.",
  "Red thread, tied in a knot for every night the lights went out.",
  "Mom’s perfume. The same smell that comes up through the floorboards.",
];
clues.forEach((o, i) => {
  o.story = texts[i];
  o.digit = 1 + Math.floor(rand() * 9);
});
let order = shuffle([0, 1, 2, 3, 4, 5]);
let halves = [...order.map((i) => shuffle(clues.filter((c) => c.room === i)))];
let list = [...halves.map((a) => a[0]), ...halves.map((a) => a[1])];
cases.forEach((o, i) => {
  o.parts = list.slice(i * 4, i * 4 + 4);
  o.code = o.parts.map((c) => c.digit).join("");
});
function say(s, d = 4) {
  notice = s;
  subUntil = time + d;
}
function panel(state, tag, title, html) {
  if (mode == "play") {
    pausedVoice = voice && !voice.paused;
    voice?.pause();
    ac?.suspend();
  }
  releaseTouches();
  $("panel").dataset.page = state;
  $("panel").scrollTop = 0;
  if (mobile)
    html = html
      .replace(
        /<small>WASD.*?<\/small>/g,
        "<small>Left stick · Move &nbsp; / &nbsp; Drag right · Look<br>Tap Run to sprint</small>",
      )
      .replace("Mouse sensitivity", "Look sensitivity")
      .replace("Press N", "Tap Notes");
  mode = state;
  held = {};
  document.exitPointerLock?.();
  $("menu").hidden = $("hud").hidden = true;
  $("modal").hidden = false;
  $("panel").innerHTML =
    '<div class="meta">' + tag + "</div><h2>" + title + "</h2>" + html;
}
function back() {
  if (started) pause();
  else {
    mode = "title";
    titleDrawn = false;
    $("modal").hidden = true;
    $("menu").hidden = false;
  }
}
function toggle() {
  return (
    '<label>Reduced flash<input type="checkbox" ' +
    (reduced ? "checked" : "") +
    ' onchange="reduced=this.checked"></label>'
  );
}
function warning() {
  panel(
    "warning",
    "Content warning",
    "Before you enter",
    "<p>Flashing lights. Loud. Jumpscares.</p>" +
      toggle() +
      '<hr><small>WASD move · Mouse look · Shift run · C crouch<br>E interact · F torch · Q throw glass · N notes<br>Esc pause · Arrow keys also look</small><p>It hears footsteps, doors and breaking glass.</p><button class="primary" onclick="begin()">Enter flat →</button><button onclick="back()">Back</button>',
  );
}
function settings() {
  panel(
    "settings",
    "Preferences",
    "Settings",
    '<label>Volume<input type=range min=0 max=100 value="' +
      volume * 100 +
      '" oninput="volume=this.value/100;if(master)master.gain.value=volume"></label><label>Mouse sensitivity<input type=range min=10 max=250 value="' +
      sensitivity * 100 +
      '" oninput="sensitivity=this.value/100"></label>' +
      toggle() +
      "<label>Microphone<input type=checkbox " +
      (mic ? "checked" : "") +
      ' onchange="microphone(this)"></label><p id="privacy">Noise gives you away. Volume stays on this device. No recording or uploads.</p><button onclick="back()">← Back</button>',
  );
}
function begin() {
  started = true;
  initSound();
  play();
  message(false);
}
function play() {
  if (phonePortrait()) return;
  mode = "play";
  $("modal").hidden = $("menu").hidden = true;
  $("hud").hidden = false;
  ac.resume();
  if (pausedVoice) voice.play().catch(() => {});
  pausedVoice = false;
  if (mobile) {
    syncTouch();
    return;
  }
  try {
    $("world")
      .requestPointerLock()
      ?.catch(() => {});
  } catch {}
}
function pause() {
  panel(
    "pause",
    "Flat 06  /  " + clock(),
    "Paused",
    "<small>WASD move · Shift run · C crouch · E interact<br>F torch · Q throw glass · N notes · Esc pause</small><p>" +
      task() +
      '</p><button class="primary" onclick="play()">Resume</button><button onclick="settings()">Settings</button><button onclick="location.reload()">Restart</button>',
  );
}
function clock() {
  return "03:" + String(Math.floor(time / 60) % 60).padStart(2, "0");
}
function task() {
  const line = objective();
  return mobile
    ? line
        .replaceAll(" · N notes", " · Notes")
        .replace(" · N help", " · Notes")
        .replace("E leave", "Tap Leave")
        .replace("E · ", "Interact · ")
    : line;
}
function objective() {
  if (caller)
    return (
      "Ringing · " +
      names[caller.i] +
      " · " +
      Math.ceil(deadline - time) +
      "s" +
      (hidden ? " · E leave" : "")
    );
  if (hidden) return "Quiet · E leave";
  if (keys > used && remaining())
    return "Lock " + keys + " ready in " + countdown(remaining()) + " · N help";
  if (keys > used) return "Key " + keys + " · North gate";
  if (used === 3) return "E · Decide at the gate";
  let o = cases[used];
  return o.seen
    ? "Safe " +
        (used + 1) +
        " · " +
        o.parts.filter((c) => c.read).length +
        "/4 marks · N notes"
    : "Safe " + (used + 1) + " · " + names[o.room] + " · N notes";
}
function marks(o) {
  return o.parts
    .map(
      (c) =>
        '<p style="margin:6px 0"><b>' +
        (c.read ? c.digit : "?") +
        "</b> &nbsp; " +
        c.name +
        " &nbsp; / &nbsp; " +
        names[c.room] +
        "</p>",
    )
    .join("");
}
function notes() {
  let o = cases[used];
  panel(
    "notes",
    "Phone  /  Notes",
    task().replace(/ · (N )?(notes|help)$/i, ""),
    "<small>North ↑ &nbsp; Gate</small><p>Kitchen &nbsp; / &nbsp; Lounge<br>Bathroom &nbsp; / &nbsp; Study<br>My room &nbsp; / &nbsp; Mom’s room</p><hr>" +
      (o?.seen
        ? marks(o)
        : "<p>" +
          (used === 3
            ? "All three locks are set."
            : "Check the safe for the order.") +
          "</p>") +
      (used < 3
        ? "<hr><small>Backup timer · " +
          countdown(remaining()) +
          "</small><p>Each lock needs 4:30. Search while it charges. Answer by the door or your phone rings.</p>"
        : "") +
      "<p>" +
      (second
        ? "Mom · “I didn’t send you anything. Don’t open it.”"
        : "Mom · “Please find the three keys and open the gate.”") +
      '</p><button onclick="play()">Close</button><button onclick="play();message(second)">Replay note</button>',
  );
}
function safe(o) {
  if (o.id !== used || keys > used)
    return say(o.id < keys ? "Empty." : "Try the next lock first.");
  active = o;
  o.seen = true;
  pin = "";
  let ready = o.parts.every((c) => c.read);
  panel(
    "safe",
    "Gate key  /  0" + (used + 1),
    "Four marks, in order",
    marks(o) +
      (ready
        ? '<hr><div id="pin">____</div><div id="pad">' +
          Array.from(
            "1234567890",
            (d) => '<button onclick="digit(' + d + ')">' + d + "</button>",
          ).join("") +
          "</div>"
        : "<p>Find the marks. Press N to check them.</p>") +
      '<button onclick="play()">Leave</button>',
  );
}
function digit(d) {
  if (!$("pin")) return;
  pin += d;
  $("pin").textContent = pin.padEnd(4, "_");
  if (pin.length === 4) {
    play();
    if (pin !== active.code) {
      sound("slam", x, 1, z);
      attract(x, z, 15);
      say("Wrong code.");
      return;
    }
    keys++;
    sound("glass", x, 1, z, 0.42);
    attract(x, z, 14);
    say("Key " + keys + " taken.", 4);
  }
}
function end(i) {
  let story = [
    [
      "The fourth key",
      "The gate opens. Mom stands barefoot in the passage. Behind her, another Mom. And another. Each holds a key to the next floor. Upstairs, a phone rings.",
    ],
    [
      "Daybreak",
      "The key snaps. The knocking lasts until dawn. At seven, Mom brings a locksmith. Neither of you mentions the wet footprints from your cupboard to the gate.",
    ],
    [
      "No subscriber",
      "You turn the portrait to the wall. Something takes your phone under the bars. The lights return. Dad’s back in the photo. Who took it? You can’t remember.",
    ],
  ][i];
  panel(
    "end",
    i === 2 ? "Hidden ending  /  03" : "Ending  /  0" + (i + 1),
    story[0],
    "<p>" +
      story[1] +
      "</p><small>" +
      clock() +
      ' · Hillbrow, Johannesburg</small><hr><button onclick="location.reload()">Play again</button>',
  );
  stopMic();
  ac.resume();
  bus.gain.value = 0;
  soundEnd(i);
}
function soundEnd(i) {
  bus.gain.cancelScheduledValues(ac.currentTime);
  bus.gain.value = 0.56;
  sound(i === 0 ? "catch" : i === 1 ? "knock" : "ping", 0, 1, -12);
}
function useGate() {
  if (keys > used && remaining()) {
    say("Backup timer · " + countdown(remaining()) + ". Stay alive.");
    return;
  }
  if (keys > used) {
    cycle = time;
    hangup();
    bolts[used].rotation.z = Math.PI / 2;
    used++;
    sound("door", 0, 1, -12);
    attract(0, -11, 17);
    say(
      "Lock " +
        used +
        " turns. " +
        (used === 3
          ? "The gate is loose."
          : "Next safe · " + names[cases[used].room] + "."),
    );
    return;
  }
  if (used < 3) return say("Three locks. " + (3 - used) + " still need keys.");
  if (!second) {
    second = true;
    message(true);
    return;
  }
  panel(
    "choice",
    "03 locks  /  00 left",
    "“Baby, I can see you.”",
    '<p>Fingers grip the bars. Your phone buzzes.</p><button onclick="end(0)">Open gate</button><button onclick="end(1)">Break key</button>' +
      (secret ? '<button onclick="end(2)">Give phone</button>' : "") +
      '<button onclick="play()">Step away</button>',
  );
}
function interact(o) {
  if (hidden) {
    hidden = null;
    $("slats").hidden = true;
    sound("door", x, 1, z, 0.34);
    return;
  }
  if (!o) return;
  switch (o.type) {
    case "gate":
      return useGate();
    case "phone":
      if (o === caller) {
        hangup();
        sound("click");
        say("Dead line.");
        silence(0.45);
      } else say("No dial tone.");
      break;
    case "safe":
      return safe(o);
    case "photo":
      if (erased && !on) {
        secret = true;
        say("Dad wrote “Give it the voice. Keep the door shut.”", 7);
      } else
        say(
          erased
            ? "Dad’s face is gone. The frame reads “LIGHTS OUT”."
            : "Dad, me and Mom. Hillbrow, 2006.",
        );
      break;
    case "clue":
      if (!cases[used]?.parts.includes(o) && !o.read) {
        say("No mark. Check the safe.");
        break;
      }
      o.read = true;
      sound("click");
      panel(
        "read",
        names[o.room] + "  /  " + o.name,
        "Mark &nbsp; " + o.digit,
        "<p>" +
          o.story +
          '</p><small>Copied to notes</small><hr><button onclick="play()">Put back</button>',
      );
      break;
    case "hide":
      hidden = o;
      x = o.x;
      z = o.z + 0.18;
      o.uses++;
      on = false;
      yaw = Math.PI;
      pitch = 0;
      $("slats").hidden = false;
      sound("door", x, 1, z, 0.25);
      say(
        o.uses > 1 ? "It remembers this place." : "Wait for the steps to fade.",
      );
      break;
    case "door":
      if (Math.abs(x - o.x) < 0.43 && Math.abs(z - o.z) < 0.97)
        return say("Step back.");
      o.open = !o.open;
      sound("door", o.x, 1, o.z);
      attract(x, z, crouch ? 4 : 12);
      break;
    case "cell":
      if (charge > 95) return say("Save it for later.");
      charge = Math.min(100, charge + 25);
      o.done = true;
      o.mesh.visible = false;
      sound("ping");
      break;
  }
}

function blocked(a, b, r = 0.23, ignore = false, sight = false) {
  if (Math.abs(a) > 8.86 || Math.abs(b) > 11.88) return true;
  for (let o of solid)
    if (
      (!sight || !(o.top < 0.95)) &&
      Math.abs(a - o.x) < o.a + r &&
      Math.abs(b - o.z) < o.b + r
    )
      return true;
  for (let o of doors) {
    if (
      o.angle < 0.72 &&
      !ignore &&
      Math.abs(a - o.x) < 0.07 + r &&
      Math.abs(b - o.z) < 0.73 + r
    )
      return true;
    if (
      o.angle >= 0.72 &&
      (a - o.x) * o.s > -r &&
      (a - o.x) * o.s < 1.44 + r &&
      Math.abs(b - o.z + 0.72) < 0.05 + r
    )
      return true;
  }
  return false;
}
function clear(a, b, skipDoor = false) {
  let n = Math.ceil(dist(a, b) * 11);
  for (let i = 1; i < n - 1; i++)
    if (
      blocked(
        a.x + ((b.x - a.x) * i) / n,
        a.z + ((b.z - a.z) * i) / n,
        0.015,
        skipDoor,
        true,
      )
    )
      return false;
  return true;
}
function aim() {
  let f = cam.getWorldDirection(new V()),
    best = 0.75,
    obj = null;
  for (let o of objects) {
    if (o.done) continue;
    let v = new V(o.x, o.y, o.z).sub(cam.position),
      d = v.length(),
      dot = v.normalize().dot(f);
    let score = dot - 0.052 * d;
    if (d < 2.65 && score > best && clear(player(), o, o.type === "door")) {
      best = score;
      obj = o;
    }
  }
  return obj;
}
// Breadth-first navigation on a 30 cm lattice. The hunter can push doors.
function route(a, b) {
  const id = (x, z) =>
    Math.round(x / 0.3) + 31 + (Math.round(z / 0.3) + 41) * 64;
  const pos = (i) => ({ x: ((i % 64) - 31) * 0.3, z: ((i >> 6) - 41) * 0.3 });
  let start = id(a.x, a.z),
    q = [start],
    prev = new Map([[start, -1]]),
    best = start,
    min = Infinity;
  for (let k = 0; k < q.length; k++) {
    let i = q[k],
      p = pos(i),
      d = dist(p, b);
    if (d < min) {
      min = d;
      best = i;
    }
    if (d < 0.25) break;
    for (let j of [i + 64, i - 64, i + 1, i - 1])
      if (!prev.has(j)) {
        let v = pos(j);
        if (!blocked(v.x, v.z, 0.17, true)) {
          prev.set(j, i);
          q.push(j);
        }
      }
  }
  let path = [];
  while (best !== start) {
    path.push(pos(best));
    best = prev.get(best);
  }
  return path.reverse();
}
let enemy = { x: 0, z: -10.7 },
  path = [],
  goal = null,
  alert = 0,
  checking = null,
  wait = 181,
  foot = 0,
  pulse = 0,
  nextNoise = 22,
  deathTime = 0,
  micNext = 0,
  stepNext = 0,
  stalk = 0;
function seek(target, seconds, check = null) {
  goal = target;
  path = route(enemy, target);
  alert = time + seconds;
  checking = check;
  wait = path.length ? 0 : time + 2;
}
function attract(a, b, r) {
  if (time < 180 || time < reprieve || dist(enemy, { x: a, z: b }) > r) return;
  seek(
    { x: a, z: b },
    11,
    hidden && dist(hidden, { x: a, z: b }) < 2 ? hidden : null,
  );
}
function caught() {
  deathTime = time;
  mode = "caught";
  held = {};
  voice.pause();
  silence(0.32);
  $("slats").hidden = true;
  $("hud").hidden = true;
  hidden = null;
}
function hunt(dt) {
  if (time < 180 || time < reprieve) return;
  if (time >= wait && !path.length) {
    let habits = hides
      .filter((h) => h.uses >= 2)
      .sort((a, b) => b.uses - a.uses);
    let check = habits.length && rand() < 0.62 ? habits[0] : null;
    let dest = check || pick([...rooms, { x: 0, z: 9 }, { x: 0, z: -10 }]);
    seek(dest, 0, check);
  }
  let d = dist(enemy, player()),
    sees = clear(enemy, player());
  if (
    !hidden &&
    sees &&
    d < (crouch && !on ? 1.35 : on ? 5.8 : 3.1) &&
    time > stalk
  ) {
    seek(player(), 4);
    stalk = time + 0.54;
  }
  if (path.length) {
    let p = path[0],
      l = dist(enemy, p),
      v = Math.min(l, dt * (alert > time ? 1.58 : 0.73));
    for (let door of doors)
      if (!door.open && dist(door, p) < 0.52) {
        door.open = true;
        sound("door", door.x, 1, door.z);
      }
    if (l) {
      enemy.x += ((p.x - enemy.x) * v) / l;
      enemy.z += ((p.z - enemy.z) * v) / l;
    }
    if (l <= v) path.shift();
    foot -= v;
    if (foot < 0) {
      sound("step", enemy.x, 0.1, enemy.z, 1.65);
      foot = 0.7;
    }
    if (!path.length) {
      wait = time + 2 + rand() * 4;
      if (checking) sound("knock", checking.x, 1, checking.z);
    }
  }
  if (d < 5 && time > pulse) {
    sound("breath", enemy.x, 1.7, enemy.z, 0.8);
    pulse = time + 4;
  }
  if (
    (!hidden && d < 0.72 && sees) ||
    (hidden && checking === hidden && dist(enemy, hidden) < 0.85)
  )
    caught();
}
function haunt(dtHaunt = 0) {
  if (!warned && time > 171) {
    warned = true;
    silence(1.65);
    cutAt = time + 1.8;
  }
  if (cutAt && time >= cutAt) {
    cutAt = 0;
    sound("knock", 0, 1.2, -11.6, 3);
    say("Bare feet. In the passage.", 5);
  }
  if (
    !erased &&
    used >= 1 &&
    cam.getWorldDirection(new V()).dot(new V(-1.4 - x, 0, 3 - z).normalize()) <
      0.1
  ) {
    erased = true;
    photo.material = family(true);
  }
  if (!second && ((used === 1 && time - cycle >= 125) || used > 1)) {
    second = true;
    message(true);
    nextNoise = time + 14;
  }
  if (time > nextNoise && voice.paused && !cutAt) {
    nextNoise = time + 22 + rand() * 46;
    let o =
        hidden ||
        hides.slice().sort((a, b) => dist(a, player()) - dist(b, player()))[0],
      r = rand();
    if (r < 0.24) sound("knock", o.x, 1.8, o.z, 2);
    else if (r < 0.49)
      sound("breath", x + Math.sin(yaw) * 0.6, 1.6, z + Math.cos(yaw) * 0.6);
    else if (r < 0.73)
      for (let i = 0; i < 5; i++)
        events.push({ t: time + i * 0.55, x: x + i - 2, z });
    else {
      let door = pick(
        doors.filter(
          (o) =>
            !o.open &&
            dist(o, player()) > 3 &&
            cam
              .getWorldDirection(new V())
              .dot(new V(o.x - x, 0, o.z - z).normalize()) < 0,
        ),
      );
      if (door) {
        door.open = true;
        sound("door", door.x, 1, door.z);
      }
    }
  }
  for (let e of events) if (time >= e.t) sound("step", e.x, 3.65, e.z, 2);
  events = events.filter((e) => time < e.t);
  if (
    time < 166 &&
    time > 13 &&
    !ghost &&
    Math.abs(x) < 1.2 &&
    Math.abs(Math.cos(yaw)) > 0.93 &&
    Math.abs(z) < 7
  ) {
    ghost = time + 1.6;
    behind = Math.cos(yaw) < 0;
    silence(0.65);
  }
  if (
    !faceSeen &&
    on &&
    time > 60 &&
    time < 165 &&
    !hidden &&
    ghost &&
    ghost < time &&
    Math.abs(pitch) < 0.45 &&
    rand() < dtHaunt * 0.028
  ) {
    faceSeen = true;
    flash = time + 1.5;
    scareAt = time + 0.82;
    silence(0.8);
  }
}
let events = [];
function renderScene() {
  let title = !started,
    f = cam.getWorldDirection(new V()),
    mask = time >= scareAt && time < scareAt + 0.37;
  thing.visible =
    title || (time >= 180 && time >= reprieve) || ghost > time || mask;
  if (title) {
    cam.position.set(-0.54, 1.49, -5.45);
    cam.rotation.set(0.025, 0.175, 0);
    cam.fov = 60;
    thing.position.set(0.17, 0, -10.8);
    thing.rotation.y = -0.13;
    hemi.intensity = 0.33;
    spill.intensity = 0;
    torch.visible = false;
  } else {
    cam.fov = 69;
    hemi.intensity = 0.24;
    let light =
      on &&
      charge > 0 &&
      !hidden &&
      (reduced || (!mask && !(flash > time && flash - time < 0.32)));
    torch.visible = light;
    torch.position.copy(cam.position);
    torch.position.y -= 0.13;
    torch.target.position.copy(cam.position).addScaledVector(f, 4);
    torch.intensity = charge < 10 ? 14 : 26;
    spill.position.copy(cam.position);
    spill.intensity = light ? 0.32 : 0;
    thing.position.set(enemy.x, Math.sin(time * 4) * 0.034, enemy.z);
    if (time >= 180 && mode !== "caught") {
      let motion = path.length ? Math.sin(time * (alert > time ? 10 : 5)) : 0;
      thing.rotation.z = 0.04 * motion;
      thing.children[1].rotation.z = -0.18 + 0.18 * Math.sin(time * 1.6);
      for (let limb of thing.children) {
        if (limb.scale.y === 0.69)
          limb.rotation.x = motion * 0.26 * Math.sign(limb.position.x);
      }
    }
    if (ghost > time) thing.position.set(0.07, 0, behind ? 10.8 : -10.8);
    if (mask || mode === "caught") {
      thing.visible = true;
      thing.position
        .copy(cam.position)
        .addScaledVector(f, mode === "caught" ? 0.55 : 0.94);
      thing.position.y -= 2.17;
      spill.intensity = mode === "caught" ? 0.61 : 0.15;
      torch.visible = false;
    }
    thing.rotation.y = Math.atan2(x - thing.position.x, z - thing.position.z);
    if (mode === "caught" && time - deathTime < 0.33 && !reduced)
      thing.visible = false;
    if (reduced && (mask || mode === "caught")) {
      torch.visible = on;
      torch.intensity = 1.25;
      spill.intensity = 0.15;
    }
  }
  cam.updateProjectionMatrix();
  renderer.render(scene, cam);
}
function tick(dt) {
  time += dt;
  if (mode === "caught") {
    if (time - deathTime > 0.33 && time - deathTime - dt <= 0.33)
      sound("catch");
    if (time - deathTime > 1.78) {
      panel(
        "death",
        "Signal lost",
        "It heard you.",
        '<p>You kept your keys and notes. It remembers your hiding spots.</p><button onclick="retry()">Wake up</button><button onclick="location.reload()">Restart</button>',
      );
      ac.suspend();
    }
    return;
  }
  for (let o of doors) {
    // A door must not close back through someone standing in its frame.
    if (
      !o.open &&
      o.angle > 0.72 &&
      Math.abs(x - o.x) < 0.32 &&
      Math.abs(z - o.z) < 0.95
    )
      o.open = true;
    if (
      o.open &&
      o.angle < 0.72 &&
      (x - o.x) * o.s > 0 &&
      (x - o.x) * o.s < 1.7 &&
      Math.abs(z - o.z + 0.72) < 0.29
    )
      continue;
    o.angle = clamp(o.angle + (o.open ? 1 : -1) * dt * 2, 0, 1);
    o.door.rotation.y = (o.s * o.angle * Math.PI) / 2;
  }
  yaw += ((held.ArrowLeft || 0) - (held.ArrowRight || 0)) * dt * 1.95;
  pitch = clamp(
    pitch + ((held.ArrowUp || 0) - (held.ArrowDown || 0)) * dt * 1.6,
    -1.39,
    1.39,
  );
  let a = (held.KeyW || 0) - (held.KeyS || 0) + joyY,
    b = (held.KeyD || 0) - (held.KeyA || 0) + joyX,
    run = (held.ShiftLeft || held.ShiftRight || sprint) && !crouch;
  if ((a || b) && !hidden) {
    let speed =
        (run ? 3.55 : crouch ? 0.72 : 1.55) * Math.min(1, Math.hypot(a, b)),
      v = (dt * speed) / Math.hypot(a, b),
      u = x + (b * Math.cos(yaw) - a * Math.sin(yaw)) * v,
      w = z - (a * Math.cos(yaw) + b * Math.sin(yaw)) * v;
    if (!blocked(u, z)) x = u;
    if (!blocked(x, w)) z = w;
    bob += dt * speed * 5;
    stride += dt * speed;
    if (stride > 0.89) {
      stride = 0;
      sound("step", x, 0.1, z, run ? 1 : crouch ? 0.09 : 0.45);
      if (run || !crouch) attract(x, z, run ? 22 : 3.7);
    }
  }
  if (on) {
    charge = Math.max(0, charge - dt * 0.15);
    if (!charge) {
      on = false;
      say("Battery dead. Find a power bank.");
    }
  }
  if (time > micNext && loud()) {
    attract(x, z, 24);
    micNext = time + 0.85;
  }
  cam.position.set(x, (crouch ? 1.05 : 1.62) + Math.sin(bob) * 0.028, z);
  cam.rotation.set(pitch, yaw, 0);
  listen();
  haunt(dt);
  calls();
  hunt(dt);
  near = aim();
  syncTouch();
  let where =
    Math.abs(x) < 1.63
      ? "Passage"
      : names[2 * clamp(Math.floor((z + 12) / 8), 0, 2) + (x > 0 ? 1 : 0)];
  $("stats").textContent =
    clock() +
    "  /  " +
    where +
    "  ·  " +
    keys +
    "/3 keys" +
    (used < 3 ? "  /  " + countdown(remaining()) : "");
  $("power").innerHTML =
    (mic ? (time < micNext ? "<b>MIC !</b>" : "MIC ON") + " · " : "") +
    (crouch ? "LOW · " : "") +
    (mobile ? "Glass ×" : "Q ×") +
    glass +
    "  /  " +
    (on ? "▰ " : "▱ ") +
    Math.ceil(charge) +
    "%";
  $("task").textContent = task();
  $("sub").textContent = subUntil > time ? notice : "";
  $("hint").textContent =
    hidden || !near
      ? ""
      : (mobile ? "Interact · " : "[E] ") +
        (near.type === "door" ? (near.open ? "Close · " : "Open · ") : "") +
        near.name +
        (near.read ? " · " + near.digit : "");
}
function retry() {
  reprieve = time + 10;
  x = -5.3;
  z = 8;
  yaw = -Math.PI / 2;
  pitch = 0;
  enemy = { x: 0, z: -10.7 };
  path = [];
  wait = time + 9;
  checking = null;
  charge = Math.max(35, charge);
  on = true;
  crouch = false;
  glass = Math.max(1, glass);
  doors[4].open = true;
  play();
}
onkeydown = (e) => {
  let k = e.code;
  held[k] = 1;
  if (e.repeat) return;
  if (mode === "safe" && /^Digit/.test(k)) digit(e.key);
  else if (mode !== "play") {
    if (
      k === "Escape" ||
      (k === "KeyN" && mode === "notes") ||
      (k === "KeyE" && ["read", "safe"].includes(mode))
    ) {
      if (["notes", "safe", "read", "pause", "choice"].includes(mode)) play();
      else if (["settings", "warning"].includes(mode)) back();
    }
  } else if (k === "Escape" || k === "KeyP") pause();
  else if (k === "KeyN") notes();
  else if (k === "KeyE") interact(near);
  else if (!hidden) {
    if (k === "KeyC") crouch = !crouch;
    if (k === "KeyF") {
      on = !on && charge > 0;
      sound("click");
    }
    if (k === "KeyQ" && glass) {
      let a = x,
        b = z;
      for (let i = 0; i < 60; i++) {
        let u = a - 0.1 * Math.sin(yaw),
          v = b - 0.1 * Math.cos(yaw);
        if (blocked(u, v, 0.1)) break;
        a = u;
        b = v;
      }
      glass--;
      sound("glass", a, 0.1, b, 2);
      attract(a, b, 24);
    }
  }
};
onkeyup = (e) => (held[e.code] = 0);
onmousemove = (e) => {
  if (
    !mobile &&
    mode === "play" &&
    Math.abs(e.movementX) + Math.abs(e.movementY) < 500 &&
    (document.pointerLockElement || e.buttons)
  ) {
    yaw -= e.movementX * 0.0023 * sensitivity;
    pitch = clamp(pitch - e.movementY * 0.0023 * sensitivity, -1.39, 1.39);
  }
};
$("world").onclick = () => {
  if (!mobile && mode === "play" && !document.pointerLockElement) play();
};
document.onpointerlockchange = () => {
  if (!mobile && !document.pointerLockElement && mode === "play") pause();
};
onblur = () => {
  if (mode === "play") pause();
};
let titleDrawn = false;
addEventListener("resize", () => (titleDrawn = false));
let last = performance.now(),
  grainTime = 0;
function frame(now) {
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === "play" || mode === "caught") {
    while (dt > 0.04) {
      tick(0.04);
      dt -= 0.04;
    }
    tick(dt);
    renderScene();
  } else if (mode === "title" && !titleDrawn) {
    renderScene();
    titleDrawn = true;
  }
  if (now - grainTime > 80) {
    $("grain").style.backgroundPosition =
      rand() * 240 + "px " + rand() * 240 + "px";
    grainTime = now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
