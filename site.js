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
    } else if (c.classList && c.classList.contains('swap')) c.style.animationDelay = (n++ * 70) + 'ms';
    else split(c);
  });
})(h1);

// Connector strip
const tools = [['slack', 'Slack'], ['googledrive', 'Google Drive'], ['notion', 'Notion'], ['jira', 'Jira'], ['github', 'GitHub'], ['figma', 'Figma'], ['googlemeet', 'Google Meet'], ['zoom', 'Zoom'], ['gmail', 'Gmail'], ['linear', 'Linear'], ['hubspot', 'HubSpot'], ['microsoftteams', 'Microsoft Teams'], ['whatsapp', 'WhatsApp'], ['confluence', 'Confluence'], ['mic', 'Voice notes'], ['plug', 'Any MCP client']];
const row = tools.map(([m, t]) => `<span><img src="shared/icons/${m}.svg" alt="">${t}</span>`).join('');
document.getElementById('marq').innerHTML = row + row;

// Architecture source list
document.getElementById('srcs').innerHTML = [['slack', 'Slack'], ['googledrive', 'Google Drive'], ['notion', 'Notion'], ['github', 'Jira · GitHub'], ['figma', 'Figma'], ['googlemeet', 'Meetings'], ['whatsapp', 'Voice · WhatsApp']].map(([k, n], i) =>
  `<rect class="b" x="46" y="${94 + i * 43}" width="136" height="32"/><image href="shared/icons/${k}.svg" x="56" y="${103 + i * 43}" width="14" height="14" style="filter:invert(1)"/><text x="78" y="${115 + i * 43}">${n}</text>`).join('');

// App screens: scale the 1280px app to the frame
const screens = [...document.querySelectorAll('.screen')];
const fit = () => screens.forEach(s => s.firstElementChild.style.transform = `scale(${s.clientWidth / 1280})`);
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
const bar = document.getElementById('bar'), hero = document.getElementById('heroFrame');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (scrollY / max * 100) + '%';
  if (still) return;
  const r = hero.getBoundingClientRect();
  const p = Math.max(0, Math.min(1, (r.top - innerHeight * .12) / (innerHeight * .7)));
  hero.style.transform = `rotateX(${p * 14}deg) scale(${1 - p * .05})`;
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// Headline: type who is asking
(function () {
  const sw = document.querySelector('h1 .swap'); if (!sw || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const words = sw.dataset.words.split(','), sleep = ms => new Promise(r => setTimeout(r, ms));
  (async () => { await sleep(2600); for (let k = 1; ; k = (k + 1) % words.length) {
    while (sw.textContent.length) { sw.textContent = sw.textContent.slice(0, -1); await sleep(42); }
    await sleep(220); for (const ch of words[k]) { sw.textContent += ch; await sleep(85); }
    await sleep(2100); } })();
})();

// Hero animation: a question in a meeting, a tap, an answer with its sources
(function () {
  const hx = document.getElementById('heroFrame'); if (!hx || !hx.classList.contains('hx')) return;
  const q = s => hx.querySelector(s), sleep = ms => new Promise(r => setTimeout(r, ms));
  const line = q('#hxLine'), who = q('#hxWho'), sub = q('#hxCC'), card = q('#hxCard'), cur = q('#hxCur'), dot = q('#hxDot'), state = q('#hxState');
  const rows = [...hx.querySelectorAll('.hx-row')], them = q('#hxBig'), you = q('#hxSelf'), faces = [...hx.querySelectorAll('.fc')], win = q('.hx-win');
  const ic = k => `<img src="shared/icons/${k}.svg" alt="">`;
  const SC = [
    { p: 0, name: 'Tom Reyes', first: 'Tom', title: 'acme-renewal', ask: 'Before we sign: is single sign-on still on track for February?', short: 'Is SSO still on track for February?',
      answer: 'Yes. SSO for Acme ships on 27 February. Engineering moved it up from March last week.', time: '1.8 s', hits: [5, 0, 4],
      srcs: [['jira', 'Jira · ENG-482', 'SSO for Acme. Due 27 Feb, in progress.'], ['slack', 'Slack · #eng-release', 'Maya, 4 Dec: “SSO moves up to the 27 Feb release.”'], ['mic', 'Past call · Acme QBR', '18 Nov: promised by the end of February.']],
      say: 'Yes, you are on track. It is actually in our 27 February release now.' },
    { p: 1, name: 'Lena Park', first: 'Lena', title: 'product-weekly', ask: 'What rate limit are we telling customers now? I have seen two numbers.', short: 'What rate limit do we tell customers?',
      answer: '600 requests a minute per workspace. The 300 figure in the old API guide was replaced in October.', time: '1.6 s', hits: [3, 2],
      srcs: [['github', 'GitHub · api/README.md', '“Rate limit: 600 requests per minute per workspace.”'], ['notion', 'Notion · API guide', 'Says 300. Marked as replaced on 14 Oct.']],
      say: 'It is 600 a minute. The 300 in the old guide is out of date, I will get it fixed.' }
  ];
  const ask = s => `<div class="mono">Question for you</div><b>${s.short}</b><p>Lean heard ${s.first} ask you this. Nothing is searched until you tap.</p><div class="row"><span class="bt" id="hxShow">Surface answer</span><span class="bt g">Dismiss</span></div>`;
  const busy = s => `<div class="mono">Searching 6 tools you can access <span class="t" id="hxT">0.0 s</span></div><b>${s.short}</b><div class="bar"><i></i></div>`;
  const done = s => `<div class="mono">Answer <span class="t">${s.time} · ${s.srcs.length} sources</span></div><b>${s.answer}</b><div class="srcs">${s.srcs.map(x => `<div>${ic(x[0])}<span><strong>${x[1]}</strong><br>${x[2]}</span></div>`).join('')}</div>`;
  const step = n => hx.dataset.step = n;
  async function type(text, speed) { line.textContent = ''; for (const ch of text) { line.textContent += ch; await sleep(speed); } }
  async function run(s) {
    rows.forEach(r => r.className = 'hx-row'); card.className = 'hx-card'; cur.classList.remove('on'); dot.style.opacity = 0; dot.style.left = '0';
    step(0); state.textContent = 'Listening'; sub.classList.remove('you', 'in'); who.textContent = s.name; line.textContent = '';
    faces.forEach(f => f.classList.toggle('on', +f.dataset.p === s.p)); q('#hxName').textContent = s.name; q('#hxTitle').textContent = s.title;
    you.classList.remove('on'); them.classList.add('on'); await sleep(600);
    step(1); sub.classList.add('in'); await type(s.ask, 30); them.classList.remove('on');
    state.textContent = 'Question detected'; card.innerHTML = ask(s); card.className = 'hx-card ready in'; await sleep(1100);
    const b = q('#hxShow').getBoundingClientRect(), w = win.getBoundingClientRect(), k = w.width / win.offsetWidth || 1;
    cur.style.left = ((b.left - w.left + b.width / 2) / k) + 'px'; cur.style.top = ((b.top - w.top + b.height / 2) / k) + 'px'; cur.classList.add('on');
    await sleep(800); cur.classList.add('down'); await sleep(140); cur.classList.remove('down');
    step(2); state.textContent = 'Searching'; card.innerHTML = busy(s); card.className = 'hx-card in'; cur.classList.remove('on');
    await sleep(40); card.classList.add('busy'); dot.style.opacity = 1; dot.style.left = 'calc(100% - 9px)';
    const t0 = performance.now(), tEl = q('#hxT'), tick = setInterval(() => { tEl.textContent = ((performance.now() - t0) / 1000).toFixed(1) + ' s'; }, 100);
    for (let n = 0; n < 2; n++) for (const r of rows) { r.classList.add('scan'); await sleep(95); r.classList.remove('scan'); }
    rows.forEach((r, i) => r.classList.add(s.hits.includes(i) ? 'hit' : 'dim')); await sleep(350); dot.style.left = '0'; await sleep(300); clearInterval(tick);
    step(3); state.textContent = 'Answered in ' + s.time; dot.style.opacity = 0; card.innerHTML = done(s); card.className = 'hx-card open in';
    for (const d of card.querySelectorAll('.srcs div')) { await sleep(260); d.classList.add('in'); }
    await sleep(2600);
    step(5); state.textContent = 'You answer'; sub.classList.add('you', 'in'); who.textContent = 'You'; you.classList.add('on'); await type(s.say, 26);
    you.classList.remove('on'); await sleep(2600);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const s = SC[0]; faces[0].classList.add('on'); sub.classList.add('in'); line.textContent = s.ask; s.hits.forEach(i => rows[i].classList.add('hit')); card.innerHTML = done(s); card.className = 'hx-card open in';
    card.querySelectorAll('.srcs div').forEach(d => d.classList.add('in')); state.textContent = 'Answered in ' + s.time; return;
  }
  faces[0].classList.add('on');
  (async () => { await sleep(1200); for (let i = 0; ; i = (i + 1) % SC.length) await run(SC[i]); })();
})();
