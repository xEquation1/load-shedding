const mobile =
  matchMedia("(pointer:coarse)").matches ||
  (navigator.maxTouchPoints > 0 && !matchMedia("(hover:hover)").matches);
const phonePortrait = () =>
  mobile && matchMedia("(orientation:portrait)").matches;
let joyX = 0,
  joyY = 0,
  sprint = false,
  moveId = null,
  viewId = null,
  viewX,
  viewY;
const controls = $("touch"),
  stick = $("stick");
function releaseTouches() {
  moveId = viewId = null;
  joyX = joyY = 0;
  sprint = false;
  stick.firstElementChild.style.transform = "";
  if (mobile) $("sprint").setAttribute("aria-pressed", "false");
}
function moveStick(e) {
  const r = stick.getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dy = e.clientY - r.top - r.height / 2;
  const limit = r.width * 0.31,
    distance = Math.hypot(dx, dy),
    div = Math.max(limit, distance);
  joyX = distance < 5 ? 0 : dx / div;
  joyY = distance < 5 ? 0 : -dy / div;
  stick.firstElementChild.style.transform =
    "translate(" + joyX * limit + "px," + -joyY * limit + "px)";
}
function backgroundPause() {
  releaseTouches();
  if (mode === "play") pause();
  if (mode === "caught" || mode === "end") ac?.suspend();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) backgroundPause();
  else if (mode === "caught" || mode === "end") ac?.resume();
});
window.addEventListener("pagehide", backgroundPause);
if (mobile) {
  document.body.classList.add("touch");
  const buttons = [
    ["journal", "Notes", "KeyN", "M5 3h14v18H5z M8 3v18 M11 8h5 M11 12h4"],
    ["pauseBtn", "Pause", "KeyP", "M8 5v14 M16 5v14"],
    [
      "sprint",
      "Run",
      "run",
      "M12 6l2-3 2 2-2 2z M5 12l4-4 5 1 3 4 4-2 M13 9l-3 6 5 2-1 5 M10 15l-4 4H2",
    ],
    ["torch", "Torch", "KeyF", "M5 3h14l-3 6H8z M9 9v12h6V9 M12 12v2"],
    [
      "use",
      "Interact",
      "KeyE",
      "M7 12V5a1.5 1.5 0 013 0v6-8a1.5 1.5 0 013 0v8-6a1.5 1.5 0 013 0v7-4a1.5 1.5 0 013 0v7q0 6-6 6H9l-7-8 2-2 3 3z",
    ],
    [
      "duck",
      "Crouch",
      "KeyC",
      "M13 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M12 8l-6 6 9 1-4 6H5 M11 9l4 3 5-2",
    ],
    [
      "throw",
      "Throw",
      "KeyQ",
      "M2 16Q9 1 21 8l-5-6 M21 8l-7 1 M5 16l3 2-3 4-3-3z",
    ],
  ];
  for (const [id, label, key, path] of buttons) {
    const btn = document.createElement("button");
    btn.id = id;
    btn.setAttribute("aria-label", label);
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      path +
      '"/></svg>' +
      (id === "pauseBtn" || id === "journal"
        ? ""
        : "<span>" + label + "</span>");
    controls.append(btn);
    btn.onclick = () => {
      if (mode !== "play" || phonePortrait()) return;
      if (key === "run") {
        sprint = !sprint;
        if (sprint) crouch = false;
      } else {
        onkeydown({ code: key });
        delete held[key];
        if (crouch || hidden) sprint = false;
      }
      syncTouch();
    };
  }
  controls.onpointerdown = (e) => {
    if (e.target.closest("button") || mode !== "play" || phonePortrait())
      return;
    e.preventDefault();
    if (e.target === stick && moveId === null) {
      moveId = e.pointerId;
      moveStick(e);
    } else if (e.clientX >= innerWidth * 0.45 && viewId === null) {
      viewId = e.pointerId;
      viewX = e.clientX;
      viewY = e.clientY;
    } else return;
    controls.setPointerCapture(e.pointerId);
  };
  controls.onpointermove = (e) => {
    if (e.pointerId === moveId) moveStick(e);
    if (e.pointerId === viewId) {
      const scale = (3.6 * sensitivity) / innerHeight;
      yaw -= (e.clientX - viewX) * scale;
      pitch = clamp(pitch - (e.clientY - viewY) * scale, -1.39, 1.39);
      viewX = e.clientX;
      viewY = e.clientY;
    }
  };
  controls.onpointerup =
    controls.onpointercancel =
    controls.onlostpointercapture =
      (e) => {
        if (e.pointerId === moveId) {
          moveId = null;
          joyX = joyY = 0;
          stick.firstElementChild.style.transform = "";
        }
        if (e.pointerId === viewId) viewId = null;
      };
  window.addEventListener("resize", () => {
    releaseTouches();
    if (phonePortrait() && mode === "play") pause();
  });
  syncTouch();
}
function syncTouch() {
  if (!mobile) return;
  for (let [id, v] of [
    ["sprint", sprint],
    ["duck", crouch],
    ["torch", on],
  ])
    if ($(id).getAttribute("aria-pressed") !== String(v))
      $(id).setAttribute("aria-pressed", String(v));
  const label = hidden ? "Leave" : "Interact";
  if ($("use").lastChild.textContent !== label) {
    $("use").lastChild.textContent = label;
    $("use").setAttribute("aria-label", label);
  }
}
