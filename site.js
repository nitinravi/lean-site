// Headline: reveal word by word
const h1 = document.getElementById('h1');
let n = 0;
(function split(node) {
  [...node.childNodes].forEach(c => {
    if (c.nodeType === 3) {
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w => {
        if (!w.trim()) return f.append(w);
        const s = document.createElement('span'); s.textContent = w; s.style.animationDelay = (n++ * 70) + 'ms'; f.append(s);
      });
      c.replaceWith(f);
    } else split(c);
  });
})(h1);

// App screens: scale the app to the frame
const screens = [...document.querySelectorAll('.screen')];
const fit = () => screens.forEach(s => s.firstElementChild.style.transform = `scale(${s.clientWidth / (innerWidth <= 600 ? 390 : 1280)})`); // phones get the prototype's own phone layout
addEventListener('resize', fit); fit();

// Reveal on scroll, and load demos only when they come into view
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  const f = e.target.querySelector('iframe[data-src]');
  if (f) { f.src = f.dataset.src; f.removeAttribute('data-src'); }
  io.unobserve(e.target);
}), { threshold: .18 });
document.querySelectorAll('.rv,[data-in]').forEach(el => io.observe(el));

// Scroll progress and hero tilt
const topBar = document.querySelector('.top'), stageEl = document.querySelector('.stage');
const bar = document.getElementById('bar'), hero = document.getElementById('heroFrame');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (scrollY / max * 100) + '%';
  topBar.classList.toggle('dk', stageEl.getBoundingClientRect().top > 60);
  if (still) return;
  const r = hero.getBoundingClientRect();
  const p = Math.max(0, Math.min(1, (r.top - innerHeight * .12) / (innerHeight * .7)));
  hero.style.transform = `rotateX(${p * 14}deg) scale(${1 - p * .05})`;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// Hero panel: something said is captured with its terms intact, then answers a search
(function () {
  const kx = document.getElementById('heroFrame'), $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));
  const said = $('kxSaid'), terms = $('kxTerms'), q = $('kxQ'), ans = $('kxA'), dot = $('kxDot'), state = $('kxState');
  $('kxBars').innerHTML = '<i></i>'.repeat(34);
  // Words in [brackets] are domain terms
  const SC = [
    { where: 'Voice note · Line 4', said: 'Torque the [M8 flange bolts] to [15 newton metres], not 18. [Revision C] applies from Monday.', terms: ['Part: M8 flange bolt', 'Value: 15 N·m', 'Revision C'],
      q: 'What torque for the M8 flange bolts?', a: '15 N·m. It was 18 before Revision C.', src: [['mic', 'Voice note · Line 4', '“15 newton metres, not 18.”'], ['microsoftsharepoint', 'SharePoint · Work instruction', 'Says 18 N·m. Marked as replaced.']] },
    { where: 'Call · Lender update', said: 'The lenders agreed to reset the [leverage covenant] to [3.5 times EBITDA] through [Q2].', terms: ['Term: leverage covenant', 'Value: 3.5× EBITDA', 'Until Q2'],
      q: 'What is our leverage covenant now?', a: '3.5× EBITDA, through Q2.', src: [['zoom', 'Call · Lender update', '“3.5 times EBITDA through Q2.”'], ['gmail', 'Gmail · Lender thread', 'Confirms the reset in writing.']] },
    { where: 'Meeting · Dosing review', said: 'We agreed that [apixaban] stays at [5 mg] twice daily for [cohort B].', terms: ['Drug: apixaban', 'Dose: 5 mg', 'Cohort B'],
      q: 'What dose is cohort B on?', a: 'Apixaban, 5 mg twice daily.', src: [['microsoftteams', 'Meeting · Dosing review', '“Stays at 5 mg twice daily.”'], ['googledrive', 'Google Drive · Study protocol', 'Matches the current protocol.']] }
  ];
  function load(s) {
    $('kxWhere').textContent = s.where;
    said.innerHTML = s.said.split(/(\[[^\]]+\])/).map(p => p[0] === '[' ? `<span class="term">${p.slice(1, -1)}</span>` : p.replace(/\S+/g, '<span>$&</span>')).join('');
    terms.innerHTML = s.terms.map(t => `<span>${t}</span>`).join('');
    q.textContent = ''; ans.className = 'kx-a';
    ans.innerHTML = `<em>Best answer</em><b>${s.a}</b>` + s.src.map(x => `<div><img src="shared/icons/${x[0]}.svg" alt=""><span><strong>${x[1]}</strong>${x[2]}</span></div>`).join('');
  }
  const slide = async (from, to) => { await dot.animate([{ left: from, opacity: 1 }, { left: to, opacity: 1 }], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)' }).finished; };
  async function run(s) {
    load(s); state.textContent = 'Listening'; kx.classList.add('rec'); await sleep(500);
    for (const w of said.children) { w.classList.add('in'); await sleep(w.classList.contains('term') ? 380 : 130); }
    kx.classList.remove('rec'); state.textContent = 'Captured right';
    const t = said.querySelectorAll('.term');
    for (let i = 0; i < t.length; i++) { t[i].classList.add('ok'); terms.children[i].classList.add('in'); await sleep(420); }
    await slide('0%', '50%'); state.textContent = 'Stored with source'; await sleep(900);
    for (const ch of s.q) { q.textContent += ch; await sleep(36); }
    state.textContent = 'Searching'; await slide('50%', '100%');
    ans.classList.add('in'); state.textContent = 'Answered'; await sleep(4600);
  }
  if (still) {
    load(SC[0]); q.textContent = SC[0].q; ans.classList.add('in'); state.textContent = 'Answered';
    [...said.children, ...terms.children].forEach(e => e.classList.add('in')); said.querySelectorAll('.term').forEach(e => e.classList.add('ok')); return;
  }
  load(SC[0]);
  (async () => { await sleep(900); for (let i = 0; ; i = (i + 1) % SC.length) await run(SC[i]); })();
})();

// One word, heard wrong and then right
(function () {
  const D = [
    ['Finance', 'a bit da', 'EBITDA', 'EBITDA covenant', '3.5×, through Q2'],
    ['Manufacturing', 'mate bolts', 'M8 bolts', 'M8 bolt torque', '15 N·m'],
    ['Life sciences', 'a pixel ban', 'apixaban', 'apixaban dose', '5 mg, twice daily'],
    ['Software', 'Octa', 'Okta', 'Okta sign-on', 'Ships first']
  ];
  const $ = id => document.getElementById(id), box = $('morph'), word = $('mWord'), tabs = $('mTabs'), wait = ms => new Promise(r => setTimeout(r, ms));
  const GLYPH = 'abdeiklmnoprstux/|\\<>';
  tabs.innerHTML = D.map(d => `<button type="button">${d[0]}</button>`).join('');
  let run = 0, auto = true, seen = false;
  const right = d => { box.classList.add('ok'); $('mState').textContent = 'Captured by Lean'; $('mRes').textContent = d[4]; };
  async function play(i) {
    const me = ++run, d = D[i];
    [...tabs.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    $('mAsk').textContent = d[3];
    if (still) { word.textContent = d[2]; right(d); return; }
    box.classList.remove('ok'); $('mState').textContent = 'Heard'; $('mRes').textContent = 'Nothing found'; word.textContent = d[1];
    await wait(2000); if (me !== run) return;
    const n = Math.max(d[1].length, d[2].length), F = 26;
    for (let f = 0; f <= F; f++) {
      let s = '';
      for (let c = 0; c < n; c++) {
        const at = c / n * F * .7;
        s += f > at + F * .28 ? d[2][c] || '' : f > at ? (c < d[2].length || f % 2 ? GLYPH[Math.random() * GLYPH.length | 0] : '') : d[1][c] || '';
      }
      word.textContent = s; await wait(34); if (me !== run) return;
    }
    word.textContent = d[2]; right(d);
    await wait(3400); if (me === run && auto) play((i + 1) % D.length);
  }
  tabs.addEventListener('click', e => { const i = [...tabs.children].indexOf(e.target.closest('button')); if (i >= 0) { auto = false; play(i); } });
  new IntersectionObserver(es => { const on = es[0].isIntersecting; if (on && !seen) { seen = true; if (auto) play(0); } else if (!on && seen && auto) { run++; seen = false; } }, { threshold: .4 }).observe(box);
})();

// Hero story: things are said and written, saved in one place, then found with a question
(function () {
  const box = document.getElementById('heroStory'), q = document.getElementById('hsQ'), ASK = 'Why did the launch move?', wait = ms => new Promise(r => setTimeout(r, ms));
  const at = n => { box.dataset.step = n; }, src = box.querySelectorAll('.hs-src>div'), kept = box.querySelectorAll('.hs-lean em img'), dots = box.querySelectorAll('.hs-w i');
  if (still) { q.textContent = ASK; kept.forEach(k => k.classList.add('in')); at(3); return; }
  const drop = i => dots[i].animate([{ top: '0%', opacity: 1 }, { top: '100%', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.45,0,.25,1)' }).finished;
  let seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(box);
  (async () => {
    for (;;) {
      at(1); await wait(1500);
      for (let i = 0; i < 3; i++) { src[i].classList.add('go'); await drop(i); kept[i].classList.add('in'); src[i].classList.remove('go'); await wait(120); }
      await wait(500); at(2);
      for (const c of ASK) { q.textContent += c; await wait(38); }
      await wait(250); await drop(3); at(3); await wait(7500);
      while (!seen) await wait(400);
      at(0); await wait(450); q.textContent = ''; kept.forEach(k => k.classList.remove('in'));
    }
  })();
})();
