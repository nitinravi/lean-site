/* Cost calculator and comparison matrix, shared by the home page and the vs pages.
   Competitor numbers are public list prices or third-party estimates (see notes); every assumption is editable. */
(function () {
  const A = { leanPrice: 19, leanFree: 1, onyxCloud: 20, onyxInfra: 400, onyxHours: 8, rate: 75, gleanSeat: 60, gleanMin: 100, gleanSetup: 14000 };
  const FIELDS = [
    ['leanPrice', 'Lean, per seat per month', 'Launch price, billed yearly'],
    ['leanFree', 'Lean, free up to this many seats', 'Illustrative'],
    ['gleanSeat', 'Glean, per seat per month', 'Not published. Unconfirmed buyer reports run $50–75'],
    ['gleanMin', 'Glean, minimum seats billed', 'Reported by buyers, not confirmed by Glean'],
    ['gleanSetup', 'Glean, one-off setup', 'Unconfirmed. Estimates range from $8.4K to $50K'],
    ['onyxCloud', 'Onyx Cloud, per seat per month', 'Onyx pricing page: $20 billed annually, $25 monthly'],
    ['onyxInfra', 'Onyx self-hosted, servers per month', 'Our assumption. Change it to your own'],
    ['onyxHours', 'Onyx self-hosted, upkeep hours per month', 'Our assumption'],
    ['rate', 'Cost of an engineer hour', 'Our assumption']
  ];
  const $$$ = n => '$' + Math.round(n).toLocaleString('en-US');

  function mountCalc(el) {
    const only = el.dataset.only; // 'glean' | 'onyx' | undefined
    let seats = 40, onyxMode = 'cloud';
    el.innerHTML = `<div class="calc"><div class="calc-in">
        <div class="mono">People in your company</div>
        <div class="seats"><output>40</output><input type="range" min="2" max="500" step="1" value="40" aria-label="Number of people"></div>
        ${only === 'glean' ? '' : `<div class="mono" style="margin-top:22px">Onyx option</div><div class="seg"><button data-m="cloud" class="on">Onyx Cloud</button><button data-m="self">Self-hosted</button></div>`}
        <details><summary>Assumptions. Edit any of them.</summary><div class="as">${FIELDS.filter(f => !only || f[0].startsWith('lean') || f[0].startsWith(only) || (only === 'onyx' && f[0] === 'rate'))
          .map(([k, l, n]) => `<label><span>${l}<small>${n}</small></span><input type="number" min="0" data-k="${k}" value="${A[k]}"></label>`).join('')}</div></details>
      </div><div class="calc-out"><div class="mono">Cost in year one</div><div class="rows"></div><p class="say"></p><p class="fine"></p></div></div>`;
    const out = el.querySelector('output'), rows = el.querySelector('.rows'), say = el.querySelector('.say'), fine = el.querySelector('.fine');

    function draw() {
      const lean = seats <= A.leanFree ? 0 : seats * A.leanPrice * 12;
      const glean = Math.max(seats, A.gleanMin) * A.gleanSeat * 12 + A.gleanSetup;
      const onyx = onyxMode === 'cloud' ? seats * A.onyxCloud * 12 : (A.onyxInfra + A.onyxHours * A.rate) * 12;
      const list = [['Lean', lean, lean ? `${$$$(A.leanPrice)} a seat, flat` : (A.leanFree > 1 ? `Free up to ${A.leanFree} people` : 'Free for one person'), 1]];
      if (only !== 'glean') list.push([onyxMode === 'cloud' ? 'Onyx Cloud' : 'Onyx self-hosted', onyx, onyxMode === 'cloud' ? `${$$$(A.onyxCloud)} a seat` : 'Free software, plus servers and upkeep time', 0]);
      if (only !== 'onyx') list.push(['Glean', glean, seats < A.gleanMin ? `Billed for ${A.gleanMin} seats minimum, plus setup` : `About ${$$$(A.gleanSeat)} a seat, plus setup`, 0]);
      const max = Math.max(...list.map(r => r[1]), 1);
      rows.innerHTML = list.map(([n, v, note, us]) => `<div class="r ${us ? 'us' : ''}"><div class="rl"><b>${n}</b><small>${note}</small></div>
        <div class="bar"><i style="width:${Math.max(v / max * 100, v ? 1.5 : 0)}%"></i></div><div class="rv2"><b>${$$$(v)}</b><small>${$$$(v / seats / 12)} per person a month</small></div></div>`).join('');
      const parts = [];
      if (only !== 'onyx') parts.push(`${$$$(glean - lean)} less than Glean`);
      if (only !== 'glean') parts.push(onyx > lean ? `${$$$(onyx - lean)} less than ${onyxMode === 'cloud' ? 'Onyx Cloud' : 'self-hosting Onyx'}` : `${$$$(lean - onyx)} more than ${onyxMode === 'cloud' ? 'Onyx Cloud' : 'self-hosting Onyx'}`);
      say.innerHTML = `For ${seats} people, Lean costs <em>${parts.join('</em> and <em>')}</em> in the first year.`;
      fine.textContent = (only === 'glean' ? '' : onyxMode === 'self' ? 'Onyx is free to self-host. Syncing permissions from your tools needs its paid Business plan at about $20 a seat, which is not included here. ' : '')
        + 'Glean does not publish prices; its figures here are unconfirmed third-party estimates. Lean is a prototype and its price is a launch plan.';
    }
    el.addEventListener('input', e => {
      if (e.target.type === 'range') { seats = +e.target.value; out.textContent = seats; }
      else if (e.target.dataset.k) A[e.target.dataset.k] = Math.max(0, +e.target.value || 0);
      draw();
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      onyxMode = b.dataset.m; el.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); draw();
    });
    draw();
  }

  // 2 = yes, 1 = partly, 0 = no
  const M = [
    ['Answers during a call', [2, 'On your tap, from your connected tools, with the source'], [0, 'Not found in its docs. Meeting notes join its index after the call.'], [0, 'Not found in its docs. Reads transcripts after the call.']],
    ['What it stores', [2, 'Facts, each with a source, owner, date and scope'], [0, 'An index of whole documents'], [0, 'An index of whole documents']],
    ['Old or conflicting information', [2, 'A newer capture replaces the older fact automatically. Nothing to maintain.'], [1, 'Owners verify or deprecate by hand and can set reminders. Nothing expires on its own.'], [0, 'Nothing in its docs replaces old statements or checks for conflicts']],
    ['Knowledge that was never written down', [2, 'Calls, chat, voice notes from a phone, expert interviews'], [1, 'Meeting notes on desktop and mobile, billed by usage'], [1, 'Reads transcripts from Zoom, Teams, Gong and Fireflies. No recorder of its own.']],
    ['Sharing across teams and clients', [2, 'Own spaces, request-to-share, hidden amounts, client vaults'], [0, 'Copies each tool\'s permissions. All of a file or none.'], [0, 'Copies each tool\'s permissions on paid plans, plus groups and document sets']],
    ['Regulated data', [2, 'Kept out unless you let it in'], [1, 'One-off reports included. Continuous scanning is a paid add-on.'], [1, 'No built-in scanning. A custom filter can be coded on self-hosted Enterprise.']],
    ['Turns what it captures into next steps', [2, 'Drafts tickets, emails and updates for one-tap approval'], [1, 'Agents can take actions once someone builds or enables them'], [1, 'Custom agents and actions can be built']],
    ['Set up by someone non-technical', [2, 'Two questions. No admin console.'], [0, 'Needs an admin for each connected tool. Its docs estimate 1 to 3 weeks or more.'], [1, 'Onyx Cloud has self-serve sign-up, and an admin sets up connectors. Self-hosting needs an engineer.']],
    ['Tracing an answer to its source', [2, 'Highlights the exact passage in the document, transcript or thread'], [2, 'Highlights and links to the exact passage, where the connector supports it'], [1, 'Cites and links the source document']],
    ['Start without a sales call', [2, 'Yes'], [0, 'No. Sales-led, with a reported 100-seat minimum'], [2, 'Yes. One-month free trial, or self-host']],
    ['Published price', [2, '$19 a seat billed yearly. Free for one person.'], [0, 'None. Unconfirmed estimates of $50–75 a seat'], [2, '$20 a seat billed annually, $25 monthly. Community Edition is free.']],
    ['Runs in your own environment', [1, 'Planned: your cloud or your hardware, with a local model'], [1, 'Your own Google Cloud or AWS account. On-premises with Dell was announced in 2025.'], [2, 'Yes, today, including air-gapped. Its biggest strength.']],
    ['Open source', [0, 'No'], [0, 'No'], [2, 'Yes. MIT licence for the core; paid features use a separate licence.']],
    ['Connectors', [0, '12 in the prototype'], [2, '275+'], [2, '40+ on its pricing page, 50+ in its README']],
    ['Track record', [0, 'Concept prototype'], [2, '$300M in annual revenue announced May 2026, large enterprises'], [1, 'Active open-source project. Announced in October 2026 that it is joining Zoom.']]
  ];
  function mountMatrix(el) {
    const only = el.dataset.only, cols = [['Lean', 1]].concat(only === 'onyx' ? [] : [['Glean', 2]], only === 'glean' ? [] : [['Onyx', 3]]);
    const cell = ([m, t]) => `<span class="mk m${m}"></span><span>${t}</span>`;
    el.innerHTML = `<table class="mx"><thead><tr><th></th>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${M.map(r =>
      `<tr><td>${r[0]}</td>${cols.map(c => `<td>${cell(r[c[1]])}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="legend"><span><i class="mk m2"></i>Yes</span><span><i class="mk m1"></i>Partly</span><span><i class="mk m0"></i>No</span><span>Competitor details from public sources, December 2026.</span></div>`;
  }
  document.querySelectorAll('[data-calc]').forEach(mountCalc);
  document.querySelectorAll('[data-matrix]').forEach(mountMatrix);
})();
