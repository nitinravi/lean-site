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
  else (function loop(t) { live.forEach(o => o.paint(t)); requestAnimationFrame(loop); })(0);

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

  // Scene 1: talk, what search sees, what is lost, what Lean keeps
  const s1 = document.querySelector('[data-scene=fact]'), tag = s1.querySelector('.tag'), note = tag.querySelector('span');
  const NOTE = ['Said in a meeting', 'Never written down', 'Lost', 'Found, with its source'];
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
    if (note.textContent !== NOTE[now]) { note.textContent = NOTE[now]; tag.className = 'tag' + (now === 2 ? ' lost' : now === 3 ? ' found' : ''); }
  });

  // Scene 2: two giants converge, most companies stay outside, then industries light up one by one
  scene(document.querySelector('[data-scene=market]'), (g, W, H, t, i, f) => {
    const small = W < 700, gap = small ? 21 : 27, top = H * (small ? .4 : .42), s = small ? 5 : 7, st = i + ease(f);
    const cy = mix(top, H, .5), R = Math.min(W * .22, (H - top) * .4), off = mix(small ? W * .26 : W * .27, R * .52, clamp(st));
    const out = clamp(st - 2), ring = 1 - out;
    const X = small ? [.27, .74, .27, .74] : [.17, .4, .63, .86], Y = small ? [.62, .62, .86, .86] : [.71, .71, .71, .71], L = ['Life sciences', 'Manufacturing', 'Finance', 'Software'];
    const side = small ? 6 : 8, step = small ? 13 : Math.min(25, W * .02), taken = [0, 0, 0, 0], cols = Math.ceil(W / gap), rows = Math.ceil((H - top) / gap);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const k = r * cols + c, x0 = (c + .5) * gap + (rnd(k) - .5) * 12, y0 = top + (r + .5) * gap + (rnd(k + 77) - .5) * 12;
      const inside = Math.min(Math.hypot(x0 - W / 2 + off, y0 - cy), Math.hypot(x0 - W / 2 - off, y0 - cy)) < R;
      const tw = calm ? .5 : .5 + .5 * Math.sin(t * 1.4 + rnd(k) * 6.3), wait = clamp(st - 1) * ring;
      let x = x0, y = y0, z = s, col = inside ? [255, 255, 255] : [120, 160, 140], a = inside ? mix(.95, .08, out) : mix(.38, .34 + .5 * tw, wait) * mix(1, .22, out);
      const n = small ? (y0 / H < .74 ? 0 : 2) + (x0 > W / 2 ? 1 : 0) : clamp(Math.floor(x0 / W * 4), 0, 3);
      if (out && rnd(k + 31) < .75 && taken[n] < side * side) {
        const m = taken[n]++, e = ease(clamp(out * 2.2 - n * .3 - rnd(k + 5) * .25));
        x = mix(x0, W * X[n] + (m % side - (side - 1) / 2) * step, e); y = mix(y0, H * Y[n] + (Math.floor(m / side) - (side - 1) / 2) * step, e);
        col = blend(col, MINT, e); a = mix(a, 1, e); z = mix(s, step * .62, e);
      }
      g.fillStyle = rgba(col, a); g.fillRect(x - z / 2, y - z / 2, z, z);
    }
    g.textAlign = 'center'; g.font = `600 ${small ? 17 : 24}px "Hanken Grotesk",sans-serif`;
    if (ring > .01) [[-1, 'Capture'], [1, 'Search']].forEach(([d, name]) => {
      const x = W / 2 + d * off; g.beginPath(); g.arc(x, cy, R, 0, 7); g.fillStyle = rgba(MINT, .1 * ring); g.fill(); g.lineWidth = 1.5; g.strokeStyle = rgba(MINT, ring); g.stroke();
      const lx = x + d * R * mix(0, .42, clamp(st)), w = g.measureText(name).width + 20; g.fillStyle = `rgba(18,40,30,${ring})`; g.fillRect(lx - w / 2, cy - 18, w, 36); g.fillStyle = rgba([255, 255, 255], ring); g.fillText(name, lx, cy + 8);
    });
    if (out) L.forEach((name, n) => { const a = clamp(out * 2.7 - n * .3 - .75), y = H * Y[n] - side * step / 2 - (small ? 10 : 18); g.font = `600 ${small ? 14 : 20}px "Hanken Grotesk",sans-serif`; const w = g.measureText(name).width + 12; g.fillStyle = `rgba(18,40,30,${a})`; g.fillRect(W * X[n] - w / 2, y - 20, w, 26); g.fillStyle = rgba([255, 255, 255], a); g.fillText(name, W * X[n], y); });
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
      ['Clinical lead', 'Cohort B stays on 5 mg.', 'From the dosing review', 'Dosing review'],
      ['Finance', 'The site budget is approved.', 'From the budget call', 'Budget call'],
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

  // Hero: something said (a speech bubble) becomes something found (a magnifying glass)
  (() => {
    const cv = document.getElementById('heroArt'), box = document.querySelector('.hero-art'), N = innerWidth < 700 ? 760 : 1250, HOLD = 4.6, MOVE = 1.1;
    // the glass: a ring, a handle, and rows of facts inside the lens
    const nR = Math.round(N * .58), nH = Math.round(N * .24);
    const glass = k => {
      if (k < nR) { const seg = Math.ceil(nR / 8), a = (k % seg) / seg * 6.283, b = Math.floor(k / seg) / 8 * 6.283, r = .74 + Math.cos(b) * .085; return [-.24 + Math.cos(a) * r, .26 + Math.sin(a) * r, Math.sin(b) * .085]; }
      if (k < nR + nH) { const q = k - nR, ring = 8, u = Math.floor(q / ring) / Math.ceil(nH / ring), b = q % ring / ring * 6.283, r = .085, d = mix(.88, 1.72, u); return [-.24 + d * .707 + Math.cos(b) * r * .707, .26 - d * .707 + Math.cos(b) * r * .707, Math.sin(b) * r]; }
      const q = k - nR - nH, m = N - nR - nH, a = q * 2.39996, r = .56 * Math.sqrt((q + .5) / m); return [-.24 + Math.cos(a) * r, .26 + Math.sin(a) * r, 0];
    };
    // the bubble: a rounded outline with a tail, and three lines of words inside
    const path = (() => {
      const p = [], w = 1.14, h = .74, r = .3, y0 = .2, arc = (cx, cy, a) => { for (let i = 0; i <= 10; i++) { const q = a + i / 10 * Math.PI / 2; p.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]); } };
      arc(w - r, y0 + h - r, 0); arc(-w + r, y0 + h - r, Math.PI / 2); arc(-w + r, y0 - h + r, Math.PI);
      p.push([.16, y0 - h], [.8, y0 - h - .46], [.66, y0 - h]); arc(w - r, y0 - h + r, Math.PI * 1.5); p.push(p[0]);
      const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      return u => { const d = u * at[at.length - 1]; let i = 1; while (i < at.length - 1 && at[i] < d) i++; const a = p[i - 1], b = p[i], L = at[i] - at[i - 1] || 1, v = (d - at[i - 1]) / L; return [mix(a[0], b[0], v), mix(a[1], b[1], v), (b[1] - a[1]) / L, -(b[0] - a[0]) / L]; };
    })();
    const around = N < 1000 ? 6 : 8, nO = nR + nH, segs = Math.floor(nO / around), cols = Math.ceil((N - nO) / 6), GAPS = [[.3, .62], [.22, .7], [.45, 2]];
    const bubble = k => {
      if (k < nO) { const [x, y, nx, ny] = path(Math.floor(k / around) % segs / segs), b = k % around / around * 6.283, d = Math.cos(b) * .07; return [x + nx * d, y + ny * d, Math.sin(b) * .085]; }
      const q = k - nO, line = Math.floor(q % 6 / 2), u = (Math.floor(q / 6) + Math.floor(cols * .5)) % cols / cols;
      return [-.76 + (u * 1.36 + GAPS[line].filter(g => u > g).length * .09) * (line === 2 ? .62 : 1), .56 - line * .34 - (k === fact ? .5 : q % 2) * .034, 0];
    };
    const SHAPES = [bubble, glass], SIZE = N < 1000 ? [.05, .046] : [.04, .037], DEEP = .13, fact = nO + 3;
    // work out both shapes once, then pair squares up so each one travels as little as possible
    const P = SHAPES.map(f => Array.from({ length: N }, (_, k) => f(k))), far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    for (let n = 0; n < 500000; n++) {
      const out = n % 5 > 0, lo = out ? 0 : nO, m = out ? nO : N - nO, i = lo + Math.floor(Math.random() * m), j = lo + Math.floor(Math.random() * m), A = P[0], B = P[1];
      if (i !== fact && j !== fact && far(A[i], B[j]) + far(A[j], B[i]) < far(A[i], B[i]) + far(A[j], B[j])) [B[i], B[j]] = [B[j], B[i]];
    }
    const glide = u => u * u * u * (u * (u * 6 - 15) + 10);
    let t0 = null;
    mount(cv, (g, W, H, now) => {
      if (t0 === null) t0 = now;
      const t = now - t0, step = HOLD + MOVE, n = calm ? 1 : Math.floor(t / step), s = n % 2, f = calm ? 0 : clamp((t % step - HOLD) / MOVE), intro = calm ? 1 : glide(clamp(t / .9));
      const yaw = -.16 + (calm ? 0 : Math.sin(t * .35) * .07), tilt = .08, cY = Math.cos(yaw), sY = Math.sin(yaw), cT = Math.cos(tilt), sT = Math.sin(tilt);
      const bw = box.offsetWidth, bh = box.offsetHeight, S = Math.min(bw / 2.7, bh / 2.5), cx = box.offsetLeft - cv.offsetLeft + bw / 2, cy = box.offsetTop - cv.offsetTop + bh / 2, out = [];
      for (let k = 0; k < N; k++) {
        const a = P[s][k], b = P[1 - s][k], e = f ? glide(clamp(f * 1.18 - (a[0] + 1.2) / 2.4 * .18)) : 0;
        const x = mix(a[0], b[0], e), y = mix(a[1], b[1], e), z = mix(a[2], b[2], e), lit = clamp(.5 + z / DEEP * .5);
        const X = x * cY + z * sY, z0 = z * cY - x * sY, Y = y * cT - z0 * sT, Z = y * sT + z0 * cT, per = 3.6 / (3.6 - Z);
        const px = cx + X * S * per, py = cy - Y * S * per;
        out.push([px, py, Z, S * mix(SIZE[s], SIZE[1 - s], e) * per, k, lit]);
      }
      const seen = s ? 1 - f : clamp(f * 2 - 1);
      out.sort((a, b) => a[2] - b[2]).forEach(([x, y, Z, z, k, lit]) => {
        const near = clamp(lit * .8 + clamp((Z + .75) / 1.5) * .35 - .05), lens = k >= nR + nH ? seen : 0;
        if (k === fact) return;
        sq(g, x, y, z * mix(1, .62, lens), blend([44, 104, 78], [214, 244, 228], near), mix(1, .6, lens) * intro);
      });
      const p = out.find(o => o[4] === fact); sq(g, p[0], p[1], p[3] * (1.5 + seen * 1.6), [255, 255, 255], intro);
      if (seen) { const r = p[3] * 3.1 + 10; g.lineWidth = 1.5; g.strokeStyle = rgba([255, 255, 255], seen); g.strokeRect(p[0] - r / 2, p[1] - r / 2, r, r); }
    });
  })();
})();
