/* Lean prototype. All data is sample data held in memory. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const DEMO = new URLSearchParams(location.search).get('demo');
const clone = o => JSON.parse(JSON.stringify(o));

const S = {
  me: 'maya', view: 'ask', sel: null, filter: 'all', modal: null,
  people: clone(DATA.people), spaces: clone(DATA.spaces), facts: clone(DATA.facts),
  conn: clone(DATA.connectors), sugg: clone(DATA.suggestions),
  trust: { ex: { customer: true, health: true, hr: true, secrets: true }, region: 'EU', deploy: 'cloud' },
  docs: clone(DATA.docs), viewer: null, steps: clone(DATA.steps), setup: null, dropped: 0,
  grants: {}, requests: [], threads: {}, proposed: [], notes: ''
};

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const me = () => S.people[S.me];
const inits = id => S.people[id].name.split(' ').map(w => w[0]).join('');
const fact = id => S.facts.find(f => f.id === id);
const grantOf = f => S.grants[S.me + ':' + f.id];
const canSee = f => me().spaces.includes(f.space);
const redact = t => t.replace(/\$[\d,]+|\d+%/g, '▮▮▮');
const fmt = d => new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const STOP = new Set('a an the is are was were what whats who when where why how do does did we our us about of for to in on at with and or it its this that be can i me my any there have has'.split(' '));
const toks = t => t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !STOP.has(w)).map(w => w.slice(0, 6));
const ICON = { slack: 'slack', gdrive: 'googledrive', notion: 'notion', github: 'github', figma: 'figma', jira: 'jira', meet: 'mic', gmail: 'gmail', linear: 'linear', hubspot: 'hubspot', teams: 'microsoftteams', whatsapp: 'whatsapp',
  Slack: 'slack', 'Google Doc': 'googledrive', Notion: 'notion', GitHub: 'github', Figma: 'figma', Jira: 'jira', Meeting: 'mic', Gmail: 'gmail', HubSpot: 'hubspot', 'Voice note': 'mic', Notes: 'note', onedrive: 'microsoftonedrive', OneDrive: 'microsoftonedrive', 'Uploaded file': 'note', upload: 'upload', jira: 'jira' };
const ic = k => ICON[k] ? `<img class="i" src="../shared/icons/${ICON[k]}.svg" alt="">` : '';
const docOf = f => f.doc ? S.docs.find(d => d.id === f.doc) : { id: null, excerpt: true, title: f.src[1], src: f.src[0], path: f.src.join(' / '), space: f.space, edited: f.date, paras: ['…', f.text, '…'] };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400);
}

/* ---------- retrieval over the ledger ---------- */
function search(q) {
  const qt = [...new Set(toks(q))];
  const need = qt.length <= 2 ? 1 : 2;
  return S.facts.filter(f => f.status !== 'superseded').map(f => {
    const ft = new Set(toks(f.text + ' ' + (f.tags || '') + ' ' + S.spaces[f.space].name));
    return { f, s: qt.filter(t => ft.has(t)).length };
  }).filter(x => x.s >= need).sort((a, b) => b.s - a.s);
}

function ask(q) {
  q = q.trim(); if (!q) return;
  const r = search(q);
  const open = r.filter(x => canSee(x.f) || grantOf(x.f));
  const locked = r.filter(x => !canSee(x.f) && !grantOf(x.f));
  const turn = { q, facts: open.slice(0, 3).map(x => x.f.id), locked: null, fresh: true };
  if (locked[0] && (!open[0] || locked[0].s >= open[0].s)) {
    turn.locked = locked[0].f.id;
    if (!open[0] || open[0].s < locked[0].s) turn.facts = [];
  }
  if (!turn.facts.length && !turn.locked) {
    const qt = [...new Set(toks(q))]; let best = null;
    S.docs.filter(d => me().spaces.includes(d.space)).forEach(d => d.paras.forEach((p, i) => {
      const pt = new Set(toks(p)), sc = qt.filter(t => pt.has(t)).length;
      if (sc >= 2 && (!best || sc > best.s)) best = { doc: d.id, i, s: sc };
    }));
    if (best) turn.para = best;
  }
  (S.threads[S.me] ||= []).push(turn);
  render();
  const v = $('#view'); v.scrollTop = v.scrollHeight;
  typeOut();
}

async function typeOut() {
  const el = $('.ans-text[data-fresh]'); if (!el) return;
  const full = el.dataset.full; el.textContent = '';
  for (let i = 0; i <= full.length; i += 2) { el.textContent = full.slice(0, i); await sleep(14); }
  el.textContent = full;
  (S.threads[S.me] || []).forEach(t => t.fresh = false);
  $$('.after-type').forEach(n => n.style.opacity = 1);
}

/* ---------- views ---------- */
const chipStatus = f => ({
  current: '<span class="chip">Current</span>',
  expiring: '<span class="chip gold">Expiring</span>',
  conflict: '<span class="chip red">Conflict</span>',
  superseded: '<span class="chip off">Replaced</span>'
}[f.status]);
const chipSrc = f => `<span class="chip">${ic(f.src[0])}${esc(f.src[0])} · ${esc(f.src[1])}</span>`;

function vAsk() {
  const th = S.threads[S.me] || [];
  const body = th.length ? th.map(turnHtml).join('') : `
    <div class="empty"><div class="mono" style="color:var(--mute)">Answers from ${visibleFacts().length} facts you can see</div>
    <h2 style="margin-top:10px">Ask what the company knows.</h2>
    <p>Every answer is a fact with a source, an owner and a date. If it isn't in the ledger, Lean says so.</p>
    <div class="sugs">${['What did we promise Acme about SSO?', 'Why did we choose Postgres?', 'What is the Acme renewal price?', 'When do deploys go out?', 'What is the API rate limit?']
      .map(q => `<button data-a="sug" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`;
  return `<div class="ask"><div class="thread">${body}</div>
    <div class="askbar"><form id="askform"><input id="q" autocomplete="off" placeholder="Ask anything about the company…"><button>Ask</button></form>
    <small>Answering as ${esc(me().name)} · ${me().spaces.map(s => S.spaces[s].name).join(', ')}</small></div></div>`;
}

function turnHtml(t) {
  let h = `<div class="turn ${t.fresh ? 'new' : ''}"><div class="q">${esc(t.q)}</div>`;
  const fresh = t.fresh ? ' data-fresh' : '';
  const after = t.fresh ? ' class="after-type" style="opacity:0;transition:opacity .4s"' : '';
  if (t.facts.length) {
    const f = fact(t.facts[0]), g = grantOf(f);
    const txt = g === 'redacted' ? redact(f.text) : f.text;
    h += `<div class="ans"><div class="ans-text"${fresh} data-full="${esc(txt)}">${esc(txt)}</div><div${after}>
      <div class="meta">${chipSrc(f)}<span class="chip">${esc(S.spaces[f.space].name)}</span>${chipStatus(f)}
      <span class="t">Owner ${esc(S.people[f.owner].name)} · ${fmt(f.date)}</span></div>
      ${canSee(f) ? `<div class="quote"><span>“${esc(f.quote || f.text)}”</span><button class="btn ghost sm" data-a="view" data-fact="${f.id}">View in source</button></div>` : ''}
      ${g ? `<div class="note">Shared by ${esc(S.people[f.owner].name)} for this answer only${g === 'redacted' ? ', with amounts hidden' : ''}. You still can't open the source.</div>` : ''}
      ${f.replaces ? `<div class="note">Replaced an older fact: <s>${esc(f.replaces)}</s></div>` : ''}
      ${f.status === 'conflict' ? `<div class="note warn">Another source disagrees: “${esc(fact(f.conflict).text)}” (${esc(fact(f.conflict).src.join(' · '))}). Both owners have been asked to resolve it.</div>` : ''}
      ${f.status === 'expiring' ? `<div class="note">This fact hasn't been confirmed in a while. ${esc(S.people[f.owner].name)} has been asked to re-confirm it.</div>` : ''}
      </div></div>`;
    if (t.facts.length > 1) h += `<div class="rel"${t.fresh ? ' style="opacity:0;transition:opacity .4s" data-rel' : ''}>${t.facts.slice(1).map(id => { const r = fact(id); return `<div><span>${esc(grantOf(r) === 'redacted' ? redact(r.text) : r.text)}</span><span class="chip">${ic(r.src[0])}${esc(r.src[0])}</span></div>`; }).join('')}</div>`;
  }
  if (t.locked) {
    const f = fact(t.locked), r = S.requests.find(x => x.fact === f.id && x.from === S.me);
    h += `<div class="lock" style="${t.facts.length ? 'margin-top:10px' : ''}"><div class="in"><span class="chip dark">Outside your spaces</span>
      <h3>A fact that answers this exists in ${esc(S.spaces[f.space].name)}.</h3>
      <p>You're not in that space, so Lean won't show it. ${esc(S.people[f.owner].name)} owns it and can share this one answer without giving you access to the source.</p>
      ${r ? `<span class="chip gold">${r.status === 'pending' ? 'Requested · waiting for ' + esc(S.people[f.owner].name.split(' ')[0]) : r.status === 'declined' ? 'Declined' : 'Shared · ask again'}</span>`
        : `<button class="btn" data-a="request" data-id="${f.id}" data-q="${esc(t.q)}">Request this answer</button>`}</div></div>`;
  }
  if (t.para) {
    const d = S.docs.find(x => x.id === t.para.doc), txt = d.paras[t.para.i];
    h += `<div class="ans"><div class="ans-text"${fresh} data-full="${esc(txt)}">${esc(txt)}</div><div${after}>
      <div class="meta"><span class="chip">${ic(d.src)}${esc(d.src)} · ${esc(d.title)}</span><span class="chip gold">From a document · not a confirmed fact</span></div>
      <div class="note">No one owns this yet, so it may be out of date. Check the passage, or propose it as a fact.</div>
      <div class="row"><button class="btn ghost sm" data-a="view" data-doc="${d.id}" data-p="${t.para.i}">View in source</button>
      ${t.para.done ? '<span class="chip dark">Proposed as a fact</span>' : `<button class="btn sm" data-a="propose" data-doc="${d.id}" data-p="${t.para.i}">Propose as fact</button>`}</div></div></div>`;
  }
  if (!t.facts.length && !t.locked && !t.para) h += `<div class="ans"><div class="ans-text">Not in the ledger yet.</div>
    <div class="note">Lean doesn't guess. Send this question to someone who knows, and their answer becomes a fact.</div>
    <div class="row"><button class="btn ghost sm" data-a="route">Route to an owner</button></div></div>`;
  return h + '</div>';
}

const visibleFacts = () => S.facts.filter(f => canSee(f));

function vLedger() {
  const all = visibleFacts(), hidden = S.facts.length - all.length;
  const list = all.filter(f => S.filter === 'all' ? f.status !== 'superseded' : f.status === S.filter);
  const n = k => all.filter(f => f.status === k).length;
  const sel = S.sel && fact(S.sel);
  return `<div class="bar">${[['all', 'Current', all.length - n('superseded')], ['superseded', 'Replaced', n('superseded')]]
    .map(([k, l, c]) => `<button class="f ${S.filter === k ? 'on' : ''}" data-a="filter" data-k="${k}">${l} · ${c}</button>`).join('')}
    <span class="sp">${hidden ? hidden + ' facts sit in spaces you are not in' : 'You can see every space'}</span></div>
  <div class="${sel ? 'split' : ''}"><table><thead><tr><th>Fact</th><th>Space</th><th>Owner</th><th>Source</th><th>Updated</th><th>Status</th></tr></thead><tbody>
  ${list.map(f => `<tr data-a="sel" data-id="${f.id}" class="${f.id === S.sel ? 'sel' : ''} ${f.status === 'superseded' ? 'old' : ''}">
    <td>${esc(f.text)}</td><td class="s">${esc(S.spaces[f.space].name)}</td><td class="s">${esc(S.people[f.owner].name)}</td>
    <td class="s">${ic(f.src[0])} ${esc(f.src[0])}</td><td class="s">${fmt(f.date)}</td><td>${chipStatus(f)}</td></tr>`).join('') || '<tr><td colspan="6" class="s">Nothing here.</td></tr>'}
  </tbody></table>${sel ? drawer(sel) : ''}</div>`;
}

function drawer(f) {
  const other = f.conflict && fact(f.conflict);
  return `<div class="drawer">${chipStatus(f)}<h3>${esc(f.text)}</h3>
    <dl class="kv"><dt>Source</dt><dd>${esc(f.src.join(' · '))}</dd><dt>Owner</dt><dd>${esc(S.people[f.owner].name)}</dd>
    <dt>Space</dt><dd>${esc(S.spaces[f.space].name)}</dd><dt>Updated</dt><dd>${fmt(f.date)}</dd>
    <dt>Rule</dt><dd>${esc(S.spaces[f.space].rule)}</dd></dl>
    <div class="hist"><div class="mono" style="color:var(--mute);margin-bottom:6px">History</div><ul>
      <li>${esc(f.text)}</li>${f.replaces ? `<li class="o">${esc(f.replaces)}</li>` : ''}</ul>${f.auto ? '<p style="color:var(--mute);font-size:12px;margin-top:6px">Replaced automatically. The newer source won, and nobody had to step in.</p>' : ''}</div>
    ${other && f.status === 'conflict' ? `<div class="hist"><div class="mono" style="color:var(--red);margin-bottom:6px">Disagrees with</div>${esc(other.text)}<br><span style="color:var(--mute)">${esc(other.src.join(' · '))} · ${esc(S.people[other.owner].name)}</span></div>` : ''}
    <div class="acts">${f.status === 'conflict' ? `<button class="btn sm" data-a="keep" data-id="${f.id}">Keep this one</button>` : ''}
      ${f.status === 'expiring' ? `<button class="btn sm" data-a="confirm" data-id="${f.id}">Confirm for 90 days</button>` : ''}
      <button class="btn ghost sm" data-a="view" data-fact="${f.id}">View source passage</button>
      ${f.status !== 'superseded' ? `<button class="btn ghost sm" data-a="retire" data-id="${f.id}">Retire</button>` : ''}
      <button class="btn ghost sm" data-a="sel" data-id="">Close</button></div></div>`;
}

function vDocs() {
  const docs = S.docs.filter(d => me().spaces.includes(d.space));
  const used = d => S.facts.filter(f => f.doc === d.id && f.status !== 'superseded').length;
  const imp = [['gdrive', 'Google Drive'], ['onedrive', 'OneDrive'], ['notion', 'Notion'], ['slack', 'Slack']];
  return `<div class="imp"><span class="mono">Import from</span>${imp.map(([id, n]) => { const c = S.conn.find(x => x.id === id);
      return `<button class="f" data-a="${c.on ? 'synced' : 'connect'}" data-id="${id}">${ic(id)} ${n}${c.on ? ' <small>· connected</small>' : ''}</button>`; }).join('')}
    <button class="f" data-a="upload">${ic('upload')} Upload a file</button><input type="file" id="file" accept=".txt,.md,.csv" hidden>
    <span class="sp">${S.docs.length - docs.length} documents sit in spaces you are not in</span></div>
  <table><thead><tr><th>Document</th><th>Source</th><th>Space</th><th>Passages used as facts</th><th>Edited</th></tr></thead><tbody>
  ${docs.map(d => `<tr data-a="view" data-doc="${d.id}"><td><b>${esc(d.title)}</b><br><span class="s">${esc(d.path)}</span></td><td class="s">${ic(d.src)} ${esc(d.src)}</td>
    <td class="s">${esc(S.spaces[d.space].name)}</td><td class="s">${used(d)} of ${d.paras.length} passages</td><td class="s">${fmt(d.edited)}</td></tr>`).join('')}</tbody></table>`;
}

function viewerHtml() {
  const v = S.viewer, focus = v.fact && fact(v.fact), d = v.doc ? S.docs.find(x => x.id === v.doc) : docOf(focus);
  const facts = d.excerpt ? [focus] : S.facts.filter(f => f.doc === d.id && f.status !== 'superseded' && canSee(f));
  const paras = d.paras.map((p, i) => {
    let h = esc(p);
    facts.forEach(f => { const q = esc(d.excerpt ? f.text : f.quote); if (h.includes(q)) h = h.replace(q, `<mark class="${focus && f.id === focus.id ? 'hot' : ''}">${q}</mark>`); });
    if (v.p != null && +v.p === i) h = `<mark class="hot">${h}</mark>`;
    return `<p>${h}</p>`;
  }).join('');
  return `<div class="sv-scrim" data-a="closeview"></div><div class="sv"><div class="sv-h"><div class="mono-ic">${ic(d.src)}</div><div><b>${esc(d.title)}</b><small>${esc(d.path)}</small></div>
      <button class="btn ghost sm" data-a="closeview">Close</button></div>
    <div class="sv-m"><span class="chip">${esc(S.spaces[d.space].name)}</span><span class="chip">Edited ${fmt(d.edited)}</span><span class="chip gold">${d.src === 'Uploaded file' ? 'Uploaded by you' : 'Fetched live from ' + esc(d.src) + ' · not stored by Lean'}</span></div>
    <div class="sv-b">${d.excerpt ? '<div class="mono" style="color:var(--mute);margin-bottom:10px">Excerpt</div>' : ''}${paras}</div>
    <div class="sv-f"><div class="mono">${focus ? 'The highlighted passage is the source of' : v.p != null ? 'Highlighted passage' : facts.length + ' facts come from this document'}</div>
      ${(focus ? [focus] : v.p != null ? [] : facts).map(f => `<div><span>${esc(f.text)}</span>${chipStatus(f)}</div>`).join('')}
      ${v.p != null ? '<div><span>Not a fact yet. No owner has confirmed it.</span></div>' : ''}</div></div>`;
}

const mySteps = () => S.steps.filter(x => canSee(fact(x.from)));
const confChip = c => `<span class="chip ${c >= .9 ? 'dark' : ''}" title="Decision engine confidence">Engine · ${c.toFixed(2)}</span>`;
function vNext() {
  const list = mySteps();
  return `<div class="rule"><span class="mono">How Lean decides</span><div><b>0.90 and up</b>Keeps the fact on its own</div><div><b>0.60 to 0.90</b>Asks you with one tap</div><div><b>Below 0.60</b>Drops it</div><div><b>Always</b>Nothing is sent or created without you</div></div>
  ${list.map(x => { const f = fact(x.from); return `<div class="step ${x.state || ''}"><div class="mono-ic">${ic(x.kind)}</div><div class="sb">
      <div class="mono" style="color:var(--mute)">${x.app} · suggested after ${esc(f.src[0].toLowerCase())}: ${esc(f.src[1])}</div><h3>${esc(x.title)}</h3>
      <p class="sd">${esc(x.detail)}</p>${x.body ? `<pre>${esc(x.body)}</pre>` : ''}
      <p class="why"><b>Why:</b> ${esc(x.why)}</p>
      <div class="row">${x.state === 'done' ? `<span class="chip dark">${esc(x.done)}</span>` : x.state === 'skip' ? '<span class="chip off">Skipped</span>'
        : `<button class="btn sm" data-a="approve" data-id="${x.id}">Approve</button><button class="btn ghost sm" data-a="skipstep" data-id="${x.id}">Skip</button>`}
        <button class="btn ghost sm" data-a="view" data-fact="${f.id}">View source</button><span style="margin-left:auto"></span>${confChip(x.conf)}</div></div></div>`; }).join('')
    || '<div class="none" style="max-width:780px">Nothing waiting. Record a note and Lean will suggest what to do next.</div>'}`;
}

const TOOLS = [['slack', 'Slack'], ['gdrive', 'Google Drive'], ['notion', 'Notion'], ['gmail', 'Gmail'], ['whatsapp', 'WhatsApp'], ['meet', 'Meetings']];
function setupHtml() {
  const u = S.setup, n = Object.values(u.tools).filter(Boolean).length;
  const open = u.fresh ? ' new' : '', moved = u.moved ? ' new' : ''; u.fresh = u.moved = false;
  const body = [
    `<h2>What do you call your team?</h2><p>A company, a studio, a project. You can change it later.</p><input id="su" placeholder="Northside Studio" value="${esc(u.name)}"><div class="row"><button class="btn" data-a="sunext">Continue</button></div>`,
    `<h2>Where does your work happen?</h2><p>Tap the ones you use. That is the whole setup. No settings, no admin console.</p><div class="tiles">${TOOLS.map(([k, t]) => `<button class="tile ${u.tools[k] ? 'on' : ''}" data-a="sutool" data-id="${k}">${ic(k)}<span>${t}</span></button>`).join('')}</div><div class="row"><button class="btn" data-a="sunext" id="sugo">${n ? 'Connect ' + n : 'Skip for now'}</button></div>`,
    `<h2>${esc(u.name || 'Your team')} is ready.</h2><p>Record a call or a voice note and Lean will keep what matters and suggest the next step.</p><div class="sum"><div><b>${n}</b>tools connected</div><div><b>0</b>settings to configure</div><div><b>1</b>link to add your team</div></div><div class="row"><button class="btn" data-a="sudone">Record your first note</button><button class="btn ghost" data-a="suinvite">Add team members</button></div>`
  ][u.step];
  return `<div class="setup${open}"><div class="su-in"><div class="logo" style="padding:0 0 40px"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M15 2v16M4 18L15 6"/></svg>lean</div>
    <div class="dots">${[0, 1, 2].map(i => `<i class="${i <= u.step ? 'on' : ''}"></i>`).join('')}</div><div class="su-body${moved}">${body}</div></div></div>`;
}

function vCapture() {
  return `<div class="srcs">${[['meet', 'Meetings', 'Recorded on your device. No bot joins the call.'], ['slack', 'Chat', 'A question answered three times becomes a fact.'], ['whatsapp', 'Voice notes', 'WhatsApp and phone, for people away from a desk.'], ['Notes', 'Interviews', 'Lean interviews experts and people who are leaving.']]
    .map(([m, t, d]) => `<div><span class="mono-ic sm">${ic(m)}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
  <div class="cap c3"><div class="panel"><h3>Paste notes or a transcript</h3><p>Lean keeps the decisions and commitments and drops the rest.</p>
    <textarea id="notes" placeholder="Paste meeting notes here…">${esc(S.notes)}</textarea>
    <div class="row"><button class="btn" data-a="extract">Extract facts</button><button class="btn ghost" data-a="sample">Use a sample</button></div></div>
  <div class="panel"><h3>What Lean kept</h3><p>Sure things go straight in. The rest need one tap.</p>
    ${S.proposed.length ? S.proposed.map((p, i) => `<div class="prop ${p.ok ? 'ok' : ''}"><p>${esc(p.text)}</p>
      ${p.rel ? `<div class="rel2">Related fact: ${esc(p.rel)}</div>` : ''}
      <div class="row" style="margin:0"><span class="chip">${esc(S.spaces[p.space].name)}</span><span class="chip">${p.type}</span>${confChip(p.conf)}
      <span style="margin-left:auto"></span>${p.ok ? `<span class="chip dark">${p.auto ? 'Kept automatically' : 'In memory'}</span>` : `<button class="btn sm" data-a="accept" data-i="${i}">Accept</button><button class="btn ghost sm" data-a="discard" data-i="${i}">Discard</button>`}</div></div>`).join('')
      : '<div class="none">Extracted facts appear here.</div>'}${S.proposed.length && S.dropped ? `<p style="color:var(--mute);font-size:12px;margin-top:8px">Dropped ${S.dropped} sentences below 0.60: small talk and things left unsettled.</p>` : ''}</div>
  <div class="panel"><h3>Or record on your phone</h3><p>One button. You pick the space before anything is saved.</p>
    <div class="phonebox"><iframe src="phone.html${DEMO ? '?demo=1' : ''}" title="Lean phone recorder"></iframe></div></div></div>`;
}

function vSpaces() {
  const open = S.sugg.filter(s => !s.dismissed);
  return `<div class="mono sec">Suggested by Lean · ${open.filter(s => !s.applied).length} open</div>
  ${open.map(s => `<div class="sug ${s.applied ? 'done' : ''}"><span class="chip ${s.applied ? '' : 'gold'}">${s.kind}</span><p>${esc(s.applied ? s.done : s.text)}</p>
    ${s.applied ? '' : `<button class="btn sm" data-a="applysugg" data-id="${s.id}">Apply</button><button class="btn ghost sm" data-a="dismiss" data-id="${s.id}">Dismiss</button>`}</div>`).join('')}
  <div class="mono sec">Spaces</div><div class="grid">${Object.entries(S.spaces).map(([id, sp]) => {
    const mem = Object.keys(S.people).filter(p => S.people[p].spaces.includes(id));
    return `<div class="card"><span class="chip" style="align-self:flex-start">${esc(sp.kind)}</span><h3>${esc(sp.name)}</h3><p>${esc(sp.rule)}</p>
      <div class="avs">${mem.map(p => `<span title="${esc(S.people[p].name)}">${inits(p)}</span>`).join('')}</div>
      <div class="ft"><span>${S.facts.filter(f => f.space === id && f.status !== 'superseded').length} facts</span><span>${mem.length} members</span></div></div>`;
  }).join('')}</div>`;
}

function vConnectors() {
  return `<div class="mono sec">${S.conn.filter(c => c.on).length} connected · facts are extracted, source files stay where they are</div>
  <div class="grid">${S.conn.map(c => `<div class="card ${c.on ? 'on' : ''}"><div style="display:flex;justify-content:space-between;align-items:center"><div class="mono-ic">${ic(c.id)}</div>
    ${c.on ? '<span class="chip dark">Connected</span>' : ''}</div><h3>${c.name}</h3><p>${esc(c.reads)}</p>
    <div class="ft"><span>${c.on ? c.n + ' facts' : 'Not connected'}</span>${c.on ? '<span>Synced just now</span>' : `<button class="btn sm" data-a="connect" data-id="${c.id}">Connect</button>`}</div></div>`).join('')}</div>`;
}

function vRequests() {
  const inc = S.requests.filter(r => r.to === S.me), out = S.requests.filter(r => r.from === S.me);
  const card = (r, mine) => {
    const f = fact(r.fact);
    return `<div class="req"><span class="chip ${r.status === 'pending' ? 'gold' : ''}">${{ pending: 'Waiting', shared: 'Shared in full', redacted: 'Shared, amounts hidden', declined: 'Declined' }[r.status]}</span>
      <h3>${mine ? `${esc(S.people[r.from].name)} asked for one answer from ${esc(S.spaces[f.space].name)}` : `You asked ${esc(S.people[r.to].name)} for one answer from ${esc(S.spaces[f.space].name)}`}</h3>
      <blockquote>“${esc(r.q)}”</blockquote>
      ${mine ? `<p style="font-size:13.5px"><b>The fact:</b> ${esc(f.text)}</p><p style="font-size:12.5px;color:var(--mute);margin-top:4px">Sharing gives ${esc(S.people[r.from].name.split(' ')[0])} this answer only. No access to ${esc(f.src.join(' · '))}.</p>` : ''}
      ${mine && r.status === 'pending' ? `<div class="row"><button class="btn sm" data-a="resolve" data-id="${r.id}" data-r="redacted">Share, hide amounts</button>
        <button class="btn ghost sm" data-a="resolve" data-id="${r.id}" data-r="shared">Share in full</button><button class="btn ghost sm" data-a="resolve" data-id="${r.id}" data-r="declined">Decline</button></div>` : ''}</div>`;
  };
  return `<div class="mono sec">For you to decide · ${inc.filter(r => r.status === 'pending').length}</div>${inc.map(r => card(r, true)).join('') || '<div class="none" style="max-width:780px">No one is waiting on you.</div>'}
    <div class="mono sec">Your requests</div>${out.map(r => card(r, false)).join('') || '<div class="none" style="max-width:780px">You haven\'t requested anything.</div>'}`;
}


const EX = {
  customer: ['Customer data', 'Anything labelled customer-data, support tickets, production exports'],
  health: ['Health data', 'Patient or employee health records'],
  hr: ['Payroll and HR', 'Salaries, reviews, contracts'],
  secrets: ['Credentials and secrets', 'Keys, tokens and passwords are dropped at the door']
};
const SCOPES = { slack: '3 channels: #eng-release, #announcements, #acme-shared', gdrive: '2 folders: Policies, Acme', notion: '1 workspace, 14 pages', github: 'README and docs/ in 2 repositories', meet: 'Only recordings a person starts', figma: '1 team: Product design', jira: '1 project: ENG' };

function vTrust() {
  const t = S.trust, open = Object.keys(EX).filter(k => !t.ex[k] && k !== 'secrets');
  const on = S.conn.filter(c => c.on);
  const seg = (key, opts) => opts.map(([v, l]) => `<button class="f ${t[key] === v ? 'on' : ''}" data-a="tset" data-k="${key}" data-v="${v}">${l}</button>`).join('');
  return `<div class="scope ${open.length ? 'warn' : ''}"><div><div class="mono">Your audit scope</div>
    <h2>${open.length ? 'Expanded' : 'Unchanged'}</h2>
    <p>${open.length ? esc(open.map(k => EX[k][0]).join(' and ')) + ' can now enter Lean. Your review pack has been updated, and your security team should re-review before this goes live.'
      : 'No regulated data enters Lean, connectors read only the places you picked, and no files are copied. Nothing here adds to what your auditor reviews.'}</p></div>
    <div class="nums"><div><b>${open.length}</b><span>regulated data types allowed in</span></div><div><b>${on.length}</b><span>connectors, all limited to chosen places</span></div><div><b>0</b><span>file copies stored</span></div></div></div>
  <div class="tgrid"><div>
    <div class="mono sec">Never ingest</div><div class="tlist">${Object.entries(EX).map(([k, [n, d]]) => `<div><div><b>${n}</b><small>${d}</small></div>
      <button class="tog ${t.ex[k] ? 'on' : ''}" data-a="tex" data-k="${k}" ${k === 'secrets' ? 'disabled' : ''} aria-pressed="${t.ex[k]}"><i></i></button></div>`).join('')}</div>
    <div class="mono sec">What each connector can read</div><div class="tlist">${on.map(c => `<div><div><b>${ic(c.id)} ${c.name}</b><small>${esc(SCOPES[c.id] || 'Places chosen when it was connected')}</small></div><span class="chip">Read-only</span></div>`).join('')}</div>
  </div><div>
    <div class="mono sec">Uses the controls you already run</div><div class="tlist">
      <div><div><b>Sign-in</b><small>Through your identity provider. No separate passwords.</small></div><span class="chip dark">Connected</span></div>
      <div><div><b>Offboarding</b><small>Remove someone there and they lose Lean in the same minute.</small></div><span class="chip dark">Automatic</span></div>
      <div><div><b>Activity log</b><small>Every answer, with the facts behind it, sent to your monitoring tool.</small></div><span class="chip dark">Streaming</span></div>
      <div><div><b>Data region</b><small>Where the ledger is stored.</small></div><span class="bar" style="margin:0">${seg('region', [['EU', 'EU'], ['US', 'US']])}</span></div>
      <div><div><b>Where Lean runs</b><small>${{ cloud: 'Lean hosts it. One new vendor to review.', own: 'Inside your own cloud account. Data never leaves it.', local: 'On your hardware with a local model. No outside calls.' }[t.deploy]}</small></div>
        <span class="bar" style="margin:0">${seg('deploy', [['cloud', 'Lean cloud'], ['own', 'Your cloud'], ['local', 'Local']])}</span></div></div>
    <div class="mono sec">Evidence for your auditor</div><div class="tlist">
      <div><div><b>Access review</b><small>Who is in which space, as of today.</small></div><button class="btn sm" data-a="dl" data-k="access">Download CSV</button></div>
      <div><div><b>Shared-answer log</b><small>Every answer that crossed a space, and who approved it.</small></div><button class="btn ghost sm" data-a="dl" data-k="share">Download CSV</button></div>
      <div><div><b>Review pack</b><small>Data-flow diagram, vendor list and a filled-in security questionnaire.</small></div><button class="btn ghost sm" data-a="pack">Prepare</button></div></div>
  </div></div>`;
}

// Live call: questions directed at you, answered from memory on your tap
const LIVE = [
  ['them', 'Thanks for making time, Dev. Three things from our side today.'],
  ['you', 'Of course. Go ahead, Tom.'],
  ['them', 'First, is single sign-on still on track for the end of February?', { fact: 'f12', topic: 'the SSO date' }],
  ['you', 'Yes. We committed to the end of February at the QBR, and that has not moved.'],
  ['them', 'Good. And remind me what we agreed for the renewal?', { fact: 'f9', topic: 'the renewal terms' }],
  ['you', 'The first of March, $84,000 a year, with the 10% discount already applied.'],
  ['them', 'Could you stretch that to 20% if we sign for two years?', { fact: 'f10', topic: 'a bigger discount' }],
  ['you', 'I can go to 15% myself. Beyond that I need Priya, so let me come back to you this week.'],
  ['them', 'Fair. Last one: do you support SCIM for adding and removing users?', { none: 'maya', topic: 'SCIM support' }],
  ['you', "I don't want to guess on that one. I'll confirm with our engineering lead and send it today."],
  ['them', 'Perfect. That covers it.']
];
const liveLine = (l, fresh) => `<div class="ln ${l[0]}${fresh ? ' new' : ''}"><span class="mono">${l[0] === 'them' ? 'Tom Reyes · Acme' : 'You'}</span><p>${esc(l[1])}</p></div>`;
function liveCard(i, fresh) {
  const q = LIVE[i][2], c = S.live.cards[i] || {}, n = fresh ? ' new' : '', head = `<div class="mono">Tom asked about ${q.topic}</div>`;
  if (c.gone) return '';
  if (q.none) { const p = S.people[q.none];
    return `<div class="lcard nf${n}" data-i="${i}">${head}<h3>Nothing found in your connected tools.</h3><p>Lean won't guess. ${esc(p.name)}, ${esc(p.role)}, is the likely person to ask.</p>
      <div class="row">${c.saved ? '<span class="chip dark">Saved for after the call</span>' : `<button class="btn sm" data-a="liveask" data-i="${i}">Ask ${esc(p.name.split(' ')[0])} after the call</button>`}</div></div>`; }
  const f = fact(q.fact);
  if (!c.open) return `<div class="lcard ready${n}" data-i="${i}">${head}<h3>${c.busy ? 'Searching your tools…' : 'A question for you'}</h3><p>${c.busy ? 'Looking through everything you have connected and can access.' : 'Nothing is searched until you tap. Only you can see this.'}</p>${c.busy ? '<div class="lbar"><i></i></div>' : ''}
    <div class="row" ${c.busy ? 'hidden' : ''}><button class="btn sm" data-a="liveshow" data-i="${i}">Surface answer</button><button class="btn ghost sm" data-a="livedismiss" data-i="${i}">Dismiss</button></div></div>`;
  return `<div class="lcard open${n}" data-i="${i}">${head}<h3>${esc(f.text)}</h3>${f.quote ? `<div class="quote"><span>“${esc(f.quote)}”</span></div>` : ''}
    <p class="s">${esc(f.src.join(' · '))} · ${f.date} · owner ${esc(S.people[f.owner].name)}</p>
    <div class="row"><button class="btn ghost sm" data-a="view" data-fact="${f.id}">View in source</button><span class="chip">The source, not a script</span></div></div>`;
}
function liveRecap() {
  const looked = Object.keys(S.live.cards).filter(i => S.live.cards[i].open).map(i => fact(LIVE[i][2].fact));
  const todo = mySteps().filter(x => !x.state).length;
  return `<div class="lcard recap"><div class="mono">After the call</div><h3>You looked up ${looked.length} thing${looked.length === 1 ? '' : 's'}.</h3>
    ${looked.length ? `<ul>${looked.map(f => `<li>${esc(f.text)}</li>`).join('')}</ul><p class="s">Worth knowing by heart next time. Lean tracks this so you need it less.</p>` : '<p class="s">You answered everything from memory.</p>'}
    <div class="row"><button class="btn sm" data-a="nav" data-v="next">Review ${todo} drafted next step${todo === 1 ? '' : 's'}</button></div></div>`;
}
function vLive() {
  const L = S.live;
  const rules = `<div class="rule"><span class="mono">Lean doesn't talk for you</span><div><b>The source, not a script</b>You read it and answer in your own words</div><div><b>Only on your tap</b>Nothing is searched or shown until you ask</div><div><b>Says when it doesn't know</b>And who probably does</div><div><b>Facts only</b>No opinions, no negotiating lines</div></div>`;
  if (!L) return `${rules}<div class="lstart"><div class="mono">Sample call</div><h2>Acme renewal call</h2><p>Start the call and watch what happens when the customer asks a question. Lean hears that it was directed at you, and offers to surface the answer from your connected tools.</p><button class="btn" data-a="livestart">Start the sample call</button></div>`;
  const idx = LIVE.slice(0, L.n).map((l, i) => l[2] ? i : -1).filter(i => i >= 0).reverse();
  return `<div class="live"><div class="lcall"><div class="lhead"><i class="dot ${L.ended ? '' : 'on'}"></i><b>Acme renewal call</b><span class="s">Tom Reyes, Acme · ${L.ended ? 'ended' : 'transcribed on this device'}</span>
      ${L.ended ? '<button class="btn ghost sm" data-a="livestart" style="margin-left:auto">Replay</button>' : '<button class="btn ghost sm" data-a="liveend" style="margin-left:auto">End call</button>'}</div>
      <div class="lines" id="lines">${LIVE.slice(0, L.n).map(l => liveLine(l)).join('')}</div></div>
    <div class="lside" id="lside"><div class="mono lcap">Lean · only on your screen</div>${L.ended ? liveRecap() : ''}${idx.map(i => liveCard(i)).join('') || (L.ended ? '' : '<div class="none">Listening for questions directed at you.</div>')}</div></div>`;
}
function liveTick() {
  const L = S.live; if (!L || L.ended) return;
  if (L.n >= LIVE.length) return A.liveend();
  const i = L.n++, box = $('#lines'); if (S.view !== 'live' || !box) return;
  box.insertAdjacentHTML('beforeend', liveLine(LIVE[i], true)); box.scrollTop = box.scrollHeight;
  if (LIVE[i][2]) setTimeout(() => { const s = $('#lside'); if (!s || s.querySelector(`.lcard[data-i="${i}"]`)) return;
    const n = s.querySelector('.none'); if (n) n.remove(); s.querySelector('.lcap').insertAdjacentHTML('afterend', liveCard(i, true)); }, 450);
}
const liveSwap = i => { const el = $(`.lcard[data-i="${i}"]`); if (el) el.outerHTML = liveCard(i); };

const VIEWS = {
  live: ['Live', 'Answers from your company\'s tools, the moment a customer asks', vLive],
  ask: ['Ask', 'Answers from the ledger, inside your spaces', vAsk],
  next: ['Next steps', 'Lean drafts it. You tap approve.', vNext],
  ledger: ['Memory', 'Every fact and decision, with its source. Nothing to maintain.', vLedger],
  docs: ['Documents', 'Every source Lean has read, and the passages it used', vDocs],
  capture: ['Capture', 'Turn meetings, chat and voice into facts', vCapture],
  spaces: ['Spaces', 'Who can know what, and how answers cross lines', vSpaces],
  requests: ['Requests', 'Share one answer without sharing the file', vRequests],
  connectors: ['Connectors', 'Where facts come from', vConnectors],
  trust: ['Trust', 'Adopt Lean without changing your compliance scope', vTrust]
};

function modalHtml() {
  const m = S.modal, c = S.conn.find(x => x.id === m.id);
  const steps = ['Authorising with ' + c.name, 'Reading items in the folders you picked', 'Sorting decisions from small talk', 'Replacing anything older in memory'];
  return `<div class="scrim"><div class="modal"><div class="mono-ic">${ic(c.id)}</div><h3>${m.step < 0 ? 'Connect ' + c.name : m.step >= steps.length ? c.name + ' connected' : 'Connecting ' + c.name}</h3>
    ${m.step < 0 ? `<p>Lean will read: ${esc(c.reads.toLowerCase())}. Files stay in ${c.name}; Lean stores the facts and a link back.</p>
      <ul><li class="d" style="justify-content:flex-start;gap:8px">Read-only access</li><li class="d" style="justify-content:flex-start;gap:8px">New facts wait for an owner before they go live</li></ul>
      <div class="row"><button class="btn" data-a="doconnect">Connect</button><button class="btn ghost" data-a="closemodal">Cancel</button></div>`
      : `<div class="prog"><i style="width:${Math.min(100, (m.step / steps.length) * 100)}%"></i></div><ul>${steps.map((s, i) => `<li class="${i < m.step ? 'd' : i === m.step ? 'a' : ''}">${s}</li>`).join('')}</ul>
      ${m.step >= steps.length ? `<p>${c.n} facts proposed${c.adds && c.adds.length ? ', ' + c.adds.length + ' added to the ledger' : ''}.</p><div class="row"><button class="btn" data-a="closemodal">Done</button></div>` : ''}`}
  </div></div>`;
}

function render() {
  const pend = S.requests.filter(r => r.to === S.me && r.status === 'pending').length;
  const conf = visibleFacts().filter(f => f.status === 'conflict' || f.status === 'expiring').length;
  const todo = mySteps().filter(x => !x.state).length;
  const cts = { next: todo ? [todo, 1] : null, requests: pend ? [pend, 1] : null };
  const [title, sub, fn] = VIEWS[S.view];
  $('#app').innerHTML = `<aside><div class="logo"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M15 2v16M4 18L15 6"/></svg>lean</div>
    <nav>${Object.entries(VIEWS).map(([k, v]) => `<button data-a="nav" data-v="${k}" class="${S.view === k ? 'on' : ''}">${v[0]}${cts[k] ? `<span class="ct ${cts[k][1] ? 'hot' : ''}">${cts[k][0]}</span>` : ''}</button>`).join('')}</nav>
    <div class="side-h mono">Your spaces</div>${me().spaces.map(s => `<div class="side-sp"><i></i>${esc(S.spaces[s].name)}</div>`).join('')}
    <div class="side-foot"><button class="btn ghost sm" data-a="sustart" style="width:100%;margin-bottom:10px">Set up a new team</button>Prototype · sample data</div></aside>
  <main><header><div><h1>${title}</h1><p>${sub}</p></div>
    <div class="who"><span class="mono">Viewing as</span>${DATA.personas.map(p => `<button class="av ${p === S.me ? 'on' : ''}" data-a="me" data-id="${p}" title="${esc(S.people[p].name)}">${inits(p)}</button>`).join('')}
    <div><b>${esc(me().name)}</b><small>${esc(me().role)}</small></div></div></header>
  <section class="view" id="view">${fn()}</section></main>${S.viewer ? viewerHtml() : ''}${S.modal ? modalHtml() : ''}${S.setup ? setupHtml() : ''}`;
  const ln = $('#lines'); if (ln) ln.scrollTop = ln.scrollHeight;
  const hot = $('.sv mark.hot'); if (hot) { const b = $('.sv-b'); b.scrollTop = hot.offsetTop - b.offsetTop - 60; }
}

/* ---------- actions ---------- */
function keepFact(p, i, auto) {
  p.ok = true; p.auto = auto;
  const id = 'n' + Date.now() + i;
  S.facts.unshift({ id, space: p.space, owner: S.me, src: ['Notes', 'Pasted today'], date: DATA.today, status: 'current', text: p.text, tags: '' });
  if (p.type === 'Commitment') S.steps.unshift({ id: 's' + id, kind: 'jira', app: 'Jira', title: p.text.replace(/\.$/, ''), detail: 'New ticket · assignee and due date taken from the note', from: id, conf: p.conf - .05, why: 'Someone committed to this and no ticket exists for it.', done: 'Created in Jira' });
}
const A = {
  nav: d => { S.view = d.v; S.sel = null; render(); },
  me: d => { S.me = d.id; S.sel = null; render(); },
  sug: d => ask(d.q),
  route: () => toast('Sent to the likely owner. Their reply will be proposed as a fact.'),
  request: d => {
    const f = fact(d.id);
    S.requests.unshift({ id: 'r' + Date.now(), fact: f.id, from: S.me, to: f.owner, q: d.q, status: 'pending' });
    render(); toast('Request sent to ' + S.people[f.owner].name);
  },
  resolve: d => {
    const r = S.requests.find(x => x.id === d.id); r.status = d.r;
    if (d.r !== 'declined') S.grants[r.from + ':' + r.fact] = d.r;
    render(); toast(d.r === 'declined' ? 'Declined' : 'Answer shared with ' + S.people[r.from].name.split(' ')[0] + '. Source stays private.');
  },
  filter: d => { S.filter = d.k; S.sel = null; render(); },
  sel: d => { S.sel = d.id || null; render(); },
  keep: d => {
    const f = fact(d.id), o = fact(f.conflict);
    f.status = 'current'; f.replaces = o.text; f.date = DATA.today; o.status = 'superseded'; delete f.conflict; delete o.conflict;
    render(); toast('Resolved. The other fact is now superseded.');
  },
  confirm: d => { const f = fact(d.id); f.status = 'current'; f.date = DATA.today; render(); toast('Confirmed for 90 days'); },
  retire: d => { fact(d.id).status = 'superseded'; S.sel = null; render(); toast('Fact retired. Lean will stop using it.'); },
  sample: () => { S.notes = DATA.sample; render(); },
  extract: () => {
    S.notes = $('#notes').value;
    const keep = /(agreed|decided|will own|will |must|promised|approver|deadline|no longer|moves? to|is now|policy)/i;
    const spaceFor = t => Object.keys(S.spaces).find(k => k !== 'company' && me().spaces.includes(k) && (t + ' ' + S.notes).toLowerCase().includes(S.spaces[k].name.replace('Client · ', '').toLowerCase())) || me().spaces[0];
    const sents = S.notes.split(/(?<=[.!?])\s+/).filter(x => x.trim());
    S.proposed = sents.filter(x => keep.test(x)).map((x, i) => {
      const text = x.replace(/^(decided|agreed):\s*/i, '').replace(/^we agreed (that )?/i, '').trim();
      const t = new Set(toks(text));
      const rel = visibleFacts().find(f => f.status !== 'superseded' && toks(f.text).filter(y => t.has(y)).length >= 2);
      const type = /will own|promised|by (friday|monday|\d)/i.test(x) ? 'Commitment' : /agreed|decided|moves? to/i.test(x) ? 'Decision' : 'Fact';
      const conf = [.93, .86, .91, .78][i % 4];
      return { text: text[0].toUpperCase() + text.slice(1), space: spaceFor(text), rel: rel && rel.text, type, conf };
    });
    S.dropped = sents.length - S.proposed.length;
    S.proposed.forEach((p, i) => { if (p.conf >= .9) keepFact(p, i, true); });
    render(); toast(S.proposed.length ? S.proposed.filter(p => p.auto).length + ' kept automatically, ' + S.proposed.filter(p => !p.auto).length + ' need a tap' : 'No decisions or commitments found');
  },
  accept: d => { keepFact(S.proposed[d.i], d.i, false); render(); toast('Added to memory'); },
  discard: d => { S.proposed.splice(d.i, 1); render(); },
  applysugg: d => {
    const s = S.sugg.find(x => x.id === d.id); s.applied = true;
    if (s.id === 's1') { S.spaces.growth = { name: 'Growth', kind: 'Team', rule: 'Open to Product and Sales.' }; S.people.lena.spaces.push('growth'); S.people.priya.spaces.push('growth'); }
    if (s.id === 's2') S.people.sam.spaces = [];
    render(); toast(s.done);
  },
  dismiss: d => { S.sugg.find(x => x.id === d.id).dismissed = true; render(); },
  tex: d => { S.trust.ex[d.k] = !S.trust.ex[d.k]; render(); toast(S.trust.ex[d.k] ? EX[d.k][0] + ' is blocked again' : EX[d.k][0] + ' allowed in. Audit scope changed.'); },
  tset: d => { S.trust[d.k] = d.v; render(); },
  pack: () => toast('Review pack prepared for your security team'),
  dl: d => {
    const rows = d.k === 'access'
      ? [['person', 'role', 'space', 'space_type']].concat(Object.values(S.people).flatMap(p => p.spaces.map(s => [p.name, p.role, S.spaces[s].name, S.spaces[s].kind])))
      : [['requested_by', 'approved_by', 'space', 'question', 'outcome']].concat(S.requests.map(r => [S.people[r.from].name, S.people[r.to].name, S.spaces[fact(r.fact).space].name, r.q, r.status]));
    if (DEMO) return toast('Access review exported: ' + (rows.length - 1) + ' rows');
    const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'lean-' + (d.k === 'access' ? 'access-review' : 'shared-answers') + '-' + DATA.today + '.csv'; a.click();
    toast('Exported ' + (rows.length - 1) + ' rows');
  },
  approve: d => { const x = S.steps.find(y => y.id === d.id); x.state = 'done'; render(); toast(x.done); },
  skipstep: d => { S.steps.find(y => y.id === d.id).state = 'skip'; render(); },
  livestart: () => { if (S.live) clearInterval(S.live.timer); S.live = { n: 0, cards: {}, ended: false }; render(); S.live.timer = setInterval(liveTick, 1900); },
  liveend: () => { const L = S.live; clearInterval(L.timer); L.ended = true; L.n = Math.max(L.n, 1); render(); },
  liveshow: d => { S.live.cards[d.i] = { busy: true }; liveSwap(d.i); setTimeout(() => { if (!S.live || !S.live.cards[d.i] || !S.live.cards[d.i].busy) return; S.live.cards[d.i] = { open: true }; liveSwap(d.i); }, 1500); },
  livedismiss: d => { const el = $(`.lcard[data-i="${d.i}"]`); S.live.cards[d.i] = { gone: true }; if (el) el.remove(); },
  liveask: d => { S.live.cards[d.i] = { saved: true }; liveSwap(d.i); toast('Saved. Lean will draft the question to Maya when the call ends.'); },
  sustart: () => { S.setup = { step: 0, name: '', tools: {}, fresh: true }; render(); },
  sunext: () => { const u = S.setup, i = $('#su'); if (u.step === 0) u.name = i.value.trim(); u.step++; u.moved = true; render(); },
  sutool: (d, el) => { const u = S.setup; u.tools[d.id] = !u.tools[d.id]; el.classList.toggle('on', u.tools[d.id]); const n = Object.values(u.tools).filter(Boolean).length; $('#sugo').textContent = n ? 'Connect ' + n : 'Skip for now'; },
  suinvite: () => toast('Invite link copied. Anyone who opens it joins your team.'),
  sudone: () => { Object.keys(S.setup.tools).forEach(k => { const c = S.conn.find(x => x.id === k); if (c && S.setup.tools[k]) c.on = true; }); S.setup = null; S.view = 'capture'; render(); },
  view: d => { S.viewer = { doc: d.doc || null, fact: d.fact || null, p: d.p }; render(); },
  closeview: () => { S.viewer = null; render(); },
  synced: d => toast(S.conn.find(c => c.id === d.id).name + ' is connected. Synced just now.'),
  upload: () => $('#file').click(),
  propose: d => {
    const doc = S.docs.find(x => x.id === d.doc), quote = doc.paras[d.p].split(/(?<=[.!?])\s+/)[0].replace(/[.!?]$/, '');
    S.facts.unshift({ id: 'q' + Date.now(), doc: doc.id, quote, space: doc.space, owner: S.me, src: [doc.src, doc.title], date: DATA.today, status: 'current', text: quote + '.', tags: '' });
    Object.values(S.threads).flat().forEach(t => { if (t.para && t.para.doc === d.doc && t.para.i == d.p) t.para.done = true; });
    render(); toast('Added to the ledger. You are the owner.');
  },
  connect: d => { S.modal = { id: d.id, step: -1 }; render(); },
  closemodal: () => { S.modal = null; render(); },
  doconnect: async () => {
    const m = S.modal;
    for (let i = 0; i <= 4; i++) { if (S.modal !== m) return; m.step = i; render(); await sleep(i === 4 ? 0 : 850); }
    const c = S.conn.find(x => x.id === m.id); c.on = true;
    (c.adds || []).forEach((a, i) => S.facts.unshift({ id: c.id + i, date: DATA.today, status: 'current', ...a }));
    render();
  }
};
document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && A[t.dataset.a]) A[t.dataset.a](t.dataset, t); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id !== 'askform') return; const i = $('#q'); const q = i.value; i.value = ''; ask(q); });
document.addEventListener('change', e => {
  if (e.target.id !== 'file' || !e.target.files[0]) return;
  const file = e.target.files[0], r = new FileReader();
  r.onload = () => {
    const paras = String(r.result).split(/\n+/).map(x => x.trim()).filter(x => x.length > 20).slice(0, 60);
    if (!paras.length) return toast('No readable text found in that file');
    S.docs.unshift({ id: 'u' + Date.now(), title: file.name, src: 'Uploaded file', path: 'Uploaded today by ' + me().name, space: me().spaces[0], edited: DATA.today, paras });
    render(); toast(file.name + ' imported. ' + paras.length + ' passages are now searchable.');
  };
  r.readAsText(file);
});
new MutationObserver(() => { const r = $('[data-rel]'); if (r) setTimeout(() => r.style.opacity = 1, 900); }).observe($('#app'), { childList: true, subtree: true });

addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || e.data.type !== 'lean-facts') return;
  e.data.facts.filter(f => S.spaces[f.space]).forEach((f, i) => S.facts.unshift({ id: 'p' + Date.now() + i, space: f.space, owner: S.me, src: ['Voice note', 'Phone'], date: DATA.today, status: 'current', text: f.text, tags: '' }));
  toast(e.data.facts.length + ' facts from your phone added to the ledger');
});

/* ---------- scripted demos for the website (?demo=tour|ledger|capture|connect) ---------- */
const cur = $('#cursor');
async function go(sel, pause = 700) {
  const el = $(sel); if (!el) return;
  const v = $('#view'); if (v && v.contains(el)) { const a = el.getBoundingClientRect(), b = v.getBoundingClientRect(); if (a.bottom > b.bottom) v.scrollTop += a.bottom - b.bottom + 20; if (a.top < b.top) v.scrollTop -= b.top - a.top + 20; }
  const r = el.getBoundingClientRect();
  cur.style.transform = `translate(${r.left + Math.min(r.width / 2, 70)}px,${r.top + r.height / 2}px)`;
  await sleep(820); cur.classList.add('down'); await sleep(130); cur.classList.remove('down');
  el.click(); await sleep(pause);
}
async function typeQ(text) {
  const i = $('#q'); const r = i.getBoundingClientRect();
  cur.style.transform = `translate(${r.left + 120}px,${r.top + 22}px)`; await sleep(700);
  for (const ch of text) { i.value += ch; await sleep(34); }
  await sleep(350); $('#askform').requestSubmit();
}
async function typeIn(sel, text) {
  const i = $(sel), r = i.getBoundingClientRect();
  cur.style.transform = `translate(${r.left + 90}px,${r.top + r.height / 2}px)`; await sleep(700);
  for (const ch of text) { i.value += ch; await sleep(38); } await sleep(350);
}
const TOURS = {
  async live() {
    const until = async sel => { while (!$(sel)) await sleep(150); };
    await sleep(900); await go('[data-a=livestart]', 200);
    for (const i of [2, 4, 6]) { await until(`[data-a=liveshow][data-i="${i}"]`); await sleep(500); await go(`[data-a=liveshow][data-i="${i}"]`, 400); }
    await until('[data-a=liveask]'); await sleep(500); await go('[data-a=liveask]', 400);
    await until('.recap'); await sleep(4200);
  },
  async tour() {
    await sleep(900); await typeQ('What did we promise Acme about SSO?'); await sleep(2600);
    await go('[data-a=view]', 3000); await go('.sv [data-a=closeview]', 700);
    await typeQ('What is the Acme renewal price?'); await sleep(1900);
    await go('[data-a=request]', 1500); await go('[data-a=me][data-id=dev]', 900);
    await go('[data-a=nav][data-v=requests]', 1500); await go('[data-a=resolve][data-r=redacted]', 1700);
    await go('[data-a=me][data-id=maya]', 800); await go('[data-a=nav][data-v=ask]', 600);
    await typeQ('What is the Acme renewal price?'); await sleep(5200);
  },
  async ledger() {
    await sleep(900); await go('[data-a=sel][data-id=f3]', 2200); await go('.drawer [data-a=view]', 3200);
    await go('.sv [data-a=closeview]', 700); await go('[data-a=filter][data-k=superseded]', 2600);
  },
  async next() {
    await sleep(1200); await go('[data-a=approve][data-id=n1]', 1700); await go('.step:nth-of-type(3) [data-a=view]', 2800); await go('.sv [data-a=closeview]', 600);
    await go('[data-a=approve][data-id=n2]', 1700); await go('[data-a=approve][data-id=n3]', 1500); await go('[data-a=skipstep][data-id=n4]', 2400);
  },
  async setup() {
    await sleep(1000); await typeIn('#su', 'Northside Studio'); await go('[data-a=sunext]', 900);
    await go('[data-a=sutool][data-id=slack]', 450); await go('[data-a=sutool][data-id=gdrive]', 450); await go('[data-a=sutool][data-id=whatsapp]', 800);
    await go('[data-a=sunext]', 3800); await go('[data-a=sudone]', 2600);
  },

  async capture() {
    await sleep(900); await go('[data-a=sample]', 1100); await go('[data-a=extract]', 1700);
    await go('[data-a=accept][data-i="1"]', 1100); await go('[data-a=accept][data-i="3"]', 1300);
    await go('[data-a=nav][data-v=next]', 3200);
  },
  async source() {
    await sleep(900); await typeQ('Why did we choose Postgres?'); await sleep(2600);
    await go('[data-a=view]', 3400); await go('.sv [data-a=closeview]', 700);
    await typeQ('How often are laptops replaced?'); await sleep(3200);
    await go('.turn:last-child [data-a=view]', 3200); await go('.sv [data-a=closeview]', 600);
    await go('.turn:last-child [data-a=propose]', 1600); await go('[data-a=nav][data-v=docs]', 3000);
  },
  async trust() {
    await sleep(1400); await go('[data-a=tex][data-k=customer]', 2600); await go('[data-a=tex][data-k=customer]', 1500);
    await go('[data-a=tset][data-v=own]', 1500); await go('[data-a=tset][data-v=local]', 1500);
    await go('[data-a=dl][data-k=access]', 2600);
  },
  async connect() {
    await sleep(900); await go('[data-a=connect][data-id=figma]', 1100); await go('[data-a=doconnect]', 4300);
    await go('[data-a=closemodal]', 900); await go('[data-a=nav][data-v=spaces]', 1200);
    await go('[data-a=applysugg][data-id=s1]', 1500); await go('[data-a=applysugg][data-id=s2]', 2600);
  }
};
if (DEMO && TOURS[DEMO]) {
  document.body.classList.add('demo');
  S.view = { tour: 'ask', ledger: 'ledger', capture: 'capture', connect: 'connectors', trust: 'trust', source: 'ask', next: 'next', setup: 'next', live: 'live' }[DEMO];
  if (DEMO === 'live') S.me = 'dev';
  if (DEMO === 'setup') S.setup = { step: 0, name: '', tools: {}, fresh: true };
  render(); cur.style.transform = 'translate(640px,420px)';
  TOURS[DEMO]().then(() => sleep(600)).then(() => location.reload());
} else { if (new URLSearchParams(location.search).has('setup')) S.setup = { step: 0, name: '', tools: {}, fresh: true }; render(); }
