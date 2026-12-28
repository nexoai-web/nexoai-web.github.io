// Directional fur tufts sampled in the local space of each moving part.
// A single vertex-coloured mesh per part keeps draw calls independent of density.
function coatLayer(parent, coats, density, seed) {
  const rand = random(seed || 21),
    xyz = [],
    normals = [],
    colors = [];
  for (const part of parent.children) {
    if (
      !part.isMesh ||
      !coats.has(part.material) ||
      part.geometry.isTubeGeometry
    )
      continue;
    part.updateMatrix();
    const g = part.geometry,
      pos = g.attributes.position,
      norm = g.attributes.normal;
    const nm = new T.Matrix3().getNormalMatrix(part.matrix);
    const vertex = (i, attr) =>
      V().fromBufferAttribute(attr, g.index ? g.index.getX(i) : i);
    for (let i = 0; i < (g.index?.count || pos.count); i += 3) {
      const vertices = [i, i + 1, i + 2].map((j) =>
        vertex(j, pos).applyMatrix4(part.matrix),
      );
      const ns = [i, i + 1, i + 2].map((j) =>
        vertex(j, norm).applyNormalMatrix(nm),
      );
      const area = new T.Triangle(...vertices).getArea();
      const count = Math.floor(area * density + rand());
      for (let j = 0; j < count; j++) {
        const a = Math.sqrt(rand()),
          b = rand();
        const blend = (arr) =>
          arr[0]
            .clone()
            .multiplyScalar(1 - a)
            .addScaledVector(arr[1], a * (1 - b))
            .addScaledVector(arr[2], a * b);
        const point = blend(vertices),
          n = blend(ns).normalize();
        const face = parent.name === "foxHead",
          tail = parent.name === "foxTail";
        const len =
          (face && point.z > 0.4
            ? 0.016
            : face && Math.abs(point.x) > 0.65 && point.y < 0
              ? 0.102
              : tail
                ? 0.121
                : 0.065) *
          (0.55 + 0.85 * rand());
        const direction = tail
          ? V(0.2, 1, 0.55)
          : face
            ? V(point.x * 1.6, -0.36 + 0.64 * Math.max(point.y, 0), -0.68)
            : V(0.3 * point.x, -1, -0.28);
        direction.addScaledVector(n, -direction.dot(n)).normalize();
        const width = V()
          .crossVectors(direction, n)
          .normalize()
          .multiplyScalar(0.009 + rand() * 0.012);
        const tip = point
          .clone()
          .addScaledVector(n, len * 0.69)
          .addScaledVector(direction, len)
          .addScaledVector(width, rand() * 2 - 1);
        const base = point.clone().addScaledVector(n, -0.004);
        xyz.push(
          ...base.clone().sub(width).toArray(),
          ...base.add(width).toArray(),
          ...tip.toArray(),
        );
        const color = (
          g.attributes.color
            ? blend([i, i + 1, i + 2].map((j) => vertex(j, g.attributes.color)))
            : part.material.color
        )
          .clone()
          .multiplyScalar(0.9 + rand() * 0.16);
        for (const v of [0.9, 0.92, 1.14]) {
          normals.push(...n.toArray());
          colors.push(...color.toArray().map((channel) => channel * v));
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [key, data] of Object.entries({
    position: xyz,
    normal: normals,
    color: colors,
  }))
    geo.setAttribute(key, new T.Float32BufferAttribute(data, 3));
  const coat = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.FrontSide,
      roughness: 1,
    }),
  );
  coat.receiveShadow = true;
  parent.add(coat);
}
// An instanced fir with overlapping boughs and snow overhangs.
function evergreen(snow, compact) {
  const points = [],
    colors = [],
    rand = random(3045);
  function tri(a, b, c, col) {
    points.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(col.r, col.g, col.b);
  }
  const levels = compact ? 7 : 10;
  for (let j = 0; j < levels; j++) {
    const h = j / levels,
      r = 0.274 * (1 - h * 0.89),
      y = 0.12 + h * 0.89,
      count = compact ? 9 : 15;
    const at = (angle, radius, dy) => [
      Math.cos(angle) * radius,
      y + dy,
      Math.sin(angle) * radius,
    ];
    for (let i = 0; i < count; i++) {
      const a = (6.283 * i) / count + j * 1.75,
        spread = 4.1 / count;
      const l = r * (0.68 + 0.45 * rand()),
        depth = l * (0.06 + 0.32 * rand());
      const left = at(a - spread, l * 0.66, 0),
        right = at(a + spread, l * 0.66, 0),
        tip = at(a, l, -depth);
      const root = [0, y + 0.105 + r * 0.53, 0],
        col = C("#0f383b").multiplyScalar(0.65 + rand() * 0.7);
      tri(root, left, tip, col);
      tri(root, tip, right, col);
      if (snow) {
        const white = C("#c6e4ff").multiplyScalar(
          0.56 + 0.38 * rand() + h * 0.18,
        );
        const top = [0, root[1] + 0.027, 0],
          end = at(a, l * 0.94, 0.028 - depth),
          fold = at(a, l * 0.53, 0.095);
        for (const sign of [-1, 1]) {
          const edge = at(a + spread * sign, l * 0.62, 0.018);
          tri(top, edge, fold, white);
          tri(edge, end, fold, white);
          tri(edge, end, tip, white);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.userData.fir = true;
  return geo;
}
function contactPatch(parent, x, z, w, d, strength) {
  const cv = canvas(128, 128),
    c = cv.getContext("2d"),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#000000");
  g.addColorStop(0.46, "#00000088");
  g.addColorStop(1, "#00000000");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const obj = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(cv),
      transparent: true,
      depthWrite: false,
      opacity: strength,
    }),
  );
  obj.rotation.x = -Math.PI / 2;
  obj.position.set(x, 0.012, z);
  parent.add(obj);
}

// A repeatable height field for wind-rippled snow, sand and rock.
function surfaceTexture(seed, noise) {
  const side = 256,
    bytes = new Uint8Array(side * side),
    rand = random(seed);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const u = x / side,
        v = y / side;
      const ridge = (a, b) => noise.noise(a * 5, b * 9, seed % 73);
      const h = T.MathUtils.lerp(
        T.MathUtils.lerp(ridge(u, v), ridge(u - 1, v), u),
        T.MathUtils.lerp(ridge(u, v - 1), ridge(u - 1, v - 1), u),
        v,
      );
      bytes[y * side + x] = Math.min(
        255,
        Math.max(0, 115 + h * 75 + rand() * 39),
      );
    }
  const texture = new T.DataTexture(bytes, side, side, T.RedFormat);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.repeat.set(18, 18);
  texture.needsUpdate = true;
  return texture;
}
function tracks(group, randomValue) {
  const patch = canvas(128, 128),
    c = patch.getContext("2d");
  function pad(x, y, w, h, angle) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    for (const [dy, col] of [
      [3, "#ffffffaa"],
      [0, "#50608488"],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, dy, w, h, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
  pad(64, 84, 29, 21, 0);
  for (const a of [-1, 1]) {
    pad(64 + a * 13, 33, 10, 15, a * 0.13);
    pad(64 + a * 36, 49, 9, 13, a * 0.45);
  }
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(patch),
    transparent: true,
    opacity: 0.61,
    depthWrite: false,
  });
  const plane = new T.PlaneGeometry(0.31, 0.34);
  for (let j = 0; j < 10; j++) {
    const mark = new T.Mesh(plane, material),
      u = j * 0.4;
    mark.rotation.set(-Math.PI / 2, 0, Math.PI - 0.25 + randomValue() * 0.19);
    mark.position.set(
      -0.6 - 0.41 * u + (j % 2 ? 0.15 : -0.15),
      0.009,
      -0.8 - u,
    );
    group.add(mark);
  }
}
