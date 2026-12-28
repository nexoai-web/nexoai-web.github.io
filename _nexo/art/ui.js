let active, renderer;
const dims = (s, w) =>
  s.shape === "square"
    ? [w, w]
    : s.shape === "tall"
      ? [Math.round((w * 9) / 16), w]
      : [w, Math.round((w * 9) / 16)];
function save(blob, name) {
  if (!blob) return toast("Не удалось сохранить файл");
  const url = URL.createObjectURL(blob),
    a = el("a", "");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 12000);
}
function show(body, source) {
  const s = graph(clone(source)),
    root = el("div", "", "nexo-scene"),
    toolbar = el("div", "", "nexo-bar"),
    status = el("small", ""),
    cv = canvas(...dims(s, 800));
  body.append(root);
  root.append(cv, toolbar, status);
  cv.tabIndex = 0;
  cv.setAttribute(
    "aria-label",
    "Иллюстрация Nexo Art. В 3D перетащите для поворота, прокрутите для приближения.",
  );
  const ctx = cv.getContext("2d");
  const button = (text, action) => {
    const b = el("button", text);
    b.type = "button";
    b.onclick = action;
    toolbar.append(b);
    return b;
  };
  function select(label, values, selected, change) {
    const f = el("select", "");
    f.setAttribute("aria-label", label);
    for (const [k, v] of Object.entries(values)) f.add(new Option(v, k));
    f.value = selected;
    f.onchange = () => change(f.value);
    toolbar.append(f);
    return f;
  }
  let gpu,
    controls,
    raf,
    animating = false,
    time = 0,
    stamp = 0,
    rendered = false,
    quality = small() ? 640 : 1000;
  function commit() {
    const t = saved.chats
      .flatMap((c) => c.turns)
      .findLast((t) => t.meta?.scene?.rev === s.rev && s.rev);
    if (t) {
      t.meta.scene = clone(s);
      persist();
    }
  }
  const mode = select("Режим", modes, s.mode, (v) => {
    s.mode = v;
    refresh();
    commit();
  });
  const view = select("Камера", views, s.camera, (v) => {
    s.camera = v;
    delete s.eye;
    if (s.mode === "2d") s.mode = "3d";
    refresh();
    commit();
  });
  const focus = select(
    "Резкость фона",
    { auto: "Автофокус", 0: "Чёткий фон", 1: "Мягкий фон", 2: "Боке" },
    String(s.focus ?? "auto"),
    (v) => {
      if (v === "auto") delete s.focus;
      else s.focus = +v;
      if (gpu) paint();
      else refresh();
      commit();
    },
  );
  const play = button("Оживить", () => {
    if (!gpu) refresh();
    if (!gpu) return;
    animating = !animating;
    play.textContent = animating ? "Пауза" : "Оживить";
    request();
  });
  const size = select(
    "Разрешение",
    { 1920: "HD", 3840: "4K" },
    "1920",
    () => {},
  );
  button("Скачать PNG", () => {
    try {
      const [w, h] = dims(s, +size.value);
      if (s.mode !== "2d" && !gpu) refresh();
      if (gpu) {
        if (Math.max(w, h) > renderer.capabilities.maxTextureSize)
          throw Error("Размер недоступен");
        const out = canvas(w, h);
        try {
          gpu.draw(time, w, h);
          out.getContext("2d").drawImage(renderer.domElement, 0, 0);
        } finally {
          paint();
        }
        out.toBlob((b) => save(b, "Nexo-" + w + "x" + h + ".png"));
      } else
        render(s, w, h).toBlob((b) => save(b, "Nexo-" + w + "x" + h + ".png"));
    } catch (err) {
      status.textContent = "Не удалось сохранить. Выберите HD.";
    }
  });
  button("JSON", () =>
    save(
      new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }),
      "Nexo-scene.json",
    ),
  );
  function paint() {
    const [w, h] = dims(s, quality);
    gpu.draw(time, w, h);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    ctx.drawImage(renderer.domElement, 0, 0);
    rendered = true;
  }
  function request() {
    if (!raf && gpu) raf = requestAnimationFrame(loop);
  }
  function loop(now) {
    raf = 0;
    if (!gpu || !root.isConnected) {
      stop();
      return;
    }
    if (animating) {
      if (now - stamp < 33) {
        request();
        return;
      }
      time += Math.min(0.1, (now - stamp) * 0.001);
      stamp = now;
    }
    const t = performance.now();
    paint();
    if (performance.now() - t > 90 && quality > 520)
      quality = Math.floor(quality * 0.8);
    if (animating) request();
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    controls?.dispose();
    gpu?.dispose();
    controls = gpu = null;
    animating = false;
    play.textContent = "Оживить";
    cv.style.touchAction = "auto";
    if (active === stop) active = null;
  }
  function refresh() {
    stop();
    mode.value = s.mode;
    view.value = s.camera;
    status.textContent = "";
    focus.hidden = play.hidden = s.mode === "2d";
    if (s.mode !== "2d") {
      active?.();
      try {
        if (!renderer || renderer.getContext().isContextLost()) {
          const host = canvas(2, 2),
            gl = host.getContext("webgl2", {
              preserveDrawingBuffer: true,
              antialias: false,
            });
          if (!gl) throw Error("WebGL 2");
          renderer = new T.WebGLRenderer({
            canvas: host,
            context: gl,
            preserveDrawingBuffer: true,
          });
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = T.PCFSoftShadowMap;
        }
        active = stop;
        gpu = world(renderer, s, ...dims(s, quality));
        controls = new OrbitControls(gpu.camera, cv);
        controls.enablePan = false;
        controls.target.copy(gpu.target);
        controls.minDistance = 2;
        controls.maxDistance = 27;
        controls.maxPolarAngle = 1.69;
        if (s.mode === "diorama") {
          controls.minAzimuthAngle = -1.24;
          controls.maxAzimuthAngle = 1.24;
        }
        controls.update();
        controls.addEventListener("change", request);
        controls.addEventListener("end", () => {
          s.eye = gpu.camera.position.toArray();
          commit();
        });
        paint();
        status.textContent =
          "Потяните для поворота · Колесо или два пальца для приближения";
        return;
      } catch (e) {
        console.warn(e);
        stop();
        s.mode = mode.value = "2d";
        focus.hidden = play.hidden = true;
        status.textContent =
          "3D недоступно на этом устройстве. Показан рисунок 2D.";
      }
    }
    const image = small() ? render(s, ...dims(s, 864)) : render(s);
    cv.width = image.width;
    cv.height = image.height;
    ctx.drawImage(image, 0, 0);
    rendered = true;
  }
  cv.addEventListener("pointerdown", () => {
    if (!gpu && s.mode !== "2d") refresh();
  });
  const watch = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && !rendered) refresh();
      else if (!entry.isIntersecting && gpu) stop();
    }
  });
  watch.observe(root);
  root.nexoCleanup = () => {
    stop();
    watch.disconnect();
  };
}
new MutationObserver((records) => {
  for (const row of records)
    for (const e of row.removedNodes) {
      if (e.nodeType === 1) {
        e.nexoCleanup?.();
        e.querySelectorAll(".nexo-scene").forEach((n) => n.nexoCleanup?.());
      }
    }
}).observe(document.body, { childList: true, subtree: true });
const css = document.createElement("style");
css.textContent =
  ".nexo-scene{margin:10px 0;width:100%;max-width:780px;white-space:normal}.nexo-scene canvas{width:100%;max-height:62vh;object-fit:contain;display:block;border-radius:14px;background:#080e1a;cursor:grab}.nexo-bar{display:flex;gap:6px;flex-wrap:wrap;margin:9px 0}.nexo-bar button,.nexo-bar select{padding:8px 10px;border-radius:11px;background:#142742;border:1px solid #335174;color:#dfebfa;font:500 13px system-ui;cursor:pointer}.nexo-bar button:nth-last-child(2){color:#9dfadd;background:#08342e;border-color:#1e6357}.nexo-bar [hidden]{display:none}.nexo-scene small{color:#a7bacb;font-size:12px}";
document.head.append(css);
