const $ = (id) => document.getElementById(id),
  T = THREE,
  V = T.Vector3,
  rand = Math.random,
  pick = (a) => a[Math.floor(rand() * a.length)];
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(69, 1, 0.035, 45),
  renderer = new T.WebGLRenderer({ canvas: $("world"), antialias: false });
scene.background = new T.Color(0x030506);
scene.fog = new T.FogExp2(0x081012, 0.064);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
cam.rotation.order = "YXZ";
function resize() {
  renderer.setSize(
    Math.min(innerWidth, 1440),
    Math.round((Math.min(innerWidth, 1440) * innerHeight) / innerWidth),
    false,
  );
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
onresize = resize;
resize();
function canvas(w, h, fn) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d"), w, h);
  return c;
}
function grit(g, w, h, k) {
  let a = g.getImageData(0, 0, w, h);
  for (let i = 0; i < a.data.length; i += 4) {
    let v = (rand() - 0.5) * k;
    for (let j = 0; j < 3; j++) a.data[i + j] += v;
  }
  g.putImageData(a, 0, 0);
}
$("grain").style.backgroundImage =
  "url(" + canvas(240, 240, (g, w, h) => gritFill(g, w, h)).toDataURL() + ")";
function gritFill(g, w, h) {
  g.fillStyle = "#666";
  g.fillRect(0, 0, w, h);
  grit(g, w, h, 245);
}
{
  let g = $("title").getContext("2d");
  for (let i of [0, 1]) {
    g.save();
    g.font = "1000 550px Arial,sans-serif";
    let word = ["LOAD", "SHEDDING"][i];
    g.scale((i ? 1458 : 835) / g.measureText(word).width, 1.01);
    g.fillStyle = i ? "#d53727" : "#e5e1d6";
    g.fillText(word, -12, 386 + i * 418);
    g.restore();
  }
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = "rgba(0,0,0," + rand() * 0.8 + ")";
    g.fillRect(rand() * 1440, rand() * 830, rand() ** 5 * 7 + 1, rand() * 4);
  }
  for (let i = 0; i < 170; i++)
    g.fillRect(rand() * 1440, rand() * 830, rand() * 2, rand() * 100);
}
function surface(color, kind = "wall") {
  let map = new T.CanvasTexture(
    canvas(512, 512, (g, w, h) => {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      if (kind == "floor" || kind == "wood")
        for (let i = 0; i < 8; i++) {
          g.fillStyle = "#140e0999";
          g.fillRect(64 * i, 0, 3, 512);
          g.fillRect(64 * i, rand() * 512, 64, 3);
          for (let j = 0; j < 80; j++) {
            g.fillStyle = pick(["#fff1", "#09040021"]);
            g.fillRect(
              i * 64 + rand() * 64,
              rand() * 512,
              rand() * 2,
              rand() * 260,
            );
          }
        }
      if (kind == "tile")
        for (let i = 0; i < 512; i += 64) {
          g.fillStyle = "#12121299";
          g.fillRect(i, 0, 3, 512);
          g.fillRect(0, i, 512, 3);
        }
      for (let i = 0; i < 580; i++) {
        let x = rand() * w,
          y = rand() * h,
          r = rand() * 40,
          grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, "#180f0630");
        grad.addColorStop(1, "#140f0300");
        g.fillStyle = grad;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      if (kind == "wall") {
        for (let i = 0; i < 150; i++) {
          g.fillStyle = "#201b1028";
          g.fillRect(rand() * 512, pick([0, 360]), rand() * 5, rand() * 155);
        }
        for (let i = 0; i < 5; i++) {
          let x = rand() * 512,
            y = rand() * 512;
          g.beginPath();
          g.moveTo(x, y);
          for (let j = 0; j < 18; j++)
            g.lineTo((x += rand() * 15 - 8), (y += rand() * 8));
          g.strokeStyle = "#23190780";
          g.stroke();
        }
        let a = g.createLinearGradient(0, 0, 0, 512);
        a.addColorStop(0, "#0009");
        a.addColorStop(0.16, "#0000");
        a.addColorStop(0.76, "#0000");
        a.addColorStop(1, "#000a");
        g.fillStyle = a;
        g.fillRect(0, 0, w, h);
      }
      grit(g, w, h, kind == "wall" ? 58 : 35);
    }),
  );
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshLambertMaterial({ map });
}
const plaster = surface("#b2a78b"),
  green = surface("#42605a"),
  wood = surface("#654333", "wood"),
  floor = surface("#745342", "floor"),
  tile = surface("#a4aaa2", "tile"),
  linen = surface("#82756a", "cloth"),
  iron = 0x242325,
  gold = 0xc29245;
const mats = {},
  solid = [],
  objects = [],
  doors = [],
  hides = [],
  rooms = [],
  batches = new Map();
function mat(m) {
  return m.isMaterial
    ? m
    : (mats[m] ??= new T.MeshLambertMaterial({ color: m }));
}
function glow(color) {
  return (mats["g" + color] ??= new T.MeshBasicMaterial({ color }));
}
function box(x, y, z, w, h, d, m, block = false, parent = null, rot = 0) {
  if (block) solid.push({ top: y + h / 2, x, z, a: w / 2, b: d / 2 });
  let geom = new T.BoxGeometry(w, h, d),
    material = mat(m);
  if ([plaster, green, wood, floor, tile].includes(m)) {
    let uv = geom.attributes.uv;
    for (let i = 0; i < 24; i++)
      uv.setXY(
        i,
        (uv.getX(i) * (i < 8 ? d : w)) / 2.6,
        uv.getY(i) * (i >= 8 && i < 16 ? d / 2.6 : 1),
      );
  }
  if (parent) {
    let mesh = new T.Mesh(geom, material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rot;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  geom.rotateY(rot);
  geom.translate(x, y, z);
  if (!batches.has(material)) batches.set(material, []);
  batches.get(material).push(geom);
}
function merge() {
  for (let [m, geos] of batches) {
    let g = new T.BufferGeometry();
    for (let k of ["position", "normal", "uv"])
      g.setAttribute(
        k,
        new T.Float32BufferAttribute(
          geos.flatMap((a) => Array.from(a.attributes[k].array)),
          k == "uv" ? 2 : 3,
        ),
      );
    g.setIndex(
      geos.flatMap((a, i) => Array.from(a.index.array, (n) => n + i * 24)),
    );
    let mesh = new T.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  batches.clear();
}
function label(x, y, z, w, h, str, rot = 0, lit = false) {
  let map = new T.CanvasTexture(
    canvas(512, 160, (g, W, H) => {
      g.fillStyle = "#241e19";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#b19a73";
      g.lineWidth = 5;
      g.strokeRect(8, 8, W - 16, H - 16);
      g.fillStyle = "#ecd6b1";
      g.font = "bold 74px monospace";
      g.textAlign = "center";
      g.fillText(str, 256, 105, 465);
      grit(g, W, H, 32);
    }),
  );
  map.colorSpace = T.SRGBColorSpace;
  box(
    x,
    y,
    z,
    w,
    h,
    0.015,
    new (lit ? T.MeshBasicMaterial : T.MeshLambertMaterial)({ map }),
    false,
    null,
    rot,
  );
}
function point(x, y, z, color, power, d) {
  let l = new T.PointLight(color, power, d, 1.65);
  l.position.set(x, y, z);
  scene.add(l);
  return l;
}
const hemi = new T.HemisphereLight(0xbcdcff, 0x777173, 0.23);
scene.add(hemi);
const torch = new T.SpotLight(0xfff1d9, 29, 15, 0.42, 0.76, 1.65);
torch.castShadow = true;
torch.shadow.mapSize.set(768, 768);
torch.shadow.bias = -0.0003;
torch.shadow.normalBias = 0.019;
torch.shadow.camera.near = 0.08;
scene.add(torch, torch.target);
const spill = point(0, 1, 0, 0xffedce, 0.3, 3);
const red = point(0, 2.32, -11.38, 0xff240b, 10, 6);
box(0, 2.53, -11.84, 0.65, 0.12, 0.16, glow(0xff5435));
box(0, 1.5, -12.9, 4, 3, 0.15, 0x352d27, true);
box(0, 0, -12.4, 3.3, 0.05, 1.4, floor);
box(0, -0.07, 0, 3.3, 0.14, 24, floor);
box(0, 3, 0, 19, 0.2, 25, plaster);
box(0, 1.5, 12, 3.3, 3, 0.19, plaster, true);
for (let i = -7; i <= 7; i++) box(i * 0.21, 1.45, -12, 0.045, 2.9, 0.06, iron);
for (let y of [0.12, 1, 1.85, 2.78]) box(0, y, -12, 3.2, 0.065, 0.1, iron);
for (let i = -3; i <= 3; i++)
  for (let sign of [-1, 1]) {
    let bar = box(
      i * 0.42,
      1.44,
      -11.95,
      0.035,
      0.93,
      0.045,
      iron,
      false,
      scene,
    );
    bar.rotation.z = sign * 0.43;
  }
box(0, 1.25, -11.88, 0.38, 0.57, 0.12, iron);
const bolts = [0, 1, 2].map((j) =>
  box(0, 1.1 + j * 0.15, -11.81, 0.052, 0.126, 0.03, gold, false, scene),
);
solid.push({ x: 0, z: -12, a: 2, b: 0.1 });
function item(x, y, z, type, name, data = {}) {
  let o = { x, y, z, type, name, ...data };
  objects.push(o);
  return o;
}
const gate = item(0, 1.3, -11.77, "gate", "Security gate");
for (let z of [-9, -3, 3, 9]) {
  box(0, 2.83, z, 0.38, 0.15, 0.38, iron);
  box(0, 2.73, z, 0.31, 0.09, 0.31, 0xbab6a4);
  for (let x of [1.18, 1.31]) box(x, 2.75, z, 0.06, 0.08, 6, iron);
}
const names = [
  "Kitchen",
  "Lounge",
  "Bathroom",
  "Study",
  "My room",
  "Mom’s room",
];
const relics = [
  "Tea tin",
  "Bread box",
  "Radio",
  "Record sleeve",
  "Soap dish",
  "Medicine tin",
  "Diary",
  "Desk clock",
  "Toy bus",
  "Report card",
  "Sewing kit",
  "Perfume",
];
const cases = [],
  clues = [];
function desk(x, z, w, d) {
  box(x, 0.76, z, w, 0.13, d, wood, true);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      box(
        x + i * (w / 2 - 0.09),
        0.36,
        z + j * (d / 2 - 0.09),
        0.1,
        0.72,
        0.1,
        wood,
      );
}
function wall(x, z, d) {
  box(x, 1.45, z, 0.18, 2.9, d, plaster, true);
  box(x, 0.56, z, 0.2, 1.12, d, green);
  for (let y of [0.09, 1.14, 2.79]) box(x, y, z, 0.25, 0.09, d, wood);
}
for (let i = 0; i < 6; i++) {
  let s = i % 2 ? 1 : -1,
    z = (Math.floor(i / 2) - 1) * 8,
    X = s * 5.3,
    rot = (-s * Math.PI) / 2;
  rooms.push({ x: X, z, name: names[i] });
  for (let k of [-1, 1]) {
    wall(s * 1.6, z + k * 2.39, 3.22);
    box(s * 1.6, 1.22, z + k * 0.78, 0.29, 2.44, 0.12, wood);
    box(X, 1.45, z + k * 3.97, 7.32, 2.9, 0.12, i == 2 ? tile : plaster, true);
    box(X, 0.08, z + k * 3.88, 7.32, 0.16, 0.08, wood);
  }
  box(1.6 * s, 2.67, z, 0.18, 0.5, 1.52, plaster);
  box(1.6 * s, 2.42, z, 0.29, 0.12, 1.66, wood);
  let door = new T.Group();
  scene.add(door);
  door.position.set(s * 1.6, 0, z - 0.72);
  box(0, 1.18, 0.72, 0.09, 2.36, 1.44, wood, false, door);
  for (let y of [0.58, 1.76])
    box(0, y, 0.72, 0.12, 0.92, 1.12, 0x493326, false, door);
  box(0, 1, 1.26, 0.29, 0.09, 0.09, gold, false, door);
  doors.push(
    item(s * 1.6, 1.25, z, "door", names[i], {
      door,
      s,
      open: i === 4,
      angle: i === 4 ? 1 : 0,
    }),
  );
  label(s * 1.453, 1.58, z + 1.33, 0.85, 0.245, names[i].toUpperCase(), rot);
  box(X, -0.06, z, 7.4, 0.12, 8, [0, 2].includes(i) ? tile : floor);
  wall(s * 9, z, 8);
  box(s * 8.88, 1.7, z, 0.06, 1.94, 3.65, wood);
  box(s * 8.83, 1.7, z, 0.05, 1.8, 3.46, glow(0x294153));
  for (let j = 0; j < 17; j++) {
    let h = 0.3 + rand() * 0.9;
    box(s * 8.79, 0.8 + h / 2, z - 1.6 + j * 0.2, 0.02, h, 0.2, glow(0x0e1723));
    for (let l = 0; l < 5; l++)
      if (rand() < 0.4)
        box(
          s * 8.76,
          0.88 + rand() * (h - 0.12),
          z - 1.6 + j * 0.2,
          0.015,
          0.029,
          0.045,
          glow(pick([0xa78753, 0x476484])),
        );
  }
  for (let a = -1.68; a < 1.7; a += 0.42)
    box(s * 8.72, 1.7, z + a, 0.045, 1.82, 0.035, iron);
  for (let y of [0.81, 1.7, 2.59]) box(s * 8.72, y, z, 0.05, 0.045, 3.5, iron);
  point(s * 7.9, 1.95, z, 0x71bbff, 3.9, 7);
  for (let k of [-1, 1])
    for (let j = 0; j < 6; j++)
      box(
        8.51 * s + rand() * 0.095,
        0.19 + 1.22,
        z + k * (1.42 + j * 0.11),
        0.13,
        2.44,
        0.14,
        i % 2 ? green : linen,
      );
  let hx = s * 2.6,
    hz = z - 3.26;
  box(hx, 1.24, hz, 1.62, 2.48, 1.23, wood, true);
  for (let k of [-1, 1]) {
    box(hx + k * 0.39, 1.22, hz + 0.63, 0.74, 2.32, 0.05, 0x452f23);
    box(hx + k * 0.1, 1.1, hz + 0.71, 0.05, 0.24, 0.08, gold);
    for (let j = 0; j < 7; j++)
      box(hx + k * 0.39, 1.7 + j * 0.06, hz + 0.67, 0.49, 0.02, 0.03, iron);
  }
  hides.push(
    item(hx, 1.23, hz + 0.78, "hide", "Hide in cupboard", { uses: 0 }),
  );
  for (let j = 0; j < 2; j++) {
    let x = s * (j ? 7.47 : 3.08),
      a = z + (j ? -3.34 : 3.32);
    desk(x, a, 1.96, 0.94);
    box(x, 0.94, a, 0.44, 0.22, 0.32, [0x8b241c, 0x224742, 0x8e6531][i % 3]);
    box(x, 1.07, a, 0.47, 0.045, 0.34, gold);
    label(
      x,
      0.94,
      a + (j ? 0.17 : -0.17),
      0.37,
      0.115,
      relics[i * 2 + j].toUpperCase(),
      j ? 0 : Math.PI,
    );
    clues.push(item(x, 1, a, "clue", relics[i * 2 + j], { room: i }));
    for (let b = 0; b < 4; b++)
      box(
        x + 0.58,
        0.85 + b * 0.053,
        a,
        0.37,
        0.05,
        0.25,
        pick([wood, linen, green]),
        false,
        null,
        rand() * 0.4,
      );
  }
  if (i % 2 === 0) {
    desk(s * 5.4, z - 3.35, 1.5, 1);
    box(s * 5.4, 1.17, z - 3.35, 1.06, 0.7, 0.79, iron);
    label(
      s * 5.4,
      1.22,
      z - 2.94,
      0.65,
      0.21,
      ["I", "II", "III"][i / 2] + "   KEY",
    );
    for (let n = 0; n < 4; n++)
      box(
        s * 5.4 - 0.15 + n * 0.1,
        0.99,
        z - 2.94,
        0.06,
        0.07,
        0.02,
        glow(0xb43a20),
      );
    cases.push(
      item(s * 5.4, 1.2, z - 2.87, "safe", "Key safe " + (i / 2 + 1), {
        id: i / 2,
        room: i,
      }),
    );
  } else {
    box(s * 5.25, 1.2, z - 3.66, 2.63, 2.4, 0.5, wood, true);
    for (let j = 0; j < 5; j++) {
      for (let n = 0; n < 19; n++)
        box(
          s * 5.25 - 1.15 + n * 0.125,
          0.22 + j * 0.46,
          z - 3.42,
          0.108,
          0.28 + rand() * 0.12,
          0.19,
          pick([linen, green, wood, 0x652923, iron]),
        );
      box(s * 5.25, 0.44 + j * 0.46, z - 3.36, 2.6, 0.052, 0.52, wood);
    }
  }
  if (i >= 4) {
    box(s * 6, 0.3, z + 2.23, 2.36, 0.6, 3.2, wood, true);
    box(s * 6, 0.64, z + 2.23, 2.31, 0.25, 3.15, linen);
    box(s * 6, 0.84, z + 3.25, 1.72, 0.22, 0.62, plaster);
    box(s * 6, 0.79, z + 1.52, 2.4, 0.19, 1.89, green);
  } else if (i == 2) {
    box(X, 0.29, z + 2.65, 2.9, 0.58, 1.36, tile, true);
    box(X, 0.589, z + 2.65, 2.58, 0.02, 1.06, 0x211913);
    for (let n = 0; n < 13; n++)
      box(
        X - 1.46 + n * 0.095,
        1.59,
        z + 2 + rand() * 0.1,
        0.13,
        2.08,
        0.08,
        green,
      );
  } else if (!i) {
    box(-7.93, 1.18, z + 3, 1.36, 2.36, 1.45, 0xaaa58f, true);
    box(-7.93, 1.59, z + 3, 1.38, 0.044, 1.48, iron);
    box(-7.48, 1.28, z + 2.22, 0.06, 0.47, 0.055, iron);
    desk(X, z, 2.15, 1.2);
    for (let n = 0; n < 6; n++)
      box(X, 0.84 + n * 0.045, z, 0.48, 0.04, 0.48, plaster);
  } else {
    box(X, 0.34, z + 2.65, 3.28, 0.68, 1.36, green, true);
    box(X, 1, z + 3.19, 3.28, 0.79, 0.37, green);
    for (let j of [-1, 0, 1]) box(X + j, 0.69, z + 2.46, 0.96, 0.22, 1, linen);
    for (let j of [-1, 1])
      box(X + j * 1.54, 0.66, z + 2.65, 0.32, 0.57, 1.4, green);
    desk(X, z, 1.8, 0.83);
  }
  let cell = box(
    s * 3.78,
    0.92,
    z - 1.61,
    0.12,
    0.33,
    0.15,
    glow(0xa98248),
    false,
    scene,
  );
  cell.position.y = 0.18;
  item(cell.position.x, 0.2, cell.position.z, "cell", "Power bank  +25%", {
    mesh: cell,
  });
}
merge();
const portrait = box(-1.44, 1.75, 3, 0.08, 1.03, 1.46, wood, false, scene);
function family(missing) {
  let map = new T.CanvasTexture(
    canvas(450, 300, (g, w, h) => {
      g.fillStyle = "#b5a17d";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) {
        g.save();
        g.translate(98 + i * 127, 95 + (i == 1 ? 58 : 0));
        function oval(x, y, a, b, c) {
          g.beginPath();
          g.ellipse(x, y, a, b, 0, 0, 7);
          g.fillStyle = c;
          g.fill();
        }
        oval(0, 185, 96, 115, ["#4c3a31", "#d3bb8f", "#373630"][i]);
        oval(0, 0, 60, 71, "#292019");
        oval(0, 12, 48, 61, "#855a3e");
        for (let k of [-1, 1]) {
          oval(k * 19, 2, 10, 5, "#edcca4");
          oval(k * 19, 2, 5, 5, "#211a17");
        }
        oval(0, 41, 18, 4, "#321710");
        if (i == 2 && missing)
          for (let j = 0; j < 90; j++)
            oval(rand() * 47 - 23, rand() * 62 - 36, 34, 43, "#171410");
        g.restore();
      }
      grit(g, w, h, 88);
    }),
  );
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshLambertMaterial({ map });
}
const photo = box(
  -1.39,
  1.75,
  3,
  0.02,
  0.92,
  1.34,
  family(false),
  false,
  scene,
);
item(-1.36, 1.65, 3, "photo", "Family portrait");
const thing = new T.Group();
scene.add(thing);
function flesh(x, y, z, w, h, d, c, r = 0) {
  let o = new T.Mesh(new T.SphereGeometry(1, 14, 12), mat(c));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.rotation.z = r;
  thing.add(o);
  return o;
}
const dark = 0x090707;
flesh(0, 1.43, 0, 0.29, 0.62, 0.17, dark);
flesh(0, 1.92, 0.05, 0.069, 0.38, 0.081, dark, -0.18);
flesh(0.07, 2.21, 0.11, 0.167, 0.252, 0.175, 0x978571, -0.28);
flesh(0.06, 2.27, 0.064, 0.18, 0.219, 0.166, dark);
flesh(0.08, 2.1, 0.255, 0.049, 0.093, 0.028, dark, -0.22);
for (let s of [-1, 1]) {
  flesh(
    0.07 + s * 0.069,
    2.236 - s * 0.016,
    0.253,
    0.055,
    0.043,
    0.03,
    0x110c0a,
  );
  flesh(
    0.07 + s * 0.069,
    2.236 - s * 0.016,
    0.282,
    0.008,
    0.008,
    0.005,
    glow(0xbeb591),
  );
  flesh(s * 0.12, 0.6, 0, 0.087, 0.69, 0.096, dark, s * 0.06);
  flesh(s * 0.34, 1.29, 0.03, 0.065, 0.59, 0.077, dark, s * 0.18);
  flesh(s * 0.407, 0.67, 0.084, 0.045, 0.36, 0.059, dark, -s * 0.13);
  for (let i = 0; i < 4; i++)
    flesh(
      s * (0.34 + i * 0.024),
      0.31,
      0.094,
      0.012,
      0.155 + rand() * 0.06,
      0.015,
      dark,
      i * 0.09,
    );
}
// Bakelite landlines. One line rings through every room during each cut.
const phones = [];
for (let i = 0; i < 6; i++) {
  let r = rooms[i],
    s = Math.sign(r.x),
    a = 2.07 * s,
    b = r.z + 1.95;
  box(a, 1.41, b, 0.18, 0.55, 0.39, iron);
  box(a - s * 0.12, 1.41, b, 0.1, 0.14, 0.26, 0x726956);
  for (let j of [-1, 1])
    box(a - s * 0.18, 1.41 + j * 0.178, b + 0.12, 0.13, 0.115, 0.125, iron);
  box(a - s * 0.23, 1.41, b + 0.12, 0.055, 0.37, 0.09, 0x3d3731);
  box(a - s * 0.13, 0.97, b + 0.125, 0.024, 0.59, 0.024, iron);
  box(a - s * 0.06, 1.01, b + 0.069, 0.024, 0.68, 0.024, iron);
  box(a - s * 0.095, 0.69, b + 0.096, 0.09, 0.027, 0.09, iron);
  box(a + s * 0.15, 1.41, b, 0.42, 0.62, 0.43, wood);
  let led = box(
    a - s * 0.23,
    1.56,
    b - 0.073,
    0.065,
    0.069,
    0.061,
    glow(0xff2411),
    false,
    scene,
  );
  led.visible = false;
  phones.push(item(a - s * 0.24, 1.42, b, "phone", "Landline", { i, led }));
}
merge();
