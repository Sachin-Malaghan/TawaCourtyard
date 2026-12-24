// Built with npm run build. Edit the separate modules in src/.
(() => {
  // src/ui/taps.js
  var held = /* @__PURE__ */ new Map();
  var done = null;
  function wireTaps() {
    document.addEventListener(
      "pointerdown",
      (e) => {
        var _a, _b;
        const button2 = (_b = (_a = e.target).closest) == null ? void 0 : _b.call(_a, "button");
        held.set(e.pointerId, { button: button2, shared: held.size > 0 });
        if (held.size > 1) for (const h of held.values()) h.shared = true;
      },
      true
    );
    document.addEventListener("pointercancel", (e) => held.delete(e.pointerId), true);
    document.addEventListener(
      "pointerup",
      (e) => {
        const h = held.get(e.pointerId);
        held.delete(e.pointerId);
        if (!(h == null ? void 0 : h.shared) || !h.button || h.button.disabled || !h.button.isConnected) return;
        const r = h.button.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
        done = { button: h.button, at: e.timeStamp };
        h.button.click();
      },
      true
    );
    document.addEventListener(
      "click",
      (e) => {
        if (!e.isTrusted || !done || e.timeStamp - done.at > 500) return;
        if (!done.button.contains(e.target)) return;
        done = null;
        e.stopImmediatePropagation();
        e.preventDefault();
      },
      true
    );
  }

  // src/art/engine.js
  var T = THREE;
  var $ = (q) => document.querySelector(q);
  var renderer = new T.WebGLRenderer({
    canvas: $("canvas"),
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  var detail = { ball: [12, 9], round: 18 };
  var place = T.Object3D.prototype.updateMatrixWorld;
  T.Object3D.prototype.updateMatrixWorld = function(force) {
    if (this.visible) place.call(this, force);
  };
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 900);
  scene.background = new T.Color(7656437);
  scene.fog = new T.Fog(7656437, 700, 900);
  camera.position.set(0, 28, 20);
  camera.lookAt(0, 0, 0);
  var sun = new T.DirectionalLight(16774888, 1.85);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 0.3, far: 66 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.033;
  sun.shadow.bias = -4e-4;
  sun.position.set(-10, 26, 13);
  scene.add(sun.target);
  scene.add(sun, new T.HemisphereLight(16775930, 10466252, 2.05));
  var bulb = new T.MeshBasicMaterial({ color: 16769171 });
  var mats = {};
  var geo = { p: new T.PlaneGeometry() };
  var wood = 6764064;
  var gold = 15183184;
  var dark = 2107428;
  var steel = 9015694;
  var cream = 15916736;
  function material(c) {
    if (c.isMaterial) return c;
    return mats[c] ??= new T.MeshStandardMaterial({
      color: c,
      roughness: c === steel ? 0.28 : 0.75,
      metalness: c === steel || c === gold ? 0.45 : 0
    });
  }
  function add(p, o, x, y, z) {
    p.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function group(p, x = 0, y = 0, z = 0) {
    return add(p, new T.Group(), x, y, z);
  }
  function shape(p, g2, c, x, y, z, a, b, d) {
    let o = add(p, new T.Mesh(g2, material(c)), x, y, z);
    o.scale.set(a, b, d);
    return o;
  }
  function box(p, c, x, y, z, a, b, d) {
    return shape(p, geo.b ??= new T.BoxGeometry(), c, x, y, z, a, b, d);
  }
  function oval(p, c, x, y, z, a, b, d = a) {
    return shape(p, geo.o ??= new T.SphereGeometry(1, ...detail.ball), c, x, y, z, a, b, d);
  }
  function cyl(p, c, x, y, z, r, h, t = 1) {
    return shape(p, geo["c" + t] ??= new T.CylinderGeometry(t, 1, 1, detail.round), c, x, y, z, r, h, r);
  }
  function surface(name, w, h, draw3) {
    if (mats[name]) return mats[name];
    let a = document.createElement("canvas");
    a.width = w;
    a.height = h;
    draw3(a.getContext("2d"), w, h);
    let map = new T.CanvasTexture(a);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return mats[name] = new T.MeshStandardMaterial({
      map,
      transparent: name === "shade",
      depthWrite: name !== "shade"
    });
  }
  function shadow(p, x, z, a, b) {
    let m = surface("shade", 128, 128, (c) => {
      let g2 = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g2.addColorStop(0, "#241609aa");
      g2.addColorStop(0.69, "#22160952");
      g2.addColorStop(1, "#22160900");
      c.fillStyle = g2;
      c.fillRect(0, 0, 128, 128);
    });
    shape(p, geo.p ??= new T.PlaneGeometry(), m, x, 0.018, z, a, b, 1).rotation.x = -Math.PI / 2;
  }
  function grain(name, c1, c2, planks = 7) {
    return surface(name, 512, 512, (c, w, h) => {
      c.fillStyle = c1;
      c.fillRect(0, 0, w, h);
      const s = planks ? h / planks : 0;
      for (let i = 0; i < (planks ? 2600 : 9e3); i++) {
        c.globalAlpha = 0.08 + Math.random() * 0.14;
        c.fillStyle = Math.random() < 0.55 ? c2 : "#fffadf";
        if (planks) c.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 160, 1);
        else
          c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
      c.globalAlpha = 0.6;
      c.fillStyle = c2;
      for (let i = 0; i < planks; i++) {
        c.fillRect(0, i * s, w, 2);
        c.fillRect(i * 197 % w + 20, i * s, 2, s);
      }
      c.globalAlpha = 1;
    });
  }
  var timber = grain("wood", "#a7572f", "#612d1b");
  var stone = grain("stone", "#f1e7d4", "#938568", 0);
  function sign(p, txt, x, y, z, w, h) {
    let m = surface(txt, 1024, 160, (c, a, b) => {
      c.fillStyle = "#11352f";
      c.fillRect(0, 0, a, b);
      c.strokeStyle = "#dba761";
      c.lineWidth = 6;
      c.strokeRect(7, 7, a - 14, b - 14);
      c.font = "bold 90px Georgia";
      c.textAlign = "center";
      c.fillStyle = "#ffe6ad";
      c.fillText(txt, a / 2, 110, 940);
    });
    shape(p, geo.p, m, x, y, z, w, h, 1).rotation.x = -0.42;
  }
  var local = new T.Matrix4();
  var turned = new T.Matrix3();
  var low = /* @__PURE__ */ new Map();
  function lighter(o) {
    const g2 = o.geometry, { type, parameters: q } = g2;
    if (!type.startsWith("Sphere") && !type.startsWith("Cylinder")) return g2;
    const key2 = type + (q.radiusTop ?? "") + ":" + (q.radiusBottom ?? "");
    if (!low.has(key2))
      low.set(
        key2,
        type[0] === "S" ? new T.SphereGeometry(q.radius, 6, 4) : new T.CylinderGeometry(q.radiusTop, q.radiusBottom, q.height, 7)
      );
    return low.get(key2);
  }
  var reach = new T.Vector3();
  function tiny(o) {
    if (o.material.transparent) return true;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const e = o.matrixWorld.elements, s = [0, 4, 8].map((i) => reach.set(e[i], e[i + 1], e[i + 2]).length()).sort((a, b) => b - a);
    return s[0] < 0.5 || s[1] < 0.22;
  }
  function showFar(root, on) {
    if (!root.userData.far || root.userData.shown === on) return;
    root.userData.shown = on;
    for (const o of root.children) if (o.userData.view !== void 0) o.visible = o.userData.view === on;
  }
  function bake(root, far = false) {
    root.updateWorldMatrix(true, true);
    const all = [];
    root.traverse((o) => o.isMesh && all.push(o));
    const merged = [merge(root, all, false)];
    if (far)
      merged.push(
        merge(
          root,
          all.filter((o) => !tiny(o)),
          true
        )
      );
    for (const o of all) if (o.userData.baked) o.geometry.dispose();
    root.clear();
    for (const [i, list] of merged.entries())
      for (const mesh of list) {
        root.add(mesh);
        if (!far) continue;
        mesh.userData.view = i > 0;
        mesh.visible = !i;
      }
    root.userData.far = far;
    root.userData.shown = false;
    return root;
  }
  function merge(root, all, light) {
    var _a;
    const inv = root.matrixWorld.clone().invert(), sets = /* @__PURE__ */ new Map(), shapeOf = (o) => light ? lighter(o) : o.geometry;
    for (const o of all) {
      const m = o.material, key2 = m.map ? m : m.metalness ? "metal" : "paint";
      let set = sets.get(key2);
      if (!set) sets.set(key2, set = { parts: [], points: 0, corners: 0 });
      set.parts.push(o);
      set.points += shapeOf(o).attributes.position.count;
      set.corners += shapeOf(o).index.count;
    }
    const merged = [];
    for (const [key2, set] of sets) {
      const n = set.points, position = new Float32Array(3 * n), normal = new Float32Array(3 * n), color = new Float32Array(3 * n), uv = new Float32Array(2 * n), index = n > 65535 ? new Uint32Array(set.corners) : new Uint16Array(set.corners);
      let at = 0, corner2 = 0;
      for (const o of set.parts) {
        const { attributes: from, index: order } = shapeOf(o), p = from.position.array, q = from.normal.array, count = from.position.count, e = local.multiplyMatrices(inv, o.matrixWorld).elements, f = turned.getNormalMatrix(local).elements, { r, g: g2, b } = o.userData.tint ?? o.material.color, old = o.material.vertexColors && !o.userData.tint && ((_a = from.color) == null ? void 0 : _a.array);
        for (let i = 0; i < 3 * count; i += 3) {
          const x = p[i], y = p[i + 1], z = p[i + 2], u = q[i], v = q[i + 1], w = q[i + 2], t = 3 * at + i;
          position[t] = e[0] * x + e[4] * y + e[8] * z + e[12];
          position[t + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
          position[t + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          const a = f[0] * u + f[3] * v + f[6] * w, c = f[1] * u + f[4] * v + f[7] * w, d = f[2] * u + f[5] * v + f[8] * w, s = 1 / (Math.sqrt(a * a + c * c + d * d) || 1);
          normal[t] = a * s;
          normal[t + 1] = c * s;
          normal[t + 2] = d * s;
          color[t] = old ? r * old[i] : r;
          color[t + 1] = old ? g2 * old[i + 1] : g2;
          color[t + 2] = old ? b * old[i + 2] : b;
        }
        uv.set(from.uv.array, 2 * at);
        for (let i = 0; i < order.count; i++) index[corner2++] = order.array[i] + at;
        at += count;
      }
      merged.push([key2, { position, normal, uv, color }, index]);
    }
    const out = [];
    for (const [key2, data, index] of merged) {
      let g2 = new T.BufferGeometry();
      g2.setIndex(new T.BufferAttribute(index, 1));
      for (let k of ["position", "normal", "uv", "color"])
        g2.setAttribute(k, new T.BufferAttribute(data[k], k === "uv" ? 2 : 3));
      let m = typeof key2 === "string" ? mats[key2] ??= new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: key2 === "metal" ? 0.4 : 0,
        roughness: key2 === "metal" ? 0.32 : 0.8
      }) : key2;
      let mesh = new T.Mesh(g2, m);
      mesh.castShadow = mesh.receiveShadow = !m.transparent;
      mesh.userData.baked = true;
      out.push(mesh);
    }
    return out;
  }
  function dispose(root) {
    root.traverse((o) => {
      if (o.userData.baked) o.geometry.dispose();
    });
    root.removeFromParent();
  }
  var canvasState = { stale: false };
  renderer.domElement.addEventListener("webglcontextrestored", () => canvasState.stale = true);
  function resize() {
    canvasState.stale = true;
    const ratio = innerWidth / innerHeight;
    camera.aspect = ratio;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }
  window.onresize = resize;
  resize();

  // src/core/session.js
  var runtime = {
    sandbox: false,
    unlimited: false,
    progress: null,
    paused: false,
    time: 0,
    persistent: true
  };
  var visuals = { world: null, cameraTarget: { x: 0, y: 3 }, radius: 0 };
  var interfaceState = {
    audioContext: null,
    mode: "follow",
    focus: 0,
    tracked: null,
    zoom: 1,
    wideZoom: 1,
    pan: { x: 0, z: 16 },
    stick: [0, 0],
    keys: {},
    goal: null
  };

  // src/art/quality.js
  var levels = [
    // Ratio is drawn pixels per screen point. Phones have 2.6 to 3.5; below
    // about 2 the picture is stretched and looks soft at every zoom.
    { name: "Low", ratio: 1.25, shadows: false, near: 24 },
    { name: "Medium", ratio: 2, shadows: true, near: 52 },
    { name: "High", ratio: 3, shadows: true, near: 52 }
  ];
  var modes = ["Automatic", "Low", "Medium", "High"];
  var slow = 1 / 26;
  var patience = 3;
  var level = -1;
  var automatic = 1;
  var average = 1 / 60;
  var strained = 0;
  var settling = 4;
  var currentLevel = () => Math.max(0, level);
  var quality = () => levels[Math.max(0, level)];
  var rate = () => Math.round(1 / average);
  var simple = () => visuals.radius > quality().near;
  var forced = null;
  function forceLevel(n) {
    forced = n;
    applyQuality();
  }
  function applyQuality() {
    var _a;
    const mode2 = ((_a = runtime.progress) == null ? void 0 : _a.graphics) || 0, next = forced ?? (mode2 ? mode2 - 1 : automatic);
    if (next === level) return;
    level = next;
    renderer.setPixelRatio(Math.min(devicePixelRatio, levels[level].ratio));
    resize();
    settling = 2;
  }
  function startQuality(p) {
    automatic = p.slow ? 0 : 1;
    if (p.graphics !== 1 && (p.graphics || !p.slow)) return;
    detail.ball = [8, 6];
    detail.round = 10;
  }
  function measure(seconds) {
    if (seconds > 0.6) return;
    average += (seconds - average) * 0.05;
    if (settling > 0) {
      settling -= seconds;
      return;
    }
    strained = average > slow ? strained + seconds : 0;
    if (strained < patience || runtime.progress.graphics || !automatic) return;
    automatic--;
    runtime.progress.slow = true;
    strained = 0;
    applyQuality();
  }

  // src/content/expansion.js
  var coast = {
    beach: ["Beach lease", "Open the sand in front of Tawa House.", 450, 0, -9.8, 0, -7.8],
    terrace: ["Beach caf\xE9", "Serve at shaded open-air tables and sun loungers.", 800, 0, -15, 0, -11.9],
    poolPlot: ["Poolside lot", "Purchase the west lot on the beach.", 1300, -24, -13, -17.8, -12],
    pool: ["Pool garden", "Build a reflecting pool with a paid sun deck.", 2800, -25, -15, -19.5, -14],
    lodge: [
      "Beach cottages",
      "Build three cottages and take overnight bookings.",
      5600,
      23,
      -15,
      23,
      -11.75
    ],
    kiosk: [
      "Juice kiosk",
      "Sell fresh juice at the east end of the sand.",
      1500,
      35.5,
      -16.4,
      35.5,
      -12.6
    ],
    pier: ["Timber pier", "Build a walkway out over the water.", 3600, 11.8, -23, 11.8, -14.6],
    boats: ["Boat rides", "Add a jetty and rowing boats around the bay.", 7400, -14.5, -23, -14.5, -14],
    floating: ["Floating restaurant", "Serve dinner on a deck in the bay.", 14500, -1.4, -28, 11.8, -28],
    lighthouse: [
      "Lighthouse",
      "Raise a lighthouse on its own island. Its beam turns at night.",
      10500,
      24.4,
      -31,
      11.8,
      -31.5
    ]
  };
  var coastAfter = {
    terrace: "beach",
    poolPlot: "terrace",
    pool: "poolPlot",
    lodge: "terrace",
    kiosk: "terrace",
    pier: "terrace",
    boats: "pier",
    floating: "boats",
    lighthouse: "pier"
  };
  var coastCafes = {
    beach: 1,
    terrace: 1,
    kiosk: 2,
    poolPlot: 2,
    pool: 3,
    pier: 3,
    lodge: 4,
    boats: 4,
    lighthouse: 5,
    floating: 6
  };
  var readyCafes = (p) => p.shops.filter((x) => x.cooks && x.server && cafeLevel(x) >= 3).length;
  var coastKeys = Object.keys(coast);
  var extras = {
    restroom: [
      "Paid washroom",
      "Build a private washroom near the exit. The fee grows with caf\xE9 level.",
      145
    ],
    marketing: ["Hire promoters", "Send a team to the promenade to hand out flyers.", 180],
    ...coast
  };
  var capacity = (r) => Math.min(4, r || 0);
  var chairSide = (r, k) => r === 4 && k >= 2 ? 1 : -1;
  var chairOffset = (r, k = 0) => r === 4 ? (k % 2 - 0.5) * 1.03 : (k - (capacity(r) - 1) / 2) * 0.79;
  var wcZ = (s) => s.id < 3 ? -9.66 : 11.6;
  var works = (s) => s.work ? [s.work, ...s.more || []] : [];
  var restoring = (s, key2, i) => works(s).some(({ job }) => job.key === key2 && (i === void 0 || job.index === i));
  var refitting = (s, key2) => works(s).some(({ job }) => job.refit && job.key === key2);
  var busy = (s, key2, i) => restoring(s, key2, key2 === "table" ? i : void 0);
  var cafeLevel = (s) => 1 + Math.floor((s.orders || 0) / 18) + Number(s.tables.filter(Boolean).length >= 3) + Number(s.cooks >= 2) + Number(s.style >= 2);
  var finishKey = (k, i) => k === "table" ? "table" + i : k;
  var refinable = (k) => ["table", "style", "counter", "wash", "kitchen", "delivery"].includes(k);
  var refinements = (s, k, i) => {
    var _a;
    return ((_a = s.finish) == null ? void 0 : _a[finishKey(k, i)]) || 0;
  };
  var nextRefit = (s, k, i) => 5 + 2 * refinements(s, k, i);
  var wcSide = (s) => s.id < 3 ? -1 : 1;
  var fee = (s) => 6 + Math.min(12, cafeLevel(s) - 1);
  function expansionLock(p, s, key2, r, i, refit) {
    const local2 = cafeLevel(s);
    if (busy(s, key2, i)) return "Already in progress";
    if (refit) {
      if (local2 < nextRefit(s, key2, i)) return "Caf\xE9 level " + nextRefit(s, key2, i);
      if (s.style < 3 && key2 !== "style") return "Renovate interior to rank 3";
      if (!s.hr) return "Hire HR";
    }
    if (key2 === "table" && r >= 3 && (s.style < 2 || s.cooks < 2 || s.counter < 2 || local2 < 4))
      return "Caf\xE9 4 \xB7 Interior 2 \xB7 2 cooks and counters";
    if (key2 === "style" && r >= 2 && (s.tables.filter(Boolean).length < 3 || !s.manager))
      return "3 tables and a manager";
    if (key2 === "marketing" && (!s.hr || s.tables.filter((t) => t >= 2).length < 2))
      return "HR and two upgraded tables";
    if (key2 === "restroom" && (!s.manager || s.tables.filter(Boolean).length < 2))
      return "Manager and two tables";
    if (key2 in coast) {
      if (s.id !== 0) return "Visit Tawa House";
      const need = coastCafes[key2];
      if (readyCafes(p) < need)
        return need + (need > 1 ? " caf\xE9s" : " caf\xE9") + " at level 3 with a server";
      const requires = coastAfter[key2];
      if (requires && !s[requires]) return coast[requires][0] + " first";
    }
    return "";
  }
  function names(k, r, i, refit = false) {
    var _a;
    const noun = {
      table: "Table " + (i + 1),
      counter: "Billing counter",
      kitchen: "Cooking station",
      wash: "Dishwashing sink",
      style: "Caf\xE9 interior",
      delivery: "Courier desk"
    }[k];
    if (refit) return "Refit " + noun.toLowerCase();
    if (k === "table")
      return r ? "Table " + (i + 1) + " \xB7 " + (r + 1) + " seats" : "Build table " + (i + 1);
    if (k === "counter" || k === "kitchen") return noun + " " + (r + 1);
    if (noun) return "Upgrade " + noun.toLowerCase();
    return (_a = extras[k]) == null ? void 0 : _a[0];
  }

  // src/content/venues.js
  var venues = [
    ["Tawa House", "Street kitchen", "Vada pav", 0, 3, 1, 0, 0, 0, 616028, 14644550, 24, "Asha", 0, 0],
    [
      "Marigold",
      "Tea room",
      "Masala chai & snacks",
      26,
      3,
      5,
      1,
      320,
      210,
      1459003,
      13210705,
      36,
      "Rohan",
      1,
      0
    ],
    [
      "Palm & Rice",
      "Dosa caf\xE9",
      "Masala dosa",
      -26,
      3,
      9,
      2,
      1250,
      720,
      2445177,
      8172737,
      52,
      "Lina",
      0,
      2
    ],
    [
      "Butterfold",
      "Bakehouse",
      "Butter bun",
      0,
      29,
      14,
      3,
      3800,
      1800,
      8728398,
      15767939,
      68,
      "Kabir",
      4,
      0
    ],
    [
      "Copper Pot",
      "Supper club",
      "Pav bhaji",
      26,
      29,
      19,
      4,
      9100,
      3800,
      4798821,
      12290392,
      88,
      "Ira",
      2,
      0
    ],
    [
      "Honey Spiral",
      "Dessert bar",
      "Jalebi",
      -26,
      29,
      24,
      5,
      18e3,
      6800,
      2248781,
      14784297,
      116,
      "Neel",
      3,
      1
    ]
  ].map(
    ([name, type, dish, x, z, level4, skill, sales, cost, ink, accent, price, manager, food2, style], id) => ({
      name,
      type,
      dish,
      x,
      z,
      level: level4,
      skill,
      sales,
      cost,
      ink,
      accent,
      price,
      manager,
      food: food2,
      style,
      id
    })
  );
  var spot = (v, x, z) => ({ x: v.x + x, z: v.z + z });
  var originOf = (x, z) => venues.find((v) => Math.abs(v.x - x) < 11.6 && Math.abs(v.z - z) < 10);
  var levelOrders = [
    0,
    2,
    5,
    9,
    14,
    20,
    28,
    37,
    48,
    61,
    76,
    94,
    114,
    137,
    163,
    192,
    225,
    262,
    304,
    351,
    403,
    461,
    525,
    596,
    674,
    760,
    854,
    957,
    1070,
    1194
  ];
  var skillCourses = [
    ["Service basics", 2, 55],
    ["Kitchen flow", 6, 260],
    ["Shift planning", 10, 700],
    ["Guest relations", 15, 1400],
    ["Multi-site operations", 20, 2900],
    ["Master hospitality", 25, 5200]
  ];
  var managerLevel = 3;
  var hrLevel = 4;
  var deliveryLevel = 9;
  var crew = [
    "Mina",
    "Dev",
    "Zia",
    "Kai",
    "Uma",
    "Adi",
    "Mira",
    "Manu",
    "Diya",
    "Ishan",
    "Noah",
    "Riya",
    "Maya",
    "Nia",
    "Arya",
    "Joy",
    "Sam",
    "Ari",
    "Tej",
    "Tara",
    "Amal",
    "Anu",
    "Dara",
    "Roy",
    "Noor",
    "Anil",
    "Lila",
    "Suraj",
    "Jai",
    "Zoya"
  ];
  var fixtureInfo = {
    ...extras,
    kitchen: ["Kitchen", "Build another stove. Hire its cook separately to increase output.", 100],
    counter: ["Billing counter", "Add a counter for plating orders and collecting payments.", 85],
    table: ["Table", "New seating or higher tips and upgraded furniture.", 50],
    wash: ["Wash station", "Faster cleanup and a larger return station.", 65],
    style: ["Interior", "Renovate floors, lights, walls and uniforms. +15% on orders.", 145],
    training: ["Crew training", "Faster movement and service for this team.", 110],
    server: ["Server", "Deliver meals from the counter and clear used plates.", 36],
    hire: ["Floor worker", "Recruit a worker at the staff desk.", 65],
    manager: [
      "Manager",
      "Delegate stocking, service and clearing. From caf\xE9 level 4 the manager also makes small upgrades for you.",
      85
    ],
    hr: ["HR officer", "Open local training and additional recruitment.", 65],
    cook: ["Kitchen cook", "Staff the next cooking station to increase output.", 45],
    delivery: ["Courier desk", "Increase parcel value and shorten pickup intervals.", 130]
  };
  function rank(shop, key2, index) {
    if (key2 === "table") return shop.tables[index];
    if (key2 === "hire") return shop.hires;
    if (key2 === "cook") return shop.cooks;
    if (key2 === "manager" || key2 === "hr" || key2 === "server") return Number(!!shop[key2]);
    return shop[key2] ?? 0;
  }
  var maxRank = (key2) => key2 in extras ? 1 : key2 === "table" || key2 === "hire" || key2 === "training" ? 4 : ["hr", "manager", "server"].includes(key2) ? 1 : 3;

  // src/content/buildings.js
  var kind = (w, floors, wall, base2, roof2, balcony = 0, d = 12) => ({
    w,
    d,
    floors,
    wall,
    base: base2,
    roof: roof2,
    balcony
  });
  var kinds = {
    chai: kind(9, 2, "home", "shop", "gable"),
    rowhouse: kind(9, 3, "brick", "home", "gable"),
    narrow: kind(9, 5, "home", "shop", "tank", 1),
    corner: kind(12, 4, "arch", "shop", "cupola"),
    walkup: kind(12, 4, "home", "shop", "garden", 1),
    flats: kind(12, 6, "home", "shop", "solar", 2),
    loft: kind(12, 5, "brick", "arcade", "tank"),
    terrace: kind(12, 5, "home", "home", "steps"),
    arcade: kind(15, 3, "arch", "arcade", "garden"),
    mansion: kind(15, 4, "arch", "home", "mansard"),
    court: kind(15, 7, "home", "shop", "tank", 2),
    office: kind(15, 8, "band", "arcade", "solar"),
    block: kind(18, 8, "home", "shop", "garden", 2),
    bazaar: kind(18, 2, "arch", "arcade", "vault"),
    hostel: kind(18, 6, "band", "shop", "deck"),
    civic: kind(18, 3, "arch", "hall", "dome"),
    tower: kind(22, 18, "glass", "hall", "mast", 0, 20),
    spire: kind(18, 13, "glass", "hall", "mast", 0, 18),
    slab: kind(20, 11, "glass", "hall", "garden", 0, 18),
    crown: kind(20, 15, "glass", "hall", "deck", 0, 20)
  };

  // src/content/town.js
  var centre = { x: 0, z: 120 };
  var circus = { island: 12.5, ring: 24, lane: 18.3 };
  var highRoad = { z: 47, half: 5, reach: 156 };
  var limits = { x: 155.4, top: 52, bottom: 268.6 };
  var boulevard = 8;
  var street = 5;
  var pavement = 5;
  var columns = [-151, -77, 0, 77, 151];
  var rows = [centre.z, 193, 263];
  var across = [-114, -40, 40, 114];
  var down = [82, 158, 228];
  var blockSize = { w: 64, d: 60 };
  var site = (col, row3) => ({
    x: across[col],
    z: down[row3],
    inner: (col === 1 || col === 2) && row3 < 2
  });
  var blocks = across.flatMap((_, col) => down.map((_2, row3) => site(col, row3)));
  var shopFloor = 4.3;
  var upperFloor = 3.2;
  var heightOf = (floors) => shopFloor + (floors - 1) * upperFloor;
  var edge = { x: blockSize.w / 2 - pavement, z: blockSize.d / 2 - pavement };
  var painted = 0;
  function row(side, from, ...list) {
    const out = [];
    for (const kind2 of list) {
      if (typeof kind2 === "number") {
        from += kind2;
        continue;
      }
      const { w, d } = kinds[kind2], at = from + w / 2;
      from += w;
      const [x, z, turn] = {
        s: [at, edge.z - d / 2, 0],
        e: [edge.x - d / 2, at, 1],
        n: [at, d / 2 - edge.z, 2],
        w: [d / 2 - edge.x, at, 3]
      }[side];
      out.push({ kind: kind2, x, z, turn, colour: painted });
      painted += 4;
    }
    return out;
  }
  var lot = (kind2, x, z) => ({ kind: kind2, x, z, turn: 0, colour: painted++ });
  var long = [
    ["block", "arcade", 3, "hostel"],
    ["flats", "court", 3, "walkup", "loft"],
    ["chai", "corner", "civic", 3, "terrace"],
    ["mansion", "flats", 3, "narrow", "office"],
    ["hostel", 3, "rowhouse", "loft", "corner"]
  ];
  var short = [
    ["rowhouse", 2, "arcade"],
    ["walkup", 2, "flats"],
    ["court", 2, "chai"],
    ["terrace", 2, "loft"]
  ];
  var fullBlock = (n) => [
    ...row("n", -edge.x, ...long[n % 5]),
    ...row("s", -edge.x, ...long[(n + 2) % 5]),
    ...row("w", -13, ...short[n % 4]),
    ...row("e", -13, ...short[(n + 1) % 4])
  ];
  var roof = (x, z, w, d, floors) => ({ x, z, w, d, floors, y: heightOf(floors) });
  var grounds = {
    office: {
      ...site(1, 0),
      lots: [
        ...row("n", -27, "court", "tower", 2, "mansion"),
        ...row("w", -13, "loft", 2, "narrow"),
        ...row("s", -27, "corner"),
        ...row("e", -8, "flats")
      ],
      office: [-1.5, 12]
    },
    homes: {
      ...site(1, 1),
      lots: [
        ...row("s", -27, "court", "flats", "rowhouse", "block"),
        ...row("n", -27, "hostel", 3, "arcade"),
        ...row("w", -13, "rowhouse", 2, "mansion"),
        ...row("e", -11, "terrace", "walkup")
      ]
    },
    market: {
      ...site(2, 1),
      lots: [
        ...row("s", -27, "bazaar", "narrow", "office", "corner"),
        ...row("e", -12, "chai", "court"),
        ...row("n", 9, "hostel"),
        ...row("w", 0, "walkup")
      ],
      stalls: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-9 + i % 4 * 5.4, i < 4 ? -9.6 : 1])
    },
    bank: {
      ...site(1, 2),
      buildings: [[0, 6, 46, 30, 2, 6]],
      lots: [
        lot("tower", -11, 2),
        lot("spire", 12.5, 2),
        ...row("n", -27, "office", "loft", 3, "arcade", "narrow")
      ]
    },
    rail: {
      ...site(2, 2),
      buildings: [[0, 6, 46, 30, 2, 6]],
      lots: [
        lot("slab", -11.5, 2),
        lot("crown", 11, 2),
        ...row("n", -27, "flats", "court", 3, "narrow", "arcade")
      ]
    },
    corner: {
      ...site(2, 0),
      lots: [
        ...row("n", -27, "mansion", "flats", "rowhouse", "block"),
        ...row("e", -13, "loft", 2, "walkup"),
        ...row("s", 9, "civic"),
        ...row("w", -13, "chai")
      ],
      round: [-13, 11, 6],
      tables: [
        [-21.5, 5],
        [-22, 0.5],
        [-21, 11],
        [-6, 19],
        [-1, 20.5],
        [-3.4, 14],
        [2.4, 15.6]
      ]
    },
    park: {
      ...site(0, 0),
      solids: [
        [11, -7, 9],
        [-12, -5, 1.6],
        [-13, 17, 3.4, 2.6],
        [-17, -21, 5],
        [2, -22, 3.6]
      ]
    },
    rooftop: {
      ...site(3, 0),
      buildings: [[0, 11, 34, 20, 5, 8]],
      lots: [
        ...row("n", -27, "arcade", "terrace", 3, "walkup", "corner"),
        ...row("w", -13, "loft"),
        ...row("e", -13, "flats")
      ],
      roof: roof(0, 11, 34, 20, 5)
    },
    maidan: { ...site(0, 1), solids: [[0, -21.6, 30, 5.4]] },
    cinema: {
      ...site(3, 1),
      lots: row("n", -27, "hostel", 3, "chai", "court", "narrow"),
      solids: [[0, 5.6, 41.6, 27.2]]
    },
    trucks: {
      ...site(0, 2),
      lots: row("n", -27, "loft", "rowhouse", "bazaar", 3, "corner"),
      solids: [
        [-18, -6, 6.2, 2.8],
        [-6, -6, 6.2, 2.8],
        [6, -6, 6.2, 2.8],
        [18, -6, 6.2, 2.8]
      ],
      tables: [2, 9, 16].flatMap((z) => [-18, -10, -2, 6, 14].map((x) => [x + z % 2 * 2, z]))
    },
    hotel: {
      ...site(3, 2),
      buildings: [[0, 9, 42, 24, 12, 6]],
      lots: [...row("w", -24, "mansion"), ...row("e", -24, "arcade")],
      solids: [[0, -14, 18, 9]],
      roof: roof(0, 9, 42, 24, 12)
    }
  };
  var places = {
    fountain: {
      title: "Fountain Square",
      cost: 300,
      seconds: 60,
      yield: 10,
      cafes: 1,
      after: [],
      detail: "Build the great fountain where the two boulevards meet. The town grows from here."
    },
    corner: {
      title: "Corner Caf\xE9",
      cost: 700,
      seconds: 120,
      yield: 30,
      cafes: 1,
      after: ["fountain"],
      cafe: true,
      detail: "A round caf\xE9 on the best corner plot, with tables facing the fountain."
    },
    park: {
      title: "Banyan Park",
      cost: 1200,
      seconds: 180,
      yield: 25,
      cafes: 2,
      after: ["fountain", 0],
      detail: "Shade, a lotus pond and a tea stall for the first residents."
    },
    rooftop: {
      title: "Rooftop Caf\xE9",
      cost: 2100,
      seconds: 240,
      yield: 55,
      cafes: 2,
      after: ["corner"],
      cafe: true,
      detail: "Coffee under string lights on top of a four-storey building. Take the lift up."
    },
    maidan: {
      title: "Cricket Maidan",
      cost: 3200,
      seconds: 300,
      yield: 45,
      cafes: 3,
      after: ["park"],
      detail: "Open ground for evening matches, with a small pavilion."
    },
    cinema: {
      title: "Starlight Cinema",
      cost: 5400,
      seconds: 480,
      yield: 90,
      cafes: 3,
      after: ["rooftop", 1],
      detail: "Two screens and a popcorn counter next to Market Row."
    },
    trucks: {
      title: "Food Truck Yard",
      cost: 7800,
      seconds: 600,
      yield: 110,
      cafes: 4,
      after: ["maidan"],
      cafe: true,
      detail: "Four trucks, long tables and lights. Busy after every match."
    },
    hotel: {
      title: "Grand Hotel",
      cost: 14500,
      seconds: 900,
      yield: 220,
      cafes: 5,
      after: ["cinema"],
      cafe: true,
      detail: "Eight floors of rooms with a sky lounge caf\xE9 on the roof."
    }
  };
  var placeKeys = Object.keys(places);
  var placeAt = (key2) => key2 === "fountain" ? centre : grounds[key2];
  var placeDoor = (key2) => key2 === "fountain" ? { x: 0, z: centre.z + 9.6 } : { x: grounds[key2].x, z: grounds[key2].z + blockSize.d / 2 - 3.4 };
  var roofOf = (key2) => {
    const g2 = grounds[key2], r = g2 == null ? void 0 : g2.roof;
    return r && { x: g2.x + r.x, z: g2.z + r.z, w: r.w, d: r.d, y: r.y };
  };
  function footprint({ kind: kind2, x, z, turn }) {
    const { w, d } = kinds[kind2];
    return turn % 2 ? [x, z, d, w] : [x, z, w, d];
  }
  function solidsOf(key2) {
    const g2 = grounds[key2];
    return [
      ...(g2.buildings || []).map((b) => b.slice(0, 4)),
      ...(g2.lots || []).map(footprint),
      ...(g2.stalls || []).map(([x, z]) => [x, z + 3.6, 3.9, 1.4]),
      ...(g2.tables || []).map(([x, z]) => [x, z, 0.75]),
      ...g2.round ? [g2.round] : [],
      ...g2.solids || []
    ].map(
      (b) => b.length === 3 ? [g2.x + b[0], g2.z + b[1], b[2]] : [g2.x + b[0] - b[2] / 2, g2.z + b[1] - b[3] / 2, g2.x + b[0] + b[2] / 2, g2.z + b[1] + b[3] / 2]
    );
  }
  function outline(b, inset = 0) {
    const w = blockSize.w / 2 - inset, d = blockSize.d / 2 - inset, sx = -Math.sign(b.x), sz = Math.sign(centre.z - b.z), points2 = [];
    for (const [u, t] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ]) {
      if (!b.inner || u !== sx || t !== sz) {
        points2.push([b.x + u * w, b.z + t * d]);
        continue;
      }
      const r = circus.ring + inset, x0 = boulevard + inset, from = Math.asin(x0 / r), arc2 = [];
      for (let i = 0; i <= 6; i++) {
        const a = from + (Math.PI / 2 - 2 * from) * i / 6;
        arc2.push([centre.x - sx * r * Math.cos(a), centre.z - sz * r * Math.sin(a)]);
      }
      const last3 = points2.at(-1), next = arc2.at(-1);
      if (last3 && Math.hypot(last3[0] - next[0], last3[1] - next[1]) < Math.hypot(last3[0] - arc2[0][0], last3[1] - arc2[0][1]))
        arc2.reverse();
      if (!last3 && arc2[0][1] < arc2.at(-1)[1]) arc2.reverse();
      points2.push(...arc2);
    }
    return points2;
  }
  function track(points2, closed = true) {
    const list = closed ? [...points2, points2[0]] : points2, ends = [0];
    for (let i = 1; i < list.length; i++)
      ends.push(ends[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]));
    const length = ends.at(-1);
    return {
      length,
      at(s) {
        s = (s % length + length) % length;
        let i = 1;
        while (ends[i] < s) i++;
        const [a, b] = [list[i - 1], list[i]], span = ends[i] - ends[i - 1] || 1, k = (s - ends[i - 1]) / span;
        return {
          x: a[0] + (b[0] - a[0]) * k,
          z: a[1] + (b[1] - a[1]) * k,
          hx: (b[0] - a[0]) / span,
          hz: (b[1] - a[1]) / span
        };
      }
    };
  }
  var round = (points2, r) => points2.flatMap((p, i) => {
    const a = points2[(i + points2.length - 1) % points2.length], b = points2[(i + 1) % points2.length];
    if (p[2]) return [[p[0], p[1]]];
    const step = (q) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [p[0] + (q[0] - p[0]) * r / l, p[1] + (q[1] - p[1]) * r / l];
    };
    const u = step(a), v = step(b);
    return [0, 0.25, 0.5, 0.75, 1].map((t) => [
      (1 - t) ** 2 * u[0] + 2 * t * (1 - t) * p[0] + t * t * v[0],
      (1 - t) ** 2 * u[1] + 2 * t * (1 - t) * p[1] + t * t * v[1]
    ]);
  });
  var arc = (from, to, n = 12) => Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (to - from) * i / n;
    return [centre.x + circus.lane * Math.cos(a), centre.z + circus.lane * Math.sin(a), 1];
  });
  var routes = [
    round(
      [
        ...arc(Math.PI / 2 + 0.24, Math.PI - 0.24),
        [-148.6, centre.z + 4.3],
        [-148.6, 260.5],
        [-4.3, 260.5]
      ],
      4
    ),
    round([...arc(0.24, Math.PI / 2 - 0.24), [4.3, 260.5], [148.6, 260.5], [148.6, centre.z + 4.3]], 4),
    [
      [-156, centre.z - 4.3],
      ...arc(-Math.PI + 0.24, -0.24, 16).map(([x, z]) => [x, z]),
      [156, centre.z - 4.3]
    ]
  ].map((points2, i) => track(points2, i < 2));
  var metroLine = {
    z: 193,
    x: 40,
    pillars: [16, 32, 48, 64, 90, 106, 122, 138].flatMap((x) => [-x, x])
  };
  var airport = { x: 0, z: 292 };
  var staffed = (p) => p.shops.filter((s) => s.ceo).length;
  var placeBuilt = (city, key2) => {
    var _a;
    return !!((_a = city.places) == null ? void 0 : _a[key2]);
  };
  var placeMissing = (city, key2) => places[key2].after.filter((k) => typeof k === "number" ? city.built <= k : !placeBuilt(city, k));
  function placeLock(p, key2) {
    const c = p.city, d = places[key2];
    if (placeBuilt(c, key2)) return "Open";
    if (c.site) return c.site.key === key2 ? "Building" : "Crew busy at " + places[c.site.key].title;
    if (placeMissing(c, key2).length) return "Opens after its neighbour";
    if (staffed(p) < d.cafes) return "Caf\xE9 CEOs \xB7 " + staffed(p) + " / " + d.cafes;
    return "";
  }
  var placeIncome = (city) => placeKeys.reduce((n, key2) => n + (placeBuilt(city, key2) ? places[key2].yield : 0), 0);
  var lines = [highRoad.z, ...rows];
  var laneOf = (vertical, at) => at === (vertical ? centre.x : centre.z) ? 4.2 : 2.5;
  function kerbside({ x, z }) {
    const span = (v, list) => Math.max(list[0], Math.min(list.at(-1), v)), options = [
      ...columns.map((c) => ({ x: c, z: span(z, lines), vertical: true })),
      ...lines.map((l) => ({ x: span(x, columns), z: l, vertical: false }))
    ].filter((o) => Math.hypot(o.x - centre.x, o.z - centre.z) > circus.ring + 2);
    return options.reduce(
      (a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) - 0.01 ? b : a
    );
  }
  function rideRoute(from, to) {
    const start = kerbside(from), end = kerbside(to), nodes = [start, end];
    for (const x of columns)
      for (const z of lines) if (x !== centre.x || z !== centre.z) nodes.push({ x, z });
    const joined = (a, b) => {
      const up = a.x === b.x, flat = a.z === b.z;
      if (up === flat || (up ? !columns.includes(a.x) : !lines.includes(a.z))) return false;
      const k = up ? "z" : "x", low3 = Math.min(a[k], b[k]), high2 = Math.max(a[k], b[k]);
      if ((up ? a.x === centre.x : a.z === centre.z) && low3 < centre[k] && high2 > centre[k]) return false;
      return !(up ? lines : columns).some((v) => v > low3 && v < high2);
    };
    const far = nodes.map((_, i) => i ? Infinity : 0), back = [], open = new Set(nodes.keys());
    while (open.size) {
      const i = [...open].reduce((a, b) => far[b] < far[a] ? b : a);
      open.delete(i);
      if (i === 1) break;
      for (const j of open)
        if (joined(nodes[i], nodes[j])) {
          const d = far[i] + Math.abs(nodes[i].x - nodes[j].x) + Math.abs(nodes[i].z - nodes[j].z) + 6;
          if (d < far[j]) {
            far[j] = d;
            back[j] = i;
          }
        }
    }
    if (far[1] === Infinity || start.x === end.x && start.z === end.z) return null;
    const way = [end];
    for (let i = back[1]; i !== void 0; i = back[i]) way.unshift(nodes[i]);
    const turns = way.filter(
      (a, i) => !i || i === way.length - 1 || !(way[i - 1].x === a.x && way[i + 1].x === a.x || way[i - 1].z === a.z && way[i + 1].z === a.z)
    );
    const legs = turns.slice(1).map((b, i) => {
      const a = turns[i], vertical = a.x === b.x, gap2 = laneOf(vertical, vertical ? a.x : a.z);
      return vertical ? { vertical, at: a.x + Math.sign(b.z - a.z) * gap2 } : { vertical, at: a.z - Math.sign(b.x - a.x) * gap2 };
    });
    const points2 = turns.map((p, i) => {
      const near3 = [legs[i - 1], legs[i]].filter(Boolean), up = near3.find((l) => l.vertical), flat = near3.find((l) => !l.vertical);
      return [up ? up.at : p.x, flat ? flat.at : p.z];
    });
    const curved = round(points2, 5).slice(5, -5);
    return track([points2[0], ...curved, points2.at(-1)], false);
  }

  // src/art/glow.js
  var windows = [];
  var lit = [];
  var fall;
  function texture() {
    if (fall) return fall;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx3 = c.getContext("2d"), g2 = ctx3.createRadialGradient(32, 32, 0, 32, 32, 32);
    g2.addColorStop(0, "#fff1c8");
    g2.addColorStop(0.3, "#ffc76a99");
    g2.addColorStop(1, "#ff9a2000");
    ctx3.fillStyle = g2;
    ctx3.fillRect(0, 0, 64, 64);
    fall = new T.CanvasTexture(c);
    fall.colorSpace = T.SRGBColorSpace;
    return fall;
  }
  var glowing = (opacity) => {
    const m = new T.MeshBasicMaterial({
      map: texture(),
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      vertexColors: true
    });
    m.userData.full = opacity;
    m.visible = false;
    lit.push(m);
    return m;
  };
  var lamps;
  function streetLight(p, x, y, z, reach3 = 10) {
    (p.userData.lamps ??= []).push([x, y, z, reach3]);
  }
  function gatherLights(p) {
    const list = p.userData.lamps;
    if (!(list == null ? void 0 : list.length)) return;
    delete p.userData.lamps;
    lamps ??= glowing(1);
    const position = [], uv = [], color = [], index = [];
    const quad = (corners, shade2) => {
      const at = position.length / 3;
      for (const [i, c] of corners.entries()) {
        position.push(...c);
        uv.push(i % 2, i >> 1);
        color.push(shade2, shade2, shade2);
      }
      index.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    };
    for (const [x, y, z, r] of list) {
      const a = r / 2, h = 1.5;
      quad(
        [
          [x - a, 0.05, z - a],
          [x + a, 0.05, z - a],
          [x - a, 0.05, z + a],
          [x + a, 0.05, z + a]
        ],
        0.8
      );
      quad(
        [
          [x - h, y + h, z],
          [x + h, y + h, z],
          [x - h, y - h, z],
          [x + h, y - h, z]
        ],
        1
      );
      quad(
        [
          [x, y + h, z - h],
          [x, y + h, z + h],
          [x, y - h, z - h],
          [x, y - h, z + h]
        ],
        1
      );
    }
    const g2 = new T.BufferGeometry();
    g2.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    g2.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g2.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    g2.setIndex(index);
    g2.setAttribute(
      "normal",
      new T.Float32BufferAttribute(
        position.map((_, i) => Number(i % 3 === 1)),
        3
      )
    );
    g2.computeBoundingSphere();
    p.add(new T.Mesh(g2, lamps));
  }
  function headlights(p, front, wide) {
    lamps ??= glowing(1);
    const g2 = new T.BufferGeometry(), a = front + 7.5;
    g2.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [front, 0.06, -wide * 0.8, front, 0.06, wide * 0.8, a, 0.06, -wide * 2, a, 0.06, wide * 2],
        3
      )
    );
    g2.setAttribute("uv", new T.Float32BufferAttribute([0.3, 0.5, 0.7, 0.5, 0, 1, 1, 1], 2));
    g2.setAttribute("color", new T.Float32BufferAttribute(Array(12).fill(0.6), 3));
    g2.setAttribute("normal", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    g2.setIndex([0, 2, 1, 1, 2, 3]);
    p.add(new T.Mesh(g2, lamps));
  }
  function nightWindows(m, cells2) {
    if (m.emissiveMap) return m;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx3 = c.getContext("2d");
    ctx3.fillStyle = "#000";
    ctx3.fillRect(0, 0, 512, 512);
    cells2(ctx3, 64);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(0.5, 0.5);
    m.emissiveMap = map;
    m.emissive = new T.Color(16777215);
    m.emissiveIntensity = 0;
    m.needsUpdate = true;
    windows.push(m);
    return m;
  }
  function roomLight(i, j, share2 = 0.5) {
    let h = i * 374761393 + j * 668265263 | 0;
    h = Math.imul(h ^ h >>> 13, 1274126177);
    const n = ((h ^ h >>> 16) >>> 0) / 4294967296;
    if (n > share2) return null;
    const t = n / share2;
    return t < 0.12 ? "#b9cdf0" : t < 0.45 ? "#ffd890" : t < 0.8 ? "#f5b866" : "#e89a52";
  }
  function lightCopy(m) {
    const c = m.clone();
    if (windows.includes(m)) windows.push(c);
    if (lit.includes(m)) lit.push(c);
    return c;
  }
  function nightfall(k) {
    for (const m of windows) m.emissiveIntensity = (m.userData.glow ?? 1) * k;
    for (const m of lit) {
      m.visible = k > 0.02;
      m.opacity = m.userData.full * k;
    }
    const shop = material(6066088);
    shop.emissive ??= new T.Color();
    shop.emissive.setHex(16758880).multiplyScalar(0.75 * k);
  }

  // src/art/buildings.js
  var white = 16777215;
  var navy = 2112338;
  var pane = 6066088;
  var frame = 2831936;
  var sill = 15262420;
  var leaf = 5221966;
  var walls = [
    16752511,
    10474738,
    16766087,
    12035826,
    9428163,
    16230589,
    16247506,
    10150112,
    16754533
  ];
  var trims = [14240570, 3108804, 2068351, 14716972, 8081360];
  var bay = 3.2;
  var panes = {
    home: [28, 26, 72, 70],
    glass: [3, 12, 122, 112],
    brick: [30, 26, 66, 70],
    band: [0, 28, 128, 68],
    arch: [34, 22, 60, 84]
  };
  function lights(m, name) {
    const [a, b, w, h] = panes[name], glass3 = name === "glass";
    m.userData.glow = glass3 ? 0.75 : 1.1;
    return nightWindows(m, (c, s) => {
      const k = s / 128;
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          const lamp3 = roomLight(i + (glass3 ? 0 : 3 * j), j, glass3 ? 0.42 : 0.55);
          if (!lamp3) continue;
          c.fillStyle = glass3 ? "#f2e4c4" : lamp3;
          if (glass3) c.globalAlpha = 0.55 + 0.45 * ((i + j) % 3 === 0);
          c.fillRect((i * 128 + a) * k, (j * 128 + b) * k, w * k, h * k);
          c.globalAlpha = 1;
        }
    });
  }
  function skinOf(glass3) {
    const m = surface(glass3 ? "glass-wall" : "home-wall", 512, 512, (c, w) => {
      const s = w / 4;
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, w);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * s, y = j * s, n = (i * 5 + j * 3) % 7;
          const sky3 = c.createLinearGradient(x, y, x + s, y + s);
          sky3.addColorStop(0, n % 3 ? "#4d86a8" : "#7fb4cc");
          sky3.addColorStop(1, n % 2 ? "#24485f" : "#2f5c77");
          c.fillStyle = sky3;
          if (glass3) {
            const blue2 = c.createLinearGradient(x, y, x + s * 0.6, y + s);
            blue2.addColorStop(0, n % 3 ? "#8fcaf0" : "#a9dbf7");
            blue2.addColorStop(0.55, "#4f9ad0");
            blue2.addColorStop(1, n % 2 ? "#2f6fa6" : "#3a7db4");
            c.fillStyle = blue2;
            c.fillRect(x + 3, y + 12, s - 6, s - 16);
            c.fillStyle = "#ffffff40";
            c.beginPath();
            c.moveTo(x + 3, y + s * 0.55);
            c.lineTo(x + s * 0.45, y + 12);
            c.lineTo(x + s * 0.62, y + 12);
            c.lineTo(x + 3, y + s * 0.8);
            c.fill();
            c.fillStyle = "#ffffffaa";
            c.fillRect(x + s / 2 - 1, y + 12, 3, s - 16);
            continue;
          }
          c.fillRect(x + 28, y + 26, s - 56, s - 58);
          if (n % 3 === 1) {
            c.fillStyle = "#fff3d6cc";
            c.fillRect(x + 30, y + 28, 17, s - 62);
            c.fillRect(x + s - 47, y + 28, 17, s - 62);
          }
          c.fillStyle = "#f4f8f8";
          c.fillRect(x + s / 2 - 2, y + 26, 4, s - 58);
          c.fillRect(x + 24, y + s - 34, s - 48, 7);
          c.fillStyle = "#00000024";
          c.fillRect(x + 24, y + s - 27, s - 48, 6);
          c.fillRect(x, y + s - 4, s, 4);
        }
    });
    if (!m.vertexColors) {
      m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
      m.vertexColors = true;
      m.roughness = glass3 ? 0.45 : 0.85;
      lights(m, glass3 ? "glass" : "home");
    }
    return m;
  }
  var pictures = {
    brick(c, w, s) {
      c.fillStyle = "#0000001c";
      for (let r = 0; r < 64; r++) {
        c.fillRect(0, r * 8, w, 1.6);
        for (let i = 0; i < 26; i++) c.fillRect(i * 20 + r % 2 * 10, r * 8, 1.6, 8);
      }
      cells(c, s, (x, y, n) => {
        c.fillStyle = "#f7f1e4";
        c.fillRect(x + 24, y + 20, s - 48, s - 44);
        c.fillStyle = n % 3 ? "#33556a" : "#58839a";
        for (const u of [0, 1])
          for (const v of [0, 1]) c.fillRect(x + 30 + u * 35, y + 26 + v * 37, 31, 33);
      });
    },
    band(c, w, s) {
      for (let j = 0; j < 4; j++) {
        const sky3 = c.createLinearGradient(0, j * s + 30, 0, j * s + 100);
        sky3.addColorStop(0, "#6fa9c4");
        sky3.addColorStop(1, "#274c63");
        c.fillStyle = sky3;
        c.fillRect(0, j * s + 28, w, 68);
        c.fillStyle = "#eef3f4";
        for (let i = 0; i < 8; i++) c.fillRect(i * s / 2 - 2, j * s + 28, 4, 68);
        c.fillStyle = "#00000022";
        c.fillRect(0, j * s + 96, w, 6);
      }
    },
    arch(c, w, s) {
      cells(c, s, (x, y, n) => {
        const hole = (inset, color) => {
          c.fillStyle = color;
          c.beginPath();
          c.arc(x + s / 2, y + 46, s / 2 - 34 - inset, Math.PI, 0);
          c.lineTo(x + s - 34 - inset, y + s - 22 - inset);
          c.lineTo(x + 34 + inset, y + s - 22 - inset);
          c.fill();
        };
        hole(-7, "#fffaf0");
        hole(0, n % 3 ? "#3d6277" : "#6c98ab");
        c.fillStyle = "#fffaf0";
        c.fillRect(x + s / 2 - 2, y + 18, 4, s - 42);
        c.fillRect(x + 34, y + 64, s - 68, 4);
        c.fillStyle = "#0000001f";
        c.fillRect(x, y + s - 8, s, 5);
      });
    }
  };
  function cells(c, s, draw3) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) draw3(i * s, j * s, (i * 5 + j * 3) % 7);
  }
  function wallOf(name) {
    if (!pictures[name]) return skinOf(name === "glass" ? 1 : 0);
    const m = surface(name + "-wall", 512, 512, (c, w) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, w);
      pictures[name](c, w, w / 4);
    });
    if (!m.vertexColors) {
      m.map.wrapS = m.map.wrapT = T.RepeatWrapping;
      m.vertexColors = true;
      m.roughness = 0.85;
      lights(m, name);
    }
    return m;
  }
  function skin(p, c, glass3, x, y, z, w, h, d, floors) {
    const g2 = new T.BoxGeometry(w, h, d), uv = g2.attributes.uv;
    for (let i = 0; i < 24; i++) {
      const face2 = i >> 2;
      if (face2 === 2 || face2 === 3) uv.setXY(i, 4e-3, 0.012);
      else uv.setXY(i, uv.getX(i) * Math.round((face2 < 2 ? d : w) / bay) / 4, uv.getY(i) * floors / 4);
    }
    const m = shape(p, g2, typeof glass3 === "string" ? wallOf(glass3) : skinOf(glass3), x, y, z, 1, 1, 1);
    m.userData.tint = new T.Color(c);
  }
  function shops(p, x, z, w, d, n, trim2) {
    const count = Math.max(2, Math.round(w / 4)), step = w / count;
    for (const s of [-1, 1]) {
      const face2 = z + s * d / 2;
      for (let i = 0; i < count; i++) {
        const u = x + (i + 0.5) * step - w / 2;
        if (i === n % count) {
          box(p, wood, u, 1.12, face2 + s * 0.05, 1.3, 2.24, 0.16);
          box(p, pane, u, 1.12, face2 + s * 0.12, 0.9, 1.9, 0.08);
        } else box(p, pane, u, 1.65, face2 + s * 0.05, step - 0.7, 2.3, 0.12);
      }
      box(p, trim2, x, 3.65, face2 + s * 0.08, w - 0.4, 0.8, 0.2);
      box(p, n % 2 ? white : trim2, x, 3.05, face2 + s * 0.7, w - 1, 0.1, 1.5).rotation.x = s * 0.24;
    }
  }
  function rooftop(p, x, z, w, d, h, n) {
    box(p, white, x, h + 0.12, z, w + 0.5, 0.5, d + 0.5);
    box(p, n % 3 ? 10134700 : 8833386, x, h + 0.34, z, w - 0.5, 0.16, d - 0.5);
    box(p, 15327954, x - w * 0.24, h + 1.6, z - d * 0.2, 3.4, 2.6, 3);
    if (n % 2)
      for (const s of [0, 1]) cyl(p, 2830648, x + w * 0.22 + s * 2, h + 1.2, z - d * 0.22, 0.8, 1.7);
    else
      for (const s of [0, 1, 2])
        box(p, 2376814, x + w * 0.12 + s * 1.9, h + 0.95, z + d * 0.12, 1.6, 0.08, 2.6).rotation.x = 0.4;
    if (n % 3 === 0)
      for (const s of [-1, 1]) box(p, leaf, x + s * w * 0.32, h + 0.8, z + d * 0.33, 3, 0.8, 1.2);
  }
  function building(p, [x, z, w, d, floors, colour = 0, glass3 = 0], { n = 0, level: level4 = 0, open } = {}) {
    const c = walls[colour % walls.length], h = heightOf(floors), trim2 = trims[(n + colour) % trims.length];
    if (level4 === 2) {
      skin(p, c, glass3, x, h / 2, z, w, h, d, floors);
      box(p, white, x, h + 0.2, z, w + 0.5, 0.6, d + 0.5);
      return;
    }
    if (level4 === 1) {
      box(p, navy, x, shopFloor / 2, z, w - 0.1, shopFloor, d - 0.1);
      box(p, pane, x, 1.65, z, w - 1.4, 2.3, d + 0.1);
      box(p, trim2, x, 3.65, z, w - 0.4, 0.8, d + 0.2);
      skin(p, c, glass3, x, (h + shopFloor) / 2, z, w, h - shopFloor, d, floors - 1);
      return rooftop(p, x, z, w, d, h, n);
    }
    shadow(p, x + 1, z + 0.6, w * 1.4, d * 1.45);
    box(p, navy, x, shopFloor / 2, z, w - 0.1, shopFloor, d - 0.1);
    shops(p, x, z, w, d, n, trim2);
    const upper = floors - 1, rise = h - shopFloor;
    if (glass3 && upper > 6) {
      const set = Math.round(upper * 0.28), part = rise * (upper - set) / upper;
      skin(p, c, 1, x, shopFloor + part / 2, z, w, part, d, upper - set);
      box(p, white, x, shopFloor + part + 0.15, z, w + 0.4, 0.4, d + 0.4);
      w *= 0.8;
      d *= 0.8;
      skin(p, c, 1, x, h - (rise - part) / 2, z, w, rise - part, d, set);
      cyl(p, steel, x, h + 4, z, 0.12, 8);
    } else skin(p, c, glass3, x, shopFloor + rise / 2, z, w, rise, d, upper);
    box(p, white, x, shopFloor + 0.05, z, w + 0.3, 0.3, d + 0.3);
    if (!glass3 && floors > 3)
      for (const s of [-1, 1])
        for (let f = 1; f < floors; f++)
          for (const u of f % 2 ? [-0.31, 0.31] : [0]) {
            const at = shopFloor + (f - 1) * 3.2 + 0.1, face2 = z + s * d / 2;
            box(p, white, x + u * w, at, face2 + s * 0.6, 3, 0.16, 1.2);
            box(p, trim2, x + u * w, at + 0.55, face2 + s * 1.17, 3, 0.95, 0.08);
          }
    if (!open) rooftop(p, x, z, w, d, h, n);
    else box(p, white, x, h - 0.27, z, w + 0.6, 0.42, d + 0.6);
  }
  var tones = {
    home: walls,
    arch: [16180160, 16765094, 16368591, 13229300, 14216395, 16769690],
    brick: [14252122, 12870474, 14721135, 11891548, 15319962],
    band: [16052714, 13623530, 15980984, 14018258, 15127780],
    glass: [10934517, 11721983, 12372213, 10014192, 13165301]
  };
  var units = {};
  function unit(name, make) {
    if (units[name]) return units[name];
    let g2 = make();
    if (g2.index) g2 = g2.toNonIndexed();
    g2.computeVertexNormals();
    g2.setIndex([...Array(g2.attributes.position.count).keys()]);
    return units[name] = g2;
  }
  var post = (p, c, x, y, z, r, h, top = 1) => shape(
    p,
    unit("post" + top, () => new T.CylinderGeometry(top, 1, 1, 8)),
    c,
    x,
    y,
    z,
    r,
    h,
    r
  );
  var gem = (p, c, x, y, z, a, b, d = a) => shape(
    p,
    unit("gem", () => new T.IcosahedronGeometry(1, 0)),
    c,
    x,
    y,
    z,
    a,
    b,
    d
  );
  var prism = () => {
    const s = new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]);
    return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2);
  };
  var slope = () => new T.CylinderGeometry(0.76, 1, 1, 4).rotateY(Math.PI / 4).scale(Math.SQRT1_2, 1, Math.SQRT1_2);
  var vault = () => new T.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  var half = () => new T.SphereGeometry(1, 12, 5, 0, 2 * Math.PI, 0, Math.PI / 2);
  var slate = 7307148;
  var tile = 13063996;
  var deck = 13208146;
  function parapet(p, w, d, h, floor2 = 12173250) {
    for (const s of [-1, 1]) {
      box(p, white, 0, h + 0.35, s * (d / 2 - 0.15), w, 0.8, 0.3);
      box(p, white, s * (w / 2 - 0.15), h + 0.35, 0, 0.3, 0.8, d);
    }
    box(p, floor2, 0, h + 0.06, 0, w - 0.3, 0.14, d - 0.3);
  }
  function tank(p, x, h, z) {
    post(p, 2830648, x, h + 1.1, z, 0.85, 1.8);
    post(p, 2830648, x, h + 2.1, z, 0.4, 0.25);
  }
  var hut = (p, x, h, z) => {
    box(p, 15722454, x, h + 1.35, z, 3, 2.6, 2.8);
    box(p, slate, x, h + 2.72, z, 3.3, 0.16, 3.1);
  };
  var roofs = {
    gable(p, w, d, h) {
      shape(p, unit("prism", prism), tile, 0, h, 0, w, 3.1, d + 1.2).rotation.y = 0;
      box(p, 11891548, w * 0.28, h + 2.4, -d * 0.18, 0.9, 2.2, 0.9);
    },
    tank(p, w, d, h) {
      parapet(p, w, d, h);
      hut(p, -w * 0.22, h, -d * 0.2);
      tank(p, w * 0.12, h, -d * 0.24);
      tank(p, w * 0.32, h, -d * 0.24);
      for (const s of [0, 1]) box(p, 9071178, -w * 0.3 + s * w * 0.6, h + 0.95, d * 0.2, 0.09, 1.7, 0.09);
      for (let i = 0; i < 4; i++)
        box(
          p,
          [15685697, 16777215, 4165584, 16762173][i],
          (i - 1.5) * w * 0.13,
          h + 1.35,
          d * 0.2,
          w * 0.1,
          0.8,
          0.05
        );
    },
    solar(p, w, d, h) {
      parapet(p, w, d, h);
      hut(p, w * 0.24, h, -d * 0.2);
      for (let i = 0; i < 4; i++)
        box(p, 2376814, (i - 1.5) * w * 0.21, h + 0.8, d * 0.18, w * 0.18, 0.09, 3.2).rotation.x = 0.4;
      box(p, 14146524, -w * 0.22, h + 0.7, -d * 0.22, 1.8, 1.1, 1.4);
    },
    garden(p, w, d, h) {
      parapet(p, w, d, h, 8177235);
      hut(p, -w * 0.24, h, -d * 0.2);
      box(p, deck, w * 0.16, h + 0.16, d * 0.1, w * 0.5, 0.1, d * 0.45);
      for (let i = 0; i < 5; i++)
        gem(p, i % 2 ? leaf : 8831562, (i - 2) * w * 0.2, h + 0.7, d * 0.36, 0.9, 0.75);
      gem(p, 4169036, w * 0.34, h + 1.6, -d * 0.28, 1.2, 1.5);
    },
    cupola(p, w, d, h) {
      parapet(p, w, d, h);
      post(p, 16774108, 0, h + 1.9, d * 0.16, 2.9, 3.6);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.39;
        box(p, pane, Math.sin(a) * 2.72, h + 2, d * 0.16 + Math.cos(a) * 2.72, 1.2, 2.2, 0.12).rotation.y = a;
      }
      shape(p, unit("half", half), 2068351, 0, h + 3.7, d * 0.16, 3.1, 2.7, 3.1);
      post(p, 16037690, 0, h + 7, d * 0.16, 0.12, 1.6);
    },
    steps(p, w, d, h) {
      parapet(p, w, d, h);
      hut(p, 0, h, -d * 0.2);
      for (const s of [-1, 1]) gem(p, leaf, s * w * 0.32, h + 0.8, d * 0.3, 1.2, 0.8);
      post(p, 15685697, -w * 0.18, h + 2.3, d * 0.16, 1.7, 0.6, 0.1);
      box(p, 9071178, -w * 0.18, h + 1.1, d * 0.16, 0.1, 2.2, 0.1);
    },
    mansard(p, w, d, h) {
      shape(p, unit("slope", slope), slate, 0, h + 1.5, 0, w * 1.02, 3, d * 1.03);
      box(p, 9214629, 0, h + 3.04, 0, w * 0.72, 0.1, d * 0.72);
      for (const s of [-1, 1])
        for (const u of [-0.28, 0, 0.28]) {
          box(p, white, u * w, h + 1.3, s * d * 0.44, 1.7, 2, 1.5);
          box(p, pane, u * w, h + 1.35, s * (d * 0.44 + 0.76), 1.1, 1.4, 0.08);
        }
      for (const s of [-1, 1]) box(p, 11891548, s * w * 0.3, h + 3.6, 0, 1, 1.9, 1.4);
    },
    vault(p, w, d, h) {
      const g2 = shape(p, unit("vault", vault), 3519388, 0, h, 0, w, 7.4, d + 0.8);
      g2.scale.set(w + 0.6, 6.2, d + 0.8);
      for (const u of [-0.3, 0, 0.3]) box(p, 13497322, u * w, h + 2.6, 0, 1.2, 1.1, d * 0.72);
    },
    deck(p, w, d, h) {
      parapet(p, w, d, h, deck);
      hut(p, -w * 0.32, h, -d * 0.22);
      for (const u of [-0.05, 0.16, 0.36]) {
        box(p, 2112338, u * w, h + 1.2, d * 0.14, 0.09, 2.3, 0.09);
        post(
          p,
          [15685697, 16757291, 569243][Math.round(u * 5 + 0.3) % 3],
          u * w,
          h + 2.4,
          d * 0.14,
          1.5,
          0.5,
          0.08
        );
        box(p, white, u * w, h + 0.8, d * 0.14, 1, 0.08, 1);
      }
      for (const u of [0, 0.3]) gem(p, leaf, u * w, h + 0.8, -d * 0.32, 1.1, 0.8);
    },
    dome(p, w, d, h) {
      parapet(p, w, d, h);
      post(p, 16774108, 0, h + 1.2, 0, 4.4, 2.2);
      shape(p, unit("half", half), 3116996, 0, h + 2.3, 0, 4.5, 3.9, 4.5);
      post(p, 16037690, 0, h + 6.9, 0, 0.16, 1.8);
      for (const s of [-1, 1]) gem(p, leaf, s * w * 0.38, h + 0.8, d * 0.24, 1, 0.8);
    },
    mast(p, w, d, h) {
      parapet(p, w, d, h);
      box(p, 14146524, 0, h + 1.4, 0, w * 0.42, 2.6, d * 0.4);
      post(p, white, 0, h + 7, 0, 0.22, 9, 0.4);
      for (const s of [-1, 1]) box(p, 10134700, s * w * 0.32, h + 0.9, d * 0.2, 2.4, 1.4, 2.4);
    }
  };
  var plaster = 15129800;
  function glaze(p, x, y, z, w, h, turn = 0) {
    const g2 = group(p, x, y, z);
    g2.rotation.y = turn;
    box(g2, frame, 0, 0, 0, w + 0.12, h + 0.12, 0.1);
    box(g2, pane, 0, 0, 0.02, w, h, 0.08);
    if (w > 0.8) box(g2, frame, 0, 0, 0.07, 0.05, h, 0.03);
    if (h > 1.7) box(g2, frame, 0, h * 0.25, 0.07, w, 0.05, 0.03);
    box(g2, sill, 0, -h / 2 - 0.09, 0.08, w + 0.25, 0.07, 0.2);
  }
  function rear(p, w, d, n, trim2) {
    const count = Math.round(w / 3);
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * (w / count), z = -d / 2;
      if (i === (n + 1) % count) {
        box(p, trim2, u, 1.1, z, 1.05, 2.2, 0.14);
        box(p, white, u, 2.5, z - 0.4, 1.7, 0.12, 0.9);
        continue;
      }
      glaze(p, u, 1.9, z - 0.02, 1.2, 1.3, Math.PI);
      if (i % 2) gem(p, leaf, u, 1.1, z - 0.2, 0.6, 0.28, 0.25);
    }
    box(p, 13616302, 0, 0.25, 0, w - 0.02, 0.5, d + 0.02);
  }
  var fronts = {
    shop(p, w, d, n, trim2) {
      const count = Math.max(2, Math.round(w / 4)), step = w / count, face2 = d / 2;
      box(p, plaster, 0, shopFloor / 2, -0.3, w - 0.06, shopFloor, d - 0.6);
      box(p, navy, 0, shopFloor / 2, face2 - 0.3, w - 0.04, shopFloor, 0.54);
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) * step - w / 2;
        if (i === n % count) {
          box(p, wood, u, 1.12, face2, 1.4, 2.24, 0.16);
          box(p, pane, u, 1.25, face2 + 0.07, 0.95, 1.5, 0.08);
          box(p, 14267484, u + 0.38, 1.05, face2 + 0.13, 0.04, 0.3, 0.04);
          continue;
        }
        glaze(p, u, 1.75, face2, step - 0.6, 2.3);
        box(p, 9077106, u, 0.3, face2 + 0.02, step - 0.4, 0.6, 0.14);
      }
      box(p, trim2, 0, 3.72, face2 + 0.05, w - 0.3, 0.85, 0.24);
      for (let i = 0; i < Math.round(w / 1.5); i++) {
        const m = Math.round(w / 1.5), a = (w - 0.8) / m;
        box(p, i % 2 ? white : trim2, (i - (m - 1) / 2) * a, 3.02, face2 + 0.75, a, 0.1, 1.6).rotation.x = 0.24;
      }
    },
    arcade(p, w, d, n, trim2) {
      const count = Math.round(w / 3);
      box(p, plaster, 0, shopFloor / 2, -1.2, w - 0.06, shopFloor, d - 2.5);
      box(p, navy, 0, shopFloor / 2, d / 2 - 2.5, w - 0.08, shopFloor, 0.4);
      for (let i = 0; i < count; i++) {
        const u = (i - (count - 1) / 2) * (w / count);
        if (i === n % count) box(p, wood, u, 1.2, d / 2 - 2.2, 1.3, 2.4, 0.14);
        else glaze(p, u, 1.6, d / 2 - 2.2, 1.9, 2.5);
      }
      for (let i = 0; i <= count; i++) {
        const x = (i / count - 0.5) * (w - 0.6);
        box(p, 16774108, x, shopFloor / 2, d / 2 - 0.3, 0.45, shopFloor, 0.45);
        box(p, 14208440, x, 0.25, d / 2 - 0.3, 0.62, 0.5, 0.62);
        box(p, 16775402, x, shopFloor - 0.88, d / 2 - 0.3, 0.6, 0.16, 0.6);
      }
      box(p, 16774108, 0, shopFloor - 0.4, d / 2 - 0.3, w, 0.8, 0.6);
      box(p, trim2, 0, shopFloor - 0.4, d / 2 + 0.03, w * 0.6, 0.55, 0.1);
    },
    home(p, w, d, n, trim2) {
      const count = Math.round(w / 3);
      box(p, plaster, 0, shopFloor / 2, 0, w - 0.04, shopFloor, d - 0.04);
      for (let i = 0; i < count; i++) {
        const u = (i - (count - 1) / 2) * (w / count);
        if (i === n % count) {
          box(p, trim2, u, 1.75, d / 2, 1.1, 2.2, 0.14);
          box(p, 12169892, u, 0.32, d / 2 + 0.5, 1.8, 0.64, 1.1);
          box(p, white, u, 3.05, d / 2 + 0.4, 2, 0.14, 1);
        } else {
          glaze(p, u, 2.1, d / 2, 1.35, 1.55);
          box(p, 9067068, u, 1.12, d / 2 + 0.22, 1.5, 0.22, 0.3);
          box(p, leaf, u, 1.28, d / 2 + 0.22, 1.4, 0.16, 0.26);
        }
      }
    },
    hall(p, w, d, n, trim2) {
      const count = Math.round(w / 3.4);
      box(p, 15985368, 0, shopFloor / 2, 0, w, shopFloor, d);
      for (const s of [-1, 1])
        for (let i = 0; i < count; i++)
          glaze(p, (i - (count - 1) / 2) * (w / count), 1.9, s * d / 2, 2.2, 3, s < 0 ? Math.PI : 0);
      box(p, trim2, 0, 3.95, d / 2 + 0.9, w * 0.5, 0.3, 2);
      for (const s of [-1, 1]) post(p, 16774108, s * w * 0.22, 1.9, d / 2 + 1.6, 0.2, 3.8);
    }
  };
  function drawKind(p, name, level4 = 0) {
    const { w, d, floors, wall, base: base2, roof: roof2, balcony } = kinds[name], n = Object.keys(kinds).indexOf(name), h = heightOf(floors), trim2 = trims[n % trims.length], rise = h - shopFloor;
    if (level4 === 2) {
      skin(p, 16777215, wall, 0, h / 2, 0, w, h, d, floors);
      box(p, roof2 === "gable" ? tile : roof2 === "garden" ? 8177235 : 13882315, 0, h + 0.3, 0, w, 0.7, d);
      return;
    }
    if (level4) {
      box(p, plaster, 0, shopFloor / 2, 0, w - 0.05, shopFloor, d - 0.05);
      if (base2 !== "home") box(p, navy, 0, shopFloor / 2, d / 2 - 0.2, w - 0.04, shopFloor, 0.44);
      box(p, pane, 0, 1.8, 0, w - 1.6, 1.9, d + 0.1);
      box(p, base2 === "arcade" ? 16774108 : trim2, 0, 3.7, d / 2, w - 0.3, 0.8, 0.3);
      if (base2 === "shop") box(p, trim2, 0, 3, d / 2 + 0.75, w - 0.8, 0.1, 1.6).rotation.x = 0.24;
    } else {
      fronts[base2](p, w, d, n, trim2);
      if (base2 !== "hall") rear(p, w, d, n, trim2);
      for (const s of [-1, 1])
        for (const t of [-0.22, 0.18]) {
          glaze(p, s * w / 2, 2.1, t * d, 1.25, 1.45, s * Math.PI / 2);
        }
      box(p, 16051420, 0, shopFloor + 0.02, 0, w + 0.24, 0.2, d + 0.24);
      box(p, 14208440, 0, shopFloor - 0.12, 0, w + 0.12, 0.1, d + 0.12);
    }
    const upper = floors - 1, set = wall === "glass" ? Math.round(upper * 0.3) : roof2 === "steps" ? 2 : 0, low3 = rise * (upper - set) / upper, k = wall === "glass" ? 0.8 : 1, back = roof2 === "steps" ? 3.4 : 0;
    skin(p, 16777215, wall, 0, shopFloor + low3 / 2, 0, w, low3, d, upper - set);
    if (set) {
      skin(p, 16777215, wall, 0, h - (rise - low3) / 2, -back / 2, w * k, rise - low3, d * k - back, set);
      parapet(p, w, d, shopFloor + low3, back ? 8177235 : 12173250);
      if (back)
        for (const s of [-1, 0, 1])
          gem(p, leaf, s * w * 0.3, shopFloor + low3 + 0.8, d / 2 - 1.3, 1.1, 0.7);
    }
    box(p, white, 0, shopFloor + 0.05, 0, w, 0.3, d + 0.3);
    roofs[roof2](p, w * k, d * k - back, h);
    if (level4 || !balcony) return;
    for (let f = 1; f < floors; f++)
      for (const u of balcony > 1 ? w > 13 ? [-0.32, 0, 0.32] : [-0.25, 0.25] : [f % 2 ? -0.2 : 0.2]) {
        const at = shopFloor + (f - 1) * 3.2 + 0.1, z = d / 2;
        box(p, white, u * w, at, z + 0.6, 2.9, 0.16, 1.25);
        box(p, trim2, u * w, at + 0.55, z + 1.2, 2.9, 0.95, 0.07);
        if ((f + Math.round(u * 9)) % 3 === 0) gem(p, leaf, u * w + 0.9, at + 0.5, z + 0.75, 0.45, 0.5);
      }
  }
  var greens = [4169036, 7125573, 3050327, 8831562];
  function farTree(p) {
    shape(
      p,
      unit("gem1", () => new T.IcosahedronGeometry(1, 1)),
      16777215,
      0,
      5.3,
      0,
      2.15,
      2.4,
      2.15
    );
    box(p, 11569756, 0, 1.6, 0, 0.36, 3.2, 0.36);
  }
  var crown;
  var trunk;
  function realTree(p, x, z, n = 0, size2 = 1) {
    if (!crown) {
      crown = new T.IcosahedronGeometry(1, 1);
      crown.setIndex(Array.from({ length: crown.attributes.position.count }, (_, i) => i));
      trunk = new T.CylinderGeometry(0.55, 1, 1, 7);
    }
    const k = Math.abs(Math.round(n)), g2 = group(p, x, 0, z), h = (3.2 + k % 4 * 0.35) * size2, r = (1.8 + k % 3 * 0.2) * size2, c = greens[k % 4], light = new T.Color(c).lerp(new T.Color(14217354), 0.35).getHex();
    g2.rotation.y = k;
    shape(g2, trunk, 7227950, 0, h * 0.42, 0, 0.17 * size2, h * 0.84, 0.17 * size2);
    for (const s of [-1, 1])
      shape(
        g2,
        trunk,
        7227950,
        s * 0.32 * size2,
        h * 0.9,
        0,
        0.09 * size2,
        h * 0.45,
        0.09 * size2
      ).rotation.z = -s * 0.5;
    shape(g2, crown, c, 0, h + r * 0.45, 0, r, r * 0.95, r);
    shape(g2, crown, c, r * 0.62, h + r * 0.1, -r * 0.2, r * 0.68, r * 0.6, r * 0.68);
    shape(g2, crown, c, -r * 0.55, h + r * 0.2, r * 0.3, r * 0.66, r * 0.62, r * 0.66);
    shape(g2, crown, light, r * 0.1, h + r * 1, r * 0.25, r * 0.6, r * 0.5, r * 0.6);
    shape(g2, crown, light, -r * 0.3, h + r * 0.55, -r * 0.55, r * 0.5, r * 0.45, r * 0.5);
  }

  // src/art/pool.js
  var white2 = new T.Color(16777215);
  var same = new T.Matrix4();
  var full = new T.Matrix4();
  var clones = /* @__PURE__ */ new Map();
  function shared(m, cache2) {
    if (!cache2.has(m)) cache2.set(m, lightCopy(m));
    return cache2.get(m);
  }
  function pool(world, root, max, { shadows = false, tinted = false, cache: cache2 = clones } = {}) {
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert(), parts = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      const mesh = new T.InstancedMesh(o.geometry, shared(o.material, cache2), max);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0, white2);
      mesh.count = 0;
      mesh.visible = mesh.frustumCulled = false;
      mesh.castShadow = shadows && o.castShadow;
      mesh.receiveShadow = o.receiveShadow;
      mesh.userData.own = o.userData.baked;
      mesh.matrixAutoUpdate = false;
      const at = inverse.clone().multiply(o.matrixWorld), m = o.material;
      parts.push({ mesh, at: at.equals(same) ? null : at, tint: tinted || m.map && !m.transparent });
      world.add(mesh);
    });
    let n = 0;
    return {
      add(matrix2, color = white2) {
        if (n >= max) return;
        for (const { mesh, at, tint: tint3 } of parts) {
          mesh.setMatrixAt(n, at ? full.multiplyMatrices(matrix2, at) : matrix2);
          mesh.setColorAt(n, tint3 ? color : white2);
        }
        n++;
      },
      // Show what was added since the last flush.
      flush() {
        for (const { mesh } of parts) {
          if (!n && !mesh.count) continue;
          mesh.count = n;
          mesh.visible = n > 0;
          mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = n > 0;
        }
        n = 0;
      },
      shadows(on) {
        for (const { mesh } of parts) mesh.castShadow = on && !mesh.material.transparent;
      }
    };
  }

  // src/art/vehicles.js
  function shell(parent, paint3, rings2) {
    const positions = [], indices = [];
    const arcs = 4, count = 4 * (arcs + 1);
    for (const [y, rear2, front, width2, r] of rings2) {
      const start = positions.length / 3;
      for (let q = 0; q < 4; q++) {
        const x = q === 0 || q === 3 ? front - r : rear2 + r;
        const z = q < 2 ? width2 - r : r - width2;
        for (let j = 0; j <= arcs; j++) {
          const a = (q + j / arcs) * Math.PI / 2;
          positions.push(x + r * Math.cos(a), y, z + r * Math.sin(a));
        }
      }
      if (start)
        for (let i = 0; i < count; i++) {
          const a = start + i, b = start + (i + 1) % count;
          indices.push(a - count, a, b, a - count, b, b - count);
        }
    }
    for (const base2 of [0, (rings2.length - 1) * count]) {
      const [y, left, right] = rings2[base2 ? rings2.length - 1 : 0];
      const middle = positions.length / 3;
      positions.push((left + right) / 2, y, 0);
      for (let i = 0; i < count; i++) {
        const a = base2 + i, b = base2 + (i + 1) % count;
        if (base2) indices.push(middle, b, a);
        else indices.push(middle, a, b);
      }
    }
    const g2 = new T.BufferGeometry();
    g2.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g2.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
    g2.setIndex(indices);
    g2.computeVertexNormals();
    shape(parent, g2, paint3, 0, 0, 0, 1, 1, 1);
  }
  function limb(p, c, a, b, r) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const m = cyl(p, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, d.length());
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return m;
  }
  var plate = 16052710;
  var chrome = 13226966;
  var rubber = 1120547;
  var trim = 1651520;
  var glass = 3231845;
  var paints = [16231465, 12141105, 2390390, 3697814, 15592931, 2639705, 10042933, 3766715];
  var wheels = /* @__PURE__ */ new Map();
  function axle(radius, width2) {
    const key2 = radius + ":" + width2;
    if (wheels.has(key2)) return wheels.get(key2);
    const unit3 = new T.Group();
    const tire = new T.LatheGeometry(
      [
        [0.1, -0.3],
        [0.84, -0.3],
        [0.97, -0.23],
        [1, -0.13],
        [1, 0.13],
        [0.97, 0.23],
        [0.84, 0.3],
        [0.1, 0.3]
      ].map(([r, h]) => new T.Vector2(r, h)),
      20
    );
    const disc = new T.CylinderGeometry(1, 1, 1, 20);
    for (const side of [-1, 1]) {
      const at = width2 - radius * 0.11;
      shape(unit3, tire, rubber, 0, 0, side * at, radius, radius, radius).rotation.x = Math.PI / 2;
      for (const [r, z, c] of [
        [0.64, 0.304, steel],
        [0.51, 0.335, trim],
        [0.21, 0.38, 13950688]
      ]) {
        shape(
          unit3,
          disc,
          c,
          0,
          0,
          side * (at + z * radius),
          r * radius,
          0.038 * radius,
          r * radius
        ).rotation.x = Math.PI / 2;
      }
      for (let k = 0; k < 3; k++) {
        box(
          unit3,
          12438480,
          0,
          0,
          side * (at + 0.36 * radius),
          radius * 1.07,
          radius * 0.118,
          radius * 0.036
        ).rotation.z = k * Math.PI / 3;
      }
    }
    bake(unit3);
    wheels.set(key2, unit3);
    return unit3;
  }
  function car(body2, paint3, taxi) {
    shell(body2, paint3, [
      [0.28, -1.9, 1.89, 0.75, 0.29],
      [0.34, -2.02, 2.02, 0.863, 0.32],
      [0.5, -2.083, 2.076, 0.897, 0.35],
      [0.67, -2.08, 2.04, 0.902, 0.33],
      [0.81, -2.04, 1.93, 0.888, 0.33],
      [0.89, -1.96, 1.68, 0.857, 0.36],
      [0.966, -1.76, 1.18, 0.808, 0.34],
      [0.985, -1.56, 1.05, 0.775, 0.29]
    ]);
    shell(body2, glass, [
      [0.899, -1.67, 1.22, 0.849, 0.31],
      [1.016, -1.565, 1.085, 0.818, 0.32],
      [1.315, -1.196, 0.704, 0.731, 0.28],
      [1.436, -1.016, 0.494, 0.659, 0.27]
    ]);
    shell(body2, paint3, [
      [1.353, -1.16, 0.64, 0.725, 0.28],
      [1.434, -1.054, 0.505, 0.679, 0.26],
      [1.49, -0.882, 0.312, 0.58, 0.25],
      [1.521, -0.666, 0.141, 0.414, 0.21]
    ]);
    for (const side of [-1, 1]) {
      for (const [x, angle, thick] of [
        [-1.155, -0.82, 0.13],
        [-0.235, -0.12, 0.088],
        [0.725, 0.85, 0.063]
      ]) {
        const pillar = box(
          body2,
          x === -0.235 ? rubber : paint3,
          x,
          1.157,
          side * 0.781,
          thick,
          0.51 / Math.cos(angle),
          0.052
        );
        pillar.rotation.set(-side * 0.292, 0, angle);
      }
      box(body2, paint3, 0.74, 1.02, side * 0.97, 0.1, 0.1, 0.16);
      box(body2, glass, 0.69, 1.02, side * 0.97, 0.01, 0.08, 0.13);
      for (const x of [-0.235, 0.72]) box(body2, rubber, x, 0.62, side * 0.9, 0.012, 0.52, 0.012);
      for (const x of [-0.94, 0.042]) oval(body2, trim, x, 0.807, side * 0.886, 0.105, 0.025, 0.018);
      const head = box(body2, chrome, 1.99, 0.7, side * 0.6, 0.04, 0.11, 0.34);
      head.rotation.y = -side * 0.34;
      box(body2, bulb, 2, 0.7, side * 0.62, 0.035, 0.08, 0.18).rotation.y = -side * 0.34;
      const tail = box(body2, 12854298, -2.04, 0.75, side * 0.6, 0.04, 0.11, 0.32);
      tail.rotation.y = side * 0.37;
      box(body2, 16734780, -2.05, 0.77, side * 0.62, 0.03, 0.05, 0.2).rotation.y = side * 0.37;
      oval(body2, trim, 0, 0.341, side * 0.866, 0.94, 0.058, 0.031);
    }
    box(body2, rubber, 2.05, 0.64, 0, 0.05, 0.13, 0.72);
    for (const y of [0.6, 0.64, 0.68]) box(body2, chrome, 2.07, y, 0, 0.012, 0.012, 0.7);
    box(body2, rubber, 2.03, 0.38, 0, 0.08, 0.1, 1.3);
    box(body2, rubber, -2.03, 0.4, 0, 0.08, 0.1, 1.3);
    box(body2, plate, 2.08, 0.48, 0, 0.02, 0.11, 0.46);
    box(body2, plate, -2.09, 0.55, 0, 0.02, 0.11, 0.46);
    if (taxi) {
      box(body2, trim, -0.18, 1.54, 0, 0.3, 0.04, 0.5);
      box(body2, 16774084, -0.18, 1.64, 0, 0.22, 0.16, 0.46);
      for (const s of [-1, 1]) box(body2, 2236962, -0.18 + s * 0.112, 1.64, 0, 5e-3, 0.06, 0.3);
    }
  }
  function bus(body2, paint3) {
    const ivory = 16773843;
    shell(body2, paint3, [
      [0.27, -3.29, 3.2, 0.924, 0.24],
      [0.34, -3.46, 3.422, 1.049, 0.34],
      [0.56, -3.49, 3.5, 1.09, 0.365],
      [0.984, -3.48, 3.493, 1.084, 0.35],
      [1.178, -3.468, 3.447, 1.059, 0.34]
    ]);
    shell(body2, ivory, [
      [0.938, -3.49, 3.51, 1.094, 0.36],
      [1.164, -3.475, 3.463, 1.078, 0.35]
    ]);
    shell(body2, glass, [
      [1.154, -3.48, 3.47, 1.079, 0.36],
      [1.92, -3.469, 3.365, 1.072, 0.368],
      [2.273, -3.421, 3.227, 1.024, 0.396]
    ]);
    shell(body2, ivory, [
      [2.207, -3.447, 3.266, 1.053, 0.372],
      [2.345, -3.391, 3.192, 1.011, 0.365],
      [2.471, -3.27, 3.049, 0.87, 0.35],
      [2.522, -3.008, 2.797, 0.644, 0.31]
    ]);
    shell(body2, 11782084, [
      [2.484, -1.877, 0.484, 0.589, 0.19],
      [2.606, -1.726, 0.334, 0.529, 0.16]
    ]);
    for (let n = 0; n < 6; n++) box(body2, trim, -1.364 + n * 0.191, 2.608, 0, 0.067, 0.011, 0.727);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = -2.736 + i * 1.035;
        box(body2, trim, x, 1.69, side * 1.067, 0.078, 1.055, 0.046).rotation.x = -side * 0.047;
      }
      box(body2, trim, 0, 1.957, side * 1.067, 6.214, 0.045, 0.033);
      box(body2, 16758320, 0, 0.918, side * 1.092, 6.216, 0.068, 0.026);
      limb(body2, rubber, [3.2, 2.1, side * 1], [3.35, 1.95, side * 1.22], 0.018);
      box(body2, rubber, 3.32, 1.75, side * 1.22, 0.06, 0.32, 0.14);
      box(body2, chrome, 3.48, 0.72, side * 0.78, 0.04, 0.12, 0.26);
      box(body2, bulb, 3.49, 0.72, side * 0.78, 0.035, 0.08, 0.18);
      box(body2, 12854298, -3.47, 0.76, side * 0.86, 0.04, 0.3, 0.12);
    }
    for (const x of [-0.661, 2.72]) {
      box(body2, trim, x, 1.24, 1.099, 0.736, 1.794, 0.036);
      for (const dx of [-0.164, 0.164]) box(body2, glass, x + dx, 1.39, 1.124, 0.284, 1.36, 0.019);
    }
    box(body2, rubber, 3.49, 0.5, 0, 0.1, 0.16, 2);
    box(body2, rubber, -3.47, 0.5, 0, 0.1, 0.16, 2);
    box(body2, plate, 3.55, 0.62, 0, 0.02, 0.12, 0.5);
    oval(body2, trim, 3.283, 2.125, 0, 0.077, 0.12, 0.679).rotation.z = 0.32;
    box(body2, 16760149, 3.358, 2.128, 0, 0.025, 0.067, 0.665).rotation.z = 0.32;
  }
  function rickshaw(body2, paint3) {
    const canopy = 16106776;
    shell(body2, paint3, [
      [0.3, -1.25, 1, 0.6, 0.2],
      [0.42, -1.33, 1.2, 0.65, 0.26],
      [0.78, -1.33, 1.28, 0.66, 0.3],
      [0.92, -1.3, 1.24, 0.63, 0.3]
    ]);
    shell(body2, canopy, [
      [1.56, -1.3, 0.86, 0.66, 0.2],
      [1.7, -1.24, 0.8, 0.62, 0.22],
      [1.78, -1.05, 0.62, 0.46, 0.2]
    ]);
    box(body2, canopy, -1.24, 1.24, 0, 0.1, 0.72, 1.16);
    box(body2, glass, 1, 1.24, 0, 0.05, 0.62, 1.04).rotation.z = 0.34;
    for (const s of [-1, 1]) {
      box(body2, trim, 0.92, 1.24, s * 0.58, 0.06, 0.72, 0.06).rotation.z = 0.34;
      box(body2, trim, -0.2, 1.24, s * 0.6, 0.06, 0.7, 0.05);
      box(body2, bulb, 1.27, 0.7, s * 0.26, 0.06, 0.14, 0.16);
      box(body2, 15218471, -1.35, 0.7, s * 0.5, 0.05, 0.14, 0.14);
    }
    box(body2, 5975837, -0.75, 0.98, 0, 0.6, 0.16, 1.04);
    box(body2, 5975837, -1.05, 1.22, 0, 0.1, 0.42, 1.04);
    box(body2, plate, -1.37, 0.52, 0, 0.02, 0.12, 0.4);
    cyl(body2, 10127960, 0.28, 1.12, 0, 0.15, 0.42, 1.2).scale.z = 0.12;
    cyl(body2, 9128496, 0.3, 1.38, 0, 0.045, 0.1);
    oval(body2, 9128496, 0.31, 1.48, 0, 0.09, 0.11, 0.085);
    oval(body2, 2300439, 0.29, 1.53, 0, 0.095, 0.07, 0.09);
    for (const s of [-1, 1]) cyl(body2, 10127960, 0.48, 1.13, s * 0.17, 0.045, 0.34).rotation.z = -1.1;
  }
  function scooter(body2, paint3, n) {
    shell(body2, paint3, [
      [0.32, -0.78, -0.08, 0.15, 0.13],
      [0.5, -0.88, -0.02, 0.2, 0.17],
      [0.68, -0.86, -0.06, 0.19, 0.17],
      [0.76, -0.8, -0.14, 0.16, 0.14]
    ]);
    shell(body2, 1909544, [
      [0.75, -0.82, -0.04, 0.15, 0.13],
      [0.84, -0.78, -0.1, 0.13, 0.12],
      [0.87, -0.7, -0.18, 0.1, 0.09]
    ]);
    box(body2, paint3, 0.17, 0.3, 0, 0.5, 0.07, 0.32);
    box(body2, 2501939, 0.17, 0.34, 0, 0.46, 0.012, 0.28);
    shell(body2, paint3, [
      [0.3, 0.38, 0.56, 0.17, 0.08],
      [0.7, 0.46, 0.6, 0.19, 0.07],
      [1, 0.52, 0.62, 0.14, 0.06]
    ]);
    shell(body2, paint3, [
      [0.36, 0.5, 0.92, 0.07, 0.06],
      [0.5, 0.56, 0.86, 0.08, 0.07]
    ]);
    limb(body2, steel, [0.56, 0.5, 0], [0.46, 1.06, 0], 0.025);
    limb(body2, rubber, [0.46, 1.06, -0.32], [0.46, 1.06, 0.32], 0.016);
    box(body2, paint3, 0.47, 1.06, 0, 0.12, 0.09, 0.2);
    cyl(body2, bulb, 0.54, 1.06, 0, 0.05, 0.03).rotation.z = Math.PI / 2;
    box(body2, 12854298, -0.89, 0.62, 0, 0.03, 0.05, 0.14);
    box(body2, plate, -0.88, 0.48, 0, 0.02, 0.09, 0.22);
    const shirt = [3108804, 14240570, 2068351][n % 3], skin2 = 9128496, pants = 2503228;
    limb(body2, shirt, [-0.32, 0.9, 0], [-0.2, 1.36, 0], 0.15);
    cyl(body2, skin2, -0.17, 1.43, 0, 0.05, 0.1);
    oval(body2, skin2, -0.15, 1.52, 0, 0.09, 0.11, 0.085);
    oval(body2, 16053492, -0.16, 1.57, 0, 0.125, 0.115, 0.12);
    box(body2, 1910576, -0.06, 1.54, 0, 0.05, 0.07, 0.17);
    for (const s of [-1, 1]) {
      limb(body2, pants, [-0.3, 0.92, s * 0.1], [0.06, 0.94, s * 0.13], 0.075);
      limb(body2, pants, [0.06, 0.94, s * 0.13], [0.14, 0.4, s * 0.14], 0.058);
      box(body2, 2365973, 0.19, 0.39, s * 0.14, 0.24, 0.08, 0.1);
      limb(body2, shirt, [-0.19, 1.3, s * 0.19], [0.1, 1.13, s * 0.24], 0.05);
      limb(body2, skin2, [0.1, 1.13, s * 0.24], [0.43, 1.07, s * 0.28], 0.04);
    }
  }
  var kinds2 = [
    { name: "taxi", paint: 0 },
    { name: "rickshaw", paint: 2918987 },
    { name: "car", paint: 1 },
    { name: "scooter", paint: 14240570 },
    { name: "bus", paint: 2 },
    { name: "car", paint: 3 },
    { name: "rickshaw", paint: 2918987 },
    { name: "scooter", paint: 3766715 },
    { name: "car", paint: 4 },
    { name: "bus", paint: 7 },
    { name: "car", paint: 5 },
    { name: "scooter", paint: 15902003 }
  ];
  var shapes = {
    taxi: { radius: 0.342, width: 0.9, base: [-1.317, 1.31], half: 2.1, wide: 0.9, tall: 1.5 },
    bus: { radius: 0.5, width: 1.25, base: [-3.12, 2.97], half: 5.05, wide: 1.25, tall: 3.1 },
    rickshaw: { radius: 0.24, width: 0.6, base: [-0.8], half: 1.35, wide: 0.66, tall: 1.78 },
    scooter: { radius: 0.24, width: 0.04, base: [-0.62, 0.68], half: 0.95, wide: 0.3, tall: 1.1 }
  };
  shapes.car = shapes.taxi;
  var models = /* @__PURE__ */ new Map();
  function model(index) {
    const style = index % kinds2.length, { name, paint: paint3 } = kinds2[style], form = shapes[name];
    if (models.has(style)) return models.get(style);
    const { radius, width: width2, base: base2, half: half4, wide, tall } = form, color = paints[paint3] ?? paint3, near3 = new T.Group(), far = new T.Group();
    shadow(near3, 0, 0, half4 * 2.7, wide * 2.9);
    if (name === "bus") {
      const long2 = group(near3);
      long2.scale.set(1.43, 1.18, 1.14);
      bus(long2, color);
    } else if (name === "rickshaw") rickshaw(near3, color);
    else if (name === "scooter") scooter(near3, color, style);
    else car(near3, color, name === "taxi");
    if (half4 > 2) {
      const arch = new T.TorusGeometry(radius * 1.06, radius * 0.096, 6, 16, Math.PI);
      for (const x of base2)
        for (const side of [-1, 1]) shape(near3, arch, rubber, x, radius, side * width2, 1, 1, 1);
    }
    const big = name === "bus", sill2 = big ? tall * 0.42 : tall * 0.6;
    box(far, color, 0, sill2 / 2 + 0.16, 0, half4 * 2, sill2, wide * 2);
    box(
      far,
      glass,
      big ? 0 : -half4 * 0.12,
      sill2 + (tall - sill2) / 2,
      0,
      half4 * (big ? 1.96 : 1.15),
      tall - sill2,
      wide * 1.8
    );
    box(
      far,
      big ? 16773843 : name === "rickshaw" ? 16106776 : color,
      big ? 0 : -half4 * 0.12,
      tall,
      0,
      half4 * (big ? 1.9 : 0.95),
      0.12,
      wide * 1.7
    );
    for (const p of [near3, far]) headlights(p, half4, half4 > 1.5 ? wide : wide * 0.6);
    bake(near3);
    bake(far);
    const made2 = { ...form, name, near: near3, far };
    models.set(style, made2);
    return made2;
  }
  var wheelsOf = ({ radius, width: width2 }) => axle(radius, width2);
  var fleet = /* @__PURE__ */ new Map();
  function distantOf(parent, index) {
    const style = index % kinds2.length;
    if (!fleet.has(style)) fleet.set(style, pool(parent, model(index).far, 24, { shadows: true }));
    return fleet.get(style);
  }
  var flushFleet = () => fleet.forEach((p) => p.flush());
  function vehicle(parent, index) {
    const m = model(index), g2 = group(parent), near3 = m.near.clone(), far = distantOf(parent, index);
    g2.add(near3);
    const axles = (m.name === "rickshaw" ? [...m.base, 0.95] : m.base).map((x, i) => {
      const pair = axle(m.radius, i && m.name === "rickshaw" ? 0.04 : m.width).clone();
      pair.position.set(x, m.radius, 0);
      near3.add(pair);
      return pair;
    });
    return {
      g: g2,
      axles,
      radius: m.radius,
      half: m.half,
      // Call this after moving the vehicle. A far one is only noted as a copy.
      detail(close2) {
        g2.visible = close2;
        if (close2) return;
        g2.updateMatrix();
        far.add(g2.matrix);
      }
    };
  }
  var rickshawIndex = 1;

  // src/art/crowd.js
  var pose = new T.Object3D();
  var tint = new T.Color();
  var ellipsoid;
  var block;
  function startCrowd(world) {
    if (!ellipsoid) {
      const mat = new T.MeshStandardMaterial({ roughness: 0.9 });
      const batch = (geometry) => {
        const mesh = new T.InstancedMesh(geometry, mat, 3200);
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        world.add(mesh);
        return mesh;
      };
      ellipsoid = batch(new T.SphereGeometry(1, 8, 6));
      block = batch(new T.BoxGeometry(2, 2, 2));
    }
    if (ellipsoid.parent !== world) world.add(ellipsoid, block);
    ellipsoid.count = block.count = 0;
  }
  function endCrowd() {
    for (const m of [block, ellipsoid])
      if (m.count) {
        m.instanceMatrix.needsUpdate = true;
        m.instanceColor.needsUpdate = true;
      }
  }
  var skinTones = [9128496, 15841417, 5056798, 12746320, 16765359, 10509886];
  var colors = [15029563, 4041376, 16759864, 5401805, 13258866, 7774530];
  function distant(kind2, id, x, z, yaw2, v, t, a, load2 = 0) {
    const guest3 = kind2 === "guest", crew2 = kind2 === "staff", chef2 = kind2 === "chef", office3 = !guest3 && !crew2 && !chef2;
    const sin = Math.sin(yaw2), cos = Math.cos(yaw2);
    const skin2 = skinTones[id % 6], hair = id % 4 === 0 ? 7353878 : 2431254;
    const shirt = guest3 ? colors[id % 6] : chef2 ? 16775912 : crew2 ? 16765809 : kind2 === "manager" ? 1451840 : 9845328;
    const apron = guest3 || office3 ? shirt : v.ink;
    const walking2 = (a == null ? void 0 : a.gait) || 0, sit = !!(a == null ? void 0 : a.sitting);
    const phase = (a == null ? void 0 : a.phase) || 0, swing = -Math.cos(phase) * walking2;
    const hip = (sit ? 0.56 : 0.79) - 0.038 * walking2 * Math.cos(2 * phase);
    const reach3 = (a == null ? void 0 : a.reach) ? Math.max(0, 1 - 2.3 * (t - a.reach)) : 0;
    const eat = sit && a.stage === "eat" ? 0.5 + 0.5 * Math.sin(t * 3.5) : 0;
    const scale2 = crew2 || chef2 ? 1.18 : 1.1;
    function part(mesh, c, u, y, f, w, h, d, ax = 0) {
      const i = mesh.count++;
      pose.position.set(x + scale2 * (u * cos + f * sin), y * scale2, z + scale2 * (f * cos - u * sin));
      pose.rotation.set(ax, yaw2, 0, "YXZ");
      pose.scale.set(scale2 * w, scale2 * h, scale2 * d);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      mesh.setColorAt(i, tint.setHex(c));
    }
    const lean = sit ? 0.1 + eat * 0.06 : 0.056 * walking2;
    part(ellipsoid, shirt, 0, hip + 0.32, lean, 0.225, 0.36, 0.15);
    if (crew2 || chef2) part(ellipsoid, apron, 0, hip + 0.18, lean + 0.04, 0.2, 0.3, 0.13);
    for (const side of [-1, 1]) {
      const sideStep = side * swing, leg = sit ? -1.33 : sideStep * 0.56;
      const knee = -0.35 * Math.sin(leg), foot = knee + (sit ? 0 : -0.32 * Math.sin(leg + 0.24 * Math.abs(swing)));
      part(
        ellipsoid,
        2306882,
        side * 0.133,
        hip - 0.166 * Math.cos(leg),
        knee / 2,
        0.117,
        0.238,
        0.118,
        leg
      );
      part(
        ellipsoid,
        2700352,
        side * 0.133,
        sit ? 0.274 : 0.234,
        (foot + knee) * 0.5,
        0.089,
        0.238,
        0.097,
        sit ? 0 : leg
      );
      part(
        ellipsoid,
        3154459,
        side * 0.13,
        0.082 + 0.091 * Math.max(0, sideStep),
        foot + 0.045,
        0.105,
        0.075,
        0.163
      );
      const use2 = chef2 || office3 ? 0.74 + side * 0.24 * Math.sin(4 * t + id) : sit ? 0.72 + eat * 0.45 : load2 ? 0.91 : -sideStep * 0.56 + 0.1 + reach3 * 0.43;
      part(
        ellipsoid,
        shirt,
        side * 0.235,
        hip + 0.42,
        lean + 0.15 * Math.sin(use2),
        0.075,
        0.19,
        0.08,
        -use2
      );
      part(
        ellipsoid,
        skin2,
        side * 0.245,
        hip + 0.47 - 0.42 * Math.cos(use2) + reach3 * 0.15,
        lean + 0.49 * Math.sin(use2),
        0.062,
        0.2,
        0.068,
        -use2 - 0.28
      );
    }
    part(ellipsoid, skin2, 0, hip + 0.76, lean, 0.13, 0.155, 0.14);
    part(ellipsoid, hair, 0, hip + 0.83, lean - 0.03, 0.142, 0.1, 0.148);
    if (guest3 && id % 3 === 0) part(ellipsoid, hair, 0, hip + 0.71, lean - 0.12, 0.12, 0.15, 0.08);
    if (office3) part(block, 16764532, 0, hip + 0.4, lean + 0.14, 0.04, 0.13, 0.02);
    if (chef2 || crew2) {
      const cap = chef2 ? 16776169 : apron;
      part(ellipsoid, cap, 0, hip + (chef2 ? 0.97 : 0.9), lean, 0.16, chef2 ? 0.12 : 0.07, 0.16);
      if (crew2) part(ellipsoid, 1328452, 0, hip + 0.87, lean + 0.13, 0.13, 0.03, 0.11);
    }
    if (load2) {
      part(ellipsoid, 16777195, 0, hip + 0.328, 0.515, 0.341, 0.054, 0.314);
      if (a.load > 0) part(ellipsoid, 15635255, 0, hip + 0.412, 0.515, 0.206, 0.107, 0.19);
    }
  }

  // src/art/people.js
  var stature = (id) => 0.94 + id * 7 % 10 * 0.0155;
  function person(p, index, chef2 = false, staff2 = false, uniform = 24924, rank2 = 1) {
    let g2 = group(p), pelvis = group(g2, 0, 0.79, 0), spine = group(pelvis), body2 = group(spine), head = group(spine, 0, 0.64, 0);
    head.scale.setScalar(0.74);
    let skin2 = [9128496, 15841417, 5056798, 12746320, 16765359, 10509886][index % 6], shirt = chef2 ? 16775655 : [12272185, 1472883, 15902003, 3232634, 9713233, 6715961][(index * 7 + Math.floor(index / 6)) % 6];
    if (staff2) shirt = rank2 >= 3 ? 16774876 : 16767378;
    if (staff2 === "manager") shirt = 1650246;
    if (staff2 === "hr") shirt = 10896717;
    let pants = chef2 || staff2 ? 2372666 : 2898247;
    shadow(g2, 0.07, -0.03, 1.04, 0.73);
    cyl(body2, shirt, 0, 0.29, 0, 0.165, 0.5, 1.26).scale.z = 0.108;
    oval(body2, shirt, 0, 0.53, 0, 0.21, 0.075, 0.118);
    oval(body2, pants, 0, -4e-3, 0, 0.18, 0.13, 0.12);
    cyl(body2, skin2, 0, 0.6, 0, 0.055, 0.14);
    const dim = new T.Color(shirt).multiplyScalar(0.78).getHex();
    cyl(body2, dim, 0, 0.555, 0, 0.075, 0.04, 1.1).scale.z = 0.07;
    if (!chef2 && !staff2 && !(index % 2)) box(body2, 2759958, 0, 0.06, 0, 0.34, 0.045, 0.23);
    oval(head, skin2, 0, 0.132, 6e-3, 0.154, 0.202, 0.168);
    oval(head, skin2, 0, 0.065, 0.02, 0.13, 0.12, 0.135);
    box(head, skin2, 0, 0.118, 0.168, 0.026, 0.06, 0.03).rotation.x = -0.25;
    const hair = [2300439, 4598301, 1643540, 6631969, 11632971, 3154464][index % 6];
    oval(head, hair, 0, 0.251, -0.037, 0.164, 0.136, 0.161);
    if (index % 2) {
      body2.scale.x = 0.904;
      oval(head, hair, 0, 0.134, -0.139, 0.16, 0.19, 0.11);
      oval(head, hair, 0, 0.182, -0.236, 0.116, 0.115, 0.126);
      if (index % 4 === 1) oval(head, hair, 0, 0.041, -0.234, 0.081, 0.169, 0.089);
      for (const a of [-1, 1]) oval(head, gold, 0.164 * a, 0.072, 0.018, 0.021, 0.031);
      if (!chef2 && !staff2) cyl(body2, shirt, 0, 0.021, 0, 0.264, 0.235, 0.69).scale.z = 0.179;
    } else if (!chef2 && !staff2) {
      if (index % 4 === 0) oval(head, hair, 0, 0.033, 0.071, 0.139, 0.112, 0.102);
      for (let k = -1; k <= 1; k++) oval(head, hair, k * 0.088, 0.299, 0.062, 0.091, 0.086, 0.084);
    }
    for (let i of [-1, 1]) {
      oval(head, skin2, 0.15 * i, 0.113, 0, 0.031, 0.05, 0.031);
      oval(head, 16052198, 0.062 * i, 0.151, 0.15, 0.026, 0.014, 0.01);
      oval(head, 2758672, 0.062 * i, 0.151, 0.157, 0.013, 0.012, 8e-3);
      oval(head, 3744798, 0.062 * i, 0.183, 0.15, 0.036, 7e-3, 9e-3);
    }
    oval(head, 7618098, 0, 0.055, 0.164, 0.037, 6e-3, 7e-3);
    if (chef2) {
      cyl(head, 16184031, 0, 0.372, 0, 0.174, 0.166, 1.12);
      oval(head, 16776433, 0, 0.474, 0, 0.213, 0.097, 0.207);
      box(body2, uniform, 0, 0.2, 0.118, 0.33, 0.56, 0.025);
      cyl(body2, 12214320, 0, 0.126, 0, 0.247, 0.05).scale.z = 0.193;
      for (let i of [-1, 1]) box(body2, uniform, 0.118 * i, 0.413, 0.128, 0.04, 0.24, 0.03);
      box(body2, 13866314, 0, 0.126, 0.193, 0.085, 0.053, 0.016);
    } else if (staff2 === "manager" || staff2 === "hr") {
      box(body2, cream, 0, 0.348, 0.139, 0.13, 0.23, 0.034);
      box(body2, gold, 0, 0.316, 0.17, 0.05, 0.234, 0.024);
      box(body2, cream, 0.146, 0.33, 0.111, 0.09, 0.05, 0.027);
      if (staff2 === "hr") oval(head, 3153950, 0, 0.22, -0.17, 0.143, 0.154, 0.136);
    } else if (staff2) {
      cyl(head, uniform, 0, 0.303, -0.01, 0.187, 0.145, 1.05);
      oval(head, 410695, 0, 0.263, 0.148, 0.174, 0.026, 0.125);
      box(head, gold, 0, 0.326, 0.181, 0.093, 0.052, 0.026);
      box(body2, uniform, 0, 0.2, 0.118, 0.33, 0.56, 0.025);
      box(body2, uniform, 0, 0.076, -0.151, 0.36, 0.241, 0.057);
      for (let i of [-1, 1]) {
        box(body2, 410955, 0.125 * i, 0.426, 0, 0.041, 0.228, 0.266);
        box(body2, 16035394, i * 0.224, 0.138, 0, 0.044, 0.062, 0.164);
      }
      box(body2, 15047734, 0, 0.153, 0.181, 0.437, 0.046, 0.046);
      box(body2, cream, 0.094, 0.319, 0.175, 0.105, 0.059, 0.026);
    }
    if (rank2 >= 2 && (staff2 || chef2)) {
      for (let j = 0; j < rank2 - 1; j++)
        box(body2, gold, -0.13 + j * 0.05, 0.324, 0.183, 0.03, 0.068, 0.02);
      if (rank2 >= 3) box(body2, uniform, 0, 0.46, 0.142, 0.27, 0.06, 0.042);
    }
    bake(body2);
    bake(head);
    let limbs = [-1, 1].map((i) => {
      let hip = group(pelvis, i * 0.101, 0, 0), thigh = group(hip), knee = group(hip, 0, -0.36, 0), shin = group(knee);
      cyl(thigh, pants, 0, -0.167, 0, 0.081, 0.332, 1.19);
      oval(thigh, pants, 0, -0.343, 0, 0.082, 0.094, 0.083);
      cyl(shin, pants, 0, -0.164, 0, 0.064, 0.34, 1.28);
      cyl(shin, new T.Color(pants).multiplyScalar(0.75).getHex(), 0, -0.325, 0, 0.068, 0.03);
      oval(shin, 2694940, 0, -0.36, 0.054, 0.084, 0.067, 0.154);
      oval(shin, 6505778, 0, -0.401, 0.054, 0.086, 0.026, 0.155);
      let arm = group(spine, i * 0.225, 0.53, 0), sleeve = group(arm), elbow = group(arm, 0, -0.29, 0), fore = group(elbow);
      oval(sleeve, shirt, 0, -0.01, 0, 0.072, 0.07, 0.075);
      cyl(sleeve, shirt, 0, -0.085, 0, 0.066, 0.17, 1.08);
      cyl(sleeve, skin2, 0, -0.225, 0, 0.052, 0.13, 1.12);
      oval(sleeve, skin2, 0, -0.29, 0, 0.05, 0.052);
      cyl(fore, skin2, 0, -0.11, 0, 0.042, 0.236, 1.38);
      oval(fore, skin2, 0, -0.257, 0.018, 0.051, 0.079, 0.056);
      for (let segment of [thigh, shin, sleeve, fore]) bake(segment);
      return { i, hip, knee, arm, elbow };
    });
    let bite = oval(g2, 15177011, 0, 0, 0, 0.045, 0.037);
    bite.visible = false;
    g2.grip = () => limbs[0].elbow.localToWorld(new T.Vector3(0, -0.25, 0.02));
    g2.cuisine = (c, flip, working) => {
      let a = limbs[0], b = limbs[1];
      spine.rotation.x = 0.08 + 0.13 * working + 0.044 * Math.sin(c * 2);
      spine.rotation.y = 0.135 * Math.sin(c * 2) * working;
      head.rotation.x = 0.28 - 0.14 * flip;
      a.arm.rotation.x = -0.4 - working * (0.43 + flip * 0.47 + 0.11 * Math.cos(c * 2));
      a.arm.rotation.z = 0.19 * Math.sin(c * 2) * working;
      a.elbow.rotation.x = -0.54 - 0.3 * working - 0.25 * flip;
      b.arm.rotation.x = -0.46 - 0.18 * Math.cos(c * 2);
      b.elbow.rotation.x = -0.73;
    };
    g2.sit = (v) => g2.seated = v;
    g2.reach = (target2) => {
      g2.handoff = runtime.time;
      if (target2) g2.turn = Math.atan2(target2[0] - g2.position.x, target2[1] - g2.position.z);
    };
    g2.pose = (dt, loaded) => {
      let ease2 = 1 - Math.exp(-dt * 10), phase = g2.phase || 0, walk = g2.gait || 0;
      g2.lower = (g2.lower || 0) + ((g2.seated ? 1 : 0) - (g2.lower || 0)) * ease2;
      g2.hold = (g2.hold || 0) + ((loaded ? 1 : 0) - (g2.hold || 0)) * ease2;
      let sit = g2.lower, hold = g2.hold * (1 - sit), step = walk * (1 - sit), reach3 = Math.sin(Math.PI * Math.min(1, (runtime.time - (g2.handoff ?? -9)) / 0.52));
      let mouth = g2.waiting ? 0 : sit * (0.5 - 0.5 * Math.cos((runtime.time - (g2.mealTime || 0)) * 3.5));
      pelvis.position.y = 0.79 - step * (0.06 + 0.048 * Math.cos(phase * 2)) - 0.218 * sit + 6e-3 * Math.sin(runtime.time * 2 + index);
      spine.rotation.set(
        0.095 * step + 0.17 * reach3 + 0.14 * mouth,
        0.115 * step * Math.sin(phase) * (1 - hold),
        0.035 * step * Math.cos(phase)
      );
      if (g2.turn !== void 0 && reach3 > 0.01) {
        let delta = g2.turn - g2.rotation.y;
        spine.rotation.y += Math.max(-0.64, Math.min(0.64, Math.atan2(Math.sin(delta), Math.cos(delta)))) * reach3;
      }
      head.rotation.x = -0.065 * step + 0.23 * mouth + 0.08 * hold;
      head.rotation.y = 0.07 * Math.sin(runtime.time * 1.33 + index) * (1 - step);
      for (let { i, hip, knee, arm, elbow } of limbs) {
        const cycle = ((phase / (2 * Math.PI) + (i < 0 ? 0.5 : 0)) % 1 + 1) % 1;
        const u = Math.max(0, 2 * cycle - 1);
        const travel3 = cycle < 0.5 ? 0.38 - 1.52 * cycle : -0.38 + 0.76 * u * u * (3 - 2 * u);
        const lift2 = 0.156 * Math.sin(Math.PI * u) * step;
        const vertical = Math.max(0.36, pelvis.position.y - 0.072 - lift2);
        const bend = 2 * Math.acos(Math.min(1, Math.hypot(vertical, travel3 * step) / 0.72));
        const swing = travel3 * step / 0.38;
        hip.rotation.x = (-Math.atan2(travel3 * step, vertical) - bend * 0.5) * (1 - sit) - 1.51 * sit;
        knee.rotation.x = bend * (1 - sit) + 1.32 * sit;
        let eat = i < 0 ? mouth : 0;
        arm.rotation.x = (0.51 * swing - 0.07) * (1 - hold) * (1 - sit) - 0.81 * hold - 0.61 * sit - (1.16 - 0.8 * hold) * reach3 - 0.22 * eat;
        arm.rotation.z = i * (0.055 - 0.126 * hold - 0.12 * eat);
        elbow.rotation.x = -0.23 - 0.9 * hold - 1.02 * sit - 0.97 * eat - 0.28 * reach3;
        if (i < 0 && eat > 0.13) {
          let pt = elbow.localToWorld(new T.Vector3(0, -0.265, 0.044));
          bite.position.copy(g2.worldToLocal(pt));
        }
      }
      bite.visible = mouth > 0.2 && mouth < 0.96;
      g2.trayY = pelvis.position.y + 0.362 + 0.14 * reach3;
    };
    return g2;
  }

  // src/art/bench.js
  var cols = 8;
  var rows2 = 5;
  var pitch = { x: blockSize.w + 2 * street, z: blockSize.d + 2 * street };
  var half2 = { x: cols * pitch.x / 2, z: rows2 * pitch.z / 2 };
  var names2 = Object.keys(kinds);
  var traffic = [0, 1, 2, 3, 4, 5];
  var views = [
    { name: "From above", time: 10 },
    { name: "Over the roofs", time: 10 },
    { name: "On the street", time: 14 }
  ];
  var warmUp = 2.5;
  var road = pitch.z / 2;
  var cache = /* @__PURE__ */ new Map();
  var place2 = new T.Object3D();
  function matrixAt(x, y, z, turn = 0, size2 = 1) {
    place2.position.set(x, y, z);
    place2.rotation.set(0, turn, 0);
    place2.scale.setScalar(size2);
    place2.updateMatrix();
    return place2.matrix.clone();
  }
  function plot(root, full2) {
    const { w, d } = blockSize;
    box(root, 15392714, 0, -0.02, 0, w, 0.18, d);
    box(root, 9228122, 0, 0, 0, w - 2 * pavement, 0.18, d - 2 * pavement);
    for (let i = -5; i <= 5; i++) {
      box(root, 16052710, i * 6, -0.07, d / 2 + street, 2.6, 0.03, 0.16);
      box(root, 16052710, w / 2 + street, -0.07, i * 5.6, 0.16, 0.03, 2.6);
    }
    if (!full2) return bake(root);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        box(root, 16775656, w / 2 - 8, -0.07, s * (d / 2 + 2.4) + (i - 3) * 0.62 * s, 3, 0.03, 0.34);
        box(root, 16775656, s * (w / 2 + 2.4) + (i - 3) * 0.62 * s, -0.07, d / 2 - 8, 0.34, 0.03, 3);
      }
      for (const u of [-16, 16]) {
        cyl(root, 2112338, u, 2.8, s * (d / 2 - 1), 0.09, 5.6);
        box(root, 2112338, u, 5.6, s * (d / 2 - 0.2), 0.12, 0.1, 1.8);
        box(root, bulb, u, 5.5, s * (d / 2 + 0.5), 0.4, 0.1, 0.4);
      }
    }
    return bake(root);
  }
  function build() {
    const world = new T.Scene();
    world.background = new T.Color(10476787);
    world.fog = new T.Fog(10476787, 130, 460);
    const sun3 = new T.DirectionalLight(16773330, 2.06);
    sun3.castShadow = true;
    sun3.shadow.mapSize.set(1024, 1024);
    Object.assign(sun3.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 190 });
    sun3.shadow.normalBias = 0.12;
    sun3.shadow.bias = -6e-4;
    world.add(sun3, sun3.target, new T.HemisphereLight(16775930, 9019839, 1.78));
    const ground2 = shape(world, geo.p, 4674143, 0, -0.1, 0, 2 * half2.x, 2 * half2.z, 1), land = shape(world, geo.p, 9228122, 0, -0.4, 0, 2600, 2600, 1);
    ground2.rotation.x = land.rotation.x = -Math.PI / 2;
    ground2.receiveShadow = true;
    const blocks2 = [], houses2 = [], trees2 = [];
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows2; r++) {
        const x = (c + 0.5) * pitch.x - half2.x, z = (r + 0.5) * pitch.z - half2.z, n = c * 5 + r * 3;
        blocks2.push({ x, z, r: 46, at: matrixAt(x, 0, z) });
        const lots4 = fullBlock(n);
        if (Math.hypot(c - 3.5, (r - 2) * 1.4) < 2.4)
          lots4.push({ kind: ["tower", "spire", "slab", "crown"][n % 4], x: 0, z: 0, turn: 0, colour: n });
        for (const l of lots4) {
          const { w, floors, wall } = kinds[l.kind];
          houses2.push({
            x: x + l.x,
            z: z + l.z,
            r: floors * 1.7 + w * 0.7,
            y: floors * 1.6,
            kind: names2.indexOf(l.kind),
            color: new T.Color(tones[wall][(l.colour + n) % tones[wall].length]),
            at: matrixAt(x + l.x, 0, z + l.z, l.turn * Math.PI / 2)
          });
        }
        for (let i = 0; i < 18; i++) {
          const side = i % 2 ? 1 : -1, k = i >> 1, u = k < 6 ? (k - 2.5) * 10.4 : side * 30, v = k < 6 ? side * 28 : (k - 7) * 13;
          trees2.push({
            x: x + u,
            z: z + v,
            r: 5,
            y: 4,
            kind: i % 3,
            color: new T.Color(greens[i % 3]),
            at: matrixAt(x + u, 0, z + v, i, 0.85 + (i * 7 + n) % 5 * 0.08)
          });
        }
      }
    const make = (draw3, max, shadows, tinted) => {
      const g2 = new T.Group();
      return pool(world, draw3(g2) || bake(g2), max, { shadows, cache, tinted });
    };
    const count = (kind2) => houses2.filter((h) => h.kind === kind2).length;
    const homes = names2.map(
      (name, kind2) => [0, 1, 2].map((level4) => make((g2) => void drawKind(g2, name, level4), count(kind2) || 1, level4 < 2))
    );
    const leaves = [
      ...[0, 1, 2].map((n) => make((g2) => void realTree(g2, 0, 0, n), 260, true)),
      make((g2) => void farTree(g2), trees2.length, false, true)
    ];
    const plots3 = [make((g2) => plot(g2, true), 40), make((g2) => plot(g2, false), 40)];
    const cars2 = [];
    for (let line = 0; line <= cols + rows2 + 1; line++) {
      const down2 = line <= cols, at = down2 ? line * pitch.x - half2.x : (line - cols - 1) * pitch.z - half2.z, reach3 = down2 ? half2.z : half2.x;
      for (const way of [-1, 1])
        for (let i = 0; i < (down2 ? 5 : 8); i++)
          cars2.push({
            down: down2,
            way,
            reach: reach3,
            at: at + (down2 ? way : -way) * 2.5,
            from: i * (2 * reach3 / (down2 ? 5 : 8)) + line * 7,
            speed: 6 + line % 4,
            kind: traffic[(i * 5 + line * 3 + (way > 0)) % traffic.length]
          });
    }
    const wheels2 = traffic.map((k) => {
      const m = model(k), near3 = group(new T.Group());
      near3.add(m.near.clone());
      for (const [i, x] of (m.name === "rickshaw" ? [...m.base, 0.95] : m.base).entries()) {
        const pair = wheelsOf(i && m.name === "rickshaw" ? { ...m, width: 0.04 } : m).clone();
        pair.position.set(x, m.radius, 0);
        near3.add(pair);
      }
      return [pool(world, near3, 60, { shadows: true, cache }), pool(world, m.far, cars2.length, { cache })];
    });
    const people3 = Array.from({ length: 900 }, (_, i) => ({
      block: blocks2[i * 7 % blocks2.length],
      from: i * 37.7,
      way: i % 2 ? 1 : -1,
      id: i,
      gait: 0.86,
      phase: i,
      slot: -1
    }));
    const figures = Array.from({ length: 24 }, (_, i) => {
      const g2 = person(world, i + 2);
      g2.scale.setScalar(stature(i));
      g2.visible = false;
      return { g: g2, who: null };
    });
    return { world, sun: sun3, blocks: blocks2, houses: houses2, trees: trees2, homes, leaves, plots: plots3, cars: cars2, wheels: wheels2, people: people3, figures };
  }
  var lap = (() => {
    const w = blockSize.w - 5, d = blockSize.d - 5, all = 2 * (w + d);
    return (s) => {
      s = (s % all + all) % all;
      if (s < w) return [s - w / 2, -d / 2, Math.PI / 2];
      if ((s -= w) < d) return [w / 2, s - d / 2, 0];
      if ((s -= d) < w) return [w / 2 - s, d / 2, -Math.PI / 2];
      return [-w / 2, d / 2 - (s - w), Math.PI];
    };
  })();
  var frustum = new T.Frustum();
  var ball = new T.Sphere();
  var view = new T.Matrix4();
  function look(part, t) {
    const lens = [part ? 0.3 : 5, 900, 45];
    if (camera.near !== lens[0] || camera.far !== lens[1] || camera.fov !== lens[2]) {
      [camera.near, camera.far, camera.fov] = lens;
      camera.updateProjectionMatrix();
    }
    const wide = Math.max(1, 1.25 / camera.aspect);
    if (part === 0) {
      const a = 0.5 + t * 0.09, r = 215 * Math.min(1.6, wide);
      camera.position.set(Math.sin(a) * r, 170 * Math.min(1.5, wide), Math.cos(a) * r);
      camera.lookAt(0, 0, 0);
    } else if (part === 1) {
      const x = -190 + t * 30;
      camera.position.set(x, 40, road);
      camera.lookAt(x + 70, 4, road - 14);
    } else {
      const x = -78 + t * 9;
      camera.position.set(x, 2.5, road + 4.4);
      camera.lookAt(x + 14, 3 + Math.sin(t * 0.5), road + 3 + Math.sin(t * 0.7) * 7);
    }
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    );
  }
  var seen = (o) => {
    ball.center.set(o.x, o.y || 0, o.z);
    ball.radius = o.r;
    return frustum.intersectsSphere(ball);
  };
  function fill(city, part, t, dt) {
    var _a;
    const { x, y, z } = camera.position, strong = quality().shadows, far = (o) => Math.hypot(o.x - x, (o.y || 0) - y, o.z - z);
    for (const b of city.blocks) if (seen(b)) city.plots[far(b) < 130 ? 0 : 1].add(b.at);
    for (const h of city.houses)
      if (seen(h)) {
        const d = far(h);
        city.homes[h.kind][d < (strong ? 130 : 60) ? 0 : d < 220 ? 1 : 2].add(h.at, h.color);
      }
    for (const o of city.trees)
      if (seen(o)) {
        const close2 = far(o) < (strong ? 90 : 45);
        city.leaves[close2 ? o.kind : 3].add(o.at, close2 ? void 0 : o.color);
      }
    for (const c of city.cars) {
      const s = ((c.from + t * c.speed) % (2 * c.reach) + 2 * c.reach) % (2 * c.reach) - c.reach, o = c.down ? { x: c.at, z: c.way * s, r: 6 } : { x: c.way * s, z: c.at, r: 6 };
      if (!seen(o)) continue;
      const d = far(o);
      if (d > 420) continue;
      const turn = c.down ? -c.way * Math.PI / 2 : c.way > 0 ? 0 : Math.PI;
      city.wheels[c.kind][d < (strong ? 80 : 40) ? 0 : 1].add(matrixAt(o.x, -0.09, o.z, turn));
    }
    for (const list of [...city.homes, ...city.wheels, city.leaves, city.plots])
      for (const p of list) p.flush();
    startCrowd(city.world);
    let drawn = 0;
    for (const who of city.people) {
      const near3 = Math.hypot(who.block.x - x, who.block.z - z) < 130 && y < 60;
      let shown = false, close2 = false;
      if (near3) {
        const [u, v, yaw2] = lap(who.from + who.way * t * 1.4), o = { x: who.block.x + u, z: who.block.z + v, y: 1, r: 2 }, d = far(o);
        shown = d < 130 && seen(o);
        close2 = shown && d < quality().near / 2;
        who.phase = t * 1.4 * 2 * Math.PI / 1.52 + who.id;
        const turn = who.way > 0 ? yaw2 : yaw2 + Math.PI;
        if (close2 && who.slot < 0) {
          who.slot = city.figures.findIndex((f) => !f.who);
          if (who.slot >= 0) city.figures[who.slot].who = who;
        }
        const g2 = close2 && ((_a = city.figures[who.slot]) == null ? void 0 : _a.g);
        if (g2) {
          g2.visible = true;
          g2.position.set(o.x, 0.07, o.z);
          g2.rotation.y = turn;
          g2.gait = who.gait;
          g2.phase = who.phase;
          g2.pose(dt, false);
        } else if (shown && drawn++ < 180) distant("guest", who.id, o.x, o.z, turn, null, t, who);
      }
      if (!close2 && who.slot >= 0) {
        city.figures[who.slot].g.visible = false;
        city.figures[who.slot].who = null;
        who.slot = -1;
      }
    }
    endCrowd();
    const [sx, sz] = part === 2 ? [x + 25, z] : part === 1 ? [x + 40, z - 25] : [0, 0];
    city.sun.position.set(sx - 40, 90, sz + 48);
    city.sun.target.position.set(sx, 0, sz);
    city.world.fog.near = part ? 130 : 600;
    city.world.fog.far = part ? 430 : 880;
  }
  var run = null;
  var testing = () => run;
  function startTest(level4, done2) {
    forceLevel(level4);
    const city = build();
    run = { city, done: done2, level: quality().name, part: 0, t: -warmUp, clock: 0, times: [], parts: [] };
    renderer.info.autoReset = false;
  }
  var round2 = (n) => Math.round(n * 10) / 10;
  function summary() {
    const { times, calls, triangles } = run, sorted = [...times].sort((a, b) => b - a), slowest = sorted.slice(0, Math.max(1, Math.round(times.length / 100))), mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    return {
      name: views[run.part].name,
      fps: round2(1 / mean(times)),
      low: round2(1 / mean(slowest)),
      late: round2(100 * times.filter((s) => s > 0.05).length / times.length),
      calls,
      triangles
    };
  }
  var passed = (parts) => parts.every((p) => p.fps >= 29.5 && p.late <= 5);
  function endTest(finished) {
    var _a;
    if (!run) return;
    const { city, done: done2, parts, level: level4 } = run;
    run = null;
    renderer.info.autoReset = true;
    city.world.traverse((o) => {
      if (!o.isInstancedMesh || !o.instanceColor || !o.material) return;
      if (o.userData.own) o.geometry.dispose();
      if ([...cache.values()].includes(o.material)) o.dispose();
    });
    for (const m of cache.values()) m.dispose();
    cache.clear();
    (_a = city.sun.shadow.map) == null ? void 0 : _a.dispose();
    forceLevel(null);
    done2(finished ? { parts, level: level4, ratio: round2(renderer.getPixelRatio()), pass: passed(parts) } : null);
  }
  function stepTest(elapsed) {
    if (!run) return;
    const dt = Math.min(0.1, elapsed), { city } = run;
    run.t += dt;
    run.clock += dt;
    if (run.t > 0.4 && elapsed > 0 && elapsed < 1) run.times.push(elapsed);
    if (run.t >= views[run.part].time) {
      run.parts.push(summary());
      run.part++;
      if (run.part >= views.length) return endTest(true);
      Object.assign(run, { t: 0, times: [], calls: 0, triangles: 0 });
    }
    const part = run.t < 0 ? Math.floor((run.t + warmUp) / (warmUp / 3)) % 3 : run.part;
    look(part, Math.max(0, run.t));
    fill(city, part, run.clock, dt);
    renderer.shadowMap.enabled = true;
    city.sun.castShadow = quality().shadows && part > 0;
    renderer.info.reset();
    renderer.render(city.world, camera);
    run.calls = Math.max(run.calls || 0, renderer.info.render.calls);
    run.triangles = Math.max(run.triangles || 0, renderer.info.render.triangles);
    run.left = Math.ceil(views.slice(run.part).reduce((s, v) => s + v.time, 0) - run.t);
    run.title = views[run.part].name;
  }

  // src/ui/components.js
  var paths = {
    pause: "M8 5v14m8-14v14M9 5v14m8-14v14",
    close: "M6 6l12 12M6 18 18 6",
    plus: "M12 4v16M4 12h16",
    minus: "M4 12h16",
    plot: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    focus: "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0",
    chart: "M4 20V9m7 11V4m7 16v-6M3 20h18",
    cash: "M3 5h16v15H3zM3 9h17m-6 4h7v4h-7z",
    build: "M3 21l7-8m3-3 4-4 3 3 2-2-5-5-6 1 2 2-4 4M3 3l18 18-4 .5L2.5 6z",
    team: "M11 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 20c0-8 13-8 13 0m1-16a4 4 0 0 1 0 8m1 2q6 0 6 6",
    hr: "M2 8l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 8v8",
    open: "M3 20V9h18v11H3m-1-11 3-6h14l3 6M8 3 7 9m9-6 1 6m-8 11v-6h6v6",
    table: "M3 9h18v4H3zM6 13v7m12-7v7M7 6h10",
    kitchen: "M2 13h18l-3 7H6zM6 10q3-2 0-4m6 3q3-3 0-6m6 7q3-2 0-4",
    next: "M5 12h14m-6-6 6 6-6 6",
    goals: "M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z",
    walk: "M14 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0M12 8v6l3 7M12 14l-4 7M7 12l5-4 4 4h2",
    stock: "M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9",
    lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3M12 14v3",
    check: "M4 12l5 6L21 5"
  };
  var icon = (id) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[id] + '"/></svg>';
  var money = (n) => "\u20B9" + Math.round(n).toLocaleString("en-US");
  var compact = (n) => n < 1e5 ? money(n) : "\u20B9" + (n / 1e3).toFixed(1) + "k";
  function text(id, s) {
    const el = $("#" + id);
    if (el.textContent !== s) el.textContent = s;
  }
  function html(id, s) {
    const el = $("#" + id);
    if (el.dataset.html !== s) {
      el.dataset.html = s;
      el.innerHTML = s;
    }
  }
  function burst(n = 12) {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const to = $("#balance").getBoundingClientRect(), tx = to.left + to.width / 2, ty = to.top + to.height / 2;
    for (let i = 0; i < n; i++) {
      const e = document.createElement("i");
      e.className = "spark";
      e.textContent = "\u20B9";
      document.body.append(e);
      const a = i * 2.4, r = 50 + i % 5 * 22, x = innerWidth / 2, y = innerHeight * 0.52;
      const at = (u, v, s) => "translate(" + u + "px," + v + "px) scale(" + s + ")";
      e.animate(
        [
          { transform: at(x, y, 0.3), opacity: 0 },
          { transform: at(x + Math.cos(a) * r, y + Math.sin(a) * r, 1.5), opacity: 1, offset: 0.42 },
          { transform: at(tx, ty, 0.6), opacity: 0.9 }
        ],
        { duration: 780 + i % 6 * 70, easing: "cubic-bezier(.3,.7,.4,1)" }
      ).onfinish = () => e.remove();
    }
  }
  var timeout;
  function notify(s) {
    text("notice", s);
    clearTimeout(timeout);
    timeout = setTimeout(() => text("notice", ""), 2600);
  }
  function element(parent, tag, css, html2) {
    const e = document.createElement(tag);
    e.className = css;
    e.innerHTML = html2;
    parent.append(e);
    return e;
  }
  function button(parent, title2, click, css = "wide") {
    const el = element(parent, "button", css, title2);
    el.onclick = click;
    return el;
  }
  function card(host, title2, copy2, value, click, ic = "next", ready = false) {
    const e = element(
      host,
      click ? "button" : "div",
      "card",
      (ic ? icon(ic) : "") + '<div class="left"><b>' + title2 + "</b><p>" + copy2 + "</p></div>" + (value ? '<em class="' + (ready ? "ready" : "") + '">' + value + "</em>" : "")
    );
    if (click) e.onclick = click;
    return e;
  }
  var copy = (host, msg) => element(host, "p", "", msg);
  function bar(host, label, n, max, currency = false) {
    const show2 = currency ? money : (x) => x;
    element(host, "div", "line", label + "<span>" + show2(n) + " / " + show2(max) + "</span>");
    element(host, "div", "bar", '<i style="width:' + Math.min(100, n / max * 100) + '%"></i>');
  }
  function picker(host, p, id, fn) {
    const sel = element(host, "select", "", "");
    sel.setAttribute("aria-label", "Restaurant");
    p.forEach((v, i) => sel.add(new Option(v.name + " \xB7 " + v.type, i, false, i === id)));
    sel.onchange = () => fn(Number(sel.value));
  }

  // src/ui/speedtest.js
  var result = null;
  var show;
  function runTest(level4, open) {
    show = open;
    document.body.classList.add("testing");
    $("#bench").hidden = false;
    text("benchText", "Building the test city");
    setTimeout(() => startTest(level4 ?? currentLevel(), finish), 60);
  }
  function finish(r) {
    result = r;
    document.body.classList.remove("testing");
    $("#bench").hidden = true;
    canvasState.stale = true;
    show();
  }
  function wireTest() {
    text("benchStop", "Stop test");
    $("#benchStop").onclick = () => endTest(false);
  }
  var said = 0;
  function drawTest(elapsed) {
    stepTest(elapsed);
    const run2 = testing();
    if (run2 && run2.left !== said) {
      said = run2.left;
      text("benchText", run2.t < 0 ? "Getting ready" : run2.title + " \xB7 " + run2.left + "s left");
    }
  }
  function chip() {
    const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "Unknown";
  }
  function drawResult(host) {
    const { parts, level: level4, ratio, pass } = result;
    element(
      host,
      "h3",
      pass ? "bench-pass" : "bench-fail",
      pass ? "Passed \xB7 30 or more" : "Below 30 frames"
    );
    const table3 = element(host, "table", "bench", "");
    const row3 = (cells2, tag = "td") => {
      const line2 = element(table3, "tr", "", "");
      for (const c of cells2) element(line2, tag, "", c + "");
    };
    row3(["View", "Frames a second", "Slowest 1%", "Late frames"], "th");
    for (const p of parts) row3([p.name, p.fps, p.low, p.late + "%"]);
    const draw3 = element(host, "table", "bench", ""), line = (cells2, tag = "td") => {
      const tr = element(draw3, "tr", "", "");
      for (const c of cells2) element(tr, tag, "", c + "");
    };
    line(["View", "Draw calls", "Triangles"], "th");
    for (const p of parts) line([p.name, p.calls, Math.round(p.triangles / 1e3) + "k"]);
    const size2 = [innerWidth, innerHeight].map((n) => Math.round(n * ratio)).join(" \xD7 ");
    element(host, "p", "", "").textContent = level4 + " graphics \xB7 " + size2 + " \xB7 " + chip();
  }

  // src/content/layouts.js
  var plans = [
    {
      name: "Street canteen",
      tables: [
        [0, 3.4],
        [5, 3.4],
        [-5, 3.4],
        [0, 7.9],
        [5, 7.9],
        [-5, 7.9]
      ],
      kitchen: [
        [0, -6.65],
        [5, -6.65],
        [-5, -6.65]
      ],
      counter: [
        [0, -2.9],
        [4.8, -2.9],
        [-4.8, -2.9]
      ],
      table: ["Stool", "Diner bench", "Racing stripe booth"],
      cook: ["Iron tava", "Fryer pair", "Triple grill"],
      pass: ["Cart", "Canopy carts", "Neon diner line"],
      style: ["Street tiles", "Checkerboard", "Festival diner"]
    },
    {
      name: "Marigold tea salon",
      tables: [
        [-4.6, 2.72],
        [4.6, 2.72],
        [-6.4, 7.65],
        [2.12, 7.65],
        [-2.12, 7.65],
        [6.4, 7.65]
      ],
      kitchen: [
        [-4.9, -6.35],
        [-0.3, -6.9],
        [4.35, -6.35]
      ],
      counter: [
        [-4.8, -2.85],
        [4.8, -2.85],
        [0, -2.14]
      ],
      table: ["Tea stool", "Cane loveseat", "Velvet banquette"],
      cook: ["Kettle", "Brass samovars", "Palace tea bar"],
      pass: ["Tea chest", "Porcelain counters", "Scalloped bar"],
      style: ["Walnut and jade", "Brass and terrazzo", "Emerald salon"]
    },
    {
      name: "Banana leaf hall",
      tables: [
        [-2.1, 3.15],
        [2.1, 3.15],
        [-6.3, 3.15],
        [4.75, 7.62],
        [6.3, 3.15],
        [-4.75, 7.62]
      ],
      kitchen: [
        [4.8, -6.85],
        [-0.25, -6.55],
        [-4.85, -6.45]
      ],
      counter: [
        [4.85, -2.12],
        [0, -2.98],
        [-4.85, -2.98]
      ],
      table: ["Teak plank", "Leaf trestle", "Carved daybed"],
      cook: ["Dosa stone", "Twin griddles", "Brass dosa range"],
      pass: ["Leaf board", "Chutney bar", "Palm pavilion"],
      style: ["Limewash", "Palm tiles", "Malabar veranda"]
    },
    {
      name: "Bakery alcoves",
      tables: [
        [-5.6, 2.25],
        [1, 2.25],
        [5.25, 5.56],
        [-1.65, 5.56],
        [-5.6, 8.88],
        [1, 8.88]
      ],
      kitchen: [
        [-4.65, -6.48],
        [4.8, -6.85],
        [0, -6.85]
      ],
      counter: [
        [-4.68, -2.7],
        [0, -2.78],
        [4.8, -2.2]
      ],
      table: ["Bistro", "Patisserie", "Rose banquette"],
      cook: ["Bread oven", "Twin bake ovens", "Boulangerie"],
      pass: ["Bread board", "Pastry displays", "Tiered vitrines"],
      style: ["Pine boards", "Parisian tile", "Rosewood salon"]
    },
    {
      name: "Supper club",
      tables: [
        [-4.42, 2.1],
        [4.42, 2.1],
        [-4.42, 5.5],
        [4.42, 5.5],
        [-4.42, 8.88],
        [4.42, 8.88]
      ],
      kitchen: [
        [0, -6.35],
        [-4.8, -6.88],
        [4.8, -6.88]
      ],
      counter: [
        [0, -2.23],
        [-4.85, -3],
        [4.85, -3]
      ],
      table: ["Oak table", "Tufted booth", "Private dining"],
      cook: ["Copper kadai", "Simmer range", "Hammered copper line"],
      pass: ["Supper bar", "Brass warmer", "Chef\u2019s counter"],
      style: ["Walnut floor", "Velvet gallery", "Gilded supper club"]
    },
    {
      name: "Sweet arcade",
      tables: [
        [0, 2.15],
        [-5.38, 5.52],
        [5.38, 5.52],
        [0, 5.52],
        [-2.89, 8.85],
        [2.89, 8.85]
      ],
      kitchen: [
        [4.7, -6.53],
        [-4.7, -6.53],
        [0, -6.94]
      ],
      counter: [
        [4.85, -2.22],
        [-4.85, -2.22],
        [0, -3]
      ],
      table: ["Hexagon", "Candy seat", "Honeycomb pod"],
      cook: ["Jalebi wok", "Syrup pans", "Saffron fryer line"],
      pass: ["Sweet stand", "Jalebi displays", "Golden confectionery"],
      style: ["Mint terrazzo", "Honeycomb tile", "Amber arcade"]
    }
  ];
  var plan = (v) => plans[v.id];
  var seatAt = (v, i) => plan(v).tables[i];
  function aisle(v, i, side = -1) {
    const z = seatAt(v, i)[1];
    const next = Math.min(
      ...plan(v).tables.map(([, row3]) => (row3 - z) * side).filter((d) => d > 0)
    );
    return z + side * Math.min(side === 1 ? 1.74 : 2.1, next / 2);
  }
  var fixturesAt = (s, key2) => plans[s.id][key2].slice(0, s[key2]);
  var firstAt = (v, key2, dz = 0) => {
    const [x, z] = plan(v)[key2][0];
    return { x: v.x + x, z: v.z + z + dz };
  };
  function materialName(v, key2, rank2) {
    if (key2 === "table" && rank2 === 4)
      return [
        "Brass diner booth",
        "Emerald velvet suite",
        "Carved teak suite",
        "Rose marble suite",
        "Copper supper suite",
        "Gilded honeycomb suite"
      ][v.id];
    const names5 = plan(v)[key2 === "kitchen" ? "cook" : key2 === "counter" ? "pass" : key2];
    return names5 == null ? void 0 : names5[rank2 - 1];
  }
  var tableWidth = (v, rank2) => rank2 === 4 ? 2.32 : rank2 === 3 ? 2.38 : [1.85, 1.68, 2.35, 1.65, 2.18, 1.71][v.id] * (0.75 + 0.083 * rank2);
  function pricedPlot(v) {
    const land = v.id ? Math.round(v.cost * 0.55 / 5) * 5 : 350;
    return { land, open: v.id ? v.cost - land : 150 };
  }
  function cookPosition(v, index) {
    const [x, z] = plan(v).kitchen[index];
    return { x: v.x + x - 0.349, z: v.z + z - 1.085 };
  }
  var officePosition = (v, index) => ({ x: v.x - 8.43 + index * 0.892, z: v.z - 6.574 });

  // src/content/opening.js
  var originalSteps = [
    ["kitchen", 0, 40, "Kitchen", "Build the first cooking station."],
    ["counter", 0, 25, "Counter", "Build a service counter and till for orders."],
    ["table", 0, 15, "First table", "Create a place for the first guest."],
    ["table", 3, 15, "Second table", "Add a second seat so two guests can dine."],
    ["wash", 0, 10, "Wash station", "Give your team a place to return dishes."],
    ["cook", 0, 20, "Cook", "Hire a cook to prepare fresh food."],
    ["server", 0, 25, "Server", "Hire a server to take meals to guests and clear tables."]
  ];
  var milestones = [
    ["counter", 0, 55, "Billing counter", "Your counter includes a starter stove and a sink."],
    ["table", 0, 50, "First table", "Choose a dotted spot in the dining area."],
    ["cook", 0, 45, "Cook", "Hire a cook. You will stock the counter and serve the first guests."]
  ];
  var openingPlan = (s) => s.soloOpening ? milestones : originalSteps;
  var isOpen = (s) => !!s && (s.step ?? openingPlan(s).length) >= openingPlan(s).length;
  var helperOrders = 3;
  var learningService = (s) => (s == null ? void 0 : s.id) === 0 && isOpen(s) && s.server === false && s.selfServed < helperOrders;
  var recruiting = (k) => ["cook", "server", "hire", "manager", "hr", "marketing"].includes(k);
  var gridKeys = [
    ...Object.keys(extras),
    "kitchen",
    "counter",
    "table",
    "wash",
    "cook",
    "server",
    "manager",
    "hr",
    "hire",
    "style",
    "delivery"
  ];
  function openingStep(s, n = s.step) {
    const steps = openingPlan(s);
    const [key2, slot, amount, name, help2] = steps[n];
    const index = key2 === "table" && n === s.step ? s.tableChoice ?? (s.tables[slot] ? s.tables.indexOf(0) : slot) : slot;
    const total = pricedPlot(venues[s.id]).open;
    const spent = steps.slice(0, n).reduce((sum2, m) => sum2 + m[2], 0);
    const proportional = (budget, base2) => Math.round(budget * (spent + amount) / base2) - Math.round(budget * spent / base2);
    const cost = s.soloOpening ? proportional(s.fitOut ?? 150, 150) : s.fitOut === void 0 ? proportional(total, 150) : recruiting(key2) ? amount : proportional(s.fitOut - 45, 105);
    const title2 = key2 === "server" ? "Hire " + crew[5 * s.id] + " \xB7 Server" : key2 === "cook" ? "Hire a cook" : "Build " + name.toLowerCase();
    return { id: s.id, key: key2, index, cost, name, title: title2, help: help2, step: n, token: "opening-" + n };
  }
  function beginSite(id) {
    return {
      id,
      step: 0,
      soloOpening: true,
      server: false,
      selfServed: 0,
      kitchen: 0,
      counter: 0,
      wash: 0,
      ready: 0,
      stock: 0,
      tables: [0, 0, 0, 0, 0, 0],
      cooks: 0,
      manager: false,
      hr: false,
      hires: 0,
      role: "Service",
      training: 0,
      style: 1,
      delivery: 1,
      sales: 0,
      orders: 0,
      deliveries: 0,
      dirty: [],
      payments: {}
    };
  }
  function plotInProgress(p) {
    const s = p.shops[p.shops.length - 1];
    return s && !isOpen(s) ? s : null;
  }
  var balanceDue = (s, job) => {
    var _a;
    return Math.max(0, job.cost - (((_a = s.payments) == null ? void 0 : _a[job.token]) || 0));
  };
  function siteFor(job) {
    const v = venues[job.id], layout = plan(v);
    const { key: key2, index } = job;
    let at, walk;
    if (key2 in coast) {
      const [, , , x, z, u, t] = coast[key2];
      return { at: { x, z }, pad: { x: u, z: t } };
    } else if (key2 === "restroom") {
      at = [-8.25, wcZ(v)];
      walk = [-9.65, Math.sign(wcZ(v)) * 9];
    } else if (key2 === "land") {
      at = walk = [0, 0];
    } else if (key2 === "clean") {
      at = walk = [
        [0.7, -3.3],
        [4.5, 1.55],
        [-2, 5.2],
        [-5.15, 0.45]
      ][index];
    } else if (key2 === "kitchen" || key2 === "counter") {
      at = layout[key2][Math.min(index, 2)];
      walk = [at[0], at[1] + 1.34];
    } else if (key2 === "table") {
      at = seatAt(v, index);
      walk = [at[0] + (at[0] > 4 ? -1 : 1) * 1.82, at[1] - 0.32];
    } else if (key2 === "wash") {
      at = [-8, -2.85];
      walk = [-8, -1.44];
    } else if (key2 === "delivery") {
      at = [8, -6.4];
      walk = [8, -4.87];
    } else if (key2 === "style") {
      at = [0.1, -0.56];
      walk = at;
    } else if (key2 === "cook") {
      at = layout.kitchen[index];
      walk = [at[0], at[1] + 1.39];
    } else {
      at = [-8, -6.65];
      walk = [-8, -4.17];
    }
    const world = ([x, z]) => ({ x: v.x + x, z: v.z + z });
    return { at: world(at), pad: world(walk) };
  }

  // src/content/projects.js
  var clock = () => Date.now() / 1e3;
  var remaining = (work, now) => Math.max(0, Math.min(work.seconds, work.until - now));
  function durationText(seconds) {
    const whole = Math.ceil(seconds);
    return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  }
  var effort = { table: 14, wash: 16, delivery: 18, kitchen: 24, counter: 24, style: 24, restroom: 24 };
  var coastEffort = {
    beach: 120,
    terrace: 150,
    poolPlot: 120,
    pool: 240,
    lodge: 300,
    kiosk: 150,
    pier: 240,
    boats: 270,
    floating: 420,
    lighthouse: 480
  };
  var longest = 1200;
  var closedLimit = 180;
  var crewTime = 0.3;
  var crewPrice = 0.15;
  var crews = (s) => Math.min(3, works(s || {}).filter((w) => !w.job.auto).length);
  function secondsFor(job, lv, s) {
    if (job.key in coast) return coastEffort[job.key];
    if (job.key === "land")
      return job.id === 0 || lv === 1 ? 45 : Math.round((110 + 5 * (lv - 1)) * (0.75 + 0.25 * (job.id || 1)));
    if (recruiting(job.key)) return 0;
    if (!job.id && job.step !== void 0) return job.key === "table" ? 5 : [7, 6, 5, 5, 6][job.step] || 0;
    const seconds = (effort[job.key] || 14) * (1 + 0.7 * (job.rank || 0)) * 1.07 ** Math.max(0, lv - 2) * (job.refit ? 1.3 + 0.35 * (job.refits || 0) : 1) * (1 + crewTime * crews(s));
    return Math.round(Math.min(job.key === "style" ? closedLimit : longest, seconds));
  }
  function beginWork(s, job, now, seconds) {
    const work = { job, seconds, until: now + seconds, helped: 0 };
    if (s.work) (s.more ??= []).push(work);
    else s.work = work;
  }
  var clearing = (s) => {
    var _a;
    return ((_a = s == null ? void 0 : s.work) == null ? void 0 : _a.job.key) === "land";
  };
  var cleanBonus = 25;
  var chores = ["Sweep leaves", "Clear crates", "Collect scraps", "Rake gravel"];
  function cleanupJob(s) {
    if (!clearing(s) || s.work.helped >= chores.length) return null;
    const i = s.work.helped;
    const starter = s.id === 0 && s.soloOpening;
    const name = starter ? "Finish free" : chores[i];
    return { key: "clean", index: i, id: s.id, starter, name, title: name, token: "clean-" + i };
  }
  function workLabel(work) {
    return work.job.key === "land" ? "Clearing land" : work.job.key === "wash" ? "Fitting plumbing" : work.job.key === "style" ? "Refitting interior" : "Building " + work.job.name.toLowerCase();
  }
  var debris = [
    [-7.15, -5.4],
    [7.7, -4.5],
    [6.7, 5.45],
    [-7.7, 4.85]
  ];
  function clearedFraction(sim, s) {
    const r = 1 - remaining(s.work, sim.now) / s.work.seconds;
    const task = sim.cleaning;
    return (task == null ? void 0 : task.job.id) === s.id && task.job.starter ? Math.min(1, r + (1 - r) * task.elapsed / 1.6) : r;
  }

  // src/content/districts.js
  var office = { title: "Founder\u2019s office", x: grounds.office.x, z: grounds.office.z };
  var districts = [
    {
      title: "Harbour Homes",
      ground: "homes",
      x: grounds.homes.x,
      z: grounds.homes.z,
      cost: 260,
      cafes: 1,
      trades: 0,
      yield: 25,
      detail: "Lease the first apartments. Rent goes to your till."
    },
    {
      title: "Market Row",
      ground: "market",
      x: grounds.market.x,
      z: grounds.market.z,
      cost: 850,
      cafes: 2,
      trades: 0,
      yield: 60,
      detail: "Pack a crate of preserves for every 5 caf\xE9 orders. Store up to 24 crates."
    },
    {
      title: "West Port",
      x: -55,
      z: -21,
      cost: 2400,
      cafes: 3,
      trades: 0,
      yield: 85,
      detail: "Import spice sacks and export your preserves by sea."
    },
    {
      title: "City Bank",
      ground: "bank",
      x: grounds.bank.x,
      z: grounds.bank.z,
      cost: 4900,
      cafes: 4,
      trades: 1,
      yield: 140,
      detail: "Finance the business district. Earn an extra \u20B9300 on every export."
    },
    {
      title: "Skyline Rail",
      ground: "rail",
      x: grounds.rail.x,
      z: grounds.rail.z,
      cost: 9200,
      cafes: 5,
      trades: 3,
      yield: 220,
      detail: "Connect the towers by elevated train. Cut new voyages from 35 to 22 seconds."
    },
    {
      title: "Bay Airport",
      x: airport.x,
      z: airport.z,
      cost: 16500,
      cafes: 6,
      trades: 6,
      yield: 380,
      detail: "Open the international terminal. Earn another \u20B9550 on every export."
    }
  ];
  var districtAfter = { 0: "fountain", 1: "corner" };
  var executives = [
    ["Neha", "Arun"],
    ["Meera", "Yash"],
    ["Anika", "Vihaan"],
    ["Ravi", "Tara"],
    ["Kiran", "Sara"],
    ["Naina", "Om"],
    ["Zoya", "Ved"],
    ["Aria", "Rishi"],
    ["Nikhil", "Rhea"],
    ["Surya", "Isha"],
    ["Leela", "Mohan"],
    ["Kavya", "Ali"]
  ];
  var tradeTerms = { importCost: 180, sacks: 6, crates: 4, spices: 2, payout: 820 };
  var cafeCount = (p) => p.shops.filter((s) => s.ceo).length;
  function cityState() {
    return {
      built: 0,
      places: {},
      leads: [],
      crates: 0,
      packed: 0,
      spices: 0,
      exports: 0,
      imports: 0,
      clock: 0,
      income: 0,
      voyage: null
    };
  }
  var cityIncome = (city) => placeIncome(city) + city.leads.reduce((n, lead, i) => n + Math.round(districts[i].yield * (lead === 1 ? 1.25 : 1)), 0);
  var cityPeriod = 30;
  var portOpen = (city) => city.leads.length >= 3;
  var tradePayout = (city) => tradeTerms.payout + (city.leads.length >= 4 ? 300 : 0) + (city.leads.length >= 6 ? 550 : 0);
  function buildLock(p) {
    const c = p.city, d = districts[c.built];
    if (c.leads.length < c.built) return "Appoint a CEO for " + districts[c.built - 1].title;
    if (!d) return "All districts built";
    const near3 = districtAfter[c.built];
    if (near3 && !placeBuilt(c, near3)) return "Build " + places[near3].title + " first";
    if (cafeCount(p) < d.cafes) return "Caf\xE9 CEOs \xB7 " + cafeCount(p) + " / " + d.cafes;
    if (c.exports < d.trades) return "Exports \xB7 " + c.exports + " / " + d.trades;
    return "";
  }
  var activeSite = (c) => c.built > c.leads.length ? c.built - 1 : c.built;
  function cityCentre(id) {
    if (typeof id === "string") return id === "fountain" ? centre : grounds[id];
    return districts[id] || (id === -1 ? { x: 0, z: 160 } : office);
  }

  // src/core/rewards.js
  var rewards = [
    ["manager", 5, "Manager", "Unlock local managers for automatic staffing."],
    ["chef", 14, "Spice master", "Prepare every kitchen batch 25% faster."],
    ["host", 28, "Festival host", "Earn 10% more on VIP meals."]
  ];
  function ownsCard(p, key2) {
    var _a;
    return !!((_a = p.cards) == null ? void 0 : _a.includes(key2)) || key2 === "manager" && p.shops.some((s) => s.manager);
  }
  function openGift(p, key2) {
    const gift = rewards.find(([id]) => id === key2);
    if (!gift || p.orders < gift[1] || ownsCard(p, key2)) return false;
    (p.cards ??= []).push(key2);
    return true;
  }

  // src/core/revenue.js
  var level2 = (p) => levelOrders.filter((n) => n <= p.orders).length;
  var ordersLeft = (p, required) => Math.max(0, (levelOrders[required - 1] || 0) - p.orders);
  var tables = (s) => s.tables.filter(Boolean).length;
  var maturity = (s) => Math.min(1, s.orders / (24 + 8 * s.id));
  var reputation = (s) => 1 + Math.floor(maturity(s) * 4);
  function orderValue(p, s) {
    const base2 = venues[s.id].price;
    const growth2 = 0.56 + 0.24 * maturity(s);
    return Math.round(
      base2 * growth2 * (1 + 0.03 * (s.refits || 0) + 0.15 * (s.style - 1) + 0.06 * p.skill + 0.012 * (level2(p) - 1))
    );
  }
  var vipRate = (p, s) => Math.round(
    (2 + 0.1 * Math.floor(level2(p) / 5) + 0.1 * s.id + 0.1 * (reputation(s) - 1)) * (ownsCard(p, "host") ? 1.1 : 1) * 100
  ) / 100;
  function bill(p, s, g2, personal = false) {
    const regular = orderValue(p, s) * (1 + (s.tables[g2.seat] - 1) * 0.18);
    return Math.round(regular * (g2.vip ? g2.rate ?? vipRate(p, s) : 1) * (personal ? 1.12 : 1));
  }

  // src/core/pantry.js
  var stockFrom = 9;
  var packs = [20, 50];
  var lowAt = 15;
  var share = 0.12;
  var larder = (s) => 40 + 30 * Math.max(1, s.kitchen);
  var food = (s) => Math.min(larder(s), s.food ?? larder(s));
  var stocking = (p, s) => p.orders >= stockFrom && isOpen(s);
  var lowStock = (p, s) => stocking(p, s) && food(s) <= lowAt;
  var packPrice = (p, s, n) => Math.max(1, Math.round(orderValue(p, s) * share * n * (n >= 50 ? 0.9 : 1)));
  function buyStock(p, s, n, free = false) {
    const amount = Math.min(n, larder(s) - food(s));
    if (!stocking(p, s) || amount < 1) return 0;
    const price = free ? 0 : packPrice(p, s, amount);
    if (p.cash < price) return 0;
    p.cash -= price;
    s.food = food(s) + amount;
    s.stockSpend = (s.stockSpend || 0) + price;
    return amount;
  }
  var canReorder = (s) => !!(s.manager || s.ceo);
  var reorders = (s) => canReorder(s) && (s.reorder ?? !!s.ceo);
  function usePortion(p, s) {
    if (!stocking(p, s)) return;
    s.food = Math.max(0, food(s) - 1);
    if (s.food <= lowAt && reorders(s)) buyStock(p, s, packs[1]);
  }
  var cookPace = (p, s) => stocking(p, s) && !food(s) ? 0.5 : 1;
  var topUpCost = (p) => p.shops.reduce(
    (n, s) => n + (stocking(p, s) && food(s) < larder(s) ? packPrice(p, s, larder(s) - food(s)) : 0),
    0
  );
  function topUp(p, free = false) {
    if (!free && p.cash < topUpCost(p)) return 0;
    return p.shops.reduce((n, s) => n + buyStock(p, s, larder(s), free), 0);
  }

  // src/sim/batches.js
  var batchSize = (s) => s.cooks * Math.min(4, 2 + s.kitchen);
  var servingsLeft = (s) => Math.max(0, batchSize(s) - (s.batchUsed || 0));
  var canCook = (s) => !s.refill && s.cooks > 0 && s.ready < batchSize(s) && servingsLeft(s) > 0;
  function cookBatch(p, sh, dt) {
    const s = sh.s;
    if (!s.cooks) return;
    if (s.refill > 0) {
      s.refill = Math.max(0, s.refill - dt);
      if (!s.refill) s.batchUsed = 0;
      return;
    }
    if (!canCook(s)) return;
    sh.production += dt * cookPace(p, s) * s.cooks * (1 + 0.06 * p.skill) / 2.9;
    if (sh.production >= 1) {
      s.ready++;
      sh.production--;
      usePortion(p, s);
      s.batchUsed = (s.batchUsed || 0) + 1;
      if (!servingsLeft(s)) s.refill = (ownsCard(p, "chef") ? 0.75 : 1) * (10 - 2 * s.kitchen);
    }
  }

  // src/core/economy.js
  var hasLead = (p, s = p.shops[0]) => !!(s == null ? void 0 : s.manager);
  var hasHR = (p, s = p.shops[0]) => !!(s == null ? void 0 : s.hr);
  var workerCount = (p, s) => isOpen(s) && s.server !== false ? 1 + s.hires : 0;
  function newShop(id) {
    return {
      ...beginSite(id),
      step: milestones.length,
      server: true,
      kitchen: 1,
      counter: 1,
      tables: [1, 0, 0, 1, 0, 0],
      wash: 1,
      cooks: 1,
      ready: 3
    };
  }
  function fresh() {
    return {
      shops: [],
      city: cityState(),
      cash: 500,
      till: 0,
      sales: 0,
      orders: 0,
      skill: 0,
      sound: true,
      stamp: Date.now(),
      bag: []
    };
  }
  var dispatchOpen = (p, s) => isOpen(s) && s.id === 0 && level2(p) >= deliveryLevel;
  var passCap = (s) => 5 * s.counter;
  var bagCap = (p) => 3 + Math.floor(p.skill / 2);
  var scale = (cost, lv) => Math.round(cost * (1 + 0.065 * (lv - 1)));
  function fixturePrice(s, key2, rank2, lv, cafes) {
    const base2 = fixtureInfo[key2][2];
    const count = s.tables.filter((t, i) => t || restoring(s, "table", i)).length;
    const multiplier = key2 === "table" && !rank2 ? 1 + 0.35 * count : recruiting(key2) ? 1 + 0.82 * rank2 : 1 + 0.9 * rank2 + 0.4 * rank2 * rank2;
    const plot2 = 1 + 0.52 * s.id;
    const late = recruiting(key2) || !rank2 ? 1 : 1.6 ** Math.max(0, cafes - 1);
    const rush = recruiting(key2) ? 1 : 1 + crewPrice * crews(s);
    return scale(base2 * multiplier * plot2 * rush * late, lv);
  }
  function growthPrice(p, s, base2) {
    if (!s.id) return base2;
    return Math.round(
      base2 * (1 + Math.min(0.38, 0.12 + 0.035 * s.id + 0.16 * p.cash / (base2 * 10 + p.cash)))
    );
  }
  function landPrice(p, v) {
    const { land, open } = pricedPlot(v);
    if (!v.id) return { land, open };
    return {
      land: growthPrice(
        p,
        v,
        scale((350 + land + 240 * v.id * v.id) * (v.id === 1 ? 0.56 : v.id === 2 ? 0.75 : 1), level2(p))
      ),
      open: growthPrice(p, v, scale(150 + open, level2(p)))
    };
  }
  function goals(p, id) {
    const s = p.shops[id - 1];
    if (!s) return [];
    const rows3 = [
      ["Server", Number(s.server !== false), 1, "hr"],
      ["Manager", Number(hasLead(p, s)), 1, "hr"],
      ["Tables", s.tables.filter(Boolean).length, Math.min(6, 2 + id), "Dining"],
      ["Counters", s.counter, id < 3 ? 2 : 3, "Kitchen"],
      ["Staffed stoves", s.cooks, id < 3 ? 2 : 3, "Kitchen"],
      ["HR officer", Number(hasHR(p, s)), 1, "hr"],
      ["Orders served", s.orders, [0, 14, 20, 28, 36, 46, 60][id], null]
    ];
    if (id >= 2) rows3.push(["Caf\xE9 level", cafeLevel(s), 3, null]);
    if (id >= 4) rows3.push(["Interior rank", s.style, id >= 5 ? 3 : 2, "Interior"]);
    return rows3;
  }
  function gate(p, id) {
    const v = venues[id];
    if (!v || p.shops.length !== id || plotInProgress(p)) return "Finish the current plot first";
    const goal = goals(p, id).find(([, n, max]) => n < max);
    if (goal) return goal[0] + " \xB7 " + goal[1] + " / " + goal[2] + " at " + venues[id - 1].name;
    if (id && !p.shops[id - 1].ceo) return "Appoint a CEO for " + venues[id - 1].name;
    if (level2(p) < v.level) return "Serve " + ordersLeft(p, v.level) + " more orders";
    if (p.skill < v.skill) return "Train to skill " + v.skill;
    if (p.sales < v.sales) return "Sell \u20B9" + (v.sales - p.sales) + " more";
    return "";
  }
  function quote(p, s, key2, index) {
    var _a, _b;
    if (key2 === "land")
      return {
        label: "Buy plot",
        cost: venues[index] ? landPrice(p, venues[index]).land : 0,
        lock: gate(p, index)
      };
    const lv = level2(p);
    if (!isOpen(s)) return { label: "Opening", lock: "Finish the opening steps", cost: 0 };
    if (key2 === "skill") {
      const next = skillCourses[p.skill];
      if (!next) return { label: "Training complete", lock: "Master rank", cost: 0 };
      return {
        label: next[0],
        cost: scale(next[2], lv),
        lock: lv < next[1] ? ordersLeft(p, next[1]) + " orders left" : ""
      };
    }
    if (!fixtureInfo[key2]) return { label: "Unavailable", lock: "Unavailable", cost: 0 };
    const r = rank(s, key2, index), info = fixtureInfo[key2];
    const min = {
      kitchen: 2 + r * 2,
      counter: r * 2 + 1,
      table: r === 0 ? 2 : r * 3,
      wash: 2 + r,
      style: r * 5,
      training: hrLevel + r * 3,
      hire: [3, 4, 8, 10][r],
      manager: managerLevel,
      hr: hrLevel,
      server: 1,
      cook: 1,
      delivery: deliveryLevel + r * 3
    }[key2];
    const refit = r >= maxRank(key2) && refinable(key2);
    let lock = expansionLock(p, s, key2, r, index, refit);
    if (!Number.isInteger(r) || r >= maxRank(key2) && !refit) lock = "In service";
    else if (lock || key2 in extras) {
    } else if (lv < min) lock = ordersLeft(p, min) + " orders left";
    else if (key2 === "server" && s.selfServed < helperOrders)
      lock = "Serve " + (helperOrders - s.selfServed) + " more here";
    else if (key2 === "manager" && s.server === false) lock = "Hire a server first";
    else if (key2 === "manager" && !ownsCard(p, "manager")) lock = "Open the manager gift in HR";
    else if (key2 === "delivery" && !dispatchOpen(p, s)) lock = "Tawa House only";
    else if (key2 === "cook" && s.cooks >= s.kitchen) lock = "No vacancy";
    else if (key2 === "kitchen" && s.cooks < s.kitchen) lock = "Hire cook first";
    else if (["hire", "hr", "training"].includes(key2) && !hasLead(p, s)) lock = "Hire manager";
    else if ((key2 === "training" || key2 === "hire" && s.hires > 0) && !hasHR(p, s)) lock = "Hire HR";
    const token = key2 + "-" + (key2 === "table" ? index : r) + "-" + r + (refit ? "-" + refinements(s, key2, index) : "");
    const base2 = Math.round(info[2] * (1 + s.id * 0.52) * (1 + r * 0.82));
    const regular = key2 in coast ? info[2] : fixturePrice(s, key2, r, lv, p.shops.length);
    const cost = ((_a = s.payments) == null ? void 0 : _a[token]) ? ((_b = s.prices) == null ? void 0 : _b[token]) ?? base2 : growthPrice(p, s, Math.round(regular * (refit ? 1.3 + refinements(s, key2, index) * 0.42 : 1)));
    return { label: info[0], cost, lock };
  }
  function buy(p, s, key2, index, free = false, now = clock()) {
    if (!["land", "skill", "training"].includes(key2)) return false;
    const q = quote(p, s, key2, index);
    if (q.lock || !free && p.cash < q.cost) return false;
    const budget = key2 === "land" ? landPrice(p, venues[index]).open : 0;
    if (!free) p.cash -= q.cost;
    if (key2 === "land") {
      const site3 = beginSite(index);
      site3.fitOut = budget;
      p.shops.push(site3);
      const job = { key: "land", id: index, name: "Land", index: 0 };
      if (!free) beginWork(site3, job, now, secondsFor(job, level2(p)));
    } else if (key2 === "skill") p.skill++;
    else s.training++;
    return true;
  }
  function project(p, s, key2, i) {
    if (!s) return null;
    if (!isOpen(s)) {
      if (s.work) return null;
      const task = openingStep(s);
      if (task.key !== key2) return null;
      if (key2 === "table" && i !== void 0) {
        if (!Number.isInteger(i) || s.tables[i] !== 0 || s.payments[task.token] && task.index !== i)
          return null;
        task.index = i;
      }
      return task;
    }
    if (!gridKeys.includes(key2)) return null;
    const q = quote(p, s, key2, i);
    if (q.lock) return null;
    const r = rank(s, key2, i), index = key2 === "table" ? i : r, v = venues[s.id];
    const who = {
      server: crew[5 * s.id],
      manager: v.manager,
      hr: "HR officer",
      cook: "cook " + (r + 1),
      hire: crew[5 * s.id + workerCount(p, s)]
    }[key2];
    const refit = r >= maxRank(key2) && refinable(key2);
    const name = who || names(key2, r, index, refit) || materialName(v, key2, r + 1) || q.label;
    const title2 = who ? "Hire " + who : (key2 === "table" && !r || ["counter", "kitchen"].includes(key2) ? "Build " : "Upgrade to ") + name;
    return {
      id: s.id,
      key: key2,
      index,
      name,
      title: who ? title2 : name,
      rank: r,
      refits: refit ? refinements(s, key2, index) : 0,
      refit,
      cost: q.cost,
      help: fixtureInfo[key2][1],
      token: key2 + "-" + index + "-" + r + (refit ? "-" + refinements(s, key2, index) : "")
    };
  }
  function contribute(p, job, amount, free = false, now = clock()) {
    var _a;
    const s = p.shops[job.id], latest = project(p, s, job.key, job.index);
    if (!latest || latest.token !== job.token || !Number.isInteger(amount) || amount < 1) return null;
    if (((_a = s.prices) == null ? void 0 : _a[latest.token]) === job.cost) latest.cost = job.cost;
    if (job.auto) latest.auto = true;
    const due = balanceDue(s, latest);
    const paid = free ? due : Math.min(amount, p.cash, due);
    if (!paid) return null;
    if (!free) p.cash -= paid;
    if (latest.key === "table" && !isOpen(s)) s.tableChoice = latest.index;
    s.prices ??= {};
    s.prices[latest.token] = latest.cost;
    s.payments[latest.token] = (s.payments[latest.token] || 0) + paid;
    if (paid < due) return { paid, done: false };
    delete s.payments[latest.token];
    delete s.prices[latest.token];
    const seconds = free ? 0 : secondsFor(latest, level2(p), s);
    if (seconds) {
      beginWork(s, latest, now, seconds);
      return { paid, done: true, started: true };
    }
    return { paid, done: true, opened: install(s, latest) };
  }
  function install(s, latest) {
    const { key: key2, index } = latest;
    if (key2 === "land") return false;
    if (latest.refit) {
      s.finish ??= {};
      s.finish[finishKey(key2, index)] = 1 + refinements(s, key2, index);
      s.refits = (s.refits || 0) + 1;
      return false;
    }
    if (key2 in extras) {
      s[key2] = 1;
      if (key2 === "marketing") s.campaign = 90;
      return false;
    }
    if (key2 === "table") {
      s.tables[index]++;
      delete s.tableChoice;
    } else if (key2 === "cook") s.cooks++;
    else if (key2 === "manager" || key2 === "hr") s[key2] = true;
    else if (key2 === "hire") s.hires++;
    else if (key2 === "server") {
      s.server = true;
      if (!s.id) s.lesson = "stock";
    } else s[key2]++;
    const setup4 = !isOpen(s);
    if (setup4) {
      if (s.soloOpening && key2 === "counter") s.kitchen = s.wash = 1;
      s.step++;
    }
    return setup4 && isOpen(s);
  }
  function finishWork(s, work = s.work) {
    var _a, _b;
    if (work === s.work) {
      s.work = (_a = s.more) == null ? void 0 : _a.shift();
      if (!s.work) delete s.work;
    } else s.more = s.more.filter((w) => w !== work);
    if (!((_b = s.more) == null ? void 0 : _b.length)) delete s.more;
    return install(s, work.job);
  }
  function credit(p, s, amount, delivery2 = false) {
    if (s.ceo) {
      amount = Math.round(amount * (s.ceo === 1 ? 1.15 : 1.05));
      p.cash += amount;
      s.remitted = (s.remitted || 0) + amount;
    } else p.till += amount;
    p.sales += amount;
    s.sales += amount;
    if (delivery2) s.deliveries++;
    else {
      p.orders++;
      s.orders++;
      const c = p.city;
      if ((c == null ? void 0 : c.leads.length) >= 2 && c.crates < 24) {
        c.packed += s.ceo === 2 ? 2 : 1;
        if (c.packed >= 5) {
          c.crates++;
          c.packed -= 5;
        }
      }
    }
    return amount;
  }
  function sample(lv, full2 = false) {
    const p = fresh();
    p.orders = levelOrders[lv - 1];
    p.skill = skillCourses.filter((c) => c[1] <= lv).length;
    p.sales = p.orders * 56;
    p.cash = p.sales;
    p.shops = venues.filter((v) => v.level <= lv).map((v) => {
      const s = newShop(v.id);
      s.manager = lv >= managerLevel;
      s.hr = lv >= hrLevel;
      s.hires = Number(s.manager) + Number(lv >= 8);
      if (full2)
        Object.assign(s, {
          kitchen: 3,
          cooks: 3,
          counter: 3,
          tables: Array(6).fill(3),
          style: 3,
          wash: 3,
          training: 4,
          hires: 4,
          delivery: 3
        });
      return s;
    });
    p.shops[0].orders = p.orders;
    p.shops[0].sales = p.sales;
    return p;
  }

  // src/core/requirements.js
  var row2 = (title2, n, need, how, go2, money2 = false) => ({
    title: title2,
    n: Number(n),
    need: Number(need),
    done: Number(n) >= Number(need),
    how,
    go: go2,
    money: money2
  });
  var orders = (p, lv) => row2(
    "Orders served in total",
    p.orders,
    levelOrders[lv - 1] || 0,
    "Serve " + Math.max(0, (levelOrders[lv - 1] || 0) - p.orders) + " more guests at any caf\xE9.",
    { to: "visit" }
  );
  var filled = (s) => s.tables.filter(Boolean).length;
  function landNeeds(p, id) {
    const v = venues[id], prev = venues[id - 1], s = p.shops[id - 1], rows3 = [];
    if (id > p.shops.length)
      rows3.push(
        row2(
          "Restaurants before this one",
          p.shops.length,
          id,
          "Plots open in order. Plot " + (p.shops.length + 1) + " is next.",
          {
            to: "land",
            id: p.shops.length
          }
        )
      );
    if (s) {
      if (!isOpen(s) || plotInProgress(p))
        rows3.push(
          row2(
            "Open " + prev.name,
            s.step,
            openingPlan(s).length + Number(!!s.work),
            "Finish its opening steps.",
            { to: "visit", id: id - 1 }
          )
        );
      for (const [title2, n, need, section] of goals(p, id))
        rows3.push(
          row2(
            title2 + " at " + prev.name,
            n,
            need,
            section === "hr" ? "Recruit in HR & skills." : section ? "Build it in the " + section + " tab." : "Keep serving guests there.",
            section === "hr" ? { to: "hr", id: id - 1 } : section ? { to: "build", id: id - 1, tab: section } : { to: "visit", id: id - 1 }
          )
        );
      rows3.push(
        row2("CEO for " + prev.name, !!s.ceo, 1, "Appoint a CEO once the goals above are done.", {
          to: "ceo",
          id: id - 1
        })
      );
    }
    if (id) {
      rows3.push(orders(p, v.level));
      if (v.skill)
        rows3.push(
          row2("Company skill", p.skill, v.skill, "Take the next course in HR & skills.", {
            to: "item",
            item: { key: "skill" }
          })
        );
      if (v.sales)
        rows3.push(
          row2("Lifetime sales", p.sales, v.sales, "Every meal you sell counts.", { to: "visit" }, true)
        );
    }
    return rows3;
  }
  var leaders = (p, need) => {
    const id = p.shops.findIndex((s) => !s.ceo);
    return row2("Caf\xE9s with a CEO", cafeCount(p), need, "Appoint CEOs for your caf\xE9s in City operations.", {
      to: id >= 0 ? "ceo" : "land",
      id: id >= 0 ? id : p.shops.length
    });
  };
  var neighbour = (c, k) => typeof k === "number" ? row2("Build " + districts[k].title, c.built > k, 1, "It stands next to this plot.", {
    to: "city",
    page: "site-" + Math.max(k, c.built)
  }) : row2("Build " + places[k].title, placeBuilt(c, k), 1, "It stands next to this plot.", {
    to: "city",
    page: "place-" + k
  });
  function placeNeeds(p, key2) {
    const c = p.city, d = places[key2], rows3 = d.after.map((k) => neighbour(c, k));
    if (c.site && c.site.key !== key2)
      rows3.push(
        row2("Finish " + places[c.site.key].title, 0, 1, "The crew builds one place at a time.", {
          to: "city",
          page: "place-" + c.site.key
        })
      );
    return [...rows3, leaders(p, d.cafes)];
  }
  function districtNeeds(p, i) {
    const c = p.city, d = districts[i], rows3 = [];
    if (i > 0) {
      const prev = districts[i - 1].title;
      rows3.push(
        row2("Build " + prev, c.built, i, "Districts open in order.", {
          to: "city",
          page: "site-" + Math.min(i - 1, c.built)
        })
      );
      rows3.push(
        row2("CEO for " + prev, c.leads.length, i, "Appoint a CEO after building it.", {
          to: "city",
          page: c.built === i ? 5 + i : void 0
        })
      );
    }
    if (districtAfter[i]) rows3.push(neighbour(c, districtAfter[i]));
    rows3.push(leaders(p, d.cafes));
    if (d.trades)
      rows3.push(
        row2("Exports shipped", c.exports, d.trades, "Send exports from West Port.", {
          to: "city",
          page: "trade"
        })
      );
    return rows3;
  }
  function upgradeNeeds(p, s, key2, index) {
    const id = s.id, here = (tab2) => ({ to: "build", id, tab: tab2 }), hr2 = { to: "hr", id }, visit2 = { to: "visit", id };
    if (!isOpen(s))
      return [
        row2("Opening steps", s.step, openingPlan(s).length, "Finish opening this caf\xE9 first.", visit2)
      ];
    if (key2 === "skill") {
      const next = skillCourses[p.skill];
      return next ? [orders(p, next[1])] : null;
    }
    if (!fixtureInfo[key2]) return null;
    const r = rank(s, key2, index), refit = r >= maxRank(key2) && refinable(key2), local2 = cafeLevel(s);
    if (!Number.isInteger(r) || r >= maxRank(key2) && !refit) return null;
    const rows3 = [], add2 = (...a) => rows3.push(row2(...a));
    const level4 = (need) => add2("Caf\xE9 level", local2, need, "Serve 18 orders here for each level.", visit2), count = (title2, n, need, tab2) => add2(title2, n, need, "Build it in the " + tab2 + " tab.", here(tab2)), manager = () => add2("Manager", !!s.manager, 1, "Recruit in HR & skills.", hr2), officer = () => add2("HR officer", !!s.hr, 1, "Recruit in HR & skills.", hr2);
    if (busy(s, key2, index))
      add2("Current work on this item", 0, 1, "The crew finishes this on its own.", visit2);
    if (refit) {
      level4(nextRefit(s, key2, index));
      if (key2 !== "style") count("Interior rank", s.style, 3, "Interior");
      officer();
    }
    if (key2 === "table" && r >= 3) {
      level4(4);
      count("Interior rank", s.style, 2, "Interior");
      count("Cooks", s.cooks, 2, "Kitchen");
      count("Counters", s.counter, 2, "Kitchen");
    }
    if (key2 === "style" && r >= 2) {
      count("Tables", filled(s), 3, "Dining");
      manager();
    }
    if (key2 === "marketing") {
      officer();
      count("Tables at rank 2", s.tables.filter((t) => t >= 2).length, 2, "Dining");
    }
    if (key2 === "restroom") {
      manager();
      count("Tables", filled(s), 2, "Dining");
    }
    if (key2 in coast) {
      if (id) add2("Start from Tawa House", 0, 1, "The beach belongs to your first caf\xE9.", { to: "shore" });
      const need = coastCafes[key2];
      add2(
        "Caf\xE9s at level 3 with a server",
        readyCafes(p),
        need,
        "Keep serving, or open another caf\xE9.",
        p.shops.length < need ? { to: "land", id: p.shops.length } : visit2
      );
      const before = coastAfter[key2];
      if (before)
        add2(coast[before][0], !!s[before], 1, "Build this first.", {
          to: "item",
          id,
          item: { key: before }
        });
    }
    if (key2 in extras) return merge2(rows3);
    rows3.push(
      orders(
        p,
        {
          kitchen: 2 + r * 2,
          counter: r * 2 + 1,
          table: r === 0 ? 2 : r * 3,
          wash: 2 + r,
          style: r * 5,
          training: hrLevel + r * 3,
          hire: [3, 4, 8, 10][r],
          manager: managerLevel,
          hr: hrLevel,
          server: 1,
          cook: 1,
          delivery: deliveryLevel + r * 3
        }[key2]
      )
    );
    if (key2 === "server")
      add2("Orders you served here", s.selfServed, helperOrders, "Bring meals to guests yourself.", visit2);
    if (key2 === "manager") {
      add2("Server", s.server !== false, 1, "Hire a server first.", hr2);
      add2("Manager gift", ownsCard(p, "manager"), 1, "Open the free gift in HR & skills.", hr2);
    }
    if (key2 === "delivery")
      add2("Courier service", dispatchOpen(p, s), 1, "Only Tawa House sends parcels.", visit2);
    if (key2 === "cook") count("Stoves for this cook", s.kitchen, s.cooks + 1, "Kitchen");
    if (key2 === "kitchen")
      add2("Cooks for your stoves", s.cooks, s.kitchen, "Hire a cook in HR & skills.", hr2);
    if (["hire", "hr", "training"].includes(key2)) manager();
    if (key2 === "training" || key2 === "hire" && s.hires > 0) officer();
    return merge2(rows3);
  }
  function merge2(rows3) {
    return rows3.filter(
      (a, i) => !rows3.some((b, j) => b.title === a.title && (b.need > a.need || b.need === a.need && j < i))
    );
  }
  var missing = (rows3) => rows3.filter((r) => !r.done).length;

  // src/ui/needs.js
  function travel(m, go2) {
    var _a;
    const id = go2.id ?? ((_a = m.s) == null ? void 0 : _a.id) ?? 0;
    if (go2.to === "till") m.collect();
    else if (go2.to === "land") m.go("expand", void 0, void 0, go2.id);
    else if (go2.to === "ceo") m.go("city", void 0, void 0, id);
    else if (go2.to === "city") m.go("city", void 0, void 0, go2.page);
    else if (go2.to === "item") m.go("item", id, null, go2.item);
    else if (go2.to === "shore") m.go("shore", 0);
    else if (go2.to === "hr") m.go("hr", id);
    else if (go2.to === "build") m.go("build", id, go2.tab);
    else m.visit(id);
  }
  function checklist(m, needs, cost = 0) {
    const { host, p, free } = m, rows3 = [...needs];
    if (cost && !free)
      rows3.push({
        title: "Money in your wallet",
        n: Math.min(p.cash, cost),
        need: cost,
        done: p.cash >= cost,
        money: true,
        how: p.till ? "Collect " + money(p.till) + " waiting in the till." : "Serve guests to earn " + money(cost - p.cash) + " more.",
        go: { to: p.till ? "till" : "visit" }
      });
    if (!rows3.length) return true;
    const left = missing(rows3);
    const box2 = element(host, "section", "needs" + (left ? "" : " open"), "");
    element(
      box2,
      "b",
      "needs-title",
      left ? icon("lock") + "To unlock \xB7 " + (rows3.length - left) + " of " + rows3.length + " done" : icon("check") + "Ready \xB7 All " + rows3.length + " done"
    );
    element(
      box2,
      "div",
      "bar",
      '<i style="width:' + 100 * (rows3.length - left) / rows3.length + '%"></i>'
    );
    const show2 = (r, n) => r.money ? money(n) : n.toLocaleString("en-US");
    for (const r of rows3)
      if (!r.done)
        card(
          box2,
          r.title,
          r.how,
          r.need > 1 ? show2(r, r.n) + " / " + show2(r, r.need) : "To do",
          r.go ? () => travel(m, r.go) : null,
          "next"
        ).className += " need";
    const done2 = rows3.filter((r) => r.done);
    if (done2.length)
      copy(
        box2,
        done2.map((r) => "\u2713 " + r.title + (r.need > 1 ? " " + show2(r, r.need) : "")).join(" &nbsp; ")
      ).className = "needs-done";
    return !left;
  }

  // src/ui/items.js
  function canPlace(s, i) {
    if (!s || s.tables[i] || restoring(s, "table", i)) return false;
    if (isOpen(s)) return true;
    if (s.work) return false;
    const job = openingStep(s);
    return job.key === "table" && (!s.payments[job.token] || job.index === i);
  }
  function pickFixture(p, s, x, z) {
    const v = venues[s.id], u = x - v.x, t = z - v.z;
    if (clearing(s)) return null;
    for (let i = 0; i < s.tables.length; i++)
      if (s.tables[i]) {
        const [a, b] = seatAt(v, i);
        if (Math.abs(u - a) < Math.max(1.14, tableWidth(v, s.tables[i]) * 0.5) && Math.abs(t - b) < 0.88)
          return { key: "table", index: i };
      }
    for (const key2 of ["kitchen", "counter"]) {
      if (fixturesAt(s, key2).some(([a, b]) => Math.abs(u - a) < 1.8 && Math.abs(t - b) < 0.82))
        return { key: key2 };
    }
    if (s.wash && Math.abs(u + 8) < 0.94 && Math.abs(t + 2.85) < 0.93) return { key: "wash" };
    if (dispatchOpen(p, s) && Math.abs(u - 8) < 1.12 && Math.abs(t + 6.4) < 1.1)
      return { key: "delivery" };
    if (s.counter && Math.abs(u - 8) < 0.97 && Math.abs(t + 2.85) < 0.86) return { key: "till" };
    return null;
  }
  function coastAt(s, x, z) {
    if (!(s == null ? void 0 : s.beach)) return "beach";
    if (z < -20.5) return x > 14 ? "lighthouse" : x > 9.5 ? "pier" : x > -9 ? "floating" : "boats";
    if (x > 32) return "kiosk";
    if (x < -10.5 && x > -18) return "boats";
    if (x > 10.5 && x < 13.5) return "pier";
    if (x < -18) return s.poolPlot ? "pool" : "poolPlot";
    return x > 13 ? "lodge" : "terrace";
  }
  function itemPanel(m, item) {
    var _a;
    const { p, s, host, free } = m, { key: key2, index } = item, v = venues[s.id];
    if (key2 === "till") {
      card(host, "Shared till", "Sales from all restaurants", money(p.till), null, "cash");
      button(host, "Collect sales", m.collect, "wide hot");
      return;
    }
    const r = rank(s, key2, index), table3 = key2 === "table", lot2 = key2 === "style";
    const course = key2 === "skill", person2 = ["cook", "server", "manager", "hr", "hire", "training", "skill", "marketing"].includes(key2);
    const name = table3 ? "Table " + (index + 1) : lot2 ? v.name : course ? ((_a = skillCourses[p.skill]) == null ? void 0 : _a[0]) || "Company skill" : fixtureInfo[key2][0];
    const top = course ? skillCourses.length : maxRank(key2), at = course ? p.skill : r;
    element(
      host,
      "small",
      "",
      at ? "Level " + Math.min(at, top) + " of " + top : person2 || key2 in extras ? "Not started" : "Empty position"
    );
    element(host, "h2", "", name);
    if (lot2) {
      copy(
        host,
        "Restaurant reputation " + reputation(s) + " / 5 \xB7 " + s.orders + " orders served. Regular meal " + money(orderValue(p, s)) + "."
      );
      button(host, "View restaurant", () => m.watch("room"));
      button(host, "Walk here", () => m.visit(s.id));
    }
    if (table3 && r) copy(host, "Current table bonus \xB7 " + 18 * (r - 1) + "% per meal");
    if (table3 && r)
      copy(
        host,
        r + " seat" + (r === 1 ? "" : "s") + " \xB7 " + (r < 4 ? "Next upgrade adds one seat." : "Premium four-seat booth. Further refits improve earnings.")
      );
    if (lot2)
      copy(host, "Caf\xE9 level " + cafeLevel(s) + " \xB7 Earn levels with orders, staff and facilities.");
    const needs = upgradeNeeds(p, s, key2, index);
    if (!needs) {
      copy(host, "Complete. Nothing left to buy here.");
      button(host, "Back to game", m.close);
      return;
    }
    const job = project(p, s, key2, index);
    const q = quote(p, !isOpen(s) && r ? { ...s, step: openingPlan(s).length } : s, key2, index);
    const can = !!job && (!table3 || r || canPlace(s, index));
    const amount = job ? balanceDue(s, job) : q.cost;
    const seconds = free ? 0 : secondsFor(job || { id: s.id, key: key2, index, rank: r }, level2(p), s);
    const extra = free || recruiting(key2) ? 0 : crews(s);
    if (extra)
      copy(
        host,
        extra + (extra > 1 ? " jobs are" : " job is") + " already running here, so this one costs " + Math.round(100 * crewPrice * extra) + "% more and takes " + Math.round(100 * crewTime * extra) + "% longer."
      ).className = "crew-note";
    const next = (job == null ? void 0 : job.refit) ? "Refit " + (1 + refinements(s, key2, index)) + " \xB7 +3% base earnings" : !person2 && materialName(v, key2, r + 1) || name;
    const gain = (job == null ? void 0 : job.refit) ? "Caf\xE9 improvement" : table3 ? r ? r + 1 + " seats \xB7 +18% per order" : "Seats one more guest" : course ? "Improves movement, sales and cooking across the property." : fixtureInfo[key2][1];
    if (q.lock && isOpen(s)) {
      card(
        host,
        (at ? "Next \xB7 " : "") + next,
        gain,
        q.cost ? free ? "Free" : money(q.cost) : "",
        null,
        "lock"
      );
      checklist(m, needs, q.cost);
    }
    if (can || !q.lock && (isOpen(s) || r)) {
      const label = (job == null ? void 0 : job.refit) ? "Premium refit" : table3 ? r ? "Upgrade table" : "Build table" : lot2 ? "Upgrade interior" : r ? "Upgrade " + name.toLowerCase() : (person2 ? "Hire " : "Build ") + name.toLowerCase();
      card(
        host,
        next,
        gain + " \xB7 " + durationText(seconds),
        free ? "Free" : money(amount),
        null,
        table3 ? "table" : "build",
        can
      );
      if (can && !free && amount > p.cash && isOpen(s)) checklist(m, needs, amount);
      if (can && !free && amount > p.cash && !s.manager && isOpen(s)) {
        if (p.till) button(host, "Collect " + money(p.till), m.collect, "wide hot");
      } else if (can) {
        copy(
          host,
          table3 && !isOpen(s) ? "Tap Build table. Your character walks over and pays automatically." : "Tap below to walk to this spot. Stay on the gold grid to pay."
        );
        button(host, label + " \xB7 " + (free ? "Free" : money(amount)), () => m.walk(job), "wide hot").id = "confirmJob";
      }
    }
    if (!q.lock && ["skill", "training"].includes(key2)) {
      const b = button(
        host,
        "Start training \xB7 " + (free ? "Free" : money(q.cost)),
        () => m.pay(key2, index),
        "wide hot"
      );
      b.disabled = !free && p.cash < q.cost;
      checklist(m, needs, q.cost);
    }
    if (!can && !isOpen(s)) checklist(m, needs);
    if (isOpen(s) && !refitting(s, key2) && !restoring(s, "style") && ["kitchen", "counter"].includes(key2))
      button(
        host,
        key2 === "kitchen" ? "Pick up food" : "Stock the counter",
        () => m.route(firstAt(v, key2, key2 === "kitchen" ? 1.26 : -1.26))
      );
    if (key2 === "kitchen") button(host, "Watch the cook", () => m.watch("kitchen"));
    button(host, "Back to game", m.close);
  }

  // src/content/engagement.js
  var ranks = [
    ["Street Corner", 0],
    ["Caf\xE9 Lane", 2],
    ["Courtyard Quarter", 5],
    ["Market Town", 9],
    ["Harbour City", 14],
    ["Skyline City", 19],
    ["Metropolis", 24]
  ];
  var streetRank = 2;
  var goalsFrom = 3;
  var vipFrom = 4;
  var stampCard = 7;
  var sum = (list, fn) => list.reduce((n, x) => n + fn(x), 0);
  var upgrades = (s) => sum(s.tables, (n) => n) + s.kitchen + s.cooks + s.counter + s.wash + s.style + s.training + s.hires + s.delivery + (s.refits || 0);
  var stats = {
    orders: (p) => p.orders,
    sales: (p) => p.sales,
    vip: (p) => sum(p.shops, (s) => s.vipOrders || 0),
    build: (p) => sum(p.shops, upgrades),
    parcels: (p) => sum(p.shops, (s) => s.deliveries || 0),
    cargo: (p) => p.city.imports + p.city.exports,
    cafes: (p) => p.shops.filter((s) => s.server !== false && s.cooks).length,
    ceos: (p) => p.shops.filter((s) => s.ceo).length,
    districts: (p) => p.city.leads.length,
    places: (p) => placeKeys.filter((key2) => placeBuilt(p.city, key2)).length,
    rounds: (p) => {
      var _a;
      return ((_a = p.club) == null ? void 0 : _a.rounds) || 0;
    }
  };
  var medals = [
    ["orders", "cash", "Meals served", [25, 100, 300, 700, 1200]],
    ["vip", "team", "VIP guests", [5, 25, 75, 200]],
    ["build", "build", "Improvements", [15, 45, 90, 160]],
    ["cafes", "open", "Caf\xE9s open", [2, 4, 6]],
    ["ceos", "hr", "CEOs appointed", [1, 3, 6]],
    ["districts", "plot", "City districts", [1, 3, 6]],
    ["places", "open", "Town places opened", [2, 5, 8]],
    ["cargo", "chart", "Voyages completed", [2, 8, 20]],
    ["parcels", "next", "Courier parcels", [5, 20, 60]],
    ["rounds", "walk", "Street visits", [3, 12, 30]]
  ];

  // src/core/engagement.js
  var today = (d = /* @__PURE__ */ new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  function club(p) {
    return p.club ??= { day: "", tasks: [], stamps: 0, cards: 0, medals: {}, rounds: 0, seen: [] };
  }
  var cityPoints = (p) => stats.cafes(p) + stats.ceos(p) + 2 * stats.districts(p) + stats.places(p);
  var cityRank = (p) => ranks.filter(([, need]) => cityPoints(p) >= need).length;
  function nextRank(p) {
    const next = ranks[cityRank(p)];
    return next ? { name: next[0], points: cityPoints(p), need: next[1] } : null;
  }
  var streetOpen = (p) => cityRank(p) >= streetRank;
  var strollOpen = (p) => runtime.sandbox || streetOpen(p);
  var unit2 = (p) => Math.max(20, ...p.shops.map((s) => orderValue(p, s)));
  var tidy = (n) => n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50;
  function choices(p) {
    const lv = level2(p), open = p.shops.filter((s) => s.server !== false && s.cooks);
    const list = [["sales", tidy(unit2(p) * (8 + lv * 0.8))]];
    if (lv >= vipFrom) list.push(["vip", 2 + Math.floor(lv / 8)]);
    if (open.some((s) => s.tables.some((r) => r < 4))) list.push(["build", 2]);
    if (lv >= 10) list.push(["parcels", 1]);
    if (portOpen(p.city)) list.push(["cargo", 2]);
    if (streetOpen(p) && sights(p).length) list.push(["rounds", Math.min(3, sights(p).length)]);
    return list;
  }
  var goalsOpen = (p) => p.orders >= goalsFrom && !!p.shops.length;
  function refreshGoals(p, day = today()) {
    if (!goalsOpen(p)) return false;
    const c = club(p);
    if (day <= c.day) return false;
    const first = !c.day && level2(p) < vipFrom;
    c.day = day;
    c.seen = [];
    const list = choices(p), start = [...day].reduce((n, ch) => n * 7 + ch.charCodeAt(0), 0) % list.length;
    const picks = first ? [
      ["orders", 5],
      ["sales", tidy(unit2(p) * 4)],
      ["build", 1]
    ] : [["orders", 8 + 2 * level2(p)], list[start], list[(start + 1) % list.length]];
    c.tasks = picks.map(([key2, need]) => ({ key: key2, need, from: stats[key2](p), reward: tidy(unit2(p) * 3) }));
    return true;
  }
  var taskCount = (p, t) => Math.max(0, Math.min(t.need, stats[t.key](p) - t.from));
  var taskReady = (p, t) => !t.claimed && taskCount(p, t) >= t.need;
  var cardReward = (p) => tidy(unit2(p) * 20);
  function claimTask(p, i) {
    const c = club(p), t = c.tasks[i];
    if (!t || !taskReady(p, t)) return null;
    t.claimed = true;
    let paid = t.reward, card2 = false;
    if (c.tasks.every((x) => x.claimed)) {
      c.stamps++;
      if (c.stamps >= stampCard) {
        c.stamps = 0;
        c.cards++;
        card2 = true;
        paid += cardReward(p);
      }
    }
    p.cash += paid;
    return { paid, card: card2, stamped: c.tasks.every((x) => x.claimed) };
  }
  function medalState(p, [key2, , , tiers]) {
    const tier = club(p).medals[key2] || 0, n = stats[key2](p), need = tiers[tier];
    return { tier, n, need, max: tiers.length, ready: need !== void 0 && n >= need };
  }
  var medalReward = (p, tier) => tidy(unit2(p) * 5 * (tier + 1));
  function claimMedal(p, key2) {
    const row3 = medals.find((m) => m[0] === key2);
    if (!row3) return 0;
    const { tier, ready } = medalState(p, row3);
    if (!ready) return 0;
    const paid = medalReward(p, tier);
    club(p).medals[key2] = tier + 1;
    p.cash += paid;
    return paid;
  }
  function waiting(p) {
    if (!goalsOpen(p)) return 0;
    return club(p).tasks.filter((t) => taskReady(p, t)).length + medals.filter((m) => medalState(p, m).ready).length;
  }
  var sights = (p) => [
    ...p.city.leads.map((_, i) => i),
    ...placeKeys.filter((key2) => placeBuilt(p.city, key2))
  ];
  var toVisit = (p) => sights(p).filter((id) => !club(p).seen.includes(id));
  var sightName = (id) => (typeof id === "number" ? districts[id] : places[id]).title;
  function greet(p, id) {
    const c = club(p);
    if (!streetOpen(p) || !toVisit(p).includes(id)) return 0;
    c.seen.push(id);
    c.rounds++;
    const paid = tidy(unit2(p) * 1.5);
    p.cash += paid;
    return paid;
  }

  // src/sim/grid.js
  var distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  var gap = 0.71;
  function fixtures(p, s) {
    const blocks2 = [];
    function rect2(x, z, w, d) {
      blocks2.push([x - w / 2 - 0.34, z - d / 2 - 0.34, x + w / 2 + 0.34, z + d / 2 + 0.34]);
    }
    if (s.kitchen) rect2(0, -8.46, 17.9, 1.9);
    if (s.style > 1) for (const side of [-1, 1]) rect2(side * 11.25, 0, 0.36, 18.4);
    for (const [x, z] of fixturesAt(s, "kitchen")) rect2(x, z, 3.55, 1.13);
    for (const [x, z] of fixturesAt(s, "counter")) rect2(x, z, 3.39, 1.13);
    if (s.wash) rect2(-8, -2.85, 1.52, 1.24);
    if (s.counter) rect2(8, -2.85, 1.5, 1.24);
    if (s.restroom) rect2(-8.25, wcZ(s), 1.64, 1.58);
    if (hasLead(p, s) || s.counter) rect2(-8, -6.8, 2, 3.6);
    if (dispatchOpen(p, s)) rect2(8, -6.8, 1.62, 2);
    s.tables.forEach((rank2, i) => {
      if (!rank2) return;
      const [x, z] = seatAt(venues[s.id], i);
      rect2(x, z, tableWidth(venues[s.id], rank2), 1.23);
      if (rank2 === 4) {
        for (const side of [-1, 1]) rect2(x, z + side * 0.9, 2.08, 0.66);
        return;
      }
      rect2(x, z - 0.9, rank2 >= 3 ? rank2 * 0.79 : rank2 === 2 ? 1.55 : 1.32, 0.72);
    });
    for (const { job } of works(s)) {
      if (!["kitchen", "counter", "table", "wash"].includes(job.key)) continue;
      const v = venues[s.id], at = siteFor(job).at;
      rect2(at.x - v.x, at.z - v.z, job.key === "table" ? 1.8 : job.key === "wash" ? 1.52 : 3.5, 1.22);
    }
    return blocks2;
  }
  function clearFloor(shop, x, z) {
    for (const b of shop.blocks) if (x > b[0] && z > b[1] && x < b[2] && z < b[3]) return false;
    return true;
  }
  function overWater(s, x, z) {
    if (s.pier && Math.abs(x - 11.8) < 0.85 && z > -33) return true;
    if (s.boats && Math.abs(x + 14.5) < 0.7 && z > -27) return true;
    if (s.floating && x > 4 && x < 11.8 && Math.abs(z + 28) < 0.7) return true;
    return !!s.lighthouse && x > 11.8 && x < 20.4 && Math.abs(z + 31.5) < 0.7;
  }
  function walkable(sim, x, z) {
    if (Math.abs(x) > 38.45 || z > 40.3) return false;
    if (z < -8) {
      const s = sim.p.shops[0];
      if (!(s == null ? void 0 : s.beach) || x < -34.5) return false;
      if (z < -19.6) return overWater(s, x, z);
      if (s.kiosk && x > 33 && z < -14.6) return false;
      if (s.pool && x < -20.5 && x > -29.5 && z < -12 && z > -18) return false;
      if (s.lodge && x > 15 && x < 31 && z < -13.3) return false;
      if (s.terrace && Math.abs(x) < 10.4) {
        if (Math.abs(z + 12.72) < 0.35 && Math.abs(x) > 1.6) return false;
        const u = Math.abs(Math.abs(Math.abs(x) - 6) - 3);
        if (u < 1.6 && z > -15.7 && z < -13.5) return false;
        if (u < 1.6 && z < -17.1) return false;
      }
      return true;
    }
    const v = originOf(x, z);
    if (!v) return true;
    const shop = sim.shifts[v.id];
    return !!shop && !clearing(shop.s) && clearFloor(shop, x - v.x, z - v.z);
  }
  var dirs = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1]
  ];
  function makeGrid(test, left, top, w, h) {
    const cells2 = new Uint8Array(w * h);
    const coord = (i) => ({ x: left + i % w * 0.5, z: top + Math.floor(i / w) * 0.5 });
    const index = (a) => Math.round((a.x - left) * 2) + w * Math.round((a.z - top) * 2);
    for (let i = 0; i < cells2.length; i++) {
      const p = coord(i);
      if (i % w > 0 && i % w < w - 1 && i >= w && i < cells2.length - w && test(p.x, p.z)) cells2[i] = 1;
    }
    const queue = new Int32Array(w * h), parent = new Int32Array(w * h);
    function closest(a) {
      let id = index(a);
      if (cells2[id] && distance(a, coord(id)) <= 0.36) return id;
      let best = Infinity;
      for (let i = 0; i < cells2.length; i++)
        if (cells2[i]) {
          const r = distance(a, coord(i));
          if (r < best) {
            best = r;
            id = i;
          }
        }
      return id;
    }
    function find(a, b, others = []) {
      let start = closest(a), end = closest(b);
      if (start === end) return [coord(start)];
      parent.fill(-1);
      for (const o of others)
        if (o !== a) {
          const mid = index(o);
          for (let i = -2; i <= 2; i++)
            for (let j = -2; j <= 2; j++) {
              let k = mid + i * w + j;
              if (cells2[k] && distance(o, coord(k)) < gap + 0.085) parent[k] = -2;
            }
        }
      parent[start] = start;
      queue[0] = start;
      let last3 = 1, nearest = start, d = Infinity;
      for (let t = 0; t < last3; t++) {
        let i = queue[t];
        const delta = (i % w - end % w) ** 2 + (Math.floor(i / w) - Math.floor(end / w)) ** 2;
        if (delta < d) {
          nearest = i;
          d = delta;
        }
        if (i === end) break;
        for (const [dx, dz] of dirs) {
          const j = i + dx + dz * w;
          if (!cells2[j] || parent[j] !== -1) continue;
          if (dx && dz && (!cells2[i + dx] || !cells2[i + dz * w] || parent[i + dx] === -2 || parent[i + dz * w] === -2))
            continue;
          parent[j] = i;
          queue[last3++] = j;
        }
      }
      const out = [];
      for (let i = nearest, step = 0; i !== start; i = parent[i]) {
        if (i - parent[i] !== step) out.push(coord(i));
        step = i - parent[i];
      }
      return out.reverse();
    }
    return { find, closest: (a) => coord(closest(a)) };
  }
  function resetGrid(sim) {
    for (const sh of sim.shifts) {
      const v = sh.v;
      sh.blocks = fixtures(sim.p, sh.s);
      sh.grid = makeGrid((x, z) => clearFloor(sh, x - v.x, z - v.z), v.x - 9.5, v.z - 9.5, 39, 39);
      for (const w of sh.workers) w.path = null;
    }
    sim.grid = makeGrid((x, z) => walkable(sim, x, z), -39.5, -34.5, 159, 152);
    sim.player.path = null;
  }

  // src/sim/navigation.js
  function actor(point, kind2, id) {
    return { ...point, kind: kind2, id, angle: 0, gait: 0, phase: 0, load: 0, blocked: 0, task: "Ready" };
  }
  function face(o, a, dt) {
    let d = a - o.angle;
    o.angle += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 15));
  }
  function startMotion(o) {
    o.lastX = o.x;
    o.lastZ = o.z;
  }
  function endMotion(o, dt) {
    if (!(dt > 0)) return;
    const dx = o.x - o.lastX, dz = o.z - o.lastZ, d = Math.hypot(dx, dz);
    if (!Number.isFinite(o.gait)) o.gait = 0;
    o.gait += (Math.min(1, d / dt / 2.25) - o.gait) * (1 - Math.exp(-dt * 19));
    o.phase += d * (2 * Math.PI / 1.52);
    if (d > 1e-3) face(o, Math.atan2(dx, dz), dt);
  }
  function obstacle(group2, o, x, z, margin = gap) {
    for (const a of group2) if (o !== a && (a.x - x) ** 2 + (a.z - z) ** 2 < margin * margin) return a;
  }
  var angles = [0, 0.39, -0.39, 0.85, -0.85, 1.22, -1.22, 1.52, -1.52];
  function move(sim, o, dx, dz, others, slip = true) {
    for (const r of angles) {
      const u = o.x + dx * Math.cos(r) + dz * Math.sin(r), v = o.z + dz * Math.cos(r) - dx * Math.sin(r);
      if (walkable(sim, u, v) && !obstacle(others, o, u, v)) {
        o.x = u;
        o.z = v;
        return true;
      }
      if (!slip) break;
    }
    return false;
  }
  function clearLine(sim, a, b) {
    const n = Math.ceil(distance(a, b) / 0.1);
    for (let i = 1; i <= n; i++)
      if (!walkable(sim, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
    return true;
  }
  function follow(sim, o, to, grid, others, speed, dt, range = 0.28) {
    var _a;
    if (o.yieldUntil > sim.time) return false;
    const d = distance(o, to);
    if (d < range) {
      o.path = null;
      return true;
    }
    const retry = (o.retry || 0) <= sim.time && (o.stall > 0.29 || !((_a = o.path) == null ? void 0 : _a.length));
    if (o.to !== to || retry || !o.path) {
      o.to = to;
      o.path = grid.find(o, to, o.stall > 0.12 ? others : []);
      if (o.path.length && !clearLine(sim, o, o.path[0])) o.path.unshift(grid.closest(o));
      o.retry = sim.time + 0.46;
      o.stall = 0;
    }
    while (o.path.length && distance(o, o.path[0]) < 0.11) o.path.shift();
    const next = o.path[0] || to;
    let before = distance(o, next);
    const k = Math.min(1, speed * dt / Math.max(1e-3, before));
    move(sim, o, (next.x - o.x) * k, (next.z - o.z) * k, others);
    if (before - distance(o, next) < speed * dt * 0.3) o.stall = (o.stall || 0) + dt;
    else o.stall = 0;
    return distance(o, to) < range;
  }
  function giveWay(sim, blocker, g2, dx, dz, people3, dt, depth = 0) {
    if (blocker.movedAt === sim.time || depth > 3) return;
    if (g2.blocked > 0.8 && blocker.kind === "staff") {
      for (let r = 0.24; r < 2.6; r += 0.16)
        for (let i = 0; i < 24; i++) {
          const x = blocker.x + r * Math.cos(i * Math.PI / 12), z = blocker.z + r * Math.sin(i * Math.PI / 12);
          if (!walkable(sim, x, z) || obstacle(people3, blocker, x, z, 0.79)) continue;
          if (Math.abs((x - g2.x) * dz - (z - g2.z) * dx) < 0.85) continue;
          Object.assign(blocker, { x, z, yieldUntil: sim.time + 0.62, path: null, movedAt: sim.time });
          return;
        }
    }
    const advancePoint = { x: blocker.x + dx * dt * 3.4, z: blocker.z + dz * dt * 3.4 };
    const ahead2 = obstacle(people3, blocker, advancePoint.x, advancePoint.z);
    if (ahead2 && ahead2 !== g2 && ahead2.kind !== "guest" && (ahead2.x - blocker.x) * dx + (ahead2.z - blocker.z) * dz > 0) {
      giveWay(sim, ahead2, blocker, dx, dz, people3, dt, depth + 1);
    }
    const cross = (blocker.x - g2.x) * dz - (blocker.z - g2.z) * dx;
    const side = cross < 0 ? -1 : 1;
    const step = dt * 3.4;
    for (const sign2 of [side, -side]) {
      for (const advance of [0.45, 1.2, 2, 0, 12, 1e4, -0.35, -0.75, -1.25, -3, -12]) {
        let f = step / Math.hypot(advance, 1);
        const x = blocker.x + f * (sign2 * dz + advance * dx), z = blocker.z + f * (-sign2 * dx + advance * dz);
        if (!walkable(sim, x, z) || obstacle(people3, blocker, x, z)) continue;
        blocker.movedAt = sim.time;
        blocker.x = x;
        blocker.z = z;
        blocker.yieldUntil = sim.time + 0.38;
        blocker.path = null;
        return;
      }
    }
  }
  function lane(sim, g2, people3, dt) {
    const a = g2.path[0];
    if (!a) return true;
    const d = distance(a, g2), len2 = Math.min(d, dt * (g2.stage === "leave" ? 2.95 : 2.57));
    if (d < 1e-4) {
      g2.path.shift();
      return !g2.path.length;
    }
    if (g2.blocked > 4 && g2.stage !== "queue") g2.squeeze = sim.time + 1.3;
    if (g2.squeeze > sim.time) people3 = people3.filter((o) => o === g2 || o.kind !== "guest");
    if (g2.stage === "leave" && (g2.path.length === 4 || g2.path.length === 3)) {
      const joinsRow = g2.path.length === 4;
      const stopAt = joinsRow ? 0.727 : 1.28;
      if (d >= stopAt && d - len2 < stopAt) {
        const after = (o) => joinsRow && o.stage === "leave" && o.path.length === 4 && o.id > g2.id && Math.abs(o.path[0].z - a.z) < 0.01 && distance(o, o.path[0]) >= stopAt;
        const conflict = people3.some(
          (o) => o !== g2 && o.kind === "guest" && !after(o) && (joinsRow ? Math.abs(o.z - a.z) < 0.75 && Math.abs(o.x - a.x) < 1.62 : Math.abs(o.x - a.x) < 0.76 && Math.abs(o.z - a.z) < 1.85)
        );
        const twin = !joinsRow && people3.some((o) => {
          if (o === g2 || o.stage !== "leave" || o.path.length !== 3) return false;
          const b = o.path[0], apart = Math.abs(b.z - a.z);
          return apart > 0.01 && apart < 1.85 && Math.abs(b.x - a.x) < 0.01 && distance(o, b) < stopAt;
        });
        if (conflict || twin) {
          g2.blocked += dt;
          return false;
        }
      }
    }
    const dx = (a.x - g2.x) / d, dz = (a.z - g2.z) / d;
    const x = g2.x + dx * len2, z = g2.z + dz * len2;
    for (const other of people3) {
      if (other === g2 || other.stage !== "leave") continue;
      const n = other.path.length;
      if (n !== 3 && n !== 4) continue;
      const merge3 = other.path[0];
      if (distance(other, merge3) >= (n === 4 ? 0.727 : 1.28)) continue;
      const crossing2 = n === 3 ? Math.abs(g2.x - merge3.x) < 0.01 : Math.abs(g2.z - merge3.z) < 0.01;
      if (crossing2 && distance({ x, z }, merge3) < 0.8 && distance(g2, merge3) > distance({ x, z }, merge3)) {
        g2.blocked += dt;
        return false;
      }
    }
    if (dx < -0.99 && people3.some(
      (other) => {
        var _a;
        return other.kind === "guest" && other.stage === "arrive" && ((_a = other.path) == null ? void 0 : _a.length) === 1 && other !== g2 && other.x < g2.x && g2.x - other.x < 2.06 && Math.abs(other.z - g2.z) < 0.94;
      }
    )) {
      g2.blocked += dt;
      return false;
    }
    const block2 = obstacle(people3, g2, x, z);
    if (block2) {
      if (block2.kind !== "guest") giveWay(sim, block2, g2, dx, dz, people3, dt);
      g2.blocked += dt;
      return false;
    }
    g2.blocked = 0;
    g2.x = x;
    g2.z = z;
    if (d <= len2 + 1e-5) g2.path.shift();
    return !g2.path.length;
  }
  function settle(sim) {
    const group2 = [];
    for (const sh of sim.shifts) group2.push(...sh.guests);
    for (const o of [sim.player, ...sim.shifts.flatMap((sh) => sh.workers)]) {
      const near3 = o === sim.player ? [] : group2;
      if (!walkable(sim, o.x, o.z) || obstacle(near3, o, o.x, o.z)) {
        search: for (let n = 1; n < 22; n++)
          for (let i = 0; i < 18; i++) {
            let x = o.x + n * 0.25 * Math.sin(i * 0.35), z = o.z + n * 0.25 * Math.cos(i * 0.35);
            if (walkable(sim, x, z) && !obstacle(near3, o, x, z)) {
              o.x = x;
              o.z = z;
              break search;
            }
          }
        o.path = null;
      }
      if (o !== sim.player) group2.push(o);
    }
  }

  // src/sim/stroll.js
  function obstacles(p) {
    var _a;
    const c = p.city, list = [];
    if (stats.ceos(p)) {
      list.push(...solidsOf("office"));
      const at = grounds.office, [ox, oz] = at.office;
      const real = (u, t, w, d) => {
        const x = at.x + ox + u, z = at.z + oz + t;
        list.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
      };
      real(0, -5.2, 14.2, 0.6);
      for (const a of [-1, 1]) real(a * 6.9, 0, 0.5, 10.6);
      for (const u of [-4.6, -1.55, 1.55, 4.6])
        for (const t of u > 0 ? [-2] : [-2, 2.31]) real(u, t - 0.3, 2.6, 2);
      real(3.28, 2.85, 4.6, 3.4);
    }
    districts.forEach((d, i) => d.ground && c.built > i && list.push(...solidsOf(d.ground)));
    for (const key2 of placeKeys)
      if (key2 !== "fountain" && (placeBuilt(c, key2) || ((_a = c.site) == null ? void 0 : _a.key) === key2)) list.push(...solidsOf(key2));
    if (placeBuilt(c, "fountain")) list.push([centre.x, centre.z, 6.3]);
    if (c.built >= 5) for (const x of metroLine.pillars) list.push([x, metroLine.z, 0.8]);
    return list;
  }
  var walls2 = (sim) => (sim.shifts || []).map(({ v }) => [v.x - 10.6, v.z - 9.4, v.x + 10.6, v.z - 7.6]).concat(obstacles(sim.p));
  var inside = (b, x, z, r) => b.length === 3 ? Math.hypot(b[0] - x, b[1] - z) < b[2] + r : x > b[0] - r && z > b[1] - r && x < b[2] + r && z < b[3] + r;
  var wallStamp = (p) => {
    var _a;
    return [p.city.built, Object.keys(p.city.places || {}), (_a = p.city.site) == null ? void 0 : _a.key, stats.ceos(p)].join();
  };
  function strollable(sim, blocks2, x, z) {
    if (z <= 41 && Math.abs(x + 51) < 13) return harbour(sim.p.city, x, z);
    if (z <= 40.3) return walkable(sim, x, z);
    if (Math.abs(x) > limits.x || z > limits.bottom) return false;
    return z < limits.top || !blocks2.some((b) => inside(b, x, z, 0.38));
  }
  function harbour(c, x, z) {
    if (z > -6) return x > -57.5 && x < -46.5;
    if (c.built < 3 || z < -21.5 || x < -51 || x > -41) return false;
    return !(z < -11.5 && z > -16.5 && x > -49.6);
  }
  var doorstep = (id) => {
    if (typeof id === "string") return placeDoor(id);
    if (id === 2) return { x: -49, z: -8 };
    if (id === 5) return { x: -21, z: 267.6 };
    return placeDoor(districts[id].ground);
  };
  function rideLift(w) {
    if (w.roof) {
      Object.assign(w, doorstep(w.roof.key), { y: 0, roof: null, angle: 0 });
      return;
    }
    const r = roofOf(w.place);
    if (r)
      Object.assign(w, {
        roof: { key: w.place, ...r },
        x: r.x,
        z: r.z + 0.8,
        y: r.y,
        angle: Math.PI
      });
  }
  var roofTables = (r) => [-1, 1].flatMap(
    (side) => [
      [r.w / 2 - 3, -r.d / 2 + 3],
      [r.w / 2 - 3, 0.6],
      [r.w / 2 - 7, -1.6],
      [r.w / 2 - 7, 3.2]
    ].map(([x, z]) => [side * x, z])
  );
  function onRoof(r, x, z) {
    const u = x - r.x, t = z - r.z;
    if (Math.abs(u) > r.w / 2 - 0.6 || t < 0.6 - r.d / 2 || t > r.d / 2 - 1.4) return false;
    if (Math.abs(u) < 3.4 && t < 3.2 - r.d / 2) return false;
    return !roofTables(r).some(([a, b]) => Math.hypot(a - u, b - t) < 1);
  }
  function beginStroll(sim, from) {
    const start = from || { x: 0, z: centre.z + circus.island - 1.4 };
    return Object.assign(actor(start, "owner", 0), {
      angle: from ? from.angle ?? 0 : Math.PI,
      blocks: obstacles(sim.p),
      walls: walls2(sim)
    });
  }
  var headings = (c) => [c.hx ?? c.dir, c.hz ?? 0];
  function ahead(c, o) {
    if (c.route !== void 0) return c.route === o.route ? (o.s - c.s + c.lap) % c.lap : 0;
    return o.z === c.z && o.dir === c.dir ? c.dir * (o.x - c.x) : 0;
  }
  function yieldTraffic(cars2, w, dt) {
    if (!w) return;
    const near3 = (c) => {
      const [hx, hz] = headings(c), dx = w.x - c.x, dz = w.z - c.z, gap2 = dx * hx + dz * hz;
      return gap2 > c.half + 0.5 && gap2 < c.half + 3.4 && Math.abs(dx * hz - dz * hx) < 1.9;
    };
    const held2 = new Set(w.roof ? [] : cars2.filter(near3));
    for (let more = held2.size > 0; more; ) {
      more = false;
      for (const c of cars2) {
        if (held2.has(c)) continue;
        for (const o of held2) {
          const gap2 = ahead(c, o);
          if (gap2 > 0 && gap2 < c.half + o.half + 0.9) {
            held2.add(c);
            more = true;
            break;
          }
        }
      }
    }
    for (const c of held2) c.delay += c.speed * dt;
    w.traffic = (w.traffic || []).concat(
      cars2.map((c) => {
        const [hx, hz] = headings(c).map(Math.abs), a = hx * c.half + hz * 0.95, b = hz * c.half + hx * 0.95;
        return [c.x - a, c.z - b, c.x + a, c.z + b];
      })
    );
  }
  var pace = { walk: 3, run: 7, ride: 15 };
  var rideStops = {
    home: { x: 0, z: 41 },
    2: { x: -52, z: 40 }
  };
  var stopOf = (id) => rideStops[id] || doorstep(id);
  function beginRide(w, id) {
    if (w.roof) rideLift(w);
    const way = rideRoute(w, stopOf(id));
    if (!way) return false;
    w.ride = { id, way, s: 0, speed: 0, waited: 0 };
    rideTo(w, 0);
    return true;
  }
  function rideTo(w, s) {
    const { x, z, hx, hz } = w.ride.way.at(Math.min(s, w.ride.way.length - 0.01));
    Object.assign(w, { x, z, angle: Math.atan2(hx, hz) });
    Object.assign(w.ride, { s, hx, hz });
  }
  function endRide(w) {
    if (!w.ride) return;
    const { x, z } = stopOf(w.ride.id);
    Object.assign(w, { x, z, angle: 0, gait: 0, ride: null });
  }
  function rideStep(w, dt) {
    const r = w.ride, left = r.way.length - r.s, ahead2 = r.way.at(Math.min(r.s + 6, r.way.length - 0.01)), held2 = (w.traffic || []).some((b) => inside(b, ahead2.x, ahead2.z, 0.3)) && r.waited < 1.4;
    r.waited = held2 ? r.waited + dt : r.speed > 9 ? 0 : r.waited;
    const want = held2 ? 0 : Math.min(pace.ride, 3 + left * 0.7);
    r.speed += (want - r.speed) * (1 - Math.exp(-dt * (held2 ? 6 : 1.6)));
    w.traffic = [];
    if (r.s + r.speed * dt >= r.way.length - 0.3) endRide(w);
    else rideTo(w, r.s + r.speed * dt);
  }
  function strollStep(sim, w, stick, dt) {
    var _a;
    const stamp = wallStamp(sim.p);
    if (w.stamp !== stamp) {
      w.blocks = obstacles(sim.p);
      w.walls = walls2(sim);
      w.stamp = stamp;
    }
    w.nearby = -1;
    w.place = void 0;
    if (w.ride) return rideStep(w, dt);
    startMotion(w);
    const speed = w.fast ? pace.run : pace.walk;
    const dx = stick[0] * speed * dt, dz = stick[1] * speed * dt;
    const cars2 = (w.traffic || []).filter((b) => !inside(b, w.x, w.z, 0.38));
    w.traffic = [];
    const free = (x, z) => w.roof ? onRoof(w.roof, x, z) : strollable(sim, w.blocks, x, z) && !cars2.some((b) => inside(b, x, z, 0.38));
    if (free(w.x + dx, w.z + dz)) {
      w.x += dx;
      w.z += dz;
    } else if (free(w.x + dx, w.z)) w.x += dx;
    else if (free(w.x, w.z + dz)) w.z += dz;
    endMotion(w, dt);
    w.nearby = -1;
    w.place = (_a = w.roof) == null ? void 0 : _a.key;
    if (w.roof) return;
    const close2 = (id) => {
      const d = doorstep(id);
      return Math.hypot(d.x - w.x, d.z - w.z) < 3.6;
    };
    for (let i = 0; i < sim.p.city.leads.length; i++) if (close2(i)) w.nearby = i;
    w.place = placeKeys.find(close2);
  }
  function clearDistance(blocks2, x, z, angle, want) {
    for (let d = 0.5; d < want; d += 0.25)
      if (blocks2.some((b) => inside(b, x + d * Math.sin(angle), z + d * Math.cos(angle), 0.25)))
        return Math.max(1.6, d - 0.4);
    return want;
  }

  // src/core/clock.js
  var dayLength = 240;
  var nightLength = 120;
  var nightsFrom = 9;
  var nightRush = 0.6;
  var cycling = (p) => !!p.night || p.orders >= nightsFrom;
  var phaseLength = (p) => p.night ? nightLength : dayLength;
  var phaseLeft = (p) => Math.max(0, phaseLength(p) - (p.skyTime || 0));
  function turnSky(p) {
    p.night = !p.night;
    p.skyTime = 0;
  }
  function skyTick(p, dt) {
    if (!cycling(p)) return false;
    p.skyTime = (p.skyTime || 0) + dt;
    if (p.skyTime < phaseLength(p)) return false;
    turnSky(p);
    return true;
  }

  // src/sim/city.js
  function handoffLock(p, s) {
    if (!isOpen(s)) return "Finish construction";
    const missing2 = goals(p, s.id + 1).find(([, n, need]) => n < need);
    return missing2 ? missing2[0] + " \xB7 " + missing2[1] + " / " + missing2[2] : "";
  }
  function appoint(p, index, profile) {
    if (![1, 2].includes(profile)) return false;
    if (index < 6) {
      const s = p.shops[index];
      if (!s || s.ceo || handoffLock(p, s)) return false;
      s.ceo = profile;
    } else {
      const c = p.city;
      if (index !== 6 + c.leads.length || c.built <= c.leads.length) return false;
      c.leads.push(profile);
    }
    return true;
  }
  function develop(p, index, free = false) {
    const c = p.city, site3 = districts[index];
    if (!site3 || index !== c.built || buildLock(p) || !free && p.cash < site3.cost) return false;
    if (!free) p.cash -= site3.cost;
    c.built++;
    return true;
  }
  function buildPlace(p, key2, now, free = false) {
    const d = places[key2];
    if (!d || placeLock(p, key2) || !free && p.cash < d.cost) return false;
    if (!free) p.cash -= d.cost;
    if (free) (p.city.places ??= {})[key2] = 1;
    else p.city.site = { key: key2, seconds: d.seconds, until: now + d.seconds };
    return true;
  }
  function finishPlace(p, now) {
    const c = p.city;
    if (!c.site || now < c.site.until) return "";
    const { key: key2 } = c.site;
    (c.places ??= {})[key2] = 1;
    delete c.site;
    return key2;
  }
  function tradeLock(p, type, free = false) {
    const c = p.city, t = tradeTerms;
    if (!portOpen(c)) return "Appoint the port CEO";
    if (c.voyage) return "Ship at sea";
    if (type === "import") {
      if (c.spices + t.sacks > 12) return "Export to clear storage";
      if (!free && p.cash < t.importCost) return "Collect more money";
    } else if (type === "export") {
      if (c.spices < t.spices) return "Import spices first";
      if (c.crates < t.crates) return "Crates \xB7 " + c.crates + " / " + t.crates;
    } else return "Unknown cargo";
    return "";
  }
  function dispatch(p, type, free = false) {
    if (tradeLock(p, type, free)) return false;
    const c = p.city, t = tradeTerms;
    if (type === "import") {
      if (!free) p.cash -= t.importCost;
    } else {
      c.spices -= t.spices;
      c.crates -= t.crates;
    }
    const duration = c.leads.length >= 5 ? 22 : 35;
    c.voyage = { type, duration, left: duration, value: type === "import" ? t.sacks : tradePayout(c) };
    return true;
  }
  function receive(p, n) {
    p.till += n;
    p.sales += n;
    p.city.income += n;
  }
  function cityTick(p, dt) {
    const c = p.city;
    if (!cityIncome(c)) return;
    c.clock += dt;
    while (c.clock >= cityPeriod) {
      c.clock -= cityPeriod;
      receive(p, cityIncome(c));
      if (c.leads.length >= 2) c.crates = Math.min(24, c.crates + c.leads.filter((v) => v === 2).length);
    }
    const trip = c.voyage;
    if (!trip) return;
    trip.left -= dt;
    if (trip.left > 0) return;
    if (trip.type === "import") {
      c.imports++;
      c.spices += trip.value;
    } else {
      c.exports++;
      receive(p, trip.value);
    }
    c.voyage = null;
  }

  // src/sim/upkeep.js
  var keeperLevel = 4;
  var keeperShare = 0.25;
  var pause = 40;
  var keeps = (s) => isOpen(s) && !!s.manager && cafeLevel(s) >= keeperLevel;
  var upkeepOn = (s) => keeps(s) && s.upkeep !== false;
  function nextUpkeep(p, s, selected = null) {
    if (!upkeepOn(s) || works(s).length) return null;
    const wanted = [...s.tables.map((_, i) => ["table", i]), ["cook"], ["kitchen"], ["counter"], ["wash"]];
    const jobs = wanted.filter(([key2, i]) => rank(s, key2, i) < maxRank(key2)).map(([key2, i]) => project(p, s, key2, i)).filter((job) => job && !s.payments[job.token] && (selected == null ? void 0 : selected.token) !== job.token);
    return jobs.find((job) => job.key === "cook") || jobs.sort((a, b) => balanceDue(s, a) - balanceDue(s, b))[0];
  }
  function upkeep(sim, sh, dt) {
    var _a;
    const { p } = sim, { s } = sh;
    if (sim.unlimited || !upkeepOn(s)) return false;
    if (!s.keeper) {
      s.keeper = true;
      sim.effect("keeper", sh.v, s);
    }
    sh.upkeep = (sh.upkeep ?? 10 + 6 * s.id) - dt;
    if (sh.upkeep > 0) return false;
    sh.upkeep = 5;
    const job = nextUpkeep(p, s, ((_a = sim.selected) == null ? void 0 : _a.id) === s.id ? sim.selected : null);
    if (!job || job.cost > p.cash * keeperShare) return false;
    job.auto = true;
    const result2 = contribute(p, job, job.cost, false, sim.now);
    if (!(result2 == null ? void 0 : result2.done)) return false;
    sh.upkeep = pause;
    s.keeperSpend = (s.keeperSpend || 0) + result2.paid;
    sim.effect("upkeep", job, result2.paid);
    return true;
  }

  // src/sim/resort.js
  function advertise(p, s, free = false) {
    if (!s.marketing || s.campaign > 0 || restoring(s, "style")) return false;
    const price = campaignPrice(s);
    if (!free && p.cash < price) return false;
    if (!free) p.cash -= price;
    s.campaign = 90;
    return true;
  }
  var campaignPrice = (s) => Math.min(155, 32 + 3 * cafeLevel(s));
  var resortRates = {
    terrace: { time: 16, income: 60, name: "Beach caf\xE9" },
    pool: { time: 22, income: 88, name: "Daybeds" },
    lodge: { time: 58, income: 360, name: "Cottage stays" },
    kiosk: { time: 12, income: 45, name: "Fresh juice" },
    pier: { time: 18, income: 75, name: "Pier tickets" },
    boats: { time: 30, income: 165, name: "Boat rides" },
    floating: { time: 26, income: 210, name: "Bay dinners" },
    lighthouse: { time: 40, income: 270, name: "Lighthouse tours" }
  };
  var resortIncome = (p, key2) => Math.round(resortRates[key2].income * Math.min(6, p.shops.length) / 6);
  function resortTick(p, dt) {
    const s = p.shops[0];
    if (!(s == null ? void 0 : s.beach)) return;
    s.bookings ??= {};
    for (const [key2, rate3] of Object.entries(resortRates)) {
      if (!s[key2]) continue;
      const booking = s.bookings[key2] ??= { elapsed: 0, visits: 0, total: 0 };
      booking.elapsed += dt;
      if (booking.elapsed < rate3.time) continue;
      booking.elapsed -= rate3.time;
      booking.visits++;
      const paid = resortIncome(p, key2);
      booking.total += paid;
      p.till += paid;
      p.sales += paid;
    }
  }

  // src/sim/construction.js
  function currentJob(sim) {
    if (sim.selected) return sim.selected;
    const site3 = plotInProgress(sim.p);
    return site3 ? cleanupJob(site3) : null;
  }
  var onSite = (sim, job) => distance(sim.player, siteFor(job).pad) <= 1.05;
  function finishDue(sim) {
    let changed2 = false;
    const due = sim.p.shops.flatMap(
      (s) => works(s).filter((w) => sim.unlimited || remaining(w, sim.now) <= 0).map((work) => [s, work])
    );
    for (const [s, work] of due) {
      const job = work.job;
      if (job.key === "land") sim.cleaning = null;
      if (job.key === "land" && !sim.selected) {
        sim.dwell = null;
        const task = cleanupJob(s);
        if (task && sim.goal && distance(sim.goal, siteFor(task).pad) < 0.5) sim.goal = null;
      }
      const opened2 = finishWork(s, work);
      sim.effect("built", job, opened2);
      changed2 = true;
    }
    return changed2;
  }
  function workAtSite(sim, dt) {
    var _a, _b;
    if (sim.cleaning) {
      const task = sim.cleaning, s = sim.p.shops[task.job.id];
      task.elapsed += dt;
      if (task.elapsed >= 1.6) {
        if (((_a = cleanupJob(s)) == null ? void 0 : _a.token) === task.job.token) {
          const saved = task.job.starter ? remaining(s.work, sim.now) : cleanBonus;
          s.work.until -= saved;
          s.work.helped++;
          sim.effect("helped", task.job, saved);
        }
        sim.cleaning = null;
      }
    }
    const job = currentJob(sim);
    if (!job || job.key === "clean" || sim.goal || Math.hypot(...sim.stick) > 0.01 || !onSite(sim, job)) {
      sim.dwell = null;
      return false;
    }
    if (((_b = sim.dwell) == null ? void 0 : _b.token) !== job.token) sim.dwell = { token: job.token, elapsed: 0, next: 0.32 };
    const timer2 = sim.dwell;
    timer2.elapsed += dt;
    if (timer2.elapsed < timer2.next) return false;
    timer2.next += 0.12;
    const result2 = contribute(sim.p, job, Math.ceil(job.cost / 7), sim.unlimited, sim.now);
    if (!result2) return false;
    if (result2.done) {
      sim.selected = null;
      sim.dwell = null;
      sim.nextAction = sim.time + 0.45;
    }
    sim.effect(result2.started ? "started" : result2.done ? "built" : "fund", job, result2.opened);
    return result2.done;
  }

  // src/sim/guests.js
  function waitingGuests(sh) {
    return sh.guests.filter((g2) => g2.stage === "wait").sort((a, b) => (sh.s.vipFirst ? Number(b.vip) - Number(a.vip) : 0) || a.since - b.since);
  }
  function demandFactor(p, s) {
    const pressure = Math.min(0.42, Math.max(0, Math.log2(1 + p.cash / 4500) * 0.075));
    return Math.max(0.42, (1 + pressure) * (s.campaign > 0 ? 0.53 : 1) * (p.night ? nightRush : 1));
  }
  function demand(p, s) {
    const count = tables(s), lv = level2(p);
    return {
      line: Math.min(p.night ? 4 : 3, 1 + Math.floor(count / 3) + Number(lv >= 4) + Number(!!p.night)),
      interval: Math.max(1.85, 4.55 - 0.31 * count - 0.052 * lv) * demandFactor(p, s),
      vipEvery: lv < vipFrom ? 0 : Math.max(5, 10 - Math.floor(lv / 5))
    };
  }
  function arrivals(sim, sh, people3, dt) {
    const { v, s, guests } = sh, side = v.z < 10 ? -1 : 1, edge2 = 11.55 * side;
    if (restoring(s, "style")) return;
    sh.spawn -= dt;
    const line = guests.filter((g2) => g2.stage === "queue");
    const settings = demand(sim.p, s);
    if (sh.spawn <= 0 && line.length < settings.line) {
      const start = spot(v, 12.5, edge2);
      if (!obstacle(people3, null, start.x, start.z, 1.27)) {
        sh.arrivals = (sh.arrivals || 0) + 1;
        const g2 = actor(start, "guest", sim.seq++);
        const vip = !!settings.vipEvery && (s.untilVip ?? 0) === 0;
        if (settings.vipEvery) s.untilVip = vip ? settings.vipEvery - 1 : Math.max(0, s.untilVip - 1);
        Object.assign(g2, {
          stage: "queue",
          vip,
          rate: vip ? vipRate(sim.p, s) : 1,
          angle: -Math.PI / 2,
          path: [spot(v, vip && s.vipFirst ? 10.8 : 9.95, edge2)],
          joined: sim.time
        });
        line.push(g2);
        guests.push(g2);
        people3.push(g2);
        sh.spawn = settings.interval;
      }
    }
    const priority = line.find((g2) => g2.vip && s.vipFirst);
    let regular = 0;
    for (const g2 of line) {
      const fast = g2 === priority;
      const x = fast ? 10.8 : 9.95;
      const goal = spot(v, x, side * (fast ? 6.92 : 8.08 + regular++ * 1.09));
      if (g2.path.length && g2.path[0].z === v.z + edge2) g2.path[0].x = v.x + x;
      else if (!g2.path.length || g2.path[0].z !== v.z + edge2) {
        if (Math.hypot(g2.x - goal.x, g2.z - goal.z) > 0.01) g2.path = [goal];
        else g2.path = [];
      }
      if (g2.path.length) {
        lane(sim, g2, people3, dt);
        continue;
      }
      face(g2, side === 1 ? Math.PI : 0, dt);
      if (g2 !== (priority || line[0]) || sim.time < (sh.admitAt || 0)) continue;
      for (let k = 0; k < 6; k++) {
        const i = (sh.cursor + k) % 6;
        if (!s.tables[i] || s.dirty[i] || restoring(s, "table", i)) continue;
        const slots = capacity(s.tables[i]);
        let chair = 0;
        while (chair < slots && guests.some((o) => o.seat === i && o.chair === chair)) chair++;
        if (chair === slots) continue;
        const [left, z] = seatAt(v, i), cx = left + chairOffset(slots, chair);
        g2.stage = "arrive";
        g2.seat = i;
        g2.chair = chair;
        g2.side = chairSide(slots, chair);
        const row3 = aisle(v, i, g2.side);
        g2.path = [spot(v, x, row3), spot(v, cx, row3), spot(v, cx, z + g2.side * 0.9)];
        if (side > 0 && row3 >= 6.8)
          g2.path.unshift(spot(v, 8.55, g2.z - v.z)), g2.path[1] = spot(v, 8.55, row3);
        sh.cursor = (i + 1) % 6;
        sh.admitAt = sim.time + Math.max(1.36, (3.8 - 0.37 * s.counter) * demandFactor(sim.p, s));
        break;
      }
    }
  }
  function depart(sim, sh, g2) {
    const { v, s } = sh, i = g2.seat;
    const x = g2.x - v.x;
    if (g2.stage === "eat" && !restoring(s, "table", i) && !restoring(s, "style")) {
      s.dirty[i] = true;
      s.mealsFinished = (s.mealsFinished || 0) + 1;
      if (s.mealsFinished % 6 === 0 && !s.spill) s.spill = { x: 3.8, z: -0.63 };
      if (s.restroom && s.mealsFinished % 3 === 0 && !sh.guests.some((a) => a.wc)) g2.wc = true;
    }
    g2.stage = "leave";
    g2.left = sim.time;
    g2.sitting = false;
    g2.blocked = 0;
    const edge2 = wcSide(s) * (s.id < 3 ? g2.wc ? 10.83 : 11.4 : g2.wc ? 12.75 : 11.58);
    g2.path = [
      spot(v, x, aisle(v, i, g2.side)),
      spot(v, -9.9, aisle(v, i, g2.side)),
      spot(v, -9.9, edge2),
      spot(v, -12.55, edge2)
    ];
  }
  function serve(sim, sh, g2, o) {
    if (g2.stage !== "wait" || restoring(sh.s, "table", g2.seat) || restoring(sh.s, "style")) return false;
    g2.stage = "eat";
    g2.finish = sim.time + (sim.p.night ? 4.4 : 5.8);
    g2.received = sim.time;
    o.reach = sim.time;
    const personal = o === sim.player;
    const amount = bill(sim.p, sh.s, g2, personal);
    if (personal) sh.s.selfServed = (sh.s.selfServed || 0) + 1;
    const paid = credit(sim.p, sh.s, amount);
    if (g2.vip) sh.s.vipOrders = (sh.s.vipOrders || 0) + 1;
    g2.paid = paid;
    sim.effect("sale", g2, paid);
    return true;
  }
  function diners(sim, sh, people3, dt) {
    for (const { job: work } of works(sh.s)) {
      if (work.key !== "style" && work.key !== "table") continue;
      for (const guest3 of sh.guests) {
        if (work.key === "table" && guest3.seat !== work.index) continue;
        if (guest3.stage === "arrive" && !guest3.divert) {
          guest3.divert = true;
          if (guest3.path.length > 1) guest3.path.splice(guest3.path.length - 1, 1);
        } else if (guest3.stage === "eat" || guest3.stage === "wait") depart(sim, sh, guest3);
      }
      if (work.key === "table") sh.s.dirty[work.index] = false;
    }
    arrivals(sim, sh, people3, dt);
    for (const g2 of sh.guests) {
      if (g2.stage === "queue") continue;
      if (g2.stage === "washroom") {
        if (g2.path.length) {
          lane(sim, g2, people3, dt);
          continue;
        }
        if (!g2.outAt) {
          const amount = fee(sh.s);
          sh.s.wcVisits = (sh.s.wcVisits || 0) + 1;
          sim.p.sales += amount;
          sh.s.sales += amount;
          sim.p.till += amount;
          g2.outAt = sim.time + 2.8;
          g2.paid = amount;
          g2.received = sim.time;
          continue;
        }
        if (sim.time >= g2.outAt) {
          g2.wc = false;
          g2.stage = "leave";
          const far = (sh.s.id < 3 ? 12.39 : 13.7) * wcSide(sh.s);
          g2.path = [spot(sh.v, -8.25, far), spot(sh.v, -12.55, far)];
        }
        continue;
      }
      if (g2.stage === "arrive") {
        if (lane(sim, g2, people3, dt)) {
          if (g2.divert) {
            depart(sim, sh, g2);
            continue;
          }
          g2.sitting = true;
          g2.stage = "wait";
          g2.since = sim.time;
        }
      } else if (g2.stage === "leave") {
        if (sh.s.server === false && g2.path.length < 4) delete g2.seat;
        if (g2.wc && g2.path.length === 1) {
          delete g2.seat;
          g2.stage = "washroom";
          g2.path = [spot(sh.v, -8.25, g2.z - sh.v.z)];
          continue;
        }
        if (lane(sim, g2, people3, dt)) {
          g2.stage = "gone";
          sh.departures++;
          sh.longest = Math.max(sh.longest, sim.time - g2.left);
        }
      } else {
        face(g2, g2.side === 1 ? Math.PI : 0, dt);
        if (g2.stage === "eat" && sim.time >= g2.finish || g2.stage === "wait" && sim.time - g2.since > 42 && !learningService(sh.s)) {
          if (g2.stage === "wait") sh.lost++;
          depart(sim, sh, g2);
        }
      }
    }
    sh.guests = sh.guests.filter((g2) => g2.stage !== "gone");
  }

  // src/sim/team.js
  function staff(sim, sh) {
    while (sh.workers.length < workerCount(sim.p, sh.s)) {
      const id = sh.workers.length, home = spot(sh.v, [-2.5, 2.5, -7.5, 7.5, 0][id], sh.v.id >= 3 ? -1.08 : -0.25);
      const o = actor(home, "staff", id);
      Object.assign(o, { home, name: crew[sh.s.id * 5 + id], job: null, available: 0, completed: 0 });
      sh.workers.push(o);
    }
  }
  var nearSeat = (v, i, rank2 = 1) => {
    const [x, z] = seatAt(v, i);
    return spot(v, x + Math.max(1.54, tableWidth(v, rank2) / 2 + 0.61), z - 0.53);
  };
  var jobNames = {
    supply: "Stocking the pass",
    serve: "Serving table ",
    clean: "Clearing table ",
    pack: "Packing courier order",
    mop: "Mopping the floor",
    wash: "Returning plates",
    put: "Placing meals"
  };
  function assign(sim, sh, w) {
    const { s, v, workers } = sh;
    const auto = hasLead(sim.p, s);
    const count = (kind2) => workers.filter((a) => {
      var _a;
      return ((_a = a.job) == null ? void 0 : _a.kind) === kind2;
    }).length;
    const reserved = (kind2, i) => workers.some((a) => {
      var _a;
      return ((_a = a.job) == null ? void 0 : _a.kind) === kind2 && a.job.i === i;
    });
    const can = (role) => auto || s.role === role || s.role === "Service";
    const waiting2 = waitingGuests(sh);
    const pending = waiting2.find((g2) => !reserved("serve", g2.seat));
    const needStock = s.stock < Math.max(2, waiting2.length + 1);
    const canStock = auto || s.role === "Stock";
    const deliverable = !restoring(s, "delivery") && !refitting(s, "kitchen") && dispatchOpen(sim.p, s) && sh.courier.phase === "waiting" && s.ready > 0 && !count("pack");
    function job(kind2, to, i, extra) {
      w.job = { kind: kind2, to, i, ...extra };
      w.task = jobNames[kind2] + (kind2 === "serve" || kind2 === "clean" ? i + 1 : "");
      w.idle = false;
      w.path = null;
      w.stall = 0;
      w.since = sim.time;
      if (auto) {
        sh.decisions++;
        sh.lastOrder = w.name + " \xB7 " + w.task;
      }
    }
    function station(n) {
      const slots = fixturesAt(s, n).slice(0, n === "kitchen" ? s.cooks : s.counter).map(([x, z]) => spot(v, x, z + 1.26));
      const score = (a) => distance(w, a) + 10 * workers.filter((b) => b.job && distance(b.job.to, a) < 0.9).length;
      return slots.sort((a, b) => score(a) - score(b))[0];
    }
    const supply = () => {
      if (refitting(s, "kitchen") || refitting(s, "counter")) return false;
      if (!canStock || !s.ready || s.stock >= passCap(s) || count("supply") + count("put") >= s.counter)
        return false;
      job("supply", station("kitchen"));
      return true;
    };
    if (!refitting(s, "counter") && pending && s.stock > count("serve") && can("Wait tables")) {
      job("serve", station("counter"), pending.seat, { guest: pending });
      return;
    }
    if (needStock && supply()) return;
    if (deliverable && (!pending || s.stock > 0)) {
      job("pack", station("kitchen"));
      return;
    }
    if (s.spill && can("Clean") && !count("mop")) {
      job("mop", spot(v, s.spill.x, s.spill.z));
      return;
    }
    const dirty = restoring(s, "wash") ? -1 : s.dirty.findIndex((d, i) => d && !reserved("clean", i));
    if (dirty !== -1 && can("Clean")) {
      job("clean", nearSeat(v, dirty, s.tables[dirty]), dirty);
      return;
    }
    if (supply()) return;
    w.idle = true;
    w.task = s.role === "Break" && !auto ? "On break" : waiting2.length && !s.stock ? "Waiting for food" : "Available";
  }
  function finish2(sim, sh, w) {
    const j = w.job, s = sh.s, v = sh.v;
    function onward(kind2, to) {
      w.job = { ...j, kind: kind2, to, carrying: true };
      w.path = null;
      w.since = sim.time;
      w.available = sim.time + 0.18;
      w.task = jobNames[kind2] + (kind2 === "serve" ? j.i + 1 : "");
    }
    w.reach = sim.time;
    if (j.kind === "mop") {
      if (!j.until) j.until = sim.time + 2.4;
      if (sim.time < j.until) return;
      s.spill = null;
    }
    if (j.kind === "supply" && s.ready) {
      w.load = Math.min(s.ready, passCap(s) - s.stock, 2 + Math.floor(s.training / 2));
      if (w.load > 0) {
        s.ready -= w.load;
        const options = fixturesAt(s, "counter").map(([x, z]) => spot(v, x, z - 1.26));
        return onward("put", options.sort((a, b) => distance(w, a) - distance(w, b))[0]);
      }
    }
    if (j.kind === "put") s.stock += w.load;
    if (j.kind === "serve") {
      if (j.carrying) {
        if (!serve(sim, sh, j.guest, w)) s.stock++;
      } else if (s.stock && j.guest.stage === "wait") {
        w.load = 1;
        s.stock--;
        return onward("serve", nearSeat(v, j.i, s.tables[j.i]));
      }
    }
    if (j.kind === "clean" && s.dirty[j.i]) {
      s.dirty[j.i] = false;
      w.load = -1;
      return onward("wash", spot(v, -7.96, -1.49));
    }
    if (j.kind === "pack") {
      if (j.carrying) {
        if (sh.courier.phase === "waiting") sh.courier.packed += w.load;
        else s.ready += w.load;
      } else if (s.ready && sh.courier.phase === "waiting") {
        w.load = Math.min(3 - sh.courier.packed, s.ready);
        if (w.load > 0) {
          s.ready -= w.load;
          return onward("pack", spot(v, 8, -5));
        }
      }
    }
    w.job = null;
    w.completed++;
    w.load = 0;
    w.available = sim.time + (j.kind === "wash" ? 1.22 / s.wash : 0.3);
  }
  function runTeam(sim, sh, people3, dt) {
    for (const w of sh.workers) {
      if (w.job && works(sh.s).some(
        ({ job: work }) => work.key === "style" || work.key === "table" && w.job.i === work.index || work.key === "wash" && ["wash", "clean"].includes(w.job.kind) || work.key === "delivery" && w.job.kind === "pack" || work.refit && (work.key === "counter" && ["supply", "serve", "put"].includes(w.job.kind) || work.key === "kitchen" && ["supply", "pack", "put"].includes(w.job.kind))
      )) {
        if (w.load > 0) {
          if (w.job.kind === "serve") sh.s.stock += w.load;
          else sh.s.ready += w.load;
        }
        w.load = 0;
        w.job = null;
        w.path = null;
        w.task = "Moving clear";
      }
      if (restoring(sh.s, "style")) {
        w.task = "Waiting outside renovation";
        w.idle = true;
        follow(sim, w, spot(sh.v, [-5, 5, -2.5, 2.5, 0][w.id], -4.51), sh.grid, people3, 3, dt, 0.5);
        continue;
      }
      if (sim.time < w.available) continue;
      if (!w.job && (!w.retryJob || sim.time > w.retryJob)) {
        assign(sim, sh, w);
        w.retryJob = sim.time + 0.28;
      }
      const j = w.job;
      if (j && sim.time - w.since > 10) {
        if (w.load > 0) {
          if (j.kind === "serve") sh.s.stock += w.load;
          else sh.s.ready += w.load;
        }
        w.job = null;
        w.load = 0;
        w.path = null;
        w.task = "Rerouting";
        sh.replans++;
        continue;
      }
      const speed = 3.25 + 0.24 * sh.s.training + 0.11 * sim.p.skill;
      if (follow(sim, w, (j == null ? void 0 : j.to) ?? w.home, sh.grid, people3, speed, dt, (j == null ? void 0 : j.carrying) ? 0.57 : 0.47)) {
        if (j) {
          if (j.kind === "clean" || j.kind === "serve" && j.carrying)
            w.angle = (j.to.x > sh.v.x + seatAt(sh.v, j.i)[0] ? -1 : 1) * Math.PI / 2;
          else w.angle = j.kind === "put" ? 0 : Math.PI;
          finish2(sim, sh, w);
        } else face(w, 0, dt);
      }
    }
  }

  // src/sim/shift.js
  function initialize(p, effect2 = () => {
  }) {
    const sim = {
      time: 0,
      now: p.playTime ?? clock(),
      p,
      player: actor({ x: -2.5, z: -0.8 }, "owner", 0),
      shifts: [],
      seq: 1,
      goal: null,
      stick: [0, 0],
      effect: effect2,
      nextAction: 0
    };
    refresh(sim);
    return sim;
  }
  function refresh(sim) {
    var _a;
    const p = sim.p;
    for (const s of p.shops) {
      const sh = sim.shifts[s.id] ??= {
        v: venues[s.id],
        s,
        workers: [],
        guests: [],
        cursor: 0,
        spawn: 0.35,
        departures: 0,
        lost: 0,
        longest: 0,
        replans: 0,
        decisions: 0,
        lastOrder: "Preparing the shift",
        production: 0,
        courier: { phase: "away", time: 6, x: 50, packed: 0 }
      };
      staff(sim, sh);
    }
    if (!p.shops.length) {
      sim.lv = 1;
      return;
    }
    if (clearing(p.shops[0])) {
      Object.assign(sim.player, spot(venues[0], 0, 10.75));
      sim.goal = null;
    }
    if (p.plated !== void 0 && ((_a = p.shops[p.plated]) == null ? void 0 : _a.server) !== false) delete p.plated;
    resetGrid(sim);
    settle(sim);
    sim.lv = level2(p);
  }
  function routeTo(sim, to) {
    if (clearing(sim.p.shops[0])) return;
    sim.goal = sim.grid.closest(to);
    sim.manualUntil = sim.time + 12;
    sim.player.path = null;
    sim.player.until = sim.time + 38;
  }
  function walkToGrid(sim, job) {
    var _a;
    if (job.key === "clean") {
      if (((_a = cleanupJob(sim.p.shops[job.id])) == null ? void 0 : _a.token) === job.token && !sim.cleaning) {
        sim.selected = null;
        sim.cleaning = { job, elapsed: 0 };
      }
      return;
    }
    {
      const s = sim.p.shops[job.id];
      s.prices ??= {};
      s.prices[job.token] = job.cost;
      sim.selected = job;
    }
    routeTo(sim, siteFor(job).pad);
    sim.manualUntil = 0;
  }
  function collect(sim) {
    const p = sim.p;
    if (!p.till) return;
    const amount = p.till;
    p.cash += amount;
    p.till = 0;
    sim.effect("collect", sim.player, amount);
  }
  function owner(sim, dt) {
    const { player: o, stick, p } = sim, speed = 5.4 + p.skill * 0.3;
    if (clearing(p.shops[0])) return;
    if (stick[0] || stick[1]) {
      sim.manualUntil = sim.time + 1;
      sim.goal = null;
      move(sim, o, stick[0] * dt * speed, stick[1] * dt * speed, []);
    } else if (sim.goal && (follow(sim, o, sim.goal, sim.grid, [], speed, dt, 0.45) || sim.time > o.until))
      sim.goal = null;
    const job = currentJob(sim);
    if (job && job.key !== "clean" && onSite(sim, job)) {
      if (sim.goal && distance(sim.goal, siteFor(job).pad) < 0.5 && o.stall > 0.17) sim.goal = null;
      return;
    }
    if (sim.time < sim.nextAction) return;
    for (const sh of sim.shifts) {
      const { v, s } = sh;
      if (!isOpen(s) || restoring(s, "style")) continue;
      if (Math.abs(v.x - o.x) > 11.8 || Math.abs(v.z - o.z) > 10) continue;
      const close2 = (x, z, d = 1.9) => distance(o, spot(v, x, z)) < d;
      const kitchen2 = fixturesAt(s, "kitchen").slice(0, s.cooks).some(([x, z]) => close2(x, z, 1.85));
      const counter2 = fixturesAt(s, "counter").some(([x, z]) => close2(x, z, 1.85));
      const solo = s.server === false;
      const plated = p.plated === s.id;
      if (sim.selected && (sim.goal || sim.manualUntil <= sim.time) || !solo && sim.goal || hasLead(p, s) && !(sim.manualUntil > sim.time))
        continue;
      if (s.spill && close2(s.spill.x, s.spill.z, 0.95) && !sim.goal) {
        s.spill = null;
        sim.effect("cleanfloor", o);
      }
      const waiting2 = waitingGuests(sh).find((g2) => distance(g2, o) < 2.55);
      if (counter2 && refitting(s, "counter") || kitchen2 && refitting(s, "kitchen")) continue;
      const dirty = s.dirty.findIndex((d, i) => d && distance(o, spot(v, ...seatAt(v, i))) < 2.55);
      const index = p.bag.indexOf(s.id);
      const trigger = () => {
        sim.nextAction = sim.time + 0.24;
        o.reach = sim.time;
      };
      if (close2(8, -2.85) || counter2) collect(sim);
      if (!restoring(s, "wash") && close2(-8, -2.85) && p.bag.includes(-1)) {
        p.bag.splice(p.bag.indexOf(-1), 1);
        trigger();
      } else if (index >= 0 && waiting2 && (!solo || plated)) {
        if (plated) delete p.plated;
        p.bag.splice(index, 1);
        serve(sim, sh, waiting2, o);
        trigger();
      } else if (!solo && !plated && index >= 0 && close2(8, -6.8, 2.24) && sh.courier.phase === "waiting") {
        sh.courier.packed++;
        p.bag.splice(index, 1);
        trigger();
      } else if (index >= 0 && !plated && counter2 && s.stock < passCap(s)) {
        p.bag.splice(index, 1);
        s.stock++;
        trigger();
        if (solo) sim.nextAction = sim.time + 0.7;
      } else if (solo && counter2 && s.stock && !p.bag.length && sh.guests.some((g2) => g2.stage === "wait")) {
        s.stock--;
        p.bag.push(s.id);
        p.plated = s.id;
        trigger();
      } else if (!restoring(s, "wash") && dirty >= 0 && p.bag.length < bagCap(p)) {
        p.bag.push(-1);
        s.dirty[dirty] = false;
        trigger();
      } else if (kitchen2 && (!solo || !p.bag.length && !s.stock && !s.dirty.some(Boolean)) && s.ready > 0 && p.bag.length < bagCap(p) && !p.bag.includes(-1) && s.stock + p.bag.filter((x) => x === s.id).length < passCap(s)) {
        s.ready--;
        p.bag.push(s.id);
        trigger();
      }
    }
  }
  function delivery(sim, sh, dt) {
    const c = sh.courier, s = sh.s;
    if (!dispatchOpen(sim.p, s)) return;
    if (c.phase === "away") {
      c.time -= dt;
      if (c.time <= 0) {
        c.phase = "arrive";
        c.x = 37;
      }
    } else if (c.phase === "arrive") {
      c.x = Math.max(8, c.x - 6.25 * dt);
      if (c.x === 8) c.phase = "waiting";
    } else if (c.phase === "waiting" && c.packed >= 3) {
      c.packed = 0;
      c.phase = "load";
      c.time = 1.15;
      const value = Math.round(orderValue(sim.p, s) * (3.5 + s.delivery * 0.75));
      const paid = credit(sim.p, s, value, true);
      sim.effect("delivery", sh.v, paid);
    } else if (c.phase === "load") {
      c.time -= dt;
      if (c.time <= 0) c.phase = "leave";
    } else if (c.phase === "leave") {
      c.x -= 6.25 * dt;
      if (c.x < -39) {
        c.phase = "away";
        c.time = 31 - s.delivery * 5;
      }
    }
  }
  function tick(sim, dt) {
    sim.time += dt;
    sim.now += dt;
    if (finishDue(sim)) refresh(sim);
    resortTick(sim.p, dt);
    const voyage = sim.p.city.voyage;
    cityTick(sim.p, dt);
    const opened2 = finishPlace(sim.p, sim.now);
    if (opened2) sim.effect("place", opened2);
    if (voyage && !sim.p.city.voyage) sim.effect("cargo", voyage, voyage.value);
    if (!sim.p.shops.length) return;
    if (skyTick(sim.p, dt)) sim.effect(sim.p.night ? "night" : "day", sim.player);
    const all = [sim.player, ...sim.shifts.flatMap((sh) => [...sh.workers, ...sh.guests])];
    for (const actor2 of all) startMotion(actor2);
    owner(sim, dt);
    if (workAtSite(sim, dt)) refresh(sim);
    for (const sh of sim.shifts) {
      const { s, v } = sh;
      const people3 = [...sh.guests, ...sh.workers];
      if (upkeep(sim, sh, dt)) refresh(sim);
      if (s.campaign > 0) s.campaign = Math.max(0, s.campaign - dt);
      if (!restoring(s, "style") && !refitting(s, "kitchen")) cookBatch(sim.p, sh, dt);
      if (!isOpen(s)) continue;
      diners(sim, sh, people3, dt);
      runTeam(sim, sh, people3, dt);
      if (!restoring(s, "style") && !restoring(s, "delivery")) delivery(sim, sh, dt);
    }
    for (const o of all) endMotion(o, dt);
    if (level2(sim.p) !== sim.lv) {
      const lv = level2(sim.p);
      refresh(sim);
      sim.effect("level", sim.player, lv);
    }
  }

  // src/core/persistence.js
  var key = "tawa.property.3";
  var legacy = ["tawa.estate.2", "tawa.local.1"];
  function migrate(old) {
    const p = fresh(), s = newShop(0);
    p.cash = 0;
    p.shops.push(s);
    p.sound = old.sound ?? true;
    const oldRooms = [...old.places ?? [], ...(old.upper ?? []).flat()].filter(Boolean);
    for (const room of oldRooms) {
      p.cash += room.cash || 0;
      p.till += room.bank || 0;
      p.orders += room.served || 0;
      for (const f of room.fixtures || []) p.cash += f.rank * 100;
      s.kitchen = Math.max(s.kitchen, room.k >= 11 ? 3 : room.k >= 6 ? 2 : 1);
      s.counter = Math.max(s.counter, room.k >= 12 ? 2 : 1);
      s.style = Math.max(s.style, 1 + Math.min(2, Math.floor((room.k || 1) / 10)));
      s.training = Math.max(s.training, Math.min(4, Math.max(0, ...room.training || [])));
      s.hires = Math.max(s.hires, Math.min(2, (room.staff || []).filter(Boolean).length));
      p.skill = Math.max(p.skill, Math.min(6, Math.floor((room.k || 1) / 4)));
    }
    s.sales = p.sales = Math.max(p.cash + p.till, p.orders * 24);
    s.cooks = s.kitchen;
    s.orders = p.orders;
    s.manager = level2(p) >= 3;
    s.hr = level2(p) >= 4;
    s.hires += Number(s.manager) + Number(level2(p) >= 8);
    p.imported = true;
    return p;
  }
  function normalize(saved) {
    saved.city ??= cityState();
    saved.city.places ??= {
      ...saved.city.built > 0 && { fountain: 1 },
      ...saved.city.built > 1 && { corner: 1 }
    };
    const lv = level2(saved);
    for (const s of saved.shops) {
      if (s.step === void 0) {
        s.step = openingPlan(s).length;
        s.manager = lv >= 3;
        s.hr = lv >= 4;
        s.cooks = s.kitchen;
        s.hires += Number(s.manager) + Number(lv >= 8);
      }
      if (s.server === void 0) s.server = isOpen(s);
      s.payments ??= {};
    }
    if (saved.owned) saved.shops.push({ ...beginSite(saved.shops.length), soloOpening: false });
    delete saved.owned;
    delete saved.boostUntil;
    return saved;
  }
  function load() {
    var _a;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved == null ? void 0 : saved.shops)) {
        if (saved.playTime === void 0 && saved.stamp)
          saved.playTime = saved.stamp > 1e11 ? saved.stamp / 1e3 : saved.stamp;
        return normalize(saved);
      }
      for (const k of legacy) {
        const old = JSON.parse(localStorage.getItem(k));
        if ((_a = old == null ? void 0 : old.places) == null ? void 0 : _a.length) return migrate(old);
      }
    } catch {
    }
    return fresh();
  }
  function store(state) {
    if (state.sandbox) return;
    state.progress.stamp = Date.now();
    state.progress.playTime = state.sim.now;
    try {
      localStorage.setItem(key, JSON.stringify(state.progress));
    } catch {
      state.persistent = false;
    }
  }
  function resetSave() {
    for (const k of [key, ...legacy]) localStorage.removeItem(k);
    return fresh();
  }

  // src/ui/city.js
  var title = (i) => i < 6 ? venues[i].name : districts[i - 6].title;
  var visitSite = (m, i) => m.watch({ ...cityCentre(i), view: "city", site: i });
  function contract(m, index) {
    const { host, p } = m, s = p.shops[index];
    text("heading", title(index));
    button(host, "\u2039 Operations", () => m.go("city"));
    const pick = (s == null ? void 0 : s.ceo) || p.city.leads[index - 6];
    if (pick) {
      copy(host, "CEO \xB7 " + executives[index][pick - 1] + " reports to you.");
      copy(
        host,
        s ? money(s.remitted || 0) + " transferred directly to your wallet." : districts[index - 6].detail
      );
      button(host, "Visit business", () => s ? m.visit(index) : visitSite(m, index), "wide hot");
      return;
    }
    if (s && handoffLock(p, s)) {
      copy(host, "Before handing over \xB7 " + handoffLock(p, s));
      for (const [name, n, target2] of goals(p, index + 1)) bar(host, name, n, target2);
      button(host, "Work on this caf\xE9", () => m.visit(index), "wide hot");
      return;
    }
    copy(
      host,
      "Choose a permanent CEO. You keep control of construction and hiring." + (s ? " New sales go straight to your wallet." : "")
    );
    executives[index].forEach((name, k) => {
      const benefit = s ? k ? "5% more sales revenue. Orders count twice at Market Row." : "15% more sales revenue." : k ? "One extra crate every 30 seconds once the market opens." : "25% more income from this district.";
      card(
        host,
        name + " \xB7 " + (k ? "Logistics" : "Sales"),
        benefit,
        "Appoint",
        () => {
          if (!appoint(p, index, k + 1)) return;
          store(runtime);
          notify(name + " now runs " + title(index));
          if (s && p.shops.length < 6 && s.id === p.shops.length - 1) m.go("expand");
          else m.go("city");
        },
        "hr",
        true
      ).id = "appoint" + (k + 1);
    });
  }
  function shipping(m) {
    const { host, p, free } = m, c = p.city, t = tradeTerms;
    text("heading", "West Port");
    button(host, "\u2039 Operations", () => m.go("city"));
    button(host, "Watch the docks", () => visitSite(m, 2));
    bar(host, "Spice sacks", c.spices, 12);
    bar(host, "Preserve crates", c.crates, 24);
    copy(
      host,
      c.imports + " imports \xB7 " + c.exports + " exports \xB7 " + c.packed + "/5 toward the next crate. Keep caf\xE9s serving to pack goods."
    );
    if (c.voyage) {
      button(
        host,
        c.voyage.type + " \xB7 " + durationText(c.voyage.left) + " left \xB7 Resume",
        () => visitSite(m, 2),
        "hot wide"
      );
      return;
    }
    for (const type of ["import", "export"]) {
      const lock = tradeLock(p, type, free);
      const label = type === "import" ? "Import 6 sacks \xB7 " + (free ? "Free" : money(t.importCost)) : "Export for " + money(tradePayout(c));
      const detail2 = type === "import" ? "Bring in spices for export orders." : "Ship 4 crates with 2 spice sacks.";
      card(
        host,
        label,
        detail2,
        lock || "Send",
        lock ? null : () => {
          if (dispatch(p, type, free)) visitSite(m, 2);
        },
        "open",
        !lock
      ).id = "ship-" + type;
    }
    copy(
      host,
      "One ship \xB7 " + (c.leads.length >= 5 ? 22 : 35) + " seconds per run. Export proceeds enter the shared till."
    );
  }
  function site2(m, i) {
    const { host, p, free } = m, d = districts[i], needs = districtNeeds(p, i), lock = p.city.built !== i || buildLock(p);
    text("heading", d.title);
    button(host, "\u2039 Operations", () => m.go("city"));
    copy(host, d.detail + " Earns " + money(d.yield) + " every 30s under a CEO.");
    const b = button(
      host,
      lock ? "District locked" : "Build " + d.title + " \xB7 " + (free ? "Free" : money(d.cost)),
      () => {
        if (develop(p, i, free)) visitSite(m, i);
        else
          notify(
            p.till ? "Collect your till or earn more money" : "Need " + money(d.cost - p.cash) + " more"
          );
      },
      "wide hot"
    );
    b.disabled = !!lock;
    if (lock) b.className = "wide locked";
    checklist(m, needs, d.cost);
    button(host, "View the site", () => visitSite(m, i));
  }
  function placePage(m, key2) {
    var _a;
    const { host, p, free, sim } = m, c = p.city, d = places[key2];
    text("heading", d.title);
    button(host, "\u2039 Operations", () => m.go("city"));
    copy(host, d.detail + " Earns " + money(d.yield) + " every 30s.");
    if (placeBuilt(c, key2)) {
      copy(host, roofOf(key2) ? "Open now. Walk to its gold lift doors to go up." : "Open now.");
      button(host, "View it", () => visitSite(m, key2), "wide hot");
      return;
    }
    if (((_a = c.site) == null ? void 0 : _a.key) === key2) {
      const left = element(host, "div", "line", "");
      m.live(() => {
        var _a2;
        if (((_a2 = c.site) == null ? void 0 : _a2.key) !== key2) return;
        left.textContent = "Opens in " + durationText(c.site.until - sim.now);
      });
      button(host, "Watch the crew", () => visitSite(m, key2), "wide hot");
      return;
    }
    const lock = placeLock(p, key2);
    const b = button(
      host,
      lock ? "Plot locked" : "Build \xB7 " + (free ? "Free" : money(d.cost) + " \xB7 " + durationText(d.seconds)),
      () => {
        if (!buildPlace(p, key2, sim.now, free))
          return notify(p.till ? "Collect your till first" : "Need " + money(d.cost - p.cash) + " more");
        store(runtime);
        visitSite(m, key2);
      },
      "wide hot"
    );
    b.id = "buildPlace";
    b.disabled = !!lock;
    if (lock) b.className = "wide locked";
    checklist(m, placeNeeds(p, key2), d.cost);
    button(host, "View the plot", () => visitSite(m, key2));
  }
  function operations(m, page) {
    var _a, _b;
    const { p, host, free } = m, c = p.city, k = activeSite(c), next = districts[k];
    text("subtitle", "Founder \xB7 " + (free ? "Test" : money(p.cash)) + "  /  Till " + money(p.till));
    if (Number.isInteger(page)) return contract(m, page);
    if (page === "trade" && portOpen(c)) return shipping(m);
    if ((_a = page == null ? void 0 : page.startsWith) == null ? void 0 : _a.call(page, "place-")) return placePage(m, page.slice(6));
    const plot2 = /^site-(\d)$/.exec(page || "");
    if (plot2 && +plot2[1] >= c.built) return site2(m, +plot2[1]);
    const managed = cafeCount(p);
    text("heading", "City operations");
    const open = (i) => m.go("city", void 0, void 0, i);
    element(
      host,
      "div",
      "line",
      "Caf\xE9 CEOs " + managed + "/6 <span>" + money(cityIncome(c)) + " / 30s</span>"
    );
    if (c.built > c.leads.length)
      card(
        host,
        next.title,
        "Open for business. Appoint a CEO to start earning.",
        "Choose",
        () => open(k + 6),
        "hr",
        true
      ).id = "districtCEO";
    else if (next) {
      const lock = buildLock(p);
      card(host, next.title, next.detail, free ? "Free" : money(next.cost), () => visitSite(m, k), "plot");
      const b = button(
        host,
        lock || "Build " + next.title,
        () => {
          if (develop(p, k, free)) visitSite(m, k);
          else
            notify(
              p.till ? "Collect your till or earn more money" : "Need " + money(next.cost - p.cash) + " more"
            );
        },
        "wide hot"
      );
      b.disabled = !!lock;
      b.id = "buildDistrict";
      if (lock) checklist(m, districtNeeds(p, k), next.cost);
    } else
      copy(host, "All six districts are operating. Continue shipping goods and improving your caf\xE9s.");
    element(
      host,
      "small",
      "",
      "Town places \xB7 " + Object.keys(c.places || {}).length + " / " + placeKeys.length + " open"
    ).style.marginTop = "14px";
    for (const key2 of placeKeys) {
      const d = places[key2], built = placeBuilt(c, key2), busy2 = ((_b = c.site) == null ? void 0 : _b.key) === key2, left = missing(placeNeeds(p, key2));
      if (!built && !busy2 && placeMissing(c, key2).length) continue;
      card(
        host,
        d.title,
        built ? "Earns " + money(d.yield) + " every 30s" : d.detail,
        built ? "Open" : busy2 ? "Building" : left ? "Locked \xB7 " + left + " left" : free ? "Free" : money(d.cost),
        () => m.go("city", void 0, void 0, "place-" + key2),
        built ? "check" : left ? "lock" : d.cafe ? "open" : "plot",
        !built && !left
      ).id = "place-" + key2;
    }
    if (portOpen(c))
      button(
        host,
        "West Port \xB7 " + (c.voyage ? durationText(c.voyage.left) : "Import & export"),
        () => open("trade"),
        "wide hot"
      ).id = "tradeDesk";
    for (const s of p.shops.filter((s2) => !s2.ceo)) {
      const lock = handoffLock(p, s);
      card(
        host,
        title(s.id),
        lock || "Choose a CEO to run this caf\xE9",
        lock ? "Goals" : "Choose",
        () => open(s.id),
        "hr",
        !lock
      ).id = "delegate" + s.id;
    }
    button(host, "View city", () => visitSite(m, -1)).id = "skyline";
    if (managed) button(host, "Enter founder\u2019s office", () => visitSite(m, -2)).id = "headOffice";
    else
      copy(
        host,
        "Your office opens with your first CEO. Three caf\xE9 CEOs and a staffed market unlock the port."
      );
    element(host, "small", "", "City plan \xB7 " + money(c.income) + " earned");
    districts.forEach((d, i) => {
      const leader = c.leads[i];
      card(
        host,
        d.title,
        leader ? "CEO \xB7 " + executives[i + 6][leader - 1] + " \xB7 " + d.detail : d.cafes + " caf\xE9 CEOs" + (d.trades ? " \xB7 " + d.trades + " exports" : "") + " \xB7 " + money(d.cost),
        leader ? "Visit" : i < c.built ? "Choose" : i === c.built && !buildLock(p) ? "Ready" : "Locked",
        () => leader ? visitSite(m, i) : i < c.built ? open(i + 6) : open("site-" + i),
        leader ? "check" : i < c.built ? "plot" : "lock"
      );
    });
    for (const s of p.shops.filter((s2) => s2.ceo))
      card(
        host,
        title(s.id),
        "CEO \xB7 " + executives[s.id][s.ceo - 1],
        money(s.remitted || 0),
        () => open(s.id),
        "hr"
      );
    button(host, "Restaurant expansion", () => m.go("expand"));
  }

  // src/art/foley.js
  var rate2 = 24e3;
  var tau = Math.PI * 2;
  function dice(seed) {
    let s = seed;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function resonator(freq, width2) {
    const r = Math.exp(-Math.PI * width2 / rate2), a = 2 * r * Math.cos(tau * freq / rate2), b = -r * r, g2 = (1 - r * r) * Math.sin(tau * freq / rate2);
    let y1 = 0, y2 = 0;
    return (x) => {
      const y = g2 * x + a * y1 + b * y2;
      y2 = y1;
      y1 = y;
      return y;
    };
  }
  function lowpass(freq) {
    const k = 1 - Math.exp(-tau * freq / rate2);
    let y = 0;
    return (x) => y += k * (x - y);
  }
  function* level3(out, rms) {
    let mean = 0, power = 0;
    for (const v of out) mean += v / out.length;
    for (const v of out) power += (v - mean) ** 2 / out.length;
    const g2 = rms / Math.sqrt(power || 1);
    for (let i = 0; i < out.length; i++) {
      if (!(i & 4095)) yield;
      out[i] = 0.8 * Math.tanh((out[i] - mean) * g2 / 0.8);
    }
    return out;
  }
  function loop(raw, fade) {
    const n = raw.length - fade, out = raw.slice(0, n);
    for (let i = 0; i < fade; i++) {
      const t = i / fade * (Math.PI / 2);
      out[i] = raw[i] * Math.sin(t) + raw[n + i] * Math.cos(t);
    }
    return out;
  }
  var vowels = [
    [730, 1090, 2440],
    [570, 840, 2410],
    [440, 1020, 2240],
    [530, 1840, 2480],
    [300, 870, 2240]
  ];
  function* voice(out, random2, { pitch: pitch2, gain, shout }) {
    let phase = random2(), next = 0, start = 0, end = 0, loud = 0, glide = 1, mouth = null;
    const soften = lowpass(2600);
    for (let i = 0; i < out.length; i++) {
      if (!(i & 2047)) yield;
      if (i >= next) {
        const pause2 = random2() < 0.16 ? 0.35 + random2() * 0.9 : 0.02 + random2() * 0.05;
        const length = 0.11 + random2() * 0.15;
        start = i;
        end = i + length * rate2;
        next = end + pause2 * rate2;
        loud = 0.45 + random2() * 0.55;
        glide = 0.9 + random2() * 0.22;
        const v = vowels[Math.floor(random2() * vowels.length)];
        mouth = v.map((f, k) => resonator(f * (0.94 + random2() * 0.14), 90 + k * 50));
      }
      const u = (i - start) / (end - start);
      phase += pitch2 * glide * (1 + 0.05 * Math.sin(u * 3)) / rate2;
      const saw = 2 * (phase % 1) - 1;
      const env = u < 1 ? Math.sin(Math.PI * u) * loud : 0;
      const breath = (random2() - 0.5) * (shout ? 0.5 : 0.35);
      const x = soften(saw + breath) * env;
      out[i] += gain * (mouth[0](x) + 0.6 * mouth[1](x) + 0.22 * mouth[2](x));
    }
  }
  function* chatter() {
    const random2 = dice(41), raw = new Float32Array(rate2 * 10);
    for (let i = 0; i < 11; i++)
      yield* voice(raw, random2, {
        pitch: i % 2 ? 175 + random2() * 55 : 105 + random2() * 40,
        gain: 0.5 + random2() * 0.5
      });
    for (let i = 0; i < 9; i++) {
      const at = Math.floor(random2() * (raw.length - rate2)), f = 2300 + random2() * 1700, g2 = 0.02 + random2() * 0.03;
      for (let j = 0; j < rate2 * 0.16; j++) {
        const t = j / rate2;
        raw[at + j] += g2 * Math.min(1, t * 700) * Math.exp(-t * 38) * Math.sin(tau * f * t);
      }
    }
    return yield* level3(loop(raw, rate2), 0.11);
  }
  function* waves() {
    const random2 = dice(7), raw = new Float32Array(rate2 * 14), body2 = lowpass(900), spray = lowpass(3200);
    for (let i = 0; i < raw.length; i++) {
      if (!(i & 2047)) yield;
      const t = i / rate2, n = random2() * 2 - 1;
      const a = Math.max(0, Math.sin(tau * t / 6.5)) ** 2, b = Math.max(0, Math.sin(tau * t / 4.33 + 2)) ** 3;
      raw[i] = body2(n) * (0.5 + a + 0.6 * b) + spray(n) * 0.16 * (a * a + b);
    }
    return yield* level3(loop(raw, rate2), 0.11);
  }
  function* traffic2() {
    const random2 = dice(19), raw = new Float32Array(rate2 * 12), hum = lowpass(420), tyres = lowpass(1300);
    const cars2 = [1.5, 4.6, 7.4, 10.2];
    for (let i = 0; i < raw.length; i++) {
      if (!(i & 2047)) yield;
      const t = i / rate2, n = random2() * 2 - 1;
      let near3 = 0;
      for (const at of cars2) near3 += Math.exp(-(((t - at) / 0.75) ** 2));
      raw[i] = hum(n) * 0.8 + tyres(n) * 0.5 * near3;
    }
    return yield* level3(loop(raw, rate2), 0.1);
  }
  function* crickets() {
    const out = new Float32Array(rate2 * 6);
    for (const [f, every, shift, g2] of [
      [4100, 1, 0, 1],
      [4500, 1.5, 0.4, 0.6]
    ])
      for (let i = 0; i < out.length; i++) {
        if (!(i & 2047)) yield;
        const t = (i / rate2 + shift) % every;
        if (t < 0.42)
          out[i] += g2 * Math.sin(Math.PI * (t / 0.42)) * Math.sin(tau * 14 * t) ** 2 * Math.sin(tau * f * t);
      }
    return yield* level3(out, 0.05);
  }
  function* bird(kind2) {
    const random2 = dice(90 + kind2 * 13), out = new Float32Array(rate2), notes = 2 + kind2 % 3;
    for (let k = 0; k < notes; k++) {
      const at = Math.floor((0.03 + k * 0.17) * rate2), length = Math.floor((0.08 + random2() * 0.05) * rate2), from = 2500 + random2() * 900, to = from * (0.86 + random2() * 0.4);
      let phase = 0;
      for (let j = 0; j < length; j++) {
        const u = j / length;
        phase += (from + (to - from) * u) / rate2;
        out[at + j] += Math.sin(Math.PI * u) ** 2 * Math.sin(tau * phase);
      }
    }
    return yield* level3(out, 0.05);
  }
  function* cheer(big) {
    const random2 = dice(big ? 77 : 53), seconds = big ? 3 : 1.9, out = new Float32Array(Math.floor(rate2 * seconds));
    const people3 = big ? 18 : 9;
    for (let i = 0; i < people3; i++) {
      const at = random2() * 0.22, length = (big ? 1.5 : 0.9) + random2() * (big ? 0.9 : 0.45), low3 = (i % 2 ? 250 : 165) * (0.9 + random2() * 0.3), gain = 0.5 + random2() * 0.5, wide = random2();
      const mouth = [
        resonator(560 + wide * 260, 110),
        resonator(1250 + wide * 550, 150),
        resonator(2550, 220)
      ];
      const soften = lowpass(3e3);
      let phase = random2();
      const from = Math.floor(at * rate2), n = Math.min(out.length - from, Math.floor(length * rate2));
      for (let j = 0; j < n; j++) {
        if (!(j & 2047)) yield;
        const u = j / n, t = j / rate2;
        const lift2 = 1 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.25) ** 0.7);
        phase += low3 * lift2 * (1 + 0.012 * Math.sin(tau * 6 * t + i)) / rate2;
        const env = Math.min(1, t / 0.09) * (1 - u) ** 0.8;
        const x = soften(2 * (phase % 1) - 1 + (random2() - 0.5) * 0.9) * env * gain;
        out[from + j] += mouth[0](x) + 0.75 * mouth[1](x) + 0.3 * mouth[2](x);
      }
    }
    const claps = big ? 95 : 42;
    for (let i = 0; i < claps; i++) {
      const at = Math.floor((0.15 + random2() ** 1.3 * (seconds - 0.5)) * rate2), tone = resonator(1e3 + random2() * 1100, 700), g2 = (0.5 + random2() * 0.8) * (1 - at / out.length);
      yield;
      for (let j = 0; j < 0.05 * rate2 && at + j < out.length; j++) {
        const t = j / rate2;
        out[at + j] += g2 * tone((random2() * 2 - 1) * Math.min(1, t * 1500) * Math.exp(-t * 95));
      }
    }
    yield* level3(out, big ? 0.13 : 0.1);
    const tail = Math.floor(rate2 * 0.35);
    for (let j = 0; j < tail; j++) out[out.length - 1 - j] *= j / tail;
    return out;
  }

  // src/art/audio.js
  var volumes = ["Off", "Soft", "Full"];
  var soundLevel = (p) => p.music ?? 2;
  var sounds = {
    people: ["People", "Caf\xE9 chatter and crowds"],
    sea: ["Sea", "Waves on the beach"],
    traffic: ["Traffic", "Cars on the streets"],
    nature: ["Birds and crickets", "Birds by day, crickets by night"],
    cheers: ["Cheers", "Applause for achievements"]
  };
  var soundMix = (p, key2) => {
    var _a;
    return ((_a = p.mix) == null ? void 0 : _a[key2]) ?? 0.6;
  };
  var beds = { chatter: "people", waves: "sea", traffic: "traffic", crickets: "nature" };
  var near = (d, reach3) => Math.max(0, 1 - Math.max(0, d) / reach3) ** 2;
  function hear(p, shifts, x, z, height2) {
    var _a, _b;
    const lift2 = 1 / (1 + Math.max(0, height2 - 18) / 45);
    let people3 = ((_a = p.city) == null ? void 0 : _a.built) && z > 53 ? 0.05 : 0;
    for (const sh of shifts || [])
      people3 = Math.max(
        people3,
        0.24 * Math.min(1, sh.guests.length / 9) * near(Math.hypot(sh.v.x - x, sh.v.z - z) - 5, 24)
      );
    const road4 = Math.min(Math.abs(z - 45.5), ((_b = p.city) == null ? void 0 : _b.built) ? Math.abs(z - 93.5) : 999);
    return {
      chatter: people3 * lift2 * (p.night ? 1.2 : 1),
      waves: 0.42 * near(z + 19, 27) * lift2,
      traffic: 0.24 * near(road4 - 3, 20) * lift2,
      crickets: p.night ? 0.09 * lift2 : 0
    };
  }
  var makers = {
    cheer: () => cheer(false),
    ovation: () => cheer(true),
    waves,
    chatter,
    traffic: traffic2,
    crickets,
    bird0: () => bird(0),
    bird1: () => bird(1),
    bird2: () => bird(2),
    bird3: () => bird(3)
  };
  var rig = null;
  var timer = 0;
  var birdAt = 0;
  var balanceAt = 0;
  var quietUntil = 0;
  function build2(ctx3) {
    const out = ctx3.createBiquadFilter();
    out.type = "highpass";
    out.frequency.value = 160;
    out.connect(ctx3.destination);
    const scene2 = ctx3.createGain();
    scene2.gain.value = 0;
    scene2.connect(out);
    return { ctx: ctx3, out, scene: scene2, beds: {}, now: {}, clips: {}, queue: Object.keys(makers) };
  }
  function prepare() {
    if (!rig.queue.length) return;
    const name = rig.queue[0], until = performance.now() + 4;
    rig.work ??= makers[name]();
    let step;
    do
      step = rig.work.next();
    while (!step.done && performance.now() < until);
    if (!step.done) return;
    rig.queue.shift();
    rig.work = null;
    const { ctx: ctx3, clips } = rig, buffer = ctx3.createBuffer(1, step.value.length, rate2);
    buffer.copyToChannel(step.value, 0);
    clips[name] = buffer;
    if (!(name in beds)) return;
    const gain = play(name, 0, rig.scene, true);
    rig.beds[name] = gain;
    rig.now[name] = 0;
  }
  function play(name, volume, into, repeat = false) {
    const { ctx: ctx3, clips } = rig;
    if (!clips[name]) return null;
    const source = ctx3.createBufferSource(), gain = ctx3.createGain();
    source.buffer = clips[name];
    source.loop = repeat;
    gain.gain.value = volume;
    source.connect(gain).connect(into);
    source.start();
    return gain;
  }
  function balance() {
    var _a;
    const { ctx: ctx3, scene: scene2, now } = rig, p = runtime.progress, volume = p.sound ? [0, 0.4, 0.85][soundLevel(p)] : 0, { x, y: z } = visuals.cameraTarget;
    if (volume && !p.night && ctx3.currentTime > birdAt) {
      const loud = (0.2 + Math.random() * 0.25) * soundMix(p, "nature");
      if (birdAt && loud) play("bird" + Math.floor(Math.random() * 4), loud, scene2);
      birdAt = ctx3.currentTime + 7 + Math.random() * 11;
    }
    const glide = (name, param, value) => {
      if (Math.abs((now[name] ?? 0) - value) < 4e-3 && (value || !now[name])) return;
      now[name] = value;
      param.cancelScheduledValues(ctx3.currentTime);
      param.setTargetAtTime(value, ctx3.currentTime, 0.6);
    };
    glide("scene", scene2.gain, volume);
    const levels2 = hear(p, (_a = runtime.sim) == null ? void 0 : _a.shifts, x, z, visuals.radius);
    for (const [name, gain] of Object.entries(rig.beds))
      glide(name, gain.gain, levels2[name] * soundMix(p, beds[name]) * 1.5);
  }
  function audioOn() {
    if (!runtime.progress.sound && !rig) return;
    try {
      interfaceState.audioContext ??= new AudioContext({ latencyHint: "playback" });
      const ctx3 = interfaceState.audioContext;
      if (ctx3.state === "suspended") ctx3.resume();
      rig ??= build2(ctx3);
      if (timer) return;
      timer = setInterval(() => {
        if (ctx3.state !== "running") return;
        prepare();
        if (performance.now() < balanceAt) return;
        balanceAt = performance.now() + 400;
        balance();
      }, 30);
    } catch {
    }
  }
  function applaud(big = false) {
    const ctx3 = interfaceState.audioContext;
    if (!runtime.progress.sound || !rig || ctx3.state !== "running" || ctx3.currentTime < quietUntil) return;
    quietUntil = ctx3.currentTime + (big ? 3.4 : 2.4);
    const loud = 0.75 * soundMix(runtime.progress, "cheers") * (soundLevel(runtime.progress) === 1 ? 0.6 : 1);
    if (loud) play(big ? "ovation" : "cheer", loud, rig.out);
  }
  function audioOff() {
    var _a;
    clearInterval(timer);
    timer = 0;
    (_a = interfaceState.audioContext) == null ? void 0 : _a.suspend();
  }

  // src/ui/goals.js
  var names3 = {
    orders: (n) => "Serve " + n + " meals",
    sales: (n) => "Earn " + money(n) + " in sales",
    vip: (n) => "Serve " + n + " VIP guests",
    build: (n) => "Complete " + n + " improvement" + (n > 1 ? "s" : ""),
    parcels: (n) => "Send " + n + " courier parcel" + (n > 1 ? "s" : ""),
    cargo: (n) => "Complete " + n + " voyages",
    rounds: (n) => "Visit " + n + " district" + (n > 1 ? "s" : "") + " on foot"
  };
  function goalsPanel(m) {
    const { host, p } = m, c = club(p), rank2 = cityRank(p), next = nextRank(p);
    text("subtitle", "City rank " + rank2 + " of " + ranks.length);
    text("heading", ranks[rank2 - 1][0]);
    if (next) bar(host, "Next \xB7 " + next.name, next.points, next.need);
    copy(
      host,
      next ? "Open caf\xE9s, appoint CEOs and build districts to raise your city." : "Your city has reached the highest rank."
    );
    if (streetOpen(p))
      button(host, icon("walk") + "Walk the city streets", m.stroll, "wide hot").id = "openWalk";
    else copy(host, "Street view unlocks at " + ranks[streetRank - 1][0] + " \xB7 rank " + streetRank + ".");
    button(host, "Share a picture", () => m.go("share")).id = "openShare";
    const done2 = () => {
      store(runtime);
      m.go("goals");
    };
    if (goalsOpen(p)) {
      element(host, "small", "", "Today\u2019s goals");
      c.tasks.forEach((t, i) => {
        const ready = taskReady(p, t), n = taskCount(p, t);
        const row3 = element(host, "div", "goal-row" + (t.claimed ? " done" : ready ? " ready" : ""), "");
        bar(row3, names3[t.key](t.need), n, t.need, t.key === "sales");
        const b = button(
          row3,
          t.claimed ? "Claimed" : ready ? "Claim " + money(t.reward) : "Reward " + money(t.reward),
          () => {
            const won = claimTask(p, i);
            if (!won) return;
            applaud(won.card || won.stamped);
            burst(won.card ? 34 : 16);
            notify(
              won.card ? "Stamp card complete \xB7 " + money(won.paid) : won.stamped ? "All goals done \xB7 New stamp \xB7 " + money(won.paid) : money(won.paid) + " added to your wallet"
            );
            done2();
          },
          ready ? "hot" : ""
        );
        b.disabled = !ready;
        b.id = "claim" + i;
      });
      const stamps = element(host, "div", "stamps", "");
      stamps.setAttribute("role", "img");
      stamps.setAttribute("aria-label", c.stamps + " of " + stampCard + " stamps");
      for (let i = 0; i < stampCard; i++)
        element(stamps, "i", i < c.stamps ? "on" : "", i < c.stamps ? "\u2605" : "");
      copy(
        host,
        "Finish all three goals for a stamp. " + stampCard + " stamps pay " + money(cardReward(p)) + ". Stamps never expire, so take days off whenever you like. New goals arrive each calendar day."
      );
    } else copy(host, "Daily goals open after " + goalsFrom + " orders.");
    element(host, "small", "", "Medals");
    const rows3 = medals.map((row3) => [row3, medalState(p, row3)]);
    rows3.sort((a, b) => Number(b[1].ready) - Number(a[1].ready));
    for (const [[key2, ic, title2], s] of rows3) {
      const full2 = s.need === void 0;
      const el = card(
        host,
        title2 + ' <span class="tiers">' + "\u2605".repeat(s.tier) + "\u2606".repeat(s.max - s.tier) + "</span>",
        full2 ? s.n.toLocaleString("en-US") + " \xB7 Complete" : Math.min(s.n, s.need) + " / " + s.need,
        full2 ? "Gold" : s.ready ? "Claim " + money(medalReward(p, s.tier)) : money(medalReward(p, s.tier)),
        s.ready ? () => {
          const paid = claimMedal(p, key2);
          if (!paid) return;
          applaud();
          burst(20);
          notify(title2 + " medal \xB7 " + money(paid));
          done2();
        } : null,
        ic,
        s.ready
      );
      el.id = "medal-" + key2;
    }
  }

  // src/art/urban.js
  var white3 = 16447983;
  var blue = 1407915;
  var navy2 = 1588826;
  var red = 15685697;
  var sun2 = 16757291;
  var mint = 569243;
  function stall(root, x, z, i, size2 = 1) {
    const p = group(root, x, 0, z);
    p.scale.setScalar(size2);
    for (let j = -3; j <= 3; j++)
      box(p, j % 2 ? white3 : [red, mint, sun2][i % 3], j * 0.52, 2.41, 2.7, 0.52, 0.19, 2.9).rotation.x = 0.2;
    for (const side of [-1, 1]) cyl(p, wood, side * 1.62, 1.07, 3.82, 0.075, 2.14);
    box(p, wood, 0, 0.4, 3.38, 3.43, 0.83, 1.16);
    for (let k = -3; k <= 3; k++)
      for (let r = -1; r <= 1; r++)
        oval(p, [sun2, 6929476, red][(k + i + 3) % 3], k * 0.43, 0.92, 3.38 + r * 0.32, 0.15, 0.14);
  }
  function seat(p, x, z, dir) {
    box(p, navy2, x, 0.45, z, 0.68, 0.19, 0.64);
    box(p, navy2, x, 0.86, z - dir * 0.32, 0.68, 0.91, 0.15);
    cyl(p, steel, x, 0.21, z, 0.09, 0.42);
    cyl(p, steel, x, 0.06, z, 0.31, 0.09);
  }
  function headquarters(p, staff2) {
    box(p, 13866847, 0, 0.055, 0, 14, 0.11, 10.6);
    for (let i = -6; i <= 6; i++) box(p, 12814418, i, 0.115, 0, 0.021, 0.01, 10.6);
    box(p, navy2, 0, 1.58, -5.18, 14, 3.17, 0.28);
    for (const x of [-6.9, 6.9]) {
      box(p, white3, x, 0.85, 0, 0.22, 1.71, 10.52);
      for (let j = -2; j <= 2; j++) box(p, blue, x, 1.77, j * 2.07, 0.23, 0.56, 1.89);
    }
    for (const x of [-5.1, -3.2, 3.2, 5.1]) {
      box(p, white3, x, 1.85, -5, 1.61, 1.74, 0.19);
      box(p, blue, x, 1.85, -4.88, 1.47, 1.56, 0.12);
    }
    sign(p, "TAWA  \u2022  HQ", 0, 2.05, -4.83, 4.25, 1.23);
    const actors = [];
    for (const x of [-4.6, -1.55, 1.55, 4.6])
      for (const z of [-2, 2.31]) {
        if (x > 0 && z > 0) continue;
        const u = group(p, x, 0.13, z);
        box(u, white3, 0, 0.78, 0, 2.57, 0.13, 1.14);
        for (const side of [-1, 1]) box(u, navy2, side * 1.05, 0.38, 0, 0.1, 0.76, 0.85);
        box(u, navy2, 0, 1.36, 0.26, 1.03, 0.64, 0.1);
        box(u, 5823981, 0, 1.36, 0.2, 0.95, 0.54, 0.02);
        box(u, steel, 0, 1, 0.25, 0.09, 0.32, 0.11);
        box(u, navy2, 0, 0.863, -0.24, 0.78, 0.04, 0.26);
        cyl(u, red, 0.89, 0.967, 0.23, 0.105, 0.24);
        seat(u, 0, -1, 1);
        actors.push([x, z - 1]);
      }
    box(p, 1406312, 3.28, 0.13, 2.87, 5.68, 0.03, 4.1);
    oval(p, 15976584, 3.27, 0.97, 2.85, 2.16, 0.13, 0.87);
    for (const x of [2, 3.3, 4.6]) {
      for (const k of [-1, 1]) seat(p, x, 2.85 + 1.16 * k, -k);
      cyl(p, navy2, x, 0.51, 2.85, 0.085, 0.94);
      box(p, white3, x, 1.12, 2.85, 0.44, 0.04, 0.56).rotation.y = 0.21;
    }
    for (const x of [-6.1, 6.1]) {
      cyl(p, white3, x, 0.46, 4.55, 0.37, 0.71, 1.21);
      oval(p, 3775840, x, 1.34, 4.55, 0.43, 0.95);
    }
    bake(p);
    for (const [j, [x, z]] of actors.slice(0, Math.min(6, staff2)).entries()) {
      const g2 = person(p, j + 1, false, j % 2 ? "hr" : "manager");
      g2.position.set(x, 0.14, z);
      g2.sit(true);
      g2.pose(1, false);
    }
  }

  // src/art/ground.js
  function laid(name, size2, draw3, color = 16777215) {
    const key2 = name + ":" + color;
    if (mats[key2]) return mats[key2];
    const a = document.createElement("canvas");
    a.width = a.height = 256;
    const c = a.getContext("2d");
    draw3(c, 256, random(name));
    const map = new T.CanvasTexture(a);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 8;
    const m = new T.MeshStandardMaterial({ map, color, roughness: 0.92 });
    const scale2 = (1 / size2).toFixed(5);
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLaid;").replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 laidAt = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        laidAt = instanceMatrix * laidAt;
        #endif
        vLaid = (modelMatrix * laidAt).xz;`
      );
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vLaid;").replace("#include <map_fragment>", `diffuseColor *= texture2D(map, vLaid * ${scale2});`);
    };
    m.customProgramCacheKey = () => "laid" + scale2;
    return mats[key2] = m;
  }
  function random(seed) {
    let s = [...seed].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
    return () => (s = s * 1664525 + 1013904223 >>> 0) / 4294967296;
  }
  var grey = (v, alpha = 1) => `rgba(${v},${v},${v},${alpha})`;
  function grit(c, w, r) {
    c.fillStyle = grey(236);
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = grey(r() < 0.5 ? 222 : 246, 0.5);
      c.fillRect(r() * w, r() * w, 30 + r() * 70, 20 + r() * 50);
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = grey(r() < 0.55 ? 200 + r() * 25 : 250, 0.7);
      c.fillRect(r() * w, r() * w, 1 + r() * 1.5, 1 + r() * 1.5);
    }
  }
  function slabs(c, w, r) {
    c.fillStyle = grey(176);
    c.fillRect(0, 0, w, w);
    const n = 2, s = w / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        c.fillStyle = grey(232 + Math.floor(r() * 18));
        c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
        for (let k = 0; k < 120; k++) {
          c.fillStyle = grey(r() < 0.5 ? 215 : 252, 0.6);
          c.fillRect(i * s + 3 + r() * (s - 7), j * s + 3 + r() * (s - 7), 1.5, 1.5);
        }
      }
  }
  function blades(c, w, r) {
    c.fillStyle = grey(232);
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 6; i++) {
      c.fillStyle = grey(r() < 0.5 ? 214 : 250, 0.45);
      c.beginPath();
      c.arc(r() * w, r() * w, 20 + r() * 40, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = grey(r() < 0.5 ? 190 + r() * 30 : 255, 0.75);
      c.fillRect(r() * w, r() * w, 1.2, 2.5 + r() * 3);
    }
  }
  function boards(c, w, r) {
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) {
      const tone = r();
      c.fillStyle = `rgb(${158 + tone * 30},${92 + tone * 22},${54 + tone * 14})`;
      c.fillRect(0, i * s, w, s);
      for (let k = 0; k < 14; k++) {
        c.fillStyle = r() < 0.5 ? "rgba(90,45,22,.28)" : "rgba(255,230,190,.18)";
        c.fillRect(r() * w, i * s + 2 + r() * (s - 4), 40 + r() * 140, 1);
      }
      c.fillStyle = "rgba(60,30,15,.75)";
      c.fillRect(0, i * s, w, 2);
      c.fillRect(Math.floor(r() * w), i * s, 2, s);
    }
  }
  function flags(c, w, r) {
    c.fillStyle = "#9d907a";
    c.fillRect(0, 0, w, w);
    const rows3 = 4, h = w / rows3;
    for (let j = 0; j < rows3; j++) {
      let x = j % 2 ? -h * 0.6 : 0;
      while (x < w) {
        const l = h * (1 + r() * 0.9), tone = 224 + r() * 22;
        c.fillStyle = `rgb(${tone},${tone - 10},${tone - 26})`;
        c.fillRect(x + 2, j * h + 2, l - 4, h - 4);
        if (x + l > w) c.fillRect(x + 2 - w, j * h + 2, l - 4, h - 4);
        x += l;
      }
    }
  }
  var asphalt = (color) => laid("asphalt", 4, grit, color);
  var pavingOf = (color) => laid("paving", 1.2, slabs, color);
  var lawn = (color) => laid("grass", 3, blades, color);
  var concrete = (color) => laid("concrete", 3, grit, color);
  var deck2 = () => laid("deck", 1.6, boards);
  var flagstones = () => laid("flags", 2, flags);

  // src/art/port.js
  var white4 = 16775659;
  var ocean = 1132407;
  var yellow = 16755736;
  var orange = 15683629;
  var paints2 = [767661, 15155764, 2190295, 16753956, 8279732];
  function cargo(p, x, y, z, i) {
    const m = paints2[i % 5];
    box(p, m, x, y, z, 2.55, 1.22, 1.26);
    for (let k = -5; k <= 5; k++) box(p, m, x + k * 0.219, y, z, 0.057, 1.19, 1.327);
    for (const side of [-1, 1]) {
      box(p, dark, x + side * 1.29, y, z, 0.057, 1.13, 1.16);
      box(p, m, x + side * 1.32, y, z, 0.05, 1.08, 1.11);
      for (const dz of [-0.36, 0, 0.36]) box(p, white4, x + side * 1.36, y, z + dz, 0.03, 1.03, 0.027);
    }
    box(p, white4, x - 0.88, y + 0.24, z + 0.667, 0.48, 0.22, 0.023);
  }
  function freighter(p) {
    const ship = group(p);
    for (const [y, h, color] of [
      [0.04, 0.55, orange],
      [0.71, 1, ocean],
      [1.25, 0.12, white4],
      [1.36, 0.13, 6913929]
    ]) {
      box(ship, color, 0, y, 0, 13, h, 4.7);
      oval(ship, color, -6.35, y, 0, 2.58, h * 0.52, 2.35);
      for (let j = 0; j < 5; j++) box(ship, color, -6.55 - 0.43 * j, y, 0, 0.49, h, 4.56 - j * 0.55);
    }
    for (const side of [-1, 1]) {
      for (let x = -6; x < 7; x += 1.2) {
        cyl(ship, white4, x, 1.63, side * 2.28, 0.036, 0.47);
        cyl(ship, white4, x, 0.86, side * 2.355, 0.115, 0.06).rotation.x = Math.PI / 2;
      }
      box(ship, white4, 0, 1.87, side * 2.28, 13, 0.047, 0.05);
    }
    box(ship, white4, 4.65, 2.63, 0, 2.9, 2.48, 3.74);
    box(ship, ocean, 4.63, 3.97, 0, 3.12, 0.69, 4.1);
    for (const x of [3.1, 4.15, 5.2, 6.18]) box(ship, white4, x, 3.98, 0, 0.08, 0.78, 4.15);
    box(ship, white4, 4.62, 4.43, 0, 3.52, 0.24, 4.45);
    cyl(ship, orange, 5.3, 5.01, 0, 0.57, 1.09);
    cyl(ship, dark, 5.3, 5.56, 0, 0.59, 0.22);
    cyl(ship, steel, 3.73, 5.56, 0, 0.062, 2.53);
    box(ship, orange, 4.14, 6.48, 0, 0.83, 0.55, 0.066);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) {
        cargo(ship, -4.9 + 2.72 * j, 2.04, 1.43 * (k - 1), j + 2 * k);
        if (k !== 2 && j !== 0) cargo(ship, -4.9 + 2.72 * j, 3.28, 1.43 * (k - 1), j + k + 2);
      }
    return bake(ship);
  }
  function buildPort(world) {
    const root = group(world, -55, 0, -21), p = group(root);
    box(p, 7043976, 0, -0.04, 6, 31, 0.61, 17);
    box(p, concrete(11845568), 0, 0.285, 6, 31, 0.07, 17);
    for (let i = -15; i <= 15; i++) {
      box(p, i % 2 ? dark : yellow, i, 0.36, -2.37, 0.99, 0.17, 0.3);
      if (i % 3 === 0) cyl(p, dark, i, 0.04, -2.62, 0.42, 0.28).rotation.x = Math.PI / 2;
    }
    for (let k = -3; k <= 3; k++) {
      box(p, white4, k * 4, 0.333, 6, 0.11, 0.02, 5.7);
      box(p, yellow, k * 4, 0.333, 2.2, 3, 0.02, 0.1);
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const x = -12 + i * 2.8, z = 4 + j * 1.5;
        cargo(p, x, 0.94, z, i + j);
        if (i !== 2) cargo(p, x, 2.18, z, i + j + 1);
      }
    for (const side of [-1, 1]) {
      const x = side * 2.6;
      for (const z of [-1.3, 5]) {
        box(p, ocean, x, 0.66, z, 1, 0.8, 1.34);
        box(p, yellow, x, 4.17, z, 0.48, 6.8, 0.51);
        box(p, orange, x, 1.47, z, 0.51, 0.4, 0.54);
      }
      box(p, yellow, x, 7.67, -1.41, 0.5, 0.56, 14.64);
      box(p, yellow, x, 4.42, 1.85, 0.31, 0.31, 8.15).rotation.x = 0.75 * side;
      box(p, white4, x, 8.06, -1.38, 0.41, 0.15, 14.57);
      box(p, yellow, 0, 7.67, side * 6 - 1, 5.4, 0.54, 0.56);
    }
    box(p, white4, 2.69, 6.33, -1.86, 1.34, 1.84, 1.87);
    box(p, ocean, 2.69, 6.56, -1.86, 1.38, 0.88, 1.9);
    for (const x of [8, 12]) {
      cyl(p, white4, x, 2.43, 7, 1.82, 4.24);
      for (const y of [0.58, 3.8, 4.31]) cyl(p, orange, x, y, 7, 1.84, 0.16);
      cyl(p, steel, x, 4.83, 7, 1.85, 0.64, 0.3);
      cyl(p, steel, x, 2.84, 5, 0.12, 5);
    }
    cyl(p, steel, 10, 5.3, 5, 0.12, 4.2).rotation.z = Math.PI / 2;
    box(p, 15328470, -5, 2, 11, 16, 3.45, 5.3);
    box(p, 9148579, -5, 0.45, 11, 16.1, 0.9, 5.4);
    for (let j = -2; j <= 2; j++) {
      const x = j * 3 - 5;
      box(p, 10135472, x, 1.45, 13.68, 2.2, 2.5, 0.1);
      for (let y = 0.35; y < 2.65; y += 0.25) box(p, 8161941, x, y, 13.74, 2.2, 0.05, 0.04);
      box(p, j % 2 ? orange : yellow, x, 2.85, 13.72, 2.5, 0.22, 0.1);
    }
    for (const side of [-1, 1]) {
      const roof2 = box(p, 6000560, -5, 4.3, 11 + side * 1.42, 16.8, 0.14, 3.2);
      roof2.rotation.x = side * 0.42;
      for (let x = -8; x <= 8; x += 0.8) {
        const rib = box(p, 4881049, -5 + x, 4.38, 11 + side * 1.42, 0.08, 0.06, 3.2);
        rib.rotation.x = side * 0.42;
      }
      box(p, white4, -5, 3.75, 11 + side * 2.72, 16.2, 0.2, 0.2);
    }
    box(p, white4, -5, 4.95, 11, 16.9, 0.18, 0.3);
    for (const x of [-10, -5, 0]) box(p, 14217979, x, 4.55, 12.05, 1.6, 0.05, 1).rotation.x = 0.42;
    for (let i = -14; i <= 14; i += 3.5) cyl(p, dark, i, 0.55, -1.9, 0.16, 0.45);
    sign(p, "WEST PORT", -5, 3.35, 13.8, 6, 1.05);
    bake(p);
    const ship = freighter(root), lift2 = group(root);
    box(lift2, orange, 0, 0, 0, 3.25, 0.25, 1.45);
    cargo(lift2, 0, -0.76, 0, 3);
    bake(lift2);
    const trolley = group(root);
    box(trolley, ocean, 0, 7.99, 0, 5.88, 0.43, 1.49);
    bake(trolley);
    const lines2 = [-1.25, 1.25].map((x) => box(root, dark, x, 0, 0, 0.058, 1, 0.062));
    const crew2 = [0, 1, 2].map((k) => {
      const g2 = person(root, 2 * k, false, true, k === 1 ? 16020770 : yellow);
      const load2 = group(g2, 0, 1.03, 0.44);
      box(load2, 12943422, 0, 0, 0, 0.57, 0.49, 0.42);
      box(load2, white4, 0, 0, 0, 0.096, 0.51, 0.44);
      bake(load2);
      return { g: g2, load: load2 };
    });
    return {
      root,
      step(t, dt, c) {
        const v = c.voyage, age = v ? 1 - v.left / v.duration : 0;
        const outbound = (v == null ? void 0 : v.type) === "export";
        const sailing = v ? outbound ? (age - 0.35) / 0.65 : age / 0.65 : 0;
        const travel3 = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, sailing))), 2);
        ship.position.set(-travel3 * 50, 0.05 * Math.sin(1.3 * t), -5.52 - travel3 * travel3 * 11);
        ship.rotation.y = -travel3 * 0.33;
        ship.rotation.x = 0.013 * Math.sin(1.9 * t);
        const cycle = v ? outbound ? Math.min(age / 0.35, 1) : Math.min(1, (1 - age) / 0.35) : 0.5 + 0.5 * Math.sin(t * 0.54);
        const slide = 0.5 - 0.5 * Math.cos(Math.PI * cycle);
        const z = 3.5 - slide * 8.9, y = 2.04 + slide * 3.3 + 2.34 * Math.sin(cycle * Math.PI);
        lift2.position.set(0, y, z);
        lift2.visible = travel3 < 2e-3;
        if (!lift2.visible) lift2.position.y = 7;
        trolley.position.z = z;
        for (const rope2 of lines2) {
          rope2.position.z = z;
          rope2.visible = lift2.visible;
          rope2.scale.y = 8 - y;
          rope2.position.y = (8 + y) / 2;
        }
        crew2.forEach(({ g: g2, load: load2 }, k) => {
          const u = (t * 0.13 + k * 0.33) % 1, dir = u < 0.5 ? 1 : -1;
          g2.position.set(-9 + 12 * Math.min(u, 1 - u) + k * 5.7, 0.33, -0.66 + k * 1.06);
          g2.rotation.y = dir * Math.PI / 2;
          g2.gait = 0.88;
          g2.phase = t * 6.42 + k;
          load2.visible = outbound ? dir === 1 : dir === -1;
          g2.pose(dt, load2.visible);
        });
      }
    };
  }

  // src/art/cityset.js
  var names4 = Object.keys(kinds);
  var sources = /* @__PURE__ */ new Map();
  var place3 = new T.Object3D();
  var last = new T.Vector3(1e6, 0, 0);
  var houses;
  var trees;
  var pools;
  var changed;
  var mode;
  function matrixAt2(x, z, turn, size2) {
    place3.position.set(x, 0, z);
    place3.rotation.y = turn;
    place3.scale.setScalar(size2);
    place3.updateMatrix();
    return place3.matrix.clone();
  }
  function setBlock(key2, lots4 = [], plants = []) {
    sources.set(key2, {
      houses: lots4.map(({ kind: kind2, x, z, turn, colour }) => ({
        x,
        z,
        y: kinds[kind2].floors * 1.6,
        kind: names4.indexOf(kind2),
        colour: new T.Color(tones[kinds[kind2].wall][colour % tones[kinds[kind2].wall].length]),
        at: matrixAt2(x, z, turn * Math.PI / 2, 1),
        level: -1
      })),
      trees: plants.map(([x, z, n = 0, size2 = 1]) => {
        const k = Math.abs(Math.round(n));
        return {
          x,
          z,
          y: 4,
          kind: k % 4,
          colour: new T.Color(greens[k % 4]),
          at: matrixAt2(x, z, k * 1.7, size2 * (0.92 + k * 3 % 5 * 0.06)),
          level: -1
        };
      })
    });
    changed = true;
  }
  function setup(world) {
    const make = (draw3, max, options) => {
      const g2 = new T.Group();
      draw3(g2);
      return pool(world, bake(g2), max, options);
    };
    houses = names4.map(
      (name) => [0, 1, 2].map((level4) => make((g2) => drawKind(g2, name, level4), 60, { shadows: level4 < 2 }))
    );
    trees = [0, 1, 2, 3].map((k) => [
      make((g2) => realTree(g2, 0, 0, k), 260, { shadows: true }),
      make((g2) => farTree(g2), 500, { shadows: true, tinted: true })
    ]);
    pools = { houses, trees };
  }
  function drawSet(world) {
    if (!pools) setup(world);
    const street2 = interfaceState.mode === "walk", eye = camera.position;
    if (mode !== street2) {
      mode = street2;
      changed = true;
      for (const list of houses) list[1].shadows(!street2);
      for (const list of trees) list[1].shadows(!street2);
    }
    if (!changed && eye.distanceTo(last) < 3) return;
    last.copy(eye);
    const strong = quality().shadows, near3 = street2 ? strong ? 62 : 40 : 120, leafy = street2 ? strong ? 46 : 28 : 100, dirty = /* @__PURE__ */ new Set();
    const pick = (o, ends) => {
      const d = Math.hypot(o.x - eye.x, o.y - eye.y, o.z - eye.z);
      let level4 = 0;
      while (level4 < ends.length && d > ends[level4] + (o.level > level4 ? -3 : 3)) level4++;
      return level4;
    };
    for (const [type, ends] of [
      ["houses", [near3, visuals.radius > 150 ? 420 : 250]],
      ["trees", [leafy]]
    ]) {
      if (changed) for (const list of pools[type]) for (const p of list) dirty.add(p);
      for (const source of sources.values())
        for (const o of source[type]) {
          const level4 = pick(o, ends);
          if (level4 === o.level) continue;
          if (o.level >= 0) dirty.add(pools[type][o.kind][o.level]);
          dirty.add(pools[type][o.kind][level4]);
          o.level = level4;
        }
    }
    if (!dirty.size) return;
    for (const type of ["houses", "trees"])
      for (const source of sources.values())
        for (const o of source[type]) {
          const p = pools[type][o.kind][o.level];
          if (dirty.has(p)) p.add(o.at, o.colour);
        }
    for (const p of dirty) p.flush();
    changed = false;
  }

  // src/art/street.js
  function highStreet(root) {
    const p = group(root, 0, 0, 32.3);
    p.rotation.y = Math.PI;
    const road4 = asphalt(7568262), mid = 32.3 - highRoad.z, long2 = highRoad.reach * 2, z = mid + highRoad.half, far = mid - highRoad.half;
    box(p, road4, 0, -0.21, mid, long2, 0.13, highRoad.half * 2);
    box(p, pavingOf(15264486), 0, -0.133, z + 1.35, long2, 0.22, 2.7);
    for (let j = -124; j <= 124; j++) {
      box(p, j % 2 ? 15905342 : 2569280, j * 1.25, -0.084, z, 1.24, 0.164, 0.228);
      if (Math.abs(j) < 48) box(p, 10334121, j * 1.2, -0.017, z + 1.4, 0.02, 0.013, 2.4);
    }
    for (const side of [-1, 1])
      box(p, 16379091, 0, -0.133, mid + side * (highRoad.half - 0.4), long2, 0.014, 0.09);
    for (let j = -51; j <= 51; j++) box(p, cream, j * 3, -0.129, mid, 1.6, 0.018, 0.13);
    for (const x of [-77, 0, 77])
      for (let k = -3; k <= 3; k++) box(p, 16250078, x, -0.122, mid + k * 1.36, 3, 0.016, 0.66);
    for (let x of [-14, -7.2, 1.2, 8.3, 15]) {
      cyl(p, dark, x, 1.76, far - 0.5, 0.07, 3.55);
      box(p, dark, x, 3.55, far + 0.14, 0.11, 0.131, 1.42);
      box(p, bulb, x, 3.45, far + 0.65, 0.367, 0.06, 0.635);
    }
  }
  var vehiclesPerLane = 18;
  var spacing = 17.3;
  var lanes = [highRoad.z - 2.5, highRoad.z + 2.5];
  function setupTraffic() {
    visuals.world.cars = [];
    for (let lane2 = 0; lane2 < 2; lane2++) {
      for (let i = 0; i < vehiclesPerLane; i++) {
        const model2 = vehicle(visuals.world, i + lane2 * 4);
        model2.g.rotation.y = lane2 ? Math.PI : 0;
        visuals.world.cars.push({
          ...model2,
          lane: lane2,
          dir: lane2 ? -1 : 1,
          delay: 0,
          half: model2.half,
          speed: lane2 ? 6.1 : 7.4,
          offset: i * spacing + lane2 * 4 + i % 3 * 0.89
        });
      }
    }
  }
  function traffic3(dt = 0) {
    const length = vehiclesPerLane * spacing;
    yieldTraffic(visuals.world.cars, interfaceState.mode === "walk" && interfaceState.walker, dt);
    for (const car2 of visuals.world.cars) {
      const { g: g2, dir, lane: lane2, offset, axles, radius } = car2;
      const distance2 = runtime.time * car2.speed - car2.delay;
      const x = dir * ((offset + distance2) % length - length / 2);
      car2.x = x;
      car2.z = lanes[lane2];
      g2.visible = Math.abs(x - visuals.cameraTarget.x) < (interfaceState.mode === "walk" ? 90 : Math.max(22, visuals.radius * camera.aspect * 0.65 + 5));
      g2.position.set(x, -0.135, lanes[lane2]);
      if (!g2.visible) continue;
      car2.detail(nearView(x, lanes[lane2]));
      for (const pair of axles) pair.rotation.z = -distance2 / radius;
    }
  }
  var nearView = (x, z) => Math.hypot(x - visuals.cameraTarget.x, z - visuals.cameraTarget.y) < (interfaceState.mode === "walk" ? 34 : visuals.radius < 62 ? 60 : -1);
  function deliveryVan() {
    visuals.rider = group(visuals.world);
    let p = group(visuals.rider);
    for (let x of [-0.53, 0.53]) {
      let tire = cyl(p, 1580575, x, 0.27, 0, 0.259, 0.15);
      tire.rotation.x = 1.57;
      cyl(p, steel, x, 0.27, 0, 0.14, 0.158).rotation.x = 1.57;
    }
    box(p, 11286815, 0, 0.49, 0, 1.18, 0.28, 0.42);
    box(p, dark, -0.18, 0.71, 0, 0.7, 0.15, 0.39);
    box(p, gold, -0.62, 0.94, 0, 0.54, 0.65, 0.6);
    box(p, cream, -0.62, 0.95, 0, 0.55, 0.086, 0.61);
    box(p, 11352347, 0.53, 0.78, 0, 0.18, 0.71, 0.38).rotation.z = 0.22;
    oval(p, cream, 0.62, 1.09, 0, 0.125, 0.128);
    oval(p, 2116166, 0, 1.12, 0, 0.197, 0.427, 0.215).rotation.z = -0.21;
    oval(p, 14062931, 0.094, 1.56, 0, 0.17, 0.196);
    oval(p, dark, 0.123, 1.542, 0, 0.18, 0.083, 0.183);
    for (let v of [-1, 1]) {
      oval(p, 2306112, 0.085, 0.682, 0.222 * v, 0.15, 0.337, 0.084).rotation.z = 0.35;
      oval(p, 2116166, 0.285, 1.185, 0.174 * v, 0.264, 0.083, 0.081).rotation.z = -0.39;
    }
    bake(p);
    visuals.rider.visible = false;
  }

  // src/art/transit.js
  function metro(p, moving2) {
    const z = 91;
    for (const at of metroLine.pillars) {
      const x = (at - metroLine.x) / 2;
      box(p, white3, x, 2, z, 0.62, 4, 0.67);
      box(p, steel, x, 3.74, z, 1, 0.39, 2.14);
    }
    const mid = -metroLine.x / 2;
    box(p, white3, mid, 4, z, 158, 0.37, 2.58);
    for (const side of [-1, 1]) box(p, navy2, mid, 4.26, z + 0.55 * side, 158, 0.14, 0.12);
    for (let i = -5; i <= 5; i++) {
      const x = i * 1.47;
      cyl(p, white3, x, 5.52, 89, 0.1, 3.26);
      oval(p, mint, x, 7.04, 90.66, 0.82, 0.39, 2.97);
      oval(p, white3, x - 0.71, 7.09, 90.66, 0.09, 0.42, 3.02);
    }
    sign(p, "CENTRAL", 0, 6.79, 93.65, 5.52, 1.05);
    const train = group(moving2);
    for (let i = -1; i <= 1; i++) {
      const x = i * 6.83;
      box(train, white3, x, 1, 0, 6.68, 1.87, 1.89);
      box(train, blue, x, 0.58, 0, 6.69, 0.22, 1.96);
      for (let j = -3; j <= 3; j++) box(train, navy2, x + j * 0.92, 1.27, 0, 0.84, 0.71, 1.96);
      if (i) oval(train, white3, x + i * 3.18, 0.98, 0, 1.61, 0.93, 0.95);
    }
    bake(train);
    return (t) => {
      train.position.set(mid + 66 * Math.sin(t * 0.18), 4.33, z);
    };
  }
  function terminal(p, moving2) {
    box(p, 10663613, 0, -0.14, 106, 77, 0.31, 25.6);
    box(p, 3950684, 0, 0.04, 110, 76, 0.051, 6);
    for (let i = -11; i <= 11; i++) box(p, white3, i * 2.96, 0.08, 110, 1.73, 0.021, 0.137);
    for (const side of [-1, 1]) {
      box(p, white3, 0, 0.082, 110 + side * 2.77, 76, 0.013, 0.11);
      for (let i = -4; i <= 4; i++) box(p, white3, 34 * side, 0.096, 110 + i * 0.55, 2, 0.022, 0.22);
      for (const x of [13, 20, 27]) {
        const u = group(p, x * side, 0, 98);
        box(u, white3, 0, 1.6, 0, 6, 3.2, 6.3);
        box(u, navy2, 0, 1.4, 3.16, 5.12, 2.75, 0.05);
        oval(u, blue, 0, 3.21, 0, 3.17, 0.97, 3.38);
        box(p, sun2, x * side, 0.08, 105.4, 0.13, 0.03, 8.6);
      }
    }
    for (let i = -2; i <= 2; i++) {
      box(p, blue, i * 3, 2, 99, 2.89, 4, 7 - Math.abs(i));
      oval(p, white3, i * 3, 4, 99, 2.71, 0.58, 5 - Math.abs(i));
    }
    cyl(p, white3, 8, 4, 101, 1.14, 8, 0.7);
    cyl(p, navy2, 8, 8.32, 101, 1.63, 1.59, 1.25);
    cyl(p, white3, 8, 9.2, 101, 2.17, 0.28);
    cyl(p, steel, 8, 10, 101, 0.09, 2);
    oval(p, red, 8, 11, 101, 0.19, 0.21);
    for (let i = -2; i <= 2; i++) {
      const z = 102.52 - Math.abs(i) * 0.5;
      for (const dx of [-0.94, 0, 0.94]) box(p, white3, i * 3 + dx, 1.96, z, 0.079, 3.92, 0.09);
      for (const y of [1.22, 2.41, 3.67]) box(p, 7785962, i * 3, y, z, 2.94, 0.09, 0.09);
      oval(p, 3192795, i * 3, 4.43, 99, 1.27, 0.28, 3.44 - Math.abs(i) * 0.53);
    }
    sign(p, "BAY AIRPORT", 0, 3.78, 104.16, 7, 1.36);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) box(p, white3, side * 30, 0.093, 107.85 + i * 0.47, 2, 0.04, 0.27);
      for (let i = 0; i < 7; i++) {
        const x = side * (10 + i * 4);
        cyl(p, white3, x, 0.48, 115.1, 0.071, 0.96);
        oval(p, sun2, x, 0.98, 115.1, 0.15, 0.1);
      }
      for (const x of [13, 20, 27]) {
        for (let j = -2; j <= 2; j++) box(p, steel, x * side + j, 1.42, 101.22, 0.05, 2.81, 0.08);
        box(p, white3, x * side, 2.79, 101.28, 5.41, 0.16, 0.16);
      }
    }
    const plane = group(moving2);
    oval(plane, white3, 0, 0, 0, 6, 0.94, 0.97);
    oval(plane, navy2, 4.72, 0.32, 0, 0.65, 0.39, 0.61);
    for (let j = -4; j <= 4; j++)
      box(plane, blue, j * 0.76, 0.21, 0, 0.33, 0.4, 1.91 - 0.058 * Math.abs(j));
    for (const side of [-1, 1]) {
      box(plane, white3, -0.79, 0, side * 3.23, 1.73, 0.24, 5.83).rotation.y = -side * 0.37;
      box(plane, red, -4.28, 0.43, side * 1.4, 1.05, 0.18, 2.51).rotation.y = -side * 0.41;
      cyl(plane, red, -0.42, -0.53, side * 2.64, 0.49, 1.85).rotation.z = Math.PI / 2;
      cyl(plane, navy2, 0.53, -0.53, side * 2.64, 0.37, 0.09).rotation.z = Math.PI / 2;
    }
    box(plane, red, -4.52, 1.08, 0, 1.4, 2.44, 0.21).rotation.z = 0.41;
    bake(plane);
    return (t) => {
      const x = (t * 5 + 43) % 151 - 53;
      plane.position.set(x, 1.17 + Math.max(0, x - 13) * 0.32 + Math.max(0, -x - 29) * 0.29, 110);
      plane.rotation.z = Math.max(0, Math.min(0.24, (x - 10) * 0.044));
      plane.visible = x < 86;
    };
  }

  // src/art/marina.js
  var deck3 = 11565647;
  var white5 = 16514038;
  var navy3 = 2046550;
  var glass2 = 4090502;
  var sail;
  function yacht(p, x, z, n, turn) {
    const g2 = group(p, x, 0.15, z);
    g2.rotation.y = turn;
    const long2 = n % 3 ? 7 : 9;
    box(g2, white5, 0, 0.45, 0, long2 * 0.72, 0.9, 2.3);
    shape(g2, sail ??= bow(), white5, long2 * 0.36, 0.45, 0, long2 * 0.28, 0.9, 1.15);
    box(g2, navy3, -0.1, 0.06, 0, long2 * 0.98, 0.14, 2.34);
    box(g2, 14272420, -long2 * 0.06, 0.92, 0, long2 * 0.6, 0.05, 2);
    if (n % 2) {
      box(g2, white5, -long2 * 0.08, 1.35, 0, long2 * 0.38, 0.8, 1.7);
      box(g2, glass2, -long2 * 0.04, 1.4, 0, long2 * 0.39, 0.3, 1.72);
      box(g2, white5, -long2 * 0.12, 1.85, 0, long2 * 0.22, 0.2, 1.5);
    } else {
      cyl(g2, steel, long2 * 0.05, 4.4, 0, 0.07, 7.6);
      box(g2, steel, -long2 * 0.12, 1.65, 0, long2 * 0.36, 0.08, 0.08);
      box(g2, n % 4 ? navy3 : 2915724, -long2 * 0.12, 1.8, 0, long2 * 0.34, 0.22, 0.24);
      box(g2, glass2, -long2 * 0.18, 1.08, 0, long2 * 0.22, 0.25, 1.3);
    }
  }
  function bow() {
    const g2 = new T.BufferGeometry();
    const v = [-0.5, -0.5, -1, -0.5, -0.5, 1, 0.5, -0.5, 0, -0.5, 0.5, -1, -0.5, 0.5, 1, 0.5, 0.5, 0];
    g2.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g2.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(12), 2));
    g2.setIndex([0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5]);
    g2.computeVertexNormals();
    return g2.toNonIndexed().setIndex([...Array(24).keys()]);
  }
  function marina(world) {
    const p = group(world, 72, 0, -21);
    box(p, deck3, 0, 0.32, -13, 3.2, 0.2, 26);
    for (let z = -1; z > -26; z -= 3)
      for (const s of [-1, 1]) cyl(p, 6112818, s * 1.5, -0.4, z, 0.12, 1.6);
    for (let z = -4; z > -26; z -= 7) {
      cyl(p, navy3, 1.45, 1.9, z, 0.06, 3.2);
      box(p, 16770976, 1.45, 3.5, z, 0.22, 0.22, 0.22);
    }
    let n = 0;
    for (let k = 0; k < 4; k++) {
      const z = -6 - k * 5.5;
      for (const s of [-1, 1]) {
        box(p, deck3, s * 7.6, 0.3, z, 12, 0.16, 1.1);
        for (let x = 3; x <= 13; x += 3.3) cyl(p, 6112818, s * x, -0.4, z, 0.1, 1.5);
        yacht(p, s * 8, z + 2.6, n++, s < 0 ? Math.PI : 0);
        if (k < 3) yacht(p, s * 8.6, z - 2.7, n++, s < 0 ? Math.PI : 0);
      }
    }
    for (let i = 0; i < 26; i++) {
      const a = -0.2 + i / 25 * 1.9, x = 22 * Math.cos(a) - 6, z = -30 + 10 * Math.sin(a);
      oval(p, i % 3 ? 10131343 : 8354933, x, 0.3, z, 1.4, 0.9 + i % 2 * 0.3, 1.2);
    }
    box(p, white5, -5.5, 1.5, -1.5, 5, 3, 3.6);
    box(p, 3108804, -5.5, 3.15, -1.5, 5.4, 0.3, 4);
    box(p, glass2, -5.5, 1.6, 0.32, 3.8, 1.3, 0.05);
    cyl(p, steel, -8.5, 3, -1.5, 0.06, 6);
    box(p, 14240570, -8.1, 5.6, -1.5, 0.7, 0.45, 0.03);
    bake(p);
    return p;
  }
  function fair(g2) {
    const w = group(g2, -17, 0, -21);
    w.rotation.y = 0.5;
    const r = 9, hub = r + 1.4;
    for (const s of [-1, 1]) {
      shape(w, new T.TorusGeometry(r, 0.12, 6, 40), 15790836, 0, hub, s * 0.7, 1, 1, 1);
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        box(
          w,
          14212578,
          Math.cos(a) * r / 2,
          hub + Math.sin(a) * r / 2,
          s * 0.7,
          r,
          0.06,
          0.06
        ).rotation.z = a;
      }
      for (const t of [-1, 1]) {
        const leg = box(w, 3108804, t * 2.4, hub / 2, s * 1.4, 0.3, hub + 0.6, 0.3);
        leg.rotation.z = -t * 0.27;
        leg.rotation.x = s * 0.08;
      }
    }
    cyl(w, steel, 0, hub, 0, 0.35, 2.2).rotation.x = Math.PI / 2;
    const colours = [15289916, 16761405, 3126694, 4882390, 15760309, 9425231];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, x = Math.cos(a) * r, y = hub + Math.sin(a) * r - 0.75;
      box(w, colours[i % 6], x, y, 0, 1.1, 0.9, 1.2);
      box(w, white5, x, y + 0.55, 0, 1.25, 0.12, 1.35);
    }
    box(w, 15130575, 0, 0.1, 0, 9, 0.2, 4.4);
    const c = group(g2, 2, 0, -22);
    cyl(c, 15130575, 0, 0.15, 0, 3.4, 0.3);
    cyl(c, 16044907, 0, 0.42, 0, 3.1, 0.24);
    cyl(c, 14240570, 0, 1.9, 0, 0.35, 3.2);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, x = Math.cos(a) * 2.4, z = Math.sin(a) * 2.4;
      cyl(c, 14201948, x, 1.9, z, 0.04, 3);
      if (i % 2) box(c, i % 4 === 1 ? white5 : 9067068, x, 1.3, z, 0.25, 0.5, 0.8).rotation.y = -a;
    }
    cyl(c, 14240570, 0, 3.9, 0, 3.6, 1.2, 0.08);
    cyl(c, white5, 0, 3.32, 0, 3.62, 0.18);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      box(
        c,
        i % 2 ? white5 : 16761405,
        Math.cos(a) * 3.55,
        3.05,
        Math.sin(a) * 3.55,
        0.6,
        0.4,
        0.08
      ).rotation.y = Math.PI / 2 - a;
    }
    cyl(c, 16761405, 0, 4.7, 0, 0.3, 0.6);
  }

  // src/art/town.js
  var road2 = asphalt(7568262);
  var grass = 9165903;
  var kerb = 15985366;
  var paving = pavingOf(15790316);
  var groundOf = (c) => c.isMaterial ? c : (c >> 8) % 256 > (c >> 16) % 256 + 30 ? lawn(c) : pavingOf(c);
  function slab(p, c, points2, y, h) {
    const s = new T.Shape(points2.map(([x, z]) => new T.Vector2(x, -z))), g2 = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), n = g2.attributes.position.count;
    g2.setIndex(Array.from({ length: n }, (_, i) => i));
    g2.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g2, material(c));
    m.position.y = y;
    p.add(m);
    return g2;
  }
  var half3 = (x) => x === centre.x ? boulevard : street;
  function zebra(p, x, z, along, width2) {
    const n = Math.floor(width2 / 1.3);
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 1.3;
      box(
        p,
        white3,
        x + (along ? u : 0),
        -0.066,
        z + (along ? 0 : u),
        along ? 0.62 : 2.6,
        0.02,
        along ? 2.6 : 0.62
      );
    }
  }
  function lamp(p, x, z, dx = 0, dz = 0) {
    box(p, navy2, x, 2.7, z, 0.15, 5.4, 0.15);
    box(p, navy2, x, 0.2, z, 0.34, 0.4, 0.34);
    box(
      p,
      navy2,
      x + dx * 0.7,
      5.35,
      z + dz * 0.7,
      0.12 + Math.abs(dx) * 1.3,
      0.1,
      0.12 + Math.abs(dz) * 1.3
    );
    box(p, bulb, x + dx * 1.2, 5.26, z + dz * 1.2, 0.5, 0.1, 0.5);
    streetLight(p, x + dx * 1.2, 5.15, z + dz * 1.2);
  }
  function bench(p, x, z, turn = 0) {
    const g2 = group(p, x, 0, z);
    g2.rotation.y = turn;
    box(g2, wood, 0, 0.45, 0, 1.7, 0.09, 0.5);
    box(g2, wood, 0, 0.78, -0.26, 1.7, 0.4, 0.08);
    for (const u of [-0.7, 0.7]) box(g2, navy2, u, 0.22, 0, 0.1, 0.44, 0.46);
  }
  function palm(p, x, z, n = 0) {
    const h = 4.6 + n % 3 * 0.7;
    box(p, 10120003, x, h / 2, z, 0.26, h, 0.26);
    for (let i = 0; i < 7; i++) {
      const a = i * 2 * Math.PI / 7 + n;
      gem(
        p,
        i % 2 ? 3122010 : 5750092,
        x + Math.cos(a) * 0.95,
        h - 0.1,
        z + Math.sin(a) * 0.95,
        1.15,
        0.12,
        0.34
      ).rotation.set(0, -a, -0.38, "YXZ");
    }
  }
  function streets(p) {
    const { x, top, bottom } = limits;
    box(p, road2, 0, -0.18, (top + bottom) / 2, x * 2 + 1.2, 0.21, bottom - top);
    const marks2 = (x0, z0, x1, z1) => {
      const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 4.6), flat = z0 === z1;
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        box(
          p,
          white3,
          x0 + (x1 - x0) * k,
          -0.068,
          z0 + (z1 - z0) * k,
          flat ? 2.1 : 0.14,
          0.018,
          flat ? 0.14 : 2.1
        );
      }
    };
    const island = (x0, z0, x1, z1) => {
      const flat = z0 === z1, l = flat ? x1 - x0 : z1 - z0, u = (x0 + x1) / 2, t = (z0 + z1) / 2;
      if (l < 4) return;
      box(p, kerb, u, -0.02, t, flat ? l : 1.7, 0.18, flat ? 1.7 : l);
      box(p, lawn(grass), u, 0.04, t, flat ? l - 0.4 : 1.3, 0.1, flat ? 1.3 : l - 0.4);
      const n = Math.max(1, Math.round(l / 7));
      for (let i = 0; i < n; i++) {
        const k = ((i + 0.5) / n - 0.5) * (l - 2);
        palm(p, u + (flat ? k : 0), t + (flat ? 0 : k), i);
        for (const s of [-1.8, 1.8]) {
          const fx2 = u + (flat ? k + s : 0), fz = t + (flat ? 0 : k + s);
          oval(p, 4169036, fx2, 0.3, fz, flat ? 0.8 : 0.45, 0.36, flat ? 0.45 : 0.8);
          for (let f = -1; f <= 1; f++)
            oval(
              p,
              [red, sun2, 14904272, 16777215][(i + f + 3) % 4],
              fx2 + (flat ? f * 0.45 : f % 2 * 0.18),
              0.6,
              fz + (flat ? f % 2 * 0.18 : f * 0.45),
              0.17,
              0.1,
              0.17
            );
        }
      }
    };
    const gap2 = (cx, cz, away2) => {
      if (cx === centre.x && cz === centre.z) return 32;
      return (away2 ? half3(cx) : cz === centre.z ? boulevard : street) + 4.4;
    };
    for (const cx of columns)
      for (const [i, cz] of rows.entries()) {
        const from = i ? rows[i - 1] + gap2(cx, rows[i - 1]) : limits.top + 4, to = cz - gap2(cx, cz);
        (cx === centre.x ? island : marks2)(cx, from, cx, to);
      }
    for (const cz of rows)
      for (let i = 1; i < columns.length; i++) {
        const from = columns[i - 1] + gap2(columns[i - 1], cz, true), to = columns[i] - gap2(columns[i], cz, true);
        (cz === centre.z ? island : marks2)(from, cz, to, cz);
      }
    for (const cx of columns)
      for (const cz of rows) {
        const ring2 = cx === centre.x && cz === centre.z, w = cz === centre.z ? boulevard : street, dx = ring2 ? 27 : half3(cx) + 1.9, dz = ring2 ? 27 : w + 1.9;
        if (cx + dx < x) zebra(p, cx + dx, cz, false, w * 2);
        if (cx - dx > -x) zebra(p, cx - dx, cz, false, w * 2);
        zebra(p, cx, cz - dz, true, half3(cx) * 2);
        if (cz + dz < bottom) zebra(p, cx, cz + dz, true, half3(cx) * 2);
      }
    for (let i = 0; i < 28; i++) {
      const a = i * Math.PI / 14;
      box(
        p,
        white3,
        circus.lane * Math.cos(a),
        -0.068,
        centre.z + circus.lane * Math.sin(a),
        0.14,
        0.018,
        1.6
      ).rotation.y = -a;
    }
  }
  function plant(g2, x, z, n = 0, size2 = 1) {
    (g2.userData.trees ??= []).push([x, z, n, size2]);
  }
  function streetTree(p, x, z, n) {
    box(p, 9071178, x, 0.02, z, 1.2, 0.03, 1.2);
    plant(p, x, z, n);
  }
  function pad(p, b, ground2) {
    const made2 = [
      slab(p, kerb, outline(b), -0.09, 0.075),
      slab(p, paving, outline(b, 0.28), -0.09, 0.09),
      slab(p, groundOf(ground2), outline(b, pavement), -0.06, 0.075)
    ];
    const w = blockSize.w / 2 - 1.3, d = blockSize.d / 2 - 1.3;
    const clear = (x, z) => !b.inner || Math.hypot(x - centre.x, z - centre.z) > circus.ring + 1.6;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = b.x + (i - 2.5) * 10, z = b.z + s * d;
        if (!clear(x, z)) continue;
        if (i % 2 === 1) lamp(p, x, z, 0, s);
        else streetTree(p, x, z, i + b.x + s);
      }
      for (let i = 0; i < 5; i++) {
        const x = b.x + s * w, z = b.z + (i - 2) * 10;
        if (!clear(x, z)) continue;
        if (i % 2 === 1) lamp(p, x, z, s, 0);
        else streetTree(p, x, z, i + b.z + s);
      }
    }
    gatherLights(p);
    return () => made2.forEach((g2) => g2.dispose());
  }
  function buildings(g2, key2) {
    const { buildings: list = [], roof: top } = grounds[key2];
    for (const [n, spec] of list.entries())
      building(g2, spec, { n: n + key2.length, open: !!top && spec[0] === top.x && spec[1] === top.z });
  }
  function table(p, x, y, z, c = red, n = 0) {
    const g2 = group(p, x, y, z);
    cyl(g2, white3, 0, 0.74, 0, 0.55, 0.07);
    cyl(g2, navy2, 0, 1.3, 0, 0.05, 2.6);
    cyl(g2, c, 0, 2.55, 0, 1.5, 0.62, 0.06);
    cyl(g2, white3, 0, 2.23, 0, 1.53, 0.07);
    for (let i = 0; i < 3; i++) {
      const a = i * 2 * Math.PI / 3 + n;
      box(g2, wood, Math.cos(a) * 1.02, 0.42, Math.sin(a) * 1.02, 0.44, 0.09, 0.44);
      box(g2, wood, Math.cos(a) * 1.23, 0.7, Math.sin(a) * 1.23, 0.1, 0.5, 0.44).rotation.y = -a;
    }
    cyl(g2, sun2, 0.2, 0.84, 0.1, 0.07, 0.12);
  }
  function lights2(p, x0, y0, z0, x1, z1, n = 12) {
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      gem(p, bulb, x0 + (x1 - x0) * k, y0 - Math.sin(k * Math.PI) * 0.7, z0 + (z1 - z0) * k, 0.1, 0.12);
    }
  }
  function roofCafe(p, r, c, name) {
    const { x, z, w, d, y } = r;
    box(p, 13208146, x, y - 0.03, z, w - 0.4, 0.1, d - 0.4);
    for (let i = -5; i <= 5; i++)
      box(p, 11893060, x + i * (w - 1) / 11, y + 0.018, z, 0.04, 0.02, d - 0.5);
    for (const s of [-1, 1]) {
      box(p, 10149104, x, y + 0.55, z + s * d / 2, w, 0.9, 0.06);
      box(p, white3, x, y + 1.04, z + s * d / 2, w, 0.09, 0.14);
      box(p, 10149104, x + s * w / 2, y + 0.55, z, 0.06, 0.9, d);
      box(p, white3, x + s * w / 2, y + 1.04, z, 0.14, 0.09, d);
      for (const t of [-1, 1]) cyl(p, navy2, x + s * w / 2, y + 2.4, z + t * d / 2, 0.09, 4.8);
      lights2(p, x - w / 2, y + 4.7, z + s * d / 2, x + w / 2, z + s * d / 2, 18);
      lights2(p, x + s * w / 2, y + 4.7, z - d / 2, x - s * w / 2, z + d / 2, 18);
      for (let i = -1; i <= 1; i++) {
        box(p, white3, x + i * 5.4 + s, y + 0.3, z + d / 2 - 0.7, 1.7, 0.6, 0.6);
        oval(p, 3516500, x + i * 5.4 + s, y + 0.75, z + d / 2 - 0.7, 0.85, 0.35, 0.34);
      }
    }
    const back = z - d / 2 + 1.6;
    box(p, wood, x, y + 0.55, back + 0.7, 6, 1.1, 0.8);
    box(p, white3, x, y + 1.13, back + 0.7, 6.2, 0.09, 1);
    box(p, navy2, x, y + 1.5, back - 0.9, 6.2, 3, 0.2);
    for (let i = -3; i <= 3; i++)
      box(p, i % 2 ? white3 : c, x + i * 0.9, y + 3, back + 0.2, 0.9, 0.14, 2.5).rotation.x = 0.2;
    for (const u of [-2, 0, 2]) cyl(p, steel, x + u, y + 1.4, back + 0.6, 0.18, 0.45);
    sign(p, name, x, y + 4.1, back, 7.5, 1.3);
    roofTables(r).forEach(([u, t], i) => table(p, x + u, y, z + t, i % 2 ? c : sun2, i));
  }
  var garden = (g2, points2) => points2.forEach(([x, z, size2], i) => plant(g2, x, z, i + Math.round(x), size2));
  function lift(g2, z) {
    box(g2, 14725196, 0, 1.6, z, 3, 3.2, 0.3);
    for (const u of [-0.62, 0.62]) box(g2, 12447482, u, 1.45, z + 0.1, 1.12, 2.6, 0.2);
    cyl(g2, red, 0, 3.7, z, 0.62, 0.9, 0.02);
  }
  var ground = {
    homes: grass,
    park: grass,
    maidan: 10149468,
    corner: 15525594,
    trucks: 14868180
  };
  var draw = {
    office(g2) {
      buildings(g2, "office");
      garden(g2, [
        [-10.5, 21],
        [7.4, 4],
        [7.8, 0],
        [-11.4, 9]
      ]);
      bench(g2, 8.4, 9, -Math.PI / 2);
      bench(g2, -11, 14, Math.PI / 2);
    },
    homes(g2) {
      buildings(g2, "homes");
      garden(g2, [
        [-11, -9],
        [-11, 8],
        [2, -10],
        [11, 9],
        [0, 8],
        [11, -10],
        [19, -21]
      ]);
      box(g2, 15778426, 4, 0.03, -1, 11, 0.03, 9);
      for (const x of [0.6, 3.4]) box(g2, red, x, 1.2, -1, 0.12, 2.4, 0.12);
      box(g2, red, 2, 2.4, -1, 3, 0.1, 0.1);
      box(g2, sun2, 2, 0.6, -1, 0.6, 0.06, 0.3);
      box(g2, mint, 7, 1, -1, 0.7, 0.08, 3).rotation.x = 0.6;
      bench(g2, -4, -1, Math.PI / 2);
      bench(g2, 4, 5, Math.PI);
    },
    market(g2) {
      buildings(g2, "market");
      grounds.market.stalls.forEach(([x, z], i) => stall(g2, x, z, i, 1.12));
      sign(g2, "MARKET ROW", -18, 6.4, 25.9, 9, 1.7);
      garden(g2, [
        [-13, -21],
        [2, -21],
        [-22, -8],
        [-14, -3],
        [12, -9],
        [12, 9]
      ]);
    },
    corner(g2) {
      buildings(g2, "corner");
      const [x, z, r] = grounds.corner.round;
      cyl(g2, 16248800, x, 0.4, z, r, 0.8);
      cyl(g2, 8378606, x, 1.9, z, r - 0.12, 2.4);
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, u = Math.cos(a), t = Math.sin(a);
        box(g2, white3, x + u * r, 1.9, z + t * r, 0.2, 2.6, 0.2).rotation.y = -a;
        box(g2, i % 2 ? white3 : red, x + u * (r + 0.7), 3.2, z + t * (r + 0.7), 2, 0.14, 2.3).rotation.set(
          0,
          -a,
          -0.22,
          "YXZ"
        );
      }
      cyl(g2, 16747084, x, 5, z, r, 3.3);
      cyl(g2, 8378606, x, 5, z, r + 0.05, 1.7);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        box(g2, white3, x + Math.cos(a) * r, 5, z + Math.sin(a) * r, 0.3, 1.9, 0.3).rotation.y = -a;
      }
      cyl(g2, white3, x, 6.75, z, r + 0.3, 0.35);
      cyl(g2, 1409146, x, 7.7, z, r - 0.2, 1.7, 0.3);
      cyl(g2, white3, x, 9.4, z, 0.95, 1.7, 1.3);
      cyl(g2, 8013094, x, 10.2, z, 1.16, 0.12);
      for (const y of [9, 9.8]) box(g2, white3, x + 1.5, y, z, 0.8, 0.22, 0.24);
      box(g2, white3, x + 1.9, 9.4, z, 0.22, 1, 0.24);
      sign(g2, "CORNER CAF\xC9", x, 4, z + r + 1.8, 6, 1.1);
      grounds.corner.tables.forEach(([u, t], i) => table(g2, u, 0, t, i % 2 ? sun2 : red, i));
    },
    park(g2) {
      fair(g2);
      for (const s of [-1, 1]) box(g2, 15784360, 0, 0.03, 4, 58, 0.03, 2.6).rotation.y = s * 0.62;
      cyl(g2, 14273970, 11, 0.09, -7, 9, 0.18);
      cyl(g2, 3129314, 11, 0.16, -7, 8.4, 0.1);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, r = 1.6 + i % 6 * 1.1, x = 11 + Math.cos(a) * r, z = -7 + Math.sin(a) * r;
        cyl(g2, 3120469, x, 0.23, z, 0.5, 0.05);
        if (i % 2) gem(g2, 16748480, x, 0.36, z, 0.22, 0.2);
      }
      cyl(g2, 9067835, -12, 3.2, -5, 1.6, 6.4, 0.7);
      for (let i = 0; i < 11; i++) {
        const a = i * 2 * Math.PI / 11, u2 = Math.cos(a), t2 = Math.sin(a);
        cyl(g2, 9726015, -12 + u2 * 4.6, 3, -5 + t2 * 4.6, 0.14, 6);
        oval(g2, i % 2 ? 3119692 : 5682759, -12 + u2 * 5.2, 7.6 + i % 3 * 0.8, -5 + t2 * 5.2, 3.9, 2.4);
      }
      oval(g2, 8178512, -12, 10, -5, 5.4, 2.9);
      const [u, t] = [-13, 17];
      box(g2, 1603692, u, 0.6, t, 3.4, 1.2, 2.2);
      box(g2, white3, u, 1.24, t, 3.6, 0.1, 2.5);
      for (const a of [-1.5, 1.5]) for (const b of [-0.9, 0.9]) cyl(g2, wood, u + a, 1.6, t + b, 0.07, 2.4);
      for (let i = -3; i <= 3; i++) box(g2, i % 2 ? white3 : sun2, u + i * 0.56, 2.85, t, 0.56, 0.16, 3);
      sign(g2, "CHAI", u, 3.4, t + 1.3, 2.6, 0.8);
      bench(g2, 11, 4.6, Math.PI);
      bench(g2, 5, 4, 2.6);
      bench(g2, -2, -13, 0.4);
      bench(g2, -8, 11, -0.6);
      garden(g2, [
        [23, 20],
        [14, 21],
        [4, 22],
        [23.6, 9],
        [23.6, -21],
        [12, -22],
        [1, -22],
        [-11, -22],
        [-23, -21],
        [-24, -9],
        [-24, 4],
        [-23.6, 13],
        [-4, 21]
      ]);
    },
    rooftop(g2) {
      const r = grounds.rooftop.roof;
      buildings(g2, "rooftop");
      roofCafe(g2, r, 15224890, "ROOFTOP CAF\xC9");
      lift(g2, r.z + r.d / 2 + 0.2);
      garden(g2, [
        [-22.6, 20],
        [22.6, 20],
        [-22.6, 8],
        [22.6, 8],
        [-9, -6],
        [0, -6],
        [9, -6]
      ]);
    },
    maidan(g2) {
      cyl(g2, 16777215, 0, 0.03, 3.4, 20.6, 0.02);
      cyl(g2, 8179526, 0, 0.04, 3.4, 20.3, 0.03);
      box(g2, 14201719, 0, 0.06, 3.4, 3, 0.03, 22);
      for (const s of [-1, 1])
        for (const u of [-0.11, 0, 0.11]) cyl(g2, wood, u, 0.36, 3.4 + s * 10, 0.03, 0.72);
      for (let i = 0; i < 4; i++)
        box(g2, i % 2 ? white3 : 3111369, 0, 0.3 + i * 0.3, -19.4 - i * 1.1, 29, 0.6 * (i + 1), 1.1);
      for (let i = -7; i <= 7; i++)
        box(g2, i % 2 ? white3 : red, i * 2, 5, -21.4, 2, 0.14, 6).rotation.x = 0.14;
      for (const u of [-14.4, 0, 14.4]) cyl(g2, navy2, u, 2.5, -23.6, 0.12, 5);
      for (const s of [-1, 1])
        for (const z of [-21, 22]) {
          cyl(g2, steel, s * 24.4, 8, z, 0.22, 16);
          box(g2, bulb, s * 24.4, 16.2, z, 3, 1.9, 0.3);
        }
      sign(g2, "MAIDAN", 0, 6.2, -18.2, 8, 1.5);
    },
    cinema(g2) {
      buildings(g2, "cinema");
      const c = group(g2, 0, 0, 8);
      c.scale.set(1.6, 1.45, 1.6);
      box(c, 9060336, 0, 5, -1.5, 26, 10, 17);
      shadow(c, 1, -1, 35, 24);
      for (let i = -6; i <= 6; i++) box(c, i % 2 ? 10839551 : 7154640, i * 2, 5.6, -1.5, 0.5, 8.6, 17.3);
      box(c, 16765502, 0, 10.2, -1.5, 26.8, 0.5, 17.8);
      box(c, navy2, 0, 1.2, 7, 18, 2.4, 0.3);
      for (let i = -7; i <= 7; i++) box(c, 8378606, i * 1.15, 0.8, 7.1, 0.95, 1.5, 0.2);
      box(c, 16732013, 0, 2.9, 8, 20, 0.7, 3);
      for (let i = -14; i <= 14; i++) box(c, bulb, i * 0.7, 2.7, 9.52, 0.16, 0.16, 0.1);
      box(c, white3, 0, 6.2, 7.2, 15, 3.4, 0.3);
      sign(c, "STARLIGHT CINEMA", 0, 6.2, 7.9, 14, 2.6);
      for (const s of [-1, 1]) {
        box(c, 16765502, s * 11, 5.5, 7.2, 2, 8, 0.6);
        for (let i = 0; i < 6; i++) box(c, bulb, s * 11, 2.6 + i * 1.2, 7.55, 0.36, 0.36, 0.1);
      }
      garden(g2, [
        [-24, 22.6],
        [24, 22.6]
      ]);
    },
    trucks(g2) {
      buildings(g2, "trucks");
      const colors2 = [red, mint, 8019184, sun2];
      grounds.trucks.solids.forEach(([x, z, w], i) => {
        const o = group(g2, x, 0, z);
        if (w < 4) o.rotation.y = Math.PI / 2;
        box(o, colors2[i], 0, 1.75, 0, 6, 2.5, 2.5);
        box(o, white3, 0, 2.95, 0, 6.1, 0.3, 2.6);
        box(o, white3, -0.5, 1.95, 1.2, 3.4, 1.15, 0.16);
        box(o, 3352863, -0.5, 1.95, 1.27, 3.1, 0.95, 0.1);
        box(o, 10149104, 2.7, 2, 0, 0.8, 1, 2.2);
        for (let j = -2; j <= 2; j++)
          box(o, j % 2 ? white3 : colors2[i], -0.5 + j * 0.7, 2.75, 1.95, 0.7, 0.1, 1.5).rotation.x = 0.25;
        for (const u of [-1.9, 1.9]) cyl(o, 1843494, u, 0.45, 0, 0.45, 2.55).rotation.x = Math.PI / 2;
        shadow(o, 0, 0, 8, 4.4);
      });
      grounds.trucks.tables.forEach(([x, z], i) => table(g2, x, 0, z, colors2[i % 4], i));
      for (const z of [-2, 5.6, 12.6, 19.6]) {
        for (const x of [-22, 0, 22]) cyl(g2, navy2, x, 2.4, z, 0.08, 4.8);
        lights2(g2, -22, 4.8, z, 0, z, 20);
        lights2(g2, 0, 4.8, z, 22, z, 20);
      }
      garden(g2, [
        [24.6, 22],
        [-24.6, 22],
        [24.6, 8],
        [-24.6, 8]
      ]);
    },
    hotel(g2) {
      const r = grounds.hotel.roof, front = r.z + r.d / 2;
      buildings(g2, "hotel");
      box(g2, 12862779, 0, 4.5, front + 1.6, 12, 0.4, 3.6);
      for (const u of [-5.4, 5.4]) cyl(g2, 14725196, u, 2.2, front + 3, 0.2, 4.4);
      sign(g2, "GRAND HOTEL", 0, 5.8, front + 3, 11, 1.9);
      roofCafe(g2, r, 2785232, "SKY LOUNGE");
      lift(g2, front + 0.2);
      box(g2, 16050902, 0, 0.04, -14, 24, 0.06, 14);
      box(g2, white3, 0, 0.16, -14, 18, 0.3, 9);
      box(g2, 2934762, 0, 0.3, -14, 17, 0.06, 8);
      for (let i = -4; i <= 4; i++) {
        box(g2, i % 2 ? white3 : 16765502, i * 2.4, 0.35, -20, 0.7, 0.12, 1.8);
        box(g2, i % 2 ? white3 : 16765502, i * 2.4, 0.6, -20.8, 0.7, 0.1, 0.7).rotation.x = 0.7;
      }
      garden(g2, [
        [-24.4, -6],
        [24.4, -6],
        [-24.4, 1],
        [24.4, 1],
        [-24.4, 14],
        [24.4, 14]
      ]);
    }
  };
  var { rooftop: low2, hotel: high } = { rooftop: grounds.rooftop.roof, hotel: grounds.hotel.roof };
  var people = {
    corner: [
      [-20.2, 0, 5.8, 2.4],
      [-5, 0, 20.4, Math.PI],
      [-2.2, 0, 13.4, -1]
    ],
    rooftop: [
      [-3, low2.y, low2.z + 5, 0.6],
      [3, low2.y, low2.z - 5.6, Math.PI],
      [5, low2.y, low2.z + 4, -0.8]
    ],
    trucks: [
      [-18, 0, -3.4, Math.PI],
      [-6, 0, -3.4, Math.PI],
      [6, 0, -3.4, Math.PI]
    ],
    hotel: [
      [-4, high.y, high.z + 6, 0.3],
      [2.4, high.y, high.z - 7, Math.PI]
    ],
    maidan: [
      [0.8, 0, 12.4, Math.PI],
      [-0.9, 0, -5.4, 0],
      [12, 0, 6, -1.6],
      [-14, 0, 0, 1.5],
      [2, 0, 17, Math.PI]
    ],
    park: [
      [-13, 0, 20, Math.PI],
      [-2, 0, -11.8, 0.4]
    ]
  };
  function guest(g2, [x, y, z, a], i) {
    const who = person(g2, i + 5);
    who.position.set(x, y, z);
    who.rotation.y = a;
    who.scale.setScalar(stature(i + 3));
    who.pose(1, false);
  }
  function vacant(g2, title2) {
    garden(g2, [
      [-20, -17],
      [-6, -20],
      [9, -18],
      [21, -14],
      [20, 8],
      [-21, 5],
      [-14, 18],
      [12, 20]
    ]);
    for (let i = 0; i < 12; i++)
      oval(
        g2,
        [16765502, 16743836, 16777215][i % 3],
        Math.sin(i * 5) * 16,
        0.1,
        Math.cos(i * 3) * 14,
        0.4,
        0.14
      );
    if (title2) board(g2, title2, 23.4);
  }
  function board(g2, title2, z) {
    for (const u of [-2.7, 2.7]) cyl(g2, wood, u, 1.3, z - 0.2, 0.11, 2.6);
    sign(g2, title2.toUpperCase(), 0, 2.2, z, 5.6, 1);
  }
  function works2(g2, w = 30, d = 22) {
    box(g2, 12164986, 0, 0.05, 0, w + 4, 0.08, d + 2);
    for (let f = 0; f < 3; f++) {
      box(g2, 13620178, 0, 1.4 + f * 3, 0, w - 1, 0.3, d - 1);
      for (const t of [-1, 1]) {
        for (const u of [-1, -0.33, 0.33, 1])
          cyl(g2, 14715436, u * w / 2, 1.5 + f * 3, t * d / 2, 0.09, 3);
        box(g2, wood, 0, 1.6 + f * 3, t * d / 2, w, 0.12, 0.8);
      }
    }
    const x = w / 2 + 1.6;
    cyl(g2, 16761390, x, 8, 0, 0.35, 16);
    box(g2, 16761390, x - 4, 16, 0, 15, 0.5, 0.5);
    box(g2, 7173239, x + 3, 15.6, 0, 1.6, 1.3, 1);
    cyl(g2, steel, x - 9, 13.4, 0, 0.04, 5);
    box(g2, 11883836, x - 9, 10.8, 0, 1.8, 0.7, 1.2);
  }
  function fountain(g2, state) {
    cyl(g2, kerb, 0, -0.04, 0, circus.island, 0.1);
    if (state !== "open") {
      cyl(g2, grass, 0, -0.01, 0, circus.island - 0.5, 0.08);
      if (state === "works") return works2(g2, 9, 9);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.5;
        plant(g2, Math.cos(a) * 8, Math.sin(a) * 8, i, 0.8);
      }
      return board(g2, "Fountain Square", 5);
    }
    cyl(g2, 15849902, 0, -0.01, 0, circus.island - 0.4, 0.06);
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      box(
        g2,
        i % 2 ? 15316332 : 16777215,
        Math.cos(a) * 9,
        0.025,
        Math.sin(a) * 9,
        4.6,
        0.02,
        0.7
      ).rotation.y = -a;
    }
    cyl(g2, white3, 0, 0.45, 0, 6, 0.9);
    cyl(g2, 14933195, 0, 0.92, 0, 6.15, 0.08);
    cyl(g2, 2934762, 0, 0.96, 0, 5.6, 0.06);
    cyl(g2, white3, 0, 1.8, 0, 0.9, 2.4, 0.75);
    cyl(g2, white3, 0, 2.95, 0, 2.2, 0.55, 1.45);
    cyl(g2, 2934762, 0, 3.24, 0, 2.95, 0.06);
    cyl(g2, white3, 0, 4, 0, 0.5, 1.8, 0.75);
    cyl(g2, white3, 0, 4.9, 0, 1.05, 0.4, 1.5);
    cyl(g2, 2934762, 0, 5.12, 0, 1.4, 0.05);
    cyl(g2, 16037690, 0, 5.8, 0, 0.16, 1.3);
    cyl(g2, 16037690, 0, 6.5, 0, 0.7, 0.16, 1.2);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8, x = Math.cos(a) * 11, z = Math.sin(a) * 11;
      bench(g2, Math.cos(a) * 8, Math.sin(a) * 8, Math.PI / 2 - a);
      if (i % 2) palm(g2, x, z, i);
      else {
        cyl(g2, white3, x, 0.3, z, 0.8, 0.6, 1.2);
        oval(g2, [red, sun2, 14904272, 16747069][i / 2], x, 0.75, z, 0.95, 0.4);
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.2;
      lamp(g2, Math.cos(a) * 10.6, Math.sin(a) * 10.6);
    }
    gatherLights(g2);
  }
  function water(parent) {
    const n = 96, m = new T.InstancedMesh(
      new T.SphereGeometry(0.11, 6, 5),
      new T.MeshBasicMaterial({ color: 14285055 }),
      n
    ), at = new T.Matrix4();
    m.frustumCulled = false;
    m.position.set(centre.x, 0, centre.z);
    parent.add(m);
    return (t, shown) => {
      m.visible = shown;
      if (!shown) return;
      for (let i = 0; i < n; i++) {
        const jet = i % 16, outer = jet % 2, a = jet * Math.PI / 8, k = (t * 0.9 + Math.floor(i / 16) / 6 + outer * 0.08) % 1;
        const r = outer ? 5.1 - k * 3.4 : 1.4 + k * 3.2, y = outer ? 1 + 7.4 * k * (1 - k) + k * 1.2 : 5.1 + 1.4 * k - 5.4 * k * k, s = 0.7 + 0.9 * Math.sin(k * Math.PI);
        at.makeScale(s, s * 1.5, s).setPosition(Math.cos(a) * r, y, Math.sin(a) * r);
        m.setMatrixAt(i, at);
      }
      m.instanceMatrix.needsUpdate = true;
    };
  }

  // src/art/districts.js
  var road3 = 3753305;
  function harbourRoad(p) {
    box(p, road3, -52, -0.16, 17.8, 7, 0.26, 49.6);
    for (let j = -2; j <= 16; j++) box(p, white3, -52, -0.01, j * 2.55, 0.113, 0.022, 1.18);
    for (const side of [-1, 1]) box(p, 12371389, -52 + side * 4.9, -0.1, 21.5, 2.8, 0.24, 36);
  }
  function hall(g2, key2, title2) {
    for (const [n, spec] of grounds[key2].buildings.entries()) building(g2, spec, { n });
    const [x, z, w, d] = grounds[key2].buildings[0], front = z + d / 2;
    for (let j = -5; j <= 5; j++) cyl(g2, white3, x + j * (w / 11.5), 3.4, front + 1.8, 0.45, 6.8);
    box(g2, white3, x, 7.1, front + 1.4, w + 1, 0.8, 3.6);
    sign(g2, title2, x, 8.6, front + 2, 14, 2.6);
  }
  var landmarks = {
    bank: (g2) => hall(g2, "bank", "CITY BANK"),
    rail: (g2) => hall(g2, "rail", "SKYLINE RAIL")
  };
  function occupant(p, key2) {
    var _a;
    const c = p.city, i = districts.findIndex((d) => d.ground === key2);
    if (key2 === "office") return cafeCount(p) ? "open" : "empty";
    if (i >= 0) return c.built > i ? "open" : c.built === i ? "sale" : "empty";
    if (placeBuilt(c, key2)) return "open";
    if (((_a = c.site) == null ? void 0 : _a.key) === key2) return "works";
    return placeMissing(c, key2).length ? "empty" : "sale";
  }
  function drawBlock(p, b, key2, state) {
    var _a, _b, _c;
    const g2 = group(town, b.x, 0, b.z), flat = group(g2, -b.x, 0, -b.z), open = state === "open";
    const free = pad(flat, b, open ? ground[key2] ?? 15461350 : 9165903);
    if (open) (landmarks[key2] || draw[key2])(g2);
    else if (state === "works") works2(g2);
    else
      vacant(
        g2,
        state === "sale" && (((_a = places[key2]) == null ? void 0 : _a.title) || ((_b = districts.find((d) => d.ground === key2)) == null ? void 0 : _b.title))
      );
    const local2 = (g2.userData.trees || []).map(([x, z, n, size2]) => [b.x + x, b.z + z, n, size2]);
    setBlock(
      key2,
      open ? (grounds[key2].lots || []).map((l) => ({ ...l, x: b.x + l.x, z: b.z + l.z })) : [],
      [...local2, ...flat.userData.trees || []]
    );
    bake(g2);
    free();
    const extra = group(g2);
    if (open && key2 === "office") {
      const [x, z] = grounds.office.office;
      headquarters(group(extra, x, 0.02, z), cafeCount(p));
    }
    if (open) (_c = people[key2]) == null ? void 0 : _c.forEach((at, i) => guest(extra, at, i));
    still(extra);
    freeze(g2);
    return { g: g2, extra, b };
  }
  function still(extra) {
    const hidden = [];
    extra.traverse((o) => o.visible || hidden.push(o));
    for (const o of hidden) o.removeFromParent();
    bake(extra);
  }
  function freeze(g2) {
    g2.updateMatrixWorld(true);
    g2.traverse((o) => o.matrixAutoUpdate = false);
  }
  function belt() {
    const list = [];
    const add2 = (x, z, i) => list.push([x + i * 37 % 7 - 3, z + i * 23 % 7 - 3, i, 1 + i % 4 * 0.12]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 72; i++) add2(s * (166 + i % 3 * 11), 54 + i * 3.1, i);
      for (let i = 0; i < 30; i++) add2(s * (88 + i % 10 * 8), 279 + Math.floor(i / 10) * 11, i);
      for (let i = 0; i < 27; i++) add2(s * (74 + i % 9 * 9.6), 6 + Math.floor(i / 9) * 13, i);
    }
    return list;
  }
  var keyed = blocks.map((b) => [
    b,
    Object.keys(grounds).find((k) => grounds[k].x === b.x && grounds[k].z === b.z)
  ]);
  var near2 = (x, z, far) => Math.hypot(x - visuals.cameraTarget.x, z - visuals.cameraTarget.y) < (interfaceState.mode === "walk" ? far : visuals.radius * 1.3 + 10);
  var town;
  var movers;
  var transit;
  var port;
  var rings;
  var lots = /* @__PURE__ */ new Map();
  function setup2(world) {
    town = group(world);
    const plain = group(town);
    streets(plain);
    for (let i = 0; i < 26; i++) {
      const a = i / 25 * Math.PI * 1.2 - Math.PI * 0.1, r = 300 + i % 3 * 22;
      oval(
        plain,
        i % 2 ? 7252059 : 8171626,
        Math.cos(a) * r,
        -5,
        150 + Math.sin(a) * r,
        52,
        24 + i % 5 * 7,
        40
      );
    }
    harbourRoad(plain);
    bake(plain);
    freeze(plain);
    setBlock("belt", [], belt());
    const splash = water(town);
    movers = [
      ride(town),
      ...walkers(town),
      ...cars(town),
      (t, dt, c) => splash(t, placeBuilt(c, "fountain") && near2(centre.x, centre.z, 80))
    ];
  }
  function ride(root) {
    const { g: g2, axles, radius, detail: detail2 } = vehicle(root, rickshawIndex);
    detail2(true);
    return () => {
      const w = interfaceState.walker, r = interfaceState.mode === "walk" && (w == null ? void 0 : w.ride);
      g2.visible = !!r;
      if (!r) return;
      g2.position.set(w.x, -0.075, w.z);
      g2.rotation.y = Math.atan2(-r.hz, r.hx);
      for (const a of axles) a.rotation.z = -r.s / radius;
    };
  }
  function walkers(root) {
    const paths2 = blocks.map((b) => track(outline(b, 2.7)));
    paths2.push(
      track(
        Array.from({ length: 28 }, (_, i) => {
          const a = i * Math.PI / 14;
          return [9.8 * Math.cos(a), centre.z + 9.8 * Math.sin(a)];
        })
      )
    );
    return Array.from({ length: 36 }, (_, j) => {
      const g2 = person(root, j + 2), path = paths2[(j * 5 + (j > 12 ? 2 : 0)) % paths2.length], dir = j % 2 ? 1 : -1, start = j * 17.3;
      g2.scale.setScalar(stature(j));
      return (t, dt) => {
        const at = path.at(start + dir * t * 1.4);
        g2.visible = visuals.radius < 60 && near2(at.x, at.z, 62);
        if (!g2.visible) return;
        g2.position.set(at.x, 0, at.z);
        g2.rotation.y = Math.atan2(dir * at.hx, dir * at.hz);
        g2.gait = 0.86;
        g2.phase = t * 1.4 * 2 * Math.PI / 1.52 + j;
        g2.pose(dt, false);
      };
    });
  }
  function cars(root) {
    const list = [];
    const steps = Array.from({ length: 27 }, (_, j) => {
      const { g: g2, axles, radius, half: half4, detail: detail2 } = vehicle(root, j), route2 = j % 3, lap2 = routes[route2].length, speed = 7.4, start = Math.floor(j / 3) * lap2 / 9 + route2 * 9;
      const car2 = { route: route2, lap: lap2, speed, delay: 0, half: half4, s: 0, x: 0, z: 0 };
      list.push(car2);
      return (t) => {
        const run2 = t * speed - car2.delay;
        car2.s = ((run2 + start) % lap2 + lap2) % lap2;
        Object.assign(car2, routes[route2].at(car2.s));
        g2.visible = near2(car2.x, car2.z, 130);
        if (!g2.visible) return;
        g2.position.set(car2.x, -0.075, car2.z);
        g2.rotation.y = Math.atan2(-car2.hz, car2.hx);
        detail2(nearView(car2.x, car2.z));
        for (const a of axles) a.rotation.z = -run2 / radius;
      };
    });
    steps.push((t, dt) => yieldTraffic(list, interfaceState.mode === "walk" && interfaceState.walker, dt));
    return steps;
  }
  function drawTransit(p) {
    const n = Number(p.city.built >= 5) + Number(p.city.built >= 6);
    if (n === (transit == null ? void 0 : transit.n)) return;
    if (transit) dispose(transit.root);
    const root = group(town), fixed = group(root), live2 = group(root), steps = [];
    const at = (parent, x, z) => {
      const g2 = group(parent, x, 0, z);
      g2.scale.setScalar(2);
      return g2;
    };
    const line = metroLine.z - 182, south = airport.z - 210;
    if (n > 0) steps.push(metro(at(fixed, metroLine.x, line), at(live2, metroLine.x, line)));
    if (n > 1) steps.push(terminal(at(fixed, 0, south), at(live2, 0, south)));
    setBlock(
      "south",
      [],
      n > 1 ? [] : Array.from({ length: 18 }, (_, i) => [-77 + i * 9, 276 + i * 7 % 5 * 6, i])
    );
    bake(fixed);
    transit = { n, root, steps };
  }
  function drawBlocks(p) {
    var _a;
    let budget = 1;
    const update = (key2, stamp, make) => {
      const old = lots.get(key2);
      if ((old == null ? void 0 : old.stamp) === stamp || !budget) return;
      budget--;
      if (old) dispose(old.g);
      lots.set(key2, Object.assign(make(), { stamp }));
    };
    const c = p.city, square = placeBuilt(c, "fountain") ? "open" : ((_a = c.site) == null ? void 0 : _a.key) === "fountain" ? "works" : "sale";
    update("fountain", square, () => {
      const g2 = group(town, centre.x, 0, centre.z);
      fountain(g2, square);
      setBlock(
        "fountain",
        [],
        (g2.userData.trees || []).map(([x, z, n, size2]) => [centre.x + x, centre.z + z, n, size2])
      );
      bake(g2);
      freeze(g2);
      return { g: g2, b: centre };
    });
    for (const [b, key2] of keyed) {
      const state = occupant(p, key2), stamp = state + (key2 === "office" ? Math.min(6, cafeCount(p)) : "");
      update(key2, stamp, () => drawBlock(p, b, key2, state));
    }
    const small2 = interfaceState.mode !== "walk" && visuals.radius > 150;
    for (const [key2, { extra, b }] of lots)
      if (extra) extra.visible = near2(b.x, b.z, 75) && (!small2 || key2 === "office");
  }
  function visits(world, p, t) {
    if (!rings) {
      rings = /* @__PURE__ */ new Map();
      const shape2 = new T.RingGeometry(1.5, 2, 36), paint3 = new T.MeshBasicMaterial({ color: 16762408, side: T.DoubleSide });
      for (const id of [...districts.keys(), ...placeKeys]) {
        const m = new T.Mesh(shape2, paint3), at = doorstep(id);
        m.rotation.x = -Math.PI / 2;
        m.position.set(at.x, 0.09, at.z);
        world.add(m);
        rings.set(id, m);
      }
    }
    const left = interfaceState.mode === "walk" ? toVisit(p) : [];
    for (const [id, m] of rings) {
      m.visible = left.includes(id);
      if (m.visible) m.scale.setScalar(1 + 0.12 * Math.sin(t * 4));
    }
  }
  function drawCity(world, sim, dt) {
    const p = sim.p, c = p.city;
    if (!town) setup2(world);
    const { x, y: z } = visuals.cameraTarget;
    const range = interfaceState.mode === "walk" ? 400 : visuals.radius * 1.35;
    visits(world, p, sim.time);
    town.visible = z + range > highRoad.z || x - range < -46;
    if (town.visible) {
      drawBlocks(p);
      drawTransit(p);
      drawSet(town);
      for (const step of movers) step(sim.time, dt, c);
      for (const step of transit.steps) step(sim.time, dt);
    }
    if (c.built >= 3 && !port) port = buildPort(world);
    if (port) {
      port.root.visible = c.built >= 3 && x - range < -37 && z - range < -5;
      if (port.root.visible) port.step(sim.time, dt, c);
    }
  }

  // src/art/burner.js
  var material2 = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: "varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
 varying vec2 tex; uniform float clock;
 void main(){
  float y=tex.y,x=tex.x;
  float t=clock*6.;
  float bend=sin(x*11.+t-y*4.)*.24+sin(x*28.-1.4*t+y*7.)*.16;
  float jet=(x+.06*y*bend)*8.;
  float ridge=.66+.17*sin(floor(jet)*19.+t)+.12*sin(9.*x-t*1.65);
  float h=y/ridge;
  float width=.53-.43*h;
  float heat=1.-smoothstep(width-.14,width+.17,abs(fract(jet)-.5));
  float fade=1.-smoothstep(.58,1.,h);
  float mask=smoothstep(0.,.13,y)*fade*(.19+.81*heat)*(1.-smoothstep(.28,.48,abs(x-.5)));
  vec3 flame=mix(vec3(1.,.26,.018),vec3(1.,.95,.43),heat*fade);
  flame=mix(vec3(.14,.56,1.),flame,smoothstep(.13,.32,h));
  gl_FragColor=vec4(flame,mask);
 }`
  });
  function burner(parent) {
    const fire = add(parent, new T.Mesh(geo.p, material2), 0, 0, 0);
    fire.scale.set(1.16, 0.54, 1);
    return fire;
  }
  function flicker(fire, t) {
    material2.uniforms.clock.value = t;
    fire.quaternion.copy(camera.quaternion);
  }

  // src/art/details.js
  var brass = 12416567;
  var copper = 13328438;
  function ring(p, c, x, y, z, r, t, vertical = false) {
    const o = shape(p, geo["ring" + t] ??= new T.TorusGeometry(1, t, 5, 24), c, x, y, z, r, r, r);
    if (!vertical) o.rotation.x = Math.PI / 2;
    return o;
  }
  function hexagon(p, c, x, y, z, r, h) {
    return shape(p, geo.hex ??= new T.CylinderGeometry(1, 1, 1, 6), c, x, y, z, r, h, r);
  }
  function pot(p, x, y, z, r, liquid, c = copper) {
    cyl(p, c, x, y + 0.41 * r, z, 0.8 * r, r * 0.84, 1.21);
    ring(p, gold, x, y + 0.83 * r, z, r * 0.97, 0.08);
    cyl(p, liquid, x, y + 0.855 * r, z, r * 0.882, 0.015);
    for (const k of [-1, 1]) ring(p, brass, x + k * 0.975 * r, y + r * 0.59, z, r * 0.261, 0.22, true);
  }
  function loaf(p, x, y, z, r) {
    oval(p, 11886632, x, y, z, r, 0.54 * r, 0.76 * r);
    for (let i = -1; i <= 1; i++)
      oval(p, 16758115, x + i * 0.53 * r, y + 0.22 * r, z, r * 0.408, r * 0.44, r * 0.716);
  }
  function chai(p, x, y, z, r) {
    cyl(p, cream, x, y + 0.58 * r, z, 0.77 * r, 1.16 * r, 1.22);
    cyl(p, 11426337, x, y + 1.18 * r, z, 0.831 * r, 0.014);
    ring(p, cream, x + 0.89 * r, y + 0.68 * r, z, r * 0.383, 0.24, true);
  }
  function jalebi(p, x, y, z, r) {
    for (let k = 0; k < 5; k++)
      ring(
        p,
        k % 2 ? 16093969 : 16755475,
        x + 0.42 * r * Math.sin(k * 1.257),
        y + 0.018 * (k % 2),
        z + 0.42 * r * Math.cos(k * 1.257),
        r * 0.501,
        0.274
      );
  }
  function leaf2(p, x, y, z, r) {
    oval(p, 4488249, x, y, z, 0.71 * r, 0.023, 0.414 * r);
    box(p, 10140240, x, y + 0.025, z, r * 1.32, 0.019, 0.03);
    for (let side of [-1, 1])
      for (let k = -2; k <= 2; k++)
        box(
          p,
          8234304,
          x + k * r * 0.212,
          y + 0.021,
          z + side * r * 0.159,
          0.018,
          0.012,
          r * 0.294
        ).rotation.y = 0.43 * side;
  }
  function shade(p, x, y, z, color, r) {
    cyl(p, brass, x, y + 0.025, z, 0.121, 0.059);
    cyl(p, gold, x, y + 0.207, z, 0.024, 0.348);
    oval(p, bulb, x, y + 0.426, z, r * 0.671, r * 0.83);
    cyl(p, color, x, y + 0.52, z, r, r * 1.32, 0.597);
    ring(p, gold, x, y + 0.521 - r * 0.66, z, r, 0.068);
  }

  // src/art/kitchen.js
  function bowl(g2, x, z, r, c) {
    cyl(g2, steel, x, 0.097, z, r * 0.82, 0.092, 1.27);
    cyl(g2, c, x, 0.145, z, r * 0.92, 0.016);
  }
  function garnish(g2, x, y, z, c) {
    for (let i = 0; i < 5; i++)
      oval(
        g2,
        c,
        x + 0.052 * Math.cos(i * 2.52),
        y,
        z + 0.05 * Math.sin(i * 2.52),
        0.018,
        0.011,
        9e-3
      ).rotation.y = i;
  }
  function meal(p, id, n) {
    const g2 = group(p);
    cyl(g2, steel, 0, 0.03, 0, 0.303, 0.046, 1.1);
    cyl(g2, gold, 0, 0.05, 0, 0.331, 0.012);
    cyl(g2, cream, 0, 0.056, 0, 0.308, 0.012);
    cyl(g2, 16773326, 0, 0.063, 0, 0.283, 6e-3);
    if (id === 4) {
      loaf(g2, -0.096, 0.143, 0, 0.184);
      box(g2, 16767843, -0.096, 0.146, 0.07, 0.314, 0.025, 0.18);
      chai(g2, 0.184, 0.065, -0.023, 0.097);
    } else if (id === 1) {
      chai(g2, -0.106, 0.06, -0.067, 0.145);
      for (let i = 0; i < 3; i++) cyl(g2, 14258746, 0.143, 0.086 + i * 0.036, 0.1, 0.085, 0.033);
      cyl(g2, 14785070, 0.143, 0.149, -0.103, 0.103, 0.179, 0.068).rotation.z = -0.23;
    } else if (id === 0 && !n) {
      oval(g2, 13930817, -0.081, 0.098, -0.03, 0.175, 0.052);
      oval(g2, 4816941, -0.081, 0.14, -0.03, 0.182, 0.026);
      oval(g2, 13529107, -0.081, 0.177, -0.03, 0.168, 0.079);
      oval(g2, 15904595, -0.081, 0.238, -0.03, 0.181, 0.081);
      garnish(g2, -0.081, 0.316, -0.03, cream);
      bowl(g2, 0.191, -0.092, 0.084, 3572785);
      bowl(g2, 0.184, 0.093, 0.081, 12468766);
      oval(g2, 3502890, -0.048, 0.092, 0.202, 0.143, 0.027, 0.024).rotation.y = -0.144;
    } else if (id === 0) {
      leaf2(g2, 0, 0.067, 0, 0.411);
      cyl(g2, 14850358, -8e-3, 0.157, -0.071, 0.098, 0.455, 0.74).rotation.z = 1.57;
      for (let j = -1; j <= 1; j++)
        bowl(g2, j * 0.158, 0.123, 0.073, [15593423, 13853218, 4494635][j + 1]);
    } else if (id === 3) {
      jalebi(g2, -0.079, 0.111, 0, 0.17);
      bowl(g2, 0.167, 0.031, 0.115, 16772541);
      garnish(g2, 0.167, 0.16, 0.031, 8754745);
    } else {
      bowl(g2, -0.113, -0.034, 0.147, 11680533);
      box(g2, 16769898, -0.13, 0.16, -0.046, 0.071, 0.035, 0.067);
      garnish(g2, -0.113, 0.16, -0.034, 3635260);
      for (let a of [-1, 1]) loaf(g2, 0.132, 0.116, 0.093 * a, 0.123);
      oval(g2, 16764710, -0.089, 0.093, 0.184, 0.053, 0.031, 0.051);
      garnish(g2, 5e-3, 0.088, 0.175, 14585277);
    }
    return g2;
  }

  // src/art/harbour.js
  var plank = 14262374;
  var coral = 16740185;
  var teal = 1353888;
  var sky = 10147050;
  var stone2 = 13481102;
  var grass2 = 8177233;
  var moving = [];
  function boards2(p, x, z, w, d, across2 = true) {
    const n = Math.round((across2 ? d : w) / 0.55);
    box(p, timber, x, -0.03, z, w - 0.1, 0.1, d - 0.1);
    for (let i = 0; i < n; i++) {
      const at = ((i + 0.5) / n - 0.5) * (across2 ? d : w), tone = [plank, 14987641, 13340760][i * 7 % 3];
      if (across2) box(p, tone, x, 0.04, z + at, w, 0.07, d / n - 0.05);
      else box(p, tone, x + at, 0.04, z, w / n - 0.05, 0.07, d);
    }
  }
  function fence(p, x, z, length, side = false) {
    const n = Math.round(length / 0.36);
    for (let i = 0; i < n; i++) {
      const at = ((i + 0.5) / n - 0.5) * length, h = 0.92 + 0.08 * Math.sin(i * 2.7), u = side ? x : x + at, t = side ? z + at : z;
      box(p, i % 3 ? sky : 8831965, u, h / 2, t, side ? 0.08 : 0.24, h, side ? 0.24 : 0.08);
    }
    for (const y of [0.3, 0.66])
      box(p, 7319759, x, y, z, side ? 0.12 : length, 0.07, side ? length : 0.12);
    for (const a of [-0.5, 0.5])
      for (let k = 0; k < 3; k++)
        box(
          p,
          k % 2 ? stone2 : 14863784,
          side ? x : x + a * length,
          0.18 + k * 0.35,
          side ? z + a * length : z,
          0.42 - 0.03 * k,
          0.33,
          0.42 - 0.03 * k
        );
  }
  function lifeRing(p, x, y, z, turn = 0, r = 0.42) {
    const g2 = group(p, x, y, z);
    g2.rotation.y = turn;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      oval(g2, i % 3 ? 16775920 : coral, r * Math.cos(a), r * Math.sin(a), 0, r * 0.33, r * 0.33, r * 0.26);
    }
  }
  function boat(p, paint3, inside2 = plank) {
    const g2 = group(p);
    for (const [y, w, l, c] of [
      [0.02, 1.05, 2.9, paint3],
      [0.26, 1.25, 3.2, paint3],
      [0.5, 1.3, 3.26, paint3]
    ]) {
      box(g2, c, 0, y, 0.2, w, 0.25, l * 0.72);
      oval(g2, c, 0, y, -l * 0.34 + 0.2, w / 2, 0.125, l * 0.3);
    }
    for (const a of [-1, 1]) box(g2, 16775920, a * 0.63, 0.64, 0.2, 0.1, 0.07, 2.35);
    box(g2, 16775920, 0, 0.64, 1.36, 1.34, 0.07, 0.1);
    box(g2, inside2, 0, 0.63, 0.2, 1.02, 0.03, 2.2);
    oval(g2, inside2, 0, 0.62, -0.86, 0.47, 0.035, 0.68);
    for (const z of [-0.45, 0.55]) box(g2, 12089666, 0, 0.72, z, 1.2, 0.09, 0.34);
    lifeRing(g2, 0.72, 0.36, 0.1, Math.PI / 2, 0.27);
    return g2;
  }
  function rock(p, x, z, r, y = 0) {
    oval(p, 12168088, x, y, z, r, r * 0.62, r * 0.82);
    oval(p, 13945012, x - r * 0.18, y + r * 0.22, z + r * 0.12, r * 0.7, r * 0.47, r * 0.6);
  }
  function bush(p, x, z, r, y = 0) {
    oval(p, 4890437, x, y + r * 0.5, z, r, r * 0.8, r);
    oval(p, grass2, x - r * 0.45, y + r * 0.72, z + r * 0.35, r * 0.62, r * 0.55, r * 0.6);
    oval(p, 9688156, x + r * 0.4, y + r * 0.86, z + r * 0.15, r * 0.52, r * 0.46, r * 0.5);
  }
  function post2(p, x, z, h = 0.72) {
    cyl(p, wood, x, h / 2 - 0.12, z, 0.11, h + 0.24);
    oval(p, 16775920, x, h, z, 0.14, 0.1);
  }
  function rope(p, x, z, length, side) {
    for (let i = 0; i < 4; i++) {
      const u = (i + 0.5) / 4 - 0.5, y = 0.6 - 0.16 * (1 - 4 * u * u);
      box(
        p,
        16246463,
        side ? x : x + u * length,
        y,
        side ? z + u * length : z,
        side ? 0.05 : length / 4,
        0.05,
        side ? length / 4 : 0.05
      );
    }
  }
  var build3 = {
    kiosk(p, { lamp: lamp3, guest: guest3, root }) {
      boards2(p, 35.5, -16.7, 4.4, 3.6);
      box(p, 16774364, 35.5, 0.62, -16.4, 3.3, 1.1, 1.5);
      for (let i = 0; i < 9; i++)
        box(p, i % 2 ? 16763210 : coral, 33.98 + i * 0.38, 0.6, -15.62, 0.36, 0.98, 0.07);
      box(p, plank, 35.5, 1.22, -16.2, 3.6, 0.13, 2);
      for (const a of [-1, 1])
        for (const z of [-17.2, -15.6]) cyl(p, 16775920, 35.5 + a * 1.6, 1.5, z, 0.07, 3);
      for (let i = 0; i < 9; i++) {
        const c = i % 2 ? 16775920 : coral;
        box(p, c, 33.74 + i * 0.44, 3.04, -16.4, 0.44, 0.12, 2.7);
        oval(p, c, 33.74 + i * 0.44, 2.96, -15.04, 0.22, 0.24, 0.07);
      }
      cyl(p, 16753966, 35.5, 3.66, -16.4, 0.42, 1.05, 1.25);
      cyl(p, 16775920, 35.5, 4.2, -16.4, 0.55, 0.1);
      cyl(p, coral, 35.68, 4.5, -16.4, 0.05, 0.9).rotation.z = -0.3;
      cyl(p, 16765502, 35.12, 4.32, -16.4, 0.3, 0.09).rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) {
        cyl(p, [16753966, 16736109, 9360474][i % 3], 34.4 + i * 0.42, 1.44, -15.9, 0.1, 0.3, 1.2);
        oval(p, i % 2 ? 16757038 : 7323455, 34.5 + i * 0.4, 1.4, -16.6, 0.17, 0.17);
      }
      for (const x of [33.6, 37.4]) {
        cyl(p, plank, x, 0.36, -14.2, 0.34, 0.72);
        cyl(p, 16775920, x, 0.74, -14.2, 0.44, 0.08);
      }
      guest3(root, 6, 35.5, -17.25, "eat");
      lamp3(p, 33.2, 2.2, -14.9);
    },
    pier(p, { lamp: lamp3 }) {
      boards2(p, 11.8, -26.2, 2.3, 14.6);
      boards2(p, 11.8, -33.1, 5, 1.5);
      for (const a of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const z = -19.4 - i * 2.8;
          post2(p, 11.8 + a * 1.15, z, 0.8);
          if (i < 5 && i !== (a < 0 ? 3 : 4)) rope(p, 11.8 + a * 1.15, z - 1.4, 2.8, true);
        }
        lamp3(p, 11.8 + a * 2.2, 2.6, -33.5);
      }
      lifeRing(p, 10.6, 0.5, -20.8, Math.PI / 2);
      for (const x of [10, 13.6]) {
        box(p, coral, x, 0.42, -33.3, 1.1, 0.1, 0.42);
        box(p, wood, x, 0.22, -33.3, 0.8, 0.34, 0.3);
      }
    },
    boats(p, { lamp: lamp3, root }) {
      boards2(p, -14.5, -22.6, 1.9, 7.6);
      boards2(p, -14.5, -26.9, 5.4, 1.4);
      for (const a of [-1, 1]) for (const z of [-19.4, -22.3, -25.6]) post2(p, -14.5 + a * 0.95, z);
      lamp3(p, -12.1, 2.4, -27.2);
      lamp3(p, -16.9, 2.4, -27.2);
      box(p, 16775920, -16.6, 0.9, -18.1, 1.6, 1.7, 1.4);
      box(p, sky, -16.6, 1.15, -17.38, 1.1, 0.7, 0.07);
      for (const a of [-1, 1])
        box(p, coral, -16.6 + a * 0.5, 2.06, -18.1, 1.25, 0.12, 1.9).rotation.z = -a * 0.5;
      lifeRing(p, -15.75, 0.95, -18.1, Math.PI / 2, 0.34);
      [coral, 3117016, 16762173, teal].forEach((paint3, i) => {
        const g2 = boat(root, paint3);
        bake(g2);
        moving.push(({ time }) => {
          g2.position.y = -0.1 + 0.05 * Math.sin(time * 1.3 + i * 2);
          g2.rotation.z = 0.03 * Math.sin(time * 1.1 + i);
          if (i < 2) {
            g2.position.x = -14.5 + (i ? 2 : -2);
            g2.position.z = -24;
            return;
          }
          const a = time * 0.13 + i * Math.PI;
          g2.position.x = -22 + 7.5 * Math.cos(a);
          g2.position.z = -34 + 4.6 * Math.sin(a);
          g2.rotation.y = Math.atan2(7.5 * Math.sin(a), -4.6 * Math.cos(a));
        });
      });
    },
    floating(p, { lamp: lamp3, guest: guest3, root, dish }) {
      boards2(p, 7.6, -28, 6.4, 1.7, false);
      for (const x of [5.2, 8, 10.4]) for (const a of [-1, 1]) post2(p, x, -28 + a * 0.9);
      for (let x = -7; x <= 4; x += 1.85)
        for (const z of [-33.1, -24.9]) cyl(p, 3117016, x, -0.05, z, 0.42, 1.4).rotation.z = Math.PI / 2;
      boards2(p, -1.4, -29, 12, 8, false);
      box(p, 16774364, -1.4, 1.35, -31.4, 6, 2.6, 2.4);
      for (let i = -3; i <= 3; i++)
        box(p, i % 2 ? teal : 886144, -1.4 + i * 0.86, 0.5, -30.16, 0.84, 0.9, 0.08);
      box(p, 2445402, -1.4, 1.78, -30.17, 4.7, 1.1, 0.07);
      box(p, plank, -1.4, 1.2, -29.95, 5.2, 0.12, 0.6);
      for (let k = 0; k < 3; k++)
        for (const a of [-1, 1])
          box(
            p,
            [14262346, 15251038, 15977080][k],
            -1.4,
            3 + k * 0.42,
            -31.4 + a * (1.35 - k * 0.42),
            7 - k * 0.5,
            0.2,
            1.2
          ).rotation.x = a * 0.58;
      box(p, 13077052, -1.4, 4.1, -31.4, 6.1, 0.2, 0.44);
      for (const x of [-5.6, 2.9]) {
        cyl(p, plank, x, 0.55, -27, 0.13, 1);
        cyl(p, 16775920, x, 1.05, -27, 0.85, 0.12);
        cyl(p, 16775920, x, 1.7, -27, 0.06, 3);
        cyl(p, x < 0 ? coral : 16762173, x, 3.05, -27, 1.6, 0.6, 0.08);
        for (const a of [-1, 1]) {
          box(p, plank, x + a * 1.15, 0.36, -27, 0.64, 0.62, 0.74);
          const plate2 = dish(p, a > 0 ? 1 : 0);
          plate2.position.set(x + a * 0.42, 1.13, -27);
          guest3(root, (x > 0 ? 3 : 0) + a + 4, x + a * 1.13, -27, "eat", -a * Math.PI / 2);
        }
      }
      for (const x of [-7.2, 4.4]) for (const z of [-32.8, -25.2]) lamp3(p, x, 2.3, z);
      for (const x of [-5.2, -1.4, 2.4]) rope(p, x, -25.2, 3.6);
      for (const x of [-3.3, 0.5]) post2(p, x, -25.2);
    },
    lighthouse(p, { lamp: lamp3, palm: palm3, root }) {
      boards2(p, 16.5, -31.5, 7.4, 1.6, false);
      for (const x2 of [13.6, 16.4, 19.2]) for (const a of [-1, 1]) post2(p, x2, -31.5 + a * 0.85);
      const x = 24.4, z = -32.6;
      oval(p, 16176794, x, -0.3, z, 6.4, 0.55, 4.9);
      oval(p, grass2, x + 0.4, -0.05, z - 0.4, 4.9, 0.55, 3.7);
      for (let i = 0; i < 13; i++) {
        const a = i * 0.483 - 0.2;
        if (Math.cos(a) < -0.86) continue;
        rock(p, x + 6 * Math.cos(a), z + 4.5 * Math.sin(a), 0.62 + 0.24 * Math.sin(i * 3.1), -0.05);
      }
      cyl(p, 14863784, x, 0.66, z, 2.35, 0.7, 0.95);
      let r = 2.02;
      for (let k = 0; k < 6; k++) {
        cyl(p, k % 2 ? 16775920 : coral, x, 1.7 + k * 1.42, z, r, 1.42, 0.92);
        r *= 0.92;
      }
      for (const [y, u] of [
        [3.1, 0.35],
        [6, -0.3]
      ]) {
        box(p, 16775920, x + u, y, z + 1.72 - y * 0.085, 0.8, 1.14, 0.34);
        box(p, 3112611, x + u, y, z + 1.86 - y * 0.085, 0.56, 0.88, 0.14);
      }
      box(p, 9066552, x, 1.55, z + 1.95, 0.96, 1.72, 0.3);
      oval(p, 9066552, x, 2.4, z + 1.95, 0.48, 0.42, 0.15);
      oval(p, gold, x + 0.3, 1.5, z + 2.13, 0.08, 0.08);
      cyl(p, 16775920, x, 9.84, z, 1.85, 0.3);
      cyl(p, cream, x, 9.56, z, 1.45, 0.3, 1.2);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        cyl(p, gold, x + 1.72 * Math.cos(a), 10.34, z + 1.72 * Math.sin(a), 0.045, 0.76);
        box(
          p,
          gold,
          x + 1.68 * Math.cos(a + 0.26),
          10.7,
          z + 1.68 * Math.sin(a + 0.26),
          0.92,
          0.06,
          0.06
        ).rotation.y = Math.PI / 2 - a - 0.26;
      }
      cyl(p, 12446450, x, 10.72, z, 0.92, 1.5);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        cyl(p, teal, x + 0.94 * Math.cos(a), 10.72, z + 0.94 * Math.sin(a), 0.06, 1.5);
      }
      cyl(p, teal, x, 11.52, z, 1.32, 0.16);
      oval(p, teal, x, 11.6, z, 1.12, 0.92);
      cyl(p, gold, x, 12.7, z, 0.07, 0.7);
      oval(p, gold, x, 12.62, z, 0.2, 0.2);
      box(p, 16775920, x - 3.1, 0.98, z - 0.6, 2.1, 1.7, 1.9);
      box(p, teal, x - 3.1, 0.9, z + 0.37, 0.6, 1.3, 0.08);
      for (const a of [-1, 1])
        box(p, coral, x - 3.1 + a * 0.62, 2.16, z - 0.6, 1.6, 0.14, 2.3).rotation.z = -a * 0.56;
      palm3(p, x + 3.6, z + 0.6, 4.2);
      bush(p, x + 2.6, z + 2, 0.7, 0.3);
      bush(p, x - 1.6, z + 2.4, 0.5, 0.3);
      lamp3(p, x - 4.6, 2.2, z + 1.8);
      const beam = group(root, x, 10.75, z), cone = new T.CylinderGeometry(0.4, 1.9, 19, 16, 8, true), points2 = cone.attributes.position, tints2 = new Float32Array(points2.count * 3);
      for (let i = 0; i < points2.count; i++) {
        const f = (points2.getY(i) / 19 + 0.5) ** 2 * 0.42;
        tints2.set([f, f * 0.92, f * 0.62], i * 3);
      }
      cone.setAttribute("color", new T.BufferAttribute(tints2, 3));
      const light = new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide
      });
      for (const a of [-1, 1]) {
        const ray = new T.Mesh(cone, light);
        ray.position.x = a * 9.8;
        ray.rotation.z = a * Math.PI / 2;
        beam.add(ray);
      }
      const flame = oval(root, bulb, x, 10.75, z, 0.5, 0.6);
      moving.push(({ time }) => {
        beam.visible = flame.visible = visuals.lit;
        beam.rotation.y = time * 0.6;
      });
    }
  };
  var plots = {
    kiosk: [35.5, -16.4, 4.6, 4],
    pier: [11.8, -26.4, 3.2, 14.6],
    boats: [-14.5, -23.4, 5.6, 8.6],
    floating: [-1.4, -29, 12.4, 8.4],
    lighthouse: [24.4, -32.6, 12, 9]
  };
  function outline2(p, key2) {
    const [x, z, w, d] = plots[key2];
    for (const [n, along] of [
      [Math.round(w / 1.5), true],
      [Math.round(d / 1.5), false]
    ])
      for (const a of [-1, 1])
        for (let i = 0; i <= n; i++) {
          const u = i / n - 0.5, at = along ? [x + u * w, z + a * d / 2] : [x + a * w / 2, z + u * d];
          if (at[1] > -20.2) {
            cyl(p, wood, at[0], 0.2, at[1], 0.07, 0.5);
            oval(p, 16775920, at[0], 0.46, at[1], 0.11, 0.08);
            continue;
          }
          oval(p, i % 2 ? 16775920 : coral, at[0], -0.02, at[1], 0.2, 0.17);
        }
  }
  var made = {};
  var marks = {};
  function drawHarbour(world, s, tools) {
    let spare = 1;
    for (const key2 of Object.keys(plots)) {
      const owned = !!(s == null ? void 0 : s[key2]), open = !!(s == null ? void 0 : s.beach) && !owned && !!s[coastAfter[key2]];
      if (owned && !made[key2] && spare-- > 0) {
        const root = group(world), p = group(root);
        build3[key2](p, { ...tools, root });
        bake(p);
        made[key2] = root;
      }
      if (open && !marks[key2]) {
        marks[key2] = group(world);
        outline2(marks[key2], key2);
        bake(marks[key2]);
      }
      if (made[key2]) made[key2].visible = owned;
      if (marks[key2]) marks[key2].visible = open;
    }
    if (Math.abs(visuals.cameraTarget.y + 28) < visuals.radius + 20)
      for (const step of moving) step({ time: runtime.time });
  }

  // src/art/shore.js
  var uniforms = { clock: { value: 0 }, night: { value: 0 } };
  function sea(p) {
    const sheet2 = new T.Mesh(
      new T.PlaneGeometry(400, 160),
      new T.ShaderMaterial({
        uniforms,
        vertexShader: `varying vec2 world;
 void main(){
 vec4 pos=modelMatrix*vec4(position,1.0);world=pos.xz;
 gl_Position=projectionMatrix*viewMatrix*pos;}`,
        fragmentShader: `varying vec2 world; uniform float clock,night;
 void main(){
 float x=world.x,z=world.y,t=clock;
 float d=-z-20.5+0.37*sin(.7*x+t)+0.55*sin(.18*x-t*.63)+.39*cos(t*1.4);
 if(d<0.0)discard;
 // Broad, soft swells with drawn highlights, like a painted sea.
 float bend=1.3*sin(z*.31+t*.4)+.6*sin(x*.21-t*.2);
 float c=sin(x*.62+bend)+sin(z*1.15-t*.8+1.2*sin(x*.33+t*.15));
 float c2=sin(x*1.45-t*.5+1.4*sin(z*.8+t*.3))+sin(z*2.3+t*.9+sin(x*.9));
 float edge=.22*sin(x*1.7+t*.6)+.16*sin(x*3.9-t);
 float foam=1.-smoothstep(.28,.62,d+edge);
 float second=d-2.1-.5*sin(t*.7+x*.12)+edge;
 foam+=.62*(1.-smoothstep(.06,.24,abs(second)));
 vec3 blue=mix(vec3(.66,.95,.84),vec3(.21,.86,.83),smoothstep(.3,4.,d));
 blue=mix(blue,vec3(.05,.67,.80),smoothstep(4.,19.,d));
 blue=mix(blue,vec3(.03,.50,.74),smoothstep(22.,75.,d));
 blue+=.026*c;
 float far=1.-smoothstep(24.,70.,d);
 blue=mix(blue,vec3(.72,.98,.95),far*(.34*smoothstep(1.52,1.72,c)*step(1.2,d)+.2*smoothstep(1.66,1.84,c2)));
 blue=mix(blue,vec3(.016,.10,.24)+blue*.23,night);
 vec3 crest=mix(vec3(1.,1.,.98),vec3(.5,.86,.98),night);
 gl_FragColor=vec4(mix(blue,crest,clamp(foam,0.,1.)),1.);
 }`
      })
    );
    sheet2.rotation.x = -Math.PI / 2;
    sheet2.position.set(0, -0.065, -96);
    p.add(sheet2);
  }
  var walkers2 = [];
  var people2 = [];
  var lots2 = {};
  var lights3 = [];
  var sky2;
  var warm;
  var halo;
  function glow(p, x, y, z, size2) {
    if (!halo) {
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const ctx3 = c.getContext("2d"), g2 = ctx3.createRadialGradient(32, 32, 0, 32, 32, 31);
      g2.addColorStop(0, "#fffad5");
      g2.addColorStop(0.22, "#ffb0349c");
      g2.addColorStop(1, "#f98b1800");
      ctx3.fillStyle = g2;
      ctx3.fillRect(0, 0, 64, 64);
      halo = new T.SpriteMaterial({
        map: new T.CanvasTexture(c),
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true
      });
    }
    const o = new T.Sprite(halo);
    o.position.set(x, y, z + 0.12);
    o.scale.setScalar(size2);
    p.add(o);
    lights3.push(o);
  }
  function lamp2(p, x, y, z) {
    cyl(p, wood, x, y * 0.5, z, 0.065, y);
    cyl(p, gold, x, y, z, 0.21, 0.15);
    oval(p, bulb, x, y + 0.18, z, 0.16, 0.21);
    glow(p.parent, x, y + 0.18, z, 2.3);
  }
  function palm2(p, x, z, h) {
    shadow(p, x, z, 3.7, 2.4);
    for (let j = 0; j < 9; j++)
      cyl(
        p,
        j % 2 ? 11036474 : 13208143,
        x + j * 0.055,
        h * (j + 0.5) / 9,
        z,
        0.23 - 0.012 * j,
        h / 8.4,
        0.86
      ).rotation.z = -0.1;
    const crown2 = group(p, x + 0.49, h, z);
    for (let j = 0; j < 10; j++) {
      const stem = group(crown2);
      stem.rotation.y = j * 2.4;
      stem.rotation.z = 0.62 - j % 4 * 0.21;
      for (let k = 0; k < 3; k++) {
        oval(
          stem,
          [3116878, 5617740, 8835154][j % 3],
          0.42 + k * 0.69,
          0.21 - 0.22 * k * k,
          0,
          0.62,
          0.079,
          0.33 - k * 0.051
        ).rotation.z = -0.56 * k;
      }
    }
    for (let j = -1; j <= 1; j++) oval(crown2, 7946789, j * 0.21, -0.17, 0.22, 0.165, 0.2);
  }
  function guest2(p, id, x, z, mode2, turn = 0) {
    const g2 = person(p, id);
    g2.position.set(x, 0, z);
    g2.rotation.y = turn;
    g2.lower = 1;
    g2.sit(true);
    g2.waiting = mode2 !== "eat";
    if (mode2 === "rest") {
      g2.rotation.x = -0.99;
      g2.position.y = 0.39;
    }
    people2.push({ g: g2, x, z, mode: mode2, id });
  }
  var deck4 = boards2;
  function terrace(parent) {
    const p = group(parent);
    for (const x of [-9, -3, 3, 9]) {
      deck4(p, x, -14.42, 4.1, 3.1);
      cyl(p, wood, x, 0.54, -14.55, 0.135, 0.94);
      cyl(p, cream, x, 1, -14.55, 0.86, 0.14);
      cyl(p, wood, x, 1.53, -15.18, 0.073, 3.03);
      cyl(p, x > 0 ? 956558 : 14110253, x, 2.86, -15.18, 1.94, 0.79, 0.081);
      cyl(p, cream, x, 2.69, -15.18, 1.43, 0.063);
      oval(p, gold, x, 3.29, -15.18, 0.12, 0.14);
      for (const side of [-1, 1]) {
        box(p, wood, x + side * 1.1, 0.35, -14.51, 0.62, 0.59, 0.77);
        box(p, 14851660, x + side * 1.1, 0.61, -14.51, 0.7, 0.139, 0.79);
        const plate2 = meal(p, side === 1 ? 1 : 0, 0);
        plate2.position.set(x + side * 0.44, 1.08, -14.52);
        guest2(parent, (x + 10 + side) % 12, x + side * 1.09, -14.5, "eat");
        people2.at(-1).g.rotation.y = -side * Math.PI / 2;
      }
      for (const side of [-1, 1]) {
        const u = x + side;
        box(p, wood, u, 0.25, -18.63, 1, 0.22, 2.37);
        box(p, cream, u, 0.403, -18.63, 0.92, 0.135, 2.26);
        box(p, x < 0 ? 16557371 : 1547923, u, 0.62, -19.39, 0.93, 0.15, 1.15).rotation.x = 0.46;
        if (x * side < 0) guest2(parent, (x + 11) % 12, u, -18.88, "rest");
      }
    }
    for (const a of [-1, 1]) fence(p, a * 6, -12.72, 8.2);
    for (let j = -12; j <= 12; j += 6) lamp2(p, j, 2.4, -16.69);
    for (let n = -11; n < 12; n++) {
      const y = 2.54 - 0.58 * Math.abs(Math.sin(n * Math.PI / 6));
      box(p, wood, n, y, -16.69, 1.09, 0.035, 0.035).rotation.z = -0.25 * Math.sin(n * Math.PI / 3);
      if (n % 6) {
        oval(p, bulb, n, y - 0.12, -16.69, 0.084, 0.134);
        glow(parent, n, y - 0.11, -16.65, 1.3);
      }
    }
    bake(p);
  }
  function hotel(p) {
    for (let x = 16; x <= 30; x += 7) {
      deck4(p, x, -15.76, 6, 6);
      box(p, 16773334, x, 1.47, -16.2, 5.32, 2.86, 4.7);
      for (let n = -3; n <= 3; n++) box(p, wood, x + n * 0.84, 1.51, -13.83, 0.096, 2.91, 0.14);
      for (const a of [-1, 1]) {
        box(p, 2785164, x + a * 1.68, 1.56, -13.749, 1.53, 1.49, 0.122);
        box(p, cream, x + a * 1.68, 1.56, -13.671, 0.052, 1.53, 0.08);
        for (let j = 0; j < 6; j++)
          box(
            p,
            [
              [16743782, 15952469],
              [2864557, 2073500],
              [16761674, 16036408]
            ][Math.round((x - 16) / 7)][j % 2],
            x + a * (0.32 + j * 0.547),
            4.32 - 0.301 * j,
            -16,
            0.706,
            0.217,
            5.84
          ).rotation.z = -a * 0.5;
      }
      box(p, 2118983, x, 1.23, -13.72, 1.29, 2.38, 0.18);
      oval(p, gold, x + 0.41, 1.2, -13.6, 0.079, 0.079);
      lamp2(p, x - 2.5, 2.1, -13);
      for (let a of [-1, 1]) {
        const pane2 = box(p.parent, bulb, x + a * 1.68, 1.56, -13.656, 1.364, 1.25, 0.024);
        lights3.push(pane2);
        glow(p.parent, x + a * 1.68, 1.56, -13.62, 3.7);
      }
    }
  }
  function pool2(parent) {
    const p = group(parent);
    deck4(p, -24.7, -15.42, 13, 8);
    const water2 = new T.Mesh(
      new T.PlaneGeometry(9, 5.78),
      new T.ShaderMaterial({
        uniforms,
        vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: "uniform float clock,night; varying vec2 v;void main(){float a=sin(50.*v.x+3.*sin(v.y*32.+clock))+sin(53.*v.y+2.*sin(v.x*54.-clock));vec3 col=mix(vec3(.11,.77,.82),vec3(.04,.48,.76),night);col+=.037*a+.27*smoothstep(1.55,2.,a);gl_FragColor=vec4(col,1.);}"
      })
    );
    water2.rotation.x = -Math.PI / 2;
    water2.position.set(-24.7, 0.151, -15.42);
    parent.add(water2);
    for (let a of [-1, 1]) {
      box(p, cream, -24.7 + a * 4.75, 0.18, -15.42, 0.5, 0.26, 6.49);
      box(p, cream, -24.7, 0.18, -15.42 + a * 3, 9.51, 0.26, 0.41);
      for (let b of [-1, 1]) lamp2(p, -24.7 + a * 5.68, 2.08, -15.42 + b * 3.4);
    }
    bake(p);
    for (const x of [-30.25, -19.15])
      for (let j = -1; j <= 1; j++) {
        const z = -15.4 + j * 2.12;
        box(parent, wood, x, 0.22, z, 0.81, 0.19, 1.85);
        box(parent, cream, x, 0.35, z, 0.78, 0.113, 1.79);
        box(parent, 1476731, x, 0.54, z - 0.63, 0.78, 0.15, 0.82).rotation.x = 0.43;
        if (!j) guest2(parent, x < -20 ? 4 : 7, x, z - 0.18, "rest");
      }
  }
  function scenery(p) {
    for (const a of [-1, 1]) {
      if (a > 0) fence(p, 39.3, -15.4, 7, true);
      for (const [x, z, r] of [
        [50, -15, 9],
        [62, -18, 11],
        [75, -14, 9]
      ]) {
        if (a < 0) continue;
        oval(p, 16176794, x, -0.7, z - 1, r * 1.12, 1, r * 0.72);
        oval(p, 8177233, x, -0.5, z, r, 1.5, r * 0.56);
        oval(p, 9688156, x - 2, 0, z + 1, r * 0.62, 1.6, r * 0.36);
        palm2(p, x + 2, z - 2, 6);
        bush(p, x - 4, z + 1.5, 1.3, 0.6);
        bush(p, x + 5, z + 1, 1, 0.3);
        rock(p, x - r * 0.7, z - 5, 1.2);
      }
    }
    for (const [x, z, r] of [
      [-30, -74, 10],
      [6, -84, 15],
      [44, -70, 11]
    ]) {
      oval(p, 16176794, x, -0.4, z, r * 1.2, 0.9, r * 0.5);
      oval(p, 8177233, x, 0, z, r, 2.3, r * 0.4);
      oval(p, 6074443, x + r * 0.25, 1, z - 1, r * 0.55, 3, r * 0.27);
      palm2(p, x - r * 0.4, z, 7);
      palm2(p, x + r * 0.5, z + 1, 6);
    }
    cyl(p, 16740185, 13.9, 0.2, -12.6, 0.3, 0.46, 1.25);
    cyl(p, 16769963, 13.9, 0.44, -12.6, 0.33, 0.06);
    cyl(p, 3117016, 14, 0.62, -12.6, 0.035, 0.6).rotation.z = -0.3;
    for (const [x, z, h] of [
      [-12.6, -12.7, 0.5],
      [-13.2, -12.5, 0.36],
      [-12.2, -12.3, 0.36]
    ]) {
      cyl(p, 15977867, x, h / 2, z, 0.3, h, 0.8);
      cyl(p, 15318390, x, h + 0.13, z, 0.22, 0.28, 0.1);
    }
    for (let i = 0; i < 9; i++)
      rock(p, 38 * Math.sin(i * 2.1 + 1), -19.7 - 0.3 * (i % 3), 0.2 + 0.07 * (i % 3));
    const old = boat(p, 3117016);
    old.position.set(-36.6, 0.1, -18.6);
    old.rotation.set(0, 0.5, 0.1);
    lifeRing(p, 38.9, 0.55, -12.2, 0.2);
  }
  function setupBeach(world) {
    marina(world);
    const p = group(world);
    box(p, 16769963, 0, -0.293, -15.4, 164, 0.42, 13.4);
    for (let j = 0; j < 230; j++)
      oval(
        p,
        j % 3 ? 16773323 : 15386252,
        Math.sin(j * 2.53) * 39,
        -0.082,
        -15.5 + 5.9 * Math.cos(j * 1.72),
        0.06 + 0.036 * (j % 4),
        0.017,
        0.058
      );
    for (let x of [-38, -33, -16.9, -11.3, 14.3, 32.6, 38.6])
      palm2(p, x, -17.5 + Math.sin(x) * 1.76, 4.19 + 0.96 * Math.cos(x));
    for (let j = 0; j < 16; j++) {
      const g2 = person(world, j);
      walkers2.push({ g: g2, start: -39 + Math.floor(j / 2) * 10 + j % 2 * 4, dir: j % 2 ? 1 : -1 });
    }
    {
      for (let i = 0; i < 3; i++) {
        const x = -34 - i * 1.63;
        box(p, i % 2 ? 16749164 : 16773302, x, 0.01, -15.03, 0.97, 0.04, 2.04);
        for (let b of [-1, 1]) box(p, 1215111, x, 0.04, -15.03 + 0.79 * b, 0.97, 0.022, 0.096);
      }
    }
    scenery(p);
    for (let i = 0; i < 24; i++) {
      const x = 37 * Math.sin(i * 2.399), z = -19.4 + Math.sin(i * 1.137) * 0.4;
      for (let j = 0; j < 5; j++) {
        const a = j * 1.2566;
        oval(
          p,
          i % 2 ? 15297090 : 16773578,
          x + 0.096 * Math.sin(a),
          5e-3,
          z + 0.096 * Math.cos(a),
          0.048,
          0.036,
          0.117
        ).rotation.y = a;
      }
    }
    sea(world);
    bake(p);
    for (const key2 of ["beach", "poolPlot", "terrace", "pool", "lodge"]) lots2[key2] = group(world);
    const entry = group(lots2.beach);
    deck4(entry, 0, -10.76, 4, 3.42);
    for (let a of [-1, 1]) lamp2(entry, a * 2, 2.17, -11);
    bake(entry);
    for (let a of [-1, 1])
      for (let b of [-1, 1]) cyl(lots2.poolPlot, wood, -24.7 + a * 6.51, 0.39, -15.42 + 4 * b, 0.118, 0.87);
    const huts = group(lots2.lodge);
    hotel(huts);
    bake(huts);
    terrace(lots2.terrace);
    pool2(lots2.pool);
    sky2 = scene.children.find((o) => o.isHemisphereLight);
    warm = new T.PointLight(16759657, 0, 23, 1.5);
    scene.add(warm);
  }
  var dusk;
  var tint2 = new T.Color();
  function drawBeach(sim, dt) {
    const t = runtime.time, s = sim.p.shops[0];
    const goal = Number(!!sim.p.night);
    dusk = dusk === void 0 ? goal : dusk + Math.max(-dt / 4, Math.min(dt / 4, goal - dusk));
    const k = dusk * dusk * (3 - 2 * dusk);
    visuals.lit = k > 0.4;
    uniforms.clock.value = t;
    for (const lamp3 of lights3) lamp3.visible = visuals.lit;
    uniforms.night.value = k;
    nightfall(k);
    const blend = (color, day, night2) => color.setHex(day).lerp(tint2.setHex(night2), k);
    sky2.intensity = 2.05 - 1.14 * k;
    blend(sky2.color, 16775930, 8559321);
    blend(sky2.groundColor, 10466252, 9019839);
    sun.intensity = 1.85 - 0.76 * k;
    blend(sun.color, 16774888, 9486335);
    blend(scene.background, 7656437, 1386571);
    warm.position.set(visuals.cameraTarget.x, 5, visuals.cameraTarget.y);
    warm.intensity = 22 * k;
    drawHarbour(visuals.world, s, { lamp: lamp2, palm: palm2, guest: guest2, dish: (p, i) => meal(p, i, 0) });
    for (const k2 in lots2) lots2[k2].visible = !!(s == null ? void 0 : s[k2]);
    lots2.poolPlot.visible = lots2.poolPlot.visible && !(s == null ? void 0 : s.pool);
    for (const { g: g2, start, dir } of walkers2) {
      const x = ((start + 40 + dir * t * 1.43) % 80 + 80) % 80 - 40;
      const z = dir > 0 ? -10.12 : -11.21;
      g2.visible = visuals.radius < 130 && Math.abs(x - visuals.cameraTarget.x) < visuals.radius * 1.2 + 8;
      if (!g2.visible) continue;
      g2.position.set(x, 0, z);
      g2.rotation.y = dir * Math.PI / 2;
      g2.gait = 0.86;
      g2.phase = t * 1.43 * 2 * Math.PI / 1.52 + start;
      g2.pose(dt, false);
    }
    for (const { g: g2 } of people2) {
      if (!g2.parent.visible) continue;
      g2.pose(dt, false);
    }
  }

  // src/art/overgrowth.js
  var lots3 = [];
  function sapling(root, x, z, h) {
    const tree = group(root, x, 0, z);
    cyl(tree, wood, 0, h * 0.25, 0, h * 0.055, h * 0.51, 0.56);
    for (const i of [-1, 1])
      cyl(tree, 6767401, i * h * 0.092, h * 0.449, 0, h * 0.025, h * 0.312).rotation.z = -i * 0.71;
    for (const [u, y, w, r, color] of [
      [0, 0.65, -0.11, 0.36, 2117429],
      [-0.18, 0.69, 0.02, 0.25, 3766604],
      [0.19, 0.67, 0.05, 0.245, 4753222],
      [0, 0.88, 0.01, 0.227, 7840333]
    ]) {
      oval(tree, color, u * h, y * h, w * h, r * h, r * h * 0.91, r * h * 0.92);
    }
    return bake(tree);
  }
  function patch(root, i, id) {
    const [x, z] = debris[i];
    const g2 = group(root, x, 0, z);
    const tree = sapling(g2, 0, 0, 2.82 + 0.52 * ((i + id) % 4));
    const junk = group(g2);
    const dir = x < 0 ? 1 : -1;
    shadow(junk, 0.21, 0.03, 3.8, 2.42);
    for (let n = 1; n < 21; n++) {
      const a = i + n * 7.17 + id;
      const u = Math.sin(a) * (1 + n * 0.09), w = Math.cos(a) * 1.68;
      const tall = 0.18 + 0.22 * Math.sin(n) ** 2;
      oval(junk, n % 2 ? 6914881 : 4613684, u, tall * 0.46, w, 0.088, tall, 0.103).rotation.z = Math.cos(a) * 0.6;
      if (n % 3 === 0) oval(junk, 8616294, u + 0.18, 0.12, w, 0.24, 0.166, 0.2);
    }
    for (let n = 0; n < 5; n++) {
      const a = (i + id + n) * 2.37;
      const u = dir * (3.4 + 1.42 * Math.sin(a)), w = 2.14 * Math.cos(a);
      if (n < 2) {
        oval(junk, 2504502, u, 0.39, w, 0.48, 0.484, 0.428);
        cyl(junk, 1780011, u, 0.88, w, 0.079, 0.149, 1.94);
      } else if (n === 2) {
        box(junk, 11036469, u, 0.38, w, 1.17, 0.745, 0.82);
        box(junk, 14068842, u, 0.76, w, 0.245, 0.03, 0.823);
        for (const sign2 of [-1, 1])
          box(junk, 11632962, u + 0.55 * sign2, 0.89, w, 0.37, 0.033, 0.8).rotation.z = 0.46 * sign2;
      } else {
        cyl(junk, n === 3 ? 13941146 : steel, u, 0.125, w, 0.111, 0.36).rotation.z = 1.49;
      }
      box(junk, 15853515, u + 0.62, 0.047, w + 0.34, 0.38, 0.042, 0.27).rotation.y = a;
    }
    for (let n = 0; n < 3; n++)
      box(junk, 8869424, dir * 1.93, 0.112 + n * 0.105, 1.43, 1.8, 0.105, 0.24).rotation.y = 0.49 * n;
    bake(junk);
    return { g: g2, tree, junk };
  }
  function create(world, v) {
    const root = group(world, v.x, 0, v.z);
    const patches = [0, 1, 2, 3].map((i) => patch(root, i, v.id));
    return { root, patches };
  }
  function drawOvergrowth(world, sim) {
    for (const v of venues) {
      const s = sim.p.shops[v.id];
      if (s && !clearing(s)) {
        if (lots3[v.id]) lots3[v.id].root.visible = false;
        continue;
      }
      const { root, patches } = lots3[v.id] ??= create(world, v);
      root.visible = true;
      const progress = s ? clearedFraction(sim, s) : 0;
      patches.forEach(({ g: g2, tree, junk }, i) => {
        const r = Math.min(1, Math.max(0, ((i + 1) / 4 - progress) * 11));
        g2.visible = r > 0;
        if (!r) return;
        junk.position.set(Math.sign(-debris[i][0]) * (1 - r) * 1.5, -(1 - r) * 0.59, 0);
        junk.scale.setScalar(r);
        tree.scale.setScalar(Math.min(1, r * 1.4));
        tree.rotation.z = (1 - r) * Math.sign(debris[i][0]) * 1.33 + 0.047 * Math.sin(sim.time * 1.92 + v.id + i * 1.3) + 0.013 * Math.sin(sim.time * 4 + i);
        tree.rotation.x = 0.026 * Math.cos(sim.time * 1.4 + i);
      });
    }
  }

  // src/art/work.js
  var sites = [];
  var yellow2 = 15770926;
  var rubber2 = 2307386;
  function sweeper(root) {
    const vehicle2 = group(root);
    const frame5 = group(vehicle2);
    box(frame5, rubber2, 0, 0.31, 0, 1.28, 0.31, 1.64);
    box(frame5, yellow2, 0, 0.62, -0.1, 1.32, 0.54, 1.53);
    box(frame5, 2642255, 0, 0.99, -0.33, 1.16, 0.52, 0.82);
    box(frame5, cream, 0, 1.28, -0.33, 1.3, 0.11, 1);
    box(frame5, 5739412, 0, 1, 0.1, 1, 0.37, 0.042);
    for (let side of [-1, 1]) {
      for (let z of [-0.5, 0.46]) {
        cyl(frame5, rubber2, side * 0.66, 0.294, z, 0.287, 0.18).rotation.z = 1.571;
        cyl(frame5, steel, side * 0.761, 0.294, z, 0.136, 0.04).rotation.z = 1.571;
      }
      box(frame5, cream, side * 0.42, 0.63, 0.695, 0.31, 0.15, 0.06);
    }
    bake(frame5);
    const brushes = [-1, 1].map((sign2) => {
      const brush = group(vehicle2, 0.506 * sign2, 0, 0.94);
      cyl(brush, 1660753, 0, 0.163, 0, 0.514, 0.185, 0.75);
      cyl(brush, gold, 0, 0.297, 0, 0.334, 0.123);
      for (let n = 0; n < 6; n++)
        box(brush, 6603697, 0, 0.142, 0, 1.12, 0.12, 0.059).rotation.y = n * Math.PI / 6;
      return bake(brush);
    });
    const beacon = cyl(vehicle2, 16735524, 0, 1.446, -0.33, 0.136, 0.214);
    const patches = Array.from({ length: 4 }, (_, i) => {
      const patch2 = group(root);
      for (let j = 0; j < 16; j++) {
        const x = Math.sin(j * 41) * 0.89, z = Math.cos(j * 12) * 0.54;
        box(
          patch2,
          [12751687, 9856066, 6584180, 11178605][i],
          x,
          0.07 + j * 3e-3,
          z,
          0.26,
          0.09,
          0.16
        ).rotation.y = j * 4;
      }
      return bake(patch2);
    });
    const dust = Array.from({ length: 9 }, () => oval(vehicle2, 14595185, 0, 0, 0, 0.11, 0.11));
    return (t, r, work) => {
      const k = Math.min(3, Math.floor(4 * r)), f = r * 4 - k, [x, z] = debris[k], [px2, pz2] = k ? debris[k - 1] : [0, 0];
      const dir = Math.sign(x);
      const fraction = Math.min(1, f / 0.77);
      const u = (k ? px2 - Math.sign(px2) * 1.4 : 0) * (1 - fraction) + (x - dir * 2.63) * fraction;
      vehicle2.position.set(
        u + dir * 1.4 * Math.max(0, (f - 0.77) / 0.23),
        0,
        pz2 + (z - pz2) * fraction + 0.38 * Math.sin(4 * Math.PI * f)
      );
      vehicle2.rotation.y = Math.atan2(x - px2, (z - pz2) * (1 - fraction));
      dust.forEach((o, j) => {
        const a = (j / 9 + t * 1.45) % 1;
        o.position.set(0.78 * Math.sin(j * 4), 0.16 + a * 0.55, 0.75 - a * 1.45);
        o.scale.setScalar(0.133 * (1 - a));
      });
      brushes[0].rotation.y = t * 10;
      brushes[1].rotation.y = -t * 10;
      beacon.visible = Math.sin(9 * t) > 0.05;
      patches.forEach((o, index) => {
        const point = siteFor({ key: "clean", index, id: work.job.id }).pad;
        o.position.set(point.x - root.parent.position.x, 0, point.z - root.parent.position.z - 1.45);
        o.visible = index >= work.helped && r < 0.96;
      });
    };
  }
  function fitters(root) {
    const surface2 = group(root);
    for (const side of [-1, 1]) {
      for (let h of [0.24, 0.59]) box(surface2, yellow2, 0, h, side * 0.72, 2.16, 0.141, 0.078);
      for (let i = -3; i <= 3; i++)
        box(surface2, rubber2, i * 0.299, 0.59, side * 0.72, 0.146, 0.148, 0.089).rotation.z = -0.49;
      for (let x of [-1, 1]) cyl(surface2, steel, x, 0.4, side * 0.72, 0.056, 0.82);
    }
    bake(surface2);
    const stack = Array.from(
      { length: 6 },
      (_, n) => box(root, n % 2 ? wood : gold, 0, 0.13 + n * 0.176, 0, 1.76, 0.169, 1.18)
    );
    const hammer = group(root);
    cyl(hammer, wood, 0, 0.45, 0, 0.067, 0.94);
    box(hammer, steel, 0, 0.94, 0, 0.53, 0.24, 0.232);
    box(hammer, rubber2, -0.26, 0.94, 0, 0.124, 0.28, 0.27);
    bake(hammer);
    const pipe = group(root);
    cyl(pipe, steel, 0, 0.25, 0, 0.074, 0.5);
    cyl(pipe, 2988181, 0, 0.5, 0, 0.421, 0.102);
    box(pipe, cream, 0, 0.6, 0, 0.83, 0.09, 0.119);
    bake(pipe);
    const sparks = Array.from({ length: 7 }, () => oval(root, 16763473, 0, 0, 0, 0.067, 0.061));
    return (t, r, work) => {
      const key2 = work.job.key, plumbing = key2 === "wash";
      const lift2 = key2 === "table" || key2 === "restroom" || key2 in coast || key2 === "style" || work.job.step !== void 0 || ["kitchen", "counter"].includes(key2) ? 0 : 1.13;
      const height2 = lift2 + 0.18 + 0.176 * Math.floor(r * 6);
      stack.forEach((o, n) => {
        o.visible = n < 1 + r * 6;
        o.position.y = lift2 + 0.112 + n * 0.176;
      });
      pipe.visible = plumbing;
      hammer.visible = !plumbing;
      pipe.position.y = height2;
      pipe.rotation.y = t * 5.6;
      hammer.position.set(0.66, height2 + 0.158, 0);
      hammer.rotation.z = 0.86 + 0.55 * Math.sin(6.6 * t);
      sparks.forEach((o, i) => {
        const f = (t * 1.05 + i / 7) % 1;
        o.position.set(
          Math.cos(17 * i) * f * 0.8,
          height2 + f * (1 - f) * 2.6,
          Math.sin(17 * i) * f * 0.82
        );
        o.scale.setScalar((1 - f) * 0.091);
      });
    };
  }
  function create2(world) {
    const base2 = group(world), clear = group(base2), build4 = group(base2);
    return { base: base2, clear, build: build4, sweep: sweeper(clear), fit: fitters(build4) };
  }
  function drawWork(world, sim) {
    let count = 0;
    for (const [s, w] of sim.p.shops.flatMap((s2) => works(s2).map((w2) => [s2, w2]))) {
      const fx2 = sites[count] ??= create2(world);
      count++;
      const { at } = siteFor(w.job), land = w.job.key === "land";
      fx2.base.visible = true;
      fx2.base.position.set(at.x, 0, at.z);
      fx2.clear.visible = land;
      fx2.build.visible = !land;
      const t = sim.time + count, r = land ? clearedFraction(sim, s) : 1 - remaining(w, sim.now) / w.seconds;
      if (land) fx2.sweep(t, r, w);
      else fx2.fit(t, r, w);
    }
    for (; count < sites.length; count++) sites[count].base.visible = false;
  }

  // src/art/floors.js
  var hex = (n) => "#" + n.toString(16).padStart(6, "0");
  function decal(p, mat, x, z, w, d, h = 6e-3) {
    shape(p, geo.p, mat, x, h, z, w, d, 1).rotation.x = -Math.PI / 2;
  }
  function polygon(c, x, y, r, n, color, tilt = 0) {
    c.beginPath();
    for (let k = 0; k < n; k++) {
      const t = k * 2 * Math.PI / n + tilt;
      c.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function ornate(c, x, y, r, base2, accent, petals) {
    for (const [size2, color] of [
      [1, base2],
      [0.946, "#efbd64"],
      [0.906, base2],
      [0.742, accent],
      [0.694, base2]
    ])
      polygon(c, x, y, r * size2, 64, color);
    c.save();
    c.translate(x, y);
    for (let i = 0; i < petals; i++) {
      c.rotate(2 * Math.PI / petals);
      c.fillStyle = i % 2 ? "#ffeab2" : accent;
      c.beginPath();
      c.ellipse(0, -r * 0.421, r * 0.081, r * 0.257, 0, 0, Math.PI * 2);
      c.fill();
      polygon(c, 0, -r * 0.82, r * 0.055, 4, "#ffd07a");
    }
    polygon(c, 0, 0, r * 0.235, 32, "#eeb365");
    polygon(c, 0, 0, r * 0.149, 12, base2);
    c.restore();
  }
  function tiles(c, colors2, span = 64) {
    for (let y = 0; y < 1024; y += span)
      for (let x = 0; x < 1024; x += span) {
        c.fillStyle = colors2[(x / span + y / span) % 2];
        c.fillRect(x + 1, y + 1, span - 2, span - 2);
      }
  }
  function board2(c, w, h, r) {
    c.fillStyle = "#674126";
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 36; j++) {
      for (let i = -1; i < 7; i++) {
        c.fillStyle = (r === 1 ? ["#c18c58", "#d5a979", "#b77a49"] : ["#623829", "#774835", "#8b5641"])[(i + j * 2 + 3) % 3];
        c.fillRect(i * 168 + j % 3 * 56, j * 30, 167, 29);
      }
    }
  }
  function finish3(c, w, h) {
    c.globalAlpha = 0.092;
    for (let i = 0; i < 16e3; i++) {
      c.fillStyle = i % 2 ? "#401907" : "#fff5eb";
      c.fillRect(i * 57.873 % w, i * 37.37 % h, 3 + Math.sin(i) * 3, 1.45);
    }
    c.globalAlpha = 1;
  }
  function floor(v, s) {
    const r = s.style, base2 = hex(v.ink), accent = hex(v.accent);
    return surface("hall" + v.id + r, 1024, 1024, (c, w, h) => {
      c.fillStyle = "#b9a384";
      c.fillRect(0, 0, w, h);
      switch (v.id) {
        case 0:
          tiles(
            c,
            r === 1 ? ["#ffe4b6", "#f8d9a8"] : r === 2 ? ["#ffddb3", "#d57749"] : ["#edf7e6", "#78aa98"]
          );
          for (const a of [0, w - 34]) {
            c.fillStyle = base2;
            c.fillRect(a, 0, 34, h);
            for (let y = 0; y < h; y += 32) polygon(c, a + 17, y + 16, 11, 4, "#f7c467");
          }
          break;
        case 1:
          tiles(
            c,
            r === 1 ? ["#dbc69c", "#ecdabd"] : r === 2 ? ["#c6dfcd", "#ebedda"] : ["#dfefe1", "#b7cdba"],
            128
          );
          ornate(c, w / 2, h * 0.435, 152 + r * 17, "#194438", r === 3 ? "#ffbf37" : "#eb8736", 16);
          if (r > 1)
            for (let i = 0; i < 24; i++)
              for (const y of [19, 1004]) ornate(c, 22 + i * 42.6, y, 18, "#1d5441", accent, 6);
          break;
        case 2:
          c.fillStyle = "#efdeb5";
          c.fillRect(0, 0, w, h);
          for (let x = 0; x < 1024; x += 64)
            for (let y = 0; y < 1024; y += 64) {
              polygon(c, x + 32, y + 32, 30, 4, r === 1 ? "#c6ddc0" : "#9fc4b0");
              if (r > 1) polygon(c, x, y, 10, 4, "#257272");
            }
          if (r > 1) ornate(c, 512, 790, 139, "#114650", "#58bd86", 12);
          break;
        case 3:
          board2(c, w, h, r);
          for (let x = 0; x < 96; x += 32)
            for (let y = 0; y < h; y += 32) {
              c.fillStyle = (x + y) % 64 ? r === 1 ? "#ab5a42" : "#b2425b" : "#fff4dc";
              c.fillRect(x, y, 32, 32);
              c.fillRect(1024 - x - 32, y, 32, 32);
            }
          break;
        case 4:
          board2(c, w, h, 2);
          c.fillStyle = "#d2a04f";
          c.fillRect(386, 0, 252, h);
          c.fillStyle = r === 3 ? "#672137" : "#3f2841";
          c.fillRect(393, 0, 238, h);
          for (let y = 64; y < 1024; y += 128) {
            for (const n of [52, 44, 33, 14])
              polygon(
                c,
                512,
                y,
                n,
                4,
                [52, 14].includes(n) ? "#e0ac6e" : n === 33 ? "#a45753" : "#57213c"
              );
            for (let x of [410, 614]) polygon(c, x, y, 9, 4, "#ffcca1");
          }
          break;
        case 5:
          c.fillStyle = "#cd9b44";
          c.fillRect(0, 0, w, h);
          for (let x = 0; x < 1100; x += 63)
            for (let y = -73; y < 1100; y += 73) {
              const k = x / 63, l = y / 73;
              polygon(
                c,
                x,
                y + k % 2 * 36.5,
                41,
                6,
                (r === 1 ? ["#ffd97b", "#ffeda1", "#ffe5a1"] : ["#a5dfcc", "#f6f3d8", "#d0efdb"])[(k + l + 3) % 3]
              );
            }
          break;
      }
      if (r >= 2)
        for (let i = 0; i < 6; i++) {
          const [x, z] = plan(v).tables[i];
          const X = 512 + x * 64, Y = (z + 0.25) / 10.5 * 1024;
          if (v.id === 1 || v.id === 3) {
            ornate(c, X, Y, v.id === 1 ? 111 : 106, r === 3 ? base2 : "#ac7352", accent, 12);
          } else if (v.id === 5) {
            for (const [a, col] of [
              [126, "#0e534d"],
              [118, "#eaae3a"],
              [107, r === 3 ? "#187769" : "#ffd977"]
            ])
              polygon(c, X, Y, a, 6, col);
          } else {
            const width2 = [227, 202, 231, 200, 311, 200][v.id], height2 = v.id === 4 ? 227 : 260;
            for (const [d, col] of [
              [0, base2],
              [6, "#f5ba61"],
              [13, r === 3 ? base2 : accent]
            ]) {
              c.fillStyle = col;
              c.fillRect(X - width2 / 2 + d, Y - height2 / 2 + d, width2 - d * 2, height2 - d * 2);
            }
            if (r === 3)
              for (const a of [-1, 1])
                for (const b of [-1, 1])
                  polygon(c, X + a * (width2 / 2 - 26), Y + b * (height2 / 2 - 26), 10, 4, "#edc587");
          }
        }
      finish3(c, w, h);
    });
  }
  function finishFloor(p, v, s) {
    box(p, v.ink, 0, -0.173, 0, 23, 0.338, 20);
    const tiles2 = surface("prep" + v.id, 512, 320, (c, w, h) => {
      c.fillStyle = "#86796d";
      c.fillRect(0, 0, w, h);
      for (let x = 0; x < 512; x += 32)
        for (let y = 0; y < 320; y += 32) {
          c.fillStyle = (x + y) % 64 ? "#dcd8c9" : "#eee8db";
          c.fillRect(x, y, 31, 31);
        }
      c.fillStyle = hex(v.ink);
      c.fillRect(0, 165, w, 19);
      c.fillStyle = "#e5b76d";
      c.fillRect(0, 171, w, 3);
    });
    decal(p, tiles2, 0, -5.27, 16, 9.03);
    decal(p, floor(v, s), 0, 4.5, 16, 10.5);
    for (let x of [-9.65, 9.65]) {
      decal(p, v.id % 2 ? flagstones() : deck2(), x, 0, 3.24, 19.68);
      for (let j of [-1, 1]) box(p, gold, x + j * 1.56, 0.022, 0, 0.066, 0.038, 19.6);
    }
    for (let z of [-0.75, 9.75, -9.77]) box(p, v.ink, 0, 0.02, z, 16, 0.017, 0.116);
  }

  // src/art/sites.js
  function foundation(parent) {
    const mat = surface("survey", 1024, 896, (c, w, h) => {
      c.fillStyle = "#65998a";
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 18e3; i++) {
        c.fillStyle = i % 2 ? "#2340380c" : "#fff5cb17";
        c.fillRect(i * 67.477 % w, i * 143.53 % h, 4, 3);
      }
      c.fillStyle = "#dfffee4d";
      for (let n = 0; n < 24; n++) {
        c.fillRect(n * w / 23, 0, 2, h);
        c.fillRect(0, n * h / 20, w, 2);
      }
      c.strokeStyle = "#ffebaf";
      c.setLineDash([22, 10]);
      c.lineWidth = 5;
      c.strokeRect(16, 16, w - 32, h - 32);
    });
    decal(parent, mat, 0, 0, 23, 20);
  }
  function outlines(parent, s) {
    const v = venues[s.id];
    const line = surface("blueprint", 256, 156, (c, w, h) => {
      c.fillStyle = "#0c474465";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#fffbe4";
      c.lineWidth = 5;
      c.setLineDash([17, 10]);
      c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = "#fffbe4";
      c.fillRect(125, 59, 6, 38);
      c.fillRect(109, 75, 38, 6);
    });
    line.transparent = true;
    line.depthWrite = false;
    for (let n = s.step; n < openingPlan(s).length; n++) {
      const job = openingStep(s, n);
      if (recruiting(job.key) || job.key === "table") continue;
      const { at } = siteFor(job);
      const w = job.key === "table" ? 2 : job.key === "wash" ? 1.55 : 3.5;
      decal(parent, line, at.x - v.x, at.z - v.z, w, w === 2 ? 1.8 : 1.25, 0.052);
    }
  }
  var marker;
  function createMarker(world) {
    const root = group(world), arrow = group(root);
    const canvas2 = document.createElement("canvas");
    canvas2.width = 384;
    canvas2.height = 288;
    const map = new T.CanvasTexture(canvas2);
    map.colorSpace = T.SRGBColorSpace;
    decal(
      root,
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      0,
      0,
      2.97,
      2.34,
      0.083
    );
    const gold2 = new T.MeshBasicMaterial({ color: 16758045 });
    for (const side of [-1, 1]) {
      box(arrow, gold2, 0.187 * side, 0, 0, 0.613, 0.195, 0.203).rotation.z = side * 0.68;
    }
    return { root, arrow, map };
  }
  function paint(map, job, label, fraction) {
    const c = map.image.getContext("2d");
    c.clearRect(0, 0, 384, 288);
    for (const [offset, fill2] of [
      [5, "#263732"],
      [11, "#fffcce"],
      [19, "#ffb735"],
      [33, "#103e39"]
    ]) {
      c.fillStyle = fill2;
      c.beginPath();
      if (c.roundRect) c.roundRect(offset, offset, 384 - 2 * offset, 288 - 2 * offset, 40 - offset);
      else c.rect(offset, offset, 384 - 2 * offset, 288 - 2 * offset);
      c.fill();
    }
    c.fillStyle = "#fece6a";
    c.textAlign = "center";
    c.font = "bold 49px Arial";
    c.fillText(job.name.toUpperCase(), 192, 102, 267);
    c.fillStyle = "#fffbe2";
    c.font = "bold 96px Arial";
    c.fillText(label, 192, 201, 270);
    c.fillStyle = "#527972";
    c.fillRect(65, 222, 254, 12);
    c.fillStyle = "#ffca55";
    c.fillRect(65, 222, 254 * fraction, 12);
    map.needsUpdate = true;
  }
  function drawSite(world, sim) {
    const job = currentJob(sim);
    if (!job || job.key === "clean") {
      if (marker) marker.root.visible = false;
      return;
    }
    marker ??= createMarker(world);
    const { root, map, arrow } = marker;
    const { pad: pad3 } = siteFor(job), due = balanceDue(sim.p.shops[job.id], job);
    const label = sim.unlimited ? "FREE" : "\u20B9" + due;
    const stamp = job.id + "-" + job.token + "-" + label;
    if (marker.stamp !== stamp) {
      paint(map, job, label, 1 - due / job.cost);
      marker.stamp = stamp;
    }
    root.visible = true;
    root.position.set(pad3.x, 0, pad3.z);
    arrow.visible = !onSite(sim, job);
    arrow.position.set(0, 1.18 + 0.155 * Math.sin(sim.time * 5), -0.94);
    return pad3;
  }

  // src/art/upgrade.js
  var fx;
  function celebrate(sim, point, wide = false, hire = false) {
    sim.upgrade = { point, wide, hire, start: sim.time };
  }
  function drawUpgrade(world, sim) {
    if (!fx) {
      const root = group(world);
      const glow3 = new T.MeshBasicMaterial({
        color: 16764247,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide
      });
      const ring2 = new T.Mesh(new T.RingGeometry(0.962, 1, 56), glow3);
      root.add(ring2);
      ring2.rotation.x = -Math.PI / 2;
      ring2.position.y = 0.131;
      const flakes = Array.from(
        { length: 28 },
        (_, i) => box(root, [16761395, 16775356, 2600083, 16287044][i % 4], 0, 0, 0, 0.076, 0.176, 0.045)
      );
      fx = { root, ring: ring2, glow: glow3, flakes };
    }
    const event = sim.upgrade;
    const age = event ? sim.time - event.start : 10;
    fx.root.visible = age < 1.86;
    if (!fx.root.visible) return;
    const t = Math.max(0, (age - 0.25) / 1.61);
    const radius = event.wide ? 10.45 : event.hire ? 1.14 : 2.09;
    fx.root.position.set(event.point.x, 0, event.point.z);
    fx.ring.scale.setScalar(radius * (0.5 + 0.56 * Math.sqrt(t)));
    fx.glow.opacity = Math.sin(Math.PI * t);
    fx.flakes.forEach((m, i) => {
      const u = Math.max(0, (t - i % 5 * 0.034) * 1.1), r = radius * (0.49 + 0.53 * u);
      m.position.set(
        Math.cos(i * 2.4) * r,
        (event.wide ? 6 : 3.5) * Math.sin(Math.PI * u) + 0.2,
        Math.sin(i * 2.4) * r
      );
      m.rotation.set(u * 7, i * 2 + u * 14, i + u * 8);
      const size2 = Math.max(0, Math.sin(Math.PI * u)) * (event.wide ? 2 : 1);
      m.scale.set(size2 * 0.089, size2 * 0.208, size2 * 0.056);
    });
  }

  // src/art/furniture.js
  function terminal2(p, x, z, rank2) {
    box(p, dark, x, 1.18, z, 0.54, 0.07, 0.39);
    box(p, steel, x, 1.3, z, 0.14, 0.29, 0.1);
    box(p, dark, x, 1.53, z, 0.58 + rank2 * 0.061, 0.43, 0.1).rotation.x = -0.3;
    box(p, 8903376, x, 1.54, z + 0.063, 0.48 + rank2 * 0.061, 0.325, 0.02).rotation.x = -0.3;
    for (let i = 0; i < rank2; i++) box(p, cream, x - 0.13 + i * 0.14, 1.55, z + 0.085, 0.07, 0.14, 0.026);
  }
  function cabinets(p, x, z, w, ink, r = 1) {
    shadow(p, x, z, w * 1.5, 2.2);
    box(p, wood, x, 0.52, z, w, 0.98, 1.01);
    box(p, ink, x, 0.56, z + 0.04, w - 0.07, 0.84, 1.04);
    for (let a = -w * 0.5 + 0.23; a < w * 0.49; a += 0.29)
      box(p, r >= 2 ? gold : wood, x + a, 0.54, z + 0.57, 0.044, 0.78, 0.043);
    box(p, r === 3 ? gold : wood, x, 1, z, w + 0.1, 0.105, 1.14);
    box(p, r === 3 ? stone : cream, x, 1.096, z, w + 0.18, 0.124, 1.19);
  }
  function office2(p, v, s, hr2, dispatch2) {
    cabinets(p, -8, -5.49, 1.86, 3426407, s.style);
    terminal2(p, -7.65, -5.52, 2);
    if (hr2) {
      box(p, wood, -8, 1.2, -8.39, 1.91, 2.4, 0.463);
      for (let j = 0; j < 3; j++) {
        box(p, gold, -8, 0.517 + j * 0.64, -8.153, 1.88, 0.04, 0.254);
        for (let i = 0; i < 7; i++)
          box(
            p,
            [cream, v.ink, v.accent][(i + j) % 3],
            -8.79 + i * 0.243,
            0.795 + j * 0.64,
            -8.171,
            0.211,
            0.5,
            0.244
          );
      }
      for (let i = 0; i < s.training + 1; i++)
        box(p, i % 2 ? cream : v.accent, -8.47, 1.198 + i * 0.081, -5.42, 0.595, 0.069, 0.427);
    }
    if (dispatch2) {
      cabinets(p, 8, -6.4, 1.62, v.ink, s.delivery);
      for (let i = 0; i < s.delivery; i++) {
        box(p, 14259028, 8, 1.336 + i * 0.44, -6.38, 1.03, 0.428, 0.717);
        box(p, cream, 8, 1.336 + i * 0.44, -6.38, 0.198, 0.432, 0.728);
      }
    }
  }

  // src/art/stations.js
  var cookHeight = [1.34, 1.58, 1.26, 1.216, 1.573, 1.44];
  var body = [1064512, 1524791, 1656424, 13197935, 3416373, 553578];
  function stove(root, v, s, x, z) {
    const r = s.kitchen, g2 = group(root, x, 0, z);
    cabinets(g2, 0, 0, 3.36, r === 1 ? wood : body[v.id], r);
    const p = group(g2, -0.61, 0, 0);
    if (v.id === 0) {
      box(p, steel, 0, 1.19, 0, 1.658, 0.07, 1.031);
      cyl(p, dark, 0, 1.265, 0, 0.503, 0.128);
      box(p, wood, 0.56, 1.31, 0, 0.52, 0.081, 0.109);
      for (let i = 0; i < r; i++) loaf(p, -0.85, 1.369, i * 0.31 - 0.32, 0.144);
    } else if (v.id === 1) {
      pot(p, 0, 1.16, 0, 0.483, 11363625, brass);
      const h = 0.67 + r * 0.19;
      cyl(p, brass, -0.796, 1.16 + h / 2, 0, 0.264, h, 1.13);
      oval(p, gold, -0.796, 1.158 + h, 0, 0.33, 0.206);
      for (let dy of [0.1, h - 0.074]) ring(p, copper, -0.796, 1.16 + dy, 0, 0.292, 0.091);
      box(p, brass, -0.796, 1.396, 0.319, 0.113, 0.116, 0.228);
      if (r > 1) for (let i = 0; i < r; i++) chai(p, 1.073 + i * 0.31, 1.16, -0.361, 0.118);
    } else if (v.id === 2) {
      box(p, steel, 0, 1.19, 0, 1.994, 0.069, 1.031);
      box(p, 2633524, 0, 1.229, 0, 1.925, 0.049, 0.984);
      cyl(p, cream, -0.621, 1.263, 0, 0.267, 0.025);
      for (let j = 0; j < r; j++)
        pot(p, 1.26 + 0.314 * j, 1.16, -0.36, 0.132, [11355432, 15963705, 16447454][j], steel);
    } else if (v.id === 3) {
      box(p, timber, 0, 1.189, 0, 1.824, 0.054, 0.876);
      const h = 1.073 + r * 0.213;
      box(g2, richClay(r), 1.446, 1.16 + h * 0.408, -0.251, 0.651, h * 0.811, 0.689);
      oval(g2, richClay(r), 1.446, 1.16 + h * 0.766, -0.251, 0.33, 0.343, 0.353);
      box(g2, dark, 1.446, 1.16 + h * 0.51, 0.111, 0.566, h * 0.585, 0.043);
      for (let i = 0; i < r; i++) {
        box(g2, bulb, 1.446, 1.516 + i * 0.282, 0.15, 0.51, 0.045, 0.083);
        loaf(g2, 1.446, 1.607 + i * 0.282, 0.153, 0.17);
      }
      cyl(p, timber, -0.67, 1.33, 0.023, 0.092, 0.861).rotation.x = 1.571;
    } else if (v.id === 4) {
      pot(p, 0, 1.16, 0, 0.479, 11155730);
      for (const a of [-1, 1]) pot(p, a * 0.738, 1.16, 0.045, 0.219, a > 0 ? 15254072 : 6722109);
    } else {
      cyl(p, dark, 0, 1.198, 0, 0.47, 0.09);
      cyl(p, steel, 0, 1.302, 0, 0.431, 0.204, 1.162);
      cyl(p, 15110673, 0, 1.408, 0, 0.461, 0.018);
      pot(p, -0.802, 1.16, 0.03, 0.256, 16558625, steel);
    }
    if (r > 1) {
      const back = group(g2, 0, 0, -8.645 - z);
      if (v.id === 4 || v.id === 2) {
        cyl(back, v.id === 4 ? copper : brass, -0.48, 2.986, 0, 1.085, 0.54, 0.371).scale.z = 0.628;
        cyl(back, dark, -0.48, 3.387, 0, 0.327, 0.423);
        box(back, gold, -0.48, 2.723, 0.395, 1.542, 0.061, 0.125);
      } else {
        box(back, body[v.id], 0, 2.613, 0, 3.255, 0.44, 0.461);
        box(back, bulb, 0, 2.387, 0.228, 3.19, 0.076, 0.128);
        for (let i = -3; i <= 3; i++) {
          cyl(back, i % 2 ? cream : v.accent, i * 0.397, 3.019, 0, 0.125, 0.381);
          cyl(back, brass, i * 0.397, 3.236, 0, 0.142, 0.063);
        }
      }
      for (let i = 0; i < r + 1; i++)
        cyl(g2, i % 2 ? gold : dark, -1.31 + 0.315 * i, 0.905, 0.585, 0.087, 0.105).rotation.x = 1.57;
    }
    if (r === 3) {
      box(g2, bulb, 0, 0.158, 0.598, 3.36, 0.067, 0.071);
      for (const a of [-1, 1]) box(g2, brass, 1.613 * a, 0.592, 0.591, 0.132, 0.896, 0.087);
    }
  }
  function richClay(r) {
    return [0, 12016698, 8731956, 9053e3][r];
  }
  function counter(root, v, r, x, z) {
    const g2 = group(root, x, 0, z);
    const w = 2.75 + r * 0.209;
    cabinets(g2, 0, 0, w - 0.16, r > 1 ? body[v.id] : v.ink, r);
    terminal2(g2, 1.013, 0, r);
    if (v.id === 0) {
      for (const a of [-1, 1]) {
        cyl(g2, dark, a * 1.05, 0.344, 0.522, 0.324, 0.193).rotation.x = 1.571;
        cyl(g2, steel, a * 1.05, 0.344, 0.645, 0.18, 0.048).rotation.x = 1.571;
      }
    } else if (v.id === 1) {
      for (let k = 0; k < r + 1; k++) chai(g2, -1.34 + 0.364 * k, 1.164, 0.427, 0.132);
      for (let j = 0; j < 2; j++) {
        const h = 1.2 + 0.29 * j;
        cyl(g2, gold, 0.39, h, 0.33, 0.292, 0.034);
        cyl(g2, wood, 0.39, h + 0.12, 0.33, 0.021, 0.266);
        for (let k = 0; k < 5; k++) {
          const a = 1.257 * k;
          cyl(
            g2,
            j ? 14256423 : 15711079,
            0.39 + 0.171 * Math.cos(a),
            h + 0.06,
            0.33 + 0.17 * Math.sin(a),
            0.091,
            j ? 0.163 : 0.068,
            j ? 0.11 : 1
          );
        }
      }
      ring(g2, gold, 0, 0.624, 0.603, 0.306, 0.154, true);
    } else if (v.id === 2) {
      leaf2(g2, 0.329, 1.161, 0.329, 0.58);
      for (let i = 0; i < r + 1; i++)
        pot(g2, -1.323 + i * 0.365, 1.16, 0.411, 0.151, [15104801, 15526572, 5343808, 11950371][i], steel);
    } else if (v.id === 3 || v.id === 5) {
      box(g2, v.id === 3 ? 14392676 : 16761980, -0.13, 0.634, 0.602, 2.731, 0.685, 0.231);
      for (let j = 0; j < r; j++) {
        const y = 0.326 + j * 0.221;
        box(g2, wood, -0.13, y, 0.632, 2.75, 0.035, 0.318);
        for (let k = 0; k < 7; k++) {
          if (v.id === 3) loaf(g2, -1.303 + 0.381 * k, y + 0.098, 0.77, 0.16);
          else jalebi(g2, -1.303 + 0.38 * k, y + 0.11, 0.789, 0.141);
        }
      }
      if (v.id === 5)
        for (const a of [-1, 1]) {
          const o = hexagon(g2, gold, 1.49 * a, 0.676, 0.611, 0.166, 0.087);
          o.rotation.x = 1.57;
        }
    } else {
      for (let j = 0; j < r; j++) {
        oval(g2, copper, -1.217 + j * 0.509, 1.175, 0.38, 0.228, 0.168, 0.197);
        cyl(g2, gold, -1.217 + j * 0.509, 1.354, 0.38, 0.058, 0.099);
      }
    }
    if (r > 1) {
      const h = r === 3 ? 2.22 : 2.081;
      for (let side of [-1, 1])
        cyl(g2, r === 3 ? gold : wood, -0.537 + side * 1.01, (h + 1.16) / 2, -0.379, 0.049, h - 1.16);
      box(g2, body[v.id], -0.536, h, -0.144, 2.204, 0.128, 0.653);
      box(g2, bulb, -0.536, h - 0.076, 0.195, 2.19, 0.081, 0.074);
      if (r === 3) {
        for (let k = -3; k <= 3; k++) {
          const x2 = -0.536 + k * 0.322;
          if (v.id === 1 || v.id === 3)
            oval(g2, k % 2 ? cream : v.accent, x2, h + 0.086, 0.081, 0.169, 0.139, 0.331);
          else box(g2, k % 2 ? v.accent : gold, x2, h + 0.083, 0, 0.321, 0.103, 0.805).rotation.x = 0.128;
        }
        box(g2, gold, 0, 0.106, 0.593, w, 0.102, 0.087);
      }
    }
  }
  function kitchen(p, v, s) {
    for (const [x, z] of fixturesAt(s, "kitchen")) stove(p, v, s, x, z);
    for (const [x, z] of fixturesAt(s, "counter")) counter(p, v, s.counter, x, z);
    if (s.wash) {
      cabinets(p, -8, -2.85, 1.46, steel, s.wash);
      box(p, dark, -8, 1.17, -2.85, 1.074, 0.049, 0.72);
      for (let i = 0; i < s.wash; i++) {
        cyl(p, steel, -8.42 + i * 0.39, 1.44, -3.21, 0.039, 0.55);
        box(p, steel, -8.42 + i * 0.39, 1.71, -3.046, 0.088, 0.088, 0.39);
      }
      if (s.wash > 1) {
        for (const side of [-1, 1]) box(p, steel, -8 + side * 0.658, 1.641, -3.26, 0.082, 1.057, 0.1);
        box(p, steel, -8, 2.19, -3.11, 1.425, 0.086, 0.571);
        for (let a = 0; a < s.wash; a++)
          for (let i = 0; i < s.wash; i++)
            cyl(p, cream, -8.451 + a * 0.443, 2.256 + i * 0.063, -3.12, 0.208, 0.057);
      }
    }
    if (!s.counter) return;
    cabinets(p, 8, -2.85, 1.44, v.ink, s.style);
    terminal2(p, 7.85, -2.8, s.style);
  }

  // src/art/ambience.js
  var canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  var ctx = canvas.getContext("2d");
  var g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [stop, a] of [
    [0, 1],
    [0.24, 0.74],
    [0.62, 0.21],
    [1, 0]
  ])
    g.addColorStop(stop, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  var glow2 = {
    map: new T.CanvasTexture(canvas),
    color: 16755790,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending
  };
  var wash = new T.MeshBasicMaterial({ ...glow2, opacity: 0.39 });
  var haze = new T.SpriteMaterial({ ...glow2, opacity: 0.54 });
  function fittings(p, v, s) {
    const lamps2 = [];
    if (!s.kitchen) return lamps2;
    const premium = s.style >= 3;
    function lamp3(x, y, z) {
      lamps2.push([x, y, z]);
      cyl(p, gold, x, y - 0.31, z, 0.226, 0.09);
      cyl(p, cream, x, y, z, 0.19, 0.57, 1.2);
      cyl(p, gold, x, y + 0.31, z, 0.27, 0.086, 0.73);
      oval(p, v.ink, x, y + 0.4, z, 0.154, 0.091);
      if (premium)
        for (let dx of [-0.15, 0.15])
          for (let dz of [-0.15, 0.15]) box(p, gold, x + dx, y, z + dz, 0.027, 0.57, 0.027);
    }
    for (let x of [-6, 0, 6]) {
      box(p, gold, x, 2.68, -8.8, 0.08, 0.09, 0.89);
      lamp3(x, 2.37, -8.39);
    }
    if (s.style >= 2)
      for (let side of [-1, 1]) {
        const x = side * 11.31;
        for (const z of premium ? [-3.24, 0, 3.24, 6.48] : [0, 6.48]) lamp3(x, premium ? 3.22 : 1.58, z);
        if (premium) {
          box(p, gold, x, 2.74, 1.62, 0.19, 0.094, 9.92);
          for (let z of [-1.62, 1.62, 4.86]) {
            for (let i = 0; i < 9; i++) {
              const a = Math.PI * (i + 0.5) / 9;
              box(
                p,
                gold,
                x,
                1.23 + 1.4 * Math.sin(a),
                z + 1.51 * Math.cos(a),
                0.108,
                0.09,
                0.57
              ).rotation.x = a - Math.PI / 2;
            }
          }
        }
      }
    return lamps2;
  }
  function lightShop(p, lamps2) {
    const lights4 = group(p);
    function pool3(x, z, w, d) {
      const m = add(lights4, new T.Mesh(geo.p, wash), x, 0.068, z);
      m.rotation.x = -Math.PI / 2;
      m.scale.set(w, d, 1);
    }
    for (let [x, y, z] of lamps2) {
      cyl(lights4, bulb, x, y, z, 0.201, 0.54, 1.18);
      add(lights4, new T.Sprite(haze), x, y, z).scale.setScalar(2.8);
      pool3(x * 0.87, z * 0.84, 7.2, 7.5);
    }
    if (lamps2.length > 3) for (let x of [-4.4, 4.4]) pool3(x, 3.4, 12, 14);
    return lights4;
  }

  // src/art/dining.js
  function table2(root, v, i, tier, style) {
    const r = Math.min(3, tier);
    const [x, z] = seatAt(v, i), p = group(root, x, 0, z), w = tableWidth(v, tier), rich = r === 3;
    shadow(p, 0, -0.27, w * 1.59, 2.74);
    const top = [timber, timber, stone, 1651768][r];
    const trim2 = rich ? gold : wood;
    const chair = r === 1 ? 0.7 : tier * 0.79;
    const fabric = [v.ink, wood, v.accent, v.ink][r];
    const legs = v.id === 2 || v.id === 4 || v.id === 0;
    if (legs)
      for (const a of [-1, 1]) {
        box(p, trim2, a * w * 0.367, 0.504, 0, 0.117, 0.934, 0.742);
        box(p, v.ink, a * w * 0.367, 0.36, 0, 0.137, 0.179, 0.786);
      }
    else {
      cyl(p, trim2, 0, 0.104, 0, 0.409, 0.157);
      cyl(p, rich ? brass : dark, 0, 0.555, 0, 0.086 + r * 0.023, 0.92);
      if (rich) oval(p, gold, 0, 0.255, 0, 0.239, 0.2);
    }
    if (v.id === 0) {
      box(p, steel, 0, 1, 0, w, 0.143, 1.152);
      box(p, rich ? v.ink : r === 2 ? 15289894 : timber, 0, 1.074, 0, w - 0.08, 0.035, 1.09);
      if (r > 1) for (let k = -1; k <= 1; k++) box(p, cream, k * 0.101, 1.095, 0, 0.063, 0.012, 1.08);
      for (let j = 0; j < r; j++) {
        cyl(p, [11479063, 15185192, 4225090][j], -0.438 + j * 0.178, 1.223, 0.34, 0.072, 0.244);
        cyl(p, cream, -0.438 + j * 0.178, 1.382, 0.34, 0.041, 0.094, 0.42);
      }
    } else if (v.id === 1) {
      cyl(p, trim2, 0, 1.007, 0, w / 2, 0.15).scale.z = Math.min(1, 1.38 / w);
      cyl(p, rich ? 16772046 : top, 0, 1.083, 0, w * 0.476, 0.027).scale.z = Math.min(1, 1.38 / w);
      if (rich)
        for (let k = 0; k < 10; k++) {
          const a = k * Math.PI / 5;
          oval(
            p,
            13398325,
            0.57 * Math.sin(a),
            1.101,
            0.57 * Math.cos(a),
            0.068,
            0.014,
            0.145
          ).rotation.y = a;
        }
      chai(p, -0.37, 1.109, 0.111, 0.124);
      if (r > 1) {
        oval(p, v.accent, 0.34, 1.31, 0.202, 0.206, 0.205);
        cyl(p, brass, 0.34, 1.519, 0.202, 0.15, 0.051);
        cyl(p, copper, 0.556, 1.392, 0.202, 0.083, 0.296, 0.61).rotation.z = -0.8;
        ring(p, brass, 0.143, 1.361, 0.2, 0.109, 0.222, true);
      }
    } else if (v.id === 2) {
      for (let j = -2; j <= 2; j++) box(p, rich ? 6894366 : timber, 0, 1, j * 0.215, w, 0.168, 0.202);
      leaf2(p, 0, 1.091, 0, w * 0.56);
      for (const side of [-1, 1]) {
        box(p, rich ? gold : wood, w * 0.458 * side, 1.093, 0, 0.061, 0.024, 1.064);
        for (let j = 0; j < r; j++) {
          cyl(p, steel, side * w * 0.374, 1.165, 0.29 - j * 0.248, 0.106, 0.141, 1.12);
          cyl(
            p,
            [16094504, 15199684, 4749111][j],
            side * w * 0.374,
            1.242,
            0.29 - j * 0.248,
            0.094,
            0.015
          );
        }
      }
    } else if (v.id === 3) {
      cyl(p, trim2, 0, 0.988, 0, w * 0.5, 0.147).scale.z = Math.min(0.78, 1.32 / w);
      cyl(p, r === 1 ? timber : stone, 0, 1.069, 0, w * 0.483, 0.056).scale.z = Math.min(0.78, 1.32 / w);
      if (r > 1) box(p, rich ? 13453153 : 16234657, 0, 1.103, 0, 0.38, 0.01, 1.008);
      oval(p, wood, -0.32, 1.14, 0.26, 0.214, 0.071, 0.183);
      loaf(p, -0.32, 1.258, 0.26, 0.184);
    } else if (v.id === 4) {
      box(p, wood, 0, 1.006, 0, w, 0.135, 1.166);
      box(p, rich ? 5055562 : 4269892, 0, 1.085, 0, w + 0.027, 0.033, 1.186);
      if (r > 1) box(p, 12285003, 0, 1.107, 0, w, 0.015, 0.46);
      for (let side of [-1, 1]) {
        box(p, cream, 0.518 * side, 1.13, -0.18, 0.207, 0.037, 0.34);
        cyl(p, brass, 0.678 * side, 1.23, 0.154, 0.031, 0.255);
        cyl(p, gold, 0.678 * side, 1.382, 0.154, 0.052, 0.15, 1.78);
      }
    } else {
      hexagon(p, trim2, 0, 0.99, 0, w * 0.55, 0.142).scale.z = w * 0.437;
      hexagon(p, r === 1 ? timber : r === 2 ? 16759603 : 1146484, 0, 1.072, 0, w * 0.524, 0.059).scale.z = w * 0.419;
      if (r > 1) hexagon(p, cream, 0, 1.11, 0, 0.405, 0.031);
      jalebi(p, -0.34, 1.171, 0.187, 0.157);
    }
    if (style >= 2 && Math.abs(x) > 3.3 && z > 1) {
      const side = Math.sign(x), u = side * (w / 2 - 0.06);
      box(p, v.ink, u, 0.78, -0.94, 0.15, 1.42, 0.82);
      box(p, gold, u, 1.5, -0.94, 0.18, 0.06, 0.86);
      box(p, wood, 0, 0.81, -1.31, w, 1.53, 0.119);
      box(p, v.accent, 0, 1.59, -1.31, w, 0.065, 0.13);
    }
    if (tier === 4) {
      box(p, gold, 0, 0.996, 0, w, 0.154, 1.17);
      box(p, v.ink, 0, 1.079, 0, w - 0.065, 0.045, 1.126);
      for (let j = 0; j < 4; j++) {
        const seat3 = group(p);
        if (j >= 2) seat3.rotation.y = Math.PI;
        const u = (j % 2 - 0.5) * 1.03;
        box(seat3, cream, u, 1.115, -0.256, 0.841, 0.017, 0.481);
        box(seat3, gold, u, 1.128, -0.48, 0.74, 0.016, 0.029);
        box(seat3, wood, u, 0.24, -0.9, 0.941, 0.46, 0.59);
        box(seat3, v.accent, u, 0.53, -0.88, 0.9, 0.12, 0.56);
        box(seat3, v.ink, u, 0.53, -0.6, 0.9, 0.05, 0.02);
        box(seat3, v.ink, u, 0.901, -1.21, 0.987, 0.93, 0.102);
        box(seat3, v.accent, u, 0.95, -1.13, 0.9, 0.68, 0.1);
        for (const a of [-1, 0, 1]) box(seat3, v.ink, u + a * 0.3, 0.95, -1.078, 0.015, 0.6, 0.01);
        box(seat3, gold, u, 1.364, -1.21, 0.996, 0.047, 0.107);
      }
    } else if (r === 1) {
      cyl(p, dark, 0, 0.252, -0.9, 0.108, 0.48);
      cyl(p, wood, 0, 0.487, -0.9, 0.359, 0.148);
      if (v.id === 2 || v.id === 4) box(p, wood, 0, 0.821, -1.263, 0.712, 0.663, 0.109);
    } else {
      const curved = [1, 3, 5].includes(v.id);
      box(p, trim2, 0, 0.255, -0.9, chair, 0.415, 0.6);
      box(p, fabric, 0, 0.497, -0.9, chair + 0.062, 0.171, 0.66);
      for (let j = -2; j <= 2; j++) {
        const a = curved ? j * 0.29 : 0;
        const panel = group(p, j * chair * 0.197, 0.842, -1.287 + (curved ? j * j * 0.045 : 0));
        panel.rotation.y = -a;
        const h = rich ? 1.072 : 0.79;
        box(panel, fabric, 0, 0, 0, 0.212 * chair, h, 0.114);
        box(panel, trim2, 0, h * 0.5, 0, 0.214 * chair, 0.055, 0.151);
        if (rich) {
          box(panel, v.id === 0 ? cream : v.accent, 0, 0.146, 0.069, chair * 0.126, 0.389, 0.027);
          oval(panel, gold, 0, 0.149, -0.074, 0.033, 0.039, 0.024);
        }
      }
      if (rich)
        for (const a of [-1, 1]) box(p, v.accent, a * chair * 0.47, 0.65, -0.95, 0.147, 0.38, 0.619);
    }
    if (rich && v.id !== 1) shade(p, w * 0.36, 1.112, 0.31, v.id === 4 ? 16562540 : cream, 0.156);
  }

  // src/art/frontage.js
  function marque(p, v, r) {
    const m = surface("logo" + v.id + r, 1024, 202, (c, w2, h) => {
      c.fillStyle = hex(v.ink);
      c.fillRect(0, 0, w2, h);
      c.fillStyle = "#fff0c8";
      c.textAlign = "center";
      c.font = v.id === 0 || v.id === 5 ? "900 92px Arial" : v.id === 3 ? "italic bold 108px Georgia" : "bold 102px Georgia";
      c.fillText(v.id === 3 ? v.name : v.name.toUpperCase(), 512, 116, 928);
      c.font = "bold 30px Arial";
      c.fillStyle = "#ffcf83";
      c.fillText(v.dish.toUpperCase().split("").join(" "), 512, 173);
      c.strokeStyle = "#ecc77c";
      c.lineWidth = 5;
      c.strokeRect(6, 6, w2 - 12, h - 12);
      if (r === 3) {
        c.lineWidth = 1.5;
        c.strokeRect(15, 15, w2 - 30, h - 30);
      }
    });
    const w = 6.7 + r * 0.655;
    const point = group(p, 0, 3.654 + r * 0.178, -8.079);
    point.rotation.x = -0.498;
    box(point, wood, 0, 0, -0.127, w + 0.13, w * 0.206, 0.198);
    shape(point, geo.p, m, 0, 0, 0.012, w, w * 0.196, 1);
    if (r === 3) for (let k = -6; k <= 6; k++) oval(point, bulb, k * 0.66, 1.01, 0, 0.066, 0.066);
  }
  function emblem(parent, v) {
    const p = group(parent, 0, 3.367, -8.27);
    switch (v.id) {
      case 0:
        for (const [c, y, h] of [
          [13795370, 0, 0.17],
          [6722360, 0.16, 0.109],
          [12536341, 0.308, 0.176],
          [16760399, 0.498, 0.292]
        ])
          oval(p, c, 0, y, 0, 0.707, h, 0.483);
        break;
      case 1:
        chai(p, 0, 0, 0, 0.64);
        break;
      case 2:
        for (let i = -1; i <= 1; i++)
          cyl(p, 16756814, 0.133 * i, 0.43 + i * 0.172, 0.132 * i, 0.196, 1.566, 0.742).rotation.z = 1.388;
        break;
      case 3:
        loaf(p, 0, 0.322, 0, 0.812);
        break;
      case 4:
        pot(p, 0, 0, 0, 0.782, 12605222);
        break;
      case 5: {
        const g2 = group(p, 0, 0.354, 0);
        g2.rotation.x = 1.101;
        jalebi(g2, 0, 0, 0, 0.765);
        break;
      }
    }
  }
  function facade(p, v, s, lv) {
    const r = s.style;
    if (v.id === 1) {
      for (let j = -18; j <= 18; j++) box(p, wood, j * 0.45, 1.62, -8.906, 0.066, 3.28, 0.097);
      for (let a of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const x = a * (4.82 + j * 1.423);
          cyl(p, wood, x, 3.22, -7.73, 0.019, 1.2);
          cyl(p, gold, x, 2.67, -7.73, 0.366, 0.39, 0.3);
          oval(p, bulb, x, 2.46, -7.73, 0.158, 0.14);
        }
      }
    }
    box(p, v.ink, 0, 1.53, -9.341, 17.96, 3.154, 0.49);
    const c = [wood, 6569513, 1263684, 14187120, 3676975, 29541][v.id];
    for (let j = -12; j <= 12; j++) {
      const x = j * 0.708;
      box(p, j % 2 ? c : v.ink, x, 1.56, -9.015, 0.661, 3.08, 0.107);
      if (v.id === 0 || v.id === 3) {
        const cloth = j % 2 ? v.accent : cream;
        box(p, cloth, x, 3.066, -8.331, 0.709, 0.17, 1.686).rotation.x = 0.196;
        if (v.id === 3) oval(p, cloth, x, 2.781, -7.512, 0.352, 0.312, 0.128);
        else box(p, cloth, x, 2.798, -7.498, 0.709, 0.307, 0.104);
      }
      if ((v.id === 2 || v.id === 4) && r >= 2) {
        const col = v.id === 2 ? 10377521 : copper;
        box(p, col, x, 3.24, -8.72, 0.698, 0.185, 1.244).rotation.x = 0.193;
        box(p, col, x, 3.379, -8.72, 0.098, 0.194, 1.272).rotation.x = 0.193;
      }
      if (v.id === 5)
        hexagon(
          p,
          j % 2 ? gold : v.accent,
          x,
          3.044 + (j % 2 ? 0.378 : 0),
          -8.568,
          0.455,
          0.231
        ).rotation.x = 1.571;
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 3.42;
      if (v.id === 1 || v.id === 4) {
        const arch = group(p, x, 2.263, -8.727);
        ring(arch, v.id === 1 ? 16758068 : copper, 0, 0, 0, 1.605, 0.093, true);
        for (const side of [-1, 1]) box(arch, brass, side * 1.605, -1.075, 0, 0.151, 2.24, 0.181);
        if (v.id === 1) {
          oval(p, copper, x, 3.367, -8.763, 1.65, 0.771, 0.856);
          cyl(p, gold, x, 4.144, -8.762, 0.152, 0.683, 0.12);
        }
      }
    }
    for (let side of [-1, 1]) {
      if (v.id === 2) {
        for (let a of [-1, 1]) {
          box(p, 7550750, side * 6.61 + a * 0.982, 3.722, -8.63, 2.363, 0.325, 1.048).rotation.z = -a * 0.406;
          box(p, gold, side * 6.61 + a * 0.982, 3.692, -8.056, 2.363, 0.129, 0.081).rotation.z = -a * 0.406;
        }
      }
      if (r === 3) {
        const sign2 = group(p, side * 6.53, 0, 0);
        if (v.id === 1) sign2.position.y = 0.674;
        emblem(sign2, v);
      }
      for (const x of [4.74, 8.74]) {
        box(p, wood, side * x, 1.717, -8.89, 0.216, 3.62, 0.236);
        box(p, gold, side * x, 2.135, -8.89, 0.282, 0.149, 0.291);
      }
      if (r >= 2)
        for (let j = 0; j < 4; j++) {
          const z = j * 4.63 - 6.96;
          box(p, c, side * 11.263, 0.388, z, 0.324, 0.781, 4.047);
          box(p, gold, side * 11.263, 0.826, z, 0.35, 0.098, 4.073);
          if (r === 3) {
            const x = side * 11.263;
            cyl(p, brass, x, 1.102, z, 0.052, 0.613);
            if (v.id === 1 || v.id === 5) {
              oval(p, v.accent, x, 1.612, z, 0.256, 0.379);
              ring(p, gold, x, 1.391, z, 0.222, 0.083);
            } else {
              oval(p, bulb, x, 1.543, z, 0.184, 0.255);
              cyl(p, v.ink, x, 1.81, z, 0.284, 0.187, 0.101);
            }
          }
        }
      for (let k = 0; k < Math.floor(lv / 5); k++) {
        const x = side * (4.747 + k * 0.73);
        cyl(p, gold, x, 2.874, -7.716, 0.024, 0.489);
        oval(p, bulb, x, 2.602, -7.716, 0.109, 0.133);
      }
    }
    marque(p, v, r);
  }

  // src/art/land.js
  function vacant2(parent, v, next) {
    const mat = surface("grass-" + next, 1024, 896, (c, w, h) => {
      c.fillStyle = next ? "#86cf5a" : "#7fbb6a";
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 14; j++) {
        c.fillStyle = j % 2 ? "#fbfec40a" : "#36532b0d";
        c.fillRect(0, j * 64, w, 64);
      }
      for (let j = 0; j < 18e3; j++) {
        c.fillStyle = j % 3 ? "#a7ca7b3b" : "#27492324";
        c.fillRect(j * 136.627 % w, j * 79.321 % h, 4, 6);
      }
      c.strokeStyle = next ? "#f3d792" : "#c5d6ad";
      c.lineWidth = 5;
      c.setLineDash([24, 15]);
      c.strokeRect(16, 16, w - 32, h - 32);
    });
    decal(parent, mat, 0, 0, 23, 20, 0.015);
  }

  // src/art/estate.js
  function building2(parent, p, v) {
    var _a, _b;
    const part = group(parent, v.x, 0, v.z);
    const s = p.shops[v.id];
    if (!s) {
      const next = p.shops.length === v.id && !plotInProgress(p);
      vacant2(part, v, next);
      return bake(part);
    }
    if (((_a = s.work) == null ? void 0 : _a.job.key) === "land") {
      vacant2(part, v, true);
      return bake(part);
    }
    if (s.tables.some(Boolean)) finishFloor(part, v, s);
    else foundation(part);
    if (s.kitchen) facade(part, v, s, level2(p));
    if (((_b = s.work) == null ? void 0 : _b.job.key) !== "land") outlines(part, s);
    kitchen(part, v, s);
    s.tables.forEach((r, i) => {
      if (r && !restoring(s, "table", i)) table2(part, v, i, r, s.style);
    });
    if (s.restroom) {
      const z = wcZ(s);
      box(part, v.ink, -8.25, 1.23, z, 2.16, 2.5, 1.46);
      box(part, cream, -8.25, 2.58, z, 2.37, 0.19, 1.63);
      for (let a of [-1, 1]) {
        box(part, wood, -8.25, 1.11, z + a * 0.74, 1.26, 2.14, 0.07);
        box(part, gold, -7.84, 1.13, z + a * 0.8, 0.074, 0.24, 0.07);
      }
      sign(part, "WC", -8.25, 2.28, z + 0.84, 1.37, 0.53);
    }
    if (s.style >= 2) {
      for (const side of [-1, 1]) {
        const u = side * 11.31;
        for (let j = -1; j <= 2; j++) {
          const z = j * 3.24;
          box(part, v.ink, u, 0.56, z, 0.21, 1.18, 3.23);
          box(part, s.style === 3 ? gold : wood, u, 1.18, z, 0.26, 0.07, 3.25);
          for (let i = -2; i <= 2; i++) box(part, wood, u, 0.59, z + 0.62 * i, 0.233, 1.09, 0.06);
          if (s.style === 3) {
            box(part, wood, u, 1.38, z, 0.28, 2.76, 0.32);
            oval(part, gold, u, 2.82, z, 0.17, 0.22);
          }
        }
      }
    }
    if (s.counter && !hasLead(p, s)) sign(part, "STAFF", -8, 1.95, -5.64, 1.6, 0.46);
    if (s.counter || hasLead(p, s)) office2(part, v, s, hasHR(p, s), dispatchOpen(p, s));
    if (hasLead(p, s))
      sign(part, hasHR(p, s) ? "HR  /  OFFICE" : "OFFICE", -7.924, 2.06, -8.01, 2.16, 0.5);
    if (dispatchOpen(p, s)) sign(part, "DELIVERY", 8, 2.05, -7.3, 2.13, 0.491);
    const lamps2 = fittings(part, v, s);
    bake(part, true);
    part.lights = lightShop(part, lamps2);
    return part;
  }
  function grounds2(parent) {
    const root = group(parent);
    box(root, lawn(8835171), 0, -0.648, 210, 760, 0.4, 700);
    box(root, 15785134, 0, -0.228, 16, 80, 0.36, 50);
    for (let i = -40; i <= 40; i++) {
      for (let z of [13.98, 18.02]) box(root, 11969928, i * 2, -0.039, z, 0.017, 0.016, 2.01);
    }
    for (let x of [-39.7, 39.7])
      for (let j = 0; j < 12; j++) {
        let z = j * 4.13 - 6;
        cyl(root, wood, x, 0.97, z, 0.27, 2.1);
        oval(root, 2787918, x, 2.89, z, 1.62, 1.87, 1.6);
        oval(root, 6470990, x - 0.3, 3.61, z, 1.33, 1.28);
        shadow(root, x, z, 5, 4);
      }
    for (let x of [-26, 0, 26]) {
      cyl(root, 12490326, x, -0.04, 16, 1.74, 0.023);
      cyl(root, 2446418, x, -0.025, 16, 1.62, 0.017);
      for (let n = 0; n < 8; n++) {
        const a = n * Math.PI / 4;
        oval(
          root,
          gold,
          x + 0.82 * Math.sin(a),
          -9e-3,
          16 + 0.82 * Math.cos(a),
          0.118,
          0.013,
          0.56
        ).rotation.y = a;
      }
      cyl(root, gold, x, 3e-3, 16, 0.166, 0.012);
    }
    for (let z of [13.31, 18.69])
      for (let x of [-26, 0, 26]) {
        box(root, 9727046, x, -0.043, z, 22, 0.013, 0.127);
        for (let a of [-8, -4, 0, 4, 8])
          box(root, gold, x + a, -0.035, z, 0.357, 0.021, 0.357).rotation.y = Math.PI / 4;
      }
    highStreet(root);
    return bake(root, true);
  }

  // src/art/sky.js
  var dome;
  var clouds;
  var deep = new T.Color();
  var night = new T.Color(660784);
  function setupSky() {
    dome = new T.Mesh(
      new T.SphereGeometry(860, 24, 12),
      new T.ShaderMaterial({
        uniforms: { top: { value: new T.Color() }, low: { value: new T.Color() } },
        vertexShader: `varying float h;
        void main() { h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 low; varying float h;
        void main() { gl_FragColor = vec4(mix(low, top, smoothstep(0.0, 0.5, h)), 1.0);
        #include <colorspace_fragment>
        }`,
        side: T.BackSide,
        depthWrite: false,
        fog: false
      })
    );
    dome.renderOrder = -10;
    dome.frustumCulled = false;
    scene.add(dome);
    clouds = group(scene);
    const p = group(clouds);
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 + Math.sin(i * 3.1) * 0.2, d = 230 + i % 4 * 45, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 70 + i % 5 * 12, s = 9 + i % 3 * 4;
      for (let k = 0; k < 5; k++)
        gem(
          p,
          16777215,
          x + (k - 2) * s * 0.8 + Math.sin(k * 7 + i) * 2,
          y + (k === 2 ? s * 0.35 : 0) + Math.cos(k * 5) * 2,
          z + Math.sin(k * 3 + i) * s * 0.4,
          s * (k === 2 ? 1.15 : 0.8),
          s * 0.55,
          s * 0.75
        );
    }
    bake(p);
    p.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = false));
  }
  function drawSky(time) {
    if (!dome) return;
    const bg = scene.background, u = dome.material.uniforms;
    u.low.value.copy(bg);
    deep.copy(bg).multiplyScalar(0.55);
    deep.b = Math.min(1, deep.b * 1.35);
    u.top.value.copy(deep).lerp(night, Math.max(0, 0.35 - bg.b) * 1.5);
    dome.position.copy(camera.position);
    clouds.visible = interfaceState.mode === "walk";
    if (!clouds.visible) return;
    clouds.position.set(camera.position.x, 0, camera.position.z);
    clouds.rotation.y = time * 4e-3;
  }

  // src/art/nightlife.js
  var lanes2 = [
    { z: [-10.12, -11.21], half: 40, count: 14 },
    { z: [40.9, 54.6], half: 42, count: 16 },
    { z: [109.5, 130.5, 185.5, 255.5], half: 142, count: 20, city: true }
  ];
  var pace2 = 1.43;
  var crowd = null;
  var arriving = null;
  var turnout = 0;
  function* gather(world) {
    crowd = [];
    for (const lane2 of lanes2)
      for (let i = 0; i < lane2.count; i++) {
        const g2 = person(world, i * 5 + 3);
        g2.visible = false;
        crowd.push({
          g: g2,
          lane: lane2,
          dir: i % 2 ? 1 : -1,
          z: lane2.z[i % lane2.z.length],
          start: (i + 0.5) * lane2.half * 2 / lane2.count,
          turn: i * 7 % lane2.count
        });
        yield;
      }
  }
  function drawNightlife(world, p, dt) {
    turnout = Math.max(0, Math.min(1, turnout + (p.night ? dt : -dt) / 15));
    if (!crowd) {
      if (!p.night) return;
      arriving = gather(world);
    }
    if (arriving == null ? void 0 : arriving.next().done) arriving = null;
    const t = runtime.time, at = visuals.cameraTarget, walking2 = interfaceState.mode === "walk", range = walking2 ? 60 : visuals.radius * 1.2 + 8;
    for (const { g: g2, lane: lane2, dir, z, start, turn } of crowd) {
      g2.visible = false;
      if (turnout * lane2.count <= turn || lane2.city && !p.city.built) continue;
      if (lane2.city && !walking2 && visuals.radius > 70) continue;
      const span = lane2.half * 2, x = ((start + dir * t * pace2) % span + span) % span - lane2.half;
      if (Math.abs(x - at.x) > range || Math.abs(z - at.y) > range) continue;
      g2.visible = true;
      g2.position.set(x, 0, z);
      g2.rotation.y = dir * Math.PI / 2;
      g2.gait = 0.86;
      g2.phase = t * pace2 * 2 * Math.PI / 1.52 + start;
      g2.pose(dt, false);
    }
  }

  // src/art/render.js
  var models2 = /* @__PURE__ */ new Map();
  var plots2 = [];
  var icons = [];
  var panes2 = [];
  var frustum2 = new T.Frustum();
  var check = new T.Sphere(new T.Vector3(), 2.3);
  var matrix = new T.Matrix4();
  function inView(x, z) {
    check.center.set(x, 1, z);
    return frustum2.intersectsSphere(check);
  }
  function use(key2, create3, x, y, z) {
    let list = models2.get(key2);
    if (!list) {
      list = [];
      list.n = 0;
      models2.set(key2, list);
    }
    const o = list[list.n] ??= create3(visuals.world);
    list.n++;
    o.visible = true;
    o.position.set(x, y, z);
    return o;
  }
  function drawMeal(id, x, y, z) {
    use(
      "food" + id,
      (p) => {
        if (id < 0) {
          const g2 = group(p);
          cyl(g2, cream, 0, 0.03, 0, 0.251, 0.051, 1.09);
          cyl(g2, 10969903, 0, 0.065, 0, 0.069, 0.011);
          return bake(g2);
        }
        const v = venues[id];
        return bake(meal(p, v.food, v.style));
      },
      x,
      y,
      z
    );
  }
  function character(kind2, id, x, z, v, rank2, angle) {
    const c = kind2 === "guest" ? [12274489, 2721921, 14324262, 5522037, 5534364, 11163748][id % 6] : kind2 === "chef" ? v.ink : kind2 === "manager" ? 2178643 : kind2 === "owner" ? 11945e3 : v.ink;
    const key2 = kind2 + "-" + (kind2 === "guest" ? id % 12 : c + "-" + id % 6) + "-" + rank2;
    const o = use(
      key2,
      (p) => person(
        p,
        id,
        kind2 === "chef" || kind2 === "owner",
        kind2 === "guest" || kind2 === "owner" || kind2 === "chef" ? false : kind2,
        c,
        rank2
      ),
      x,
      0,
      z
    );
    o.rotation.y = angle;
    o.scale.setScalar(kind2 === "owner" ? 1.04 : kind2 === "guest" ? stature(id) : 1);
    return o;
  }
  function walking(a, v, s, dt, load2) {
    if (!a.y && !inView(a.x, a.z)) return;
    if (simple() && a.kind !== "owner")
      return distant(a.kind, a.id, a.x, a.z, a.angle, v, runtime.time, a, load2.length);
    const o = character(
      a.kind,
      a.id,
      a.x,
      a.z,
      v,
      a.kind === "guest" ? 1 : a.kind === "owner" ? 1 + Math.floor(runtime.progress.skill / 3) : Math.min(3, s.style + Math.floor(s.training / 2)),
      a.angle
    );
    if (!o.pose) {
      o.position.y = a.sitting ? -0.18 : 0;
      return;
    }
    if (a.y) o.position.y = a.y;
    if (o.bound !== a) {
      o.bound = a;
      o.lower = a.sitting ? 1 : 0;
      o.hold = load2.length ? 1 : 0;
      o.turn = void 0;
    }
    o.handoff = a.reach;
    o.phase = a.phase;
    o.gait = a.gait;
    o.sit(!!a.sitting);
    o.mealTime = a.received ?? 0;
    o.waiting = a.stage === "wait";
    o.pose(dt, load2.length);
    load2.forEach(
      (id, i) => drawMeal(
        id,
        a.x + 0.506 * Math.sin(a.angle),
        o.trayY + i * (id < 0 ? 0.08 : 0.32),
        a.z + 0.506 * Math.cos(a.angle)
      )
    );
  }
  function chef(sh, i, dt) {
    const { v, s } = sh, x = v.x + plan(v).kitchen[i][0], surfaceZ = v.z + plan(v).kitchen[i][1], { x: chefX, z } = cookPosition(v, i);
    if (!inView(x, z)) return;
    const active = canCook(s), cycle = sh.production * 6.283 / s.cooks + runtime.time * 1.1 + i;
    const flip = active && (v.id === 0 || v.id === 2) ? Math.max(0, Math.sin(cycle * 2)) : 0;
    if (simple()) return distant("chef", i + 3, chefX, z, -0.19, v, runtime.time);
    const o = character("chef", i + 3, chefX, z, v, s.kitchen, -0.19 + 0.14 * Math.sin(cycle));
    if (!o.pose) return;
    o.pose(dt, false);
    o.cuisine(cycle, flip, Number(active));
    const h = cookHeight[v.id];
    if (!active) return;
    const pan = use(
      "pan" + v.id,
      (p) => {
        const g2 = group(p);
        if (v.id === 1 || v.id === 2 || v.id === 4)
          cyl(g2, v.id === 2 ? 15970906 : v.id === 1 ? 11361064 : 11813651, 0, 0, 0, 0.334, 0.027);
        else if (v.id === 3) loaf(g2, 0, 0.12, 0, 0.268);
        else if (v.id === 5) jalebi(g2, 0, 0.05, 0, 0.317);
        else for (let j of [-1, 1]) oval(g2, v.accent, j * 0.162, 0, 0, 0.145, 0.059, 0.147);
        return bake(g2);
      },
      x - 0.61,
      h + flip * 0.38,
      surfaceZ
    );
    pan.rotation.x = flip * Math.PI;
    const end = new T.Vector3(x - 0.61 + Math.cos(cycle) * 0.193, h + flip * 0.23, surfaceZ - 0.082);
    const grip = o.grip(), axis = end.sub(grip);
    const tool = use(
      "turner" + v.id,
      (p) => {
        const g2 = group(p);
        cyl(g2, wood, 0, 0.15, 0, 0.044, 0.35);
        cyl(g2, steel, 0, 0.62, 0, 0.022, 0.61);
        if (v.id === 1 || v.id === 4) oval(g2, steel, 0, 0.917, 0, 0.095, 0.114, 0.079);
        else if (v.id === 5) cyl(g2, cream, 0, 0.746, 0, 0.153, 0.318, 0.19);
        else box(g2, v.id === 3 ? wood : steel, 0, 0.917, 0, 0.194, 0.152, 0.05);
        return bake(g2);
      },
      grip.x,
      grip.y,
      grip.z
    );
    tool.scale.y = axis.length();
    tool.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
    flicker(use("burner", burner, x - 0.61, h - 0.053, surfaceZ + 0.29), runtime.time);
    for (let j = 0; j < 4; j++) {
      let t = (runtime.time * 0.74 + j / 4) % 1;
      const steam = use(
        "steam",
        (p) => oval(
          p,
          new T.MeshBasicMaterial({
            color: 16775132,
            transparent: true,
            opacity: 0.28,
            depthWrite: false
          }),
          0,
          0,
          0,
          1,
          1
        ),
        x - 0.62 + 0.192 * Math.cos(j * 5 + t * 3) + t * 0.24,
        h + 0.23 + t * 1.14,
        surfaceZ + 0.055
      );
      steam.scale.setScalar(0.152 * Math.sin(t * Math.PI));
      steam.scale.y *= 1.64;
    }
  }
  function stock(sh, dt) {
    var _a;
    const { v, s } = sh;
    if (restoring(s, "style")) return;
    const closed = (k) => refitting(s, k);
    if (!closed("kitchen")) for (let i = 0; i < s.cooks; i++) chef(sh, i, dt);
    if (s.counter && !closed("counter") && runtime.progress.till && inView(v.x + 8, v.z - 2.85)) {
      const count = Math.min(5, Math.ceil(runtime.progress.till / 120));
      for (let j = 0; j < count; j++)
        use(
          "cash",
          (p) => {
            const g2 = group(p);
            box(g2, 5746811, 0, 0, 0, 0.434, 0.085, 0.214);
            box(g2, cream, 0, 6e-3, 0, 0.098, 0.09, 0.224);
            cyl(g2, gold, 0.292, 0, 0.01, 0.077, 0.094);
            return bake(g2);
          },
          v.x + 8.29,
          1.209 + j * 0.085,
          v.z - 2.53
        ).rotation.y = j % 2 ? 0.14 : -0.06;
    }
    if (s.spill)
      use(
        "spill",
        (p) => {
          const g2 = group(p);
          for (let j = 0; j < 7; j++)
            oval(g2, 10048301, 0.28 * Math.cos(j * 4), 0.012, 0.18 * Math.sin(j * 4), 0.13, 0.012, 0.14);
          return bake(g2);
        },
        v.x + s.spill.x,
        0.07,
        v.z + s.spill.z
      );
    if (s.campaign > 0) {
      for (const a of [-1, 1]) {
        const t = runtime.time + a, x = v.x + a * (4.63 + 2.54 * Math.sin(0.64 * t)), z = v.z + 12.33 * wcSide(s);
        if (!inView(x, z)) continue;
        const angle = 1.14 * a * Math.cos(0.64 * t), o = character("promoter", a + 4, x, z, v, 2, angle);
        o.phase = t * 6;
        o.gait = 0.78;
        o.pose(dt, true);
        const flyer = use(
          "flyer",
          (p) => {
            const g2 = group(p);
            box(g2, cream, 0, 0, 0, 0.48, 0.37, 0.024);
            box(g2, 15422758, 0, 0.076, 0.014, 0.47, 0.17, 0.022);
            for (let i = 0; i < 2; i++) box(g2, 1593419, 0, -0.061 - 0.049 * i, 0.014, 0.31, 0.026, 0.02);
            return bake(g2);
          },
          x + 0.48 * Math.sin(angle),
          1.234 + 0.073 * Math.sin(t * 7),
          z + 0.48 * Math.cos(angle)
        );
        flyer.rotation.set(-0.34, angle, 0.22 * Math.cos(t * 7));
      }
    }
    for (const w of sh.workers)
      if (((_a = w.job) == null ? void 0 : _a.kind) === "mop") {
        const mop = use(
          "mop",
          (p) => {
            const g2 = group(p);
            cyl(g2, wood, 0, 0.755, 0, 0.032, 1.49);
            box(g2, 1874326, 0, 0.068, 0, 0.567, 0.104, 0.23);
            return bake(g2);
          },
          w.x + 0.42 * Math.cos(runtime.time * 3),
          0.046,
          w.z + 0.36
        );
        mop.rotation.z = 0.32 * Math.cos(runtime.time * 3);
      }
    if (visuals.radius > 52) return;
    for (const key2 of ["ready", "stock"]) {
      const n = key2 === "ready" ? s.cooks : s.counter;
      if (!n || closed(key2 === "ready" ? "kitchen" : "counter")) continue;
      for (let j = 0; j < s[key2]; j++) {
        const k = Math.floor(j / n);
        const [u, t] = plan(v)[key2 === "ready" ? "kitchen" : "counter"][j % n];
        const x = v.x + u + (key2 === "ready" ? 0.438 : -1.08) + k % 2 * 0.676;
        const z = v.z + t;
        if (inView(x, z)) drawMeal(v.id, x, 1.165 + Math.floor(k / 2) * 0.329, z);
      }
    }
    s.tables.forEach((r, i) => {
      if (!r || restoring(s, "table", i)) return;
      const [x, z] = seatAt(v, i), a = v.x + x, b = v.z + z;
      if (!inView(a, b)) return;
      if (s.dirty[i]) drawMeal(-1, a, 1.107, b);
      for (const g2 of sh.guests)
        if (g2.seat === i && g2.stage === "eat")
          drawMeal(v.id, g2.x, 1.139, b + (r === 4 ? g2.side * 0.311 : -0.08));
    });
  }
  function officeTeam(sh, dt) {
    const { v, s } = sh;
    if (!hasLead(runtime.progress, s) || !inView(v.x - 8, v.z - 6.66)) return;
    for (let i = 0; i < (hasHR(runtime.progress, s) ? 2 : 1); i++) {
      const desk = officePosition(v, i);
      if (simple()) {
        distant(
          i ? "hr" : "manager",
          v.id + i,
          desk.x,
          desk.z,
          Math.sin(runtime.time * 0.63 + i) * 0.32,
          v,
          runtime.time
        );
        continue;
      }
      const model2 = character(
        i ? "hr" : "manager",
        v.id + i,
        desk.x,
        desk.z,
        v,
        s.style,
        Math.sin(runtime.time * 0.63 + i) * 0.32
      );
      if (model2.pose) {
        model2.pose(dt, false);
        model2.cuisine(runtime.time * 0.91 + i, 0.09, 0.55);
      }
    }
  }
  function route(sim, pad3) {
    const a = sim.player;
    icons[0].position.set(a.x, 0.091, a.z);
    const goal = sim.goal ?? pad3;
    const dx = goal ? goal.x - a.x : 0, dz = goal ? goal.z - a.z : 0;
    const d = Math.hypot(dx, dz);
    for (let i = 1; i < icons.length; i++) {
      let o = icons[i];
      o.visible = !!goal && d > i * 0.79 && interfaceState.mode === "follow";
      if (o.visible) o.position.set(a.x + dx * i * 0.79 / d, 0.095, a.z + dz * i * 0.79 / d);
    }
  }
  function setup3() {
    visuals.world = group(scene);
    visuals.estate = grounds2(visuals.world);
    setupSky();
    setupBeach(visuals.world);
    setupTraffic();
    deliveryVan();
    for (let i = 0; i < 10; i++) {
      const circle = new T.Mesh(
        i ? new T.CircleGeometry(0.097, 10) : new T.RingGeometry(0.578, 0.667, 40),
        new T.MeshBasicMaterial({ color: i ? 428408 : 16757526, side: T.DoubleSide })
      );
      circle.rotation.x = -Math.PI / 2;
      visuals.world.add(circle);
      icons.push(circle);
    }
  }
  var nearby = (v) => Math.abs(v.x - visuals.cameraTarget.x) <= 16 + visuals.radius * Math.max(0.82, camera.aspect);
  var rested = 0;
  function draw2(sim, dt) {
    var _a;
    const p = sim.p;
    rested += dt;
    const high2 = interfaceState.mode !== "walk" && visuals.radius > 150;
    showFar(visuals.estate, high2);
    for (const v of venues) {
      const s = p.shops[v.id];
      const stamp = s ? [
        s.style,
        works(s).map(({ job }) => job.key + job.index),
        s.restroom,
        s.refits,
        s.marketing,
        s.tables,
        s.kitchen,
        s.counter,
        s.wash,
        s.delivery,
        s.training,
        s.hires,
        s.step,
        s.cooks,
        Math.floor(level2(p) / 5),
        hasLead(p, s),
        hasHR(p, s),
        level2(p) >= 9
      ].join("|") : "closed" + (p.shops.length === v.id && !plotInProgress(p));
      if (stamp !== panes2[v.id] && (!plots2[v.id] || rested > 0.12 && nearby(v))) {
        if (plots2[v.id]) rested = 0;
        if (plots2[v.id]) dispose(plots2[v.id]);
        plots2[v.id] = building2(visuals.world, p, v);
        panes2[v.id] = stamp;
      }
      showFar(plots2[v.id], high2);
      if (plots2[v.id].lights) plots2[v.id].lights.visible = !!visuals.lit;
    }
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum2.setFromProjectionMatrix(matrix);
    startCrowd(visuals.world);
    for (const list of models2.values()) list.n = 0;
    for (const sh of sim.shifts) {
      const { v, s } = sh;
      if (high2 || !nearby(v)) continue;
      stock(sh, dt);
      officeTeam(sh, dt);
      for (const a of sh.guests) if (a.stage !== "washroom" || !a.outAt) walking(a, v, s, dt, []);
      for (const w of sh.workers) walking(w, v, s, dt, w.load < 0 ? [-1] : Array(w.load).fill(s.id));
    }
    const street2 = interfaceState.mode === "walk";
    if (p.shops.length && !(street2 && interfaceState.walker.ride))
      walking(
        street2 || interfaceState.away ? interfaceState.walker : sim.player,
        venues[0],
        p.shops[0],
        dt,
        street2 || interfaceState.away ? [] : p.bag
      );
    scene.fog.near = street2 ? 130 : 700;
    scene.fog.far = street2 ? 420 : 900;
    scene.fog.color.copy(scene.background);
    drawSky(runtime.time);
    for (const list of models2.values()) for (let j = list.n; j < list.length; j++) list[j].visible = false;
    const c = ((_a = sim.shifts[0]) == null ? void 0 : _a.courier) ?? { phase: "away", x: 0 };
    visuals.rider.visible = c.phase !== "away";
    visuals.rider.position.set(c.x, 0, -9.315);
    visuals.rider.rotation.y = -Math.PI;
    endCrowd();
    drawOvergrowth(visuals.world, sim);
    drawWork(visuals.world, sim);
    route(sim, drawSite(visuals.world, sim));
    icons[0].visible = p.shops.length > 0 && !street2;
    traffic3(dt);
    drawBeach(sim, dt);
    drawNightlife(visuals.world, p, dt);
    drawCity(visuals.world, sim, dt);
    flushFleet();
    const x = visuals.cameraTarget.x, z = visuals.cameraTarget.y, floor2 = street2 && interfaceState.walker.y || 0;
    sun.position.set(x - 10, floor2 + 26, z + 13);
    sun.target.position.set(x, floor2, z);
    const urban = interfaceState.mode === "city" && visuals.radius < 130;
    const span = urban ? Math.min(70, Math.max(20, visuals.radius * 0.59)) : 19;
    const sc = sun.shadow.camera;
    if (sc.right !== span) {
      Object.assign(sc, { left: -span, right: span, top: span, bottom: -span });
      sc.updateProjectionMatrix();
    }
    renderer.shadowMap.enabled = quality().shadows && (urban || visuals.radius < 51);
    drawUpgrade(visuals.world, sim);
    const near3 = street2 ? 0.1 : Math.max(0.1, visuals.radius * 0.22);
    if (Math.abs(near3 - camera.near) > camera.near * 0.08) {
      camera.near = near3;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
  }

  // src/ui/share.js
  var width = 1080;
  var height = 1350;
  var band = 210;
  var plural = (n, one) => n.toLocaleString("en-US") + " " + one + (n === 1 ? "" : "s");
  function caption(p) {
    const cafes = stats.cafes(p), districts2 = stats.districts(p);
    return {
      title: ranks[cityRank(p) - 1][0],
      detail: [
        cafes ? plural(cafes, "caf\xE9") : venues[0].name,
        ...districts2 ? [plural(districts2, "district")] : [],
        plural(p.orders, "meal") + " served"
      ].join(" \xB7 ")
    };
  }
  var message = (p) => {
    const { title: title2, detail: detail2 } = caption(p);
    return "My " + title2 + " in Tawa Courtyard: " + detail2 + ".";
  };
  function takePicture() {
    const { p } = runtime.sim, out = document.createElement("canvas"), c = out.getContext("2d"), from = renderer.domElement;
    out.width = width;
    out.height = height;
    draw2(runtime.sim, 0);
    const tall = height - band, scale2 = Math.max(width / from.width, tall / from.height), w = width / scale2, h = tall / scale2;
    c.drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, width, tall);
    c.fillStyle = "#083746";
    c.fillRect(0, tall, width, band);
    c.fillStyle = "#ffbc57";
    c.fillRect(0, tall, width, 8);
    const { title: title2, detail: detail2 } = caption(p), line = (words, y, size2, colour, weight = 700) => {
      c.fillStyle = colour;
      do
        c.font = weight + " " + size2 + "px system-ui, sans-serif";
      while (c.measureText(words).width > width - 96 && --size2 > 20);
      c.fillText(words, 48, y);
    };
    line(title2, tall + 84, 60, "#ffffff", 800);
    line(detail2, tall + 134, 36, "#d6ece8", 500);
    line("Tawa Courtyard", tall + 180, 30, "#ffbc57");
    return out;
  }
  var file = "tawa-courtyard.jpg";
  async function sharePicture(picture, words) {
    var _a;
    notify("Opening the share menu");
    const url = picture.toDataURL("image/jpeg", 0.9);
    if (window.TawaShare) {
      if (!window.TawaShare.picture(url.slice(url.indexOf(",") + 1), words))
        notify("The picture could not be shared");
      return;
    }
    const blob = await new Promise((done2) => picture.toBlob(done2, "image/jpeg", 0.9));
    const files = [new File([blob], file, { type: "image/jpeg" })];
    if ((_a = navigator.canShare) == null ? void 0 : _a.call(navigator, { files })) {
      try {
        await navigator.share({ files, text: words });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    const link = document.createElement("a");
    link.href = url;
    link.download = file;
    link.click();
    notify("Picture saved");
  }
  function sharePanel(host) {
    const { p } = runtime.sim, picture = takePicture(), img = element(host, "img", "postcard", "");
    img.id = "postcard";
    img.alt = message(p);
    img.src = picture.toDataURL("image/jpeg", 0.85);
    button(host, "Share picture", () => sharePicture(picture, message(p)), "wide hot").id = "sendPicture";
    copy(
      host,
      interfaceState.mode === "follow" ? "The picture shows your current view. Close this and tap Land for the whole property." : "The picture shows your current view."
    );
  }

  // src/ui/minimap.js
  var small = 132;
  var ctx2;
  var cam;
  var size;
  var dial;
  var hex2 = (n) => "#" + n.toString(16).padStart(6, "0");
  function frame2(p) {
    const grown = cafeCount(p) > 0 || p.city.built > 0;
    if (interfaceState.mode === "walk") return { x: interfaceState.walker.x, z: interfaceState.walker.z, span: 84, turn: visuals.angle || 0 };
    if (interfaceState.mode === "city" || grown && interfaceState.mode === "land") return { x: 0, z: 133, span: 356, turn: 0 };
    if (["shore", "resort"].includes(interfaceState.mode)) return { x: 0, z: 0, span: 92, turn: 0 };
    return { x: 0, z: 17, span: 84, turn: 0 };
  }
  var px = (x) => ((x - cam.x) / cam.span + 0.5) * size;
  var pz = (z) => ((z - cam.z) / cam.span + 0.5) * size;
  var len = (n) => n / cam.span * size;
  function rect(color, x, z, w, d, r = 2) {
    ctx2.fillStyle = color;
    ctx2.beginPath();
    ctx2[ctx2.roundRect ? "roundRect" : "rect"](px(x - w / 2), pz(z - d / 2), len(w), len(d), r);
    ctx2.fill();
  }
  function dot(color, x, z, r, ring2 = "#fff8df") {
    ctx2.beginPath();
    ctx2.arc(px(x), pz(z), r, 0, 7);
    ctx2.fillStyle = color;
    ctx2.fill();
    ctx2.lineWidth = 1.6;
    ctx2.strokeStyle = ring2;
    ctx2.stroke();
  }
  var tints = {
    office: "#0f8f83",
    homes: "#ff8a5c",
    market: "#ffb92e",
    bank: "#3f6fe0",
    rail: "#16b8a6",
    corner: "#ff5d73",
    rooftop: "#ff9a3c",
    trucks: "#d95fc4",
    hotel: "#c98a3a",
    cinema: "#8a4ff0",
    park: "#2fa552",
    maidan: "#6cc23c"
  };
  var isBuilt = (p, key2) => {
    if (key2 === "office") return cafeCount(p) > 0;
    const i = districts.findIndex((d) => d.ground === key2);
    return i >= 0 ? p.city.built > i : placeBuilt(p.city, key2);
  };
  function paint2(sim, labels) {
    var _a;
    const p = sim.p, c = p.city;
    ctx2.save();
    ctx2.clearRect(0, 0, size, size);
    ctx2.translate(size / 2, size / 2);
    ctx2.rotate(cam.turn);
    ctx2.translate(-size / 2, -size / 2);
    rect("#8ed45a", cam.x, cam.z, cam.span * 1.6, cam.span * 1.6, 0);
    rect("#2cc3e6", 0, -90, 800, 139, 0);
    rect("#ffdc93", 0, -15, 164, 13, 0);
    rect("#f3dfb4", 0, 16, 80, 50, 0);
    rect("#4b5872", -52, 20, 7, 50, 0);
    rect("#4b5872", 0, highRoad.z, highRoad.reach * 2, 10, 0);
    rect("#4b5872", 0, (limits.top + limits.bottom) / 2, limits.x * 2, limits.bottom - limits.top, 0);
    const bay2 = p.shops[0] || {};
    if (bay2.pier) rect("#d9a066", 11.8, -26, 2.6, 15, 0);
    if (bay2.boats) rect("#d9a066", -14.5, -23, 2.4, 8, 0);
    if (bay2.floating) rect("#ffc53d", -1.4, -29, 12, 8, 2);
    if (bay2.lighthouse) {
      rect("#8ed45a", 24.4, -32.6, 12, 9, 6);
      dot("#ff6f59", 24.4, -32.6, 3);
    }
    for (const v of venues) {
      const s = p.shops[v.id];
      rect(s ? hex2(v.accent) : "#a8c493", v.x, v.z, 22, 19, 3);
      if (s) rect(hex2(v.ink), v.x, v.z - 6, 22, 7, 3);
    }
    rect(c.built > 2 ? "#1f9fe0" : "#bcd9a4", -55, -21, 28, 16, 3);
    rect(c.built > 5 ? "#8f6bea" : "#a3d67c", airport.x, airport.z, 150, 40, 3);
    for (const [key2, g2] of Object.entries(grounds))
      rect(isBuilt(p, key2) ? tints[key2] : "#cfe8b4", g2.x, g2.z, blockSize.w, blockSize.d, 3);
    const disc = (color, r) => {
      ctx2.beginPath();
      ctx2.arc(px(centre.x), pz(centre.z), len(r), 0, 7);
      ctx2.fillStyle = color;
      ctx2.fill();
    };
    disc("#4b5872", circus.ring);
    disc(placeBuilt(c, "fountain") ? "#f3dfb4" : "#cfe8b4", circus.island);
    if (placeBuilt(c, "fountain")) disc("#22b9e8", 6.5);
    for (const s of p.shops) {
      const v = venues[s.id];
      if (s.work) dot("#ff7a2f", v.x + 7, v.z + 5, 3.4);
      if ((_a = sim.shifts[s.id]) == null ? void 0 : _a.guests.some((g2) => g2.vip && !["leave", "washroom"].includes(g2.stage)))
        dot("#b43bd6", v.x - 7, v.z + 5, 3.4);
    }
    const walk = interfaceState.mode === "walk";
    if (walk)
      for (const id of toVisit(p)) {
        const at = doorstep(id);
        dot("#ffd23e", at.x, at.z, 4.6, "#7b3d00");
      }
    if (labels) {
      ctx2.font = "800 10px system-ui";
      ctx2.textAlign = "center";
      ctx2.lineWidth = 3;
      ctx2.strokeStyle = "#073442";
      ctx2.fillStyle = "#fff6e1";
      const named = [
        // The cafés are too close together for a name each.
        ["Your caf\xE9s", 0, 22],
        ...districts.map((d) => [d.title, d.x, d.z + 1]),
        ...placeKeys.map((key2) => [
          places[key2].title,
          (grounds[key2] || centre).x,
          (grounds[key2] || centre).z + 1
        ])
      ];
      for (const [name, x, z] of named) {
        ctx2.strokeText(name, px(x), pz(z));
        ctx2.fillText(name, px(x), pz(z));
      }
    }
    if (interfaceState.mode !== "follow" && !walk) {
      const r = len(Math.min(visuals.radius * 0.42, 60));
      ctx2.strokeStyle = "#ffffffd9";
      ctx2.lineWidth = 1.5;
      ctx2.strokeRect(px(visuals.cameraTarget.x) - r / 2, pz(visuals.cameraTarget.y) - r / 2, r, r);
    }
    const me = walk || interfaceState.away ? interfaceState.walker : sim.player;
    ctx2.translate(px(me.x), pz(me.z));
    ctx2.rotate(-me.angle);
    ctx2.beginPath();
    ctx2.moveTo(0, 8);
    ctx2.lineTo(5.6, -5);
    ctx2.lineTo(0, -2.2);
    ctx2.lineTo(-5.6, -5);
    ctx2.closePath();
    ctx2.fillStyle = "#ff3d55";
    ctx2.fill();
    ctx2.lineWidth = 1.7;
    ctx2.strokeStyle = "#fff";
    ctx2.stroke();
    ctx2.restore();
  }
  function sheet(c, n) {
    c.width = c.height = n * 2;
    const context = c.getContext("2d");
    context.scale(2, 2);
    return context;
  }
  var corner;
  function drawMinimap(sim) {
    const el = $("#minimap"), p = sim.p;
    const show2 = !!p.shops.length && isOpen(p.shops[0]);
    el.hidden = !show2;
    if (!show2) return;
    corner ??= sheet($("#mapView"), small);
    ctx2 = corner;
    size = small;
    cam = frame2(p);
    paint2(sim, false);
    if (cycling(p)) skyDial(p);
    if (interfaceState.mode === "walk") compass(p);
  }
  function skyDial(p) {
    const x = 19, y = size - 19, left = phaseLeft(p) / phaseLength(p);
    const disc = (color, u, v, r) => {
      ctx2.beginPath();
      ctx2.arc(u, v, r, 0, 7);
      ctx2.fillStyle = color;
      ctx2.fill();
    };
    const sky3 = p.night ? "#152a52" : "#2a93cf";
    disc(sky3, x, y, 14);
    ctx2.beginPath();
    ctx2.arc(x, y, 12, -Math.PI / 2, -Math.PI / 2 + left * 2 * Math.PI);
    ctx2.lineWidth = 3;
    ctx2.strokeStyle = p.night ? "#a9c4ff" : "#ffe777";
    ctx2.stroke();
    disc(p.night ? "#fff6d6" : "#ffd23e", x, y, 6.5);
    if (p.night) disc(sky3, x + 3.2, y - 2.2, 5.6);
  }
  function cityMap(canvas2) {
    ctx2 = sheet(canvas2, 400);
    size = 400;
    cam = { x: 0, z: 133, span: 356, turn: 0 };
    paint2(runtime.sim, true);
  }
  var points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  var around = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function compass(p) {
    const c = $("#compass"), w = c.clientWidth, h = 34;
    if (!w) return;
    if (c.width !== w * 2) {
      c.width = w * 2;
      c.height = h * 2;
    }
    dial = c.getContext("2d");
    dial.setTransform(2, 0, 0, 2, 0, 0);
    dial.clearRect(0, 0, w, h);
    const heading = -(visuals.angle || 0), scale2 = w / 2.5;
    dial.textAlign = "center";
    dial.fillStyle = "#fff6e1";
    for (let i = 0; i < 24; i++) {
      const x = w / 2 + around(i * Math.PI / 12 - heading) * scale2;
      if (x < 6 || x > w - 6) continue;
      if (i % 3 === 0) {
        dial.font = (i % 6 ? "700 10px" : "900 14px") + " system-ui";
        dial.fillText(points[i / 3], x, 15);
      } else dial.fillRect(x - 0.75, 7, 1.5, 7);
    }
    for (const id of toVisit(p)) {
      const d = doorstep(id), dx = d.x - interfaceState.walker.x, dz = d.z - interfaceState.walker.z;
      const x = w / 2 + around(Math.atan2(dx, -dz) - heading) * scale2;
      if (x < 8 || x > w - 8) continue;
      dial.fillStyle = "#ffd23e";
      dial.font = "900 12px system-ui";
      dial.fillText("\u25C6", x, 29);
    }
    dial.fillStyle = "#ff5a6d";
    dial.beginPath();
    dial.moveTo(w / 2 - 5, 0);
    dial.lineTo(w / 2 + 5, 0);
    dial.lineTo(w / 2, 6);
    dial.fill();
  }
  function wireMinimap() {
    $("#minimap").onclick = (e) => {
      if (!cam) return;
      if (interfaceState.mode === "walk") return menu("map");
      const p = runtime.sim.p, b = $("#mapView").getBoundingClientRect();
      if (!e.clientX && !e.clientY) return overview();
      cam = frame2(p);
      const x = ((e.clientX - b.left) / b.width - 0.5) * cam.span + cam.x, z = ((e.clientY - b.top) / b.height - 0.5) * cam.span + cam.z;
      if (z > 52 || x < -40 && z < -8) {
        if (!cafeCount(p) && !p.city.built) return overview();
        const site3 = z > 52 ? -1 : 2;
        return target(site3 === 2 ? { x: -55, z: -21, site: site3 } : { x, z: Math.max(66, z), site: site3 }, "city");
      }
      if (z < -9) return menu("shore", 0);
      const v = venues.reduce(
        (a, o) => Math.hypot(o.x - x, o.z - z) < Math.hypot(a.x - x, a.z - z) ? o : a
      );
      if (p.shops[v.id]) visit(v.id);
      else overview();
    };
  }

  // src/ui/street.js
  var reach2 = 52;
  var fingers = /* @__PURE__ */ new Map();
  var base = null;
  function pad2() {
    const el = $("#pad");
    el.style.left = base ? base.x + "px" : "";
    el.style.top = base ? base.y + "px" : "";
    el.style.bottom = base ? "auto" : "";
    el.classList.toggle("held", !!base);
    $("#padKnob").style.transform = "translate(" + interfaceState.stick[0] * reach2 + "px," + interfaceState.stick[1] * reach2 + "px)";
  }
  function streetRelease() {
    fingers.clear();
    base = null;
    interfaceState.stick = [0, 0];
    pad2();
  }
  function streetDown(e) {
    const at = { x: e.clientX, y: e.clientY };
    const move2 = !base && at.x < innerWidth * 0.46 && at.y > innerHeight * 0.3;
    if (move2) base = at;
    fingers.set(e.pointerId, { ...at, move: move2 });
    if (move2) pad2();
  }
  function streetMove(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    if (f.move) {
      const dx = e.clientX - base.x, dy = e.clientY - base.y, d = Math.max(reach2, Math.hypot(dx, dy));
      interfaceState.stick = Math.hypot(dx, dy) < 7 ? [0, 0] : [dx / d, dy / d];
      pad2();
    } else {
      visuals.angle -= (e.clientX - f.x) * 62e-4;
      visuals.tilt = Math.max(0.02, Math.min(0.95, (visuals.tilt ?? 0.3) + (e.clientY - f.y) * 42e-4));
      visuals.lookedAt = runtime.sim.time;
      f.x = e.clientX;
      f.y = e.clientY;
    }
  }
  function streetUp(e) {
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (!(f == null ? void 0 : f.move)) return;
    base = null;
    interfaceState.stick = [0, 0];
    pad2();
  }
  function wireStreet() {
    html("run", icon("walk") + "Run");
    html("leave", icon("close") + "Exit");
    $("#run").onclick = () => {
      interfaceState.walker.run = !interfaceState.walker.run;
      drawStreet(runtime.sim);
    };
    $("#leave").onclick = () => {
      const w = interfaceState.walker;
      if (w.roof) rideLift(w);
      w.ride = null;
      if (w.z <= 40.3) return follow2();
      target({ x: w.x, z: w.z, site: -1 }, "city");
      interfaceState.zoom = 0.6;
    };
    $("#enter").onclick = () => {
      const { nearby: i, place: place4, roof: roof2, ride: ride3 } = interfaceState.walker;
      if (ride3) {
        endRide(interfaceState.walker);
        drawStreet(runtime.sim);
      } else if (roof2 || place4 && roofOf(place4) && placeBuilt(runtime.sim.p.city, place4)) {
        rideLift(interfaceState.walker);
        visuals.angle = interfaceState.walker.angle + Math.PI;
        visuals.reach = void 0;
        drawStreet(runtime.sim);
      } else if (place4) menu("city", void 0, void 0, "place-" + place4);
      else if (i >= 0) menu("city", void 0, void 0, i === 2 ? "trade" : 6 + i);
    };
  }
  var curb = 39.3;
  var told = -99;
  function crossing(sim) {
    const { player } = sim;
    if (interfaceState.mode !== "follow" || sim.highlight || player.z < curb) {
      if (interfaceState.mode !== "follow") sim.crossing = false;
      return;
    }
    if (!(sim.stick[1] > 0.35) && !sim.crossing) return;
    sim.crossing = false;
    if (strollOpen(sim.p)) return stroll({ x: player.x, z: 40.8 });
    if (sim.time - told < 8) return;
    told = sim.time;
    notify("Appoint your first caf\xE9 CEO to open the town");
  }
  function drawStreet(sim) {
    crossing(sim);
    const on = interfaceState.mode === "walk";
    if ($("#street").hidden === on) {
      $("#street").hidden = !on;
      document.body.classList.toggle("street", on);
      streetRelease();
    }
    if (!on) return;
    const w = interfaceState.walker, left = toVisit(sim.p).length;
    text("streetTask", left ? "Places to visit \xB7 " + left : "All places visited today");
    $("#run").classList.toggle("hot", !!w.run);
    $("#run").setAttribute("aria-pressed", !!w.run);
    const { place: place4, nearby: near3 } = w, open = place4 && placeBuilt(sim.p.city, place4);
    $("#enter").hidden = !w.ride && !place4 && near3 < 0;
    $("#run").hidden = $("#pad").hidden = !!w.ride;
    if (w.ride) html("enter", icon("next") + "Arrive now");
    else if (w.roof) html("enter", icon("next") + "Lift down");
    else if (open && roofOf(place4)) html("enter", icon("open") + "Lift up to " + places[place4].title);
    else if (place4)
      html("enter", icon(open ? "open" : "plot") + (open ? "" : "Plot \xB7 ") + places[place4].title);
    else if (near3 >= 0) html("enter", icon("open") + "Enter " + sightName(near3));
  }
  function rideList(p) {
    return [
      ["home", "Tawa House"],
      ...[...p.city.leads.keys()].map((i) => [i, sightName(i)]),
      ...Object.keys(places).filter((k) => placeBuilt(p.city, k)).map((k) => [k, places[k].title])
    ];
  }
  function ride2(id) {
    if (!beginRide(interfaceState.walker, id)) return notify("You are already there");
    visuals.reach = void 0;
    drawStreet(runtime.sim);
  }

  // src/ui/shore.js
  function shorePanel(m) {
    var _a, _b;
    const { s, p, host } = m;
    element(
      host,
      "small",
      "",
      readyCafes(p) + " caf\xE9s at level 3 with servers \xB7 Each one opens more of the beach"
    );
    if (s.beach) button(host, "Walk on the beach", m.beachWalk, "wide hot").id = "walkBeach";
    button(host, "View the beach", () => m.watch("beach"), s.beach ? "" : "wide hot");
    button(host, "View the lighthouse bay", () => m.watch({ x: 18, z: -28, view: "shore" }));
    button(host, "View the pool deck", () => m.watch({ x: -25, z: -15, view: "resort" }));
    copy(
      host,
      "Build on the sand, then out over the water. Ropes and buoys mark the free plots. Drag the beach view to look around. All sales go to Collect."
    );
    for (const key2 of coastKeys) {
      const [title2, info, , x, z] = coast[key2], rate3 = resortRates[key2];
      const earning = rate3 ? " \xB7 " + money(resortIncome(p, key2)) + " every " + rate3.time + "s" : "";
      if (s[key2]) {
        const visits2 = ((_b = (_a = s.bookings) == null ? void 0 : _a[key2]) == null ? void 0 : _b.visits) || 0;
        card(
          host,
          title2,
          info + earning + (rate3 ? " \xB7 " + visits2 + " bookings" : ""),
          "View",
          () => m.watch({ x, z, view: "resort" }),
          "plot",
          true
        );
        continue;
      }
      const job = project(p, s, key2), q = quote(p, s, key2);
      const price = job ? balanceDue(s, job) : q.cost;
      const building3 = restoring(s, key2);
      const label = building3 ? "Building" : q.lock ? "Locked \xB7 " + missing(upgradeNeeds(p, s, key2)) + " left" : m.free ? "Free" : money(price);
      const note = !m.free && job ? " \xB7 " + durationText(secondsFor(job, level2(p))) : "";
      const b = card(
        host,
        title2,
        info + earning + note,
        label,
        () => job ? m.pay(key2) : m.go("item", s.id, null, { key: key2 }),
        job ? "build" : "lock",
        !!job
      );
      b.disabled = building3;
      if (!job) b.className += " locked";
    }
    if (p.till) button(host, "Collect " + money(p.till), m.collect);
  }

  // src/ui/training.js
  function nextLesson(s) {
    const job = openingStep(s);
    const hire = recruiting(job.key);
    const section = job.key === "table" ? "Dining" : job.key === "wash" ? "Interior" : "Kitchen";
    return { job, section, tab: hire ? "hr" : "build", label: hire ? "HR & skills" : "Build" };
  }
  var instructions = [
    "Your cook will prepare food here.",
    "You carry cooked food here for the server.",
    "This is where your first guest will sit.",
    "A second table lets two guests eat at once.",
    "Used plates come here after each meal.",
    "A cook stays at the stove and prepares food automatically.",
    "Your server brings food to guests and clears their tables."
  ];
  function lesson(m, id) {
    const { s, host } = m;
    if (s.work) return workList(m);
    const { job, section, tab: tab2, label } = nextLesson(s);
    const hire = tab2 === "hr", table3 = job.key === "table";
    bar(host, "Opening", s.step, openingPlan(s).length);
    if (tab2 !== id) {
      copy(host, "Next, open " + label + " to " + job.title.toLowerCase() + ".");
      button(host, "Open " + label, () => m.go(tab2, s.id), "wide hot");
      return;
    }
    element(host, "small", "", hire ? "Recruitment" : section);
    element(host, "h2", "", job.title);
    copy(host, s.soloOpening ? job.help : instructions[s.step]);
    const cost = m.free ? "Free" : money(balanceDue(s, job)), seconds = m.free ? 0 : secondsFor(job, level2(m.p), s);
    const choose = () => {
      const walk = button(
        host,
        icon(hire ? "team" : "build") + (hire ? job.title : s.soloOpening ? "Build counter" : "Walk to grid") + " \xB7 " + cost,
        () => m.walk(job),
        "wide hot"
      );
      walk.id = "confirmJob";
      copy(
        host,
        "Tap once. Your character walks over and pays automatically." + (seconds ? " Work takes " + seconds + " seconds." : "")
      );
    };
    if (table3) {
      copy(host, "Tap a dotted table spot to see the cost and build time.");
      button(host, "Show table positions", m.showTables, "wide hot");
    } else {
      if (hire)
        card(
          host,
          job.key === "cook" ? "Cook \xB7 Kitchen" : "Server \xB7 Dining",
          job.key === "cook" ? "Cooking only" : "Set duties in Team after hiring",
          cost,
          null,
          job.key === "cook" ? "kitchen" : "team",
          true
        );
      choose();
    }
  }
  function workList(m) {
    const { p, host } = m;
    for (const s of p.shops) {
      const task = cleanupJob(s);
      for (const w of works(s))
        card(host, venues[s.id].name, workLabel(w), "View site", () => m.visit(s.id), "build", true);
      if (task)
        button(host, task.starter ? task.name : "Help clear \xB7 \u221225s", () => m.walk(task), "wide hot");
    }
    copy(
      host,
      "You can leave the site. Work continues on other plots while you play. Leaving the game pauses all timers."
    );
    if (p.shops.length > 1) button(host, "Visit first restaurant", () => m.visit(0));
    button(host, "Back to game", m.close);
  }
  function roleLesson(m) {
    const { s, host, sh } = m;
    const worker = sh.workers[0];
    const stock2 = s.lesson === "stock";
    element(host, "small", "", stock2 ? "1 / 2   \xB7   Assign a duty" : "2 / 2   \xB7   Change a duty");
    element(host, "h2", "", worker.name + " \xB7 Server");
    copy(
      host,
      stock2 ? "Tap Stock. Your server will move food from the kitchen to the counter." : "Now tap Service. Your server will deliver food and clear tables. You will stock the counter."
    );
    const tabs = element(host, "div", "tabs", "");
    for (const role of ["Service", "Stock", "Clean", "Break"]) {
      const active = role === (stock2 ? "Stock" : "Service");
      const el = button(
        tabs,
        role,
        () => m.role(role),
        active ? "hot" : s.role === role ? "selected" : ""
      );
      el.disabled = !active;
    }
    const status = copy(host, "");
    m.live(() => {
      status.textContent = "Current duty \xB7 " + s.role + "  /  " + worker.task;
    });
    button(host, "Skip lesson", m.skip);
  }

  // src/ui/guide.js
  function checklist2(m, s) {
    var _a;
    const { host } = m, job = openingStep(s);
    bar(host, venues[s.id].name + " \xB7 Opening", s.step, openingPlan(s).length);
    const { label, tab: tab2 } = nextLesson(s);
    if (((_a = s.work) == null ? void 0 : _a.job.key) === "land" && s.id === 0 && s.soloOpening) {
      copy(
        host,
        "Your first cleanup is free. Tap Finish free on the plot or at the bottom. After that, build the counter."
      );
      button(host, "Back to the plot", m.close, "wide hot");
    } else if (s.work) button(host, "View work in progress", () => m.go("works"), "wide hot");
    else {
      copy(
        host,
        job.key === "table" ? "Tap a dotted rectangle to choose a table spot." : "Open " + label + " and choose " + job.name.toLowerCase() + ". Your character walks over and pays automatically."
      );
      if (job.key === "table") button(host, "Show table positions", m.showTables, "wide hot");
      else button(host, "Open " + label, () => m.go(tab2, s.id), "wide hot");
    }
    for (let i = 0; i < openingPlan(s).length; i++) {
      const item = openingStep(s, i), done2 = i < s.step, active = i === s.step;
      const row3 = element(host, "div", "milestone" + (active ? " now" : ""), "");
      element(row3, "b", "", done2 ? "\u2713" : i + 1);
      element(row3, "span", "", item.title);
      element(row3, "strong", "", done2 ? "Done" : active ? "Next" : "");
    }
    copy(
      host,
      job.help + (s.soloOpening ? " Guests arrive after you hire the cook." : " Guests arrive after you hire a server.")
    );
  }
  function help(m) {
    var _a;
    const { host, sim, p } = m, site3 = plotInProgress(p);
    if (sim.selected && sim.selected.step === void 0) {
      const job = sim.selected;
      card(host, job.title, job.help, "Walk", () => m.walk(job), "build", true);
      button(host, "Pause this project", m.stop);
      copy(host, "Select it again in Build or HR & skills to finish paying.");
    }
    if (site3) checklist2(m, site3);
    if (learningService(m.s)) {
      element(host, "small", "", "Your first three orders");
      element(host, "h2", "", m.s.selfServed + " of 3 served");
      copy(
        host,
        "Your guests will wait while you learn. Tap the gold action at the bottom to walk to each stop."
      );
      copy(
        host,
        "Stove \u2192 billing counter \u2192 guest \u2192 Collect \u2192 sink. After three meals, hire Mina in HR & skills."
      );
      button(host, "Return to my shift", m.close, "wide hot");
    }
    if (learningService(m.s) || (site3 == null ? void 0 : site3.soloOpening) && !site3.id) {
      copy(
        host,
        "To move yourself, tap the floor or drag. Pinch to zoom. Twist two fingers or press Q and E to orbit. Press R to reset the angle. Tap the current task to get back on track."
      );
      return;
    }
    if ((_a = m.s) == null ? void 0 : _a.lesson) button(host, "Practise assigning duties", () => m.go("team", m.s.id), "wide hot");
    if (!p.shops.length) {
      copy(
        host,
        "Buy land for \u20B9350. Spend \u20B955 on a counter with stove and sink, \u20B950 on a table and \u20B945 on a cook. Serve three guests to earn your first helper."
      );
      button(host, "View first plot", () => m.go("expand"), "wide hot");
    }
    element(host, "small", "", "What do I do next?");
    copy(
      host,
      "Tap the bottom task to act on it. A gold outline marks the button to use. Tap Finish free to clear the first plot. Later plots have \u221225s cleanup tasks. The clock sits over the work."
    );
    copy(
      host,
      "Tap a dotted table spot for the table price and time. Tap a built table to inspect it or upgrade it. In Land view, tap your restaurant for its details."
    );
    element(host, "small", "", "Movement");
    copy(
      host,
      "Tap a destination or drag to steer. Pinch to zoom. Land shows the whole property. From any other view, tap the gold Back to player button, or drag it to return and walk straight away. On a keyboard, use WASD or the arrow keys. After a hire or build, the camera shows what changed and returns automatically. Tap the check mark to return sooner."
    );
    element(host, "small", "", "Your first shift");
    copy(
      host,
      "Tap the arrows or the bottom task. Take food from the stove to the counter. When a guest sits down, pick up the plated order at the counter. Deliver it to the table, tap Collect, then return used plates to the sink."
    );
    copy(
      host,
      "Rupees \u20B9 here are game money. No real money is used. Tap Collect to move sales from every restaurant into your wallet. Choose a dotted spot for another table and stand there to pay. A new stove needs its own cook."
    );
    element(host, "small", "", "Growing the team");
    copy(
      host,
      "Serve three guests yourself at each new restaurant. Use HR & skills to hire a server from your earnings. Choose Service in Team and keep the counter stocked. Choose Stock to move food, Service to wait tables and clear dishes, Clean to clear dishes and mop spills, or Break to stop taking jobs. After five orders, open the free Manager gift and hire a manager in HR & skills to assign work automatically. After nine orders, hire an HR officer to train and expand the team. Hire separately at each site."
    );
    copy(
      host,
      "Open Expand for your checklist. Meet the local goals and appoint a CEO to send new sales to your wallet. In City operations, build sites and choose district CEOs to earn shared income. After three caf\xE9 handoffs build West Port. Import spices, then export preserves from the market to unlock new projects."
    );
    element(host, "small", "", "Growing profits");
    copy(
      host,
      "New restaurants earn less per dish. Serving orders builds reputation. Tap the multiplier over a VIP to serve them first. Tap again to restore the regular queue. Team also has this switch. Deliver a meal yourself for a 12% tip. Each extra table costs more. Team, land and equipment prices rise as you progress."
    );
    element(host, "small", "", "Tables and facilities");
    copy(
      host,
      "Tap a table to add a seat, up to four. Diners move out during work. Raise the caf\xE9 level for premium refits. Build \u2192 Interior adds walls, corner booths and a paid washroom. Walk to a spill to mop it."
    );
    copy(
      host,
      "Upgrade two tables and hire HR to recruit promoters. Start another 90-second flyer campaign from Team."
    );
    element(host, "small", "", "Beach & lodging");
    copy(
      host,
      "Raise each caf\xE9 to level 3 with a cook and a server. In Expand, lease the beach and add outdoor seating. Buy the poolside lot before building the pool. Day lasts four minutes and night two. Nights bring more guests. Pause lets you skip ahead. Each meal uses one portion of stock. Buy more in Build, under Stock, or let a manager reorder. Timers stop when you leave the game."
    );
    button(host, "Back to game", m.close);
  }

  // src/ui/gifts.js
  function giftCards(m) {
    const { p, s, host } = m;
    element(host, "small", "", "Crew cards \xB7 free gifts");
    for (const [key2, at, name, detail2] of rewards) {
      const owned = ownsCard(p, key2), earned = p.orders >= at;
      if (!owned && !earned) {
        copy(host, name + " gift in " + (at - p.orders) + " orders");
        break;
      }
      const card2 = element(host, "div", "crew-card " + key2, "");
      element(
        card2,
        "b",
        "",
        owned ? key2 === "manager" ? venues[s.id].manager + " \xB7 Manager" : name : name + " gift"
      );
      copy(card2, detail2);
      if (!owned) {
        button(
          card2,
          "Open gift \xB7 " + name,
          () => {
            if (!openGift(p, key2)) return;
            applaud();
            m.go("hr", s.id);
          },
          "hot wide"
        ).id = "gift-" + key2;
      } else element(card2, "small", "", key2 === "manager" ? "Recruitment open" : "Active");
    }
  }

  // src/ui/stock.js
  function stockPanel(m) {
    const { host, p, s, free } = m;
    if (!stocking(p, s)) {
      copy(host, "Your first ingredients are free. Stock purchases start after " + stockFrom + " orders.");
      return;
    }
    const have = food(s), room = larder(s) - have;
    bar(host, "Ingredients", have, larder(s));
    copy(
      host,
      have ? "Every meal uses one portion. Nights sell more, so fill up before dark." : "The pantry is empty. Cooks are buying at the market and work at half speed."
    );
    const offer = (title2, detail2, n, id) => {
      const price = packPrice(p, s, n), ready = n > 0 && (free || p.cash >= price);
      const el = card(
        host,
        title2,
        detail2,
        n > 0 ? free ? "Free" : money(price) : "Full",
        () => {
          const got = buyStock(p, s, n, free);
          if (!got) return notify(p.till ? "Collect the till first" : "Serve more guests first");
          notify(got + " portions delivered");
          m.go("build", s.id, "Stock");
        },
        "stock",
        ready
      );
      el.id = id;
      if (n < 1) el.disabled = true;
    };
    offer("Small order", packs[0] + " portions", Math.min(packs[0], room), "stockSmall");
    if (room > packs[0])
      offer(
        room > packs[1] ? "Bulk order" : "Fill the pantry",
        Math.min(packs[1], room) + " portions" + (room >= packs[1] ? " \xB7 10% cheaper" : ""),
        Math.min(packs[1], room),
        "stockBulk"
      );
    if (canReorder(s))
      button(
        host,
        "Automatic reorder \xB7 " + (reorders(s) ? "On" : "Off"),
        () => {
          s.reorder = !reorders(s);
          m.go("build", s.id, "Stock");
        },
        reorders(s) ? "wide hot" : "wide"
      ).id = "reorder";
    else copy(host, "Hire a manager to reorder ingredients automatically.");
    const cost = topUpCost(p);
    if (p.shops.filter((x) => stocking(p, x)).length > 1 && cost) {
      const all = button(
        host,
        "Fill every caf\xE9 \xB7 " + (free ? "Free" : money(cost)),
        () => {
          const got = topUp(p, free);
          if (got) notify(got + " portions delivered to your caf\xE9s");
          m.go("build", s.id, "Stock");
        },
        "wide"
      );
      all.id = "stockAll";
      all.disabled = !free && p.cash < cost;
    }
    if (s.stockSpend) element(host, "small", "", "Spent here so far \xB7 " + money(s.stockSpend));
  }

  // src/ui/business.js
  function purchase(m, key2, index) {
    const { p, s, host, free } = m, r = rank(s, key2, index);
    const q = quote(p, s, key2, index);
    const job = project(p, s, key2, index), due = job ? balanceDue(s, job) : q.cost;
    const ready = !q.lock && (free || p.cash >= due);
    const price = q.lock || (free ? "Free" : (job ? "Walk \xB7 " : "") + money(due));
    const label = names(
      key2,
      r,
      index,
      (job == null ? void 0 : job.refit) || ["counter", "kitchen", "style", "wash", "delivery"].includes(key2) && r >= 3
    ) || (["cook", "manager", "hr"].includes(key2) ? "Hire " + q.label.toLowerCase() : key2 === "skill" ? q.label : (key2 === "table" ? "Table " + (index + 1) : q.label) + " \xB7 " + (key2 === "hire" ? workerCount(p, s) + " on shift" : r ? "Rank " + r : "New"));
    let detail2 = key2 === "skill" ? "Skill " + (p.skill + 1) + " improves movement, sales and cooking across the property." : fixtureInfo[key2][1];
    const model2 = materialName(venues[s.id], key2, Math.min(3, r + 1));
    if (model2 && key2 !== "cook") detail2 = (r === 3 ? "Installed \xB7 " : "Next \xB7 ") + model2 + "<br>" + detail2;
    if (job == null ? void 0 : job.refit)
      detail2 = "Premium refit " + (1 + refinements(s, key2, index)) + " \xB7 +3% base earnings. The footprint stays the same.";
    if (key2 === "restroom") detail2 = "Guests pay " + money(fee(s)) + " at the exit washroom.";
    if (job && !free && secondsFor(job, level2(p), s))
      detail2 += " \xB7 " + durationText(secondsFor(job, level2(p), s));
    const needs = q.lock ? upgradeNeeds(p, s, key2, index) : null, locked2 = !!needs && isOpen(s);
    if (locked2) detail2 += '<br><strong class="needs-note">Needs \xB7 ' + q.lock + "</strong>";
    const e = card(
      host,
      label,
      detail2,
      locked2 ? "Locked \xB7 " + missing(needs) + " left" : price,
      locked2 ? () => m.go("item", s.id, null, { key: key2, index }) : () => m.pay(key2, index),
      { kitchen: "kitchen", table: "table", training: "hr", hire: "team", skill: "hr", counter: "cash" }[key2] || "build",
      ready
    );
    if (q.lock && !locked2) e.disabled = true;
    if (locked2) e.className += " locked";
  }
  function venuesPicker(m) {
    picker(m.host, venues.slice(0, m.p.shops.length), m.s.id, (id) => m.select(id));
  }
  function upgrades2(m) {
    const { host, s, p, tab: tab2, seat: seat3 } = m;
    venuesPicker(m);
    element(host, "small", "", "Caf\xE9 level " + cafeLevel(s) + " \xB7 " + s.orders + " orders");
    copy(
      host,
      "Earn a level every 18 orders. Three tables, a second cook and an interior upgrade also earn one level each."
    );
    const pages = element(host, "div", "tabs", "");
    for (const name of ["Dining", "Kitchen", "Interior", "Stock"])
      button(pages, name, () => m.page(name), name === tab2 ? "selected" : "");
    if (tab2 === "Stock") stockPanel(m);
    else if (tab2 === "Dining") {
      const design = plan(venues[s.id]);
      element(host, "small", "", design.name);
      const grid = element(host, "div", "grid layout", "");
      design.tables.forEach(([x, z], i) => {
        const r = s.tables[i];
        const el = button(
          grid,
          icon(r ? "table" : "plus") + (r ? "Table " + (i + 1) : "Add"),
          () => m.choose(i),
          r ? "built" : ""
        );
        el.setAttribute("aria-label", "Table " + (i + 1));
        el.style.left = 50 + 5.83 * x + "%";
        el.style.top = 16 + (z - 2.1) * 9.9 + "%";
      });
      button(host, "View tables on the floor", m.showTables, "wide hot");
      copy(host, "These positions keep the dining aisles clear. Upgraded tables earn more per meal.");
    } else if (tab2 === "Kitchen") {
      const grid = element(host, "div", "grid layout", "");
      for (const key2 of ["kitchen", "counter"])
        plan(venues[s.id])[key2].forEach(([x, z], n) => {
          const el = button(
            grid,
            icon(n < s[key2] ? key2 === "kitchen" ? "kitchen" : "cash" : "plus") + (key2 === "kitchen" ? "Stove " : "Bill ") + (n + 1),
            () => m.pay(key2),
            n < s[key2] ? "built" : n === s[key2] ? "selected" : ""
          );
          el.disabled = n !== s[key2];
          el.style.left = 50 + 6.25 * x + "%";
          el.style.top = 20 + (z + 6.95) * 12.3 + "%";
        });
      copy(
        host,
        "Kitchen level " + s.kitchen + " \xB7 " + s.cooks + " cooks \xB7 " + s.ready + " ready. " + (s.refill > 0 ? "Next batch in " + Math.ceil(s.refill) + "s" : servingsLeft(s) + " of " + batchSize(s) + " portions left in this batch.") + " Each staffed stove adds capacity. Every meal uses one portion from the Stock tab."
      );
      purchase(m, "kitchen");
      if (s.kitchen > s.cooks) purchase(m, "cook");
      purchase(m, "counter");
      if (dispatchOpen(p, s)) purchase(m, "delivery");
      button(host, "Watch the kitchen", () => m.watch("kitchen"));
    } else {
      purchase(m, "style");
      purchase(m, "wash");
      if (!s.restroom) purchase(m, "restroom");
      else copy(host, "Washroom \xB7 " + (s.wcVisits || 0) + " visits \xB7 " + money(fee(s)) + " per visit");
      if (s.spill)
        button(
          host,
          "Walk over and mop",
          () => m.route({ x: venues[s.id].x + s.spill.x, z: venues[s.id].z + s.spill.z })
        );
      card(
        host,
        "Guest spend",
        venues[s.id].dish + " before table bonuses",
        money(orderValue(p, s)),
        null,
        "cash"
      );
    }
    const actions = element(host, "div", "row", "");
    button(actions, "Inspect restaurant", () => m.watch("room"));
    button(actions, "Walk here", () => m.visit(s.id));
  }
  function team(m) {
    const { p, s, host, sh } = m;
    venuesPicker(m);
    if (level2(p) >= 4)
      button(
        host,
        s.vipFirst ? "VIP priority \xB7 On" : "VIP priority \xB7 Off",
        () => {
          s.vipFirst = !s.vipFirst;
          m.go("team", s.id);
        },
        s.vipFirst ? "wide hot" : "wide"
      ).id = "vipPriority";
    if (s.marketing) {
      const campaign = button(
        host,
        "",
        () => {
          if (advertise(p, s, m.free)) m.close();
        },
        "wide hot"
      );
      campaign.id = "promote";
      m.live(() => {
        campaign.textContent = s.campaign > 0 ? "Flyers outside \xB7 " + durationText(s.campaign) : "Advertise for 90s \xB7 " + (m.free ? "Free" : money(campaignPrice(s)));
        campaign.disabled = s.campaign > 0 || !m.free && p.cash < campaignPrice(s);
      });
      copy(host, "Promoters attract more guests. As your wallet grows, walk-in demand slows gradually.");
    }
    if (s.server === false) {
      copy(
        host,
        "You are serving this shift. Stock the counter, bring meals to guests and return plates to the sink."
      );
      button(host, "Hire a server", () => m.go("hr"), "wide hot");
    } else if (hasLead(p, s)) {
      card(
        host,
        venues[s.id].manager + " \xB7 Manager",
        "Assigns service, stocking, dish returns and delivery as demand changes.",
        "Auto",
        () => m.watch("office"),
        "team"
      );
      const detail2 = element(host, "p", "", "");
      m.live(() => detail2.textContent = "Latest assignment \xB7 " + sh.lastOrder);
      if (keeps(s)) {
        button(
          host,
          "Automatic upgrades \xB7 " + (upkeepOn(s) ? "On" : "Off"),
          () => {
            s.upkeep = !upkeepOn(s);
            m.go("team", s.id);
          },
          upkeepOn(s) ? "wide hot" : "wide"
        ).id = "upkeep";
        copy(
          host,
          "Your manager adds and improves tables, counters, stoves and the sink, and hires cooks. One job never uses more than a quarter of your money. Interiors, refits and land stay your choice." + (s.keeperSpend ? " Spent so far \xB7 " + money(s.keeperSpend) + "." : "")
        );
      } else bar(host, "Automatic upgrades start at caf\xE9 level " + keeperLevel, cafeLevel(s), keeperLevel);
    } else {
      copy(
        host,
        "Choose a duty for your server. Service delivers meals and clears tables. Stock moves meals to the counter. Clean returns plates. Break pauses new tasks."
      );
      const tasks = element(host, "div", "tabs", "");
      for (const role of ["Service", "Stock", "Clean", "Break"])
        button(tasks, role, () => m.role(role), s.role === role ? "selected" : "");
    }
    card(
      host,
      "Kitchen",
      s.cooks + " of " + s.kitchen + " stoves staffed",
      "Watch",
      () => m.watch("kitchen"),
      "kitchen"
    );
    for (const w of sh.workers) {
      const el = card(host, w.name, "", "Follow", () => m.watch(w), "team");
      const label = el.querySelector("p");
      m.live(() => {
        label.textContent = w.task + " \xB7 " + w.completed + (w.completed === 1 ? " job" : " jobs");
      });
    }
    button(host, icon("hr") + "Recruit & train", () => m.go("hr"));
  }
  function hr(m) {
    const { p, s, host } = m;
    venuesPicker(m);
    copy(host, "Walk to the hiring grid and stand still to recruit one person at a time.");
    if (s.server === false) {
      const q = quote(p, s, "server"), job = project(p, s, "server");
      const amount = job ? balanceDue(s, job) : q.cost;
      const ready = job && (m.free || p.cash >= amount);
      bar(host, "Orders you served here", Math.min(s.selfServed, helperOrders), helperOrders);
      copy(
        host,
        "Hire " + crew[s.id * 5] + " to serve and clear tables. You will still stock the counter."
      );
      const hire = button(
        host,
        "Hire server \xB7 " + (m.free ? "Free" : money(amount)),
        () => m.pay("server"),
        "wide hot"
      );
      hire.id = "hireServer";
      hire.disabled = !ready;
      if (!ready) copy(host, q.lock || "Earn or collect " + money(amount - p.cash) + " more.");
      if (p.till) button(host, "Collect " + money(p.till), m.collect);
      button(host, "Return to service", m.close);
      return;
    }
    if (s.cooks < s.kitchen) purchase(m, "cook");
    giftCards(m);
    if (!hasLead(p, s)) purchase(m, "manager");
    if (!hasHR(p, s)) purchase(m, "hr");
    else {
      card(
        host,
        "HR office \xB7 " + venues[s.id].name,
        "Hiring and training for " + venues[s.id].manager + "\u2019s team.",
        workerCount(p, s) + " staff",
        () => m.watch("office"),
        "team"
      );
    }
    element(host, "small", "", "Company skill " + p.skill + " of " + skillCourses.length);
    if (p.skill < skillCourses.length) purchase(m, "skill");
    else copy(host, "All courses completed");
    purchase(m, "hire");
    purchase(m, "training");
    if (!s.marketing) purchase(m, "marketing");
    else button(host, "Manage promoters", () => m.go("team", s.id));
    if (hasHR(p, s))
      copy(
        host,
        "HR places new hires with the local manager. A training rank adds walking speed. Ranks 2 and 4 also raise carrying capacity."
      );
  }
  function expansion(m, index) {
    const { p, host } = m;
    const v = venues[index ?? p.shops.length];
    const places2 = () => {
      button(host, "Beach & lodging", () => m.go("shore", 0), "wide hot");
      if (p.shops.length) {
        button(host, "City operations \xB7 CEOs & trade", () => m.go("city"), "wide hot").id = "cityDesk";
        button(host, "View city", () => m.watch({ ...office, site: -1, view: "city" })).id = "cityPreview";
      }
    };
    if (!v) {
      places2();
      copy(host, "Grow each caf\xE9 to level 3 and hire a server to open the beach.");
      button(host, "View property", m.land, "hot wide");
      return;
    }
    const price = landPrice(p, v), lv = level2(p), lock = gate(p, v.id);
    element(host, "small", "", "Plot 0" + (v.id + 1) + (lock ? " \xB7 Locked" : " \xB7 For sale"));
    element(host, "h2", "", v.id ? "Discover a new restaurant" : "Your first plot");
    if (v.id)
      copy(
        host,
        lock ? "Complete this list to unlock the land." : "Everything is done. You can buy this land now."
      );
    const b = button(
      host,
      lock ? icon("lock") + "Land locked" : "Buy land \xB7 " + (m.free ? "Free" : money(price.land)),
      () => m.pay("land", v.id),
      "hot wide"
    );
    b.disabled = !!lock;
    if (lock) b.className = "wide locked";
    if (v.id) checklist(m, landNeeds(p, v.id), price.land);
    if (lock && v.id === p.shops.length && !p.shops[v.id - 1].ceo)
      button(
        host,
        "Review CEO handoff",
        () => m.go("city", void 0, void 0, v.id - 1),
        "wide hot"
      ).id = "reviewCEO";
    element(host, "small", "", "What it costs");
    card(
      host,
      "Land purchase",
      m.free ? "Clearing skipped" : "Clearing takes " + durationText(secondsFor({ key: "land", id: p.shops.length }, lv)),
      money(price.land),
      null,
      "plot"
    );
    card(
      host,
      "Opening budget",
      "One counter with stove and sink, one table and a cook. Serve three orders to unlock a server.",
      money(price.open),
      null,
      "open"
    );
    button(host, "Show this plot", () => m.watch({ x: v.x, z: v.z, view: "restaurant" }));
    element(host, "small", "", "Other places");
    places2();
  }
  function report(m) {
    const { p, host } = m, lv = level2(p);
    element(host, "div", "line", "<span>Lifetime sales</span><b>" + money(p.sales) + "</b>");
    copy(
      host,
      p.shops.filter(isOpen).length + " open \xB7 " + p.orders + " orders \xB7 Skill " + p.skill + " \xB7 " + p.shops.reduce((a, s) => a + workerCount(p, s), 0) + " floor staff"
    );
    if (p.orders >= 3) button(host, "City operations \xB7 CEOs & trade", () => m.go("city"));
    if (lv < 30) bar(host, "Next milestone", p.orders, levelOrders[lv]);
    for (const s of p.shops) {
      const sh = m.sim.shifts[s.id];
      card(
        host,
        venues[s.id].name,
        "Reputation " + reputation(s) + "/5 \xB7 " + money(orderValue(p, s)) + " per meal \xB7 " + (s.vipOrders || 0) + " VIPs \xB7 " + sh.guests.filter((g2) => g2.stage === "queue").length + " in line \xB7 " + s.orders + " orders \xB7 " + sh.guests.filter((g2) => g2.stage === "wait").length + " waiting" + (dispatchOpen(p, s) ? " \xB7 " + s.deliveries + " deliveries" : ""),
        money(s.sales),
        () => m.visit(s.id),
        "open"
      );
    }
    button(host, "Next plot", () => m.go("expand"), "wide hot");
  }

  // src/ui/menus.js
  var live = [];
  var tab = "Dining";
  var seat2 = 0;
  var restore = null;
  var titles = {
    goals: "Goals",
    share: "Share a picture",
    map: "City map",
    city: "City operations",
    shore: "Beach & lodging",
    item: "Site details",
    works: "Work in progress",
    help: "Player guide",
    build: "Restaurant design",
    team: "On shift",
    hr: "People & skills",
    expand: "Expand",
    progress: "Business report",
    pause: "Paused",
    sound: "Sound levels",
    dev: "Developer tests",
    bench: "Speed test result",
    erase: "Erase progress?"
  };
  var updatePanel = () => live.forEach((fn) => fn());
  function close() {
    live = [];
    runtime.paused = false;
    $("#veil").hidden = true;
    interfaceState.keys = {};
    interfaceState.stick = [0, 0];
    $("#joystick").hidden = true;
    store(runtime);
  }
  function follow2() {
    const { player, grid } = runtime.sim, w = interfaceState.walker;
    if (w && (interfaceState.mode === "walk" || interfaceState.away) && grid) {
      const at = grid.closest({ x: Math.max(-37, Math.min(37, w.x)), z: Math.min(40, w.z) });
      Object.assign(player, { x: at.x, z: at.z, angle: w.angle, path: null });
    }
    interfaceState.away = false;
    interfaceState.mode = "follow";
    interfaceState.tracked = null;
    interfaceState.zoom = 1;
  }
  function overview() {
    interfaceState.mode = "land";
    interfaceState.pan = { x: 0, z: 16 };
    interfaceState.wideZoom = 1;
  }
  function target(pt, mode2 = "inspect") {
    interfaceState.mode = mode2;
    interfaceState.tracked = pt;
    interfaceState.zoom = 1;
  }
  function visit(id) {
    close();
    follow2();
    interfaceState.focus = id;
    if (clearing(runtime.sim.p.shops[id])) {
      target(venues[id], "survey");
      return;
    }
    routeTo(runtime.sim, spot(venues[id], -2.5, -0.34));
  }
  function stroll(from) {
    if (!strollOpen(runtime.sim.p)) return menu("goals");
    close();
    runtime.sim.goal = null;
    const at = interfaceState.away ? interfaceState.walker : runtime.sim.player;
    interfaceState.walker = beginStroll(runtime.sim, (from == null ? void 0 : from.z) ? from : { x: at.x, z: at.z, angle: at.angle });
    interfaceState.away = true;
    interfaceState.mode = "walk";
    interfaceState.tracked = null;
    interfaceState.zoom = 1;
    notify("Left thumb walks \xB7 Right thumb looks");
  }
  function findPlayer() {
    if (interfaceState.away && interfaceState.mode !== "walk") stroll();
    else follow2();
  }
  function replace(p) {
    interfaceState.away = false;
    interfaceState.walker = null;
    runtime.restart(p);
    interfaceState.focus = 0;
    follow2();
  }
  function speedTest(host, name = "City speed test", level4) {
    return button(
      host,
      name,
      () => {
        $("#veil").hidden = true;
        runTest(level4, () => menu(result ? "bench" : "dev"));
      },
      "wide"
    );
  }
  function developer(host) {
    if (!runtime.sandbox) {
      copy(
        host,
        "Try any level, spend freely and run every restaurant. Tests use a temporary copy and leave your original progress intact."
      );
      button(
        host,
        "Start test mode",
        () => {
          store(runtime);
          restore = runtime.progress;
          runtime.unlimited = runtime.sandbox = true;
          replace(JSON.parse(JSON.stringify(restore)));
          menu("dev");
        },
        "wide hot"
      );
      speedTest(host).id = "speedTest";
      return;
    }
    button(
      host,
      "Master key \xB7 Unlock resort",
      () => {
        const estate = sample(30, true);
        estate.shops.forEach((s) => {
          s.tables.fill(4);
          s.orders = Math.max(140, s.orders);
          s.marketing = 1;
          s.campaign = 90;
          s.restroom = 1;
        });
        Object.assign(estate.shops[0], Object.fromEntries(coastKeys.map((k) => [k, 1])));
        estate.cards = ["manager", "host", "chef"];
        estate.night = !!runtime.progress.night;
        replace(estate);
        close();
        target({ x: 6, z: -23 }, "shore");
      },
      "wide hot"
    ).id = "unlockCoast";
    button(
      host,
      "Explore full city",
      () => {
        const p = sample(30, true);
        for (const s of p.shops) {
          s.orders = Math.max(140, s.orders);
          s.ceo = 1 + s.id % 2;
        }
        Object.assign(p.city, {
          built: 6,
          places: Object.fromEntries(placeKeys.map((k) => [k, 1])),
          leads: [1, 2, 1, 2, 1, 2],
          crates: 16,
          spices: 8,
          imports: 4,
          exports: 6
        });
        replace(p);
        close();
        target({ ...cityCentre(-1), site: -1 }, "city");
      },
      "wide hot"
    ).id = "unlockCity";
    button(host, "Test beach construction", () => {
      const estate = sample(30, true);
      estate.shops.forEach((s) => {
        s.orders = Math.max(100, s.orders);
      });
      replace(estate);
      menu("shore", 0);
    });
    button(host, "Free purchases \xB7 " + (runtime.unlimited ? "On" : "Off"), () => {
      runtime.unlimited = !runtime.unlimited;
      menu("dev");
    });
    button(host, "Add \u20B9100,000", () => {
      runtime.progress.cash += 1e5;
      menu("dev");
    });
    const select = element(host, "select", "wide", "");
    select.setAttribute("aria-label", "Test level");
    for (let n = 1; n <= 30; n++)
      select.add(new Option("Level " + n, n, false, n === level2(runtime.progress)));
    button(host, "Load selected level", () => {
      replace(sample(+select.value));
      close();
    });
    button(
      host,
      "Full team and property",
      () => {
        replace(sample(30, true));
        close();
        overview();
      },
      "wide hot"
    );
    button(host, "Start on vacant land", () => {
      replace(fresh());
      runtime.unlimited = false;
      close();
    });
    button(host, "Test courier pickup", () => {
      replace(sample(9));
      runtime.sim.shifts[0].courier.time = 0.05;
      close();
      target(spot(venues[0], 8, -6));
    });
    speedTest(host).id = "speedTest";
    button(host, "Return to normal save", () => {
      runtime.sandbox = runtime.unlimited = false;
      replace(restore);
      restore = null;
      close();
    });
  }
  function walkToJob(job) {
    const sim = runtime.sim;
    const valid = job.key === "clean" ? cleanupJob(sim.p.shops[job.id]) : project(sim.p, sim.p.shops[job.id], job.key, job.index);
    if ((valid == null ? void 0 : valid.token) !== job.token) return;
    interfaceState.focus = job.id;
    close();
    if (job.key === "clean") target(venues[job.id], "survey");
    else if (interfaceState.mode !== "follow") follow2();
    walkToGrid(sim, valid);
  }
  function startPlot(id) {
    const sim = runtime.sim;
    sim.selected = null;
    refresh(sim);
    close();
    follow2();
    interfaceState.focus = id;
    if (clearing(sim.p.shops[id])) target(venues[id], "survey");
    else if (id) routeTo(sim, spot(venues[id], -2.5, -0.8));
    notify(venues[id].name + " \xB7 Land purchased");
  }
  function firstPurchase() {
    const p = runtime.progress;
    if (!p.shops.length && buy(p, null, "land", 0, runtime.unlimited, runtime.sim.now)) startPlot(0);
  }
  function menu(id, focus, section, item) {
    if (focus !== void 0) interfaceState.focus = focus;
    if (section) {
      tab = section;
      seat2 = 0;
    }
    interfaceState.keys = {};
    interfaceState.stick = [0, 0];
    $("#joystick").hidden = true;
    const sim = runtime.sim, p = sim.p, s = p.shops[interfaceState.focus] || p.shops[0], sh = sim.shifts[(s == null ? void 0 : s.id) ?? 0], v = (sh == null ? void 0 : sh.v) ?? venues[0];
    if (id === "shore" && !p.shops.length) id = "expand";
    if (id === "expand" && plotInProgress(p) && item === void 0) id = "help";
    if (s && !isOpen(s) && s.work && ["build", "team", "hr"].includes(id)) id = "works";
    const opening2 = s && !isOpen(s) && ["build", "hr", "team"].includes(id);
    const training = (s == null ? void 0 : s.lesson) && !hasLead(p, s) && id === "team";
    if (!s && !["help", "pause", "sound", "dev", "bench", "erase", "expand"].includes(id)) id = "expand";
    const host = $("#content");
    live = [];
    host.replaceChildren();
    $(".panel").scrollTop = 0;
    text("heading", titles[id]);
    text(
      "subtitle",
      (runtime.sandbox ? "Test \xB7 " : "") + v.name + "  /  " + (runtime.unlimited ? "Free" : money(p.cash))
    );
    runtime.paused = opening2 || id !== "team";
    $("#veil").hidden = false;
    $("#veil").className = runtime.paused ? "" : "live";
    $("#veil").classList.toggle("learning", p.orders < 9 && !interfaceState.focus);
    function pay(key2, i) {
      var _a;
      const q = quote(p, s, key2, i);
      if (q.lock) {
        notify(q.lock);
        return;
      }
      if (gridKeys.includes(key2)) {
        const job = project(p, s, key2, i);
        if (job && !runtime.unlimited && !hasLead(p, s) && p.cash < job.cost - (((_a = s.payments) == null ? void 0 : _a[job.token]) || 0)) {
          notify(p.till ? "Collect the till first" : "Serve more guests first");
          return;
        }
        if (job) walkToJob(job);
        return;
      }
      if (!buy(p, s, key2, i, runtime.unlimited, sim.now)) {
        notify("Need " + money(q.cost - p.cash) + " more" + (p.till ? " \xB7 Collect the till" : ""));
        return;
      }
      if (key2 === "land") return startPlot(i);
      refresh(sim);
      store(runtime);
      menu(id, focus, section, item);
      notify(q.label + " upgraded");
    }
    const tools = {
      walk: walkToJob,
      route: (pt) => {
        close();
        follow2();
        routeTo(sim, pt);
      },
      showTables: () => {
        close();
        interfaceState.focus = s.id;
        target(spot(v, 0, 5), "dining");
      },
      stroll,
      collect: () => {
        collect(sim);
        close();
      },
      close,
      stop: () => {
        sim.selected = null;
        sim.goal = null;
        close();
      },
      host,
      s,
      p,
      sim,
      sh,
      tab,
      seat: seat2,
      pay,
      free: runtime.unlimited,
      live: (fn) => live.push(fn),
      go: (key2, focus2, section2, item2) => menu(key2, focus2, section2, item2),
      page: (name) => {
        tab = name;
        menu(id);
      },
      choose: (i) => menu("item", s.id, null, { key: "table", index: i }),
      select: (i) => menu(id, i),
      land: () => {
        close();
        overview();
      },
      visit,
      skip: () => {
        delete s.lesson;
        s.role = "Service";
        close();
      },
      role: (r) => {
        if (!hasLead(p, s)) s.role = r;
        if (training) {
          if (r === "Stock") s.lesson = "service";
          if (r === "Service") {
            delete s.lesson;
            close();
            notify("Service assigned \xB7 Stock the counter");
            return;
          }
          store(runtime);
        }
        menu("team");
      },
      beachWalk: () => {
        close();
        follow2();
        routeTo(runtime.sim, { x: 0, z: -13.6 });
      },
      watch: (what) => {
        close();
        if (what === "beach") target({ x: 6, z: -23 }, "shore");
        else if (what === "room") target(spot(v, 0, 0), "restaurant");
        else if (what === "plot") target(spot(venues[p.shops.length], 0, 0), "restaurant");
        else if (what === "office") target(spot(v, -8, -6.46));
        else if (what === "kitchen") target(firstAt(v, "kitchen"), "kitchen");
        else if (what == null ? void 0 : what.view) target(what, what.view);
        else target(what, "worker");
      }
    };
    if (id === "city") operations(tools, item);
    else if (id === "goals") goalsPanel(tools);
    else if (id === "share") sharePanel(host);
    else if (id === "map") {
      const sheet2 = element(host, "canvas", "city-map", "");
      sheet2.setAttribute("role", "img");
      sheet2.setAttribute("aria-label", "Plan of your caf\xE9s and districts");
      cityMap(sheet2);
      copy(
        host,
        "The red arrow is you. Gold dots are places you have not visited today. Pale blocks are still for sale."
      );
      button(host, "Back to the street", close, "wide hot");
      if (interfaceState.mode === "walk") {
        element(host, "h3", "", "Take a rickshaw \xB7 Free");
        const rides = element(host, "div", "rides", "");
        for (const [id2, name] of rideList(p))
          button(rides, name, () => {
            close();
            ride2(id2);
          }).id = "ride-" + id2;
      }
    } else if (id === "shore") shorePanel(tools);
    else if (id === "item") itemPanel(tools, item);
    else if (opening2) lesson(tools, id);
    else if (training) roleLesson(tools);
    else if (typeof STORE_BUILD === "undefined" && id === "bench") {
      drawResult(host);
      copy(
        host,
        "Take a screenshot of this page and send it. Thirty frames a second in every view is a pass."
      );
      levels.forEach((l, i) => speedTest(host, "Run again \xB7 " + l.name + " graphics", i));
      button(host, "Done", close, "wide hot");
    } else if (id === "works") workList(tools);
    else if (id === "pause") {
      button(
        host,
        p.night ? "Skip to morning" : "Skip to night",
        () => {
          turnSky(p);
          close();
        },
        "wide hot"
      ).id = "nightMode";
      if (s && p.orders >= 3) button(host, "City operations", () => menu("city")).id = "openCity";
      if (s) button(host, "Beach & lodging", () => menu("shore", 0));
      if (s) button(host, "Share a picture", () => menu("share")).id = "openShare";
      card(
        host,
        "Sound",
        p.sound ? "On" : "Off",
        "Change",
        () => {
          p.sound = !p.sound;
          audioOn();
          menu("pause");
        },
        "next"
      );
      card(
        host,
        "Environment sound",
        p.sound ? volumes[soundLevel(p)] : "Sound is off",
        "Change",
        () => {
          if (p.sound) p.music = (soundLevel(p) + 2) % 3;
          else {
            p.sound = true;
            if (!soundLevel(p)) p.music = 2;
          }
          audioOn();
          menu("pause");
        },
        "next"
      ).id = "soundLevel";
      const speed = card(
        host,
        "Graphics",
        "",
        modes[p.graphics || 0],
        () => {
          p.graphics = ((p.graphics || 0) + 1) % modes.length;
          applyQuality();
          menu("pause");
        },
        "next"
      );
      speed.id = "graphics";
      speed.querySelector("p").textContent = (p.graphics ? "" : "Now " + quality().name + " \xB7 ") + rate() + " frames a second";
      button(host, "Sound levels", () => menu("sound")).id = "soundMix";
      button(host, "Player guide", () => menu("help"));
      if (typeof STORE_BUILD === "undefined")
        button(host, "Master key \xB7 Tester controls", () => menu("dev")).id = "masterKey";
      if (!runtime.sandbox) button(host, "Erase local progress", () => menu("erase"), "wide danger");
      copy(
        host,
        "Tawa Courtyard 0.28 \xB7 Local save. Original procedural models and audio. Three.js r160 \xA9 three.js authors, MIT. See THREE-LICENSE.txt."
      );
      button(host, "Resume", close, "wide hot");
    } else if (id === "sound") {
      copy(host, "Sounds also fade as you move away from the sea, the caf\xE9s and the roads.");
      for (const [key2, [name, about]] of Object.entries(sounds)) {
        const row3 = element(host, "label", "mix");
        element(row3, "b", "", name);
        element(row3, "small", "", about);
        const range = element(row3, "input", "");
        Object.assign(range, { type: "range", min: 0, max: 100, step: 5, value: soundMix(p, key2) * 100 });
        range.id = "mix-" + key2;
        range.setAttribute("aria-label", name);
        range.oninput = () => {
          (p.mix ??= {})[key2] = range.value / 100;
          $("#resetMix").disabled = false;
          audioOn();
        };
      }
      const reset = button(host, "Reset levels", () => {
        delete p.mix;
        menu("sound");
      });
      reset.id = "resetMix";
      reset.disabled = !p.mix;
      button(host, "Done", () => menu("pause"), "wide hot");
    } else if (id === "erase") {
      copy(host, "This permanently clears this property and older local saves on this device.");
      button(
        host,
        "Delete permanently",
        () => {
          replace(resetSave());
          close();
        },
        "wide danger"
      );
      button(host, "Cancel", close, "wide hot");
    } else if (typeof STORE_BUILD === "undefined" && id === "dev") developer(host);
    else ({ help, team, hr, build: upgrades2, expand: expansion, progress: report })[id](tools, item);
    updatePanel();
  }

  // src/ui/markers.js
  var pins = /* @__PURE__ */ new Map();
  var vec = new T.Vector3();
  var frame3 = 0;
  function pin(id, css, point, height2, label, action2, aria = label) {
    vec.set(point.x, height2, point.z).project(camera);
    if (vec.z > 1 || vec.z < -1 || Math.abs(vec.x) > 1.02 || Math.abs(vec.y) > 1.03) return;
    let el = pins.get(id);
    if (!el) {
      el = document.createElement(action2 ? "button" : "span");
      el.className = css;
      el.dataset.marker = id;
      $("#markers").append(el);
      pins.set(id, el);
    }
    if (el.className !== css) el.className = css;
    if (el.textContent !== label) el.textContent = label;
    if (el.getAttribute("aria-label") !== aria) el.setAttribute("aria-label", aria);
    el.frame = frame3;
    if (action2) el.onclick = action2;
    el.style.transform = "translate3d(" + Math.round((vec.x + 1) * innerWidth / 2) + "px," + Math.round((1 - vec.y) * innerHeight / 2) + "px,0) translate(-50%,-50%)";
  }
  var locks = /* @__PURE__ */ new Map();
  function locked(p, s, key2, index) {
    const id = s.id + key2 + index;
    if (frame3 % 30 === 0 || !locks.has(id)) locks.set(id, !!quote(p, s, key2, index).lock);
    return isOpen(s) && locks.get(id);
  }
  function saleSigns(sim) {
    var _a, _b, _c;
    const p = sim.p, left = (id, needs) => {
      if (frame3 % 30 === 0 || !locks.has(id)) locks.set(id, missing(needs()));
      return locks.get(id);
    };
    const sign2 = (id, name, needs, point, before, open) => {
      const n = left(id, needs);
      pin(
        id,
        "sale-pin" + (n ? " locked" : ""),
        point,
        1.2,
        n ? "\u{1F512} " + name + "\n" + (before ? "After " + before : n + " to do") : name + "\nReady to buy",
        open,
        name + (n ? ", locked, " + n + " steps left" : ", ready to buy")
      );
    };
    if (interfaceState.mode === "land" && p.shops.length)
      for (const v of venues.slice(p.shops.length))
        sign2(
          "plot-" + v.id,
          "Plot " + (v.id + 1),
          () => landNeeds(p, v.id),
          v,
          v.id > p.shops.length && "plot " + v.id,
          () => menu("expand", void 0, void 0, v.id)
        );
    if (interfaceState.mode === "shore" && ((_a = p.shops[0]) == null ? void 0 : _a.beach))
      for (const key2 of coastKeys) {
        const s = p.shops[0], [name, , , x, z] = coast[key2];
        if (s[key2] || !s[coastAfter[key2]] || restoring(s, key2)) continue;
        sign2(
          "coast-" + key2,
          name,
          () => upgradeNeeds(p, s, key2),
          { x, z },
          "",
          () => menu("item", 0, null, { key: key2 })
        );
      }
    if (interfaceState.mode !== "city") return;
    const c = p.city;
    const viewed = (_b = interfaceState.tracked) == null ? void 0 : _b.site;
    for (const i of /* @__PURE__ */ new Set([c.built, viewed]))
      if (districts[i] && i >= c.built)
        sign2(
          "site-" + i,
          districts[i].title,
          () => districtNeeds(p, i),
          cityCentre(i),
          "",
          () => menu("city", void 0, void 0, "site-" + i)
        );
    for (const key2 of placeKeys)
      if (!placeBuilt(c, key2) && ((_c = c.site) == null ? void 0 : _c.key) !== key2 && (key2 === viewed || !placeMissing(c, key2).length))
        sign2(
          "place-" + key2,
          places[key2].title,
          () => placeNeeds(p, key2),
          placeAt(key2),
          "",
          () => menu("city", void 0, void 0, "place-" + key2)
        );
  }
  function drawMarkers(sim) {
    var _a;
    frame3++;
    if (["land", "city", "shore"].includes(interfaceState.mode) && !sim.highlight) saleSigns(sim);
    if (interfaceState.mode === "city" && sim.p.city.voyage) {
      const trip = sim.p.city.voyage;
      pin(
        "ship-clock",
        "work-clock",
        { x: -55, z: -31 },
        7.75,
        trip.type + " \xB7 " + durationText(trip.left)
      );
    }
    const site3 = sim.p.city.site;
    if (site3 && ["city", "walk"].includes(interfaceState.mode))
      pin("place-clock", "work-clock", placeAt(site3.key), 6, durationText(site3.until - sim.now));
    if (interfaceState.mode === "walk" && !interfaceState.walker.roof && !interfaceState.walker.ride)
      for (const id of toVisit(sim.p)) {
        const at = doorstep(id);
        if (Math.hypot(at.x - interfaceState.walker.x, at.z - interfaceState.walker.z) < 90)
          pin("door-" + id, "work-clock visit", at, 2.4, sightName(id));
      }
    for (const sh of sim.shifts) {
      if (["city", "walk"].includes(interfaceState.mode)) break;
      const { s, v } = sh, list = works(s);
      for (const [n, w] of list.entries()) {
        const land = clearing(s), at = siteFor(w.job).at;
        const atTimer = land ? { x: v.x, z: v.z - 5.5 } : at;
        pin(
          "work-" + s.id + (n ? "-" + n : ""),
          "work-clock",
          atTimer,
          land ? 1.87 : 2.52,
          durationText(remaining(w, sim.now)),
          null
        );
        const job = cleanupJob(s);
        if (job && interfaceState.mode !== "land" && s.id === interfaceState.focus && !sim.highlight)
          pin(
            "clear-" + s.id,
            "clean-pin",
            siteFor(job).at,
            0.64,
            sim.cleaning ? "\u2026" : job.starter ? job.name : "\u221225s",
            () => walkToJob(job),
            job.name
          );
      }
      if (s.refill > 0 && interfaceState.mode === "follow" && interfaceState.focus === s.id)
        pin(
          "supply-" + s.id,
          "supply-clock",
          { x: v.x, z: v.z - 6.54 },
          2.61,
          "Prep " + Math.ceil(s.refill) + "s"
        );
      if (sim.highlight) continue;
      if (s.id === interfaceState.focus && interfaceState.mode === "follow" && ((_a = sim.guide) == null ? void 0 : _a.point) && !sim.goal)
        pin("action", "action-arrow", sim.guide.point, 2.6, "", sim.guide.action, "Walk to next task");
      if (s.id === interfaceState.focus && !sim.selected && (isOpen(s) || !s.work) && !(learningService(s) && interfaceState.mode === "follow") && ["follow", "dining", "restaurant"].includes(interfaceState.mode)) {
        for (let i = 0; i < 6; i++) {
          if (!canPlace(s, i)) continue;
          const [x, z] = seatAt(v, i);
          const at = { x: v.x + x, z: v.z + z };
          if (interfaceState.mode === "follow" && isOpen(s) && Math.hypot(sim.player.x - at.x, sim.player.z - at.z) < 1.24)
            continue;
          pin(
            "add-" + s.id + "-" + i,
            !s.id && !isOpen(s) && !s.tables.some(Boolean) && i === 0 ? "add-pin suggest" : "add-pin" + (locked(sim.p, s, "table", i) ? " locked" : ""),
            at,
            0.23,
            "",
            () => menu("item", s.id, null, { key: "table", index: i }),
            "Add table " + (i + 1)
          );
        }
        if (isOpen(s) && s.server !== false && sim.p.orders >= stockFrom)
          for (const key2 of ["kitchen", "counter"]) {
            const next = plan(v)[key2][s[key2]];
            if (!next || restoring(s, key2)) continue;
            pin(
              "next-" + key2 + s.id,
              "add-pin station" + (locked(sim.p, s, key2) ? " locked" : ""),
              { x: v.x + next[0], z: v.z + next[1] },
              0.23,
              "",
              () => menu("item", s.id, null, { key: key2 }),
              key2 === "kitchen" ? "Next stove" : "Next billing counter"
            );
          }
      }
      if (!restoring(s, "style") && !restoring(s, "counter") && s.counter && sim.p.till && interfaceState.mode !== "land" && s.id === interfaceState.focus) {
        pin(
          "till-" + s.id,
          "till-pin",
          { x: v.x + 8, z: v.z - 2.85 },
          2.04,
          compact(sim.p.till),
          () => collect(sim),
          "Collect shared till " + compact(sim.p.till)
        );
      }
      if (s.campaign > 0 && interfaceState.mode !== "land")
        pin(
          "ads-" + s.id,
          "work-clock",
          { x: v.x, z: v.z + (s.id < 3 ? -12.5 : 12.5) },
          2.5,
          "Flyers " + durationText(s.campaign)
        );
      for (const g2 of sh.guests) {
        if (g2.vip && !["dining", "land"].includes(interfaceState.mode) && !["leave", "washroom"].includes(g2.stage))
          pin(
            "vip-" + g2.id,
            "vip-pin" + (s.vipFirst ? " priority" : ""),
            g2,
            g2.sitting ? 2.41 : 2.36,
            (s.vipFirst ? "\u2605 " : "") + "VIP \xD7" + Number(g2.rate.toFixed(2)),
            () => {
              s.vipFirst = !s.vipFirst;
              notify(s.vipFirst ? "VIP priority enabled" : "Normal queue restored");
            },
            "Toggle VIP priority for " + v.name
          );
        if (interfaceState.mode !== "land" && g2.paid && sim.time - g2.received < 1.45)
          pin("pay-" + g2.id, "pay-pin", g2, 2.28 + (sim.time - g2.received) * 0.62, "+\u20B9" + g2.paid);
      }
    }
    for (const [id, el] of pins)
      if (el.frame !== frame3) {
        el.remove();
        pins.delete(id);
      }
  }

  // src/ui/completions.js
  function enqueueCompletion(sim, job, opened2) {
    (sim.completions ??= []).push({ job, opened: opened2 });
  }
  function subject(sim, { job, opened: opened2 }) {
    const { id, key: key2, index } = job, v = venues[id], shift = sim.shifts[id];
    const wide = key2 === "land" || key2 === "style";
    const hire = recruiting(key2);
    let point = siteFor(job).at;
    let title2 = job.name + " ready";
    let detail2 = v.name;
    if (key2 === "land") {
      title2 = "Land cleared";
      detail2 += " \xB7 Ready to build";
    } else if (key2 === "marketing") {
      point = { x: v.x + 4.63, z: v.z + 12.33 * wcSide(v) };
      title2 = "Promoters hired";
      detail2 += " \xB7 Flyers for 90 seconds";
    } else if (key2 in coast) {
      title2 = coast[key2][0] + " ready";
      detail2 = "Seafront \xB7 Beach & lodging";
    } else if (job.refit) {
      title2 = "Premium refit complete";
      detail2 += " \xB7 +3% base earnings";
    } else if (key2 === "cook") {
      point = cookPosition(v, index);
      title2 = "Cook hired";
      detail2 += opened2 ? " is open!" : " \xB7 Kitchen";
    } else if (key2 === "server" || key2 === "hire") {
      const worker = shift.workers[key2 === "server" ? 0 : index + 1];
      if (worker) point = worker;
      title2 = ((worker == null ? void 0 : worker.name) || job.name) + " hired";
      if (opened2) detail2 += " is open!";
      else detail2 += " \xB7 Floor team";
    } else if (key2 === "manager" || key2 === "hr") {
      point = officePosition(v, key2 === "hr" ? 1 : 0);
      title2 = key2 === "manager" ? v.manager + " hired" : "HR officer hired";
      detail2 += key2 === "manager" ? " \xB7 Manager" : " \xB7 Office";
    } else if (key2 === "table") {
      const rank2 = shift.s.tables[index];
      title2 = job.step !== void 0 ? job.name + " ready" : "Table " + (index + 1) + (rank2 > 1 ? " upgraded" : " ready");
      if (rank2 > 1) detail2 += " \xB7 Rank " + rank2;
    } else if (key2 === "style") title2 = "Renovation complete";
    else if (job.step !== void 0) title2 = job.name + " ready";
    else if (key2 === "wash") title2 = "Wash station upgraded";
    else if (key2 === "delivery") title2 = "Delivery desk upgraded";
    return { point, wide, hire, title: title2, detail: detail2, key: key2, opened: opened2 };
  }
  var ease = (t) => t * t * (3 - 2 * t);
  var mix = (a, b, t) => a + (b - a) * t;
  function travel2(a, b, t) {
    const u = ease(t);
    const distance2 = Math.hypot(b.x - a.x, b.z - a.z);
    const lift2 = Math.min(28, Math.max(0, distance2 - 6) * 0.62) * 4 * u * (1 - u);
    return {
      x: mix(a.x, b.x, u),
      z: mix(a.z, b.z, u),
      radius: mix(a.radius, b.radius, u) + lift2,
      pitch: mix(a.pitch, b.pitch, u) + lift2 * 4e-3,
      angle: mix(a.angle, b.angle, u)
    };
  }
  function frameFor(shot, aspect, fov) {
    const { point, wide, hire, key: key2 } = shot;
    const span = wide ? Math.max(29, 27.5 / aspect) : hire ? Math.max(7.9, 5.7 / aspect) : Math.max(9.8, 7.3 / aspect);
    return {
      x: point.x,
      z: point.z,
      radius: span / (2 * Math.tan(fov * Math.PI / 360)),
      pitch: wide ? 1.03 : key2 === "cook" ? 0.49 : hire ? 0.575 : 0.735,
      angle: wide ? -0.055 : -0.142
    };
  }
  function dismissCompletion(sim) {
    if (!sim.highlight) return;
    sim.highlight = null;
    sim.upgrade = null;
    sim.resumeHighlights = sim.time + 0.65;
  }
  function completionFrame(sim, normal, previous, aspect, fov, available) {
    var _a;
    if (!sim.highlight && ((_a = sim.completions) == null ? void 0 : _a.length) && available && sim.time >= (sim.resumeHighlights || 0)) {
      const target2 = subject(sim, sim.completions.shift());
      const from = previous.radius ? previous : normal;
      const distance2 = Math.hypot(target2.point.x - from.x, target2.point.z - from.z);
      const duration = 0.58 + Math.min(0.58, distance2 * 0.017);
      sim.highlight = { ...target2, from, start: sim.time, duration, shown: false };
    }
    const shot = sim.highlight;
    if (!shot) return null;
    const to = frameFor(shot, aspect, fov), age = sim.time - shot.start;
    if (age < shot.duration) return travel2(shot.from, to, age / shot.duration);
    shot.shown = true;
    const back = age - shot.duration - 1.75;
    if (back <= 0) return to;
    if (!shot.returning && sim.completions.length) {
      sim.highlight = null;
      return to;
    }
    shot.returning = true;
    if (back < shot.duration) return travel2(to, normal, back / shot.duration);
    sim.highlight = null;
    return normal;
  }

  // src/ui/objectives.js
  var instruction = (label, hint, tip, action2, tab2, cta) => ({ label, hint, tip, action: action2, tab: tab2, cta });
  var showTables = (v) => () => {
    interfaceState.focus = v.id;
    target(spot(v, 0, 5), "dining");
  };
  var go = (sim, pt, point = pt) => Object.assign(
    () => {
      follow2();
      routeTo(sim, pt);
    },
    { point }
  );
  var takeSales = (sim) => instruction(
    "Shared till",
    "Tap Collect for " + money(sim.p.till),
    "Spend these earnings at any restaurant.",
    () => collect(sim),
    "collect"
  );
  function opening(sim, s) {
    var _a;
    const v = venues[s.id];
    if (s.work) {
      const task = cleanupJob(s);
      if (task) {
        const active = !!sim.cleaning;
        if (task.starter)
          return instruction(
            "Your first plot",
            active ? "The crew is clearing your plot\u2026" : "Clear the land for free",
            active ? "Next, build your billing counter." : "Tap Finish free to skip the wait. Your cash is safe.",
            active ? null : () => walkToJob(task),
            null,
            active ? "" : task.name
          );
        return instruction(
          "Clear the plot \xB7 " + (task.index + 1) + " of " + chores.length,
          active ? "Crew working\u2026" : "Tap the gold \u221225s marker",
          active ? "Your owner waits outside until it is safe." : task.name + " to finish sooner. You can also wait.",
          () => walkToJob(task)
        );
      }
      const next = ((_a = openingPlan(s)[s.step + (clearing(s) ? 0 : 1)]) == null ? void 0 : _a[3]) || "First shift";
      if (!s.id && s.soloOpening)
        return instruction(
          "Opening \xB7 " + (s.step + 1) + " of " + openingPlan(s).length,
          workLabel(s.work) + "\u2026",
          "No need to tap. Next up \xB7 " + next,
          null
        );
      return instruction(
        workLabel(s.work),
        clearing(s) ? "Let the crew finish clearing" : "Wait for the " + s.work.job.name.toLowerCase(),
        sim.p.shops.length > 1 ? "Tap here to visit your first restaurant." : "Next up \xB7 " + next,
        sim.p.shops.length > 1 ? () => visit(0) : () => menu("works")
      );
    }
    const { job, tab: tab2, label } = nextLesson(s);
    const step = "Opening \xB7 " + (s.step + 1) + " of " + openingPlan(s).length;
    if (job.key === "table")
      return instruction(
        step,
        "Place your " + job.name.toLowerCase(),
        "Tap a dotted spot or use the suggested spot.",
        () => menu("item", s.id, null, { key: "table", index: job.index }),
        null,
        "Choose"
      );
    if (s.soloOpening) {
      const cook = job.key === "cook";
      return instruction(
        step,
        cook ? "Hire your cook" : "Build your billing counter",
        cook ? "Open HR & skills, then tap Hire a cook." : "Tap Build, then Build counter. The stove and sink come with it.",
        () => menu(tab2, s.id),
        tab2,
        label
      );
    }
    const tips = [
      "Choose Walk to grid to place the stove.",
      "Build the counter for your cooked meals.",
      "",
      "",
      "Your team needs a place for used plates.",
      "Choose Hire a cook. The cook stays at the stove.",
      "Choose Hire to start serving customers."
    ];
    return instruction(step, "Tap " + label + " \xB7 " + job.title, tips[s.step], () => menu(tab2, s.id), tab2);
  }
  function firstShift(sim, sh) {
    const { s, v } = sh, p = sim.p;
    const label = "Serve guests \xB7 " + Math.min(s.selfServed, helperOrders) + " / " + helperOrders;
    const walk = (hint, tip, point, at, cta = "Go") => instruction(label, hint, tip, go(sim, point, at), null, cta);
    if (s.id === 0 && s.selfServed && p.till)
      return instruction(
        label,
        "Collect " + money(p.till) + " for your work",
        s.selfServed < helperOrders ? "Save your earnings to hire Mina after 3 orders." : "Move the sale to your wallet to hire Mina.",
        () => collect(sim),
        "collect",
        "Collect"
      );
    const guest3 = sh.guests.find((g2) => g2.stage === "wait");
    const atCounter = firstAt(v, "counter", -1.26);
    if (p.bag.includes(-1))
      return walk(
        "Return the plate to the sink",
        "Tap here to wash up for the next guest.",
        spot(v, -8, -1.36),
        spot(v, -8, -2.85),
        "Wash"
      );
    if (p.bag.includes(s.id)) {
      if (p.plated !== s.id)
        return walk(
          "Stock the billing counter",
          "Tap Stock to leave the meal at the counter.",
          atCounter,
          firstAt(v, "counter"),
          "Stock"
        );
      if (guest3)
        return walk(
          "Serve table " + (guest3.seat + 1),
          "Tap Serve to bring the meal to your guest.",
          nearSeat(v, guest3.seat),
          guest3,
          "Serve"
        );
      return walk(
        "Wait for a guest to sit down",
        "Keep the plated meal ready.",
        atCounter,
        firstAt(v, "counter")
      );
    }
    const hire = project(p, s, "server");
    if (hire && (runtime.unlimited || p.cash >= balanceDue(s, hire)))
      return instruction(
        "First helper",
        "Tap HR & skills \xB7 Hire server",
        "Your server will deliver meals and clear tables.",
        () => menu("hr", s.id),
        "hr"
      );
    if (p.till && (hire && p.cash + p.till >= balanceDue(s, hire) || sh.guests.some((g2) => g2.stage === "eat")))
      return takeSales(sim);
    const dirty = s.dirty.findIndex(Boolean);
    if (dirty >= 0)
      return walk("Clear table " + (dirty + 1), "Tap here to pick up the used plate.", nearSeat(v, dirty));
    if (s.stock)
      return walk(
        guest3 ? "Pick up the plated meal" : "Wait at the counter",
        "Your character picks up the meal here once a guest sits down.",
        atCounter,
        firstAt(v, "counter")
      );
    const eating = sh.guests.find((g2) => g2.stage === "eat");
    if (eating)
      return walk(
        "Wait for your guest to finish",
        "Stay by the table to pick up the used plate.",
        nearSeat(v, eating.seat)
      );
    return walk(
      s.ready ? "Pick up " + v.dish : "Go to the stove",
      "Tap Go. Your character walks to the stove and takes a meal.",
      firstAt(v, "kitchen", 1.26),
      firstAt(v, "kitchen")
    );
  }
  function growth(sim, s) {
    var _a;
    const p = sim.p, lv = level2(p), next = venues[p.shops.length], waiting2 = plotInProgress(p);
    if (waiting2)
      return instruction(
        venues[waiting2.id].name,
        "Return to the new plot",
        "Tap here to check on the opening.",
        () => visit(waiting2.id)
      );
    if (!next && p.shops.some((site3) => !site3.ceo))
      return instruction(
        "Founder\u2019s office",
        "Complete your CEO team",
        "Review each remaining business.",
        () => menu("city"),
        "expand"
      );
    if (!next)
      return instruction(
        "Six restaurants open",
        "Explore the beach",
        "Open seating, pool and cottages await.",
        () => menu("shore", 0),
        "expand"
      );
    const prev = p.shops[next.id - 1], v = venues[prev.id];
    const label = "Unlock plot 0" + (next.id + 1);
    if (prev.work && !isOpen(prev))
      return instruction(v.name, "Work in progress", "Tap to view this restaurant.", () => {
        interfaceState.focus = prev.id;
        target(v, "restaurant");
      });
    const action2 = goals(p, next.id).find(([title2, n, max]) => n < max);
    if (action2) {
      const [title2, n, max, tab2] = action2;
      if (s.id !== prev.id)
        return instruction(
          label,
          "Go to " + v.name,
          "Tap here to work on the next requirement.",
          () => visit(prev.id)
        );
      if (title2 === "Tables") {
        const job = project(p, prev, "table", prev.tables.indexOf(0));
        if (job && p.cash < balanceDue(prev, job) && p.till) return takeSales(sim);
        if (job && !runtime.unlimited && p.cash < balanceDue(prev, job))
          return instruction(
            label + " \xB7 " + n + "/" + max + " tables",
            "Earn " + money(balanceDue(prev, job) - p.cash) + " for the next table",
            "Serve guests yourself for a 12% tip. Tap to see sales.",
            () => menu("progress"),
            "progress"
          );
        return instruction(
          label + " \xB7 " + n + "/" + max + " tables",
          "Tap a dotted spot to add a table",
          "Tap here to see every open spot at " + v.name + ".",
          showTables(v)
        );
      }
      if (title2 === "Caf\xE9 level")
        return instruction(
          label,
          "Grow this caf\xE9 to level 3",
          "Build three tables and staff a second stove.",
          () => menu("build", prev.id),
          "build"
        );
      if (title2 === "Orders served")
        return instruction(
          label,
          "Serve " + (max - n) + " more orders here",
          "Keep food on the counter. Tap to see the team.",
          () => menu("team", prev.id),
          "team"
        );
      if (tab2 === "hr")
        return instruction(
          label,
          "Hire " + (title2 === "HR officer" ? "an HR officer" : title2 === "Server" ? "a server" : "a manager") + " at " + v.name,
          "Tap HR & skills to recruit.",
          () => menu("hr", prev.id),
          "hr"
        );
      const cook = prev.kitchen > prev.cooks && title2 === "Staffed stoves";
      const name = {
        "Staffed stoves": "Build a stove",
        Counters: "Build a counter",
        "Interior rank": "Upgrade the interior"
      }[title2];
      return instruction(
        label + " \xB7 " + n + "/" + max,
        cook ? "Hire a cook" : name,
        "Tap here to open " + (cook ? "HR & skills" : "Build \xB7 " + tab2) + ".",
        () => menu(cook ? "hr" : "build", prev.id, tab2),
        cook ? "hr" : "build"
      );
    }
    if (!prev.ceo)
      return instruction(
        label,
        "Appoint a CEO for " + v.name,
        "Choose who runs this caf\xE9 for you.",
        () => menu("city", void 0, void 0, prev.id),
        "expand"
      );
    if (p.skill < next.skill && ((_a = skillCourses[p.skill]) == null ? void 0 : _a[1]) <= lv) {
      if (p.till && p.cash < quote(p, s, "skill").cost) return takeSales(sim);
      return instruction(
        label,
        "Take the " + skillCourses[p.skill][0] + " course",
        "Tap HR & skills to train the company.",
        () => menu("hr", s.id),
        "hr"
      );
    }
    if (gate(p, next.id))
      return instruction(
        label,
        gate(p, next.id),
        "Tap Expand to see the remaining goals.",
        () => menu("expand"),
        "expand"
      );
    const price = landPrice(p, next).land;
    if (p.till && p.cash < price) return takeSales(sim);
    return instruction(
      label,
      p.cash < price ? "Earn " + money(price - p.cash) + " more" : "Buy your next plot",
      "Tap Expand to review the land purchase.",
      () => menu("expand"),
      "expand"
    );
  }
  function objective(sim, s) {
    var _a;
    const { p } = sim, v = venues[s.id], sh = sim.shifts[s.id];
    const job = sim.selected;
    if (job && interfaceState.mode === "follow") {
      if (!runtime.unlimited && !p.cash && p.till) return takeSales(sim);
      const empty = !runtime.unlimited && !p.cash;
      if (!empty && job.step !== void 0 && !job.id && s.soloOpening) {
        const paying = onSite(sim, job) && !sim.goal && !Math.hypot(...sim.stick);
        const busy2 = paying || sim.goal;
        return instruction(
          job.title,
          paying ? "Paying automatically\u2026" : busy2 ? "Walking to the gold spot\u2026" : "Return to the gold spot",
          busy2 ? "Let your character finish. No need to steer." : "Tap Resume to finish paying. Your progress is saved.",
          busy2 ? null : () => walkToJob(job),
          null,
          busy2 ? "" : "Resume"
        );
      }
      return instruction(
        job.title,
        empty ? "Earn more to finish this grid" : onSite(sim, job) ? "Stand still on the gold grid" : sim.goal ? "Walking to the gold grid\u2026" : "Tap here to walk to the grid",
        empty ? "Collect sales at an open restaurant." : "Step away to pause. Payments are saved.",
        () => walkToJob(job)
      );
    }
    if (interfaceState.mode === "walk") {
      const left = toVisit(p).length;
      return instruction(
        "Street view",
        left > 0 ? "Visit " + left + " more place" + (left > 1 ? "s" : "") : "All places visited today",
        "Follow the gold dots on the map. Tap here to return to your caf\xE9.",
        follow2,
        null,
        "Return"
      );
    }
    if (["shore", "resort"].includes(interfaceState.mode))
      return instruction(
        "Seafront",
        "Beach & lodging",
        ((_a = p.shops[0]) == null ? void 0 : _a.beach) ? "See your bookings and build on the shore." : "Bring Tawa House to level 3 with a server to open the beach.",
        () => menu("shore", 0)
      );
    if (interfaceState.mode === "city") {
      const c = p.city, port2 = interfaceState.tracked.site === 2 && portOpen(c), lead = c.built > c.leads.length;
      return instruction(
        port2 ? "Cargo terminal" : "Founder\u2019s office",
        port2 ? c.voyage ? c.voyage.type + " \xB7 " + Math.ceil(c.voyage.left) + "s left" : "Import & export" : lead ? "Choose CEO \xB7 " + districts[c.built - 1].title : "City operations",
        "Drag to pan. Tap here to manage businesses.",
        () => menu("city", void 0, void 0, port2 ? "trade" : lead ? 6 + activeSite(c) : void 0)
      );
    }
    if (interfaceState.mode === "land")
      return instruction(
        "Property view",
        "Tap any plot to view or unlock it",
        "Signs show what each locked plot still needs.",
        () => menu("expand"),
        "expand"
      );
    if (!isOpen(s)) return opening(sim, s);
    if (interfaceState.mode === "follow" && s.server && !s.manager && p.orders >= 5 && !ownsCard(p, "manager") && !s.lesson)
      return instruction(
        "Free gift",
        "Unlock your manager",
        "Tap HR & skills and open the Manager gift.",
        () => menu("hr", s.id),
        "hr",
        "Open HR"
      );
    if (interfaceState.mode === "dining")
      return instruction(
        "Dining area",
        "Tap a dotted spot or an existing table",
        "Tap here to return to your player.",
        follow2
      );
    if (interfaceState.mode !== "follow")
      return instruction(
        "Inspecting \xB7 " + v.name,
        "Tap here to walk to this restaurant",
        "Or tap Back to player to return.",
        () => visit(s.id)
      );
    if (s.server === false && (!p.bag.length || p.bag.includes(-1) || p.bag.includes(s.id)))
      return firstShift(sim, sh);
    if (s.lesson && !hasLead(p, s))
      return instruction(
        "Team training",
        "Tap Team \xB7 Choose " + (s.lesson === "stock" ? "Stock" : "Service"),
        s.lesson === "stock" ? "Teach your server to stock the counter." : "Switch your server to delivering meals.",
        () => menu("team", s.id),
        "team"
      );
    if (p.bag.includes(-1))
      return instruction(
        "Used plates",
        "Take plates to the wash station",
        "Tap here to return the dishes.",
        go(sim, spot(v, -8, -1.36))
      );
    if (p.bag.length) {
      const id = p.bag[0], other = venues[id], g2 = sim.shifts[id].guests.find((o) => o.stage === "wait");
      if (p.shops[id].server === false) return firstShift(sim, sim.shifts[id]);
      if (p.shops[id].stock >= passCap(p.shops[id]) && g2)
        return instruction(
          "Guest waiting",
          "Serve table " + (g2.seat + 1),
          "Tap here to deliver the meal.",
          go(sim, nearSeat(other, g2.seat))
        );
      return instruction(
        "Carrying \xB7 " + other.dish,
        "Stock the counter at " + other.name,
        "Tap here to walk over and drop off the food.",
        go(sim, firstAt(other, "counter", -1.26))
      );
    }
    if (lowStock(p, s) && !reorders(s)) {
      if (runtime.unlimited || p.cash >= packPrice(p, s, packs[0]))
        return instruction(
          food(s) ? "Stock is low \xB7 " + food(s) + " left" : "Pantry empty \xB7 Slow cooking",
          "Buy ingredients for " + v.name,
          "Tap here to order. Every meal uses one portion.",
          () => menu("build", s.id, "Stock"),
          "build",
          "Order"
        );
      if (p.till) return takeSales(sim);
    }
    for (const key2 of ["manager", "cook", "hr"]) {
      const hire = project(p, s, key2);
      if (!hire) continue;
      if (!runtime.unlimited && p.cash < balanceDue(s, hire)) {
        if (p.till) return takeSales(sim);
        continue;
      }
      const role = { manager: "a manager", cook: "a cook", hr: "an HR officer" }[key2];
      return instruction(
        "Grow your team",
        "Hire " + role,
        "Tap HR & skills, then select " + role + ".",
        () => menu("hr", s.id),
        "hr"
      );
    }
    if (!hasLead(p, s)) {
      if (s.role !== "Service")
        return instruction(
          "Team \xB7 " + sh.workers[0].name,
          "Change the duty to Service",
          "Tap Team to assign serving and clearing.",
          () => menu("team", s.id),
          "team"
        );
      if (p.till) return takeSales(sim);
      if (s.stock < 2 && s.ready)
        return instruction(
          "Kitchen \xB7 " + s.ready + " ready",
          "Pick up " + v.dish,
          "Tap here to walk to the stove and collect meals.",
          go(sim, firstAt(v, "kitchen", 1.26))
        );
      if (!s.stock)
        return instruction(
          "Kitchen",
          "Your cook is preparing food",
          "Tap here to wait beside the stove.",
          go(sim, firstAt(v, "kitchen", 1.26))
        );
      const n = ordersLeft(p, 3);
      return instruction(
        "Service \xB7 " + s.stock + " stocked",
        "Let " + sh.workers[0].name + " serve the guests",
        n ? n + " more orders unlock a manager. Tap to watch." : "Save " + money(quote(p, s, "manager").cost) + " to hire a manager.",
        () => menu("team", s.id),
        "team"
      );
    }
    return growth(sim, s);
  }

  // src/ui/hud.js
  var action;
  var lastInput = 0;
  function wireHUD() {
    for (const event of ["pointerdown", "pointermove", "keydown", "wheel"])
      document.addEventListener(
        event,
        () => {
          var _a;
          lastInput = ((_a = runtime.sim) == null ? void 0 : _a.time) || 0;
        },
        { passive: true }
      );
    for (const [id, ic, title2] of [
      ["build", "build", "Build"],
      ["expand", "open", "Expand"],
      ["hr", "hr", "HR & skills"],
      ["pause", "pause", ""],
      ["team", "team", "Team"],
      ["progress", "chart", "Sales"],
      ["goals", "goals", 'Goals<b id="goalCount"></b>'],
      ["test", null, "Test"]
    ]) {
      html(id, (ic ? icon(ic) : "") + title2);
      $("#" + id).onclick = () => menu(id === "test" ? "dev" : id, void 0, id === "build" ? "Dining" : void 0);
    }
    html(
      "budget",
      milestones.map(
        ([, , price], i) => "<span>" + icon(["open", "table", "kitchen"][i]) + ["Counter", "Table", "Cook"][i] + " <strong>" + money(price) + "</strong></span>"
      ).join("")
    );
    html("walk", icon("walk") + "Walk");
    $("#walk").onclick = stroll;
    html(
      "return",
      "<i>" + icon("walk") + "</i><span><strong>Back to player</strong><small>Tap, or drag to walk</small></span>"
    );
    $("#deal").onclick = firstPurchase;
    html("dismiss", icon("close"));
    $("#dismiss").onclick = close;
    $("#goal").onclick = () => action == null ? void 0 : action();
    $("#collect").onclick = () => {
      if (runtime.progress.till) collect(runtime.sim);
      else notify("No payments waiting");
    };
  }
  function hud(sim) {
    var _a, _b;
    const p = sim.p, v = originOf(sim.player.x, sim.player.z);
    if (interfaceState.mode === "follow" && v && sim.shifts[v.id] && $("#veil").hidden) interfaceState.focus = v.id;
    const s = p.shops[interfaceState.focus] ?? p.shops[0];
    $("#hud").classList.toggle("start", !s);
    $("#intro").hidden = !!s;
    $("#guide").hidden = $("#chips").hidden = !s;
    $("#test").hidden = !runtime.sandbox;
    $("#extras").hidden = !s || !goalsOpen(p);
    if (!s) {
      text("location", "Tawa Courtyard");
      text("stage", (runtime.sandbox ? "TEST \xB7 " : "") + "NEW BUSINESS");
      text("balance", runtime.unlimited ? "\u20B9 \u221E" : money(p.cash));
      text("introStep", "Your first caf\xE9");
      text("introName", "Buy your first plot");
      text(
        "introNote",
        "Rupees \u20B9 are game money, earned by serving guests. Your remaining \u20B9150 covers the three opening steps."
      );
      text("deal", "Buy land \xB7 " + (runtime.unlimited ? "Free" : money(350)));
      return;
    }
    text(
      "stage",
      (runtime.sandbox ? "TEST \xB7 " : "") + (isOpen(s) ? venues[s.id].dish + (s.server ? " \xB7 Caf\xE9 " + cafeLevel(s) : "") : "Preparing to open")
    );
    const coastal = ["shore", "resort"].includes(interfaceState.mode);
    if (coastal)
      text(
        "stage",
        (runtime.sandbox ? "Test \xB7 " : "") + (((_a = p.shops[0]) == null ? void 0 : _a.beach) ? "Beach & lodging" : "Coastal preview")
      );
    if (interfaceState.mode === "city")
      text("stage", p.city.leads.length + Object.keys(p.city.places || {}).length + " / 14 PLACES OPEN");
    text(
      "location",
      interfaceState.mode === "walk" ? "Tawa City" : interfaceState.mode === "city" ? interfaceState.tracked.site === 2 ? "West Port" : interfaceState.tracked.site === -2 ? "Head office" : "Tawa City" : coastal ? "Seafront" : interfaceState.mode === "land" ? "Tawa Courtyard" : venues[s.id].name
    );
    if (interfaceState.mode === "walk") text("stage", "STREET VIEW");
    const ready = waiting(p);
    text("goalCount", ready ? String(ready) : "");
    $("#goals").classList.toggle("hot", !!ready);
    $("#walk").hidden = !strollOpen(p) || interfaceState.mode === "walk";
    text("balance", runtime.unlimited ? "\u20B9 \u221E" : compact(p.cash));
    html("collect", icon("cash") + "Collect " + compact(p.till));
    $("#collect").classList.toggle("hot", !!p.till);
    html(
      "land",
      icon(interfaceState.mode === "follow" ? "plot" : "focus") + (interfaceState.mode === "follow" ? "Land" : "Player")
    );
    $("#return").hidden = interfaceState.mode === "follow";
    $("#test").hidden = !runtime.sandbox;
    const { label, hint, tip, action: fn, tab: tab2, cta } = objective(sim, s);
    for (const id of ["build", "team", "hr", "expand", "progress", "collect"])
      $("#" + id).classList.toggle("coach", tab2 === id);
    text("tip", tip || "");
    if (sim.time < lastInput || sim.goal || sim.highlight || !$("#veil").hidden) lastInput = sim.time;
    const nudge = !!fn && sim.time - lastInput > 14 && interfaceState.mode === "follow" && !Math.hypot(...sim.stick);
    $("#goal").classList.toggle("nudge", nudge);
    text("label", nudge ? "Next step \xB7 Tap here" : label);
    text("hint", hint);
    action = fn;
    const early = p.orders < 9 && !s.id;
    $("#hud").classList.toggle("learning", early);
    const setup4 = !s.id && s.soloOpening && !isOpen(s);
    const learning = setup4 || learningService(s);
    $("#hud").classList.toggle("starter", !!learning && interfaceState.mode !== "land");
    $("#hud").classList.toggle("setup", !!setup4 && interfaceState.mode !== "land");
    const verb = cta ?? ({ hr: "HR & skills", collect: "Collect", team: "Team", build: "Build" }[tab2] || ((fn == null ? void 0 : fn.point) ? "Go" : "Open"));
    text("nextAction", fn ? early || nudge ? verb : "\u203A" : "");
    $("#goal").disabled = !fn;
    const count = setup4 ? s.step : s.selfServed;
    const track2 = $("#steps");
    track2.hidden = !learning || ((_b = s.work) == null ? void 0 : _b.job.key) === "land";
    if (!track2.hidden)
      for (const [i, part] of Array.from(track2.children).entries()) {
        part.classList.toggle("done", i < count);
        part.classList.toggle("current", i === count);
      }
    sim.guide = (early || nudge) && interfaceState.mode === "follow" && !sim.selected ? { action: fn, point: fn == null ? void 0 : fn.point } : null;
    updatePanel();
  }

  // src/ui/camera.js
  var bannerShot = null;
  function showCompletion(sim) {
    const shot = sim.highlight, el = $("#completion");
    if (bannerShot !== shot) {
      bannerShot = shot;
      el.hidden = !shot;
      if (shot) {
        text("resultTitle", shot.title);
        text("resultDetail", shot.detail);
        el.dataset.phase = "moving";
      }
    }
    if ((shot == null ? void 0 : shot.shown) && !shot.celebrated) {
      shot.celebrated = true;
      applaud(!!shot.opened);
      el.dataset.phase = "arrived";
      celebrate(sim, shot.point, shot.wide, shot.hire);
    }
  }
  function interrupt() {
    const sim = runtime.sim;
    if (!sim.highlight) return false;
    dismissCompletion(sim);
    showCompletion(sim);
    return true;
  }
  function streetCamera(sim, dt) {
    showCompletion(sim);
    const w = interfaceState.walker, ct = visuals.cameraTarget;
    if (!visuals.street) {
      visuals.street = true;
      visuals.angle = w.angle + Math.PI;
      visuals.tilt = 0.3;
      ct.x = w.x;
      ct.y = w.z;
    }
    if ((w.ride || Math.hypot(...axes())) && sim.time - (visuals.lookedAt ?? -9) > 1.4)
      visuals.angle += Math.sin(w.angle + Math.PI - visuals.angle) * (w.ride ? 1.7 : w.gait) * dt * 1.2;
    const k = 1 - Math.exp(-dt * 14);
    ct.x += (w.x - ct.x) * k;
    ct.y += (w.z - ct.y) * k;
    if (Math.hypot(w.x - ct.x, w.z - ct.y) > 6) {
      ct.x = w.x;
      ct.y = w.z;
    }
    const room = originOf(ct.x, ct.y);
    visuals.indoors = (visuals.indoors ?? Number(!!room)) + (Number(!!room) - (visuals.indoors ?? 0)) * (1 - Math.exp(-dt * 5));
    const look2 = visuals.angle, want = (camera.aspect < 0.8 ? 9.4 : 7.4) * (1 - 0.3 * visuals.indoors);
    visuals.pitch = Math.max(visuals.tilt, 0.62 * visuals.indoors);
    const floor2 = w.y || 0, reach3 = clearDistance(floor2 ? [] : w.walls, ct.x, ct.y, look2, want * Math.cos(visuals.pitch));
    const flat = Math.min(reach3, (visuals.reach ?? reach3) + dt * 9);
    visuals.reach = flat;
    visuals.radius = want;
    camera.position.set(
      ct.x + flat * Math.sin(look2),
      floor2 + 1.5 + flat * Math.tan(visuals.pitch),
      ct.y + flat * Math.cos(look2)
    );
    camera.lookAt(ct.x, floor2 + 1.55, ct.y);
    camera.updateMatrixWorld();
  }
  function cameraStep(sim, dt) {
    var _a;
    const lens = interfaceState.mode === "city" ? 32 : 45;
    if (camera.fov !== lens) {
      camera.fov = lens;
      camera.updateProjectionMatrix();
    }
    if (interfaceState.mode === "walk") return streetCamera(sim, dt);
    if (visuals.street) {
      visuals.street = false;
      visuals.reach = visuals.indoors = void 0;
      yaw = 0;
    }
    if (!sim.p.shops.length) {
      showCompletion(sim);
      const d = Math.max(43, 27.5 / camera.aspect) / 0.83;
      visuals.cameraTarget.x = 0;
      visuals.cameraTarget.y = 3;
      visuals.radius = d;
      visuals.pitch = 1.02;
      visuals.angle = 0;
      camera.position.set(0, Math.sin(1.02) * d, 3 + Math.cos(1.02) * d);
      camera.lookAt(0, 0, 3);
      camera.updateMatrixWorld();
      return;
    }
    const local2 = sim.p.shops[interfaceState.focus], v = venues[interfaceState.focus];
    if (interfaceState.mode === "survey" && !clearing(local2)) {
      follow2();
      if (local2) routeTo(sim, spot(v, -2.5, -0.8));
    }
    const survey = interfaceState.mode === "survey" || interfaceState.mode === "follow" && clearing(sim.p.shops[0]);
    const dining = interfaceState.mode === "dining" || interfaceState.mode === "follow" && local2 && !isOpen(local2) && !sim.selected && !local2.work && openingStep(local2).key === "table";
    const wide = interfaceState.mode === "land", portrait = camera.aspect < 0.84, turned2 = wide && portrait;
    const player = sim.player;
    const dest = survey ? v : dining ? spot(v, 0, 5) : wide ? interfaceState.pan : interfaceState.mode === "follow" ? player : interfaceState.tracked;
    const a = camera.aspect;
    const at = (_a = interfaceState.tracked) == null ? void 0 : _a.site, pick = (whole, port2, airport2, other) => at === 2 ? port2 : at === -1 ? whole : at === 5 ? airport2 : other;
    const width2 = {
      city: pick(Math.min(225, 245 * a), 29, 98, 64),
      shore: Math.min(72, 52 * a),
      resort: 17,
      survey: 27,
      dining: 18,
      land: turned2 ? 60 : 87,
      restaurant: 26,
      inspect: 8.5,
      kitchen: 6.9,
      worker: 9.2,
      follow: 14.4
    }[interfaceState.mode];
    const height2 = {
      city: pick(190, 27, 66, 70),
      shore: 29,
      resort: 18,
      survey: 30,
      dining: 18,
      land: turned2 ? 108 : 83,
      restaurant: 31,
      inspect: 12,
      kitchen: 9.3,
      worker: 13,
      follow: 19.8
    }[interfaceState.mode];
    const span = (survey ? Math.max(29, 27 / a) : dining ? Math.max(17, 17 / a) : Math.max(height2, width2 / a)) * (wide ? interfaceState.wideZoom : interfaceState.zoom);
    const angle = yaw + (turned2 ? Math.PI / 2 : wide ? 0 : interfaceState.mode === "city" ? -0.39 : interfaceState.mode === "kitchen" ? -0.077 : -0.142);
    const pitch2 = survey || dining ? 1.01 : wide ? 1.055 : interfaceState.mode === "kitchen" ? 0.436 : interfaceState.mode === "restaurant" ? 1.01 : interfaceState.mode === "shore" ? 0.6 : interfaceState.mode === "city" ? 0.86 : 0.758;
    const k = visuals.radius ? 1 - Math.exp(-dt * 6.7) : 1;
    const r = span / (2 * Math.tan(camera.fov * Math.PI / 360));
    const ct = visuals.cameraTarget;
    const normal = {
      radius: r,
      angle,
      pitch: pitch2,
      x: dest.x,
      z: dest.z - (interfaceState.mode === "follow" && !survey && !dining ? 1.12 : 0)
    };
    const idle = $("#veil").hidden && !pointers.size && !Math.hypot(...sim.stick);
    const highlight = completionFrame(
      sim,
      normal,
      { radius: visuals.radius, angle: visuals.angle, pitch: visuals.pitch, x: ct.x, z: ct.y },
      a,
      camera.fov,
      idle
    );
    showCompletion(sim);
    const pose2 = highlight || normal, weight = highlight ? 1 : k;
    visuals.radius += (pose2.radius - visuals.radius) * weight;
    const delta = pose2.angle - (visuals.angle ?? pose2.angle);
    visuals.angle = (visuals.angle ?? pose2.angle) + Math.atan2(Math.sin(delta), Math.cos(delta)) * weight;
    visuals.pitch = (visuals.pitch ?? pose2.pitch) + (pose2.pitch - (visuals.pitch ?? pose2.pitch)) * weight;
    ct.x += (pose2.x - ct.x) * weight;
    ct.y += (pose2.z - ct.y) * weight;
    const flat = visuals.radius * Math.cos(visuals.pitch);
    camera.position.set(
      ct.x + flat * Math.sin(visuals.angle),
      1.14 + visuals.radius * Math.sin(visuals.pitch),
      ct.y + flat * Math.cos(visuals.angle)
    );
    camera.lookAt(ct.x, 1.14, ct.y);
    camera.updateMatrixWorld();
  }
  var yaw = 0;
  var twist = 0;
  function pointerAngle() {
    const [a, b] = pointers.values();
    return Math.atan2(b.z - a.z, b.x - a.x);
  }
  function rotate(angle) {
    if (!runtime.paused) {
      interrupt();
      yaw += angle;
    }
  }
  var pointers = /* @__PURE__ */ new Map();
  var drag = null;
  var pinch = 0;
  function release() {
    drag = null;
    pinch = 0;
    pointers.clear();
    streetRelease();
    interfaceState.stick = [0, 0];
    $("#joystick").hidden = true;
  }
  function zoom(f) {
    if (interfaceState.mode === "land") interfaceState.wideZoom = T.MathUtils.clamp(interfaceState.wideZoom * f, 0.18, 1.19);
    else interfaceState.zoom = T.MathUtils.clamp(interfaceState.zoom * f, 0.42, 3.8);
  }
  function axes() {
    const look2 = visuals.angle || 0;
    const c = Math.cos(look2), s = Math.sin(look2), keys = interfaceState.keys;
    let x = interfaceState.stick[0] + Number(!!(keys.d || keys.arrowright)) - Number(!!(keys.a || keys.arrowleft));
    let z = interfaceState.stick[1] + Number(!!(keys.s || keys.arrowdown)) - Number(!!(keys.w || keys.arrowup));
    const d = Math.max(1, Math.hypot(x, z));
    return [(x * c + z * s) / d, (z * c - x * s) / d];
  }
  var opened = null;
  addEventListener(
    "click",
    (e) => {
      var _a, _b;
      const t = opened;
      opened = null;
      if (!t || e.timeStamp - t.at > 700 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 6) return;
      if (!((_b = (_a = e.target).closest) == null ? void 0 : _b.call(_a, "#veil"))) return;
      e.stopPropagation();
      e.preventDefault();
    },
    true
  );
  function tap(x, y) {
    var _a;
    opened = { x, y, at: performance.now() };
    const sim = runtime.sim, ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2 * x / innerWidth - 1, 1 - 2 * y / innerHeight), camera);
    const pos = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3());
    if (!pos || interfaceState.mode === "walk") return;
    if (interfaceState.mode === "city") {
      const c = sim.p.city, open = (page) => menu("city", void 0, void 0, page);
      const key2 = Math.hypot(pos.x - centre.x, pos.z - centre.z) < circus.ring ? "fountain" : Object.keys(grounds).find(
        (k) => Math.abs(grounds[k].x - pos.x) < blockSize.w / 2 + 2 && Math.abs(grounds[k].z - pos.z) < blockSize.d / 2 + 2
      );
      const i = pos.z > 270 && Math.abs(pos.x) < 80 ? 5 : districts.findIndex((d2) => d2.ground && d2.ground === key2);
      if (pos.x < -40 && pos.z < -9) open(portOpen(c) ? "trade" : c.built <= 2 ? "site-2" : void 0);
      else if (key2 in places) open("place-" + key2);
      else if (i >= c.built) open("site-" + i);
      else if (i >= c.leads.length) open(6 + i);
      else if (i >= 0 && i !== interfaceState.tracked.site) target({ ...cityCentre(i), site: i }, "city");
      else menu("city");
      return;
    }
    if (!sim.shifts.length) {
      menu("expand");
      return;
    }
    if (pos.z < -9 && (interfaceState.mode === "land" || interfaceState.mode === "shore" || !((_a = sim.p.shops[0]) == null ? void 0 : _a.beach))) {
      const key2 = coastAt(sim.p.shops[0], pos.x, pos.z);
      const s = sim.p.shops[0];
      if (s && !s[key2] && (!s.beach || s[coastAfter[key2]])) menu("item", 0, null, { key: key2 });
      else if ((s == null ? void 0 : s.beach) && interfaceState.mode === "shore") {
        follow2();
        routeTo(sim, pos);
      } else menu("shore", 0);
      return;
    }
    const v = originOf(pos.x, pos.z);
    if (v && !sim.shifts[v.id]) {
      menu("expand", void 0, void 0, v.id);
      return;
    }
    if (interfaceState.mode === "land") {
      if (v) {
        interfaceState.focus = v.id;
        if (isOpen(sim.p.shops[v.id])) menu("item", v.id, null, { key: "style" });
        else if (clearing(sim.p.shops[v.id])) target(v, "survey");
        else visit(v.id);
      }
      return;
    }
    const job = currentJob(sim);
    if (job) {
      const { pad: pad3, at } = siteFor(job);
      if (distance(pos, pad3) < 1.56 || distance(pos, at) < 1.2) {
        walkToJob(job);
        return;
      }
    }
    if (v && clearing(sim.p.shops[v.id])) {
      notify("Crew at work \xB7 Tap the gold marker");
      return;
    }
    if (v) {
      const top = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -1.04), new T.Vector3());
      const item = top && pickFixture(sim.p, sim.p.shops[v.id], top.x, top.z);
      if (item) {
        menu("item", v.id, null, item);
        return;
      }
    }
    let nearest = null, d = 28;
    for (const sh of sim.shifts)
      for (const w of sh.workers) {
        const ndc = new T.Vector3(w.x, 1, w.z).project(camera);
        const r = Math.hypot((ndc.x + 1) * innerWidth / 2 - x, (1 - ndc.y) * innerHeight / 2 - y);
        if (r < d && ndc.z < 1) {
          nearest = sh;
          d = r;
        }
      }
    if (nearest) {
      menu("team", nearest.v.id);
      return;
    }
    if (v) {
      const s = sim.p.shops[v.id], u = pos.x - v.x, t = pos.z - v.z;
      interfaceState.focus = v.id;
      if (hasLead(sim.p, s) && Math.abs(u + 8) < 1.3 && t < -5.2) {
        menu("hr");
        return;
      }
      for (const [x2, z] of fixturesAt(s, "kitchen")) {
        if (Math.abs(x2 - u) > 1.88) continue;
        if (t < z - 0.92) {
          target(spot(v, x2, z), "kitchen");
          return;
        }
        if (Math.abs(t - z) < 1.5) pos.z = v.z + z + 1.26;
      }
      for (const [x2, z] of fixturesAt(s, "counter"))
        if (Math.abs(x2 - u) < 1.91 && Math.abs(t - z) < 1.5)
          pos.z = v.z + z + (sim.player.z < v.z + z ? -1.26 : 1.26);
    }
    if (clearing(sim.p.shops[0])) return;
    if (interfaceState.mode !== "follow") follow2();
    sim.crossing = pos.z > 40.5;
    routeTo(sim, pos);
  }
  function wireCamera() {
    $("#land").onclick = () => interfaceState.mode === "follow" ? overview() : findPlayer();
    const canvas2 = $("canvas");
    $("#resultMark").innerHTML = icon("check");
    $("#resultSkip").innerHTML = icon("close");
    $("#completion").onclick = interrupt;
    let dismissTap = false;
    $("#return").onclick = findPlayer;
    $("#return").onpointerdown = (e) => {
      if (runtime.paused) return;
      if (interfaceState.away) return;
      release();
      follow2();
      canvas2.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, z: e.clientY });
      drag = { x: e.clientX, z: e.clientY, moved: false, handed: true };
    };
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.target.closest("#completion")) return;
        const interrupted = interrupt();
        if (e.target === canvas2) dismissTap = interrupted;
      },
      true
    );
    canvas2.onwheel = (e) => {
      e.preventDefault();
      if (!runtime.paused) interrupt();
      if (!runtime.paused) zoom(Math.exp(Math.sign(e.deltaY) * 0.134));
    };
    canvas2.onpointerdown = (e) => {
      if (runtime.paused || !$("#veil").hidden) return;
      audioOn();
      canvas2.setPointerCapture(e.pointerId);
      if (interfaceState.mode === "walk") return streetDown(e);
      pointers.set(e.pointerId, { x: e.clientX, z: e.clientY });
      if (pointers.size > 1) {
        pinch = distance(...pointers.values());
        twist = pointerAngle();
        drag = null;
        interfaceState.stick = [0, 0];
        $("#joystick").hidden = true;
        return;
      }
      drag = { x: e.clientX, z: e.clientY, moved: false };
    };
    canvas2.onpointermove = (e) => {
      if (interfaceState.mode === "walk") return streetMove(e);
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const point = { x: e.clientX, z: e.clientY };
      pointers.set(e.pointerId, point);
      if (pointers.size >= 2) {
        const d = distance(...pointers.values());
        const a = pointerAngle();
        if (d > 14 && pinch > 14) {
          zoom(pinch / d);
          rotate(Math.atan2(Math.sin(a - twist), Math.cos(a - twist)));
        }
        twist = a;
        pinch = d;
        return;
      }
      if (!drag || distance(point, drag) < 7 && !drag.moved) return;
      drag.moved = true;
      if (interfaceState.mode === "shore") {
        const f = visuals.radius * 0.83 / innerHeight;
        interfaceState.tracked.x = T.MathUtils.clamp(interfaceState.tracked.x + (prev.x - point.x) * f, -34, 36);
        interfaceState.tracked.z = T.MathUtils.clamp(interfaceState.tracked.z + (prev.z - point.z) * f, -36, -8);
      } else if (interfaceState.mode === "land" || interfaceState.mode === "city") {
        const f = visuals.radius * 0.83 / innerHeight, c = Math.cos(visuals.angle), s = Math.sin(visuals.angle);
        const dx = (prev.x - point.x) * f, dz = (prev.z - point.z) * f;
        const city = interfaceState.mode === "city", pt = city ? interfaceState.tracked : interfaceState.pan;
        pt.x = T.MathUtils.clamp(pt.x + dx * c + dz * s, city ? -150 : -38, city ? 150 : 38);
        pt.z = T.MathUtils.clamp(pt.z + dz * c - dx * s, city ? -35 : -18, city ? 300 : 66);
        if (city) pt.site = pt.z < -10 && pt.x < -40 ? 2 : pt.site === 2 ? -1 : pt.site;
      } else {
        if (!["follow", "walk"].includes(interfaceState.mode)) follow2();
        const d = Math.max(36, distance(point, drag));
        interfaceState.stick = [(point.x - drag.x) / d, (point.z - drag.z) / d];
        $("#joystick").hidden = false;
        $("#joystick").style.left = drag.x + "px";
        $("#joystick").style.top = drag.z + "px";
        $("#knob").style.transform = "translate(" + interfaceState.stick[0] * 29 + "px," + interfaceState.stick[1] * 29 + "px)";
      }
    };
    canvas2.onpointerup = (e) => {
      if (interfaceState.mode === "walk") return streetUp(e);
      const click = drag && !drag.moved && !drag.handed && pointers.size === 1;
      release();
      if (click && !dismissTap) tap(e.clientX, e.clientY);
    };
    canvas2.onpointercancel = (e) => interfaceState.mode === "walk" ? streetUp(e) : release();
    window.onkeydown = (e) => {
      const k = e.key.toLowerCase();
      if (k === "r") rotate(-yaw);
      if (interfaceState.mode === "walk" && (k === "q" || k === "e")) visuals.angle += k === "e" ? -0.26 : 0.26;
      else if (k === "q" || k === "e") rotate((k === "e" ? 1 : -1) * Math.PI / 12);
      if (interrupt() && k === "escape") return;
      if (k === "escape") {
        if (!$("#veil").hidden) $("#dismiss").click();
        else if (interfaceState.mode !== "follow") follow2();
        else menu("pause");
        return;
      }
      if (!$("#veil").hidden) return;
      if (k === "=" || k === "+" || k === "-") zoom(k === "-" ? 1.2 : 1 / 1.2);
      if (["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"].includes(k) && !["follow", "walk"].includes(interfaceState.mode))
        follow2();
      interfaceState.keys[k] = true;
    };
    window.onkeyup = (e) => interfaceState.keys[e.key.toLowerCase()] = false;
  }

  // src/main.js
  function effect(key2, at, value) {
    var _a;
    if (key2 === "started" || key2 === "helped") {
      store(runtime);
      if (key2 === "helped" && !at.starter) notify("Area cleared \xB7 \u2212" + value + " seconds");
      return;
    }
    if (key2 === "fund" || key2 === "built") {
      store(runtime);
      if (key2 === "built" && at.auto) {
        if (interfaceState.focus === at.id) notify(venues[at.id].name + " \xB7 " + at.name + " is ready");
      } else if (key2 === "built") enqueueCompletion(runtime.sim, at, value);
      return;
    }
    if (key2 === "keeper") {
      store(runtime);
      notify(at.manager + " now runs " + at.name + " \xB7 Small upgrades happen automatically");
      applaud();
      return;
    }
    if (key2 === "upkeep") {
      store(runtime);
      if (interfaceState.focus === at.id) notify(venues[at.id].manager + " started " + at.name + " \xB7 " + money(value));
      return;
    }
    if (key2 === "cargo") {
      store(runtime);
      applaud();
      notify(
        at.type === "export" ? "Export complete \xB7 " + money(value) + " in the till" : "West Port \xB7 " + value + " spice sacks received"
      );
      return;
    }
    if (key2 === "place") {
      store(runtime);
      applaud(true);
      burst(36);
      notify(places[at].title + " is open \xB7 " + money(places[at].yield) + " every 30s");
      return;
    }
    if (key2 === "night" || key2 === "day") {
      notify(key2 === "night" ? "Night rush \xB7 More guests are coming" : "Good morning \xB7 Back to daytime");
      return;
    }
    if (key2 === "level") {
      const unlock = {
        2: "More tables available",
        3: "Hire a manager after your server",
        4: "VIP guests can now visit \xB7 HR hiring open",
        8: "Another recruitment slot unlocked",
        9: "Courier service is open"
      };
      notify(unlock[value] || "New milestone \xB7 Check your next task");
      applaud(true);
    } else if (key2 === "collect") {
      notify(money(value) + " collected");
      burst(10);
    } else if (key2 === "delivery") {
      notify(
        "Courier \xB7 " + money(value) + (((_a = runtime.progress.shops[at.id]) == null ? void 0 : _a.ceo) ? " sent to wallet" : " in the till")
      );
    }
  }
  runtime.restart = (p) => {
    runtime.progress = p;
    runtime.sim = initialize(p, effect);
    runtime.time = 0;
    visuals.radius = 0;
  };
  runtime.restart(load());
  startQuality(runtime.progress);
  if (runtime.progress.imported) {
    notify("Previous earnings and refit credit transferred to Tawa House");
    delete runtime.progress.imported;
  }
  setup3();
  wireHUD();
  wireCamera();
  wireMinimap();
  wireStreet();
  wireTaps();
  wireTest();
  document.addEventListener("pointerdown", audioOn, { passive: true });
  document.addEventListener("keydown", audioOn);
  var away = Date.now() - (runtime.progress.stamp || Date.now());
  function engagement(sim) {
    const p = sim.p, fresh2 = refreshGoals(p);
    if (!goalsOpen(p)) return;
    const c = club(p), rank2 = cityRank(p);
    if (c.rank === void 0) c.rank = rank2;
    else if (rank2 > c.rank) {
      c.rank = rank2;
      notify(
        "City rank " + rank2 + " \xB7 " + ranks[rank2 - 1][0] + (streetOpen(p) ? " \xB7 Street view open" : "")
      );
      applaud(true);
      burst(36);
    } else if (fresh2)
      notify((sim.time < 5 && away > 36e5 ? "Welcome back \xB7 " : "") + "Three new goals today");
  }
  var suspended = document.hidden;
  var last2 = 0;
  var hudAt = 0;
  var saveAt = 0;
  function frame4(now) {
    const elapsed = last2 ? Math.max(0, (now - last2) / 1e3) : 0;
    const dt = Math.min(0.15, elapsed);
    last2 = now;
    if (suspended || document.hidden) return requestAnimationFrame(frame4);
    if (testing()) {
      drawTest(elapsed);
      return requestAnimationFrame(frame4);
    }
    if (runtime.paused && canvasState.stale) {
      canvasState.stale = false;
      draw2(runtime.sim, 0);
    }
    if (runtime.paused && !document.hidden && now >= hudAt) {
      updatePanel();
      hudAt = now + 180;
    }
    if (!document.hidden && !runtime.paused) {
      const sim = runtime.sim;
      sim.now += Math.max(0, elapsed - dt);
      const stick = axes(), walking2 = interfaceState.mode === "walk";
      sim.stick = walking2 ? [0, 0] : stick;
      sim.unlimited = runtime.unlimited;
      const steps = Math.max(1, Math.ceil(dt / 0.032));
      for (let i = 0; i < steps; i++) tick(sim, dt / steps);
      runtime.time = sim.time;
      if (walking2) {
        interfaceState.walker.fast = interfaceState.walker.run || !!interfaceState.keys.shift;
        strollStep(sim, interfaceState.walker, stick, dt);
        const { nearby: nearby2, place: place4 } = interfaceState.walker, sight = place4 ?? nearby2, tip = greet(sim.p, sight);
        if (tip) {
          notify(sightName(sight) + " \xB7 Visit bonus " + money(tip));
          burst(12);
        }
      }
      applyQuality();
      measure(elapsed);
      cameraStep(sim, dt);
      if (now >= hudAt) {
        engagement(sim);
        hud(sim);
        drawStreet(sim);
        if (!walking2) drawMinimap(sim);
        hudAt = now + 110;
      }
      canvasState.stale = false;
      draw2(sim, dt);
      drawMarkers(sim);
      if (interfaceState.mode === "walk") drawMinimap(sim);
      if (now >= saveAt) {
        store(runtime);
        saveAt = now + 5e3;
      }
    }
    requestAnimationFrame(frame4);
  }
  function persist() {
    interfaceState.keys = {};
    release();
    store(runtime);
  }
  function suspend() {
    suspended = true;
    audioOff();
    persist();
  }
  function resume() {
    if (!document.hidden) {
      last2 = 0;
      suspended = false;
      canvasState.stale = true;
      if (interfaceState.audioContext) audioOn();
    }
  }
  window.save = suspend;
  window.resumeGame = resume;
  window.onpagehide = suspend;
  window.onpageshow = resume;
  window.onblur = suspend;
  window.onfocus = resume;
  document.onvisibilitychange = () => document.hidden ? suspend() : resume();
  hud(runtime.sim);
  requestAnimationFrame(frame4);
})();
