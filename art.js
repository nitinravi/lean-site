// Artwork for the page. One small square is one fact. Everything is drawn on canvas, only while it is on screen.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, f) => a + (b - a) * f, ease = f => f * f * (3 - 2 * f);
  const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const INK = [17, 19, 18], GOLD = [31, 77, 58], RED = [138, 47, 42], MINT = [154, 214, 184];
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, blend = (a, b, f) => a.map((v, i) => mix(v, b[i], f));
  const live = new Set();

  function mount(cv, draw) {
    const g = cv.getContext('2d'), o = { W: 0, H: 0 };
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2); o.W = cv.clientWidth; o.H = cv.clientHeight;
      cv.width = o.W * d; cv.height = o.H * d; g.setTransform(d, 0, 0, d, 0, 0); o.paint(calm ? 1200 : performance.now());
    };
    o.paint = t => { if (!o.W) return; g.clearRect(0, 0, o.W, o.H); draw(g, o.W, o.H, t / 1000); };
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver(e => { if (!e[0].isIntersecting) return live.delete(o); live.add(o); if (calm) o.paint(1200); }).observe(cv);
    return o;
  }
  if (calm) addEventListener('scroll', () => live.forEach(o => o.paint(1200)), { passive: true });
  else (function loop(t) { requestAnimationFrame(loop); live.forEach(o => o.paint(t)); })(0);

  // A pinned scene: scroll position picks the step, with a rest at each one
  function scene(sec, draw) {
    const caps = [...sec.querySelectorAll('.cap')], ticks = [...sec.querySelectorAll('.ticks i')]; let was = -1;
    mount(sec.querySelector('canvas'), (g, W, H, t) => {
      const r = sec.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight)) * caps.length;
      let i = Math.min(caps.length - 1, Math.floor(p)), f = i === caps.length - 1 ? 0 : clamp((p - i - .55) / .45);
      const now = f > .5 ? i + 1 : i; if (calm) { i = now; f = 0; }
      if (now !== was) { was = now; caps.forEach((c, k) => { c.classList.toggle('on', k === now); c.classList.toggle('past', k < now); }); ticks.forEach((c, k) => c.classList.toggle('on', k <= now)); }
      draw(g, W, H, t, i, f, now);
    });
  }

  // Scene 1: decisions are spoken, a few are written down, the rest are forgotten, Lean remembers all of them
  const s1 = document.querySelector('[data-scene=fact]'), tag = s1.querySelector('.tag'), note = tag.querySelector('span'), line = tag.querySelector('b');
  const NOTE = ['Said in Monday’s meeting', 'Nobody wrote this one down', 'Forgotten a month later', 'June. Decided in Monday’s meeting.'];
  scene(s1, (g, W, H, t, i, f, now) => {
    const small = W < 700, C = small ? 20 : 48, R = small ? 20 : 16, N = C * R, s = small ? 5 : 7, bars = small ? 40 : 96, per = N / bars;
    const top = H * (small ? .36 : .42), mid = mix(top, H, .46);
    const big = Math.min(W * .84 / C, (H * .93 - top) / R), bx = (W - big * (C - 1)) / 2, by = top + (H * .95 - top - big * R) / 2 + big / 2;
    const lit = small ? big * .62 : Math.min(W * .4 / C, big * .8), lx = W * (small ? .94 : .93) - lit * (C - 1), ly = mid - lit * (R - 1) / 2;
    const hero = Math.floor(R * .55) * C + Math.floor(C * .5);
    const order = k => (k * 367 + 41) % N, kept = k => k !== hero && rnd(k + 3) < .3;
    const pos = (k, st) => {
      const c = k % C, r = Math.floor(k / C), q = k === hero ? Math.floor(N * .36) : order(k), b = Math.floor(q / per), j = q % per - (per - 1) / 2, u = b / (bars - 1);
      const env = .25 + .75 * Math.sin(Math.PI * u), amp = env * (.35 + .65 * Math.abs(Math.sin(b * .47 + t * 1.9) * Math.sin(b * .19 - t * 1.1)));
      const wy = mid + j * amp * (H - top) * .82 / per;
      if (st === 0) return [mix(W * .06, W * .94, u), wy, INK, .9];
      if (st === 3) return [bx + c * big, by + r * big, GOLD, 1];
      if (kept(k)) return [lx + c * lit, ly + r * lit, GOLD, 1];
      if (st === 1) return [mix(W * .06, W * (small ? .3 : .44), u), wy, INK, .85];
      return [mix(W * .03, W * (small ? .94 : .56), rnd(k)) + Math.sin(t * .6 + k) * 3, H * ((small ? .92 : .985) - Math.pow(rnd(k + 9), 3) * .13), RED, .4];
    };
    const slots = clamp(i === 0 ? f : i === 1 ? 1 : i === 2 ? 1 - f : 0);
    if (slots) { g.strokeStyle = rgba(INK, .16 * slots); g.lineWidth = 1; for (let k = 0; k < N; k++) if (!kept(k)) g.strokeRect(lx + k % C * lit - s / 2 + .5, ly + Math.floor(k / C) * lit - s / 2 + .5, s - 1, s - 1); }
    let hx = 0, hy = 0;
    for (let k = 0; k <= N; k++) {
      const id = k === N ? hero : k; if (k === hero) continue;
      const a = pos(id, i), e = ease(clamp(f * 1.5 - rnd(id + 5) * .5)); let [x, y, c, o] = a;
      if (e) { const b = pos(id, i + 1); x = mix(x, b[0], e); y = mix(y, b[1], i === 1 ? e * e : e); c = blend(c, b[2], e); o = mix(o, b[3], e); }
      if (id === hero) { hx = x; hy = y; const z = s * 2.3; g.fillStyle = rgba(now === 2 ? RED : GOLD, 1); g.fillRect(x - z / 2, y - z / 2, z, z); g.strokeStyle = rgba(now === 2 ? RED : GOLD, .5); const h = z + 8 + (calm ? 0 : Math.sin(t * 3) * 3); g.strokeRect(x - h / 2, y - h / 2, h, h); }
      else { const z = mix(s, big * .6, i === 3 ? 1 : i === 2 ? e : 0); g.fillStyle = rgba(c, o); g.fillRect(x - z / 2, y - z / 2, z, z); }
    }
    const w = tag.offsetWidth, h = tag.offsetHeight;
    tag.style.transform = `translate(${clamp(hx + 18, 10, W - w - 14)}px,${clamp(hy - h - 16, 0, H - h - 10)}px)`;
    if (note.textContent !== NOTE[now]) { note.textContent = NOTE[now]; line.textContent = now === 3 ? 'When do we launch?' : '“Let’s move the launch to June.”'; tag.className = 'tag' + (now === 2 ? ' lost' : now === 3 ? ' found' : ''); }
  });

  // Scene 2: a crowded market, still mostly open, where leads change and money moves to single industries.
  // The same 200 squares draw every chart.
  const s2 = document.querySelector('[data-scene=market]');
  scene(s2, (g, W, H, t, i, f, now) => {
    const small = W < 700, st = i + ease(f), top = Math.max(H * .4, ...[...s2.querySelectorAll('.cap:not(:first-child)')].map(c => c.offsetTop + c.offsetHeight + (small ? 22 : 30))), end = H * (small ? .93 : .95), room = end - top;
    const on = n => clamp(1 - Math.abs(st - n) * 2.6), WHITE = [247, 247, 245], SOFT = [183, 201, 191], UP = [63, 163, 119], DOWN = [201, 138, 62], OFF = [88, 122, 104];
    const text = (s, x, y, size, col, a, align = 'center', weight = 600) => { g.font = `${weight} ${size}px "Hanken Grotesk",sans-serif`; g.textAlign = align; g.fillStyle = rgba(col, a); g.fillText(s, x, y); };
    const wrap = (s, x, y, w, size, col, a) => { g.font = `400 ${size}px "Hanken Grotesk",sans-serif`; let l = ''; for (const word of s.split(' ')) { if (l && g.measureText(l + ' ' + word).width > w) { text(l, x, y, size, col, a, 'center', 400); y += size * 1.3; l = word; } else l += (l ? ' ' : '') + word; } text(l, x, y, size, col, a, 'center', 400); };
    // step 1: two grids of 100
    const g1 = Math.min(W * (small ? .37 : .33) / 10, (room - (small ? 104 : 84)) / 10, 32), gx = [W * (small ? .265 : .31), W * (small ? .735 : .69)];
    // step 2: a slope chart from 20% to 80%
    const x0 = small ? W * .32 : Math.max(W * .26, W / 2 - 330), x1 = W - x0, yb = end - 34, yv = v => mix(yb, top + 14, (v - 20) / 60);
    // step 3: one square is $100 million
    const g3 = Math.min(W * .4 / 10, (room - 78) / 11, 30), base = end - 34;
    // step 4: four industries
    const X = small ? [.27, .74, .27, .74] : [.17, .39, .61, .83], g4 = small ? Math.min(14, (room / 2 - 40) / 7) : Math.min(36, (room - 60) / 7, W * .026);
    const Y = small ? [top + 30 + g4 * 3.5, top + 30 + g4 * 3.5, top + room / 2 + 30 + g4 * 3.5, top + room / 2 + 30 + g4 * 3.5] : Array(4).fill(top + (room + 30) / 2);
    const at = (k, n) => {
      if (n === 0) return [rnd(k) * W, mix(top, H, rnd(k + 40)), 5, OFF, 0];
      if (n === 1) { const b = k < 100 ? 0 : 1, q = k % 100, lit = q < (b ? 7 : 11); return [gx[b] + (q % 10 - 4.5) * g1, top + (Math.floor(q / 10) + .5) * g1, g1 * .72, lit ? UP : OFF, lit ? 1 : .5]; }
      if (n === 2) { const b = k < 100, u = k % 100 / 99, tip = k % 100 === 0 || k % 100 === 99; return [mix(x0, x1, u), yv(b ? mix(33, 70, u) : mix(72, 38, u)), tip ? 13 : 4, b ? UP : DOWN, 1]; }
      if (n === 3) { const b = k < 35 ? 0 : 1, q = b ? k - 35 : k; if (q > 100) return [gx[1], base, 3, UP, 0]; return [gx[b] + (q % 10 - 4.5) * g3, base - (Math.floor(q / 10) + .5) * g3, g3 * .74, b ? UP : OFF, 1]; }
      const b = k % 4, q = Math.floor(k / 4); if (q > 48) return [W * X[b], Y[b], 3, UP, 0]; return [W * X[b] + (q % 7 - 3) * g4, Y[b] + (Math.floor(q / 7) - 3) * g4, g4 * .7, MINT, 1];
    };
    for (let k = 0; k < 200; k++) {
      let [x, y, s, c, a] = at(k, i); const e = ease(clamp(f * 1.3 - rnd(k + 5) * .3));
      if (e) { const b = at(k, i + 1); x = mix(x, b[0], e); y = mix(y, b[1], e); s = mix(s, b[2], e); c = blend(c, b[3], e); a = mix(a, b[4], e); }
      if (a > .01) sq(g, x, y, s, c, a);
    }
    let a = on(1); if (a) [['11 in 100', 'US businesses on Ramp pay for an AI notetaker'], ['7 in 100', 'Microsoft 365 business seats pay for Copilot']].forEach(([n, s], b) => { const y = top + g1 * 10 + (small ? 32 : 40); text(n, gx[b], y, small ? 24 : 32, WHITE, a); wrap(s, gx[b], y + (small ? 21 : 27), small ? W * .42 : Math.min(420, W * .34), small ? 14 : 17, SOFT, a); });
    a = on(2); if (a) {
      const z = small ? 14 : 19; [['Fireflies', 72, x0 - 16, 'right'], ['Granola', 33, x0 - 16, 'right'], ['Granola', 70, x1 + 16, 'left'], ['Fireflies', 38, x1 + 16, 'left']].forEach(([n, v, x, al]) => { text(v + '%', x, yv(v) + 3, small ? 20 : 30, WHITE, a, al); text(n, x, yv(v) + (small ? 20 : 26), z, SOFT, a, al, 400); });
      text('Dec 2025', x0, end - 4, small ? 13 : 15, SOFT, a, 'center', 400); text('Dec 2026', x1, end - 4, small ? 13 : 15, SOFT, a, 'center', 400);
    }
    a = on(3); if (a) [['$3.5B', '2025', 4], ['$10.1B', '2026', 11]].forEach(([n, s, r], b) => { text(n, gx[b], base - r * g3 - 12, small ? 24 : 34, WHITE, a); text(s, gx[b], end - 6, small ? 14 : 17, SOFT, a, 'center', 400); });
    a = on(4); if (a) ['Life sciences', 'Manufacturing', 'Finance', 'Software'].forEach((n, b) => text(n, W * X[b], Y[b] - g4 * 3.5 - 12, small ? 15 : 20, WHITE, a));
  });

  // Industry tiles and the closing wave
  const sq = (g, x, y, s, c, a) => { g.fillStyle = rgba(c, a); g.fillRect(x - s / 2, y - s / 2, s, s); };
  const ART = {
    helix(g, W, H, t) {
      const n = Math.round(H / 14), A = Math.min(W * .3, 170);
      g.save(); g.translate(W / 2, H * .45); g.rotate(.42);
      for (let i = -n; i < n; i++) {
        const y = i * 13, p = i * .235 + t * .55, x = Math.sin(p) * A, z = Math.cos(p);
        if (i % 2 === 0) for (let q = -.86; q <= .86; q += .172) sq(g, x * q, y, 3, MINT, .5);
        sq(g, x, y, 9 + z * 5, [255, 255, 255], .62 + z * .36); sq(g, -x, y, 9 - z * 5, MINT, .62 - z * .36);
      }
      g.restore();
    },
    gear(g, W, H, t) {
      // rings keep the same spacing as the squares along them, so small tiles stay crisp
      const p = H < 170 ? 10 : 12, wheel = (cx, cy, R, teeth, a, c) => {
        for (let r = R; r > R * .32; r -= p) { const n = Math.round(r * 6.283 / p); for (let i = 0; i < n; i++) { const th = i / n * 6.283; if (r > R - p * 1.5 && Math.cos(th * teeth) < 0) continue; sq(g, cx + Math.cos(th + a) * r, cy + Math.sin(th + a) * r, p * .5, c, .88); } }
      };
      const R = H * .62; wheel(W * .4, H * .42, R, 10, t * .12, INK); wheel(W * .4 + R * 1.62, H * .66, R * .62, 7, -t * .19 + .2, RED);
    },
    bars(g, W, H, t) {
      const n = Math.floor((W - 30) / 13);
      for (let i = 0; i < n; i++) { const h = Math.round((.3 + .42 * i / n + .17 * Math.sin(i * .9 + t * .8) + .1 * Math.sin(i * 2.3 - t * .5)) * H * .078); for (let j = 0; j < h; j++) sq(g, 21 + i * 13, H - 8 - j * 11, 7, GOLD, j === h - 1 ? 1 : .32); }
    },
    code(g, W, H, t) {
      const rows = Math.floor((H - 26) / 17);
      for (let r = 0; r < rows; r++) { let x = 20 + [0, 1, 2, 2, 1, 2, 3, 1, 0][r % 9] * 16; const stop = calm ? W : ((t * 90 - r * 34) % 900 + 900) % 900; for (let k = 0; k < 4 && x < W - 40; k++) { const w = 14 + rnd(r * 9 + k) * 46; g.fillStyle = rgba(rnd(r + k * 5) < .28 ? GOLD : INK, x < stop ? .85 : .16); g.fillRect(x, 26 + r * 17, Math.min(w, W - 20 - x), 7); x += w + 8; } }
    },
    wave(g, W, H, t) {
      const q = W < 700 ? 15 : 20;
      for (let y = H - q / 2, r = 0; y > 0; y -= q, r++) for (let x = q / 2; x < W; x += q) { const crest = H * (.5 + .2 * Math.sin(x * .0042 + t * .35) + .14 * Math.sin(x * .0097 - t * .5)), v = clamp((H - y < crest ? 1 : 0) * (1 - (H - y) / crest) * 1.25 + (H - y < crest ? .12 : 0)); if (v > .03) sq(g, x, y, q * .92 * Math.sqrt(v), GOLD, 1); }
    }
  };
  document.querySelectorAll('canvas[data-art]').forEach(c => mount(c, ART[c.dataset.art]));

  // Access: one globe of facts, lit differently for each person who asks
  (() => {
    const WHO = [
      ['Product lead', 'It moved to 12 June.', 'From Monday planning', 'Monday planning'],
      ['Finance', 'The launch budget is approved.', 'From the budget call', 'Budget call'],
      ['Contractor', 'Nothing found.', 'And no hint of what’s hidden', '']
    ];
    const cv = document.getElementById('acOrb'), who = document.getElementById('acWho'), ans = document.getElementById('acAns');
    const N = innerWidth < 700 ? 900 : 1500, P = [], SEEDS = 20;
    const dir = i => { const y = 1 - 2 * rnd(i * 3 + 1), a = rnd(i * 7 + 2) * 6.283, r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    const seeds = Array.from({ length: SEEDS }, (_, i) => dir(i + 5)), OPEN = [i => i % 5 !== 1 && i % 5 !== 3, i => i % 5 === 1 || i % 5 === 0, i => i === 7];
    for (let k = 0; k < N; k++) {
      const y = 1 - 2 * (k + .5) / N, r = Math.sqrt(1 - y * y), a = k * 2.39996, v = [Math.cos(a) * r, y, Math.sin(a) * r];
      let best = -9, g = 0; seeds.forEach((s, i) => { const d = s[0] * v[0] + s[1] * v[1] + s[2] * v[2]; if (d > best) { best = d; g = i; } });
      P.push({ v, on: OPEN.map(f => f(g)), lit: 0, from: 0 });
    }
    // the fact each answer comes from: a lit square near the equator, turned to face the reader
    const hero = OPEN.map((_, w) => w === 2 ? -1 : P.reduce((b, p, k) => { const s = (p.on[w] ? 1 : -9) - Math.abs(p.v[1] - .12) - .6 * Math.abs(Math.atan2(p.v[0], p.v[2]) - (w ? -1.9 : .6)) * .3; return s > b[1] ? [k, s] : b; }, [0, -99])[0]);
    let cur = 0, t0 = -9, yaw = 0, goal = 0, last = 0, auto = true, born = 0;
    who.innerHTML = WHO.map(w => `<button type="button">${w[0]}</button>`).join('');
    function pick(i, t) {
      P.forEach(p => p.from = p.lit); cur = i; t0 = born = t;
      if (hero[i] >= 0) { const v = P[hero[i]].v, want = -Math.atan2(v[0], v[2]) - .25; goal = want + Math.round((yaw - want) / 6.283) * 6.283; }
      [...who.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      ans.children[0].textContent = WHO[i][1]; ans.children[1].textContent = WHO[i][2]; ans.classList.toggle('none', i === 2);
      if (!calm) ans.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
    }
    const orb = mount(cv, (g, W, H, t) => {
      if (t0 < 0) pick(0, t);
      const dt = Math.min(.2, t - last); last = t;
      if (!calm && auto && t - born > 5) pick((cur + 1) % WHO.length, t);
      yaw = calm ? goal : yaw + (goal - yaw) * (1 - Math.exp(-dt * 2.6)); if (!calm) goal += dt * .05;
      const R = Math.min(W, H) * .43, cx = W / 2, cy = H / 2, cY = Math.cos(yaw), sY = Math.sin(yaw), cT = Math.cos(.3), sT = Math.sin(.3), base = R * 2.35 / Math.sqrt(N), since = calm ? 99 : (t - t0) * 2.3;
      let tip = null; const out = [];
      P.forEach((p, k) => {
        const x = p.v[0] * cY + p.v[2] * sY, z0 = p.v[2] * cY - p.v[0] * sY, y = p.v[1] * cT - z0 * sT, z = p.v[1] * sT + z0 * cT;
        const wave = since - Math.acos(clamp(z, -1, 1)), f = clamp(wave * 3), flash = calm ? 0 : Math.max(0, 1 - Math.abs(wave) * 5);
        p.lit = mix(p.from, p.on[cur] ? 1 : 0, f);
        const o = [x, y, z, p.lit, flash]; if (k === hero[cur]) tip = o; else out.push(o);
      });
      out.sort((a, b) => a[2] - b[2]).forEach(([x, y, z, lit, flash]) => {
        const near = (z + 1) / 2, pop = 1 + flash * .09, px = cx + x * R * pop, py = cy - y * R * pop, s = base * mix(.24, .74, Math.max(lit, flash * .7)) * mix(.55, 1.05, near) * (.45 + .55 * Math.max(Math.abs(z), .2));
        sq(g, px, py, s, blend(blend([92, 104, 97], MINT, lit), [255, 255, 255], flash), mix(.1, mix(.42, 1, lit), near * near) + flash * .3 * near);
      });
      if (tip && tip[2] > 0) {
        const a = calm ? 1 : clamp((t - t0 - .9) * 2.5), px = cx + tip[0] * R, py = cy - tip[1] * R, b = base * 1.35, pulse = calm ? 6 : 6 + Math.sin(t * 3) * 3;
        sq(g, px, py, b, [255, 255, 255], a); g.strokeStyle = rgba([255, 255, 255], .7 * a); g.lineWidth = 1; g.strokeRect(px - b / 2 - pulse, py - b / 2 - pulse, b + pulse * 2, b + pulse * 2);
        const small = W < 480; g.font = `600 ${small ? 14 : 16}px "Hanken Grotesk",sans-serif`; g.textAlign = 'left';
        const w = g.measureText(WHO[cur][3]).width + 24, lx = clamp(px + 34, 4, W - w - 4), ly = Math.max(6, py - R * .34);
        g.beginPath(); g.moveTo(px, py - b / 2 - pulse); g.lineTo(px, ly + 17); g.lineTo(lx, ly + 17); g.stroke();
        g.fillStyle = rgba([255, 255, 255], a); g.fillRect(lx, ly, w, 34); g.fillStyle = rgba(INK, a); g.fillText(WHO[cur][3], lx + 12, ly + 22);
      }
    });
    who.addEventListener('click', e => { const i = [...who.children].indexOf(e.target.closest('button')); if (i < 0) return; auto = false; pick(i, last); if (calm) orb.paint(1200); });
  })();

  // Tools: they stay where they are, Lean connects to each one, and one answer can draw on several
  (() => {
    const hub = document.getElementById('hub'), $ = id => document.getElementById(id), card = hub.querySelector('.hub-card'), q = $('hubQ'), a = $('hubA');
    const T = [['googledrive', 'Drive'], ['microsoftsharepoint', 'SharePoint'], ['gmail', 'Gmail'], ['slack', 'Slack'], ['notion', 'Notion'], ['microsoftonedrive', 'OneDrive'], ['jira', 'Jira'], ['hubspot', 'HubSpot'], ['microsoftteams', 'Teams'], ['github', 'GitHub'], ['zoom', 'Zoom'], ['confluence', 'Confluence']];
    const ASK = [['When do we launch?', '12 June', [10, 3]], ['What did we promise Acme?', 'Delivery by 30 June', [7, 2, 8]], ['Who approved the budget?', 'Priya, on Tuesday', [1, 0]], ['Is the login bug fixed?', 'Yes, it shipped Friday', [6, 9]]];
    // tool positions as shares of the width and height, wide and narrow
    const WIDE = [[.055, .14], [.055, .5], [.055, .86], [.19, .32], [.19, .68], [.945, .14], [.945, .5], [.945, .86], [.81, .32], [.81, .68], [.5, .1], [.5, .9]];
    const SLIM = [[.09, .055], [.42, .055], [.75, .055], [.25, .175], [.58, .175], [.25, .945], [.58, .945], [.91, .945], [.42, .825], [.75, .825], [.91, .175], [.09, .825]];
    const tiles = T.map(([icon, name]) => { const d = document.createElement('div'); d.className = 'hub-t'; d.innerHTML = `<img src="shared/icons/${icon}.svg" alt=""><span>${name}</span>`; hub.append(d); return d; });
    let slim = null, start = null, last = 0, was = -1, done = null;
    const set = (n, answered) => {
      if (n !== was) { was = n; q.textContent = ASK[n][0]; a.children[0].textContent = ASK[n][1]; a.children[1].textContent = 'From ' + ASK[n][2].map(i => T[i][1]).join(', ').replace(/, ([^,]*)$/, ' and $1'); }
      if (answered !== done) { done = answered; a.classList.toggle('in', answered); }
    };
    set(0, false);
    // the way from a tool to the card, along straight lines
    const route = (i, W, H) => {
      const [u, v] = (slim ? SLIM : WIDE)[i], x = u * W, y = v * H, cx = W / 2, cy = H / 2, cw = card.offsetWidth / 2, ch = card.offsetHeight / 2;
      if (slim) { const up = v < .5 ? -1 : 1, bus = cy + up * (ch + (H / 2 - ch - H * .175 - 26) * .5); return [[x, y], [x, bus], [cx, bus], [cx, cy + up * ch]]; }
      if (u === .5) return [[x, y], [cx, cy + (v < .5 ? -ch : ch)]];
      const side = u < .5 ? -1 : 1, bus = mix(cx + side * cw, (side < 0 ? .19 : .81) * W + side * -44, .5); return [[x, y], [bus, y], [bus, cy], [cx + side * cw, cy]];
    };
    const measure = raw => { const p = raw.map(c => c.map(v => Math.round(v) + .5)); let L = 0; const at = p.map((c, i) => i ? L += Math.hypot(c[0] - p[i - 1][0], c[1] - p[i - 1][1]) : 0); return { p, at, L }; };
    const point = (r, d) => { let i = 1; while (i < r.p.length - 1 && r.at[i] < d) i++; const f = clamp((d - r.at[i - 1]) / (r.at[i] - r.at[i - 1] || 1)); return [mix(r.p[i - 1][0], r.p[i][0], f), mix(r.p[i - 1][1], r.p[i][1], f)]; };
    // draw a route from the card end outwards, up to a share of its length
    const trace = (g, r, f) => { const from = r.L * (1 - f); g.beginPath(); g.moveTo(...point(r, from)); r.p.forEach((c, i) => { if (r.at[i] > from) g.lineTo(...c); }); g.stroke(); };
    mount(hub.querySelector('canvas'), (g, W, H, now) => {
      if (slim !== W < 700) { slim = W < 700; tiles.forEach((d, i) => { const [u, v] = (slim ? SLIM : WIDE)[i]; d.style.left = u * 100 + '%'; d.style.top = v * 100 + '%'; }); }
      if (start === null) { if (!calm && hub.getBoundingClientRect().top > innerHeight * .6) return; start = now; }
      if (now - last > .5 && last) start += now - last; last = now; // the clock stops while the section is off screen
      const t = calm ? 6 : Math.max(0, now - start), GROW = 1.7, LONG = 6, u = Math.max(0, t - GROW), n = calm ? 0 : Math.floor(u / LONG) % ASK.length, c = calm ? 3 : u % LONG;
      const R = T.map((_, i) => measure(route(i, W, H))), busy = t > GROW ? ASK[n][2] : [], glow = clamp(c * 3) * (calm ? 1 : clamp((LONG - c) * 3));
      set(n, t > GROW && c > 1.7 && c < LONG - .25);
      g.lineWidth = 1; g.strokeStyle = 'rgb(196,200,195)';
      R.forEach((r, i) => { const f = ease(clamp((t - i % 5 * .09) / 1.2)); if (f) trace(g, r, f); tiles[i].classList.toggle('on', f > .9); tiles[i].classList.toggle('hot', busy.includes(i) && glow > .3); });
      g.lineWidth = 2; g.strokeStyle = rgba(GOLD, glow); busy.forEach(i => trace(g, R[i], 1));
      if (!calm) busy.forEach((i, m) => { for (let k = 0; k < 5; k++) { const f = (c - .4 - m * .1 - k * .09) / .95; if (f <= 0 || f >= 1) continue; const [x, y] = point(R[i], R[i].L * ease(f)); sq(g, x, y, 11 - k * 1.3, GOLD, 1); } });
    });
  })();
})();
