/* ═════════ Sunil OS v7 · screens ═════════
   Three screens, one Log button. Every fact has one home:
   Today = countdown, the day, dates, habits · Exam = scores, mocks, mistakes · Path = route, goals, routine, tasks, notes */

const TICK = '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14.500c2.200 1.600 3.800 3.600 5.200 6C12 13.500 16 8 23 3.500"/></svg>';
const dm = d => fmtD(d, {day: 'numeric', month: 'short'});
const dmy = d => fmtD(d, {day: 'numeric', month: 'short', year: 'numeric'});
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const clean = s => String(s || '').replace(/^[^\p{L}\p{N}“"(]+/u, '').trim();

/* a plan block as a short title plus a quiet second line */
function nice(b){
  let s = clean(b), how = '';
  const p = s.match(/^(.*\S)\s*\(([^()]*→[^()]*)\)$/); if (p) { s = p[1]; how = p[2]; }
  const m = s.match(/^Learn\s+([A-Z]{3}-\d+)\s+([^:]+):\s*(.+)$/);
  if (m) return {t: 'Learn: ' + m[3], s: m[1] + ' ' + m[2]};
  return {t: s.replace(/^MOCK\b/, 'Mock'), s: how};
}

/* ───────── which exam am I working on? ───────── */
const isSat = c => /^sat\b/i.test(c.Status);
const cpaRows = () => [...D.CPA].sort((a, b) => num(a.Order) - num(b.Order));
const waiting = () => cpaRows().filter(isSat);
function nextExam(){          // a section that is passed or already sat never blocks the next one
  const t = today(), open = cpaRows().filter(c => c.Status !== 'Passed' && !isSat(c));
  return open.find(c=>c.Section==="AUD" && c.Status==="Studying" && june8()) || open.filter(c => c.TargetDate && c.TargetDate >= t).sort((a, b) => a.TargetDate.localeCompare(b.TargetDate))[0] || open.find(c => c.Status === 'Studying') || open[0];
}
const secOf = () => (nextExam() || waiting()[0] || D.CPA[0] || {Section: 'AUD'}).Section;
function startOf(nx){         // first planned day of this exam, after the last exam that was sat
  if (!nx) return today();
  const lastSat = cpaRows().filter(c => c.ID !== nx.ID && c.TargetDate && (isSat(c) || c.Status === 'Passed' || /^Failed/.test(c.Status))).map(c => c.TargetDate).sort().pop() || '';
  const re = new RegExp('\\b' + nx.Section + '\\b');
  return D.Plan.filter(p => p.Date > lastSat && re.test(p.Block)).map(p => p.Date).sort()[0] || today();
}
const scoreDate = sec => { const m = D.Milestones.find(x => new RegExp('\\b' + sec + '\\b.*score', 'i').test(x.Title)); return m ? m.Date : ''; };
const chName = c => { const n = String(c.Name).split(/,| & /)[0]; return n.length > 18 ? n.split(' ')[0] : n; };

/* ───────── readiness: core chapters only, so one honest number ───────── */
const withHelp = m => !/\[closed book\]/i.test(m.Notes || '') && /\[with help\]|\bwith\b[^.]*\bhelp\b/i.test(m.Notes || '');
const isFull = m => m.Type === 'Mocktest' || m.Type === 'Practice Exam';
function readiness(sec){
  const s = S(), tM = num(s.TargetMCQAcc) || 75, tS = num(s.TargetSIMAcc) || 70;
  const rows = D.Chapters.filter(c => c.Section === sec).sort((a, b) => a.Code.localeCompare(b.Code, undefined, {numeric: true}))
    .map(c => ({...c, review: /review/i.test(c.Name), ma: num(c.MCQAttempted) ? num(c.MCQCorrect) / num(c.MCQAttempted) * 100 : null, sa: num(c.SIMAttempted) ? num(c.SIMAcc) : null}));
  const core = rows.filter(r => !r.review), sum = f => core.reduce((a, c) => a + num(c[f]), 0);
  const mAtt = sum('MCQAttempted'), sAtt = sum('SIMAttempted');
  const mAcc = mAtt ? sum('MCQCorrect') / mAtt * 100 : null, sAcc = sAtt ? core.reduce((a, c) => a + num(c.SIMAcc) * num(c.SIMAttempted), 0) / sAtt : null;
  const score = mAcc == null && sAcc == null ? null : mAcc != null && sAcc != null ? (mAcc + sAcc) / 2 : (mAcc ?? sAcc);
  const weak = core.filter(r => r.ma != null || r.sa != null).sort((a, b) => ((a.ma ?? tM) - tM + (a.sa ?? tS) - tS) - ((b.ma ?? tM) - tM + (b.sa ?? tS) - tS))[0];
  return {sec, tM, tS, rows, core, mAcc, sAcc, score, target: (tM + tS) / 2, flagged: sum('MCQFlagged'), weak, mocks: D.Mocks.filter(m => m.Section === sec).sort((a, b) => a.Date.localeCompare(b.Date))};
}
const windowOf = code => { const ds = D.Plan.filter(p => new RegExp('Learn\\s+' + code + '\\b').test(p.Block)).map(p => p.Date).sort(); return ds.length ? [ds[0], ds[ds.length - 1]] : null; };

/* ───────── shell ───────── */
const TABS = [['today', 'Today'], ['exam', 'Exam'], ['insights','Insights'],['path','Path'],['money','Money'],['assistant','Assistant']];
if (!TABS.some(x => x[0] === TAB)) TAB = 'today';
function render(){
  if (!D) return;
  const btn = TABS.map(([k, l]) => '<button class="' + (TAB === k ? 'on' : '') + '" data-act="tab" data-t="' + k + '"' + (TAB === k ? ' aria-current="page"' : '') + '>' + l + '</button>').join('');
  document.getElementById('tabs').innerHTML = btn;
  document.getElementById('bot').innerHTML = btn + '<button class="lg" data-act="log">Log</button>';
  const late = BK && (BK.backupError || (BK.hoursSince != null && BK.hoursSince > 36) || !BK.lastBackup);
  const bw = late ? '<div class="card row between"><div class="grow"><b>Daily backup needs attention</b><div class="small muted">' + (BK.backupError ? 'Google Drive permission is missing.' : BK.lastBackup ? 'Last backup was ' + BK.hoursSince + ' hours ago.' : 'No backup has been made yet.') + ' Your data is safe in your Google Sheet.</div></div><button class="btn sm" data-act="backupFix">Back up now</button></div>' : '';
  const y = window.scrollY, same = render._tab === TAB;
  document.getElementById('main').innerHTML = '<div class="page">' + bw + ({today: vToday, exam: vExam, path: vPath, insights:insights8,money:money8,assistant:ask8})[TAB]() + '</div>';
  window.scrollTo(0, same ? y : 0); render._tab = TAB;
}

/* ═════════ TODAY ═════════ */
function vToday(){
  const date = DATE || today();
  return scoreCard() + home8(date) + '<div class="split"><section class="card wide" aria-labelledby="dayh">' + dayCard(date) + '</section>' + target8() + '</div>' + habitsRow(date) + (june8()&&!exact8()?'<details class="vbox"><summary>Original study timeline · before June revision</summary>'+roadCard(date)+'</details>':'');
}
function scoreCard(){          // on score day the app asks one question and moves the plan on
  const w = waiting().find(c => { const d = scoreDate(c.Section); return d && d <= today(); });
  return w ? '<section class="card row between"><div class="grow"><h2 class="h">Your ' + esc(w.Section) + ' score is due. Did you pass?</h2><div class="muted">Pass archives ' + esc(w.Section) + '. Fail brings its chapters back as a retake.</div></div><div class="row"><button class="btn" data-act="scoreIn" data-id="' + w.ID + '" data-v="Passed">Passed</button><button class="btn ghost" data-act="scoreIn" data-id="' + w.ID + '" data-v="Failed – Retake">Failed</button></div></section>' : '';
}
function roadCard(viewing){
  const t = today(), nx = nextExam();
  if (!nx) return waiting().length ? '<section class="hero"><div><h1>All exams sat</h1><p class="sub">Waiting for your last score.</p></div></section>' : '<section class="hero"><div><h1>All four sections passed</h1><p class="sub">Next stop: the licence.</p></div></section>';
  const sec = esc(nx.Section);
  if (!nx.TargetDate) return '<section class="hero"><div><h1>Set your ' + sec + ' date</h1><p class="sub">Once the exam has a date, the countdown and the road appear here.</p></div><button class="btn" data-act="editSection" data-id="' + nx.ID + '">Set exam date</button></section>';
  const dl = daysBetween(t, nx.TargetDate), from = startOf(nx) < t ? startOf(nx) : t;
  const by = {}; D.Plan.forEach(p => { if (p.Date >= from && p.Date <= nx.TargetDate) (by[p.Date] = by[p.Date] || []).push(p); });
  const live = d => (by[d] || []).filter(p => p.Done !== 'Skip'), soFar = Object.keys(by).filter(d => d <= t).flatMap(live), ticked = soFar.filter(p => p.Done === 'Yes').length;
  const chap = {}; D.Chapters.forEach(c => chap[c.Code] = c);
  const n = Math.max(1, daysBetween(from, nx.TargetDate) + 1), days = [], ph = [];
  for (let i = 0; i < n; i++) {
    const d = addDays(from, i), bs = live(d).map(p => { const x = parseT(p.Time); return {m: x.e != null ? x.e - x.s : 30, ok: p.Done === 'Yes', b: p.Block}; });
    const mins = bs.reduce((a, b) => a + b.m, 0), ok = bs.reduce((a, b) => a + (b.ok ? b.m : 0), 0), pct = mins ? Math.round(ok / mins * 100) : 0;
    const mock = (bs.map(b => b.b.match(/\bmock\s*(\d)\b(?!.*review)/i)).find(Boolean) || [])[1];
    const learn = (bs.map(b => b.b.match(/Learn\s+([A-Z]{3}-\d+)/)).find(Boolean) || [])[1], all = bs.map(b => b.b).join(' ');
    const lab = learn && !/Re-learn/.test(all) ? learn.split('-')[1] + ' ' + (chap[learn] ? chName(chap[learn]) : '') : /Re-learn/.test(all) ? 'Weak areas' : /released|traps/i.test(all) ? 'Final questions' : null;
    const prev = ph[ph.length - 1]; if (lab && (!prev || prev.lab !== lab)) ph.push({lab, n: 1, on: false}); else if (prev) prev.n++; else ph.push({lab: '', n: 1});
    if (d === t) ph[ph.length - 1].on = true;
    days.push({d, mins, pct, tag: d === nx.TargetDate ? 'Exam' : d === t ? 'Today' : mock ? 'Mock ' + mock : '', mock});
  }
  const mx = Math.max(60, ...days.map(x => x.mins)), wk = ph.find(p => p.on);
  const bar = x => {
    const past = x.d < t, isT = x.d === t, base = x.d === nx.TargetDate ? 'var(--acc)' : x.mock ? 'var(--text)' : past || isT ? 'var(--card)' : 'var(--plan)';
    const bg = x.pct ? 'linear-gradient(to top,var(--acc) ' + x.pct + '%,' + base + ' ' + x.pct + '%)' : base;
    return '<div data-act="day" data-d="' + x.d + '" title="' + fmtD(x.d) + ': ' + (x.mins ? dur(x.mins) + ' planned, ' + x.pct + '% ticked' : 'nothing planned') + '">' + (x.tag ? '<span class="g"' + (isT ? ' style="color:var(--acc)"' : '') + '>' + x.tag + '</span><span class="st"></span>' : '') +
      '<div class="b" style="height:' + Math.max(x.mins ? 6 : 2, Math.round(x.mins / mx * 70)) + '%;background:' + bg + ';border:' + (isT ? '2px solid var(--acc)' : past && x.pct < 100 && x.mins ? '1.5px solid ' + (x.pct ? 'var(--acc)' : 'var(--late)') : '0') + '"></div></div>'; };
  const head = dl > 0 ? plural(dl, 'day') + ' to ' + sec : dl === 0 ? sec + ' is today' : 'Did you sit ' + sec + '?';
  return '<section style="display:flex;flex-direction:column;gap:24px"><div class="hero"><div><h1>' + head + '</h1><p class="sub">' + fmtD(nx.TargetDate, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}) + (wk && wk.lab ? '. Now: ' + esc(/^\d/.test(wk.lab) && chap[nx.Section + '-' + wk.lab.split(' ')[0]] ? nx.Section + '-' + wk.lab.split(' ')[0] + ' ' + chap[nx.Section + '-' + wk.lab.split(' ')[0]].Name : wk.lab) : '') + '</p></div>' +
    (dl < 0 ? '<div class="row"><button class="btn" data-act="satIt" data-id="' + nx.ID + '">I sat it</button><button class="btn ghost" data-act="editSection" data-id="' + nx.ID + '">Change the date</button></div>'
      : '<div class="pace"><b class="' + (soFar.length && ticked / soFar.length < .5 ? 'bad' : 'good') + '">' + ticked + ' of ' + plural(soFar.length, 'block') + ' ticked</b><span>since ' + sec + ' started on ' + dm(from) + '</span></div>') + '</div>' +
    (Object.keys(by).length ? '<div><div class="trail" role="img" aria-label="Planned study time for each day until the exam. ' + ticked + ' of ' + soFar.length + ' blocks ticked so far.">' + days.map(bar).join('') + '</div><div class="phases" aria-hidden="true">' + ph.map(p => '<div class="' + (p.on ? 'on' : '') + '" style="flex:' + p.n + ' 1 0">' + esc(p.lab) + '</div>').join('') + '</div><p class="key">Bar height is planned time. Green is what you ticked. Tap a day to open it.</p></div>'
      : '<p class="empty">No ' + sec + ' blocks are planned yet. Add them below and the road fills in.</p>') + '</section>';
}
function dayCard(date){
  const t = today(), bs = blocks(date), done = bs.filter(b => b.Done === 'Yes').length, liveN = bs.filter(b => b.Done !== 'Skip').length;
  const cur = date === t && (bs.find(b => bstatus(b, t) === 'now') || bs.find(b => bstatus(b, t) === 'up')), back = catchList();
  const row = b => {
    const st = bstatus(b, date), x = nice(b.Block), hot = cur && cur.ID === b.ID;
    const note = st === 'done' ? 'Done' : st === 'skip' ? 'Moved or skipped' : st === 'missed' ? '<i>Not ticked yet</i>' : st === 'now' ? 'Now, until ' + hm(b.end) : hot ? 'Next, ' + dur(b.min || 30) : b.min ? dur(b.min) : '';
    return '<div class="blk ' + (st === 'missed' ? 'late' : st) + '"><button class="ck" data-act="toggle" data-id="' + b.ID + '" aria-pressed="' + (st === 'done') + '" aria-label="' + (st === 'done' ? 'Untick ' : 'Tick ') + esc(x.t) + '">' + TICK + '</button><div class="when">' + hm(b.s) + '</div>' +
      '<button class="what" data-act="editBlock" data-id="' + b.ID + '"><b>' + esc(x.t) + '</b><span>' + [note, esc(x.s)].filter(Boolean).join(' · ') + '</span></button>' +
      (hot ? '<button class="btn" data-act="openFocus" data-id="' + b.ID + '">' + (F.run ? 'Focus is running' : F.left < F.total ? 'Resume focus' : 'Start focus') + '</button>' : st === 'missed' ? '<button class="btn ghost sm" data-act="move" data-id="' + b.ID + '">Move to ' + fmtD(slotFor(b).date, {weekday: 'long'}) + '</button>' : '') + '</div>'; };
  return '<div class="head"><h2 class="h" id="dayh">' + fmtD(date, {weekday: 'long', day: 'numeric', month: 'long'}) + '</h2><div class="row"><span class="small muted">' + (bs.length ? done + ' of ' + liveN + ' done' : '') + '</span><span class="dnav"><button data-act="day" data-d="' + addDays(date, -1) + '" aria-label="Day before">‹</button><input type="date" value="' + date + '" data-chg="pickDay" aria-label="Pick a day"><button data-act="day" data-d="' + addDays(date, 1) + '" aria-label="Day after">›</button></span></div></div>' +
    (bs.length ? bs.map(row).join('') : '<p class="empty">Nothing planned for this day.</p>') +
    '<div class="row between" style="padding-top:12px"><div class="row"><button class="btn ghost sm" data-act="addBlock">Add a block</button>' + (!bs.length ? '<button class="btn ghost sm" data-act="tpl" data-k="work">Use my workday routine</button><button class="btn ghost sm" data-act="tpl" data-k="off">Use my day-off routine</button>' : '') + (date !== t ? '<button class="btn sm" data-act="day" data-d="' + t + '">Back to today</button>' : '') + '</div>' +
    (back.length ? '<button class="link" data-act="catchup">Catch up ' + plural(back.length, 'earlier block') + '</button>' : '') + '</div>';
}
function catchList(){ const t = today(), from = startOf(nextExam()); return D.Plan.filter(p => p.Date >= from && p.Date < t && p.Done !== 'Yes' && p.Done !== 'Skip').sort((a, b) => (a.Date + a.Time).localeCompare(b.Date + b.Time)); }
function catchSheet(){
  const ls = catchList(), g = {}; ls.forEach(p => (g[p.Date] = g[p.Date] || []).push(p));
  sheet('<h3>Which of these did you do?</h3><p class="muted" style="margin:0">Tick only what you really finished. The rest stays open, or you can let it go.</p>' +
    Object.keys(g).map(d => '<div class="sec" style="margin-top:20px">' + fmtD(d, {weekday: 'long', day: 'numeric', month: 'short'}) + '</div>' + g[d].map(p => '<label class="cu"><input type="checkbox" value="' + p.ID + '"><span>' + hm(parseT(p.Time).s) + ' ' + esc(nice(p.Block).t) + '</span></label>').join('')).join('') +
    '<label class="cu" style="margin-top:20px!important"><input type="checkbox" id="cu_rest"><span>Let the unticked ones go, so I start fresh today</span></label><div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancel</button><button class="btn" id="cu_ok">Save</button></div>');
  document.getElementById('cu_ok').onclick = () => {
    const on = new Set([...document.querySelectorAll('.cu input[value]')].filter(i => i.checked && i.id !== 'cu_rest').map(i => i.value)), rest = document.getElementById('cu_rest').checked;
    ls.forEach(p => { if (on.has(p.ID)) put('Plan', {ID: p.ID, Done: 'Yes'}, true); else if (rest) put('Plan', {ID: p.ID, Done: 'Skip'}, true); });
    closeSheet(); render(); toast(on.size ? plural(on.size, 'block') + ' ticked' : rest ? 'Fresh start from today' : 'Nothing changed'); };
}
/* first free slot on Sunday, else on the next days. Keeps lunch and dinner clear. */
function slotFor(b){
  const x = parseT(b.Time), len = x.e != null ? x.e - x.s : 30, t = today(), meals = [[780, 810], [1140, 1200]];
  const free = d => { const busy_ = blocks(d).filter(p => p.Done !== 'Skip').map(p => [p.s, p.end]).concat(meals).sort((a, b) => a[0] - b[0]); let c = 420; for (const [s, e] of busy_) { if (s - c >= len) return c; c = Math.max(c, e); } return 1350 - c >= len ? c : null; };
  const dow = new Date(t + 'T00:00:00').getDay(), sun = addDays(t, dow ? 7 - dow : 7);
  for (const d of [sun, ...Array.from({length: 13}, (_, i) => addDays(t, i + 1))]) { const s = free(d); if (s != null) return {date: d, time: hm(s) + '-' + hm(s + len)}; }
  return {date: addDays(t, 1), time: b.Time};
}
const oldTask = x => { const f = startOf(nextExam()), gone = cpaRows().filter(c => isSat(c) || c.Status === 'Passed').map(c => c.Section); return x.DueDate ? x.DueDate < f && x.DueDate < today() : gone.some(s => new RegExp('\\b' + s + '-\\d').test(x.Title)); };
const openTasks = () => D.Tasks.filter(x => x.Status !== 'Done' && !oldTask(x)).sort((a, b) => (a.DueDate || '9').localeCompare(b.DueDate || '9') || (a.Priority === 'High' ? -1 : 1));
function datesCard(){
  const t = today(), ts = openTasks().filter(x => x.DueDate && !/^if /i.test(x.Title) && (x.DueDate <= t || x.Priority === 'High'));
  const due = ts.filter(x => x.DueDate <= t), items = (due.length > 3 ? due.slice(0, 5) : ts.slice(0, 3)).map(x => ({d: x.DueDate, x}));
  const ms = D.Milestones.filter(m => m.Date >= t && m.Date <= addDays(t, 14) && !items.some(i => i.d === m.Date)).map(m => ({d: m.Date, m}));
  const when = d => d < t ? 'Overdue' : d === t ? 'Today' : d === addDays(t, 1) ? 'Tomorrow' : dm(d);
  const list = items.concat(ms).sort((a, b) => a.d.localeCompare(b.d));
  return '<section class="deep side"><div class="head"><h2 class="h">Dates you cannot miss</h2></div>' + (list.length ? list.map(i => '<div class="must"><div class="d ' + (i.d <= addDays(t, 2) ? 'soon' : '') + '">' + when(i.d) + '</div><div class="x">' + esc(i.x ? i.x.Title : i.m.Title) + '</div>' + (i.x ? '<button class="ck" data-act="task" data-id="' + i.x.ID + '" aria-label="Mark done: ' + esc(i.x.Title) + '">' + TICK + '</button>' : '') + '</div>').join('') : '<p class="muted">Nothing urgent. Keep to the day plan.</p>') +
    '<button class="link" data-act="tab" data-t="path" data-scroll="tasks">All tasks</button></section>';
}
function habitsRow(date){
  const hs = D.Habits.filter(h => h.Active !== 'No').sort((a, b) => num(a.Order) - num(b.Order)), on = id => D.HabitLog.some(l => l.Date === date && l.HabitID === id), dl = D.DayLog.find(r => r.Date === date);
  return '<section class="hab"><h2 class="h3">Habits, ' + hs.filter(h => on(h.ID)).length + ' of ' + hs.length + '</h2><div class="list">' + hs.map(h => '<button class="hb ' + (on(h.ID) ? 'on' : '') + '" data-act="habit" data-id="' + h.ID + '" aria-pressed="' + on(h.ID) + '">' + esc(h.Name) + '</button>' + (h.Mini && !on(h.ID) ? '<button class="hb mini" data-act="habitMini" data-id="' + h.ID + '">Bad day: ' + esc(h.Mini) + '</button>' : '')).join('') + '</div>' +
    (date === today() ? '<button class="btn ghost" data-act="checkin">' + (dl ? 'Day closed, edit' : 'Close the day') + '</button>' : '') + '</section>';
}

/* ═════════ EXAM ═════════ */
function vExam(){
  const nx = nextExam(), sec = secOf(), R = readiness(sec), t = today(), has = R.score != null, first = R.core.find(r => { const w = windowOf(r.Code); return w && w[1] < t && r.ma == null; }) || R.core[0];
  const p = v => v == null ? '–' : Math.round(v) + '%', col = (v, g) => v == null ? '' : v >= g ? ' good' : ' bad';
  const rows = R.core.map(r => { const w = windowOf(r.Code), on = w && w[0] <= t && w[1] >= t, late = w && w[1] < t && r.ma == null;
    return '<tr class="' + (on ? 'on' : '') + '"><th scope="row">' + esc(r.Code.split('-')[1] + ' ' + r.Name) + '<span class="mw">' + (w ? dm(w[0]) + ' to ' + dm(w[1]) : '') + '</span></th><td class="w ' + (late ? 'bad' : on ? '' : 'muted') + '">' + (w ? on ? 'Now, to ' + dm(w[1]) : dm(w[0]) + ' to ' + dm(w[1]) : '–') + '</td><td class="num' + (late ? ' bad' : col(r.ma, R.tM)) + '">' + (late ? 'Not logged' : p(r.ma)) + '</td><td class="num' + (late ? ' bad' : col(r.sa, R.tS)) + '">' + (late ? 'Not logged' : p(r.sa)) + '</td><td class="num">' + (r.ma == null ? '–' : num(r.MCQFlagged)) + '</td></tr>'; }).join('');
  const parked = cpaRows().filter(c => c.ID !== (nx || {}).ID && (isSat(c) || c.Status === 'Passed' || /^Failed/.test(c.Status)));
  return stats8() + '<div class="hero"><div><h1 class="title" style="font-size:clamp(28px,3.6vw,40px)">' + (has ? esc(sec) + ' practice average is ' + Math.round(R.score) + '%, target ' + Math.round(R.target) + '%' : esc(sec) + ' readiness starts at your first score') + '</h1><p class="sub">' +
      (has ? 'MCQ ' + p(R.mAcc) + ', TBS ' + p(R.sAcc) + ', ' + R.flagged + ' flagged.' + (R.weak ? ' Study next: ' + esc(R.weak.Code + ' ' + R.weak.Name) + '.' : '') : 'Add your ' + esc(S().ReviewCourse || 'Miles') + ' numbers after each chapter. Coverage and closed-book mocks are tracked separately.') + '</p></div><button class="btn" data-act="log" data-k="Miles">' + (has || !first ? 'Update numbers' : 'Add ' + esc(first.Code) + ' numbers') + '</button></div>' +
    '<div class="split" style="align-items:flex-start"><section class="wide"><h2 class="h" style="margin-bottom:12px">Chapters</h2>' + (rows ? '<div class="tw"><table class="chap"><thead><tr><th scope="col">Chapter</th><th scope="col" class="w">Study window</th><th scope="col" class="num">MCQ, need ' + R.tM + '</th><th scope="col" class="num">TBS, need ' + R.tS + '</th><th scope="col" class="num">Flagged</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<p class="empty">No ' + esc(sec) + ' chapters in your sheet yet.</p>') + '</section>' + mockCard(sec) + '</div>' +
    '<div class="split">' + mistakesCard(sec) + (parked.length ? '<section class="half card"><h2 class="h">Other sections</h2>' + parked.map(c => { const sd = scoreDate(c.Section);
      return '<div class="item row between"><div class="grow"><b style="font-weight:600">' + esc(c.Section) + (c.Status === 'Passed' ? ' passed' + (c.Score ? ' with ' + esc(c.Score) : '') : isSat(c) ? ' is parked' + (sd ? ' until ' + fmtD(sd, {day: 'numeric', month: 'long'}) : '') : ' needs a retake') + '</b><div class="small muted">' + (isSat(c) ? 'Scores and flagged questions are kept. A fail brings them back.' : 'All its data is kept.') + '</div></div><div class="row"><button class="btn ghost sm" data-act="secData" data-s="' + esc(c.Section) + '">View data</button><button class="btn ghost sm" data-act="editSection" data-id="' + c.ID + '">Edit</button></div></div>'; }).join('') + '</section>' : '') + '</div>';
}
function mockCard(sec){
  const R = readiness(sec), t = today(), own = R.mocks.filter(isFull), src = own.length ? own : cpaRows().filter(isSat).flatMap(c => readiness(c.Section).mocks.filter(isFull));
  const last = src.slice(own.length ? -4 : -2), help = last.some(withHelp);
  const gates = june8() ? [] : D.Plan.filter(p => /\bmock\s*\d\b/i.test(p.Block) && !/review/i.test(p.Block) && p.Date >= startOf(nextExam())).sort((a, b) => a.Date.localeCompare(b.Date)).map(p => { const n = p.Block.match(/mock\s*(\d)/i)[1], src_ = p.Block + ' ' + D.Tasks.filter(x => x.DueDate === p.Date && /mock/i.test(x.Title)).map(x => x.Title).join(' '), g = (src_.match(/(\d{2})%\+/) || [])[1]; return {n, d: p.Date, g, got: own.find(m => Math.abs(daysBetween(m.Date, p.Date)) <= 2 && !withHelp(m))}; });
  return '<section class="side deep"><h2 class="h">Only <span style="white-space:nowrap">closed-book</span> mocks count</h2>' + (last.length ? '<p class="muted small" style="margin:8px 0 0">' + (own.length ? 'Your latest ' + esc(sec) + ' mocks.' : 'Your last FAR mocks'.replace('FAR', esc(last[0].Section)) + (help ? ' show why. A score with help is practice, not proof.' : '.')) + '</p><div class="mbars">' +
      last.map(m => '<div class="' + (withHelp(m) ? 'help' : '') + '"><b>' + Math.round(num(m.Score)) + '%</b><i style="height:' + Math.round(num(m.Score) * 1.25) + 'px"></i></div>').join('') + '</div><div class="mlab">' + last.map(m => '<div class="' + (withHelp(m) ? 'muted' : '') + '">' + dm(m.Date) + ', ' + (withHelp(m) ? 'with help' : 'closed book') + '</div>').join('') + '</div>' : '<p class="muted">No full mock logged yet.</p>') +
    (gates.length ? '<h3 class="h3" style="margin-top:20px">' + esc(sec) + ' gates</h3>' + gates.map(g => '<div class="gate"><span>Mock ' + g.n + ', ' + dm(g.d) + '</span><span class="' + (g.got && g.g && num(g.got.Score) < +g.g ? 'bad' : '') + '">' + (g.got ? Math.round(num(g.got.Score)) + '%' + (g.g ? ' of ' + g.g + '%' : '') : g.d < t ? 'Not logged' : g.g ? g.g + '% or more' : 'First true score') + '</span></div>').join('') : '') +
    '<button class="btn inv" style="width:100%;margin-top:16px" data-act="log" data-k="Mock">Log a mock</button></section>';
}
function mistakesCard(sec){
  const E = D.Errors.filter(e => e.Section === sec), open = E.filter(e => e.Status !== 'Fixed'), c = {}; E.forEach(e => c[e.Type] = (c[e.Type] || 0) + 1);
  const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
  return '<section class="half card"><h2 class="h">Mistakes, ' + open.length + ' open</h2><p class="muted" style="margin:8px 0 16px">' + (top ? 'Your most common mistake is ' + esc(top[0].toLowerCase()) + ', ' + Math.round(top[1] / E.length * 100) + '% of the log.' : 'After each question set, log the rule you missed in one line. The list becomes your traps sheet for the last week.') + '</p><div class="row"><button class="btn ghost" data-act="log" data-k="Mistake">Log a mistake</button><button class="btn ghost" data-act="traps">Open traps sheet</button></div></section>';
}
function sectionSheet(sec){
  const R = readiness(sec), p = v => v == null ? '–' : Math.round(v) + '%';
  sheet('<h3>' + esc(sec) + ' data</h3><p class="muted" style="margin:0 0 12px">' + (R.score != null ? 'Readiness ' + Math.round(R.score) + '%, MCQ ' + p(R.mAcc) + ', TBS ' + p(R.sAcc) : 'No numbers yet') + '</p><table><thead><tr><th scope="col">Chapter</th><th scope="col" class="num">MCQ</th><th scope="col" class="num">TBS</th><th scope="col" class="num">Flagged</th></tr></thead><tbody>' + R.rows.map(r => '<tr><td>' + esc(r.Code + ' ' + r.Name) + '</td><td class="num">' + p(r.ma) + '</td><td class="num">' + p(r.sa) + '</td><td class="num">' + num(r.MCQFlagged) + '</td></tr>').join('') + '</tbody></table>' +
    (R.mocks.length ? '<div class="sec" style="margin-top:24px">Mocks</div>' + R.mocks.map(m => '<div class="item row between"><span>' + dmy(m.Date) + ', ' + (withHelp(m) ? 'with help' : 'closed book') + '</span><b>' + esc(m.Score) + '%</b></div>').join('') : '') + '<div class="foot"><button class="btn" onclick="closeSheet()">Done</button></div>');
}

/* ═════════ PATH ═════════ */
function vPath(){
  const s = S();
  return career8() + '<h1 class="title">' + esc((s.WhyCPA || 'Your route').replace(/\.$/, '')) + '</h1>' + routeCard() + '<div class="split">' + goalsCard() + reviewCard() + '</div>' + routineCard() + '<div class="split" style="align-items:flex-start">' + tasksCard() + notesCard() + '</div>';
}
function routeCard(){
  const t = today(), nx = nextExam(), items = [];
  waiting().forEach(c => items.push({d: scoreDate(c.Section) || c.TargetDate, t: c.Section + ' score', s: 'Sat ' + dm(c.TargetDate) + ', waiting', k: 'ex wait', a: 'editSection', id: c.ID}));
  cpaRows().filter(c => !(june8() && c.Section==='AUD') && c.TargetDate && c.TargetDate >= t && !isSat(c) && c.Status !== 'Passed').forEach(c => items.push({d: c.TargetDate, t: c.Section + ' exam', s: nx && c.ID === nx.ID ? 'Studying now' : c.Status, k: 'ex' + (nx && c.ID === nx.ID ? ' cur' : ''), a: 'editSection', id: c.ID}));
  D.Milestones.filter(m => m.Date >= t && !/score/i.test(m.Title) && !items.some(i => i.d === m.Date && /exam/i.test(m.Title))).forEach(m => { const tent = /\(tentative\)/i.test(m.Title);
    items.push({d: m.Date, t: m.Title.replace(/\s*\((tentative|April)\)/i, ''), s: tent ? 'Tentative' : String(m.Note || '').split(/\.\s|—/)[0].slice(0, 60), k: /exam/i.test(m.Title) ? 'ex' : '', a: 'editMilestone', id: m.ID}); });
  items.sort((a, b) => a.d.localeCompare(b.d));
  return '<section><div class="route">' + items.slice(0, 8).map(i => '<button class="' + i.k + '" data-act="' + i.a + '" data-id="' + i.id + '"><span class="ln"><i></i><s></s></span><span class="d">' + dmy(i.d) + '</span><b>' + esc(i.t) + '</b><small>' + esc(i.s) + '</small></button>').join('') + '</div><button class="link" data-act="addMilestone">Add a date</button></section>';
}
function goalsCard(){
  const ag = D.Goals.filter(g => g.Status === 'Active'), fg = ag.filter(g => g.Funded === 'Yes').sort((a, b) => (a.TargetDate || '9').localeCompare(b.TargetDate || '9')), pk = ag.filter(g => g.Funded !== 'Yes'), ts = openTasks().filter(x => x.DueDate && !/^if /i.test(x.Title));
  const step = g => { const x = ts.find(x => x.Category === (g.Category === 'Career' ? 'Work' : 'CPA')); return g.Milestone || (x ? x.Title + ', ' + dm(x.DueDate) : ''); };
  return '<section class="card wide"><div class="head"><h2 class="h">' + (fg.length ? 'My ' + plural(fg.length, 'main goal') : 'Choose your main goals') + '</h2><button class="link" data-act="addGoal">Add a goal</button></div>' +
    fg.map((g, i) => '<button class="gl" data-act="editGoal" data-id="' + g.ID + '"><span class="n" style="margin:0;color:var(--acc)">' + (i + 1) + '</span><span class="grow" style="margin:0;color:inherit"><b>' + esc(g.Title) + '</b><span>' + (g.TargetDate ? 'By ' + dmy(g.TargetDate) + '. ' : '') + (step(g) ? 'Next: ' + esc(step(g)) : '') + '</span>' + (g.Why ? '<span class="small">' + esc(g.Why) + '</span>' : '') + '</span></button>').join('') +
    (pk.length ? '<details' + (fg.length ? '' : ' open') + '><summary>Other goals, ' + pk.length + '</summary>' + pk.map(g => '<div class="item row between"><button class="ed grow" data-act="editGoal" data-id="' + g.ID + '">' + esc(g.Title) + '</button><button class="btn ghost sm" data-act="fundGoal" data-id="' + g.ID + '">Make it a main goal</button></div>').join('') + '</details>' : '') + '</section>';
}
function reviewCard(){
  const rv = D.Reviews.find(r => r.Week === wkKey(today())), last = rv || [...D.Reviews].sort((a, b) => b.Week.localeCompare(a.Week))[0], pm = D.Premortem.filter(p => p.Status !== 'Closed').slice(-3);
  return '<section class="deep side" style="display:flex;flex-direction:column"><h2 class="h">Sunday review, 18:00</h2>' + (last && last.Change ? '<p class="muted small" style="margin:12px 0 0">Last change you chose</p><p style="margin:4px 0 0;font-size:17px;font-weight:600">' + esc(last.Change) + '</p>' : '') +
    '<ol style="margin:16px 0 20px;padding-left:20px;display:flex;flex-direction:column;gap:8px"><li>What did I finish?</li><li>What did I miss twice?</li><li>What could stop me next week?</li><li>What one thing changes?</li></ol>' +
    (pm.length ? '<div class="small muted">Plans for a bad week</div>' + pm.map(p => '<button class="ed small" style="padding:8px 0" data-act="pmEdit" data-id="' + p.ID + '">' + esc(p.Fear) + (p.IfThen ? '. ' + esc(p.IfThen) : '') + '</button>').join('') : '') +
    '<button class="btn inv" style="margin-top:auto" data-act="weekReview">' + (rv ? 'Edit this week’s review' : 'Start this week’s review') + '</button></section>';
}
/* the routine is read from the plan itself, so it is always the one I really follow */
function routines(){
  const t = today(), g = {};
  for (let i = 0; i < 28; i++) { const d = addDays(t, i), bs = blocks(d).filter(b => b.Done !== 'Skip'); if (!bs.length || bs.some(b => /mock|exam/i.test(b.Block))) continue; const k = bs.map(b => b.Time).join('|'); (g[k] = g[k] || {k, bs, ds: []}).ds.push(d); }
  return Object.values(g).sort((a, b) => b.ds.length - a.ds.length);
}
function routineCard(){
  const t = today(), rs = routines(), work = rs[0], off = rs.filter(r => r !== work && r.bs.length >= 3).sort((a, b) => b.bs.length - a.bs.length)[0];
  const lab = b => { const x = nice(b.Block).t; return /weekly review/i.test(x) ? 'Weekly review' : /^Learn/.test(x) ? 'Learn the new topic, then notes' : /blurt/i.test(x) ? 'Recall yesterday’s topic from memory' : /TBS|SIM/.test(x) && !/MCQ/.test(x) ? 'TBS, timed and closed book' : /MCQ/.test(x) ? 'MCQs' + (/TBS|SIM/.test(x) ? ' and TBS, timed' : ', review every wrong') : x.split(':')[0]; };
  const list = (h, r) => r ? '<div class="half"><h3 class="h3">' + h + '</h3>' + r.bs.map(b => '<div class="rt"><span>' + hm(b.s) + (b.e != null ? '–' + hm(b.e) : '') + '</span><span>' + esc(lab(b)) + '</span></div>').join('') + '</div>' : '';
  const days = Array.from({length: 7}, (_, i) => addDays(t, i));
  return '<section class="card"><h2 class="h" style="margin-bottom:16px">My routine</h2><div class="split">' + list('Workday', work) + list('Sunday and study Saturday', off) + '</div><p style="margin:16px 0 0"><b style="font-weight:600">Every day:</b> ' + D.Habits.filter(h => h.Active !== 'No').sort((a, b) => num(a.Order) - num(b.Order)).map(h => esc(h.Name)).join(', ') + '. <button class="link" data-act="openSettings" data-s="habits">Edit habits</button></p><h3 class="h3" style="margin-top:24px">Next 7 days</h3><div class="week">' + days.map(d => { const m = blocks(d).filter(b => b.Done !== 'Skip' && isStudy(b.Block)).reduce((a, b) => a + b.min, 0);
    return '<button class="wd ' + (d === t ? 'today' : '') + '" data-act="openDay" data-d="' + d + '">' + fmtD(d, {weekday: 'short'}) + '<b>' + new Date(d + 'T00:00:00').getDate() + '</b>' + (m ? (m / 60).toFixed(m % 60 ? 1 : 0) + ' h' : 'Free') + '</button>'; }).join('') + '</div></section>';
}
function taskRow(x){ const t = today(), dn = x.Status === 'Done'; return '<div class="task ' + (dn ? 'done' : x.DueDate && x.DueDate < t ? 'late' : '') + '"><button class="ck" data-act="task" data-id="' + x.ID + '" aria-pressed="' + dn + '" aria-label="Mark done: ' + esc(x.Title) + '">' + TICK + '</button><button class="tt" data-act="editTask" data-id="' + x.ID + '">' + esc(x.Title) + '</button><span class="td ' + (!dn && x.DueDate && x.DueDate < t ? 'bad' : '') + '">' + (x.DueDate ? dm(x.DueDate) : '') + '</span></div>'; }
function tasksCard(){
  const all = openTasks(), old = D.Tasks.filter(x => x.Status !== 'Done' && oldTask(x)), dn = D.Tasks.filter(x => x.Status === 'Done').sort((a, b) => String(b.Completed).localeCompare(String(a.Completed))).slice(0, 15), more = all.length > 8;
  return '<section class="card wide" id="tasks"><div class="head"><h2 class="h">Tasks, ' + all.length + ' open</h2><button class="btn ghost sm" data-act="log" data-k="Task">Add a task</button></div>' + (all.length ? all.slice(0, 8).map(taskRow).join('') : '<p class="empty">No open tasks.</p>') +
    (more ? '<details><summary>Later, ' + (all.length - 8) + '</summary>' + all.slice(8).map(taskRow).join('') + '</details>' : '') +
    (old.length ? '<details><summary>Left over from before ' + esc(secOf()) + ', ' + old.length + '</summary>' + old.map(taskRow).join('') + '</details>' : '') +
    (dn.length ? '<details><summary>Done</summary>' + dn.map(taskRow).join('') + '</details>' : '') + '</section>';
}
function notesCard(){
  const ideas = D.Ideas.filter(i => !['Implemented', 'Dropped'].includes(i.Status)), notes = D.Thoughts.map(x => ({d: x.Date, t: x.Text, id: x.ID})).concat(D.GoalLog.map(l => ({d: l.Date, t: (l.Type === 'Win' ? 'Win: ' : l.Type === 'Breakage' ? 'Setback: ' : '') + l.Note + (l.Lesson ? ' Lesson: ' + l.Lesson : '')}))).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 12), cs = D.Courses.filter(c => c.Status !== 'Completed');
  return '<section class="card side"><div class="head"><h2 class="h">Notes and ideas</h2><button class="btn ghost sm" data-act="log" data-k="Note">Add</button></div>' +
    ideas.map(i => '<div class="item"><button class="ed" data-act="editIdea" data-id="' + i.ID + '"><b style="font-weight:600">' + esc(i.Title) + '</b><div class="small muted">Idea' + (i.NextStep ? '. Next: ' + esc(i.NextStep) : '') + '</div></button></div>').join('') +
    cs.map(c => '<div class="item row between"><button class="ed grow" data-act="editCourse" data-id="' + c.ID + '"><b style="font-weight:600">' + esc(c.Name) + '</b><div class="small muted">' + num(c.DoneUnits) + ' of ' + num(c.TotalUnits) + ' modules</div></button><button class="btn ghost sm" data-act="courseUp" data-id="' + c.ID + '">Module done</button></div>').join('') +
    notes.map(x => '<div class="item"><div class="small muted">' + dm(x.d) + '</div><div style="white-space:pre-wrap;overflow-wrap:anywhere">' + esc(x.t) + '</div>' + (x.id ? '<button class="xbtn" style="padding:0" data-act="delThought" data-id="' + x.id + '">Delete</button>' : '') + '</div>').join('') +
    (!ideas.length && !cs.length && !notes.length ? '<p class="empty">Nothing here yet.</p>' : '') + '</section>';
}

/* ═════════ LOG: one button for everything you write down ═════════ */
const LOGS = {
  Mock: () => mockForm(), Mistake: () => errorForm(), Miles: () => milesSheet(), Task: () => taskForm({}), 'Phone time': () => socialSheet(),
  Note: () => form('Note', [{name: 'Text', label: 'What do you want to remember?', type: 'textarea', req: true}, {name: 'Type', label: 'Type', type: 'select', options: [['Thought', 'Thought'], ['Idea', 'Idea'], ['Win', 'Win'], ['Breakage', 'Setback']]}],
    o => { if (o.Type === 'Thought') put('Thoughts', {Date: today(), Mood: '', Text: o.Text}); else if (o.Type === 'Idea') put('Ideas', {Date: today(), Impact: 'Medium', Title: o.Text, Status: 'Captured'}); else put('GoalLog', {Date: today(), Type: o.Type, Note: o.Text}); toast('Saved'); })
};
function openLog(k){ LOGK = LOGS[k] ? k : LOGS[LS.get('sos_log')] ? LS.get('sos_log') : 'Mock'; LS.set('sos_log', LOGK); LOGS[LOGK](); }
function mockForm(){
  let closed = true;
  const f = (id, l) => '<label for="' + id + '">' + l + '<input class="bigin" id="' + id + '" type="number" inputmode="decimal" min="0" max="100" style="margin-top:6px"></label>', sm = (id, l) => '<label for="' + id + '">' + l + '<input id="' + id + '" type="number" inputmode="decimal" min="0" max="240" style="margin-top:6px"></label>';
  sheet('<h3>' + esc(secOf()) + ' mock</h3><div class="two" style="margin-top:16px" id="mk"><button type="button" class="on" aria-pressed="true">Closed book</button><button type="button" class="h2" aria-pressed="false">With help</button></div><div class="two" style="margin-top:16px">' + f('m_m', 'MCQ %') + f('m_s', 'TBS %') + '</div><div class="verdict" id="mv" aria-live="polite"></div>' +
    '<div class="two" style="margin-top:16px"><label for="m_d">Date<input id="m_d" type="date" value="' + today() + '" style="margin-top:6px"></label><label for="m_t">Type<select id="m_t" style="margin-top:6px"><option value="Mocktest">Full mock</option><option>Practice Exam</option><option>Mini Mocktest</option><option>AICPA Released</option></select></label></div>' +
    '<details><summary>Testlets and time left</summary><div class="two">' + sm('m_T1', 'Testlet 1, MCQ %') + sm('m_T2', 'Testlet 2, MCQ %') + sm('m_T3', 'Testlet 3, TBS %') + sm('m_T4', 'Testlet 4, TBS %') + sm('m_T5', 'Testlet 5, TBS %') + sm('m_l', 'Minutes left') + '</div></details><label for="m_n">Weak spots it showed</label><textarea id="m_n"></textarea><div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancel</button><button class="btn" id="m_ok">Save</button></div>');
  const v = id => document.getElementById(id).value.trim(), draw = () => { document.querySelectorAll('#mk button').forEach((b, i) => { const on = closed === !i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); document.getElementById('mv').innerHTML = closed ? '<b>Counts towards your exam gate</b><p>This is the score you can trust on exam day.</p>' : '<b>Saved as practice only</b><p>Useful for learning. It will not count at the gate.</p>'; };
  document.querySelectorAll('#mk button').forEach((b, i) => b.onclick = () => { closed = !i; draw(); }); draw();
  document.getElementById('m_ok').onclick = () => {
    const av = ks => { const x = ks.map(v).filter(Boolean).map(Number); return x.length ? Math.round(x.reduce((a, b) => a + b, 0) / x.length * 10) / 10 : null; };
    const m = v('m_m') ? Number(v('m_m')) : av(['m_T1', 'm_T2']), s = v('m_s') ? Number(v('m_s')) : av(['m_T3', 'm_T4', 'm_T5']);
    if (m == null && s == null) return toast('Enter the MCQ % or the TBS %');
    if (m > 100 || s > 100) return toast('A score cannot be above 100%');
    const o = {Date: v('m_d') || today(), Section: secOf(), Type: v('m_t'), MCQPct: m ?? '', SIMPct: s ?? '', Score: m != null && s != null ? Math.round((m + s) / 2 * 10) / 10 : (m ?? s), TimeLeftMin: v('m_l'), Notes: (closed ? '[Closed book] ' : '[With help] ') + v('m_n')};
    ['T1', 'T2', 'T3', 'T4', 'T5'].forEach(k => o[k] = v('m_' + k)); closeSheet(); put('Mocks', o); toast('Mock saved. Now log each wrong answer'); };
}
function weekReviewSheet(){
  const t = today(), wk = wkKey(t), days = Array.from({length: 7}, (_, i) => addDays(t, i - 6)), rv = D.Reviews.find(r => r.Week === wk) || {};
  const bs = D.Plan.filter(b => b.Date >= days[0] && b.Date <= t && b.Done !== 'Skip'), done = bs.filter(b => b.Done === 'Yes').length, sm = days.reduce((a, d) => a + studyMin(d), 0), soc = D.Distraction.filter(r => r.Date >= days[0] && r.Date <= t).reduce((a, r) => a + num(r.Instagram) + num(r.YouTube), 0), pm = D.Premortem.find(p => p.ID === 'p' + ymd(wk)) || {};
  form('Sunday review', [
    {name: 'Committed', label: 'What did I finish?', type: 'textarea', value: rv.Committed, req: true},
    {name: 'MissedTwice', label: 'What did I miss twice?', type: 'textarea', value: rv.MissedTwice},
    {name: 'Fear', label: 'What could stop me next week?', type: 'textarea', value: pm.Fear},
    {name: 'Change', label: 'What one thing changes?', type: 'textarea', value: rv.Change, req: true}],
  o => { const fear = o.Fear; delete o.Fear; put('Reviews', {ID: rv.ID, Week: wk, Score: bs.length ? Math.round(done / bs.length * 100) : '', ...o}, true); if (fear) put('Premortem', {ID: 'p' + ymd(wk), Quarter: qKey(t), Fear: fear, Type: 'Behaviour', IfThen: o.Change, Status: 'Open'}, true); render(); toast('Week reviewed'); },
  {sub: done + ' of ' + plural(bs.length, 'block') + ' ticked, ' + dur(sm) + ' studied, ' + dur(soc) + ' on social media in the last 7 days.', ok: 'Save review'});
}

/* ═════════ actions ═════════ */
const TEMPLATES = {work: [['06:45-08:15', 'Learn the new topic: Miles video, then notes'], ['13:30-14:00', 'Recall yesterday’s topic from memory'], ['20:00-22:30', '30 MCQs + 2 TBS (timed), then error log']],
  off: [['07:00-10:00', 'Learn the new topic: Miles video, notes, recall'], ['11:00-13:00', '60 MCQs, review every wrong'], ['15:00-17:00', '4 TBS, timed, closed book'], ['18:00-18:30', 'Weekly review']]};
Object.assign(A, {
  tab: d => { TAB = d.t; LS.set('sos_tab', TAB); if (TAB === 'today') DATE = today(); render(); if (d.scroll) setTimeout(() => { const el = document.getElementById(d.scroll); el && el.scrollIntoView({block: 'start'}); window.scrollBy(0, -80); }, 50); },
  day: d => { DATE = d.d; render(); if (innerWidth <= 760) document.getElementById('dayh').scrollIntoView({block: 'center'}); },
  openDay: d => { DATE = d.d; TAB = 'today'; render(); },
  log: d => openLog(d.k), logTab: d => openLog(d.k), catchup: () => catchSheet(), secData: d => sectionSheet(d.s),
  toggle: d => { const p = D.Plan.find(x => x.ID === d.id), on = p.Done !== 'Yes'; put('Plan', {ID: d.id, Done: on ? 'Yes' : 'No'}); if (on) toast(blocks(p.Date).filter(b => b.Done !== 'Skip').every(b => b.Done === 'Yes') ? 'Every block done. Well worked' : 'Ticked'); },
  move: d => { const p = D.Plan.find(x => x.ID === d.id), s = slotFor(p); put('Plan', {ID: p.ID, Done: 'Skip'}, true); put('Plan', {Date: s.date, Time: s.time, Block: p.Block, Done: 'No'}); toast('Moved to ' + fmtD(s.date) + ', ' + s.time.slice(0, 5)); },
  tpl: d => { TEMPLATES[d.k].forEach(([t, b]) => put('Plan', {Date: DATE || today(), Time: t, Block: b, Done: 'No'}, true)); render(); toast('Routine added. Tap a block to edit it'); },
  habit: d => { const dt = DATE || today(), id = 'h' + ymd(dt) + d.id, ex = D.HabitLog.find(l => l.Date === dt && l.HabitID === d.id); if (ex) drop('HabitLog', ex.ID); else put('HabitLog', {ID: id, Date: dt, HabitID: d.id}); },
  habitMini: d => { const dt = DATE || today(); put('HabitLog', {ID: 'h' + ymd(dt) + d.id, Date: dt, HabitID: d.id, Mini: 'Yes'}); toast('The small version counts'); },
  task: d => { const x = D.Tasks.find(t => t.ID === d.id), on = x.Status !== 'Done'; put('Tasks', {ID: x.ID, Status: on ? 'Done' : 'Pending', Completed: on ? today() : ''}); toast(on ? 'Task done' : 'Task open again'); },
  satIt: d => { put('CPA', {ID: d.id, Status: 'Sat – awaiting score'}); toast('Well done. The app now moves to your next section'); },
  scoreIn: d => { const c = D.CPA.find(x => x.ID === d.id); form(c.Section + (d.v === 'Passed' ? ' passed' : ' score'), [{name: 'Score', label: 'Score', type: 'number', req: true}].concat(d.v === 'Passed' ? [] : [{name: 'TargetDate', label: 'Retake date, if you know it', type: 'date'}]), o => { put('CPA', {ID: c.ID, Status: d.v, ...o}); if (d.v === 'Passed') confetti(innerWidth / 2, innerHeight / 3, 200, true); toast(d.v === 'Passed' ? c.Section + ' passed' : 'Saved. ' + c.Section + ' is back in your plan'); }); },
  fundGoal: d => { if (D.Goals.filter(g => g.Status === 'Active' && g.Funded === 'Yes').length >= 5) return toast('Five main goals is the limit. Move one out first'); put('Goals', {ID: d.id, Funded: 'Yes'}); toast('Added to your main goals'); },
  weekReview: () => weekReviewSheet(), pmEdit: d => { const p = D.Premortem.find(x => x.ID === d.id); form('Plan for a bad week', [{name: 'Fear', label: 'What could stop me?', type: 'textarea', value: p.Fear, req: true}, {name: 'IfThen', label: 'If it happens, then I will', type: 'textarea', value: p.IfThen}, {name: 'Status', label: 'Status', type: 'select', options: ['Open', 'Closed'], value: p.Status || 'Open'}], o => put('Premortem', {ID: p.ID, ...o}), {onDelete: () => drop('Premortem', p.ID)}); },
  editHabit: d => { const h = D.Habits.find(x => x.ID === d.id); form('Edit habit', [{name: 'Name', label: 'Habit', value: h.Name, req: true}, {name: 'Mini', label: 'Small version for a bad day', value: h.Mini, ph: 'e.g. 10 MCQs instead of 30'}], o => { put('Habits', {ID: h.ID, ...o}); settingsSheet('habits'); }); }
});
function goalForm(g){
  form(g.ID ? 'Edit goal' : 'New goal', [{name: 'Title', label: 'Goal', value: g.Title, req: true, ph: 'e.g. Pass AUD on the first attempt'}, {name: 'TargetDate', label: 'By when', type: 'date', value: g.TargetDate}, {name: 'Milestone', label: 'Next step', value: g.Milestone}, {name: 'Why', label: 'Why it matters', type: 'textarea', value: g.Why},
    {name: 'Category', label: 'Area', type: 'select', options: ['CPA', 'Career', 'Family', 'Health', 'Finance', 'Discipline', 'Self-growth'], value: g.Category || 'CPA'}, {name: 'Funded', label: 'Main goal this year?', type: 'select', options: [['Yes', 'Yes, one of my main goals'], ['No', 'Not now']], value: g.Funded === 'Yes' ? 'Yes' : 'No'}, {name: 'Status', label: 'Status', type: 'select', options: ['Active', 'Achieved', 'Paused', 'Dropped'], value: g.Status || 'Active'}],
  o => { if (o.Funded === 'Yes' && D.Goals.filter(x => x.ID !== g.ID && x.Status === 'Active' && x.Funded === 'Yes').length >= 5) { o.Funded = 'No'; toast('Five main goals is the limit. Saved under other goals'); } put('Goals', {ID: g.ID, Progress: g.Progress || 0, ...o}); }, g.ID ? {onDelete: () => drop('Goals', g.ID)} : {});
}
