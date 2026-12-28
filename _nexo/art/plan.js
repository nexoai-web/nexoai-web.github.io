const modes = {
  "2d": "2D · Кино",
  diorama: "2.5D · Диорама",
  "3d": "3D · PBR",
  low: "Low-poly",
  voxel: "Воксели",
};
const views = {
  front: "Спереди",
  quarter: "Три четверти",
  side: "Сбоку",
  high: "С высоты",
  close: "Крупно",
  low: "Снизу",
};
const modeRE = {
  voxel: /воксел|voxel/,
  low: /low[ -]?poly|низкополигон/,
  diorama: /диорам|параллакс|2[.,]5[дd]|diorama/,
  "3d": /3[дd]|трехмер|объемн|pbr|фотореал/,
  "2d": /2[дd]|плоск/,
};
const viewRE = {
  quarter: /три четверти|три четверт[ия]|3\/4|three.quarter/,
  side: /сбоку|боков|side view/,
  high: /с высот|птичь|сверху|aerial|from above/,
  close: /крупн.{0,6}план|поближе|close.up/,
  low: /снизу|from below/,
  front: /спереди|анфас|front view/,
};
const styles = {
  pixel: /пиксел|pixel/,
  anime: /аниме|anime|toon/,
  neon: /неон|neon|киберпанк|cyberpunk/,
  watercolor: /акварел|watercol/,
  sketch: /карандаш|sketch/,
  cinema: /кино|реалист|cinematic|photoreal/,
};
const mats = {
  gold: /золот|gold/,
  ice: /ледян|ледов|icy|frost/,
  fire: /огнен|огнем|fiery|fire\b/,
  glass: /стекл|glass/,
  neon: /неон|neon/,
  metal: /металл|metal/,
  matte: /матов|matte/,
};
const choose = (map, q) => Object.keys(map).find((k) => map[k].test(q));
const registry = new Map();
function register(type, re, paint) {
  if (
    !/^[a-z][\w-]*$/i.test(type) ||
    !(re instanceof RegExp) ||
    typeof paint !== "function"
  )
    throw TypeError("Нужны id, RegExp и функция рисования");
  registry.set(type, {
    re: new RegExp(re.source, re.flags.replace(/[gy]/g, "")),
    paint,
  });
}
const ground = {
  canyon: /каньон|canyon/,
  crater: /кратер|crater|на марсе|on mars/,
  ice: /(?:^| )лед(?: |$)|замерзш|ледян.{0,4}(?:озер|мор)|frozen|ice lake/,
  sparks: /искр|светляч|firefl|sparks/,
  storm: /шторм|storm/,
  space: /космос|в космосе|орбит|space\b|orbit/,
  smoke: /дым(?:а|ом|$| )|smoke/,
};
const extra = {
  crystal: /кристалл|crystal/,
  ship: /звездолет|космолет|spaceship|starship|космическ[а-я]* корабл/,
};
const mainKeys =
  "cat dog fox person car robot rocket heart sail cabin lighthouse planet".split(
    " ",
  );
const clone = (x) => JSON.parse(JSON.stringify(x));
function graph(s) {
  s.mode ??= "2d";
  s.camera ??= "front";
  s.style ??= "cinema";
  s.objects ??= {};
  s.biome = s.objects.island
    ? "island"
    : [
        "city",
        "canyon",
        "crater",
        "desert",
        "mountain",
        "wood",
        "space",
        "water",
      ].find((k) => s[k]) || (s.objects.island ? "island" : "plain");
  s.weather = [
    "snow",
    "rain",
    "fog",
    "storm",
    "clouds",
    "aurora",
    "sparks",
    "smoke",
  ].filter((k) => s[k]);
  s.light = { time: s.time, moon: !!s.moon, sun: !!s.sun };
  const types = [
    ...new Set([...mainKeys.filter((k) => s[k]), ...Object.keys(s.objects)]),
  ];
  // The island is terrain. A planet is placed behind the subjects, outside their row.
  const row = types.filter((k) => k !== "planet" && k !== "island");
  const widths = row.map(
    (k) =>
      (({ dragon: 5.7, castle: 4.7, fox: 3.3 })[k] || 2.9) *
      (s.nodes?.find((n) => n.type === k)?.scale || 1),
  );
  const span = widths.reduce((sum, w) => sum + w, 0);
  s.nodes = types.map((type) => {
    const prev = s.nodes?.find((n) => n.type === type),
      side = s.objects[type]?.side;
    const i = row.indexOf(type);
    const x = side
      ? side * 10
      : i < 0
        ? 0
        : (widths.slice(0, i).reduce((sum, w) => sum + w, 0) +
            widths[i] / 2 -
            span / 2) *
          Math.min(1, 10 / span);
    const y =
      type === "planet"
        ? row.length
          ? 5.8
          : 4.1
        : ["rocket", "ship", "airplane", "balloon"].includes(type)
          ? 1.35
          : 0;
    const z =
      type === "planet"
        ? -5
        : row.length > 1 && ["castle", "tower", "cabin"].includes(type)
          ? -1.6
          : 0;
    return {
      id: type + "-1",
      type,
      position: [x, y, z],
      rotation: prev?.rotation || [0, 0, 0],
      scale: prev?.scale || 1,
      color: prev?.color ?? (s.nodes?.length ? "" : s.color) ?? "",
      material: prev?.material || "matte",
      effects: prev?.effects || [],
    };
  });
  const planet = s.nodes.find((n) => n.type === "planet");
  const anchor = s.nodes.find((n) => n.type === s.above);
  if (planet && anchor && planet !== anchor)
    planet.position[0] = anchor.position[0] * 0.91;
  return s;
}
function plan(raw, last, turns = []) {
  const q = tidy(raw),
    old = last?.scene;
  if (
    !q.startsWith("/") &&
    /не (?:надо )?(?:на)?рис|как (?:мне |можно |научиться )?(?:на)?рисовать|напиши.{0,25}(?:код|програм|функц|скрипт|игру|сайт)|на (?:python|js|javascript|питоне)|в (?:html|css)|объясни|расскажи|write (?:a |the )?(?:function|code)/.test(
      q,
    )
  )
    return;
  const undo = /^(?:отмен[аи]|назад$|undo)/.test(q),
    redo = /^(?:верни последнее|повторить действие|вперед$|redo)/.test(q);
  if (old && (undo || redo)) {
    const states = turns
      .map((t) => t.meta?.scene)
      .filter((s) => s && s.seed === old.seed && !s.replay);
    const idx = states.findIndex((s) => s.rev === old.rev);
    const next = redo
      ? states[idx + 1]
      : states.find((s) => s.rev === old.parent);
    if (!next || (!redo && !old.parent) || (redo && next.parent !== old.rev))
      return response("art", "Нет другого шага", undefined, {
        scene: { ...old, replay: true },
      });
    return response(
      "art",
      undo ? "Изменение отменено" : "Изменение возвращено",
      undefined,
      { scene: { ...clone(next), replay: true } },
    );
  }
  const mode = choose(modeRE, q),
    view = choose(viewRE, q),
    style = choose(styles, q);
  const explicit =
    /нарисуй|рисуй|изобрази|нарисовать|изобразить|(?:создай|сгенерируй|сделай|хочу|покажи).{0,35}(?:картин|изображ|рисунок|иллюстрац|арт|фото|сцен|модель|3d)|^\/(?:art|image|photo|фото)|^(?:draw|paint|picture of|render|generate (?:an? )?image)|^(?:фото|картинка|рисунок|изображение|иллюстрация|пейзаж)(?:\s|:|$)/.test(
      q,
    );
  const edit =
    old &&
    (!explicit || /перерисуй|нарисуй еще/.test(q)) &&
    /^(?:(?:теперь|а|и|давай|пожалуйста)[ ,]+)*(?:сними шарф|размой фон|переключ|сделай|поменяй|добавь|убери|удали|без |замени|поверни|ракурс|вид |камера|измен|перерисуй|нарисуй еще|пусть|еще|другой вариант|человека?$|ночью|на закате|днем|горизонтал|вертикал|квадрат|add |remove |make |switch |replace |change |turn |zoom |в 3d)/.test(
      q,
    );
  if (
    !explicit &&
    !edit &&
    !(old && (view || mode || style) && q.length < 35) &&
    !(mode && /^(?:3[dд]|2[dд]|voxel|low.poly|диорама)/.test(q))
  )
    return;
  if (
    !explicit &&
    /(?:код|список|программу|сайт|калькулятор|игру|задачу|функцию|таблицу|текст|рассказ|пример|стих|письмо|html|python|javascript|website|function)/.test(
      q,
    )
  )
    return;
  const update = (old && !explicit) || edit;
  const s = update
    ? clone(old)
    : {
        seed: crypto.getRandomValues(new Uint32Array(1))[0] || 1,
        shape: "wide",
        objects: {},
        color: "",
      };
  s.parent = update ? old.rev : null;
  s.rev = uid();
  delete s.replay;
  if (/другой вариант|еще вариант/.test(q))
    s.seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const all = {
    ...nexoArtBase.features,
    ...catalog,
    ...extra,
    ...ground,
    ...Object.fromEntries([...registry].map(([k, v]) => [k, v.re])),
  };
  const hits = [];
  for (const [k, re] of Object.entries(all)) {
    const m = q.match(re);
    if (!m) continue;
    const pre = q.slice(0, m.index).trim(),
      remove =
        /(?:без|убери|удали|вместо|замени|remove|without|replace)(?:\s+[а-яa-z]+)?$/.test(
          pre,
        ) && !/(?: на| with)$/.test(pre);
    if (
      Object.hasOwn(catalog, k) ||
      Object.hasOwn(extra, k) ||
      registry.has(k)
    ) {
      if (remove) delete s.objects[k];
      else
        s.objects[k] = {
          side: /слева|left/.test(q)
            ? -0.25
            : /справа|right/.test(q)
              ? 0.25
              : s.objects[k]?.side || 0,
        };
    } else s[k] = !remove;
    if (!remove) hits.push(k);
  }
  if (!hits.length && !update && !mode && !view && !style)
    return response(
      "help",
      "Пока не узнаю сюжет. Попробуйте «Нарисуй 3D-дракона в снежных горах».",
    );
  if (
    s.objects.ship &&
    /(?:убери|удали|без|remove) (?:космический )?(?:корабль|ship)/.test(q)
  )
    delete s.objects.ship;
  if (s.objects.ship || (s.sail && /орбит|косм|space|orbit/.test(q))) {
    s.objects.ship = {};
    s.sail = false;
    s.rocket = false;
    s.space = s.stars = true;
  }
  if (
    s.sail ||
    s.lighthouse ||
    s.ice ||
    s.storm ||
    s.objects.island ||
    s.objects.fish ||
    s.objects.whale ||
    s.objects.bridge
  )
    s.water = true;
  if (s.storm && s.rain !== false) s.rain = true;
  if (s.objects.waterfall) s.mountain = true;
  if (s.crater) {
    s.desert = true;
    s.mars = /марс|mars/.test(q) || s.mars;
  }
  if (s.space || s.objects.blackhole) s.stars = true;
  if (s.city && /средневек|medieval/.test(q)) s.medieval = true;
  if (s.suit && s.person == null) s.person = true;
  if (s.person === false) s.suit = false;
  if (/фото|photo/.test(q)) s.photo = true;
  s.time =
    nexoArtBase.times.find(([, r]) => r.test(q))?.[0] ||
    (hits.some((k) =>
      [
        "aurora",
        "moon",
        "stars",
        "space",
        "planet",
        "ship",
        "blackhole",
      ].includes(k),
    ) || style === "neon"
      ? "night"
      : s.time || (s.sun ? "day" : "sunset"));
  s.shape = /квадрат|1:1|square/.test(q)
    ? "square"
    : /вертикал|9:16|portrait/.test(q)
      ? "tall"
      : /горизонтал|16:9|wide/.test(q)
        ? "wide"
        : s.shape;
  s.mode =
    mode ||
    ((view || s.objects.ship || s.objects.crystal || s.canyon || s.ice) &&
    (!update || view) &&
    (!s.mode || s.mode === "2d")
      ? "3d"
      : s.mode);
  if (view || mode) {
    s.camera = view || s.camera;
    delete s.eye;
  }
  if (style) s.style = style;
  if (/размой фон|размытый фон|мягкий фон|blur background/.test(q)) s.focus = 1;
  if (/боке|bokeh/.test(q)) s.focus = 2;
  if (/четкий фон|резкий фон|без размытия|sharp background/.test(q))
    s.focus = 0;
  const scarf = q.match(/(?:[а-яa-z]+[ -])?(?:шарф[а-я]*|scarf)/);
  let subject = q;
  if (scarf && s.fox) {
    const swatch = nexoArtBase.colors.find(([, r]) => r.test(scarf[0]))?.[0];
    const remove =
      /(?:убери|сними|удали|без|remove|without) (?:[а-яa-z]+ )?(?:шарф|scarf)/.test(
        q,
      );
    s.scarf = remove ? null : swatch || s.scarf || "#b41635";
    if (swatch) subject = q.replace(scarf[0], "");
    if (update && /шарф[а-я]* (?:на )?[а-я]+/.test(q) && !swatch && !remove) {
      const after = q.split(/шарф[а-я]*/)[1];
      const dye = nexoArtBase.colors.find(([, r]) => r.test(after))?.[0];
      if (dye) {
        s.scarf = dye;
        subject = q.split(/шарф[а-я]*/)[0];
      }
    }
  }
  const pickColor = (text) =>
    nexoArtBase.colors.find(([, r]) => r.test(text))?.[0];
  const color = pickColor(subject);
  graph(s);
  const targets = s.nodes.filter((n) => hits.includes(n.type));
  const mentions = targets
    .map((n) => ({ type: n.type, at: subject.search(all[n.type]) }))
    .filter((m) => m.at >= 0)
    .sort((a, b) => a.at - b.at);
  const planetIndex = mentions.findIndex((m) => m.type === "planet");
  if (planetIndex > 0) {
    const previous = mentions[planetIndex - 1];
    if (
      /над (?:ним|ней|ними)|above (?:it|them)/.test(
        subject.slice(previous.at, mentions[planetIndex].at),
      )
    )
      s.above = previous.type;
  }
  // Bind adjectives before each noun. Allow trailing modifiers in edits such as
  // “сделай дракона красным, а замок белым”.
  function attributes(type) {
    if (mentions.length < 2) return subject;
    const i = mentions.findIndex((m) => m.type === type);
    if (i < 0) return "";
    const at = mentions[i].at;
    const before = subject
      .slice(i ? mentions[i - 1].at : 0, at)
      .split(/[,;.!?]|\s+(?:и|а|and|but|на|рядом|с|with)\s+/)
      .pop();
    const after = subject
      .slice(at, mentions[i + 1]?.at)
      .split(/[,;.!?]|\s+(?:на|рядом|с|with|и|а|and|but)\s+/)[0];
    return before + " " + (update || i === mentions.length - 1 ? after : "");
  }
  for (const n of targets.length ? targets : s.nodes) {
    const attrs = attributes(n.type),
      color = pickColor(attrs),
      mat = choose(mats, attrs);
    if (color) n.color = color;
    if (mat) {
      n.material = mat;
      n.effects = ["fire", "ice", "neon"].includes(mat) ? [mat] : [];
    }
    n.scale = /гигант|огром|giant|huge/.test(attrs)
      ? 1.6
      : /крошеч|tiny/.test(attrs)
        ? 0.45
        : /больше|bigger|larger/.test(attrs)
          ? Math.min(2.4, n.scale * 1.3)
          : /меньше|smaller/.test(attrs)
            ? Math.max(0.25, n.scale * 0.75)
            : n.scale;
  }
  if (color && (!targets.length || (!update && targets.length === 1)))
    s.color = color;
  if (/черно.бел|монохром|black and white/.test(q)) s.mono = true;
  if (/цветн|in color/.test(q)) s.mono = false;
  if (s.mars && !/планет|planet/.test(q)) s.planet = false;
  graph(s);
  return response("art", "Иллюстрация Nexo Art", undefined, { scene: s });
}
