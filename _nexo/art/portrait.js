// Shared by the facial surface and the smile so they remain in contact.
function foxMuzzle(x, y) {
  const v = y / 0.731,
    a = Math.abs(x),
    bell = (x, y) => Math.exp(-x * x - y * y);
  const u = x / (0.836 + 0.103 * bell(0, (v + 0.24) / 0.28)),
    f = Math.sqrt(Math.max(0, 1 - v * v - u * u));
  return (
    0.715 * f +
    T.MathUtils.smoothstep(f, 0, 0.54) *
      (0.235 * bell(x / 0.3, (y + 0.16) / 0.32) +
        0.244 * bell(x / 0.335, (y + 0.253) / 0.205) -
        0.041 * bell((a - 0.337) / 0.16, (y - 0.058) / 0.165) +
        0.073 * bell((a - 0.509) / 0.295, (y + 0.16) / 0.23))
  );
}
// One continuous surface from the nape to the nose. Coordinates are local to the head.
function foxSurface(fur, compact) {
  const g = new T.SphereGeometry(1, compact ? 72 : 120, compact ? 44 : 78);
  const pos = g.attributes.position,
    colors = [],
    white = C("#fff3d8");
  const bell = (x, y) => Math.exp(-x * x - y * y);
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i),
      f = pos.getZ(i),
      x = u * (0.836 + 0.103 * bell(0, (v + 0.24) / 0.28)),
      y = 0.731 * v;
    const a = Math.abs(x),
      front = T.MathUtils.smoothstep(f, 0, 0.54);

    const sockets = bell((a - 0.337) / 0.16, (y - 0.058) / 0.165);
    const z = f > 0 ? foxMuzzle(x, y) : 0.715 * f;
    pos.setXYZ(i, x, y, z);
    const border =
      -0.189 +
      0.193 * a +
      0.125 * a ** 3 +
      0.014 * bell(x / 0.19, 0) +
      0.015 * Math.sin(x * 63) * Math.sin(y * 63);
    const bib = 1 - T.MathUtils.smoothstep(y, border - 0.047, border + 0.047);
    const side = T.MathUtils.smoothstep(f, -0.17, 0.23);
    const tint = fur
      .clone()
      .multiplyScalar(1 - 0.48 * sockets * front + 0.09 * v);
    tint
      .lerp(white, bib * side)
      .lerp(
        white,
        0.51 * bell((a - 0.357) / 0.114, (y - 0.252) / 0.055) * front,
      );
    colors.push(tint.r, tint.g, tint.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
// Rounded outer rim, recessed inner ear and dark tip, using stacked oval sections.
function foxEar(fur, side) {
  const count = 32,
    levels = 21,
    xyz = [],
    colors = [],
    idx = [];
  for (let j = 0; j <= levels; j++) {
    const t = j / levels,
      w = 0.346 * (1 - t ** 1.42) ** 0.76 + 0.003;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2,
        u = Math.cos(a),
        v = Math.sin(a);
      let inset =
        T.MathUtils.smoothstep(v, 0.58, 0.86) *
        (1 - T.MathUtils.smoothstep(t, 0.65, 0.88));
      const z = 0.61 * w * v - 0.137 * inset;
      xyz.push(
        u * w + side * (0.21 * t + 0.077 * Math.sin(t * 2.7)),
        t * 0.887 - 0.28,
        z - 0.043 * t,
      );
      const tint = fur
        .clone()
        .lerp(C("#362022"), T.MathUtils.smoothstep(t, 0.52, 0.91));
      tint.lerp(C("#e87d72"), inset * 0.97);
      colors.push(tint.r, tint.g, tint.b);
      if (j) {
        const b = j * count + i,
          c = j * count + ((i + 1) % count);
        idx.push(b - count, b, c, c, c - count, b - count);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
function amberEyes() {
  const cv = canvas(256, 256),
    c = cv.getContext("2d", { willReadFrequently: true });
  const pigment = c.createRadialGradient(128, 115, 39, 128, 128, 124);
  pigment.addColorStop(0, "#ffb74c");
  pigment.addColorStop(0.79, "#924618");
  pigment.addColorStop(0.92, "#412032");
  pigment.addColorStop(1, "#130d1b");
  c.fillStyle = pigment;
  c.fillRect(0, 0, 256, 256);
  const r = random(9128);
  c.save();
  c.translate(128, 128);
  for (let i = 0; i < 180; i++) {
    c.rotate(0.03491);
    c.strokeStyle = i % 3 ? "#ffc58948" : "#1f0a255c";
    c.lineWidth = 0.5 + r() * 2;
    c.beginPath();
    c.moveTo(58 + r() * 24, 0);
    c.lineTo(95 + r() * 16, 0);
    c.stroke();
  }
  c.restore();
  const shade = c.createLinearGradient(0, 20, 0, 209);
  shade.addColorStop(0, "#140c1efa");
  shade.addColorStop(1, "#1b0b1600");
  c.fillStyle = shade;
  c.fillRect(0, 0, 256, 256);
  for (const [x, y, w, h, color] of [
    [128, 114, 64, 81, "#110e1b"],
    [113, 69, 64, 32, "#7eafdc46"],
    [84, 75, 20, 20, "#fffffb"],
    [166, 156, 10, 10, "#fff6dc"],
    [174, 183, 6, 6, "#ffe49e"],
  ]) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  }
  const texture = new T.CanvasTexture(cv);
  texture.colorSpace = T.SRGBColorSpace;
  const g = new T.SphereGeometry(1, 32, 20),
    uv = g.attributes.uv,
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    uv.setXY(i, 0.5 + 0.51 * p.getX(i), 0.5 + 0.51 * p.getY(i));
  return [g, new T.MeshBasicMaterial({ map: texture })];
}

// Ribbed knit with a separate border and a two-colour diamond repeat.
function knitScarf(color) {
  const cv = canvas(512, 128),
    c = cv.getContext("2d");
  c.fillStyle = color;
  c.fillRect(0, 0, 512, 128);
  c.fillStyle = "#ffecce";
  for (const y of [10, 19, 104, 113]) c.fillRect(0, y, 512, 4);
  for (let x = 0; x < 512; x += 64) {
    c.beginPath();
    c.moveTo(x + 4, 64);
    c.lineTo(x + 32, 31);
    c.lineTo(x + 60, 64);
    c.lineTo(x + 32, 97);
    c.closePath();
    c.fill();
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x + 17, 64);
    c.lineTo(x + 32, 46);
    c.lineTo(x + 47, 64);
    c.lineTo(x + 32, 82);
    c.fill();
    c.fillStyle = "#fff0ce";
    c.fillRect(x + 27, 59, 10, 10);
  }
  c.lineWidth = 2;
  for (let y = -8; y < 128; y += 8)
    for (let x = 0; x < 512; x += 8) {
      c.strokeStyle = "#13081451";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 4, y + 6);
      c.lineTo(x + 8, y);
      c.stroke();
      c.strokeStyle = "#ffedea3a";
      c.beginPath();
      c.moveTo(x + 1, y);
      c.lineTo(x + 4, y + 4);
      c.stroke();
    }
  const texture = new T.CanvasTexture(cv);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  texture.repeat.x = 2;
  return new T.MeshStandardMaterial({
    map: texture,
    bumpMap: texture,
    bumpScale: 0.006,
    roughness: 0.88,
    side: T.DoubleSide,
  });
}
function scarfWrap() {
  const pos = [],
    uv = [],
    indices = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * 2 * Math.PI;
    for (let j = 0; j <= 16; j++) {
      const v = j / 16,
        t = (v - 0.5) * Math.PI * 1.22;
      const r = 0.575 + 0.126 * Math.cos(t);
      pos.push(
        r * Math.sin(a),
        1.457 + 0.174 * Math.sin(t) + 0.055 * Math.sin(a + 0.3),
        0.172 + r * Math.cos(a),
      );
      uv.push(i / 96, v);
      const k = i * 17 + j;
      if (i && j) indices.push(k - 18, k - 1, k, k - 18, k, k - 17);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
