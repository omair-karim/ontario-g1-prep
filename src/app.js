{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view');
const KEY = 'g1prep.v1';
const sv = d => `<svg viewBox="0 0 120 120" aria-hidden="true">${d}</svg>`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const hash = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };

/* ---------- question bank ---------- */
const byKey = Object.fromEntries(SIGNS.map(s => [s[0], s]));
const BANK = {};
SIGNS.forEach(([k, cat, m, w, tip]) => {
  BANK['s:' + k] = { id: 's:' + k, part: 'signs', topic: cat, q: cat === 'light' && !/^(ped|redx)/.test(k) ? 'What does this traffic light mean?' : cat === 'hand' ? 'What does this hand signal mean?' : k === 'pedhand' || k === 'pedwalk' ? 'What does this pedestrian signal mean?' : cat === 'mark' ? 'What does this road marking mean?' : k === 'redx' ? 'What does this signal above a lane mean?' : k === 'smv' ? 'What does this symbol on a vehicle mean?' : 'What does this sign mean?', pic: k, right: m, wrong: w, why: tip };
  BANK['v:' + k] = { id: 'v:' + k, part: 'signs', topic: cat, q: `Which one means “${m}”?`, key: k, right: k, pics: true, why: tip };
});
RULES.forEach(([t, q, right, wrong, why]) => { const id = 'r:' + hash(q); BANK[id] = { id, part: 'rules', topic: t, q, right, wrong, why }; });
OFFICIAL.forEach(([q, opts, n, why]) => { const id = 'r:off' + hash(q); BANK[id] = { id, part: 'rules', topic: 'off', q, right: opts[n], opts, wrong: opts.filter((_, i) => i !== n), why, credit: 'Official sample question. © King’s Printer for Ontario, 2016' }; });
const ALL = Object.values(BANK), signQs = ALL.filter(q => q.id[0] === 's'), ruleQs = ALL.filter(q => q.part === 'rules');
/* signs too alike in meaning to appear together as answers */
const ALIKE = [['twoway', 'divend'], ['sharp', 'checker', 'chevron', 'slight', 'curve40', 'winding'], ['nopark', 'nostop'], ['max50', 'ahead50'], ['constr', 'cz', 'laneclosed', 'survey'], ['narrow', 'nbridge'], ['snowok', 'snowx'], ['railahead', 'rail', 'train'], ['stop', 'busstop'], ['max50', 'ahead50', 'schoolmax'], ['curve40', 'ramp'], ['school', 'schoolx', 'pedahead'], ['leftlane', 'straightright', 'rightonly'], ['noleft', 'noleftam'], ['revcurve', 'winding', 'slight', 'curve40', 'sharp'], ['km1', 'constr', 'cz'], ['bikeroute', 'truckroute', 'dgroute'], ['divend', 'deadend'], ['flgrn', 'pedwalk'], ['mbroken', 'passok'], ['detour', 'arrow'], ['flamb', 'yellow'], ['noright', 'norred'], ['cross', 'side'], ['noentry', 'nostraight'], ['narrow', 'laneends'], ['pedahead', 'school'], ['flgrn', 'larrow'], ['laneends', 'merge']];
const alike = (a, b) => ALIKE.some(g => g.includes(a) && g.includes(b));
const siblings = k => { const out = []; for (const s of shuffle(SIGNS.filter(s => s[1] === byKey[k][1] && s[0] !== k && !alike(k, s[0])))) if (out.length < 3) out.push(s[0]); if (out.length < 3) for (const s of shuffle(SIGNS.filter(s => s[1] === 'warn' && !out.includes(s[0]) && s[0] !== k && !alike(k, s[0])))) if (out.length < 3) out.push(s[0]); return out; };
const makeItem = id => {
  const q = BANK[id]; let wrong;
  if (q.opts) return { id, opts: [...q.opts], pick: null };   /* official samples keep their own order */
  if (q.pics) wrong = siblings(q.key);
  else if (q.part === 'signs') wrong = [...siblings(q.pic).slice(0, 2).map(k => byKey[k][2]), shuffle(q.wrong)[0]];
  else wrong = q.wrong;
  return { id, opts: shuffle([q.right, ...wrong]), pick: null };
};

/* ---------- saved progress ---------- */
let S = { t: 0, q: {}, hist: [], chk: {}, run: null };
let cloud = null, cloudTimer;
const valid = d => d && typeof d === 'object' && d.q && Array.isArray(d.hist);
const save = () => {
  S.t = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { }
  if (cloud) { clearTimeout(cloudTimer); cloudTimer = setTimeout(() => { const { run, ...rest } = S; cloud.set(JSON.parse(JSON.stringify(rest))).catch(() => { }); }, 1500); }
};
const missed = () => Object.keys(S.q).filter(id => BANK[id] && S.q[id].m);
const record = (id, ok) => {
  const r = S.q[id] || (S.q[id] = { n: 0, ok: 0, m: 0, last: 0 });
  r.n++; r.last = ok ? 1 : 0; if (ok) { r.ok++; if (r.m) r.m--; } else r.m = 2;   /* two right answers clear a missed question */
};
const known = qs => qs.filter(q => S.q[q.id]?.last).length;
const wrongNow = qs => qs.filter(q => S.q[q.id] && !S.q[q.id].last).length;
const bar = qs => `<div class="bar"><i style="width:${100 * known(qs) / qs.length}%"></i><i class="w" style="width:${100 * wrongNow(qs) / qs.length}%"></i></div>`;

/* ---------- starting a session ---------- */
const order = qs => shuffle(qs).sort((a, b) => (S.q[a.id]?.last ?? -1) - (S.q[b.id]?.last ?? -1));
const start = (kind, title, ids) => { S.run = { kind, title, i: 0, items: ids.map(makeItem), done: false }; save(); go('test'); };
const startMock = () => {
  /* Every sign question shows a sign and asks its meaning. Questions from the last few mock tests come last, so each test feels new. */
  const used = new Set(S.recent || []), fresh = l => shuffle(l).sort((a, b) => used.has(a.id) - used.has(b.id));
  const pick = fresh(signQs).slice(0, 20).map(q => q.id);
  const rules = shuffle(TOPICS).map(t => fresh(ruleQs.filter(q => q.topic === t[0])));
  const r = []; for (let n = 0; r.length < 20; n++) for (const g of rules) if (g[n] && r.length < 20) r.push(g[n].id);
  S.recent = [...pick, ...r, ...(S.recent || [])].slice(0, 120);
  start('mock', 'Mock G1 test', [...shuffle(pick), ...shuffle(r)]);
};
const startTopic = t => {
  if (t === 'quick') return start('practice', 'Quick 10', shuffle([...order(signQs).slice(0, 5), ...order(ruleQs).slice(0, 5)]).map(q => q.id));
  if (t === 'missed') return start('practice', 'Missed questions', shuffle(missed()).slice(0, 30));
  if (t === 'allsigns') return start('practice', 'All signs', order(signQs).map(q => q.id));
  if (t === 'find') return start('practice', 'Find the sign', shuffle(SIGNS).slice(0, 20).map(s => 'v:' + s[0]));
  const topic = TOPICS.find(x => x[0] === t);
  if (topic) return start('practice', topic[1], order(ruleQs.filter(q => q.topic === t)).map(q => q.id));
  start('practice', SIGN_CATS[t], order(signQs.filter(q => q.topic === t)).map(q => q.id));
};

/* ---------- pages ---------- */
const scene = `<svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop style="stop-color:var(--s1)"/><stop offset=".75" style="stop-color:var(--s2)"/></linearGradient></defs><rect width="1200" height="600" fill="url(#sky)"/>
<path d="M0 420Q150 340 330 395T680 370 980 385 1200 350V600H0Z" fill="var(--h1)"/>
<path d="M0 455Q25 425 55 440 75 405 110 428 135 400 165 430 200 410 225 440 260 415 290 445 330 425 360 455 400 435 425 462L520 478H690L775 460Q800 430 830 450 850 415 885 440 915 405 945 435 975 410 1000 438 1035 412 1062 442 1095 415 1125 440 1160 415 1200 432V600H0Z" fill="var(--h2)"/>
<path d="M0 485Q30 450 62 475 90 445 125 475 155 455 185 484 220 465 250 492L430 505H770L960 490Q985 460 1015 480 1045 450 1080 478 1110 452 1145 478 1170 460 1200 474V600H0Z" fill="var(--h3)"/>
<path d="M0 512Q300 488 600 490T1200 505V600H0Z" fill="var(--grass)"/><path d="M570 488H630L960 600H240Z" fill="var(--road)"/>
<path d="M573 489 262 600H280L577 489ZM627 489 938 600H920L623 489Z" fill="#fff"/><path d="M598 492H602L603 503H597ZM596 511H604L606 530H594ZM592 544H608L612 574H588ZM586 588H614L616 600H584Z" fill="#ffd100"/></svg>`;

const home = () => {
  const r = S.run && !S.run.done ? S.run : null, m = missed().length, h = S.hist.slice(-5).reverse();
  const inApp = self === top && /^http/.test(location.protocol) && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone;
  view.innerHTML = `<section class="hero">${scene}<div class="in"><div class="gantry"><div class="board"><div>
<h1 tabindex="-1">G1 knowledge test</h1><p>20 sign questions and 20 rule questions. You need 16 right in each part to pass.</p>
<button class="exit" id="mock">Start a mock test<svg viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="4"><path d="M4 20 19 5M8 5h11v11"/></svg></button>
<div class="alt">${r ? `<button id="resume">Resume ${r.title}, question ${r.i + 1}</button>` : ''}<button data-t="quick">Quick 10 questions</button>${m ? `<button data-t="missed">Fix ${m} missed</button>` : ''}</div>
</div></div></div></div></section>
<section><div class="in two"><div><h2>Your progress</h2>
<div class="meter"><div><span>Road signs</span><span>${known(signQs)} of ${signQs.length} known</span></div>${bar(signQs)}</div>
<div class="meter"><div><span>Rules of the road</span><span>${known(ruleQs)} of ${ruleQs.length} known</span></div>${bar(ruleQs)}</div>
<p class="soft" style="margin-top:12px">A question counts as known when you got it right the last time you saw it.</p></div>
<div><h2>Mock tests</h2>${h.length ? `<ul class="hist">${h.map(x => `<li><b class="${x.s > 15 && x.r > 15 ? 'pass">Passed' : 'fail">Not yet'}</b><span>Signs ${x.s}/20</span><span>Rules ${x.r}/20</span></li>`).join('')}</ul>` : `<p style="margin-top:14px;max-width:48ch">Take your first mock test to see where you stand. Passing several in a row is a good sign that you are ready for the real one.</p>`}</div></div></section>
${inApp ? `<section class="panel"><div class="in"><h2>Keep it on your phone</h2><p style="margin-top:10px;max-width:62ch">On iPhone or iPad, open this page in Safari, tap Share, then Add to Home Screen. On Android or a computer, choose Install app in the browser menu. It then works without internet.</p></div></section>` : ''}`;
  $('#mock').onclick = startMock; if (r) $('#resume').onclick = () => go('test');
};

const topicBtn = (t, title, desc, qs, pic) => `<button class="topic" data-t="${t}">${sv(byKey[pic][5])}<span><b>${title}</b><small>${desc}</small>${qs ? bar(qs) : ''}</span></button>`;
const ICON = { off: 'yield', row: 'cross', lights: 'lights', turn: 'nouturn', pass: 'nopass', speed: 'max50', park: 'nopark', share: 'bikex', bus: 'rail', fwy: 'exit', bad: 'slippery', lic: 'stop', law: 'noentry' };
const practice = () => {
  const m = missed().length;
  view.innerHTML = `<section><div class="in"><h2 tabindex="-1">Practice by topic</h2><p style="margin-top:8px;max-width:62ch">You see the correct answer and the reason after each question, or tap Show answer if you are not sure. New and missed questions come first.</p>
<div class="row" style="margin-top:16px"><button class="btn" data-t="quick">Quick 10</button><button class="btn y" data-t="missed" ${m ? '' : 'disabled'}>${m ? `Missed questions (${m})` : 'No missed questions'}</button></div>
<h3 style="margin-top:32px">Rules of the road</h3><div class="list">${TOPICS.map(t => { const qs = ruleQs.filter(q => q.topic === t[0]); return topicBtn(t[0], t[1], `${qs.length} questions, ${known(qs)} known`, qs, ICON[t[0]]); }).join('')}</div>
<h3 style="margin-top:32px">Road signs</h3><div class="list">${topicBtn('allsigns', 'All signs', `${signQs.length} questions, ${known(signQs)} known`, signQs, 'yield')}${topicBtn('find', 'Find the sign', 'Read the meaning, pick the sign', null, 'round')}${Object.entries(SIGN_CATS).map(([c, n]) => { const qs = signQs.filter(q => q.topic === c); return topicBtn(c, n, `${qs.length} questions, ${known(qs)} known`, qs, qs[c === 'reg' ? 10 : c === 'warn' ? 3 : 0].pic); }).join('')}</div></div></section>`;
};

const optHTML = (q, it, i, reveal) => {
  const o = it.opts[i], ok = o === q.right, cls = reveal ? (ok ? ' ok' : it.pick === i ? ' no' : '') : it.pick === i ? ' sel' : '';
  const label = q.pics ? `Sign ${i + 1}` : '';
  return `<button class="opt${cls}" data-o="${i}" aria-pressed="${it.pick === i}" ${label ? `aria-label="${label}"` : ''} ${reveal ? 'disabled' : ''}><i>${i + 1}</i>${q.pics ? sv(byKey[o][5]) : `<span>${o}</span>`}</button>`;
};
const quiz = () => {
  const R = S.run; if (!R) return go('home'); if (R.done) return result();
  const it = R.items[R.i], q = BANK[it.id], mock = R.kind === 'mock', n = R.items.length, reveal = !mock && it.pick !== null, last = R.i === n - 1;
  const part = mock ? (R.i < 20 ? 'Part 1: signs' : 'Part 2: rules') : R.title, open = R.items.filter(x => x.pick === null).length;
  view.innerHTML = `<div class="in quiz"><div class="qtop"><button class="link" id="quit">Save and leave</button><span>${part}, ${mock ? R.i % 20 + 1 : R.i + 1} of ${mock ? 20 : n}</span></div>
${mock ? `<div class="dots">${R.items.slice(R.i < 20 ? 0 : 20, R.i < 20 ? 20 : 40).map((x, j) => { const k = j + (R.i < 20 ? 0 : 20); return `<button data-j="${k}" class="${x.pick !== null ? 'a' : ''}" ${k === R.i ? 'aria-current="true"' : ''} aria-label="Question ${j + 1}${x.pick !== null ? ', answered' : ''}"></button>`; }).join('')}</div>` : `<div class="bar"><i style="width:${100 * (R.i + (reveal ? 1 : 0)) / n}%"></i></div>`}
<h2 tabindex="-1" id="qh">${q.q}</h2>${q.credit ? `<p class="soft" style="font-size:14px;margin:-8px 0 14px">${q.credit}</p>` : ''}${q.pic ? `<div class="sign">${sv(byKey[q.pic][5])}</div>` : ''}
<div class="opts${q.pics ? ' pics' : ''}">${it.opts.map((_, i) => optHTML(q, it, i, reveal)).join('')}</div>
<div aria-live="polite">${reveal ? `<div class="why${it.pick < 0 || it.opts[it.pick] === q.right ? '' : ' no'}"><b>${it.pick < 0 ? 'Here is the answer' : it.opts[it.pick] === q.right ? 'Correct' : 'Not quite'}</b><p class="ans"><strong>Correct answer:</strong> ${q.pics ? `sign ${it.opts.indexOf(q.right) + 1}, outlined in green` : `${it.opts.indexOf(q.right) + 1}. ${q.right}`}</p><p><strong>Why:</strong> ${q.why}</p></div>` : ''}</div>
<div class="qnav">${mock ? `<button class="btn g" id="prev" ${R.i ? '' : 'disabled'}>Back</button>` : reveal ? '<span></span>' : '<button class="btn g" id="peek">Show answer</button>'}<button class="btn" id="next" ${!mock && !reveal ? 'disabled' : ''}>${last ? (mock && open ? `Finish with ${open} blank` : 'See results') : 'Next'}</button></div></div>`;
  $('#quit').onclick = () => go('home');
  $$('.opt').forEach(b => b.onclick = () => choose(+b.dataset.o));
  $$('.dots button').forEach(b => b.onclick = () => step(+b.dataset.j));
  if (mock) $('#prev').onclick = () => step(R.i - 1);
  $('#next').onclick = next; if ($('#peek')) $('#peek').onclick = () => choose(-1);   /* looking counts as missed, so the question comes back */
};
const choose = i => {
  const R = S.run, it = R.items[R.i]; if (!it || i >= it.opts.length || (R.kind !== 'mock' && it.pick !== null)) return;
  it.pick = i; if (R.kind !== 'mock') record(it.id, it.opts[i] === BANK[it.id].right);
  save(); const y = scrollY; quiz(); scrollTo(0, y);
  if (R.kind !== 'mock') { $('#next').focus({ preventScroll: true }); $('#next').scrollIntoView({ block: 'nearest' }); if ($('.why').getBoundingClientRect().bottom > innerHeight - 140) $('.qnav').scrollIntoView({ block: 'center' }); }
  else $(`[data-o="${i}"]`).focus({ preventScroll: true });
};
const step = i => { S.run.i = i; save(); quiz(); scrollTo(0, 0); $('#qh')?.focus({ preventScroll: true }); };
const next = () => {
  const R = S.run; if (R.kind !== 'mock' && R.items[R.i].pick === null) return;
  if (R.i < R.items.length - 1) return step(R.i + 1);
  R.done = true;
  if (R.kind === 'mock') { R.items.forEach(it => record(it.id, it.opts[it.pick] === BANK[it.id].right)); const sc = p => R.items.filter(it => BANK[it.id].part === p && it.opts[it.pick] === BANK[it.id].right).length; S.hist.push({ d: Date.now(), s: sc('signs'), r: sc('rules') }); S.hist = S.hist.slice(-30); }
  save(); result(); scrollTo(0, 0); $('h2', view).focus({ preventScroll: true });
};
const result = () => {
  const R = S.run, good = it => it.opts[it.pick] === BANK[it.id].right, sc = p => R.items.filter(it => (!p || BANK[it.id].part === p) && good(it)).length;
  const mock = R.kind === 'mock', s = sc('signs'), r = sc('rules'), pass = mock ? s > 15 && r > 15 : sc() / R.items.length >= .8, bad = R.items.filter(it => !good(it));
  const weak = s < 16 && r < 16 ? 'both parts' : s < 16 ? 'the signs part' : 'the rules part';
  view.innerHTML = `<section class="result${pass ? '' : ' f'}"><div class="in"><h2 tabindex="-1">${mock ? (pass ? 'You passed' : 'Not a pass yet') : `${sc()} of ${R.items.length} right`}</h2>
${mock ? `<div class="scores"><div><b>${s}/20</b>Road signs</div><div><b>${r}/20</b>Rules of the road</div></div><p style="margin-bottom:20px">${pass ? 'You reached 16 in both parts, which is the mark you need at DriveTest.' : `You need 16 in each part. Work on ${weak}, then try again.`}</p>` : `<p style="margin:12px 0 20px">${R.title}. ${bad.length ? 'Your missed questions are saved. Answer each one right twice to clear it.' : 'Nothing missed.'}</p>`}
<div class="row">${bad.length ? '<button class="btn y" data-t="missed">Practise missed questions</button>' : ''}<button class="btn g" id="again">${mock ? 'Take another mock test' : 'More practice'}</button></div></div></section>
${bad.length ? `<section><div class="in"><h2>What you missed</h2><div class="rev">${bad.map(it => { const q = BANK[it.id], k = q.pic || q.key; return `<article class="${k ? 'hs' : ''}">${k ? sv(byKey[k][5]) : ''}<div><h3>${q.q}</h3>${q.pics ? '' : `<p style="margin-top:6px"><b class="pass">Answer:</b> ${q.right}</p>${it.pick === null ? '<p class="soft">You left this blank.</p>' : it.pick < 0 ? '<p class="soft">You looked at the answer.</p>' : `<p><b class="fail">You chose:</b> ${it.opts[it.pick]}</p>`}`}<p class="soft" style="margin-top:4px">${q.why}</p></div></article>`; }).join('')}</div></div></section>` : ''}`;
  $('#again').onclick = mock ? startMock : () => go('practice');
};

let cat = 'all', find = '', hidden = false;
const signs = () => {
  view.innerHTML = `<section><div class="in"><h2 tabindex="-1">Road signs</h2><div class="tools"><input id="find" type="search" placeholder="Search, for example “merge”" aria-label="Search signs" value="${find.replace(/[<>&"]/g, '')}"><button class="btn g" id="hide" aria-pressed="${hidden}">${hidden ? 'Show meanings' : 'Hide meanings'}</button><button class="btn" data-t="allsigns">Quiz me</button></div>
<div class="chips">${[['all', 'All'], ...Object.entries(SIGN_CATS)].map(([c, n]) => `<button data-c="${c}" aria-pressed="${c === cat}">${n}</button>`).join('')}</div><div id="grid" aria-live="polite"></div></div></section>`;
  const draw = () => {
    const f = find.trim().toLowerCase(), l = SIGNS.filter(s => (cat === 'all' || s[1] === cat) && (!f || (s[2] + s[4] + SIGN_CATS[s[1]]).toLowerCase().includes(f)));
    $('#grid').innerHTML = l.length ? `<div class="signs${hidden ? ' hide' : ''}">${l.map(s => hidden ? `<button class="sc" aria-label="Reveal meaning">${sv(s[5])}<span>${s[2]}</span></button>` : `<div class="sc">${sv(s[5])}<span>${s[2]}</span></div>`).join('')}</div>` : '<p style="padding:30px 0">No sign matches that search. Try a shorter word.</p>';
    $$('button.sc').forEach(b => b.onclick = () => { b.classList.toggle('on'); b.setAttribute('aria-label', b.classList.contains('on') ? b.textContent : 'Reveal meaning'); });
  };
  $('#find').oninput = e => { find = e.target.value; draw(); };
  $('#hide').onclick = () => { hidden = !hidden; signs(); $('#hide').focus(); };
  $$('[data-c]').forEach(b => b.onclick = () => { cat = b.dataset.c; $$('[data-c]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  draw();
};

const NUMS = [
  ['Parking', [['3 m', 'from a fire hydrant'], ['6 m', 'from a public entrance to a hotel, theatre or public hall'], ['9 m', 'from an intersection'], ['15 m', 'from an intersection with traffic lights'], ['15 m', 'from the nearest rail of a railway crossing'], ['100 m', 'from a bridge'], ['125 m', 'clear view needed both ways']]],
  ['Stopping and passing', [['20 m', 'behind a stopped school bus with red lights flashing'], ['5 m', 'from the nearest rail or gate when a train is coming'], ['2 m', 'behind the rear doors of a stopped streetcar'], ['1 m', 'space when passing a cyclist'], ['30 m', 'no passing before a pedestrian crossover, bridge or tunnel'], ['150 m', 'behind a fire vehicle answering an alarm'], ['150 m', 'clear view both ways for a U-turn']]],
  ['Speed, distance and lights', [['50 km/h', 'limit in cities and towns if not posted'], ['80 km/h', 'limit elsewhere if not posted'], ['2 seconds', 'smallest following gap in good conditions'], ['150 m', 'switch to low beams for oncoming traffic'], ['60 m', 'low beams when following'], ['30 minutes', 'headlights on before sunset and until after sunrise']]],
  ['Demerit points', [['7', 'leaving a collision scene, or failing to stop for police'], ['6', 'careless driving, racing, 50 km/h or more over, or passing a stopped school bus'], ['4', 'following too closely, or 30 to 49 km/h over'], ['3', 'running a stop sign or red light, failing to yield, or 16 to 29 km/h over'], ['2', 'no seat belt, no signal, or an improper turn'], ['9+', 'suspends a G1 or G2 licence for 60 days'], ['15+', 'suspends a full G licence for 30 days']]],
];
const ROAD = [['Before you start', 'Signals, brake lights, tires, horn and windshield all work; seat and mirrors are set'], ['Moving off', 'Signal, mirror and shoulder check before leaving the curb'], ['Stops', 'Full stop behind the line, every time, with no rolling'], ['Right turns', 'Shoulder check for cyclists, then right lane to right lane'], ['Left turns', 'Wheels straight while waiting, then turn into the lane right of centre'], ['Lane changes', 'Mirror, signal, shoulder check, then move without slowing'], ['One-way streets', 'Left turns start and end in the left curb lane'], ['Parallel parking', 'Finish within about 30 cm of the curb, wheels straight'], ['Roadside stop', 'Hazard lights on, parking brake set, park selected'], ['Hill parking', 'Wheels turned the correct way for uphill, downhill, curb or no curb'], ['Three-point turn', 'Signal, look all around, finish in three moves'], ['Residential driving', 'Watch for school zones, children, parked cars and hidden stop signs'], ['Speed', 'Steady and close to the limit, slower in school zones'], ['Freeway driving (G test)', 'Match speed on the ramp, merge, keep right, exit without slowing early']];
const guide = () => {
  view.innerHTML = `<section><div class="in"><h2 tabindex="-1">Numbers to remember</h2><div class="nums">${NUMS.map(([t, l]) => `<div><h3>${t}</h3><dl>${l.map(([n, d]) => `<div><dt>${n}</dt><dd>${d}</dd></div>`).join('')}</dl></div>`).join('')}</div></div></section>
<section class="panel"><div class="in"><h2>From G1 to full G</h2><ol class="steps">
<li><strong>G1</strong><p>Age 16 or over. Pass the vision and knowledge tests. Drive with an experienced driver, zero alcohol, not from midnight to 5 a.m., and not on 400-series highways.</p></li>
<li><strong>G2</strong><p>After 12 months, or 8 with an approved course, pass the first road test. You can then drive alone, still with zero alcohol and with night passenger limits if you are 19 or under.</p></li>
<li><strong>G</strong><p>After at least 12 more months, pass the second road test, which includes freeway driving. Finish the whole process within five years.</p></li></ol></div></section>
<section><div class="in two"><div><h2>On test day</h2><ul class="plain"><li>No appointment is needed for the G1 test at a DriveTest centre. Arrive at least one hour before it closes.</li><li>Bring original identification, and your glasses or contact lenses for the vision test.</li><li>The G1 package was listed at $159.75. It covers the knowledge test, one G2 road test and a five-year licence. <a href="https://drivetest.ca/fees/">Check current fees</a>.</li><li>The questions are multiple choice, on paper or on a computer. You need 80% to pass. The ministry does not publish the number of questions; 20 on signs and 20 on rules, with 16 right in each, is what driving schools and practice sites commonly report, so the mock test uses that.</li><li>The test is not timed, and usually takes 20 to 30 minutes.</li><li>It is offered in 32 languages, so ask if you would rather not write in English.</li><li>If you fail one part, you only retake that part within a year, for a fee.</li></ul></div>
<div><h2>Where sources disagree</h2><ul class="plain"><li><b>Reporting a collision:</b> since January 2025 you must report damage of more than $5,000, or any injury. The online handbook still said $2,000 when this was written, so you may see either number.</li><li><b>Roadside alcohol suspensions:</b> they became longer in January 2026, and some ontario.ca pages still showed the old lengths. This app does not test you on them.</li></ul></div></div></section>
<section class="panel"><div class="in"><h2>Road test checklist</h2><p style="margin-top:8px;max-width:62ch">For your G2 or G test. Tick each skill once you can do it every time without help. Some centres test fewer of these.</p><div class="chk">${ROAD.map(([t, d], i) => `<label><input type="checkbox" id="chk${i}" ${S.chk[t] ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</div></div></section>
<section><div class="in"><h2>Read the source</h2><p style="margin-top:8px;max-width:62ch">The real test is based on the official handbook, so read it at least once. The ministry also publishes <a href="${HB}test-yourself-sample-knowledge-test-questions">eight sample questions</a> that show how it words them. They are in this app word for word, under Practice.</p><div class="row" style="margin-top:16px;gap:8px 22px">${[...TOPICS.filter(t => t[0] !== 'speed' && t[0] !== 'off' && t[0] !== 'law').map(t => [t[1], t[3]]), ['Signs', HB + 'signs'], ['Demerit points', 'https://www.ontario.ca/page/understanding-demerit-points']].map(([n, u]) => `<a href="${u}" style="padding:8px 0">${n}</a>`).join('')}</div>
<p style="margin-top:28px"><button class="btn g" id="reset">Erase my progress</button></p></div></section>`;
  ROAD.forEach(([t], i) => $('#chk' + i).onchange = e => { S.chk[t] = e.target.checked; save(); });
  $('#reset').onclick = e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to erase everything'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Erase my progress'; } }, 4000); return; } S = { t: 0, q: {}, hist: [], chk: {}, run: null }; save(); guide(); $('#reset').textContent = 'Progress erased'; };
};

/* ---------- routing ---------- */
const PAGES = { home, practice, signs, guide, test: quiz };
const show = focus => {
  const p = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'home'; PAGES[p]();
  $$('nav a').forEach(a => a.hash === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0); if (focus) $('h1,h2', view)?.focus({ preventScroll: true });
};
const go = p => { if (location.hash === '#' + p) show(true); else location.hash = p; };
addEventListener('hashchange', () => show(true));
view.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b && !b.disabled) startTopic(b.dataset.t); });
addEventListener('keydown', e => {
  if (location.hash !== '#test' || !S.run || S.run.done || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[1-4]$/.test(e.key)) choose(+e.key - 1);
  else if (e.key === 'ArrowRight') next();
  else if (e.key === 'ArrowLeft' && S.run.kind === 'mock' && S.run.i) step(S.run.i - 1);
});

/* ---------- start ---------- */
const sane = d => { if (!valid(d)) return null; d.chk ||= {}; if (d.run && !(d.run.items || []).every(it => BANK[it.id] && it.opts.includes(BANK[it.id].right))) d.run = null; return d; };
const boot = d => {
  let l = null; try { l = JSON.parse(localStorage.getItem(KEY)); } catch { }
  S = [sane(d), sane(l)].filter(Boolean).sort((a, b) => b.t - a.t)[0] || S; show();
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => JSON.parse(JSON.stringify(S)));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);

/* On claude.ai, progress is also kept in the viewer's own private record, so it follows them between devices. */
(async () => {
  if (!window.claude?.use) return;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return;
  const doc = db.doc(`data/users/${id}/progress`), snap = await doc.get();
  if (snap.metadata?.fromCache) return;
  const d = snap.exists ? sane(JSON.parse(JSON.stringify(snap.data()))) : null;
  cloud = doc;
  if (d && d.t > S.t) { const run = S.run; S = { ...d, run }; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } if (location.hash !== '#test') show(); }
  else if (S.t) save();
})().catch(() => { });

if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]') && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
}
