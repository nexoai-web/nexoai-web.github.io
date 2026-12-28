function sprite(n, s) {
  const cv = canvas(1024, 1024),
    c = cv.getContext("2d", { willReadFrequently: true }),
    k = n.type;
  const data = { ...s, color: n.color };
  for (const key of mainKeys) data[key] = key === k;
  if (registry.has(k)) registry.get(k).paint(c, 1024, 1024, n, s);
  else {
    c.scale(2, 2);
    if (k === "crystal") {
      c.translate(256, 256);
      for (let i = -2; i <= 2; i++) {
        c.fillStyle = i % 2 ? "#daffff" : n.color || "#49cbea";
        c.beginPath();
        c.moveTo(0, -195);
        c.lineTo(i * 48, 0);
        c.lineTo(0, 194);
        c.lineTo((i + 1) * 48, 0);
        c.fill();
      }
    } else if (k === "ship") {
      data.rocket = true;
      paintOriginal(c, "rocket", data);
    } else paintOriginal(c, k, data);
  }
  return cv;
}
function relief(cv, quality) {
  const sz = 256,
    out = canvas(sz, sz),
    ctx = out.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(cv, 0, 0, sz, sz);
  const im = ctx.getImageData(0, 0, sz, sz),
    d = im.data,
    h = new Float32Array(sz * sz);
  for (let i = 0; i < h.length; i++)
    h[i] =
      (d[4 * i + 3] / 255) *
      (0.35 +
        (0.65 * (d[4 * i] * 0.3 + d[4 * i + 1] * 0.6 + d[4 * i + 2] * 0.1)) /
          255);
  for (let r = 0; r < 4; r++) {
    const tmp = h.slice();
    for (let i = sz; i < h.length - sz; i++)
      h[i] =
        (tmp[i] + tmp[i - 1] + tmp[i + 1] + tmp[i - sz] + tmp[i + sz]) * 0.2;
  }
  for (let i = 0; i < h.length; i++) {
    const v = V(
      ((h[i - 1] || 0) - (h[i + 1] || 0)) * 5,
      ((h[i + sz] || 0) - (h[i - sz] || 0)) * 5,
      1,
    ).normalize();
    d[i * 4] = 128 + 127 * v.x;
    d[i * 4 + 1] = 128 + 127 * v.y;
    d[i * 4 + 2] = 128 + 127 * v.z;
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(3.2, 3.2, quality, quality),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setZ(
      i,
      0.44 *
        h[
          Math.round((255 * (i % (quality + 1))) / quality) +
            256 * Math.round((255 * Math.floor(i / (quality + 1))) / quality)
        ],
    );
  geo.computeVertexNormals();
  return [
    geo,
    new T.MeshStandardMaterial({
      map,
      normalMap: new T.CanvasTexture(out),
      side: T.DoubleSide,
      alphaTest: 0.32,
      roughness: 0.65,
    }),
  ];
}
function grade(cv, s) {
  const W = cv.width,
    H = cv.height,
    c = cv.getContext("2d", { willReadFrequently: true }),
    tmp = canvas(W, H),
    t = tmp.getContext("2d", { willReadFrequently: true });
  t.drawImage(cv, 0, 0);
  c.save();
  if (s.style === "pixel") {
    const step = Math.max(2, Math.round(W / 224));
    t.drawImage(cv, 0, 0, W / step, H / step);
    c.imageSmoothingEnabled = false;
    c.drawImage(tmp, 0, 0, W / step, H / step, 0, 0, W, H);
  } else {
    c.filter =
      {
        watercolor: "blur(1.6px) saturate(.8) contrast(1.13)",
        anime: "contrast(1.35) saturate(1.4)",
        neon: "contrast(1.1) saturate(1.9) hue-rotate(15deg)",
        sketch: "grayscale(1) contrast(1.4)",
      }[s.style] || "contrast(1.03)";
    c.drawImage(tmp, 0, 0);
    t.filter = "brightness(.74) contrast(4)";
    t.drawImage(cv, 0, 0);
    c.globalCompositeOperation = "screen";
    c.globalAlpha = s.style === "neon" ? 0.4 : 0.16;
    c.filter = "blur(" + Math.round(W / 80) + "px)";
    c.drawImage(tmp, 0, 0);
  }
  c.restore();
  const v = c.createRadialGradient(
    W / 2,
    H * 0.43,
    H * 0.15,
    W / 2,
    H * 0.5,
    Math.hypot(W, H) * 0.57,
  );
  v.addColorStop(0, "#0000");
  v.addColorStop(1, "#0a0b244d");
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
  return cv;
}
function render(scene, w, h) {
  const s = graph(clone(scene)),
    cv = nexoArtBase.render({ ...s, separate: true, outW: w, outH: h }),
    c = cv.getContext("2d", { willReadFrequently: true }),
    W = cv.width,
    H = cv.height,
    S = Math.min(W, H);
  const nodes = s.nodes.filter(
    (n) => !["sail", "cabin", "lighthouse", "planet"].includes(n.type),
  );
  for (const n of nodes) {
    const tex = sprite(n, s),
      size = (S * 0.59 * n.scale) / Math.max(1, nodes.length * 0.42),
      x = W * (0.5 + n.position[0] * 0.105),
      y = H * (0.72 - n.position[1] * 0.21);
    c.save();
    c.translate(x, y);
    if (s.water) {
      c.save();
      c.translate(0, size * 0.48);
      c.scale(1, -0.58);
      c.globalAlpha = 0.35;
      for (let i = 0; i < 256; i++)
        c.drawImage(
          tex,
          0,
          4 * i,
          1024,
          4,
          -size / 2 + Math.sin(i * 0.72) * size * 0.012,
          size * (i / 256 - 0.5),
          size,
          size / 256 + 1,
        );
      c.restore();
    } else if (!n.position[1]) {
      c.save();
      c.translate(0, size * 0.42);
      c.transform(1, 0, s.time === "day" ? -0.44 : 0.9, -0.24, 0, 0);
      c.filter = "brightness(0) blur(4px)";
      c.globalAlpha = 0.38;
      c.drawImage(tex, -size / 2, -size / 2, size, size);
      c.restore();
    }
    c.shadowColor = s.time === "night" ? "#9aeaff" : "#ffe6ad";
    c.shadowBlur = size * 0.018;
    c.shadowOffsetX = -size * 0.009;
    c.drawImage(tex, -size / 2, -size / 2, size, size);
    c.restore();
  }
  if (s.snow || s.sparks) {
    let r = random(s.seed);
    c.save();
    c.filter = "blur(3px)";
    c.fillStyle = s.snow ? "#ffffff99" : "#ffd765cc";
    for (let j = 0; j < 46; j++) {
      c.beginPath();
      c.arc(W * r(), H * r(), S * (0.003 + r() * 0.008), 0, 7);
      c.fill();
    }
    c.restore();
  }
  if (s.mono) {
    c.filter = "grayscale(1)";
    c.drawImage(cv, 0, 0);
    c.filter = "none";
  }
  return grade(cv, s);
}
