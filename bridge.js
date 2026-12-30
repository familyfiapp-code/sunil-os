/* Sunil OS v7: private API bridge, offline-safe save queue, passcode lock */
/* ───────── server bridge (v4): private API + instant cache + offline-safe save queue ───────── */
const API = 'https://script.google.com/macros/s/AKfycbzVJrzO2Hx_eNfyhUT7XJrRcgIQqAKv8kc1TkkuQZG3FO0AW0cxzD4ZjNdDMNhMYJ0p/exec';
const LS = { get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }, del(k){ try { localStorage.removeItem(k); } catch (e) {} } };
let KEY = LS.get('sos_key') || '';
function call(fn, args, key){
  if (window.__MOCK_RUN) return Promise.resolve().then(() => window.__MOCK_RUN(fn, ...(args || [])));
  return fetch(API, {method: 'POST', body: JSON.stringify({key: key == null ? KEY : key, fn, args: args || []}), redirect: 'follow'})
    .then(r => r.json(), () => { const e = new Error('No internet connection'); e.net = true; throw e; })
    .then(j => { if (!j.ok) { const e = new Error(j.error); e.server = true; if (j.error === 'AUTH' && key == null && KEY) lockOut(); throw e; } return j.data; });
}
function run(fn, ...args){ return call(fn, args); }

let OPS = []; try { OPS = JSON.parse(LS.get('sos_q') || '[]'); } catch (e) {}
let FLUSHING = false, RETRY = 0;
const saveOps = () => LS.set('sos_q', JSON.stringify(OPS));
let CT = null;
function cacheSoon(){ clearTimeout(CT); CT = setTimeout(() => { if (D) LS.set('sos_cache', JSON.stringify(D)); }, 400); }
function setSave(state){ const el = document.getElementById('save'); el.className = 'save ' + (state || ''); el.lastChild.textContent = state === 'busy' ? 'Saving…' : state === 'err' ? (navigator.onLine === false ? 'Offline · will sync' : 'Retrying…') : 'Saved'; }
function queue(fn, ...args){ OPS.push({fn, args}); saveOps(); cacheSoon(); setSave('busy'); flush(); return Promise.resolve(); }
function flush(){
  if (FLUSHING || !OPS.length || !KEY) { if (!OPS.length) setSave(''); return; }
  FLUSHING = true; setSave('busy');
  const op = OPS[0];
  call(op.fn, op.args).then(() => { OPS.shift(); saveOps(); RETRY = 0; FLUSHING = false; if (OPS.length) flush(); else { setSave(''); if (PENDING_LOAD) load(); } },
    e => { FLUSHING = false;
      if (e && e.server && e.message !== 'AUTH') { OPS.shift(); saveOps(); toast('Could not save: ' + e.message); flush(); return; }
      if (e && e.message === 'AUTH') return;
      setSave('err'); RETRY = Math.min(RETRY + 1, 6); setTimeout(flush, 1000 * Math.pow(2, RETRY)); });
}
addEventListener('online', () => { RETRY = 0; flush(); });
const busy = () => OPS.length > 0 || SAVING > 0;
function put(sheet, obj, silent){
  const arr = D[sheet] = D[sheet] || [];
  const o = {}; Object.keys(obj).forEach(k => o[k] = obj[k] == null ? '' : String(obj[k]));
  let row = o.ID && arr.find(r => r.ID === o.ID);
  if (row) Object.assign(row, o); else { o.ID = o.ID || uid(); arr.push(o); }
  queue('upsert', sheet, o);
  if (sheet === 'Plan') calSoon();
  if (!silent) render();
  return o;
}
let CALT = null;
function calSoon(){ if (S().CalendarSync !== 'on') return; clearTimeout(CALT); CALT = setTimeout(() => { if (OPS.length) return calSoon(); run('syncCalendar').catch(() => {}); }, 15000); }
function drop(sheet, id){ D[sheet] = (D[sheet] || []).filter(r => r.ID !== id); queue('remove', sheet, id); if (sheet === 'Plan') calSoon(); render(); }
function setting(k, v){ const r = D.Settings.find(x => x.Key === k); if (r) r.Value = String(v); else D.Settings.push({Key: k, Value: String(v)}); queue('setSetting', k, v); }

function show(d){ SHEETS.forEach(n => d[n] = d[n] || []); D = d; DATE = DATE || today(); document.getElementById('boot').style.display = 'none'; render(); }
let PENDING_LOAD = false, BK = null;
function checkBackup(){ run('dataInfo').then(i => { BK = i; if (D) render(); }).catch(() => {}); }
function load(){
  if (busy()) { PENDING_LOAD = true; return Promise.resolve(); }   // never overwrite unsaved changes
  PENDING_LOAD = false;
  return run('getAll').then(d => {
    if (!d || busy()) { if (d) PENDING_LOAD = true; return; }
    LOADED_AT = Date.now(); LS.set('sos_cache', JSON.stringify(d)); if (!BK) setTimeout(checkBackup, 1500);
    if (!document.querySelector('.ov.show')) show(d); else D = Object.assign(D || {}, d);
  }).catch(e => { if (e && e.message === 'AUTH') return;
    if (D) { setSave('err'); return; }
    bootMsg('Could not load: ' + esc(e.message || e), '<button class="btn" onclick="location.reload()">Retry</button>'); });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && D && !busy() && Date.now() - LOADED_AT > 60000) load(); });

/* ───────── passcode lock ───────── */
function bootMsg(html, extra){ const b = document.getElementById('boot'); b.style.display = ''; b.innerHTML = '<div class="card lock"><svg class="l" viewBox="0 0 512 512">' + LOGO.replace(/\bLB\b/g, 'KB').replace(/\bLG\b/g, 'KG') + '</svg>' + html + (extra || '') + '</div>'; }
function lockOut(){ KEY = ''; LS.del('sos_key'); D = null; lockScreen(); }
function lockScreen(msg){
  bootMsg('<div class="muted small">Checking…</div>');
  call('status', [], '').then(st => {
    const create = !st.ready;
    if (create && !st.setupOpen) { bootMsg('<h3>Set up needed</h3><p class="small muted">Passcode setup is closed. In Apps Script, run <b>openPasscodeSetup</b>, then reload this page within 30 minutes.</p>', '<button class="btn" onclick="location.reload()">Reload</button>'); return; }
    bootMsg('<h3>' + (create ? 'Create your passcode' : 'Welcome back, Sunil') + '</h3><p class="small muted">' + (create ? 'At least 8 characters. You will type it once per device. Keep it private.' : 'Enter your passcode to unlock this device.') + '</p>' +
      '<form id="lockf"><input id="pc1" type="password" autocomplete="' + (create ? 'new-password' : 'current-password') + '" placeholder="Passcode" required minlength="' + (create ? 8 : 1) + '">' +
      (create ? '<input id="pc2" type="password" autocomplete="new-password" placeholder="Repeat passcode" required>' : '') +
      '<div id="lerr" class="small" style="color:#f87171;min-height:18px">' + esc(msg || '') + '</div><button class="btn" style="width:100%">' + (create ? 'Create & open' : 'Unlock') + '</button></form>');
    document.getElementById('pc1').focus();
    document.getElementById('lockf').onsubmit = e => { e.preventDefault();
      const a = document.getElementById('pc1').value, er = document.getElementById('lerr'), btn = e.target.querySelector('button');
      if (create && a !== document.getElementById('pc2').value) { er.textContent = 'The two passcodes do not match.'; return; }
      btn.disabled = true; btn.textContent = 'Checking…';
      call(create ? 'claim' : 'ping', [], a).then(() => { KEY = a; LS.set('sos_key', a); bootMsg('<div class="muted small">Loading your day…</div>'); flush(); load(); })
        .catch(err => { btn.disabled = false; btn.textContent = create ? 'Create & open' : 'Unlock'; er.textContent = err.message === 'AUTH' ? 'Wrong passcode.' : err.message; });
    };
  }).catch(e => bootMsg('<p>Could not reach your data: ' + esc(e.message || e) + '</p>', '<button class="btn" onclick="location.reload()">Retry</button>'));
}
function lockDevice(){ if (OPS.length && !confirm('Some changes are still saving. Lock anyway?')) return; ['sos_key', 'sos_cache', 'sos_q'].forEach(LS.del); location.reload(); }

function start(){
  setTimeout(fRestore, 0);
  if (!KEY && !window.__MOCK_RUN) return lockScreen();
  let c = null; try { c = JSON.parse(LS.get('sos_cache') || 'null'); } catch (e) {}
  if (c && c.Settings) show(c);              // instant: last-known data, then refresh
  if (OPS.length) { setSave('busy'); flush(); PENDING_LOAD = true; } else load();
}
setInterval(() => { if (D && !document.hidden) { if (DATE !== today() && DATE === addDays(today(), -1)) DATE = today(); if (TAB === 'today' && !document.querySelector('.ov.show')) render(); } }, 60000);
