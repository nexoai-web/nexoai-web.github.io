const catalog = {
  castle: /зам(?:ок|ка|ке|ки)|крепост|castle/,
  waterfall: /водопад|waterfall/,
  bridge: /мост(?:а|у|ом|ы|е)?\b|мост|bridge/,
  island: /остров|island/,
  volcano: /вулкан|volcano/,
  airplane: /самолет|самол[её]т|airplane|plane\b/,
  train: /поезд|паровоз|train/,
  balloon: /воздушн\w* шар|воздушн[а-я]* шар|balloon/,
  butterfly: /бабоч|butterfly/,
  mushroom: /гриб|mushroom/,
  cactus: /кактус|cactus/,
  book: /книг|book/,
  apple: /яблок|apple/,
  clock: /час[ыов]|clock/,
  umbrella: /зонт|umbrella/,
  dragon: /дракон|dragon/,
  blackhole: /черн[а-я]* дыр|black hole/,
  tower: /башн|tower/,
  fish: /рыб[ауыок]|fish/,
  whale: /кит(?:а|ы|ов)?(?:$|[^а-я])|whale/,
};

function paintOriginal(c, k, s) {
  const W = 512,
    H = 512,
    S = W,
    animal = s.cat || s.fox || s.dog,
    pi = Math.PI,
    dark = "#10192d";
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  const oval = (x, y, rx, ry, col, angle = 0) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, 2 * pi);
    c.fill();
  };
  const disk = (x, y, r, col) => oval(x, y, r, r, col);
  function path(points, col, width = 0) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
    if (width) {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
  }
  function gradient(y, h, ...cols) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v));
    return g;
  }
  function glow(x, y, r, rgb, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(" + rgb + "," + alpha + ")");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    disk(x, y, r, g);
  }
  function place(x, y, size, fn) {
    c.save();
    c.translate(256, 256);
    c.scale(1.97, 1.97);
    fn();
    c.restore();
  }
  if (animal)
    place(W * 0.49, H * 0.71, S * 0.267, () => {
      const coat =
          s.color || (s.fox ? "#e66c31" : s.dog ? "#bd7f50" : "#f29a50"),
        light = "#fff1dc",
        ink = "#291d30";
      oval(0, 88, 87, 9, "#100e243f");
      c.lineWidth = 20;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(20, 63);
      c.bezierCurveTo(98, 81, 91, -8, 64, 10);
      c.strokeStyle = coat;
      c.stroke();
      oval(0, 39, 45, 54, coat);
      oval(0, 44, 28, 44, light);
      for (const a of [-1, 1]) {
        oval(a * 24, 84, 17, 9, light);
        if (s.dog) oval(a * 52, -28, 18, 44, "#704032", a * -0.24);
        else {
          path(
            [
              [a * 54, -32],
              [a * 48, -95],
              [a * 8, -62],
            ],
            coat,
          );
          path(
            [
              [a * 46, -51],
              [a * 44, -81],
              [a * 24, -60],
            ],
            "#b95459",
          );
        }
      }
      if (s.fox && s.scarf) {
        c.save();
        c.lineCap = "round";
        path(
          [
            [-28, 11],
            [-40, 47],
          ],
          s.scarf,
          15,
        );
        for (let i = 0; i < 4; i++)
          path(
            [
              [-45 + i * 3, 50],
              [-48 + i * 3, 58],
            ],
            i % 2 ? light : s.scarf,
            2.5,
          );
        for (const y of [37, 43])
          path(
            [
              [-44, y - 2],
              [-32, y + 2],
            ],
            light,
            2,
          );
        oval(0, 11, 39, 13, s.scarf);
        for (let x = -30; x <= 30; x += 10) {
          const y = 18 - 0.005 * x * x;
          path(
            [
              [x - 4, y],
              [x, y - 4],
              [x + 4, y],
              [x, y + 4],
            ],
            light,
          );
          disk(x, y, 1.6, s.scarf);
        }
        c.restore();
      }
      oval(0, -25, 55, 47, coat);
      for (const a of [-1, 1]) {
        if (s.fox) oval(a * 24, -3, 31, 16, light, -a * 0.5);
        oval(a * 12, -8, 17, 13, light);
        disk(a * 23, -28, 8.2, ink);
        if (s.fox) {
          disk(a * 23, -27, 6.8, "#b96421");
          disk(a * 23, -29, 5.9, ink);
          disk(a * 23 + 3, -25, 1.35, light);
          for (let i = 0; i < 3; i++)
            path(
              [
                [a * 21, -9 + i * 3],
                [a * 54, -15 + i * 8],
              ],
              "#5140429e",
              0.86,
            );
        }
        disk(a * 23 - 2, -30, 2.7, "#fff");
        if (s.cat)
          for (let k = 0; k < 3; k++)
            path(
              [
                [a * 27, -10 + k * 4],
                [a * 66, -14 + k * 8],
              ],
              light,
              1.1,
            );
        c.beginPath();
        c.arc(a * 6, -6, 6, 0, pi);
        c.strokeStyle = ink;
        c.lineWidth = 1.7;
        c.stroke();
      }
      oval(0, -11, s.dog ? 9 : 6, 4.7, ink);
    });
  if (s.car)
    place(W * 0.5, H * 0.82, S * 0.32, () => {
      const col = s.color || "#e75246";
      oval(0, 31, 111, 8, "#03091588");
      const paint = c.createLinearGradient(0, -45, 0, 25);
      paint.addColorStop(0, "#fff6");
      paint.addColorStop(0.2, col);
      paint.addColorStop(0.65, col);
      paint.addColorStop(1, "#29202b");
      c.beginPath();
      c.moveTo(-104, 16);
      c.quadraticCurveTo(-108, -5, -85, -12);
      c.lineTo(-48, -20);
      c.quadraticCurveTo(-12, -54, 32, -40);
      c.lineTo(67, -17);
      c.quadraticCurveTo(101, -15, 105, 16);
      c.closePath();
      c.fillStyle = paint;
      c.fill();
      path(
        [
          [-98, 1],
          [-45, -8],
          [60, -8],
          [99, 0],
        ],
        "#ffffff55",
        2,
      );
      path(
        [
          [0, -15],
          [0, 13],
          [45, 13],
        ],
        "#161b3355",
        1,
      );
      path(
        [
          [-43, -18],
          [-18, -38],
          [36, -38],
          [59, -18],
        ],
        "#162740",
      );
      rect(4, -42, 5, 26, col);
      rect(-100, -5, 18, 6, "#ffe696");
      rect(-98, 9, 195, 5, "#0003");
      for (const x of [-62, 65]) {
        disk(x, 16, 20, "#131324");
        disk(x, 16, 11, "#bbc7db");
        disk(x, 16, 6, "#667488");
        for (let j = 0; j < 8; j++) {
          let a = (j * Math.PI) / 4;
          path(
            [
              [x + Math.cos(a) * 4, 16 + Math.sin(a) * 4],
              [x + Math.cos(a) * 10, 16 + Math.sin(a) * 10],
            ],
            "#e0e5ed",
            1.5,
          );
        }
      }
    });
  if (s.person)
    place(
      W * (animal || s.robot || s.car ? 0.23 : 0.5),
      H * 0.72,
      S * 0.207,
      () => {
        const ink = "#19233b",
          skin = "#f2b38a",
          coat = s.color || (s.suit ? "#e1eaff" : "#f07439"),
          light = "#fff4dc";
        c.lineCap = "round";
        c.lineJoin = "round";
        oval(0, 89, 61, 9, "#06142c66");
        for (const a of [-1, 1]) {
          path(
            [
              [a * 13, 18],
              [a * 18, 78],
            ],
            s.suit ? coat : ink,
            21,
          );
          oval(a * 22, 83, 17, 8, ink);
          path(
            [
              [a * 24, -22],
              [a * 39, 1],
              [a * 42, 20],
            ],
            coat,
            17,
          );
          disk(a * 42, 23, 9, s.suit ? ink : skin);
        }
        path(
          [
            [-22, -32],
            [22, -32],
            [31, 26],
            [-31, 26],
          ],
          coat,
        );
        path(
          [
            [0, -24],
            [0, 24],
          ],
          ink,
          2,
        );
        path(
          [
            [-24, -30],
            [0, -21],
            [24, -30],
          ],
          s.suit ? ink : "#33678d",
          10,
        );
        if (s.suit) {
          const helmet = c.createRadialGradient(-12, -77, 3, 0, -62, 42);
          helmet.addColorStop(0, "#fff");
          helmet.addColorStop(0.65, coat);
          helmet.addColorStop(1, "#67798d");
          disk(0, -62, 40, helmet);
          const visor = c.createLinearGradient(0, -90, 0, -30);
          visor.addColorStop(0, "#719bb4");
          visor.addColorStop(0.35, "#253c56");
          visor.addColorStop(1, "#101929");
          oval(0, -61, 34, 29, visor);
          for (const a of [-1, 1]) {
            for (let j = 0; j < 4; j++)
              path(
                [
                  [a * 9, 37 + j * 8],
                  [a * 24, 39 + j * 8],
                ],
                "#64768c66",
                1.5,
              );
            path(
              [
                [a * 23, -17],
                [a * 35, 4],
              ],
              "#8795a7",
              2,
            );
          }
          oval(-9, -70, 18, 6, "#82e8ff", -0.32);
          disk(15, -49, 3, light);
          rect(-15, -9, 30, 19, ink);
          rect(-10, -5, 12, 4, "#82e8ff");
          disk(8, 4, 3, "#fc785f");
        } else {
          disk(0, -61, 32, "#332332");
          oval(0, -55, 29, 26, skin);
          oval(-10, -77, 23, 10, "#332332", -0.27);
          for (const a of [-1, 1]) disk(11 * a, -55, 3.2, ink);
          path(
            [
              [-6, -44],
              [0, -42],
              [6, -44],
            ],
            ink,
            2,
          );
          if (s.mountain || s.snow) {
            oval(0, -81, 32, 18, coat);
            disk(0, -101, 7, light);
            path(
              [
                [-30, -73],
                [30, -73],
              ],
              light,
              8,
            );
          }
        }
      },
    );
  if (s.robot)
    place(W * 0.5, H * 0.66, S * 0.24, () => {
      const shell = s.color || "#e3eeff";
      for (const a of [-1, 1]) {
        oval(a * 28, 89, 13, 26, shell);
        oval(a * 56, 36, 13, 35, shell, -a * 0.4);
      }
      oval(0, 38, 43, 47, shell);
      rect(-2, -95, 4, 36, shell);
      disk(0, -97, 8, "#ff7474");
      oval(0, -27, 64, 52, shell);
      oval(0, -26, 49, 32, dark);
      for (const a of [-1, 1]) {
        disk(a * 22, -28, 7, "#60fff1");
        glow(a * 22, -28, 21, "82,238,255", 0.46);
      }
      disk(0, 35, 13, dark);
      disk(0, 35, 7, "#55e4d3");
    });
  if (s.rocket)
    place(W * 0.34, H * 0.46, S * 0.21, () => {
      c.rotate(0.53);
      path(
        [
          [-18, 38],
          [0, 132],
          [18, 38],
        ],
        "#ff8e4d",
      );
      path(
        [
          [-11, 40],
          [0, 92],
          [11, 40],
        ],
        "#ffed8b",
      );
      for (const a of [-1, 1])
        path(
          [
            [0, -21],
            [a * 44, 18],
            [a * 48, 56],
            [0, 30],
          ],
          s.color || "#ee6254",
        );
      oval(0, -12, 28, 68, "#e6eef7");
      disk(0, -28, 17, "#243252");
      disk(0, -28, 12, "#5cc6ec");
    });
  if (s.heart)
    place(W * 0.5, H * 0.46, S * 0.32, () => {
      c.beginPath();
      c.moveTo(0, 70);
      c.bezierCurveTo(-164, -45, -46, -100, 0, -45);
      c.bezierCurveTo(46, -100, 164, -45, 0, 70);
      c.fillStyle = s.color || "#ff4f76";
      c.fill();
    });

  c.translate(256, 332);
  c.scale(1.7, 1.7);
  {
    const col = s.color || "#db9160";
    const rect = (x, y, w, h, f) => {
      c.fillStyle = f;
      c.fillRect(x, y, w, h);
    };
    const oval = (x, y, a, b, f) => {
      c.beginPath();
      c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
      c.fillStyle = f;
      c.fill();
    };
    const poly = (pts, f) => {
      c.beginPath();
      pts.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
      c.fillStyle = f;
      c.fill();
    };
    const line = (pts, f, w = 4) => {
      c.beginPath();
      pts.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.strokeStyle = f;
      c.lineWidth = w;
      c.lineCap = "round";
      c.stroke();
    };
    const shade = c.createLinearGradient(-65, 0, 65, 0);
    shade.addColorStop(0, "#34334b");
    shade.addColorStop(0.45, col);
    shade.addColorStop(1, "#615068");
    switch (k) {
      case "castle":
      case "tower": {
        const stone = c.createLinearGradient(-100, -100, 100, 20);
        stone.addColorStop(0, "#e1bd96");
        stone.addColorStop(0.5, "#8e7770");
        stone.addColorStop(1, "#403e50");
        function wall(x, y, w, h) {
          rect(x, y, w, h, stone);
          c.save();
          c.beginPath();
          c.rect(x, y, w, h);
          c.clip();
          for (let j = 0; j < h; j += 7) {
            line(
              [
                [x, y + j],
                [x + w, y + j],
              ],
              "#302b394d",
              0.7,
            );
            for (let z = -10; z < w; z += 13)
              line(
                [
                  [x + z + (j % 14 ? 6 : 0), y + j],
                  [x + z + (j % 14 ? 6 : 0), y + j + 7],
                ],
                "#302b394d",
                0.7,
              );
          }
          c.restore();
        }
        if (k === "castle") {
          wall(-83, -65, 166, 65);
          for (let x = -83; x < 83; x += 16) wall(x, -76, 9, 12);
        }
        for (const x of k === "tower" ? [0] : [-70, 0, 70]) {
          const h = x === 0 ? 143 : 100;
          wall(x - 23, -h, 46, h);
          const roof = c.createLinearGradient(x - 32, 0, x + 32, 0);
          roof.addColorStop(0, "#8b6570");
          roof.addColorStop(1, "#252d48");
          poly(
            [
              [x - 30, -h],
              [x, -h - 48],
              [x + 30, -h],
            ],
            roof,
          );
          for (let j = 8; j < 44; j += 5) {
            const w = j * 0.62;
            line(
              [
                [x - w, -h - 48 + j],
                [x + w, -h - 48 + j],
              ],
              "#e3b5a533",
              0.8,
            );
          }
          line(
            [
              [x, -h - 48],
              [x, -h - 62],
            ],
            "#d6b98b",
            1.5,
          );
          poly(
            [
              [x, -h - 62],
              [x + 23, -h - 58],
              [x, -h - 53],
            ],
            "#a74747",
          );
          for (let y = -h + 17; y < -20; y += 26) {
            oval(x, y, 5, 8, "#302d39");
            rect(x - 4, y, 8, 9, "#f3c67d");
            line(
              [
                [x, y - 5],
                [x, y + 9],
              ],
              "#624e46",
              1,
            );
          }
        }
        if (k === "castle") {
          oval(0, -12, 13, 20, "#252633");
          rect(-13, -12, 26, 12, "#252633");
          for (let j = -10; j < 13; j += 5)
            line(
              [
                [j, -15],
                [j, 0],
              ],
              "#735747",
              1,
            );
        }
        break;
      }
      case "waterfall": {
        let r = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          return seed / 4294967296;
        };
        let seed = s.seed || 1;
        for (let j = 0; j < 90; j++) {
          let x = (r() - 0.5) * 190,
            y = -135 + r() * 160,
            w = 12 + r() * 35;
          if (Math.abs(x) < 20) continue;
          let g = c.createLinearGradient(x - w, y - 12, x + w, y + 15);
          g.addColorStop(0, "#a4a0a0");
          g.addColorStop(1, "#303b4b");
          poly(
            [
              [x - w, y],
              [x - w * 0.4, y - 15],
              [x + w * 0.5, y - 10],
              [x + w, y + 12],
              [x, y + 20],
            ],
            g,
          );
        }
        let g = c.createLinearGradient(-28, 0, 28, 0);
        g.addColorStop(0, "#5695aa");
        g.addColorStop(0.4, "#e3f7f6");
        g.addColorStop(1, "#79b9ce");
        poly(
          [
            [-20, -122],
            [19, -122],
            [29, 24],
            [-30, 24],
          ],
          g,
        );
        for (let j = 0; j < 110; j++) {
          let x = (r() - 0.5) * 45,
            y = -120 + r() * 140;
          line(
            [
              [x, y],
              [x * 1.1, y + 8 + r() * 20],
            ],
            "#ffffff55",
            0.5 + r() * 1.8,
          );
        }
        for (let j = 0; j < 100; j++)
          oval(
            (r() - 0.5) * 115,
            23 + r() * 17,
            2 + r() * 13,
            1 + r() * 4,
            "#d9faff35",
          );
        break;
      }
      case "bridge": {
        rect(-100, -15, 200, 12, shade);
        for (const x of [-65, 65]) {
          rect(x - 5, -65, 10, 105, shade);
          line(
            [
              [x, -65],
              [0, -15],
            ],
            "#e4c7a2",
            2,
          );
          line(
            [
              [x, -65],
              [x * 1.5, -15],
            ],
            "#e4c7a2",
            2,
          );
        }
        break;
      }
      case "island":
        oval(0, 20, 90, 25, "#d7ad72");
        oval(0, 8, 72, 16, "#52856a");
        line(
          [
            [0, 10],
            [9, -65],
          ],
          "#77503d",
          9,
        );
        for (let j = 0; j < 7; j++) {
          let a = (j * Math.PI * 2) / 7;
          poly(
            [
              [9, -65],
              [9 + Math.cos(a) * 48, -65 + Math.sin(a) * 22],
              [9 + Math.cos(a + 0.4) * 32, -60 + Math.sin(a + 0.4) * 18],
            ],
            "#398568",
          );
        }
        break;
      case "volcano":
        poly(
          [
            [-95, 25],
            [-25, -100],
            [22, -100],
            [95, 25],
          ],
          shade,
        );
        poly(
          [
            [-25, -100],
            [-5, -83],
            [10, -100],
            [22, -100],
            [8, -65],
            [-10, -72],
            [-30, 0],
            [-36, -10],
          ],
          "#ff793d",
        );
        for (let j = 0; j < 8; j++)
          oval(Math.sin(j) * 18, -112 - j * 9, 13 + j * 3, 9 + j, "#a5a1aa55");
        break;
      case "airplane":
        c.translate(0, -100);
        poly(
          [
            [-90, 0],
            [-35, -8],
            [-15, -60],
            [0, -60],
            [-3, -8],
            [65, -8],
            [92, 0],
            [65, 9],
            [-3, 9],
            [-15, 47],
            [-30, 47],
            [-35, 9],
            [-90, 8],
          ],
          "#e2e8ee",
        );
        rect(50, -5, 15, 8, "#334c68");
        break;
      case "train":
        rect(-95, -35, 180, 48, shade);
        rect(-90, -65, 45, 32, shade);
        rect(-88, -58, 30, 18, "#b5e5f1");
        for (let j = 0; j < 5; j++) {
          oval(-72 + j * 35, 15, 13, 13, "#242638");
          rect(-37 + j * 24, -25, 15, 12, "#ffdda0");
        }
        line(
          [
            [-110, 30],
            [110, 30],
          ],
          "#b9a68e",
          5,
        );
        break;
      case "balloon":
        c.translate(0, -85);
        oval(0, 0, 48, 60, shade);
        oval(0, 0, 23, 60, "#ffcc7e88");
        line(
          [
            [-16, 48],
            [-12, 75],
          ],
          "#51404a",
          2,
        );
        line(
          [
            [16, 48],
            [12, 75],
          ],
          "#51404a",
          2,
        );
        rect(-15, 75, 30, 20, "#95603e");
        break;
      case "butterfly":
        for (const a of [-1, 1]) {
          oval(a * 26, -22, 27, 36, col);
          oval(a * 19, 13, 20, 25, "#e6a3bd");
          oval(a * 28, -25, 9, 13, "#f7d8a5");
        }
        oval(0, 0, 5, 30, "#292438");
        break;
      case "mushroom":
        rect(-12, -15, 24, 52, "#f0dfc0");
        oval(0, -20, 55, 26, col);
        for (let j = 0; j < 7; j++)
          oval(
            Math.sin(j * 4) * 40,
            -20 + Math.cos(j * 2) * 12,
            5,
            4,
            "#fff0d4",
          );
        break;
      case "cactus":
        line(
          [
            [0, 40],
            [0, -65],
          ],
          "#438b69",
          24,
        );
        line(
          [
            [-2, -5],
            [-35, -5],
            [-35, -38],
          ],
          "#438b69",
          15,
        );
        line(
          [
            [2, 8],
            [30, 8],
            [30, -24],
          ],
          "#438b69",
          15,
        );
        break;
      case "book":
        poly(
          [
            [-65, -40],
            [0, -25],
            [65, -40],
            [65, 30],
            [0, 45],
            [-65, 30],
          ],
          "#f5e5c7",
        );
        line(
          [
            [0, -25],
            [0, 45],
          ],
          "#92785e",
          3,
        );
        for (let j = 0; j < 5; j++)
          for (const a of [-1, 1])
            line(
              [
                [a * 8, -15 + j * 9],
                [a * 54, -25 + j * 9],
              ],
              "#aa9b87",
              2,
            );
        break;
      case "apple":
        oval(-16, 0, 30, 38, col);
        oval(16, 0, 30, 38, col);
        oval(-22, -15, 8, 13, "#ffffff55");
        line(
          [
            [0, -30],
            [6, -53],
          ],
          "#76513c",
          5,
        );
        oval(19, -48, 17, 7, "#548c59");
        break;
      case "clock":
        oval(0, 0, 53, 53, shade);
        oval(0, 0, 45, 45, "#f5e9d1");
        for (let j = 0; j < 12; j++) {
          let a = (j * Math.PI) / 6;
          line(
            [
              [Math.sin(a) * 36, Math.cos(a) * 36],
              [Math.sin(a) * 42, Math.cos(a) * 42],
            ],
            "#433d45",
            2,
          );
        }
        line(
          [
            [0, -27],
            [0, 0],
            [22, 12],
          ],
          "#38323e",
          4,
        );
        break;
      case "umbrella":
        line(
          [
            [0, -30],
            [0, 45],
            [10, 51],
            [18, 44],
          ],
          "#d6c6b1",
          4,
        );
        c.beginPath();
        c.arc(0, -20, 58, Math.PI, 0);
        c.fillStyle = shade;
        c.fill();
        break;
      case "dragon": {
        c.translate(0, -100);
        const skin = c.createLinearGradient(0, -65, 0, 65);
        skin.addColorStop(0, "#a3bb83");
        skin.addColorStop(0.5, s.color || "#477b60");
        skin.addColorStop(1, "#203f40");
        for (const side of [-1, 1]) {
          c.save();
          c.scale(side, 1);
          c.beginPath();
          c.moveTo(0, 8);
          c.quadraticCurveTo(35, -65, 100, -85);
          c.quadraticCurveTo(75, -43, 91, -12);
          c.quadraticCurveTo(55, -25, 52, 15);
          c.quadraticCurveTo(29, -1, 0, 20);
          c.fillStyle = "#547c72";
          c.fill();
          c.strokeStyle = "#a5b88a";
          c.lineWidth = 2;
          c.stroke();
          for (const p of [
            [100, -85],
            [91, -12],
            [52, 15],
          ])
            line([[8, 8], [35, -24], p], "#294e48", 2);
          c.restore();
        }
        c.beginPath();
        c.moveTo(30, -8);
        c.bezierCurveTo(8, 45, -40, 42, -94, 60);
        c.bezierCurveTo(-55, 18, -23, 10, -10, -10);
        c.bezierCurveTo(8, -38, 30, -35, 44, -58);
        c.lineTo(65, -52);
        c.bezierCurveTo(47, -20, 42, -9, 30, -8);
        c.fillStyle = skin;
        c.fill();
        oval(11, 5, 35, 20, skin);
        oval(55, -49, 24, 15, skin);
        oval(72, -43, 16, 8, skin);
        poly(
          [
            [43, -60],
            [35, -81],
            [53, -62],
          ],
          "#e5d6ac",
        );
        poly(
          [
            [57, -62],
            [59, -79],
            [65, -59],
          ],
          "#e5d6ac",
        );
        oval(64, -53, 5, 4, "#ffcc65");
        oval(65, -53, 1.5, 4, "#18262a");
        line(
          [
            [61, -41],
            [81, -40],
          ],
          "#223b39",
          1.5,
        );
        for (let j = 0; j < 7; j++)
          poly(
            [
              [-22 + j * 8, -7 - j * 2],
              [-25 + j * 8, -19 - j * 2],
              [-15 + j * 8, -9 - j * 2],
            ],
            "#c5b88a",
          );
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 5; i++) {
            let x = -14 + i * 9,
              y = -6 + j * 5;
            if ((x - 10) ** 2 / 900 + (y - 5) ** 2 / 300 < 1) {
              c.beginPath();
              c.arc(x, y, 4, 0, Math.PI);
              c.strokeStyle = "#c1d0a34d";
              c.lineWidth = 0.8;
              c.stroke();
            }
          }
        for (const x of [-10, 26]) {
          line(
            [
              [x, 13],
              [x - 8, 30],
              [x + 5, 35],
            ],
            "#365e50",
            7,
          );
          for (let j = 0; j < 3; j++)
            line(
              [
                [x + 3 + j * 3, 35],
                [x + 5 + j * 3, 39],
              ],
              "#e1d3ac",
              1.5,
            );
        }
        break;
      }
      case "blackhole": {
        c.translate(0, -75);
        c.scale(1.35, 1.35);
        let glow = c.createRadialGradient(0, 0, 20, 0, 0, 120);
        glow.addColorStop(0, "#ffdcac00");
        glow.addColorStop(0.4, "#ff9b3855");
        glow.addColorStop(1, "#ff6a0000");
        oval(0, 0, 120, 85, glow);
        c.save();
        c.rotate(-0.16);
        for (let j = 0; j < 65; j++) {
          c.beginPath();
          c.ellipse(0, 0, 38 + j * 1.05, 13 + j * 0.31, 0, 0, Math.PI * 2);
          c.strokeStyle = `rgba(255,${150 + Math.floor(85 * Math.sin(j * 0.13) ** 2)},${70 + j},${0.14 * (1 - j / 70)})`;
          c.lineWidth = 2;
          c.stroke();
        }
        c.restore();
        c.beginPath();
        c.ellipse(0, -5, 40, 44, 0, Math.PI, 2 * Math.PI);
        c.strokeStyle = "#ffce87";
        c.shadowColor = "#ff913f";
        c.shadowBlur = 14;
        c.lineWidth = 5;
        c.stroke();
        c.shadowBlur = 0;
        oval(0, 0, 34, 34, "#03040b");
        c.save();
        c.rotate(-0.16);
        c.beginPath();
        c.ellipse(0, 0, 72, 18, 0, 0, Math.PI);
        c.strokeStyle = "#ffe0a2";
        c.lineWidth = 4;
        c.shadowColor = "#ff993c";
        c.shadowBlur = 10;
        c.stroke();
        c.restore();
        break;
      }
      case "fish":
      case "whale":
        oval(0, 0, k === "whale" ? 65 : 35, 25, shade);
        poly(
          [
            [-30, 0],
            [-70, -25],
            [-65, 25],
          ],
          col,
        );
        oval(22, -6, 4, 4, "#111a2b");
        break;
    }
  }
}
