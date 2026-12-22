// Turns static snapshots of the Lean console into a clickable preview. Sample data only: nothing is saved or sent.
(() => {
  const P = new URLSearchParams(location.search), play = P.has('play'), embed = play || P.has('embed');
  const here = location.pathname.split('/').pop() || 'index.html';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], sleep = ms => new Promise(r => setTimeout(r, ms));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const style = document.createElement('style');
  style.textContent = `.pv{position:fixed;right:16px;bottom:16px;z-index:50;display:flex;gap:12px;align-items:center;background:#0F1110;color:#fff;border-radius:999px;padding:8px 8px 8px 16px;font:500 13px/1.3 Inter,system-ui,sans-serif;box-shadow:0 8px 30px rgba(16,24,20,.25)}
    .pv a{background:#fff;color:#0F1110;border-radius:999px;padding:5px 12px;text-decoration:none}.press{box-shadow:0 0 0 5px rgba(31,122,77,.28)!important;transform:scale(.97)}
    @media(max-width:860px){.pv{left:12px;right:12px;justify-content:space-between}}`;
  // phones: a slim menu bar in the full preview, none inside the site's small frames
  style.textContent += embed ? '@media(max-width:860px){aside{display:none!important}main{padding-top:20px!important}.f{padding:10px 12px!important}}'
    : '@media(max-width:860px){.app{grid-template-rows:auto 1fr}aside{padding:10px 14px!important;scrollbar-width:none}aside .nav a{white-space:nowrap;padding:10px 12px}aside .nav kbd,aside .me{display:none}main{padding-bottom:100px!important}}';
  document.head.append(style);

  const bar = $('aside'), on = $('.nav a.on'); if (bar && on && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;

  // the visitor resolved the conflict on the Review page: every later page shows the state after that
  let done = false; try { done = !embed && sessionStorage.leanResolved === '1'; } catch {}
  const setDone = v => { try { v ? sessionStorage.leanResolved = '1' : sessionStorage.removeItem('leanResolved'); } catch {} };
  const AFTER = { 'q-lab.html': 'q-lab-done.html', 'doc-2.html': 'doc-2-done.html', 'review.html': 'review-clear.html' };
  if (done) { $$('.nav .badge').forEach(b => b.remove()); $$('a[href]').forEach(a => { const [f, h] = a.getAttribute('href').split('#'); if (AFTER[f]) a.setAttribute('href', AFTER[f] + (h ? '#' + h : '')); }); }

  let t; const note = (msg, ms = 3200) => { const el = $('.pv span'); if (!el) return; el.textContent = msg; clearTimeout(t); t = setTimeout(() => el.textContent = 'Preview with sample data', ms); };
  if (!embed) { const d = document.createElement('div'); d.className = 'pv'; d.setAttribute('role', 'status'); d.innerHTML = '<span>Preview with sample data</span><a href="../">Back to site</a>'; document.body.append(d); }

  const ASK = [['q-lab.html', /lab|sample|blood|ship/i], ['q-dose.html', /dos(e|ing)|cohort|apixaban/i], ['q-interim.html', /interim|analysis/i], ['q-safety.html', /safety|adverse|sae|serious|report/i], ['q-none.html', /hotel/i]];
  document.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, act = e.submitter && e.submitter.value;
    if (f.matches('.search')) { const m = ASK.find(a => a[1].test($('input', f).value)); if (m) location.href = done && AFTER[m[0]] || m[0]; else note('Try cohort dosing, lab samples, the interim analysis or safety reporting'); return; }
    if (f.matches('.actions') && act === 'replaced') { setDone(true); location.href = 'review-done.html'; return; }
    if (f.matches('.actions') && act === 'reopen') { setDone(false); location.href = 'review.html'; return; }
    if (here === 'library.html') return;
    note('Saving is off in this preview');
  }, true);
  HTMLFormElement.prototype.submit = () => note('Saving is off in this preview');
  document.addEventListener('click', e => { if (e.target.closest('[data-off]')) e.preventDefault(); });

  if (here === 'library.html') { // filter the list in the page
    const kind = r => { const m = $('.meta', r).textContent; return /^Folder/.test(m) ? 'folder' : /^Upload/.test(m) ? 'upload' : /^Past call/.test(m) ? 'call' : 'import'; };
    const box = $('main input[type=search]'), draw = () => { const k = location.hash.slice(1), q = box.value.toLowerCase();
      $$('.list .row').forEach(r => r.style.display = (!k || kind(r) === k) && $('.title', r).textContent.toLowerCase().includes(q) ? '' : 'none');
      $$('.chips .chip').forEach(c => c.classList.toggle('on', (c.getAttribute('href').split('#')[1] || '') === k)); };
    box.addEventListener('input', draw); addEventListener('hashchange', draw); draw();
  }

  // inside the site's frames a #fragment would scroll the page around the frame, so the line is marked by hand
  const line = P.get('line') && document.getElementById(P.get('line')); if (line) line.style.cssText = 'background:#FFF8DB;box-shadow:0 0 0 6px #FFF8DB';
  if (!play || still) return;
  const go = u => location.href = u, press = async s => { const b = $(s); if (!b) return; b.classList.add('press'); await sleep(420); b.classList.remove('press'); };
  const flow = P.get('play');
  (async () => {
    if (flow === 'search') {
      if (here === 'index.html') { const i = $('.search input'); await sleep(900); for (const c of 'What dose is cohort B on?') { i.value += c; await sleep(45); } await sleep(300); await press('.search .btn'); go('q-dose.html?play=search'); }
      else if (here === 'q-dose.html') { await sleep(3600); await press('.srcline .btn'); go('doc-8.html?play=search&line=l0'); }
      else { await sleep(4200); go('index.html?play=search'); }
    }
    if (flow === 'review') {
      if (here === 'review.html') { await sleep(3600); await press('.actions .brand'); go('review-done.html?play=review'); }
      else if (here === 'review-done.html') { await sleep(2400); go('q-lab-done.html?play=review'); }
      else { await sleep(4200); go('review.html?play=review'); }
    }
  })();
})();
