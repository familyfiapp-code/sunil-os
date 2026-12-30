/* ═════════ Sunil OS v7 · data layer, forms, settings, focus timer ═════════ */
let LOGK = null;

const LOGO = '<defs><linearGradient id="LB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16223b"/><stop offset="1" stop-color="#0b1120"/></linearGradient><linearGradient id="LG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></linearGradient></defs><rect width="512" height="512" rx="116" fill="url(#LB)"/><circle cx="256" cy="256" r="188" fill="none" stroke="#23314f" stroke-width="20"/><circle cx="256" cy="256" r="188" fill="none" stroke="#f59e0b" stroke-width="20" stroke-linecap="round" stroke-dasharray="886 1181" transform="rotate(-90 256 256)"/><circle cx="68" cy="256" r="17" fill="#fde68a"/><path d="M297 157 A58 58 0 1 0 256 256 A58 58 0 1 1 215 355" fill="none" stroke="url(#LG)" stroke-width="46" stroke-linecap="round"/>';
document.getElementById('hlogo').innerHTML = LOGO;
document.getElementById('bootlogo').innerHTML = LOGO.replace(/\bLB\b/g, 'BB').replace(/\bLG\b/g, 'BG');

/* ───────── state & helpers ───────── */
let D = null, TAB = 'today', DATE = null, SAVING = 0, LOADED_AT = 0;
try { TAB = localStorage.getItem('sos_tab') || 'today'; } catch (e) {}
const SHEETS = ['Settings','Goals','GoalLog','Tasks','Courses','CPA','StudyLog','Thoughts','Ideas','Distraction','Plan','Chapters','Readiness','Mocks','Habits','HabitLog','DayLog','Milestones','Errors','Premortem','Reviews'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => Number(v) || 0;
const pad = n => String(n).padStart(2, '0');
const dstr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dstr(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return dstr(d); };
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
const fmtD = (s, o) => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', o || {weekday: 'short', day: 'numeric', month: 'short'});
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const hm = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const dur = m => m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '') : m + 'm';
const uid = () => 'k' + Math.random().toString(36).slice(2, 10);
const S = () => { const o = {}; (D.Settings || []).forEach(r => o[r.Key] = r.Value); return o; };
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const ymd = s => s.replace(/-/g, '');

function toast(msg){ const t = document.getElementById('toast'); t.textContent = String(msg).replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim(); t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2300); }
function confetti(x, y, n, big){
  if (n < 150 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // only for a passed exam
  const C = ['#0B6345','#6FC3A0','#B4C7BD','#FFB37A'];
  for (let i = 0; i < n; i++) { const p = document.createElement('i'); p.className = 'cf';
    const a = Math.random() * 6.283, v = (big ? 260 : 110) * (.4 + Math.random());
    p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = C[i % C.length];
    p.style.setProperty('--dx', (Math.cos(a) * v).toFixed(0) + 'px'); p.style.setProperty('--dy', (Math.sin(a) * v - (big ? 160 : 60)).toFixed(0) + 'px');
    p.style.setProperty('--r', (Math.random() * 900 - 450).toFixed(0) + 'deg'); document.body.appendChild(p); setTimeout(() => p.remove(), 1200); }
}

/* ───────── plan block intelligence ───────── */
function parseT(t){
  const m = String(t).match(/(\d{1,2}):(\d{2})(?:\s*[-–]\s*(\d{1,2}):(\d{2}))?/);
  if (!m) return {s: 0, e: null};
  return {s: m[1] * 60 + +m[2], e: m[3] != null ? m[3] * 60 + +m[4] : null};
}
function kind(b){
  const s = String(b).toLowerCase();
  if (/deadline/.test(s)) return ['deadline', 'DEADLINE'];
  if (/\blearn |re-learn|released questions/.test(s)) return ['read', 'STUDY'];   // before the life words, which also match 'walkthrough' or 'interest'
  if (/far exam|aud exam|reg exam|tcp exam|prometric/.test(s)) return ['exam', 'EXAM'];
  if (/mock|exam slot|sim set/.test(s)) return ['mock', 'MOCK'];
  if (/review|error log|classify/.test(s)) return ['review', 'REVIEW'];
  if (/sleep|lunch|wake|leave home|pack|breakfast|family|rest|walk|errand|taper|sanskar/.test(s)) return ['life', 'LIFE'];
  if (/read|cheat|flashcard|recall|blurt|revision|traps|write it out/.test(s)) return ['read', 'RECALL'];
  if (/mcq|sim|library|practice|chapter|cpa|study/.test(s)) return ['practice', 'PRACTICE'];
  return ['life', 'BLOCK'];
}
const isStudy = b => { const k = kind(b)[0]; return k !== 'life'; };
function blocks(date){
  const arr = D.Plan.filter(p => p.Date === date).map(p => ({...p, ...parseT(p.Time)})).sort((a, b) => a.s - b.s);
  arr.forEach((b, i) => { b.end = b.e != null ? b.e : (arr[i + 1] && arr[i + 1].s > b.s ? Math.min(arr[i + 1].s, b.s + 60) : b.s + 30); b.min = b.e != null ? b.e - b.s : 0; });
  return arr;
}
function bstatus(b, date){
  if (b.Done === 'Yes') return 'done';
  if (b.Done === 'Skip') return 'skip';
  const t = today();
  if (date < t) return 'missed';
  if (date > t) return 'up';
  const n = nowMin();
  if (n >= b.s && n < b.end) return 'now';
  return n >= b.end ? 'missed' : 'up';
}
function studyMin(date){
  return blocks(date).filter(b => b.Done === 'Yes' && isStudy(b.Block)).reduce((a, b) => a + b.min, 0) +
    D.StudyLog.filter(r => r.Date === date && !D.Plan.some(p => p.Done === 'Yes' && r.Notes === 'Focus block ' + p.ID)).reduce((a, r) => a + num(r.Minutes), 0);
}

const MOODS = ['Rough', 'Low', 'OK', 'Good', 'Great'];

const ERR_TYPES = ['Sign / Dr-Cr', 'Date / period', 'Rule / concept', 'Rate / math', 'Careless / misread', 'Time pressure'];

function errorForm(prefill){
  prefill = prefill || {};
  let type = prefill.Type || '', ch = prefill.Chapter || '';
  const chapters = D.Chapters.filter(c => c.Section === secOf()).map(c => c.Code);
  const src = prefill.Source || (() => { const n = D.Mocks.length; const b = blocks(today()).find(x => ['mock', 'review'].includes(kind(x.Block)[0])); return b ? b.Block.replace(/^\W+/, '').slice(0, 40) : 'Practice'; })();
  const draw = () => sheet('<h3>Mistake</h3><div class="small muted">The rule you write is what you reread before the exam.</div>' +
    '<label>Type of mistake</label><div class="chips" id="etype">' + ERR_TYPES.map(t => '<button type="button" class="' + (t === type ? 'on' : '') + '" data-v="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>' +
    '<label>Chapter</label><div class="chips" id="ech">' + chapters.map(c => '<button type="button" class="' + (c === ch ? 'on' : '') + '" data-v="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>' +
    '<label>Topic</label><input id="etopic" placeholder="e.g. Independence, materiality, test of controls" value="' + esc(prefill.Topic || '') + '">' +
    '<label>The rule, in one line (what you will remember)</label><textarea id="erule" placeholder="e.g. A covered member cannot hold any direct financial interest, even one share" style="min-height:70px"></textarea>' +
    '<label>Source</label><input id="esrc" value="' + esc(src) + '">' +
    '<div class="foot"><button class="btn ghost" id="fcan">Close</button><button class="btn ghost" id="fnext">Save & next</button><button class="btn" id="fok">Save</button></div>');
  draw();
  const pick = (id, set) => document.querySelectorAll('#' + id + ' button').forEach(b => b.onclick = () => { set(b.dataset.v); document.querySelectorAll('#' + id + ' button').forEach(x => x.classList.toggle('on', x === b)); });
  pick('etype', v => type = v); pick('ech', v => ch = v);
  const save = again => {
    const rule = document.getElementById('erule').value.trim(), topic = document.getElementById('etopic').value.trim(), source = document.getElementById('esrc').value.trim();
    if (!type) return toast('Pick the type of mistake');
    if (!rule) return toast('Write the rule. That is the whole point');
    put('Errors', {Date: today(), Source: source, Section: secOf(), Chapter: ch, Type: type, Topic: topic, Rule: rule, Status: 'Open'}, !again);
    const n = D.Errors.filter(e => e.Date === today()).length;
    if (again) { toast('Saved, ' + n + ' logged today'); errorForm({Type: '', Chapter: ch, Source: source}); } else { closeSheet(); render(); toast('Saved, ' + n + ' logged today'); }
  };
  document.getElementById('fcan').onclick = () => { closeSheet(); render(); };
  document.getElementById('fok').onclick = () => save(false);
  document.getElementById('fnext').onclick = () => save(true);
}
function trapsSheet(){
  const open = D.Errors.filter(e => e.Status !== 'Fixed' && e.Rule);
  const groups = {}; open.forEach(e => (groups[e.Chapter || 'Other'] = groups[e.Chapter || 'Other'] || []).push(e));
  const keys = Object.keys(groups).sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));
  sheet('<h3>Traps sheet</h3><div class="small muted">Built from your own mistakes. Read it in the morning and again the day before the exam. Tick a trap only when you have answered that type correctly twice.</div>' +
    (open.length ? keys.map(k => '<div class="sec" style="margin-top:16px">' + esc(k) + ' · ' + groups[k].length + '</div>' + groups[k].map(e => '<div class="trap row" style="flex-wrap:nowrap;align-items:flex-start"><button class="ck" data-act="fixErr" data-id="' + e.ID + '" aria-label="Clear this trap">' + TICK + '</button><div><b>' + esc(e.Rule) + '</b><div class="tiny muted">' + esc(e.Type) + (e.Topic ? ' · ' + esc(e.Topic) : '') + '</div></div></div>').join('')).join('')
      : '<div class="empty" style="margin-top:14px">No open traps. Log mistakes after each mock and they appear here, grouped by chapter.</div>') +
    '<div class="foot"><button class="btn ghost" id="tcopy">Copy as text</button><button class="btn" onclick="closeSheet()">Done</button></div>');
  document.getElementById('tcopy').onclick = () => {
    const txt = 'FINAL TRAPS: ' + secOf() + '\n' + keys.map(k => '\n' + k + '\n' + groups[k].map((e, i) => (i + 1) + '. ' + e.Rule + ' [' + e.Type + ']').join('\n')).join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied. Paste into a doc or WhatsApp')).catch(() => toast('Copy not allowed here'));
  };
}

/* ═════════ sheets (forms) ═════════ */
function sheet(html){ const o = document.getElementById('ov'); document.getElementById('sheet').innerHTML = (LOGK ? '<div class="kinds" role="group" aria-label="What to log">' + Object.keys(LOGS).map(k => '<button type="button" class="' + (k === LOGK ? 'on' : '') + '" aria-pressed="' + (k === LOGK) + '" data-act="logTab" data-k="' + k + '">' + k + '</button>').join('') + '</div>' : '') + html; document.getElementById('sheet').scrollTop = 0; o.classList.add('show'); setTimeout(() => { const f = innerWidth > 760 && o.querySelector('input:not([type=hidden]):not([type=checkbox]),textarea'); f && f.focus(); }, 60); }
function closeSheet(){ LOGK = null; document.getElementById('ov').classList.remove('show'); }
document.getElementById('ov').addEventListener('click', e => { if (e.target.id === 'ov') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); } });
function form(title, fields, onSave, opt){
  opt = opt || {};
  const f = fields.map(x => {
    const v = esc(x.value ?? ''), id = 'f_' + x.name;
    const inp = x.type === 'select' ? '<select id="' + id + '">' + x.options.map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(val) + '"' + (String(val) === String(x.value) ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select>'
      : x.type === 'textarea' ? '<textarea id="' + id + '" placeholder="' + esc(x.ph || '') + '">' + v + '</textarea>'
      : '<input id="' + id + '" type="' + (x.type || 'text') + '" value="' + v + '" placeholder="' + esc(x.ph || '') + '">';
    return '<label for="' + id + '">' + esc(x.label) + '</label>' + inp;
  }).join('');
  sheet('<h3>' + esc(title) + '</h3>' + (opt.sub ? '<div class="small muted">' + opt.sub + '</div>' : '') + f +
    '<div class="foot">' + (opt.onDelete ? '<button class="btn ghost" id="fdel" style="flex:0 0 auto;color:var(--bad)">Delete</button>' : '') + '<button class="btn ghost" id="fcan">Cancel</button><button class="btn" id="fok">' + (opt.ok || 'Save') + '</button></div>');
  document.getElementById('fcan').onclick = closeSheet;
  if (opt.onDelete) document.getElementById('fdel').onclick = () => { if (confirm('Delete this?')) { closeSheet(); opt.onDelete(); } };
  document.getElementById('fok').onclick = () => {
    const o = {}; fields.forEach(x => o[x.name] = document.getElementById('f_' + x.name).value.trim());
    const miss = fields.find(x => x.req && !o[x.name]); if (miss) return toast(miss.label + ' is required');
    closeSheet(); onSave(o);
  };
}
function checkin(){
  const t = today(), dl = D.DayLog.find(r => r.Date === t) || {};
  let mood = num(dl.Mood) || 0;
  sheet('<h3>Close the day</h3><div class="small muted">' + fmtD(t, {weekday: 'long', day: 'numeric', month: 'long'}) + '</div><label>Mood</label><div class="moods" id="moods">' + MOODS.map((m, i) => '<button type="button" class="' + (mood === i + 1 ? 'on' : '') + '" data-m="' + (i + 1) + '">' + m + '</button>').join('') + '</div>' +
    '<label>Energy</label><select id="c_en">' + ['', 'Drained', 'Low', 'OK', 'Good', 'Charged'].map((x, i) => '<option value="' + (i || '') + '"' + (num(dl.Energy) === i && i ? ' selected' : '') + '>' + (x || 'Choose…') + '</option>').join('') + '</select>' +
    '<label>One win today</label><input id="c_win" value="' + esc(dl.Win || '') + '" placeholder="e.g. 30 AUD-2 MCQs at 70%">' +
    '<label>One lesson / what to fix tomorrow</label><input id="c_les" value="' + esc(dl.Lesson || '') + '" placeholder="e.g. Phone stays in the bag at the library">' +
    '<label>Grateful for</label><input id="c_gr" value="' + esc(dl.Gratitude || '') + '" placeholder="optional">' +
    '<div class="foot"><button class="btn ghost" id="fcan">Cancel</button><button class="btn" id="fok">Close the day</button></div>');
  document.querySelectorAll('#moods button').forEach(b => b.onclick = () => { mood = +b.dataset.m; document.querySelectorAll('#moods button').forEach(x => x.classList.toggle('on', x === b)); });
  document.getElementById('fcan').onclick = closeSheet;
  document.getElementById('fok').onclick = () => {
    put('DayLog', {ID: 'd' + ymd(t), Date: t, Mood: mood || '', Energy: document.getElementById('c_en').value, Win: document.getElementById('c_win').value.trim(), Lesson: document.getElementById('c_les').value.trim(), Gratitude: document.getElementById('c_gr').value.trim()});
    closeSheet(); confetti(innerWidth / 2, innerHeight / 3, 60, true); toast('Day closed. Sleep on time');
  };
}

function socialSheet(){
  const t = today(), r = D.Distraction.find(x => x.Date === t) || {ID: 'x' + ymd(t), Date: t, Instagram: 0, YouTube: 0, Resisted: 0};
  const add = (f, n, abs) => { r[f] = Math.max(0, abs ? n : num(r[f]) + n); put('Distraction', {ID: r.ID, Date: t, Instagram: num(r.Instagram), YouTube: num(r.YouTube), Resisted: num(r.Resisted)}, true); socialSheet(); render(); };
  window.__soc = add;
  const tot = num(r.Instagram) + num(r.YouTube), lim = num(S().SocialLimitMin) || 30;
  sheet('<h3>Phone time today</h3>' +
    '<div class="tiles" style="margin-top:14px"><div class="tile"><b>' + num(r.Instagram) + 'm</b><small>Instagram</small></div><div class="tile"><b>' + num(r.YouTube) + 'm</b><small>YouTube</small></div><div class="tile"><b class="' + (tot > lim ? 'bad' : 'good') + '">' + tot + '/' + lim + '</b><small>total · limit</small></div></div>' +
    '<label>Instagram</label><div class="row"><button class="btn ghost sm" onclick="__soc(\'Instagram\',5)">+5 min</button><button class="btn ghost sm" onclick="__soc(\'Instagram\',15)">+15 min</button><button class="btn ghost sm" onclick="__soc(\'Instagram\',-5)">−5</button><input type="number" inputmode="numeric" min="0" placeholder="exact" style="width:76px;padding:7px" onchange="__soc(\'Instagram\',+this.value||0,1)"></div>' +
    '<label>YouTube</label><div class="row"><button class="btn ghost sm" onclick="__soc(\'YouTube\',5)">+5 min</button><button class="btn ghost sm" onclick="__soc(\'YouTube\',15)">+15 min</button><button class="btn ghost sm" onclick="__soc(\'YouTube\',-5)">−5</button><input type="number" inputmode="numeric" min="0" placeholder="exact" style="width:76px;padding:7px" onchange="__soc(\'YouTube\',+this.value||0,1)"></div>' +
    '<button class="btn good" style="width:100%;margin-top:16px" onclick="__soc(\'Resisted\',1)">I felt the urge and resisted, ' + num(r.Resisted) + ' today</button>' +
    (tot ? '<p class="small" style="margin:12px 0 0">' + tot + ' min ≈ <b>' + Math.floor(tot / 1.5) + ' MCQs</b> you could have solved.</p>' : '') +
    '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Done</button></div>');
}
function milesSheet(){
  const R = readiness(secOf()), f = ['MCQAttempted', 'MCQFlagged', 'MCQCorrect', 'SIMAttempted', 'SIMAcc'];
  sheet('<h3>↻ Update ' + esc(R.sec) + ' from ' + esc(S().ReviewCourse || 'Miles') + '</h3><div class="small muted">Copy from Miles → View Detailed Reports. Flagged and correct are counts, TBS % is a percentage.</div>' +
    '<div style="overflow-x:auto;margin-top:10px"><table id="mt"><tr><th>Ch</th><th>MCQ att.</th><th>Flagged</th><th>Correct</th><th>TBS att.</th><th>TBS %</th></tr>' +
    R.rows.map(c => '<tr data-id="' + c.ID + '"><td><b>' + esc(c.Code) + '</b></td>' + f.map(k => '<td><input type="number" data-f="' + k + '" value="' + esc(c[k]) + '" style="width:64px;padding:6px"></td>').join('') + '</tr>').join('') + '</table></div>' +
    '<label>Note</label><input id="mnote" placeholder="e.g. Cleared AUD-1 flags">' +
    '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancel</button><button class="btn" id="mok">Save snapshot</button></div>');
  document.getElementById('mok').onclick = () => {
    const rows = [...document.querySelectorAll('#mt tr[data-id]')].map(tr => { const o = {ID: tr.dataset.id}; tr.querySelectorAll('input').forEach(i => o[i.dataset.f] = i.value); return o; });
    if (rows.some(r => num(r.MCQCorrect) > num(r.MCQAttempted) || num(r.SIMAcc) > 100)) return toast('Check: correct > attempted, or TBS % > 100');
    const note = document.getElementById('mnote').value.trim(), before = R.score || 0; closeSheet(); SAVING++; setSave('busy');
    run('updateChapters', R.sec, rows, note).then(d => { SAVING--; setSave(''); if (d && d.Settings) { SHEETS.forEach(n => d[n] = d[n] || []); D = d; } render(); toast('Saved. Readiness ' + Math.round(readiness(R.sec).score || 0) + '%'); })
      .catch(e => { SAVING--; setSave('err'); toast('' + (e.message || e)); });
  };
}

/* ═════════ settings & data ═════════ */
function settingsSheet(focus){
  const s = S();
  const F = [['Name', 'Name', 'text'], ['Email', 'Reminder email', 'email'], ['CPAStartDate', 'CPA journey start', 'date'], ['EMI', 'Monthly EMI (₹)', 'number'], ['LoanAmount', 'Education loan (₹)', 'number'],
    ['DailyStudyTargetMin', 'Daily study goal (min)', 'number'], ['SocialLimitMin', 'Daily social-media limit (min)', 'number'], ['TargetMCQAcc', 'Ready-to-sit MCQ accuracy (%)', 'number'], ['TargetSIMAcc', 'Ready-to-sit SIM accuracy (%)', 'number'],
    ['WhyCPA', 'My why', 'textarea'], ['PromiseToSelf', 'Promise to myself', 'textarea']];
  const hs = D.Habits.filter(h => h.Active !== 'No').sort((a, b) => num(a.Order) - num(b.Order));
  sheet('<h3>Settings & data</h3>' +
    '<div class="row" style="margin-top:10px"><span class="small muted" style="font-weight:600">Theme</span><div class="seg" style="margin:0"><button class="' + (document.documentElement.classList.contains('light') ? 'on' : '') + '" data-act="theme" data-v="light">Light</button><button class="' + (document.documentElement.classList.contains('light') ? '' : 'on') + '" data-act="theme" data-v="dark">Dark</button></div></div>' +
    '<div class="card" style="margin-top:12px;padding:14px;border-color:rgba(52,211,153,.35)"><b>Where your data lives</b><p class="small muted" style="margin:6px 0 10px">Everything you do here saves automatically, within a second, to a Google Sheet in <b>your own Google Drive</b>. Nothing is stored on this website or anywhere else. Daily backups are copied to a <b>“Sunil OS Backups”</b> folder in the same Drive, and the last 30 are kept.</p><div id="dinfo" class="small muted">Checking…</div>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" id="bk">Back up now</button><a class="btn ghost sm" id="shl" target="_blank" href="' + esc(D.sheetUrl || '#') + '">Open data sheet </a><button class="btn ghost sm" onclick="lockDevice()">Lock this device</button></div></div>' +
    '<div class="card" style="margin-top:12px;padding:14px;border-color:rgba(96,165,250,.35)" id="s-cal"><b>Phone alerts for every block</b><p class="small muted" style="margin:6px 0 10px">Your plan is copied to a Google Calendar called <b>“Sunil OS – Plan”</b> (next 21 days). Each block gets an alert at its start time. It re-syncs every hour, and shortly after you edit a block.</p><div id="cinfo" class="small muted"></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="calSync">' + (S().CalendarSync === 'on' ? '↻ Sync now' : 'Turn on phone alerts') + '</button></div>' +
      '<details><summary>Show it on your iPhone</summary><ol class="small muted" style="padding-left:18px;margin:8px 0 0;line-height:1.7"><li>iPhone Settings → Calendar → Accounts → add your Google account (skip if already added).</li><li>Open <b>calendar.google.com/calendar/syncselect</b> in Safari, tick <b>Sunil OS – Plan</b>, Save.</li><li>Calendar app → Calendars → make sure “Sunil OS – Plan” is ticked.</li><li>Or install the Google Calendar app: alerts work with no setup.</li></ol></details></div>' +
    '<div class="sec" style="margin-top:18px" id="s-habits">Daily habits</div>' + hs.map(h => '<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>' + '</span><span class="grow">' + esc(h.Name) + (h.Mini ? '<div class="small muted">Bad day: ' + esc(h.Mini) + '</div>' : '') + '</span><button class="xbtn" data-act="editHabit" data-id="' + h.ID + '">Edit</button><button class="xbtn" data-act="delHabit" data-id="' + h.ID + '">Remove</button></div>').join('') +
      '<form class="qadd" data-sub="addHabit"><input name="t" placeholder="New habit, e.g. 10 pushups"><button class="btn sm">Add</button></form>' +
    '<div class="sec" style="margin-top:18px">Reminders (email)</div><p class="small muted" style="margin:0 0 8px">6:30 AM brief · 9 PM study nudge · 10:45 PM review · Sunday scorecard · 3 AM backup</p>' +
      '<div class="row"><button class="btn sm" data-act="rem" data-on="1">Turn on</button><button class="btn ghost sm" data-act="rem" data-on="0">Turn off</button><button class="btn ghost sm" data-act="testMail">Send test</button></div>' +
    '<div class="sec" style="margin-top:18px">Profile & targets</div>' +
    F.map(([k, l, t]) => '<label>' + l + '</label>' + (t === 'textarea' ? '<textarea data-set="' + k + '">' + esc(s[k] || '') + '</textarea>' : '<input type="' + t + '" data-set="' + k + '" value="' + esc(s[k] || '') + '">')).join('') +
    '<div class="foot"><button class="btn" onclick="closeSheet()">Done</button></div>');
  document.querySelectorAll('[data-set]').forEach(el => el.addEventListener('change', () => { setting(el.dataset.set, el.value); toast('Saved'); }));
  run('dataInfo').then(i => { if (!i) return; BK = i; document.getElementById('dinfo').innerHTML = '<b>' + esc(i.sheetName) + '</b>' + (i.owner ? ' · owner ' + esc(i.owner) : '') + '<br>' + (i.backupError ? '<span style="color:var(--bad)">' + esc(i.backupError) + '</span><br>Fix: open Apps Script, press <b>Run</b> on <b>fixBackupsAndPermissions</b> and tick every permission box.<br>' : '') + 'Last backup: <b>' + (i.lastBackup ? esc(i.lastBackup) + (i.hoursSince != null ? ' (' + i.hoursSince + ' h ago)' : '') : 'none yet') + '</b>' + (i.folderUrl ? ' · <a target="_blank" href="' + esc(i.folderUrl) + '">open backups </a>' : '') + '<br>Automatic copy every night at 3 AM, last 30 kept.'; document.getElementById('shl').href = i.sheetUrl; }).catch(() => { document.getElementById('dinfo').textContent = ''; });
  document.getElementById('bk').onclick = e => { e.target.textContent = 'Backing up…'; run('backupNow').then(r => { toast(r && r.fallback ? 'Backup saved to My Drive, but Drive permission is still missing' : 'Backup saved to your Drive'); settingsSheet(); }).catch(err => { e.target.textContent = 'Back up now'; toast('' + (err.message || err)); }); };
  run('calendarInfo').then(c => { const el = document.getElementById('cinfo'); if (el && c) el.innerHTML = c.on ? 'On · last sync <b>' + esc(c.last || '—') + '</b>' : 'Off'; }).catch(() => {});
  if (focus === 'habits') setTimeout(() => document.getElementById('s-habits').scrollIntoView({behavior: 'smooth'}), 80);
  if (focus === 'cal') setTimeout(() => document.getElementById('s-cal').scrollIntoView({behavior: 'smooth'}), 80);
}

/* ═════════ focus timer (v4.1: presets, ±5, type any minutes, survives reload, minimise) ═════════ */
let F = {total: 50 * 60, left: 50 * 60, run: false, id: null, block: null, t0: 0, what: ''};
const PRESETS = [15, 25, 35, 45, 50, 60, 90];
function fSave(){ LS.set('sos_focus', JSON.stringify({total: F.total, left: F.left, run: F.run, block: F.block, t0: F.t0, what: F.what})); }
function fRestore(){
  let o = null; try { o = JSON.parse(LS.get('sos_focus') || 'null'); } catch (e) {}
  if (!o || !(o.run || o.left < o.total)) return;
  Object.assign(F, o);
  if (F.run) { F.left = Math.max(0, F.total - Math.round((Date.now() - F.t0) / 1000)); fTick(); }
  fPill();
}
function blockMinutes(b){ let m = 50; if (b) { const x = parseT(b.Time); if (x.e != null) { const n = nowMin(); m = (b.Date === today() && n > x.s && n < x.e) ? x.e - n : x.e - x.s; } } return Math.max(1, Math.min(240, m)); }
function openFocus(blockId){
  const idle = !F.run && F.left >= F.total;             // nothing in progress → set up fresh
  if (idle && blockId !== undefined) {
    const b = blockId ? D.Plan.find(p => p.ID === blockId) : null;
    F.block = b ? b.ID : null; F.what = b ? b.Block : '';
    F.total = F.left = blockMinutes(b) * 60;
  }
  document.getElementById('fwhat').textContent = F.what ? nice(F.what).t : 'Pick one task and stay on it';
  document.getElementById('fcustom').classList.add('hidden');
  fDraw(); document.getElementById('focus').classList.add('show'); document.getElementById('fpill').classList.add('hidden');
}
function fPresets(){
  const cur = F.total / 60, idle = !F.run && F.left >= F.total;
  document.getElementById('fpre').innerHTML = idle ? PRESETS.map(m => '<button type="button" class="' + (cur === m ? 'on' : '') + '" data-act="fSet" data-m="' + m + '">' + m + 'm</button>').join('') +
    '<button type="button" class="' + (PRESETS.includes(cur) ? '' : 'on') + '" data-act="fEdit">' + (PRESETS.includes(cur) ? 'Custom' : '' + cur + 'm') + '</button>' : '';
}
const fmt = sec => { const mm = Math.floor(sec / 60), ss = sec % 60; return mm >= 60 ? Math.floor(mm / 60) + ':' + pad(mm % 60) + ':' + pad(ss) : pad(mm) + ':' + pad(ss); };
function fDraw(){
  const idle = !F.run && F.left >= F.total;
  document.getElementById('ftime').textContent = fmt(F.left);
  document.getElementById('fsub').textContent = F.run ? 'focusing' : idle ? 'ready · tap time to type minutes' : 'paused';
  const end = new Date(Date.now() + F.left * 1000);
  document.getElementById('fend').textContent = F.run ? 'ends at ' + pad(end.getHours()) + ':' + pad(end.getMinutes()) : '';
  document.getElementById('farc').style.strokeDashoffset = (339.3 * (1 - F.left / F.total)).toFixed(1);
  document.getElementById('fgo').textContent = F.run ? 'Pause' : idle ? 'Start' : 'Resume';
  document.getElementById('fclose').textContent = F.run || !idle ? 'Minimise' : 'Close';
  document.getElementById('freset').classList.toggle('hidden', idle);
  fPresets(); fPill();
  document.title = F.run ? '' + fmt(F.left) + ' · Sunil OS' : 'Sunil OS';
}
function fPill(){
  const p = document.getElementById('fpill'), active = F.run || F.left < F.total;
  const hidden = !active || document.getElementById('focus').classList.contains('show');
  p.classList.toggle('hidden', hidden); if (!hidden) p.textContent = (F.run ? '' : '') + fmt(F.left);
}
function fSetMinutes(m){
  m = Math.round(Number(m)); if (!(m >= 1 && m <= 240)) return toast('Choose 1–240 minutes');
  if (F.run || F.left < F.total) {                      // in progress: change the target, keep time already done
    const done = F.total - F.left; if (m * 60 <= done) return toast('You have already done ' + Math.floor(done / 60) + ' min');
    F.total = m * 60; F.left = F.total - done; if (F.run) F.t0 = Date.now() - done * 1000;
  } else F.total = F.left = m * 60;
  fSave(); fDraw();
}
let WL = null;
function fTick(){ clearInterval(F.id); F.id = setInterval(() => { F.left = Math.max(0, F.total - Math.round((Date.now() - F.t0) / 1000)); fDraw(); if (!F.left) { beep(); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {} fFinish(true); } }, 500); }
function fToggle(){
  if (F.run) { F.run = false; clearInterval(F.id); try { WL && WL.release(); } catch (e) {} }
  else { F.run = true; F.t0 = Date.now() - (F.total - F.left) * 1000; fTick();
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => WL = w).catch(() => {}); } catch (e) {} }
  fSave(); fDraw(); if (D && TAB === 'today') render();
}
function fReset(){ F.run = false; clearInterval(F.id); F.left = F.total; F.block = null; F.what = ''; LS.del('sos_focus'); fDraw(); }
function fFinish(auto){
  const mins = Math.round((F.total - F.left) / 60); F.run = false; clearInterval(F.id);
  document.getElementById('focus').classList.remove('show');
  if (mins < 1) { fReset(); return toast('Nothing to log yet'); }
  const pb = F.block && D.Plan.find(p => p.ID === F.block), pt = pb ? parseT(pb.Time) : {}, need = pt.e != null ? (pt.e - pt.s) * .7 : 0;
  if (pb && mins >= need) { put('Plan', {ID: pb.ID, Done: 'Yes'}); toast('Block done, ' + dur(mins) + ' focused'); }   // a short session never ticks a long block
  else if (pb) { put('StudyLog', {Date: today(), Section: secOf(), Minutes: mins, Notes: 'Focus block ' + pb.ID}); toast(dur(mins) + ' logged. Tick the block when you finish it'); }
  else { put('StudyLog', {Date: today(), Section: secOf(), Minutes: mins, Notes: 'Focus timer' + (F.what ? ': ' + F.what : '')}); toast(dur(mins) + ' logged' + (auto ? '. Take a 5 minute break' : '')); }
  confetti(innerWidth / 2, innerHeight / 2, 90, true); fReset();
}
function beep(){ try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(t => { const o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .22); }); } catch (e) {} }

const A = {
  addBlock: () => form('Add a block · ' + fmtD(DATE || today()), [{name: 'Time', label: 'Time (e.g. 20:00-21:30)', value: '20:00-21:30', req: true}, {name: 'Block', label: 'What exactly will you do?', req: true, ph: 'e.g. 40 FAR-3 MCQs → review every wrong'}], o => { put('Plan', {Date: DATE || today(), Time: o.Time, Block: o.Block, Done: 'No'}); toast('Block added'); }),
  editBlock: d => { const p = D.Plan.find(x => x.ID === d.id); form('Edit block', [{name: 'Date', label: 'Date', type: 'date', value: p.Date}, {name: 'Time', label: 'Time', value: p.Time, req: true}, {name: 'Block', label: 'Block', type: 'textarea', value: p.Block, req: true},
    {name: 'Done', label: 'Status', type: 'select', options: [['No', 'Not done'], ['Yes', 'Done'], ['Skip', 'Skipped']], value: p.Done || 'No'}], o => put('Plan', {ID: p.ID, ...o}), {onDelete: () => drop('Plan', p.ID)}); },
  editTask: d => taskForm(D.Tasks.find(t => t.ID === d.id)),
  checkin: () => checkin(),
  traps: () => trapsSheet(),
  fixErr: (d, el) => { put('Errors', {ID: d.id, Status: 'Fixed'}, true); el.closest('.trap').classList.add('done'); toast('Trap cleared'); },
  calSync: (d, el) => { el.textContent = 'Syncing…'; run('syncCalendar').then(r => { setting('CalendarSync', 'on'); toast(r && r.busy ? 'Sync already running' : 'Calendar synced · ' + ((r.created || 0) + (r.updated || 0)) + ' blocks'); settingsSheet('cal'); }).catch(e => { el.textContent = 'Turn on phone alerts'; toast('' + (e.message || e)); }); },
  editSection: d => { const c = D.CPA.find(x => x.ID === d.id); form(c.Section + ' section', [{name: 'Status', label: 'Status', type: 'select', options: ['Not Started', 'Studying', 'NTS Paid', 'Exam Scheduled', 'Sat – awaiting score', 'Passed', 'Failed – Retake'], value: c.Status},
    {name: 'TargetDate', label: 'Exam date', type: 'date', value: c.TargetDate}, {name: 'Score', label: 'Score', type: 'number', value: c.Score}, {name: 'Notes', label: 'Notes', type: 'textarea', value: c.Notes}], o => { put('CPA', {ID: c.ID, ...o}); if (o.Status === 'Passed') { confetti(innerWidth / 2, innerHeight / 3, 200, true); toast('' + c.Section + ' PASSED!'); } }); },
  addMilestone: () => form('Add a milestone', [{name: 'Title', label: 'What', req: true}, {name: 'Date', label: 'Date', type: 'date', req: true}, {name: 'Note', label: 'Note'}], o => put('Milestones', o)),
  editMilestone: d => { const m = D.Milestones.find(x => x.ID === d.id); form('Edit milestone', [{name: 'Title', label: 'What', value: m.Title, req: true}, {name: 'Date', label: 'Date', type: 'date', value: m.Date, req: true}, {name: 'Note', label: 'Note', value: m.Note}], o => put('Milestones', {ID: m.ID, ...o}), {onDelete: () => drop('Milestones', m.ID)}); },
  addGoal: () => goalForm({}), editGoal: d => goalForm(D.Goals.find(g => g.ID === d.id)),
  addCourse: () => courseForm({}), editCourse: d => courseForm(D.Courses.find(c => c.ID === d.id)),
  courseUp: d => { const c = D.Courses.find(x => x.ID === d.id), n = Math.min(num(c.TotalUnits), num(c.DoneUnits) + 1); put('Courses', {ID: c.ID, DoneUnits: n, Status: n >= num(c.TotalUnits) ? 'Completed' : 'In Progress'}); toast(n >= num(c.TotalUnits) ? 'Course finished!' : 'Module done '); },
  addIdea: () => ideaForm({}), editIdea: d => ideaForm(D.Ideas.find(i => i.ID === d.id)),
  delThought: d => drop('Thoughts', d.id),
  openSettings: d => settingsSheet(d.s),
  delHabit: d => { put('Habits', {ID: d.id, Active: 'No'}, true); settingsSheet('habits'); render(); },
  backupFix: (d, el) => { el.textContent = 'Backing up…'; run('backupNow').then(r => { toast(r && r.fallback ? 'Saved to My Drive · fix Drive permission (see Settings)' : 'Backup saved to your Drive'); checkBackup(); }).catch(e => { el.textContent = 'Back up now'; toast('' + (e.message || e)); }); },
  theme: d => { LS.set('sos_theme', d.v); document.documentElement.classList.toggle('light', d.v !== 'dark'); document.querySelector('meta[name=theme-color]').content = d.v === 'dark' ? '#15201A' : '#FFFFFF'; toast(d.v === 'dark' ? 'Dark theme on' : 'Light theme on'); },
  rem: d => run(d.on === '1' ? 'installTriggers' : 'removeTriggers').then(r => toast(r || 'Done')).catch(e => toast('' + (e.message || e))),
  testMail: () => run('morningBrief').then(() => toast('Test email sent')).catch(e => toast('' + (e.message || e))),
  openFocus: d => openFocus(d.id === undefined && (F.run || F.left < F.total) ? undefined : (d.id || null)), fToggle: () => fToggle(), fFinish: () => fFinish(),
  fClose: () => { document.getElementById('focus').classList.remove('show'); fPill(); if (F.run) toast('The timer keeps running. Tap it to come back'); },
  fReset: () => { if (confirm('Stop this session without logging the time?')) { fReset(); } },
  fAdj: d => fSetMinutes(F.total / 60 + Number(d.d)),
  fEdit: () => { const f = document.getElementById('fcustom'); f.classList.remove('hidden'); const i = document.getElementById('fmin'); i.value = Math.round(F.total / 60); i.focus(); i.select(); },
  fEditCancel: () => document.getElementById('fcustom').classList.add('hidden'),
  fSet: d => fSetMinutes(d.m)
};

function taskForm(x){ form(x.ID ? 'Edit task' : 'New task', [{name: 'Title', label: 'Task', value: x.Title, req: true}, {name: 'DueDate', label: 'Due date', type: 'date', value: x.ID ? x.DueDate : today()},
  {name: 'Priority', label: 'Priority', type: 'select', options: ['High', 'Medium', 'Low'], value: x.Priority || 'Medium'}, {name: 'Category', label: 'Category', type: 'select', options: ['CPA', 'Work', 'Family', 'Health', 'Finance', 'Personal', 'Course', 'Discipline', 'Idea'], value: x.Category || 'CPA'}],
  o => put('Tasks', {ID: x.ID, Status: x.Status || 'Pending', ...o}), x.ID ? {onDelete: () => drop('Tasks', x.ID)} : {}); }

function courseForm(c){ form(c.ID ? 'Edit course' : 'New course', [{name: 'Name', label: 'Course', value: c.Name, req: true}, {name: 'TotalUnits', label: 'Total modules', type: 'number', value: c.TotalUnits || 10}, {name: 'DoneUnits', label: 'Completed', type: 'number', value: c.DoneUnits || 0}, {name: 'TargetDate', label: 'Finish by', type: 'date', value: c.TargetDate}],
  o => put('Courses', {ID: c.ID, Status: c.Status || 'In Progress', ...o}), c.ID ? {onDelete: () => drop('Courses', c.ID)} : {}); }
function ideaForm(i){ form(i.ID ? 'Edit idea' : 'Capture an idea', [{name: 'Title', label: 'Idea', value: i.Title, req: true}, {name: 'Detail', label: 'Details', type: 'textarea', value: i.Detail}, {name: 'NextStep', label: 'Very next physical step', value: i.NextStep},
  {name: 'Status', label: 'Stage', type: 'select', options: ['Captured', 'Evaluating', 'In Progress', 'Implemented', 'Dropped'], value: i.Status || 'Captured'}],
  o => { put('Ideas', {ID: i.ID, Date: i.Date || today(), Impact: i.Impact || 'Medium', ...o}); if (o.Status === 'In Progress' && o.NextStep && (!i.ID || i.Status !== 'In Progress')) { put('Tasks', {Title: o.NextStep, Category: 'Idea', Priority: 'Medium', DueDate: today(), Status: 'Pending'}); toast('Next step added to today\'s tasks'); } },
  i.ID ? {onDelete: () => drop('Ideas', i.ID)} : {}); }

const qKey = d => d.slice(0, 4) + '-Q' + Math.ceil(Number(d.slice(5, 7)) / 3);

const wkKey = d => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dstr(x); };   // Monday

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = A[el.dataset.act]; if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset || !el.dataset.chg) return;
  if (el.dataset.chg === 'pickDay') { DATE = el.value || today(); render(); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'fcustom') { e.preventDefault(); document.getElementById('fcustom').classList.add('hidden'); fSetMinutes(document.getElementById('fmin').value); return; }
  const f = e.target; if (!f.dataset || !f.dataset.sub) return; e.preventDefault();
  const v = f.t ? f.t.value.trim() : ''; if (!v) return;
  if (f.dataset.sub === 'quickTask') { put('Tasks', {Title: v, DueDate: f.dataset.d, Priority: 'Medium', Category: 'CPA', Status: 'Pending'}); toast('Task added'); }
  if (f.dataset.sub === 'thought') { put('Thoughts', {Date: today(), Mood: '', Text: v}); toast('Saved'); }
  if (f.dataset.sub === 'addHabit') { put('Habits', {Name: v, Order: D.Habits.length + 1, Active: 'Yes'}, true); settingsSheet('habits'); render(); }
});
