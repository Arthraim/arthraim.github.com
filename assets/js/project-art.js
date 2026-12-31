// Every cover uses the same 360 × 140 drawing space. Only a hovered or
// keyboard-focused card needs an animation frame.
(() => {
  const { PI, sin, cos, sqrt, abs, max, min, pow } = Math;
  const turn = 2 * PI;

  function ink(ctx) {
    let seed;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    function dot(x, y, radius, alpha = 1) {
      if (alpha <= 0 || radius <= 0) return;
      ctx.globalAlpha = min(1, alpha);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, turn);
      ctx.fill();
    }

    function line(x, y, X, Y, r = .75, a = 1, step = 2.1) {
      // Keep the sample count stable as a tick rotates on the light meter.
      const n = max(1, Math.ceil(Math.hypot(X - x, Y - y) / step - 1e-6));
      for (let i = 0; i <= n; i++) {
        dot(x + (X - x) * i / n, y + (Y - y) * i / n, r, a);
      }
    }

    function ring(x, y, rx, ry, r = .65, a = 1, n = 100) {
      for (let i = 0; i < n; i++) {
        dot(x + rx * cos(turn * i / n), y + ry * sin(turn * i / n), r, a);
      }
    }

    // Sample a shape once into a stippled point cloud. The offscreen mask
    // is never displayed. Each point can move independently at render time.
    function cloud(w, h, paint, spacing = 1.5) {
      const mask = document.createElement('canvas');
      mask.width = w * 2;
      mask.height = h * 2;
      const m = mask.getContext('2d', { willReadFrequently: true });
      m.scale(2, 2);
      paint(m);
      const pixels = m.getImageData(0, 0, mask.width, mask.height).data;
      const points = [];
      for (let row = 0; row * spacing < h; row++) {
        for (let col = 0; col * spacing < w; col++) {
          const x = spacing * (col + (row % 2) / 2 + .4 * random());
          const y = spacing * (row + .4 * random());
          if (x >= w || y >= h) continue;
          const j = (Math.floor(y * 2) * mask.width + Math.floor(x * 2)) * 4;
          const shade = (1 - pixels[j] / 255) * pixels[j + 3] / 255;
          if (shade < .03) continue;
          points.push([x, y, spacing * (.28 + .26 * random()) * pow(shade, .35), .6 + .4 * shade]);
        }
      }
      return points;
    }

    function stamp(points, x, y, angle = 0, sx = 1, sy = sx) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(sx, sy);
      for (const p of points) dot(...p);
      ctx.restore();
    }

    // The sine stack moves through phase, retaining the same grain at rest.
    function fourier(t) {
      for (let row = -13; row <= 13; row++) {
        const k = row / 13;
        for (let i = 0; i <= 173; i++) {
          const u = i / 173;
          const envelope = sin(PI * u);
          const phase = turn * u * 1.55 - t + k * 1.25;
          const y = 71 + envelope * (37 * sin(phase) + 12 * sin(phase * 2.0 - k * 2 + .65)
            + 5 * sin(3 * phase + t)) + k * 8;
          const scatter = pow(random(), 9) * 14;
          dot(16 + i * 1.9 + scatter * (random() - .5), y + scatter * (random() - .5),
            .5 + random() * .37, (.22 + envelope * .82) * (1 - scatter / 17));
        }
      }
    }

    // The game's pixel mascot, in three positions on a foreshortened board.
    function chess() {
      const bot = cloud(72, 64, m => {
        m.scale(2, 2);
        m.fill(new Path2D('M1 2h10v5h14V2h10v9h-4v4h4v12h-6v4H7v-4H1V15h4v-4H1z'));
        m.fillStyle = '#ddd';
        m.fill(new Path2D('M4 4h4v4H4zm24 0h4v4h-4zM8 9h20v4h3v4h2v7h-6v4H9v-4H3v-7h2v-4h3z'));
        m.fillStyle = 'black';
        m.fillRect(8, 14, 20, 10);
        m.clearRect(11, 16, 4, 6);
        m.clearRect(21, 16, 4, 6);
      }, 1.26);
      return t => {
        for (let j = 0; j < 30; j++) {
          const v = j / 30;
          for (let i = 0; i < 144; i++) {
            const u = i / 144;
            const tile = Math.floor(j / 6) + Math.floor(i / 16);
            const shade = tile % 2 ? .22 : .92;
            dot(180 + (u - .5) * (199 + 122 * v), 78 + v * (36 + v * 18),
              .5 + random() * .33, shade * (.48 + v * .5));
          }
        }
        for (let i = -1; i <= 1; i++) {
          const s = i ? .69 : 1.1;
          const hop = pow(.5 - .5 * cos(2*t + i * 1.25), 3);
          const x = 180 + i * 80;
          const y = (i ? 71 : 66) - hop * 11;
          stamp(bot, x - 36 * s, y - 53 * s + 13, 0, s);
          ring(x, i ? 99 : 105, 35 * s, 6 * s, .75, .65 - hop * .35, 72);
        }
      };
    }

    // Church of the Light. Leave the two slits unpainted, then let the
    // changing light fall across the concrete, pews and centre aisle.
    function architect() {
      const chapel = cloud(320, 120, m => {
        const plane = (path, shade) => {
          m.fillStyle = shade;
          m.fill(new Path2D(path));
        };
        // End wall, formwork joints and tie holes.
        m.fillRect(107, 8, 106, 84);
        for (let x = 107; x < 213; x += 26.5) {
          for (let y = 8; y < 92; y += 21) {
            m.clearRect(x, y, 26.5, .8);
            m.clearRect(x, y, .8, 21);
            for (const dx of [5, 21]) {
              for (const dy of [5, 16]) m.clearRect(x + dx, y + dy, 1.6, 1.6);
            }
          }
        }
        m.clearRect(157, 8, 6, 84);
        m.clearRect(107, 39, 106, 4);

        // Receding walls and the oblique plane cutting through the nave.
        plane('M0 0H91L105 8V92L0 110Z', '#555');
        plane('M215 8L228 0H320V110L215 92Z', '#222');
        for (const x of [65, 91, 231, 272]) m.clearRect(x, 0, 1.5, 99);
        plane('M0 9L103 53V55L0 12Z', '#ccc');
        plane('M217 53L320 9V11L217 55Z', '#aaa');
        plane('M249 0H269V102L249 98Z', 'white');
        plane('M255 0H320V106L262 98Z', '#666');
        plane('M0 111L107 93H213L320 111V120H0Z', '#aaa');
        plane('M140 82H180V85H140ZM144 85H176V92H144Z', '#111');
        for (const side of [-1,1]) {
          m.save();
          m.translate(160, 0);
          m.scale(side, 1);
          for (const [y, inner, outer, h] of [[84,28,69,6],[89,35,93,8],[96,46,122,11],[106,62,157,14]]) {
            m.clearRect(inner - 2, y - 2, outer - inner + 3, 2);
            m.fillStyle = 'black';
            m.fillRect(inner, y, outer - inner, h);
          }
          m.restore();
        }
      }, 1.64);
      return t => {
        const light = sin(t);
        const shift = light * 41;
        for (const [x,y,r,a] of chapel) {
          const edge = min(1, x/79, (320-x)/79, (122-y)/8);
          const distance = y - 92;
          const shaft = distance > 0
            ? (x - 160 - shift * distance / 28) / (3 + distance * .46)
            : (y - 41 + max(0, abs(x-160) - 53) * (.28 + .23*light)) / (4.5 + 1.3*light);
          const glow = .93 * Math.exp(-shaft * shaft);
          const strength = edge * (1 - glow);
          const dust = (1 - edge) * 6;
          const phase = t + x * 5 + y * 7;
          dot(x + 20 + dust * sin(phase), y + 10 + dust * cos(phase),
            r * (.55 + .68 * strength), a * sqrt(strength));
        }
      };
    }

    // Three octaves reduced to strings of dots. Black notes retain their
    // two / three spacing, with a travelling accent through the registers.
    function piano(t) {
      for (let i = 0; i < 42; i++) {
        const sharp = i % 2 === 1;
        if (sharp && (i % 14 === 5 || i % 14 === 13)) continue;
        const u = (i + .5) / 42;
        const phase = turn * u - t;
        const accent = pow(.5 + .5 * cos(phase * 2 - .4), 5);
        const crest = 15 * sin(phase + 1.5) + 5 * sin(phase * 2);
        const x = 27 + u * 306;
        const y = 70 + crest + (sharp ? -11 : 8);
        const span = (sharp ? 20 : 28) + 5 * accent;
        const width = sharp ? 2 : 0;
        for (let j = -18; j <= 18; j++) {
          const v = j / 18;
          const tail = pow(abs(v), 5);
          for (let k = -width; k <= width; k++) {
            const drift = tail * (2 + 6 * accent);
            const dx = k * 1.7 + drift * (random() - .5);
            const dy = v * span + drift * (random() - .5);
            dot(x + dx, y + dy, (sharp ? .67 : .68) + .17 * accent,
              (sharp ? .93 : .61) * (1 - tail * .94));
          }
        }
      }
    }

    // A classical profile framed by three overlapping life spans. Each year
    // is 1.9 units, from Socrates' birth to Aristotle's death (BCE).
    function philosophy() {
      const bust = cloud(104, 108, m => {
        const fill = (d, shade = '#111') => {
          m.fillStyle = shade;
          m.fill(new Path2D(d));
        };
        fill('M6 106Q11 91 31 86L35 66Q17 47 21 26Q26 4 53 4Q76 3 84 22L83 36L92 50L84 54L85 60L88 73Q85 94 70 94L62 90L65 101L77 106Z');
        fill('M46 48Q55 42 54 32L67 24L82 28L82 39L90 49L79 51L80 56Q67 53 62 60L51 53Z', '#ccc');
        fill('M63 38Q72 33 82 37L78 40L70 42Z');
        fill('M67 44L74 45L69 51ZM70 60Q76 58 84 62L84 64L78 62Z', '#eee');
        fill('M57 62Q63 74 81 67L72 74L80 73L70 85L62 82L65 88L50 79Z', '#888');
        fill('M38 73L34 89L56 101L50 90L57 90Z', '#aaa');
        fill('M11 104L31 90L46 104L29 96Z', '#ddd');
        m.lineWidth = 2;
        m.strokeStyle = '#aaa';
        for (let i = 0; i < 42; i++) {
          const a = i * 2.4;
          const r = sqrt(i / 42);
          const x = 47 + 32 * r * cos(a);
          const y = 30 + 24 * r * sin(a) - .33 * (x - 47);
          m.beginPath();
          m.arc(x, y, 5, 0, turn);
          m.fillStyle = '#111';
          m.fill();
          m.beginPath();
          m.arc(x, y, 3, a, a + PI);
          m.stroke();
        }
      }, 1.39);
      return t => {
        const sweep = .5 - .5 * cos(t);
        for (const [start, end, y] of [[470,399,35], [427,347,67], [384,322,98]]) {
          const a = 39 + (470 - start) * 1.9;
          const b = 39 + (470 - end) * 1.9;
          for (let x = 22; x < 342; x += 2.5) {
            if (x > 122 && x < 240) continue;
            const inRange = x >= a && x <= b;
            dot(x, y, inRange ? .93 : .63, inRange ? .95 : .32);
            if (inRange) {
              const d = x - a - (b - a) * sweep;
              const h = 2 + 11 * Math.exp(-d * d / 260);
              for (let dy = 2; dy <= h; dy += 2) {
                dot(x, y + dy, .7, .75);
                dot(x, y - dy, .7, .75);
              }
            }
          }
          for (const x of [a, b]) {
            if (x < 122 || x > 240) ring(x, y, 4.6, 4.6, .94, 1, 16);
          }
        }
        for (const [x,y,r,a] of bust) {
          const offset = 4 * pow(sin(t / 2), 2) * pow(random(), 5);
          dot(124 + x + offset * sin(y + t), y + 9 + offset * cos(x + t), r, a);
        }
        for (let i = -32; i <= 32; i++) {
          const h = i % 5 ? 3 : 7;
          line(180 + i * 5, 124, 180 + i * 5, 124 + h, .65, .76);
        }
      };
    }

    // A keeper and three lines of 3–4–3, as in the archived TBWC squad.
    function football() {
      const formation = [
        [39,70],
        [112,30], [103,70], [112,110],
        [191,24], [180,54], [180,86], [191,116],
        [269,31], [302,70], [269,109]
      ];
      const lanes = [[0,1],[0,2],[0,3],[1,4],[1,5],[2,5],[2,6],[3,6],[3,7],
        [4,8],[5,8],[5,9],[6,9],[6,10],[7,10],[8,9],[10,9]];
      const passes = [[0,3],[3,6],[6,9],[9,8]];
      return t => {
        const play = t / turn * (passes.length + 1) - .5;
        const players = formation.map(([x,y], i) => [
          x + (i ? 5 * sin(t + y / 30) : 0),
          y + 2 * sin(t - x / 60)
        ]);
        for (const [from,to] of lanes) {
          const [x,y] = players[from], [X,Y] = players[to];
          line(x,y,X,Y,.66,.55,3.1);
        }
        // A pulse passes from player to player, fading at either end.
        passes.forEach(([from,to], i) => {
          const [x,y] = players[from], [X,Y] = players[to];
          for (let j = 0; j <= 40; j++) {
            const u = j / 40;
            const power = max(0, 1 - abs(play - i - u) * 2.5);
            dot(x + (X - x)*u, y + (Y - y)*u, 1.18, power * sin(PI*u));
          }
        });
        players.forEach(([x,y], i) => {
          const pulse = pow(.5 + .5*cos(t - i*.68), 5);
          const radius = 9 + pulse * 2;
          ring(x, y, radius, radius, .91, .9, 28);
          for (let j = 0; j < 90; j++) {
            const r = (i ? 7 : 4) * sqrt(j / 90);
            const a = j * 2.4 + t;
            dot(x + r*cos(a), y + r*sin(a), .87, 1 - .5*j/90);
          }
          for (let j = 0; j < 48; j++) {
            const r = radius + 2 + random() * 4;
            const a = j * turn / 48 - t;
            dot(x + r*cos(a), y + r*sin(a), .64, .24 + .65*pulse);
          }
        });
      };
    }

    function meter(t) {
      const angle = .48 * sin(t);
      for (const sign of [-1,1]) {
        // Split viewfinder and exposure compensation marks.
        const x = 180 + sign * 140;
        for (const y of [29, 113]) {
          line(x, y, x - sign * 26, y, .86);
          line(x, y, x, y + (71 - y) * .5, .86);
        }
        line(x - sign * 10, 71, x - sign * 22, 71, .85);
        if (sign > 0) line(x - sign * 16, 65, x - sign * 16, 77, .85);
        for (let j = 0; j < 9; j++) {
          const h = j % 4 ? 3 : 6;
          const dx = 180 + sign * (73 + j * 5);
          line(dx, 71 - h, dx, 71 + h, .72, .7);
        }
        dot(180 + sign * 93 + 20 * sin(t), 56, 2);
      }
      for (const r of [60,57,46,38,34]) ring(180, 71, r, r, .74, .95, 3 * r);
      for (let i = 0; i < 120; i++) {
        const a = i * turn / 120 + angle;
        const l = i % 5 ? 51 : 47;
        line(180 + 56*cos(a), 71 + 56*sin(a), 180 + l*cos(a), 71 + l*sin(a), .67, 1, 1.8);
        if (i % 5 === 0) {
          const b = a - angle * 1.5;
          dot(180 + 42*cos(b), 71 + 42*sin(b), i % 10 ? 1.25 : 2.1);
        }
      }
      // Tangent edges of seven iris blades enclosing a variable aperture.
      const iris = 14 + 7 * sin(t);
      for (let j = 0; j < 7; j++) {
        const a = j * turn / 7 + angle;
        for (let row = 0; row < 14; row++) {
          const r = iris + (33 - iris) * row / 14;
          const count = 10 + row;
          for (let k = 1; k < count; k++) {
            const b = a + Math.acos(iris / r) + k * turn / (7 * count);
            dot(180 + r*cos(b), 71 + r*sin(b), .7 + random() * .14, 1 - .4*k/count);
          }
        }
      }
    }

    function cube(t) {
      const yaw = t + .62;
      const tilt = .5 + .22 * sin(2*t);
      function rotate(x,y,z) {
        const u = x*cos(yaw) + z*sin(yaw);
        const w = z*cos(yaw) - x*sin(yaw);
        return [u, y*cos(tilt) + w*sin(tilt), w*cos(tilt) - y*sin(tilt)];
      }
      // Gyro traces run behind the far faces and cross in front of the cube.
      for (const sign of [-1,1]) {
        for (let i = 0; i < 290; i++) {
          const a = turn * i / 290;
          const x = 137 * cos(a);
          if (abs(x) < 55 && sin(a) < 0) continue;
          const y = 24 * sin(a) + x * sign * (.23 + .09 * sin(t));
          dot(180 + x, 71 + y, .66, sin(a) > 0 ? .85 : .42);
        }
        const a = sign * (t + .55);
        const x = 137 * cos(a);
        if (abs(x) >= 55 || sin(a) > 0) {
          ring(180 + x, 71 + 24 * sin(a) + x * sign * (.23 + .09 * sin(t)), 3.2, 3.2, .9, 1, 12);
        }
      }
      for (let axis = 0; axis < 3; axis++) {
        const n = [0,0,0];
        n[axis] = 1;
        const [nx,ny,nz] = rotate(...n);
        const sign = Math.sign(nz);
        const light = sign * (.4*nx + .55*ny + .25*nz);
        for (let i = -20; i <= 20; i++) {
          for (let j = -20; j <= 20; j++) {
            const v = [0,0,0];
            v[axis] = 20*sign;
            v[(axis + 1) % 3] = i;
            v[(axis + 2) % 3] = j;
            const [x,y,z] = rotate(...v);
            const scale = 1.65 / (1 - z / 300);
            const edge = abs(i) === 20 || abs(j) === 20;
            const grid = i % 5 === 0 || j % 5 === 0;
            dot(180 + x*scale, 71 + y*scale, edge ? .97 : grid ? .74 : .48 + .38*light,
              edge ? 1 : grid ? .87 : .65 + .35*light);
          }
        }
      }
    }

    function mole() {
      const card = spy => cloud(65, 91, m => {
        m.fill(new Path2D('M7 1H58Q64 1 64 7V84Q64 90 58 90H7Q1 90 1 84V7Q1 1 7 1Z'));
        if (spy) {
          m.fillStyle = 'white';
          m.fill(new Path2D('M7 41L15 35L20 19L32 22L45 19L50 35L58 41ZM12 47H29L32 49L36 47H53Q50 65 36 57L32 52L29 57Q15 65 12 47ZM12 63L23 61L32 78L42 61L53 63L43 70L47 75H18L22 70Z'));
          m.clearRect(6, 6, 4, 4);
          m.clearRect(55, 81, 4, 4);
        } else {
          m.fillStyle = 'white';
          m.fillRect(3, 3, 59, 85);
          m.fillStyle = 'black';
          m.fill(new Path2D('M18 36Q18 22 33 22C51 22 52 39 42 46Q34 51 35 56H28Q27 48 35 42C43 36 40 29 33 29Q26 29 26 36ZM28 62H36V70H28Z'));
          m.fillRect(6, 7, 5, 5);
          m.fillRect(54, 79, 5, 5);
        }
      }, 1.36);
      const back = card(false), front = card(true);
      return t => {
        const fan = (1 - cos(t)) / 2;
        for (const i of [-2,2,-1,1,0]) {
          const rot = i * (.18 + .035 * fan);
          const x = 180 + i * (53 + fan * 6);
          const y = 63 + 5 * abs(i) - (i ? 0 : 8 * fan);
          const sx = i ? .85 : cos(PI * fan);
          stamp(!i && sx > 0 ? front : back,
            x - 32 * abs(sx) * cos(rot) + 45 * sin(rot),
            y - 32 * abs(sx) * sin(rot) - 45 * cos(rot), rot, abs(sx), 1);
        }
      };
    }

    const scenes = {
      fourier: () => fourier, chess, architect, piano: () => piano,
      philosophy, football, meter: () => meter, cube: () => cube, mole,
    };

    seed = 31;
    const scene = scenes[ctx.canvas.dataset.art]?.();
    if (!scene) return;
    ctx.scale(ctx.canvas.width / 360, ctx.canvas.height / 140);
    return t => {
      seed = 42;
      ctx.clearRect(0, 0, 360, 140);
      scene(t);
    };
  }

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const redraw = new Map();
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
      redraw.get(target)();
    }
  });

  document.querySelectorAll('.work-art').forEach(canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const draw = ink(ctx);
    if (!draw) return;
    const link = canvas.closest('a');
    canvas.hidden = false;
    let frame, start, last;
    function animate(now) {
      if (now - last >= 1000 / 36) {
        draw(turn * ((now - start) % 4800) / 4800);
        last = now;
      }
      frame = requestAnimationFrame(animate);
    }
    function update() {
      const active = !document.hidden && visible.has(canvas) && !reduceMotion.matches
        && (link.matches(':focus-visible') || (matchMedia('(hover: hover)').matches && link.matches(':hover')));
      if (active && !frame) {
        start = last = performance.now();
        frame = requestAnimationFrame(animate);
      } else if (!active && frame) {
        cancelAnimationFrame(frame);
        frame = null;
        draw(0);
      }
    }
    draw(0);
    for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
      link.addEventListener(event, update);
    }
    reduceMotion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    redraw.set(canvas, update);
    observer.observe(canvas);
  });
})();
