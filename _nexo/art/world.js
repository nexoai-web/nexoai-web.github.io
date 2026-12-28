function world(renderer, s, W, H) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(43, W / H, 0.1, 180),
    rand = random(s.seed),
    noise = new ImprovedNoise();
  const tiny = small(),
    low = s.mode === "low",
    vox = s.mode === "voxel",
    diorama = s.mode === "diorama",
    night = s.time === "night",
    warm = ["sunset", "dawn"].includes(s.time);
  const space =
    s.space ||
    !!(
      s.stars &&
      !s.wood &&
      !s.city &&
      !s.mountain &&
      !s.water &&
      !s.desert &&
      !s.snow &&
      !s.aurora
    );
  const actors = s.nodes.filter((n) => !["planet", "island"].includes(n.type));
  const foxPortrait = s.nodes.length === 1 && s.nodes[0].type === "fox";
  const framing = foxPortrait ? Math.max(1, s.nodes[0].scale) : 1;
  const target = V(
      0,
      s.nodes.length === 1 && s.nodes[0].type === "planet"
        ? 3.65
        : foxPortrait
          ? (s.camera === "close" ? 2.19 : 1.72) * framing
          : 1.89,
      0,
    ),
    poses = {
      front: foxPortrait
        ? [0.55, 2.38 * framing, 6.65 * framing]
        : [0.4, 2.52, 9.3],
      quarter: foxPortrait
        ? [-3.02 * framing, 2.38 * framing, 5.67 * framing]
        : [-4.6, 3.22, 7.6],
      side: [8, 3, 3.3],
      high: [4, 10, 5],
      low: [-2, 0.55, 7],
      close: foxPortrait
        ? [0.2, 2.44 * framing, 4.59 * framing]
        : [0.6, 2.1, 5.4],
    };
  camera.position.fromArray(s.eye || poses[s.camera] || poses.front);
  if (!s.eye)
    camera.position
      .sub(target)
      .multiplyScalar(
        Math.max(
          1,
          (H / W) * (foxPortrait ? 1.08 : 0.89),
          s.nodes.length > 1 ? 1.26 : 1,
        ),
      )
      .add(target);
  camera.lookAt(target);
  const sun = V(-0.39, night ? 0.188 : warm ? 0.205 : 0.31, -1).normalize();
  const uniforms = {};
  for (const [k, v] of Object.entries({
    clock: 0,
    screenScale: 1,
    zenith: C(night ? "#07102c" : warm ? "#49366a" : "#1256ae"),
    horizon: C(night ? "#343363" : warm ? "#ff9b64" : "#91d7f0"),
    sunDir: sun,
    night: +night,
    lightTint: C(night ? "#c5eaff" : warm ? "#ffae65" : "#fff4cf"),
    aurora: +!!s.aurora,
    storm: +!!s.storm,
    space: +space,
    ice: +!!s.ice,
  }))
    uniforms[k] = { value: v };
  const sky = new T.Mesh(
    new T.SphereGeometry(110, 36, 22),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: skyVS,
      fragmentShader: skyFS,
      side: T.BackSide,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -5;
  scene.add(sky);
  if (!space)
    scene.fog = new T.FogExp2(
      uniforms.horizon.value,
      s.fog ? 0.082 : night ? 0.036 : 0.024,
    );
  scene.add(
    new T.HemisphereLight(
      night ? 0xc0cbff : 0xfff6ea,
      0x645579,
      night ? 0.73 : 1.1,
    ),
  );
  const csm = new CSM({
    camera,
    parent: scene,
    cascades: tiny ? 1 : 2,
    maxFar: 32,
    shadowMapSize: tiny ? 512 : 1024,
    lightDirection: V(0.6, -1, -0.38).normalize(),
    lightIntensity: night ? 1.3 : 2.04,
    lightMargin: 42,
    lightFar: 120,
    shadowBias: -0.00035,
  });
  for (const l of csm.lights) {
    l.color.set(night ? 0xb7d4ff : 0xffead1);
    l.shadow.normalBias = 0.023;
  }
  const rim = new T.DirectionalLight(
    s.style === "neon" ? 0xff36db : night ? 0x83ceff : 0xff9856,
    2.6,
  );
  rim.position.copy(sun);
  scene.add(rim);
  if (s.fox || actors.some((n) => n.material === "gold")) {
    const fill = new T.DirectionalLight("#ffdfc3", night ? 1.55 : 0.75);
    fill.position.set(3, 3, 5);
    scene.add(fill);
    const bounce = new T.DirectionalLight("#ffdec2", night ? 0.64 : 0.42);
    bounce.position.set(-1, -2, 3);
    scene.add(bounce);
  }
  const env = canvas(128, 64),
    ec = env.getContext("2d"),
    gradient = ec.createLinearGradient(0, 0, 0, 64);
  gradient.addColorStop(0, uniforms.zenith.value.getStyle());
  gradient.addColorStop(0.51, uniforms.horizon.value.getStyle());
  gradient.addColorStop(1, "#22233a");
  ec.fillStyle = gradient;
  ec.fillRect(0, 0, 128, 64);
  ec.fillStyle = "#ffefd3";
  ec.fillRect(32, 19, 14, 9);
  const envMap = new T.CanvasTexture(env);
  envMap.mapping = T.EquirectangularReflectionMapping;
  envMap.colorSpace = T.SRGBColorSpace;
  scene.environment = envMap;
  scene.environmentIntensity = night ? 0.19 : 0.39;
  const data = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255;
    data[i + 1] = 130 + rand() * 125;
    data[i + 2] = 190 + rand() * 65;
    data[i + 3] = 255;
  }
  const grain = new T.DataTexture(data, 64, 64);
  grain.needsUpdate = true;
  const cache = new Map(),
    moving = [];
  function mat(color, kind = "matte") {
    const key = color + ":" + kind;
    if (cache.has(key)) return cache.get(key);
    const metal = kind === "gold" || kind === "metal",
      glass = ["glass", "ice"].includes(kind),
      glow = ["neon", "fire"].includes(kind);
    const col =
      kind === "gold" ? "#ffbd42" : kind === "ice" ? "#9aeaff" : color;
    const opts = {
      color: col,
      roughness: glass ? 0.13 : metal ? 0.36 : 0.78,
      metalness: kind === "gold" ? 0.68 : metal ? 0.92 : 0.045,
      roughnessMap: grain,
      metalnessMap: grain,
      flatShading: low || vox,
      emissive: glow ? col : 0,
      emissiveIntensity: kind === "fire" ? 0.21 : glow ? 2.3 : 0,
    };
    const m =
      glass && !vox
        ? new T.MeshPhysicalMaterial({
            ...opts,
            transmission: 0.73,
            ior: 1.48,
            thickness: 1.6,
            clearcoat: 1,
          })
        : new T.MeshStandardMaterial(opts);
    cache.set(key, m);
    return m;
  }
  const boxG = new T.BoxGeometry(),
    ballG = new T.SphereGeometry(1, low ? 7 : 22, low ? 5 : 14),
    coneG = new T.ConeGeometry(1, 1, low ? 5 : 12);
  function mesh(parent, g, m, x = 0, y = 0, z = 0, scale = [1, 1, 1]) {
    const o = new T.Mesh(g, m);
    parent.add(o);
    o.position.set(x, y, z);
    o.scale.set(...scale);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  const box = (p, m, x, y, z, w, h, d) => mesh(p, boxG, m, x, y, z, [w, h, d]);
  const ball = (p, m, x, y, z, w, h = w, d = w) =>
    mesh(p, ballG, m, x, y, z, [w, h, d]);
  const cone = (p, m, x, y, z, r, h) => mesh(p, coneG, m, x, y, z, [r, h, r]);
  function tube(p, m, points, r) {
    return mesh(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((v) => V(...v))),
        low ? 8 : 24,
        r,
        low ? 5 : 10,
      ),
      m,
    );
  }
  function batch(geometry, m, rows, parent = scene) {
    if (!rows.length) return;
    const o = new T.InstancedMesh(geometry, m, rows.length),
      tmp = new T.Object3D();
    rows.forEach(([x, y, z, w, h, d, color], i) => {
      if (geometry.userData.fir)
        tmp.rotation.y = Math.sin(x * 63 + z * 104) * Math.PI;
      tmp.position.set(x, y, z);
      tmp.scale.set(w, h, d);
      tmp.updateMatrix();
      o.setMatrixAt(i, tmp.matrix);
      if (color) o.setColorAt(i, C(color));
    });
    parent.add(o);
    o.receiveShadow = o.castShadow = true;
    return o;
  }
  function terrain(x, z) {
    let a = 0,
      f = 0.078,
      g = 1;
    for (let i = 0; i < 5; i++) {
      a += noise.noise(x * f, z * f, (s.seed % 439) + 0.51) * g;
      g *= 0.52;
      f *= 2.09;
    }
    const r = Math.hypot(x, z),
      edge = T.MathUtils.smoothstep(r, 5, 21);
    if (s.canyon)
      return (
        edge *
        (a + Math.floor(T.MathUtils.smoothstep(Math.abs(x), 3, 9) * 13) * 0.61)
      );
    if (s.crater) {
      let u = Math.hypot(x - 5, z + 8);
      return (
        edge *
        (a * 1.6 +
          1.6 * Math.exp(-((u - 4) ** 2)) -
          0.88 * Math.exp(-u * u * 0.1))
      );
    }
    if (s.objects.island) {
      const plateau = actors.length > 1 ? 4.65 : 1.75;
      const shore = T.MathUtils.smoothstep(
        r + 0.55 * a,
        plateau,
        plateau + 1.6,
      );
      return 0.29 - shore * (1.9 - 0.48 * a);
    }
    const v = s.mountain
      ? Math.pow(0.67 + Math.abs(a), 2) * 3.2
      : s.desert
        ? 1.8 * Math.sin(0.63 * x + 0.26 * z) + a
        : 1.2 + a * 2.7;
    return edge * v + (s.water ? -1.42 : 0);
  }
  const shade = (y, x, z) =>
    s.objects.island && y < 0.22
      ? "#d9b67d"
      : s.crater
        ? "#a95337"
        : s.canyon
          ? "#c4623e"
          : s.desert
            ? "#e1ac68"
            : (s.snow && (y < 1.6 || y > 3.1 + 0.55 * Math.sin(x * 3 + z))) ||
                y > 4.8 + 0.55 * Math.sin(x * 3 + z)
              ? "#dceafa"
              : s.city
                ? "#29263f"
                : y > 2.7
                  ? "#596276"
                  : y < -0.18
                    ? "#caaa74"
                    : "#367361";
  const N = vox ? 82 : low ? 52 : tiny ? 95 : 166;
  if (!space) {
    const land = [],
      geo = new T.PlaneGeometry(65, 65, N, N);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position,
      colors = [];
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i),
        z = pos.getZ(i),
        y = terrain(x, z),
        col = C(shade(y, x, z)).multiplyScalar(0.82 + 0.21 * rand());
      if (vox) {
        y = Math.round(y * 3) / 3;
        land.push([
          x,
          (y - 6) / 2,
          z,
          65 / N + 0.002,
          y + 6,
          65 / N + 0.002,
          col,
        ]);
      }
      pos.setY(i, y);
      colors.push(col.r, col.g, col.b);
    }
    if (vox) {
      batch(boxG, mat("#fff"), land);
      geo.dispose();
    } else {
      geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      mesh(
        scene,
        geo,
        new T.MeshStandardMaterial({
          vertexColors: true,
          flatShading: low,
          roughness: 1,
          bumpMap: low ? null : surfaceTexture(s.seed, noise),
          bumpScale: s.snow ? 0.021 : 0.045,
        }),
      ).castShadow = false;
    }
    if (s.water) {
      const sea = new T.PlaneGeometry(65, 65, N, N);
      sea.rotateX(-Math.PI / 2);
      const p = sea.attributes.position,
        b = [];
      for (let i = 0; i < p.count; i++) b.push(terrain(p.getX(i), p.getZ(i)));
      sea.setAttribute("shore", new T.Float32BufferAttribute(b, 1));
      mesh(
        scene,
        sea,
        new T.ShaderMaterial({
          uniforms,
          vertexShader: oceanVS,
          fragmentShader: oceanFS,
          transparent: !!s.ice,
          side: T.DoubleSide,
        }),
      ).castShadow = false;
    }
    if (s.objects.island && !vox) {
      const rock = [],
        sand = [],
        rng = random(s.seed ^ 4381);
      const radius = actors.length > 1 ? 4.65 : 1.75;
      for (let j = 0; j < 320; j++) {
        const angle = rng() * Math.PI * 2,
          r = radius + 0.9 * rng() - 0.27;
        const x = r * Math.cos(angle),
          z = r * Math.sin(angle),
          y = terrain(x, z),
          size = 0.04 + 0.24 * rng() ** 2;
        if (y < -0.1) continue;
        (j % 3 ? rock : sand).push([
          x,
          y - 0.03,
          z,
          size * 1.25,
          size * 0.68,
          size,
        ]);
      }
      batch(new T.DodecahedronGeometry(1), mat("#6d7369"), rock);
      batch(new T.IcosahedronGeometry(1), mat("#cfaf7b"), sand);
    }
    if (foxPortrait && s.snow && !s.water && !low && !vox)
      tracks(scene, random(s.seed));
    const blocks = [],
      lamps = [],
      trees = [],
      trunks = [];
    for (
      let i = 0;
      i < (s.city || vox || low ? (tiny ? 130 : 285) : tiny ? 90 : 168);
      i++
    ) {
      const x = (rand() - 0.5) * 46,
        z = (rand() - 0.5) * 46,
        y = terrain(x, z);
      if (Math.hypot(x, z) < 6 || (z > -4 && Math.abs(x) < 4.5) || y < 0)
        continue;
      if (s.city) {
        const h = 1 + rand() * 9;
        blocks.push([
          x,
          y + h / 2,
          z,
          1.5,
          h,
          1.6,
          rand() < 0.5 ? "#222b48" : "#27213a",
        ]);
        for (let j = 0.42; j < h; j += 0.55)
          for (let k = -1; k <= 1; k++)
            if (rand() > 0.36)
              lamps.push([
                x + k * 0.41,
                y + j,
                z + 0.806,
                0.24,
                0.21,
                0.03,
                rand() < 0.5 ? "#44e3ff" : "#fe4eb5",
              ]);
        if (s.style === "neon")
          lamps.push([
            x + 0.69,
            y + h / 2,
            z + 0.811,
            0.048,
            h,
            0.03,
            "#ff2899",
          ]);
      } else if (s.wood || s.mountain || s.snow) {
        let h = 0.4 + rand() * 1.43;
        if (!vox && !low) {
          h *= s.wood ? 2.45 : 1.55;
          trees.push([x, y - 0.08, z, h, h, h]);
          trunks.push([
            x,
            y + 0.12 * h - 0.08,
            z,
            0.042 * h,
            0.42 * h,
            0.042 * h,
          ]);
          continue;
        }
        for (let j = 0; j < 3; j++)
          trees.push([
            x,
            y + h * (0.38 + j * 0.205),
            z,
            h * (0.275 - j * 0.055),
            h * 0.75,
            h * (0.275 - j * 0.055),
            s.snow && j === 2 ? "#aac5e2" : "#143744",
          ]);
      }
    }
    batch(boxG, mat("#fff"), blocks);
    const lit = batch(
      boxG,
      new T.MeshBasicMaterial({ color: new T.Color(2, 2, 2) }),
      lamps,
    );
    if (lit) lit.castShadow = false;
    if (!vox && !low && trees.length) {
      if (s.wood || s.snow) {
        for (const [x, z, h] of [
          [-4.82, -3.4, 3.42],
          [4.9, -3.8, 4.28],
          [-5.92, -6.7, 3.56],
          [3.3, -5.6, 2.67],
          [-3.4, -6.8, 2.4],
        ]) {
          const y = terrain(x, z);
          if (y < 0) continue;
          trees.push([x, y - 0.07, z, h, h, h]);
          trunks.push([x, y + 0.11 * h, z, 0.042 * h, 0.43 * h, 0.042 * h]);
        }
      }
      batch(boxG, mat("#362227"), trunks);
      batch(
        evergreen(s.snow, tiny),
        new T.MeshStandardMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          roughness: 1,
        }),
        trees,
      );
    } else batch(vox ? boxG : coneG, mat("#fff"), trees);
  }
  function particles(parent, count, tint, kind) {
    const geo = new T.BufferGeometry(),
      pts = new Float32Array(count * 3),
      orig = [];
    for (let i = 0; i < count; i++) orig.push(rand(), rand(), rand());
    geo.setAttribute("position", new T.BufferAttribute(pts, 3));
    const local = ["flame", "exhaust", "smoke"].includes(kind),
      rain = kind === "rain",
      smoke = kind === "smoke";
    const material = new T.ShaderMaterial({
      uniforms: {
        tint: { value: C(tint) },
        screenScale: uniforms.screenScale,
        size: { value: local ? (smoke ? 110 : 21) : rain ? 24 : 15 },
        rain: { value: +rain },
      },
      transparent: true,
      depthWrite: false,
      blending: smoke ? T.NormalBlending : T.AdditiveBlending,
      vertexShader:
        "uniform float size,screenScale;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(screenScale*size/max(.1,-p.z),1.,46.*screenScale);}",
      fragmentShader:
        "uniform vec3 tint;uniform float rain;void main(){vec2 q=gl_PointCoord-.5;q.x*=1.+rain*5.;gl_FragColor=vec4(tint,1.-smoothstep(.0,.5,length(q)));}",
    });
    const o = new T.Points(geo, material);
    o.frustumCulled = false;
    parent.add(o);
    moving.push((t) => {
      for (let i = 0; i < pts.length; i += 3) {
        let u = orig[i],
          v = orig[i + 1],
          w = orig[i + 2],
          a = (v + t * (rain ? 1.1 : local ? 0.74 : 0.095)) % 1;
        if (local) {
          pts[i] = (u - 0.5) * a * 0.9;
          pts[i + 1] = smoke ? a * 3 : (w - 0.5) * a * 0.82;
          pts[i + 2] = smoke
            ? (w - 0.5) * a
            : kind === "flame"
              ? a * 1.85
              : -a * 2;
        } else {
          pts[i] = 24 * u - 12 + Math.sin(w * 22 + t) * 0.36;
          pts[i + 1] = kind === "sparks" ? a * 6 : 12 * (1 - a);
          pts[i + 2] = 24 * w - 12;
        }
      }
      geo.attributes.position.needsUpdate = true;
    });
    return o;
  }
  if (s.rain || s.snow || s.sparks || space)
    particles(
      scene,
      tiny ? 680 : 2250,
      s.sparks ? "#ffca4c" : "#d7efff",
      s.rain ? "rain" : s.sparks || space ? "sparks" : "snow",
    );
  if (s.flowers && !space) {
    const petals = [],
      stems = [];
    for (let i = 0; i < 180; i++) {
      const x = rand() * 18 - 9,
        z = rand() * 13 - 7,
        y = terrain(x, z),
        h = 0.14 + 0.26 * rand();
      if (y < 0) continue;
      stems.push([x, y + h * 0.5, z, 0.018, h, 0.018]);
      for (let j = 0; j < 5; j++)
        petals.push([
          x + Math.sin(j * 1.257) * 0.079,
          y + h,
          z + Math.cos(j * 1.257) * 0.079,
          0.066,
          0.05,
          0.058,
          i % 2 ? "#ff8a24" : "#ffbacc",
        ]);
    }
    batch(boxG, mat("#419641"), stems);
    batch(vox ? boxG : ballG, mat("#fff"), petals);
  }
  if (s.birds) {
    for (let i = 0; i < 8; i++) {
      const x = rand() * 16 - 8,
        y = rand() * 3 + 4,
        z = -6 - rand() * 5;
      tube(
        scene,
        mat("#13152c"),
        [
          [x - 0.46, y + 0.19, z],
          [x - 0.22, y + 0.21, z],
          [x, y, z],
          [x + 0.22, y + 0.21, z],
          [x + 0.46, y + 0.19, z],
        ],
        0.027,
      );
    }
  }
  if (s.rain && s.water && !s.ice) {
    const rings = new T.InstancedMesh(
      new T.RingGeometry(0.87, 1, 16),
      new T.MeshBasicMaterial({
        color: "#c6ecff",
        transparent: true,
        opacity: 0.38,
        side: T.DoubleSide,
      }),
      100,
    );
    const drops = Array.from({ length: 100 }, () => [
      rand() * 14 - 7,
      rand() * 12 - 6,
      rand(),
    ]);
    const tmp = new T.Object3D();
    tmp.rotation.x = -Math.PI * 0.5;
    scene.add(rings);
    moving.push((t) => {
      drops.forEach(([x, z, offset], i) => {
        const a = (offset + t * 1.7) % 1;
        tmp.position.set(
          x,
          0.018 +
            (0.046 + (s.storm ? 0.13 : 0)) *
              (Math.sin(x * 2 + t) + Math.cos(z * 3 + t * 1.3)),
          z,
        );
        tmp.scale.setScalar(0.23 * a);
        tmp.updateMatrix();
        rings.setMatrixAt(i, tmp.matrix);
      });
      rings.instanceMatrix.needsUpdate = true;
    });
  }
  if (s.smoke) particles(scene, 120, "#9998a8", "smoke").position.set(1, 1, -1);
  function voxelize(p) {
    p.updateMatrixWorld(true);
    const inv = p.matrixWorld.clone().invert(),
      cells = new Map(),
      res = 0.103;
    p.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position,
        idx = o.geometry.index,
        m = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const v = (i) =>
        V()
          .fromBufferAttribute(pos, idx ? idx.getX(i) : i)
          .applyMatrix4(m);
      for (let i = 0; i < (idx?.count || pos.count); i += 3) {
        const a = v(i),
          b = v(i + 1),
          c = v(i + 2),
          steps =
            Math.ceil(
              (Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) /
                res) *
                1.35,
            ) || 1;
        for (let j = 0; j <= steps; j++)
          for (let k = 0; k <= steps - j; k++) {
            const u = a
              .clone()
              .multiplyScalar(1 - (j + k) / steps)
              .addScaledVector(b, j / steps)
              .addScaledVector(c, k / steps)
              .divideScalar(res)
              .round()
              .multiplyScalar(res);
            cells.set(u.toArray().join(), [
              u.x,
              u.y,
              u.z,
              res,
              res,
              res,
              o.material.color,
            ]);
          }
      }
    });
    p.traverse((o) => {
      if (o.isMesh) {
        o.visible = false;
        o.geometry.dispose();
      }
    });
    batch(boxG, mat("#fff"), [...cells.values()], p);
  }
  for (const n of s.nodes) {
    if (n.type === "island") continue;
    const p = new T.Group(),
      k = n.type;
    scene.add(p);
    p.position.fromArray(n.position);
    if (s.objects.island && p.position.y === 0) p.position.y = 0.29;
    p.rotation.fromArray(n.rotation);
    const factor =
      k === "planet" && actors.length
        ? 0.65
        : actors.length > 1
          ? Math.min(0.78, 1.52 / actors.length)
          : 1;
    p.scale.setScalar(n.scale * factor);
    const metal = mat("#394366", "metal"),
      ivory = mat("#ffdf9a"),
      dark = mat("#101733"),
      cyan = mat("#30eeff", "neon"),
      fire = mat("#ff6418", "neon"),
      skin = mat(
        n.color ||
          {
            dragon: "#148467",
            robot: "#6995e6",
            crystal: "#71eaff",
            castle: "#bd9676",
            planet: "#ce866d",
          }[k] ||
          "#e3dcd1",
        n.material,
      );
    if (k === "fox") {
      // Local +Z points toward the muzzle. Only the scene graph sets the pose.
      const fur = mat(
        n.color === "#e78a36" ? "#ef6618" : n.color || "#e66721",
        n.material,
      );
      const tail = new T.Group();
      tail.name = "foxTail";
      p.add(tail);
      const cream = mat("#fff0d3"),
        boots = mat("#40262a"),
        ink = mat("#180f1a");
      const head = new T.Group();
      p.add(head);
      head.name = "foxHead";
      head.position.set(0, 2.19, 0.32);
      ball(p, fur, 0, 0.81, -0.19, 0.67, 0.82, 0.79);
      ball(p, fur, 0, 1.31, 0.13, 0.61, 0.8, 0.58).rotation.x = 0.29;
      ball(p, cream, 0, 1.27, 0.45, 0.49, 0.66, 0.33).rotation.x = 0.25;
      const sculpt = !vox && !low;
      const painted = sculpt
        ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
        : null;
      const eyes = sculpt ? amberEyes() : null;
      if (sculpt) mesh(head, foxSurface(fur.color, tiny), painted);
      else ball(head, fur, 0, 0, 0, 0.89, 0.73, 0.72);
      for (const a of [-1, 1]) {
        ball(p, fur, a * 0.52, 0.5, -0.06, 0.33, 0.46, 0.54);
        ball(p, boots, a * 0.58, 0.141, 0.23, 0.21, 0.139, 0.34);
        ball(p, fur, a * 0.285, 0.85, 0.51, 0.188, 0.62, 0.206).rotation.x =
          -0.11;
        ball(p, boots, a * 0.285, 0.385, 0.56, 0.154, 0.31, 0.16);
        ball(p, boots, a * 0.285, 0.15, 0.65, 0.19, 0.15, 0.276);
        if (sculpt)
          for (let toe = -1; toe <= 1; toe++) {
            ball(
              p,
              boots,
              a * 0.285 + toe * 0.109,
              0.108,
              0.82 - Math.abs(toe) * 0.036,
              0.084,
              0.093,
              0.134,
            );
          }
        const ear = new T.Group();
        head.add(ear);
        if (sculpt) {
          ear.position.set(a * 0.493, 0.631, -0.069);
          ear.rotation.x = -0.14;
          ear.rotation.y = a * 0.27;
          mesh(ear, foxEar(fur.color, a), painted);
          moving.push((t) => {
            const phase = (t + (a > 0 ? 1.1 : 0)) % 5.8;
            ear.rotation.z =
              -a *
              (0.109 +
                Math.sin(phase * 27) *
                  Math.exp(-((phase - 0.28) ** 2) / 0.031) *
                  0.166);
          });
        } else {
          ear.position.set(a * 0.56, 0.65, -0.04);
          ear.rotation.z = -a * 0.37;
          ear.rotation.x = -0.14;
          cone(ear, boots, 0, 0.13, 0, 0.4, 1.04).scale.z = 0.31;
          cone(ear, fur, 0, 0.02, 0.018, 0.406, 0.91).scale.z = 0.25;
          cone(ear, mat("#aa4641"), 0, 0.096, 0.142, 0.258, 0.64).scale.z =
            0.117;
          ball(
            head,
            cream,
            a * 0.411,
            -0.216,
            0.36,
            0.477,
            0.245,
            0.31,
          ).rotation.z = a * 0.29;
        }
        const eye = new T.Group();
        head.add(eye);
        if (sculpt) {
          eye.position.set(a * 0.356, 0.066, 0.674);
          eye.rotation.y = a * 0.49;
          eye.rotation.x = 0.23;
          mesh(eye, eyes[0], eyes[1], 0, 0, 0, [0.136, 0.152, 0.091]);
        } else {
          eye.position.set(a * 0.347, 0.057, 0.654);
          ball(eye, ink, 0, 0, 0, 0.135, 0.158, 0.099);
          ball(eye, mat("#ad5420"), 0, -0.013, 0.044, 0.108, 0.13, 0.074);
          ball(eye, ink, 0, 0.012, 0.084, 0.085, 0.108, 0.053);
          ball(eye, mat("#fff9df", "neon"), -0.034, 0.06, 0.116, 0.025);
          ball(eye, cream, 0.041, -0.052, 0.111, 0.012);
        }
        if (!vox)
          moving.push((t) => {
            const blink = (t + 1.6) % 4.7;
            eye.scale.y =
              0.035 +
              0.965 *
                T.MathUtils.smoothstep(Math.abs(blink - 0.12), 0.018, 0.12);
          });
        if (sculpt) {
          const whiskers = new T.MeshBasicMaterial({
            color: "#fff4de",
            transparent: true,
            opacity: 0.38,
          });
          for (let j = 0; j < 3; j++) {
            const whisker = tube(
              head,
              whiskers,
              [
                [a * 0.204, -0.204 - j * 0.027, 0.932],
                [a * 0.465, -0.187 - j * 0.061, 0.906],
                [a * (0.829 - j * 0.043), -0.145 - j * 0.111, 0.803],
              ],
              0.004,
            );
            whisker.castShadow = false;
          }
          const smile = [];
          for (let j = 0; j <= 10; j++) {
            const x = j * 0.016,
              y = -0.286 - 0.042 * Math.sin((Math.PI * j) / 10);
            smile.push([a * x, y, foxMuzzle(x, y) + 0.012]);
          }
          tube(head, boots, smile, 0.011);
        }
      }
      if (sculpt) {
        const nose = ball(head, ink, 0, -0.176, 1.119, 0.123, 0.082, 0.079);
        nose.material = new T.MeshStandardMaterial({
          color: "#201523",
          roughness: 0.42,
        });
        tube(
          head,
          boots,
          [
            [0, -0.193, 1.157],
            [0, -0.25, foxMuzzle(0, -0.25) + 0.012],
            [0, -0.286, foxMuzzle(0, -0.286) + 0.012],
          ],
          0.012,
        );
      } else {
        ball(head, cream, 0, -0.246, 0.677, 0.364, 0.215, 0.419);
        ball(head, fur, 0, -0.101, 0.718, 0.251, 0.175, 0.332);
        ball(head, ink, 0, -0.129, 1.055, 0.128, 0.088, 0.087);
      }
      const path = new T.CatmullRomCurve3(
        [
          [0, 0.44, -0.58],
          [0.59, 0.42, -1.1],
          [1.22, 0.48, -0.68],
          [1.42, 0.64, 0.06],
          [1.32, 1.07, 0.42],
          [1.04, 1.34, 0.62],
        ].map((v) => V(...v)),
      );
      // Taper the tail along a continuous centre line, including its white tip.
      const sections = low ? 16 : 36,
        sides = low ? 7 : 16;
      const frames = path.computeFrenetFrames(sections, false);
      for (const tip of [false, true]) {
        const points = [],
          indices = [],
          split = Math.round(sections * 0.77);
        for (let i = tip ? split : 0; i <= (tip ? sections : split); i++) {
          const t = i / sections,
            center = path.getPointAt(t);
          const radius =
            0.145 * (1 - t) + 0.351 * Math.sin(Math.PI * t) + 0.002;
          const start = points.length / 3;
          for (let j = 0; j < sides; j++) {
            const angle = (2 * Math.PI * j) / sides;
            const tuft =
              low || vox
                ? 0
                : Math.cos(j * Math.PI) *
                  0.035 *
                  Math.exp(-(((i - split) / 2) ** 2));
            const v = center
              .clone()
              .addScaledVector(frames.tangents[i], tuft)
              .addScaledVector(frames.normals[i], radius * Math.cos(angle))
              .addScaledVector(frames.binormals[i], radius * Math.sin(angle));
            points.push(v.x, v.y, v.z);
            if (start) {
              const u = start + j,
                b = start + ((j + 1) % sides);
              indices.push(u - sides, b - sides, u, b - sides, b, u);
            }
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
        g.setIndex(indices);
        g.computeVertexNormals();
        mesh(tail, g, tip ? cream : fur);
      }
      if (s.scarf) {
        const wool = mat(s.scarf);
        if (vox) ball(p, wool, 0, 1.46, 0.17, 0.7, 0.21, 0.69);
        else {
          mesh(p, scarfWrap(), knitScarf(s.scarf));
          const end = new T.Group();
          p.add(end);
          end.position.set(-0.483, 1.438, 0.597);
          end.rotation.z = -0.37;
          ball(p, wool, -0.509, 1.444, 0.619, 0.192, 0.197, 0.16);
          box(end, wool, 0, -0.34, 0, 0.276, 0.715, 0.092);
          for (const y of [-0.54, -0.605])
            box(end, cream, 0, y, 0, 0.28, 0.028, 0.096);
          for (let j = 0; j < 7; j++)
            tube(
              end,
              j % 2 ? wool : cream,
              [
                [(j - 3) * 0.039, -0.676, 0],
                [(j - 3) * 0.04, -0.767, 0.009],
                [(j - 3) * 0.046, -0.831, 0.027],
              ],
              0.016,
            );
          moving.push(
            (t) => (end.rotation.z = -0.37 - 0.049 * Math.sin(2.7 * t)),
          );
        }
      }
      if (vox) voxelize(p);
      else {
        if (!low && n.material === "matte") {
          const coats = new Set([fur, cream, boots, painted]);
          for (const [i, part] of [p, head, tail].entries())
            coatLayer(part, coats, tiny ? 690 : 1650, s.seed + i);
        }
        moving.push((t) => {
          head.rotation.y = 0.108 * Math.sin(t * 0.84);
          head.rotation.z = 0.052 * Math.sin(t * 1.35);
          head.position.y = 2.19 + 0.016 * Math.sin(t * 2.15);
          tail.rotation.y = 0.118 * Math.sin(t * 1.76);
        });
      }
      if (!s.water && !space) {
        contactPatch(p, 0.18, 0, 4.55, 2.96, 0.68);
        contactPatch(p, 0, 0.62, 1.98, 0.97, 0.72);
        contactPatch(p, 1.04, -0.53, 1.9, 1.78, 0.44);
      }
      continue;
    }
    if (
      (diorama &&
        !(
          mainKeys.includes(k) &&
          ![
            "cat",
            "dog",
            "fox",
            "person",
            "car",
            "robot",
            "rocket",
            "heart",
          ].includes(k)
        )) ||
      ![
        "dragon",
        "planet",
        "robot",
        "crystal",
        "ship",
        "rocket",
        "castle",
        "tower",
        "cabin",
        "lighthouse",
        "sail",
      ].includes(k)
    ) {
      const tex = sprite(n, s);
      if (vox) {
        const t = canvas(48, 48),
          c = t.getContext("2d");
        c.drawImage(tex, 0, 0, 48, 48);
        let d = c.getImageData(0, 0, 48, 48).data,
          rows = [];
        for (let i = 0; i < 2304; i++)
          if (d[4 * i + 3] > 99)
            rows.push([
              ((i % 48) - 24) * 0.075,
              (48 - Math.floor(i / 48)) * 0.075,
              0,
              0.076,
              0.076,
              0.1 + d[4 * i + 1] / 700,
              new T.Color().setRGB(
                ...Array.from(d.slice(i * 4, i * 4 + 3), (x) => x / 255),
                T.SRGBColorSpace,
              ),
            ]);
        batch(boxG, mat("#fff"), rows, p);
      } else {
        const [g, m] = relief(tex, tiny ? 50 : 108);
        mesh(p, g, m, 0, 1.42, 0);
      }
      continue;
    }
    if (k === "dragon") {
      const root = new T.Group();
      p.add(root);
      root.rotation.y = -0.36;
      const spine = [
        [-1.95, 0.28, -1.2],
        [-1.3, 0.24, -0.45],
        [-0.85, 0.45, -1],
        [0, 0.91, -0.8],
        [0, 1.18, 0],
        [0.2, 1.64, 0.36],
        [0.48, 2.24, 0.54],
        [0.46, 2.54, 0.9],
      ];
      const curve = new T.CatmullRomCurve3(spine.map((v) => V(...v)));
      for (let i = 0; i <= 30; i++) {
        const t = i / 30,
          v = curve.getPoint(t),
          r = 0.056 + 0.47 * Math.pow(Math.sin(t * Math.PI * 0.85), 2.6);
        ball(root, skin, v.x, v.y, v.z, r, r * 1.1, r);
        if (i % 2 === 0)
          cone(
            root,
            ivory,
            v.x,
            v.y + r * 1.17,
            v.z,
            r * 0.33,
            r * 0.9,
          ).rotation.x = -0.48;
      }
      const head = new T.Group();
      head.position.set(0.46, 2.54, 0.95);
      root.add(head);
      ball(head, skin, 0, 0, 0, 0.46, 0.39, 0.54);
      ball(head, skin, 0, -0.08, 0.44, 0.38, 0.2, 0.39);
      ball(head, dark, 0, -0.23, 0.43, 0.33, 0.083, 0.32);
      ball(head, skin, 0, -0.32, 0.42, 0.33, 0.086, 0.36);
      for (const a of [-1, 1]) {
        cone(head, ivory, a * 0.29, 0.41, -0.19, 0.137, 0.8).rotation.x = -0.68;
        ball(head, fire, a * 0.313, 0.067, 0.335, 0.106, 0.086, 0.094);
        ball(head, dark, a * 0.32, 0.07, 0.415, 0.024, 0.059, 0.02);
        ball(head, dark, a * 0.17, 0, 0.77, 0.046);
        cone(head, ivory, a * 0.24, -0.207, 0.635, 0.048, 0.155).rotation.z =
          Math.PI;
        tube(
          root,
          skin,
          [
            [a * 0.29, 0.99, -0.48],
            [a * 0.69, 0.51, -0.17],
            [a * 0.65, 0.17, -0.55],
          ],
          0.18,
        );
        tube(
          root,
          skin,
          [
            [a * 0.3, 1.26, 0.12],
            [a * 0.48, 0.86, 0.46],
            [a * 0.4, 0.14, 0.53],
          ],
          0.124,
        );
        for (const z of [-0.54, 0.58]) {
          const x = a * (z > 0 ? 0.4 : 0.65);
          ball(root, skin, x, 0.125, z, 0.24, 0.14, 0.31);
          for (let i = -1; i <= 1; i++)
            cone(
              root,
              ivory,
              x + i * 0.124,
              0.09,
              z + 0.28,
              0.068,
              0.25,
            ).rotation.x = 1.5;
        }
        const wing = new T.Group();
        root.add(wing);
        wing.position.set(a * 0.28, 1.37, -0.29);
        wing.scale.x = a;
        const joint = [1.06, 1.43, -0.18],
          tips = [
            [2.67, 1.05, -0.76],
            [2.22, 0.21, -0.78],
            [1.78, -0.2, -0.77],
            [1.18, -0.34, -0.88],
            [0.06, -0.31, -0.36],
          ];
        tube(wing, skin, [[0, 0, 0], [0.54, 0.48, 0], joint, tips[0]], 0.088);
        const web = mat(
          n.material === "fire" ? "#ff733a" : n.color || "#45bda3",
        );
        web.side = T.DoubleSide;
        for (let j = 0; j < 4; j++) {
          const u = V(...tips[j]),
            v = V(...tips[j + 1]),
            mid = u
              .clone()
              .lerp(v, 0.5)
              .lerp(V(...joint), 0.18);
          const g = new T.BufferGeometry().setFromPoints([
            V(...joint),
            u,
            mid,
            V(...joint),
            mid,
            v,
          ]);
          g.computeVertexNormals();
          mesh(wing, g, web);
          tube(
            wing,
            skin,
            [
              joint,
              mid
                .clone()
                .lerp(v, 0.45)
                .lerp(V(...joint), 0.5)
                .toArray(),
              tips[j + 1],
            ],
            0.038,
          );
        }
        moving.push((t) => (wing.rotation.z = Math.sin(t * 1.2) * 0.08));
      }
      if (n.material === "fire" || n.material === "ice") {
        particles(
          head,
          350,
          n.material === "ice" ? "#87efff" : "#ff751a",
          "flame",
        ).position.set(0, -0.24, 0.65);
      }
    } else if (k === "robot") {
      box(p, skin, 0, 1.51, 0, 1.35, 1.28, 0.88);
      ball(p, metal, 0, 2.27, 0, 0.33);
      ball(p, skin, 0, 2.81, 0, 0.99, 0.73, 0.77);
      ball(p, dark, 0, 2.8, 0.33, 0.88, 0.55, 0.55);
      tube(
        p,
        metal,
        [
          [0, 3.3, 0],
          [0, 3.55, 0],
          [0.12, 3.86, 0],
        ],
        0.035,
      );
      ball(p, fire, 0.12, 3.86, 0, 0.112);
      ball(p, cyan, 0, 1.51, 0.45, 0.21, 0.21, 0.055);
      for (const a of [-1, 1]) {
        ball(p, cyan, 0.32 * a, 2.82, 0.84, 0.098, 0.16, 0.053);
        ball(p, metal, 0.87 * a, 1.87, 0, 0.27);
        box(p, skin, a, 1.42, 0, 0.43, 0.76, 0.49).rotation.z = 0.22 * a;
        ball(p, metal, a * 1.11, 1.01, 0, 0.22);
        box(p, metal, a * 0.39, 0.64, 0, 0.42, 0.76, 0.42);
        box(p, skin, a * 0.4, 0.21, 0.09, 0.63, 0.42, 0.88);
      }
    } else if (k === "rocket" || k === "ship") {
      const body = new T.Group();
      p.add(body);
      body.position.y = k === "ship" ? 0.48 : 1.04;
      body.rotation.x = k === "ship" ? 1.43 : 0.27;
      body.rotation.z = -0.42;
      const profile = [
        [0, -1.25],
        [0.38, -1.23],
        [0.55, -0.56],
        [0.51, 0.6],
        [0.39, 1],
        [0.22, 1.36],
        [0, 1.65],
      ].map((x) => new T.Vector2(...x));
      mesh(body, new T.LatheGeometry(profile, low ? 7 : 28), skin);
      ball(body, cyan, 0, 0.31, 0.52, 0.24, 0.26, 0.074);
      for (const a of [-1, 1]) {
        const sh = new T.Shape();
        sh.moveTo(0.31 * a, 0.38);
        sh.lineTo(1.47 * a, -1.14);
        sh.lineTo(0.38 * a, -0.86);
        sh.closePath();
        mesh(
          body,
          new T.ExtrudeGeometry(sh, {
            depth: 0.11,
            bevelThickness: 0.03,
            bevelSize: 0.04,
          }),
          metal,
        );
      }
      const jet = particles(body, 350, "#58bdff", "exhaust");
      jet.rotation.x = -Math.PI / 2;
      jet.position.y = -1.24;
    } else if (
      k === "castle" ||
      k === "tower" ||
      k === "cabin" ||
      k === "lighthouse"
    ) {
      if (k === "castle") {
        box(p, skin, 0, 1, 0, 3.3, 2, 1.5);
        for (let i = -5; i <= 5; i++)
          box(p, skin, i * 0.31, 2, 0.64, 0.19, 0.41, 0.27);
        ball(p, dark, 0, 0.46, 0.76, 0.41, 0.77, 0.06);
      }
      for (const x of k === "castle" ? [-1.45, 0, 1.45] : [0]) {
        const h = x ? 2.45 : 3.34,
          z = x ? 0.47 : -0.44;
        mesh(
          p,
          new T.CylinderGeometry(0.56, 0.64, h, low ? 6 : 14),
          skin,
          x,
          h / 2,
          z,
        );
        cone(p, metal, x, h + 0.52, z, 0.81, 1.24);
        for (let y = 0.75; y < h; y += 0.78)
          for (let j = 0; j < 8; j++) {
            const a = (j * Math.PI) / 4;
            box(
              p,
              fire,
              x + 0.59 * Math.sin(a),
              y,
              z + 0.59 * Math.cos(a),
              0.145,
              0.32,
              0.115,
            ).rotation.y = a;
          }
      }
    } else if (k === "crystal") {
      for (let i = -2; i <= 2; i++) {
        let h = 1.86 - Math.abs(i) * 0.45;
        mesh(
          p,
          new T.OctahedronGeometry(1),
          mat(n.color || "#60e1ff", "glass"),
          i * 0.6,
          h * 0.92,
          0,
          [0.61, h, 0.65],
        ).rotation.z = -i * 0.21;
      }
    } else if (k === "planet") {
      const globe = skin.clone();
      globe.emissive.copy(skin.color);
      globe.emissiveIntensity = 0.2;
      ball(p, globe, 0, 0, 0, 2.12);
      const bands = [0.35, 0.67, 0.91].map(
        (opacity) =>
          new T.MeshBasicMaterial({
            color: C(n.color || "#ecd2c3").lerp(C("#fff"), opacity * 0.72),
            side: T.DoubleSide,
            transparent: true,
            opacity,
            depthWrite: false,
          }),
      );
      for (let j = 0; j < 12; j++) {
        const ring = mesh(
          p,
          new T.RingGeometry(2.6 + j * 0.11, 2.68 + j * 0.11, 80),
          bands[j % 3],
        );
        ring.castShadow = false;
        ring.rotation.x = 1.27;
        ring.rotation.y = 0.35;
      }
      const halo = mesh(
        p,
        new T.SphereGeometry(2.21, 32, 24),
        new T.MeshBasicMaterial({
          color: n.color || "#9acfff",
          transparent: true,
          opacity: 0.24,
          side: T.BackSide,
        }),
      );
      halo.castShadow = false;
    } else if (k === "sail") {
      ball(p, mat("#78462f"), 0, 0.12, 0, 1.78, 0.44, 0.63);
      box(p, metal, 0, 1.75, 0, 0.08, 3.1, 0.08);
      for (const a of [-1, 1]) {
        const g = new T.BufferGeometry().setFromPoints([
          V(a * 0.08, 0.69, 0),
          V(a * 1.44, 0.69, 0),
          V(a * 0.08, a > 0 ? 3.12 : 2.46, 0),
        ]);
        g.computeVertexNormals();
        const m = a > 0 ? skin : ivory;
        m.side = T.DoubleSide;
        mesh(p, g, m);
      }
      moving.push(
        (t) => (p.rotation.z = Math.sin(t * 1.25) * (s.storm ? 0.16 : 0.036)),
      );
    }
    if (vox) voxelize(p);
  }
  const rt = new T.WebGLRenderTarget(W, H, {
    depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType),
    type: renderer.extensions.has("EXT_color_buffer_float")
      ? T.HalfFloatType
      : T.UnsignedByteType,
  });
  const post = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const params = {
    frame: { value: rt.texture },
    depthBuffer: { value: rt.depthTexture },
    focus: { value: 0 },
    lens: { value: s.focus ?? (foxPortrait && s.mode === "3d" ? 1 : 0) },
    px: { value: new T.Vector2(1 / W, 1 / H) },
    style: {
      value: s.mono
        ? 6
        : ["cinema", "pixel", "watercolor", "neon", "anime", "sketch"].indexOf(
            s.style,
          ),
    },
  };
  post.add(
    new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: params,
        vertexShader:
          "varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: postFS,
      }),
    ),
  );
  const materials = new Set();
  scene.traverse((o) => {
    if (o.material?.isMeshStandardMaterial) materials.add(o.material);
  });
  for (const m of materials) csm.setupMaterial(m);
  function draw(t, w, h) {
    if (rt.width !== w || rt.height !== h) {
      rt.setSize(w, h);
      params.px.value.set(1 / w, 1 / h);
    }
    if (renderer.domElement.width !== w || renderer.domElement.height !== h)
      renderer.setSize(w, h, false);
    params.focus.value = camera.position.distanceTo(target);
    params.lens.value = s.focus ?? (foxPortrait && s.mode === "3d" ? 1 : 0);
    uniforms.clock.value = t;
    uniforms.screenScale.value = Math.max(0.78, Math.min(w, h) / 600);
    sky.position.copy(camera.position);
    for (const f of moving) f(t);
    camera.updateMatrixWorld();
    csm.update();
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(post, ortho);
  }
  function dispose() {
    for (const root of [scene, post])
      root.traverse((o) => {
        o.geometry?.dispose();
        if (o.isInstancedMesh) o.dispose();
        if (o.material) {
          for (const v of Object.values(o.material))
            if (v?.isTexture) v.dispose();
          o.material.dispose();
        }
        o.shadow?.dispose();
      });
    csm.dispose();
    csm.remove();
    rt.dispose();
    envMap.dispose();
    grain.dispose();
    boxG.dispose();
    coneG.dispose();
    ballG.dispose();
    for (const m of cache.values()) m.dispose();
    renderer.renderLists.dispose();
  }
  return { camera, target, draw, dispose };
}
