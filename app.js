{
const M = Smart, $ = id => document.getElementById(id), view = $('view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem('parchi.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('parchi.' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const today = () => M.iso(new Date());
const P = window.Phone || null; // the Android app's bridge: storage, microphone, reminders
const W = typeof SITE === 'undefined' ? null : SITE; // the website's extras: sign-in, sync, speaking (site.js)
const ear = P || W?.ear;

/* ---------- themes: each starts from a cover colour and a button colour; the rest is mixed from them ---------- */
const THEMES = { ledger: ['Ledger red', '#b01f27', '#ffc02e'], indigo: ['Indigo', '#2747a6', '#ffd24a'], sea: ['Sea', '#0b666f', '#ffb877'], forest: ['Forest', '#1f6141', '#ffd75e'], jamun: ['Jamun', '#63308f', '#ffb6d3'], rose: ['Rose', '#b0265f', '#ffd6b0'], saffron: ['Saffron', '#b3440a', '#ffe28c'], night: ['Night black', '#17191d', '#5fe0bd', 'dark'], paper: ['Plain paper', '#efeeea', '#1d1d1b', 'light'] };
const look = { theme: 'ledger', mode: 'auto', ...ls.get('look', {}) }; if (!THEMES[look.theme]) look.theme = 'ledger';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => '#' + rgb(a).map((x, i) => Math.round(x * (1 - k) + rgb(b)[i] * k).toString(16).padStart(2, '0')).join('');
function palette(id, dark) {
  const [, c, g, only] = THEMES[id]; if (only) dark = only === 'dark';
  if (id === 'paper') return { dark, bg: '#ffffff', ink: '#1d1d1b', soft: '#62615c', line: '#dcdbd5', tint: '#f6f5f2', red: '#8a3b12', cover: c, deep: '#e0dfd9', gold: g, gink: '#ffffff', on: '#1d1d1b', pale: '#45443f', pop: '#8a3b12' };
  if (id === 'night') return { dark, bg: '#000000', ink: '#eceef0', soft: '#a2a8b0', line: '#2c3036', tint: '#121417', red: g, cover: c, deep: '#25292f', gold: g, gink: '#06241c', on: '#ffffff', pale: '#c4cad1', pop: g };
  const bg = dark ? mix(c, '#121212', .88) : '#ffffff', ink = dark ? mix(c, '#ffffff', .91) : mix(c, '#101010', .8), cover = dark ? mix(c, '#000000', .3) : c;
  return { dark, bg, ink, soft: mix(ink, bg, .3), line: mix(bg, dark ? '#ffffff' : c, dark ? .17 : .18), tint: mix(bg, dark ? '#ffffff' : c, dark ? .06 : .07), red: dark ? mix(c, '#ffffff', .56) : c, cover, deep: mix(cover, '#000000', .24), gold: g, gink: mix(c, '#0c0c0c', .8), on: '#ffffff', pale: mix(c, '#ffffff', .87), pop: mix(g, '#ffffff', .3) };
}
const night = matchMedia('(prefers-color-scheme:dark)'), root = document.documentElement;
function paint() {
  const sys = root.dataset.theme ? root.dataset.theme === 'dark' : night.matches, p = palette(look.theme, look.mode === 'auto' ? sys : look.mode === 'dark');
  for (const k in p) if (k !== 'dark') root.style.setProperty('--' + k, p[k]);
  root.style.setProperty('--dark', p.dark ? '#33302f' : p.ink); root.style.colorScheme = p.dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', p.cover);
  window.Phone?.look?.(p.cover, look.theme === 'paper', p.bg);
  $('themes').innerHTML = Object.entries(THEMES).map(([id, [n]]) => { const x = palette(id, p.dark); return `<button data-act="theme" data-v="${id}" aria-pressed="${id === look.theme}"><i style="background:${x.cover};--pg:${x.bg};--bt:${x.gold}"></i>${n}</button>`; }).join('');
  $('modes').innerHTML = THEMES[look.theme][3] ? '' : [['auto', 'Match phone'], ['light', 'Light'], ['dark', 'Dark']].map(([v, n]) => `<button data-act="mode" data-v="${v}" aria-pressed="${look.mode === v}">${n === 'Match phone' && !window.Phone ? 'Match device' : n}</button>`).join('');
}
night.addEventListener('change', paint); new MutationObserver(paint).observe(root, { attributes: true, attributeFilter: ['data-theme'] }); paint();

/* ---------- HH:MM fields: 24-hour, any minute; "6:30 pm" is understood too ---------- */
function hm(v) {
  v = v.trim().toLowerCase(); const m = v.match(/^(\d{1,2})[:.]?(\d{2})?\s*([ap])?\.?m?\.?$/) || v.match(/^(\d{1,2})[:.](\d{1,2})$/); if (!m) return null;
  let h = +m[1], n = +(m[2] || 0); if (/^\d{3}$/.test(v)) { h = +v[0]; n = +v.slice(1); }
  if (m[3]) { if (h < 1 || h > 12) return null; h = h % 12 + (m[3] === 'p' ? 12 : 0); }
  return h < 24 && n < 60 ? String(h).padStart(2, '0') + ':' + String(n).padStart(2, '0') : null;
}
function hmLook(e) { const v = e.value.trim(), t = v && hm(v), s = e.nextElementSibling; e.setCustomValidity(v && !t ? 'Write the time as HH:MM, for example 18:30' : ''); if (s?.className === 'hint') s.textContent = t ? M.clock(t) : v.length > 3 ? 'Use HH:MM, like 18:30' : ''; return t; }
document.addEventListener('input', e => { if (!e.target.matches('.hm')) return; if (/^\d{4}$/.test(e.target.value)) e.target.value = e.target.value.slice(0, 2) + ':' + e.target.value.slice(2); hmLook(e.target); }, true);
document.addEventListener('change', e => { if (!e.target.matches('.hm')) return; const t = hmLook(e.target); if (t) e.target.value = t; }, true);

/* ---------- storage: the signed-in person's private cloud space, or this browser ---------- */
const S = { tasks: new Map(), notes: new Map() };
const sending = {}; let mode = 'connecting', cols = null, saves = null, slow = false;
const got = { tasks: false, notes: false }, stale = { tasks: true, notes: true };
const pending = new Map(), failed = new Set(); // "tasks/id" -> newest value waiting to be saved
const ready = () => mode === 'local' || (mode === 'cloud' && got.tasks && got.notes);

function put(kind, item) { item = { ...item, updated: Date.now() }; S[kind].set(item.id, item); store(kind, item.id, item); return item; }
function drop(kind, id) { S[kind].delete(id); store(kind, id, null); }
function store(kind, id, val) {
  if (P) { savePhone(); return; }
  if (mode === 'local') { if (!ls.set('local', { tasks: [...S.tasks.values()], notes: [...S.notes.values()] })) toast('This browser is not letting the app save. Copy anything important before closing.'); return; }
  const k = kind + '/' + id, idle = !pending.has(k); pending.set(k, val); if (idle || failed.has(k)) { failed.delete(k); flush(k); } status();
}
async function flush(k) {
  const [kind, id] = k.split('/');
  while (pending.has(k)) {
    const v = pending.get(k);
    try { const ref = cols[kind].doc(id); await (v ? ref.set(v) : ref.delete()); }
    catch (e) {
      if (e?.code === 'unavailable' && !flush[k]) { flush[k] = 1; await new Promise(r => setTimeout(r, 900 + Math.random() * 900)); continue; }
      delete flush[k]; failed.add(k); status();
      toast(e?.code === 'quota_exceeded' ? 'Your storage is full. Delete some old notes, then try again.' : 'That change is not saved yet. Press “Not saved” at the top to try again.'); return;
    }
    delete flush[k]; if (pending.get(k) === v) pending.delete(k);
  }
  status();
}
function status() {
  if (P) { $('add').disabled = !box.value.trim(); return; }
  const el = $('sync'), n = failed.size;
  el.textContent = n ? `Not saved (${n}) · retry` : mode === 'connecting' ? (slow ? 'Still connecting' : 'Connecting…') : mode === 'local' ? (W ? (W.ok ? 'Sign in to sync' : 'Saved on this device') : 'Saved in this browser only') : W && !navigator.onLine ? 'Offline' : pending.size || sending.tasks || sending.notes ? 'Saving…' : stale.tasks || stale.notes ? (slow ? 'May be out of date' : 'Syncing…') : 'Synced';
  el.disabled = !n && !(W?.ok && mode === 'local'); el.style.opacity = 1;
  $('add').disabled = !ready() || !$('box').value.trim();
}
function goLocal() {
  if (mode !== 'connecting') return; mode = 'local';
  const d = ls.get('local', {}); for (const k of ['tasks', 'notes']) for (const x of d[k] || []) S[k].set(x.id, x);
  status(); bars(); render();
}
/* ---------- Android app ---------- */
const cfg = { lang: 'en-IN', lead: 0, daily: '08:00', kind: 'notify', ...ls.get('cfg', {}) };
let sv; function savePhone() {
  if (!P.save(JSON.stringify({ tasks: all('tasks'), notes: all('notes') }))) toast('The phone did not save that. Check its free storage.');
  clearTimeout(sv); sv = setTimeout(remind, 150);
}
// The phone gets a plain list of times and texts, so reminders fire even when the app is closed
function remind() {
  const now = Date.now(), items = [], open = all('tasks').filter(t => !t.done), T = today();
  for (const t of open) if (t.due && (t.time || t.remind) && t.alert !== 'off') {
    let x = t; for (let i = 0; i < (t.repeat ? 7 : 1); i++) {
      const at = M.toDate(x.due); at.setMinutes(t.remind ? M.mins(t.remind) : M.mins(t.time) - cfg.lead);
      if (+at > now) items.push({ id: t.id, due: x.due, at: +at, title: t.title, text: !t.time ? 'Due today' : (t.remind ? t.remind === t.time : !cfg.lead) ? 'Due now' : `At ${M.clock(t.time)}`, alarm: (t.alert || cfg.kind) === 'alarm' });
      if (t.repeat) x = { ...t, due: M.nextRepeat(x, M.toDate(x.due)) };
    }
  }
  if (cfg.daily) for (let i = 0; i < 7; i++) {
    const d = M.addDays(new Date(), i), day = M.iso(d); d.setMinutes(M.mins(cfg.daily)); if (+d <= now) continue;
    const due = open.filter(t => t.due === day || (t.repeat === 'daily' && t.due < day)), old = open.filter(t => t.due && t.due < day && !t.repeat && t.due <= T);
    if (due.length || old.length) items.push({ id: 'daily', due: day, at: +d, title: [due.length && `${M.plural(due.length, 'task')} for today`, old.length && `${old.length} overdue`].filter(Boolean).join(', '), text: due.concat(old).sort(order).slice(0, 4).map(t => t.title).join(', ') });
  }
  P.schedule(JSON.stringify({ items: items.sort((a, b) => a.at - b.at).slice(0, 300), open: open.map(t => t.id) }));
}
// "Done" pressed on a notification while the app was closed or behind another one
function takeDone() { let n = 0; for (const { id, due } of JSON.parse(P.takeDone() || '[]')) { const t = S.tasks.get(id); if (t && !t.done && t.due <= due) { put('tasks', t.repeat ? { ...t, due: M.nextRepeat(t), lastDone: Date.now() } : { ...t, done: true, doneAt: Date.now() }); n++; } } return n; }
const speech = { cb: {}, want: false,
  onPartial(f) { this.cb.p = f; }, onFinal(f) { this.cb.f = f; }, onState(f) { this.cb.s = f; },
  async start(long) { clearTimeout(this.t); this.quit = false; this.want = !!long; this.miss = 0; ear.listen(cfg.lang, !!long); }, async stop() { this.want = false; this.quit = true; ear.stopListening(); clearTimeout(this.t); this.t = setTimeout(() => this.cb.s?.({ state: 'idle' }), 2500); } };
window.phoneSpeech = (kind, text) => {
  const c = speech.cb, end = () => { clearTimeout(speech.t); speech.want = false; c.s?.({ state: 'idle' }); };
  if (kind === 'ready') return c.s?.({ state: 'listening' });
  if (kind === 'partial') return c.p?.({ text });
  if (kind === 'final') { if (text) { speech.miss = 0; c.f?.({ text }); } }
  else if (kind === 'none' || (text === 'other' && speech.want)) speech.miss++;
  else { end(); return toast({ denied: P ? 'KaaryaLekhaa needs microphone permission. Allow it in Settings, Apps, KaaryaLekhaa, Permissions.' : 'Allow the microphone for this site: tap the icon beside the web address, then Permissions.', missing: 'This phone has no speech service. Install or update “Speech Recognition and Synthesis from Google” in the Play Store.', network: 'Speech needs internet here. Connect, or download the offline language in Google’s voice settings.', lang: 'This language is not available on your phone’s speech service. Try the other one.' }[text] || 'Listening stopped. Please try again.'); }
  if (speech.want && speech.miss < 2) return setTimeout(() => speech.want && ear.listen(cfg.lang, true), 150);
  const heard = kind === 'final' || !speech.miss || speech.want; end(); if (!heard && !speech.quit) toast('I did not hear anything. Tap the mic and speak.');
};
window.phoneBack = () => { const o = ['dlg', 'set', 'rs'].find(i => $(i).open); if (o) $(o).close(); else if (noteId) { leave(); render(); } else if (cur !== 'today') { cur = 'today'; render(); } else return 'exit'; return 'stay'; };
window.phoneResume = () => { if (takeDone()) render(); bars(); perm(); refresh(); };
window.phonePause = () => { if (micOn) speech.stop(); saveNote(); };
window.phoneSaved = ok => toast(ok ? 'Backup saved' : 'The backup was not saved.');
function perm() { const a = P.notifyState(); $('c-state').textContent = a === 'on' ? 'Notifications are on.' : 'Notifications are off, so reminders cannot appear.'; $('c-allow').hidden = a === 'on'; $('c-full').hidden = P.fullState() === 'on'; }
window.phonePerm = perm;
function startPhone() {
  mode = 'local'; let d = {}; try { d = JSON.parse(P.load() || '{}'); } catch { toast('The saved lists could not be read. Restore a backup if you have one.'); }
  for (const k of ['tasks', 'notes']) for (const x of d[k] || []) S[k].set(x.id, x);
  saves = { save: async ({ filename, data }) => P.saveFile(filename, data) };
  $('sync').hidden = true; $('lang').hidden = false; langs(); setupMic(speech); takeDone(); perm(); bars(); preview(); render(); remind();
  for (const k of ['kind', 'lead', 'daily']) { const e = $('c-' + k); e.value = cfg[k]; if (k === 'daily') hmLook(e); e.onchange = () => { if (k === 'daily' && e.value && !hm(e.value)) return e.reportValidity(); cfg[k] = k === 'lead' ? Math.min(1440, Math.max(0, Math.round(+e.value) || 0)) : e.value; if (k === 'lead') e.value = cfg.lead; ls.set('cfg', cfg); remind(); }; }
}
/* ---------- website ---------- */
async function startSite() {
  saves = W; W.late = e => toast('One change was not accepted. ' + W.why(e));
  if (ear) { $('lang').hidden = false; langs(); setupMic(speech); }
  let u = null; try { u = await W.start(); } catch { toast('Sync could not load. Your lists on this device still work.'); }
  if (mode === 'connecting') { if (u) { cols = { tasks: W.list(u.uid, 'tasks'), notes: W.list(u.uid, 'notes') }; listen(); } else goLocal(); }
  $('acc').hidden = !W.ok; $('a-in').hidden = !!u; $('a-out').hidden = !u;
  $('a-who').textContent = u ? `Signed in as ${u.email || u.displayName}. Your lists are in your account.` : 'Sign in to keep the same lists on your phone and computer.';
}
addEventListener('online', status); addEventListener('offline', status);
function langs() { const h = cfg.lang === 'hi-IN'; $('lang').textContent = h ? 'हिन्दी' : 'English'; $('lang').setAttribute('aria-label', 'Speaking language: ' + (h ? 'Hindi' : 'English') + '. Tap to change'); }

async function connect() {
  if (P) return startPhone();
  if (W) return startSite();
  const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
  setTimeout(() => { if (!ready() || stale.tasks || stale.notes) { slow = true; status(); bars(); if (!ready()) render(); } }, 10000);
  use('downloads').then(d => { saves = d; });
  use('dictation').then(setupMic);
  const [db, user] = await Promise.all([use('db'), use('user')]);
  const id = db && user ? await user.id().catch(() => null) : null;
  if (!id) return goLocal();
  if (mode === 'local') return; // they chose to carry on in this browser
  const base = 'data/users/' + id + '/lists/';
  cols = { tasks: db.collection(base + 'tasks'), notes: db.collection(base + 'notes') }; listen();
}
function listen() {
  mode = 'cloud'; status();
  for (const kind of ['tasks', 'notes']) { const take = (snap, again) => {
    clearTimeout(listen[kind]); if (snap.metadata.fromCache && snap.empty && !got[kind] && !again) { if (W) listen[kind] = setTimeout(take, navigator.onLine ? 6000 : 300, snap, true); return; } // not an answer yet
    const next = new Map(snap.docs.map(d => [d.id, { ...d.data(), id: d.id }]));
    for (const [k, v] of pending) { const [kd, i] = k.split('/'); if (kd === kind) v ? next.set(i, v) : next.delete(i); }
    const first = !got[kind]; S[kind] = next; got[kind] = true; stale[kind] = snap.metadata.fromCache;
    if (!stale.tasks && !stale.notes) slow = false;
    sending[kind] = !!snap.metadata.hasPendingWrites; status(); if (ready() && (first || !W || snap.docChanges().length)) { refresh(); if (first) bars(); }
  }; cols[kind].onSnapshot(s => take(s), e => { stale[kind] = true; slow = true; status(); if (!got[kind]) view.innerHTML = '<div class="empty"><h3>Your lists could not be opened</h3><p>' + (W ? esc(W.why(e)) + ' ' : '') + 'Reload the page to try again. Nothing has been deleted.</p></div>'; }); }
}

/* ---------- messages ---------- */
let tt; function toast(msg, undo) {
  const t = $('toast'); t.textContent = ''; const s = document.createElement('span'); s.textContent = msg; t.append(s);
  const b = document.createElement('button'); b.textContent = undo ? 'Undo' : 'OK'; b.onclick = () => { t.hidden = true; undo?.(); }; t.append(b);
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, undo ? 8000 : 6000);
}
const quiet = new Set(ls.get('quiet', []));
function bars() {
  const h = [], loc = ls.get('local', {}), n = (loc.tasks?.length || 0) + (loc.notes?.length || 0);
  if (mode === 'connecting' && slow) h.push('<p>Your account is taking a while to connect.</p><button data-act="local">Use this browser for now</button>');
  if (mode === 'local' && !P && !W) h.push('<p>Not signed in, so nothing syncs. Your lists stay in this browser.</p>');
  if (mode === 'cloud' && ready() && n) h.push(`<p>${M.plural(n, 'item')} saved earlier in this browser ${n === 1 ? 'is' : 'are'} not in your account.</p><button data-act="lift">Move to my account</button>`);
  const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
  for (const t of S.tasks.values()) if (!t.done && t.due === today() && t.time && M.mins(t.time) <= m && m - M.mins(t.time) < 60 && !quiet.has(t.id + t.due + t.time))
    h.push(`<p><b>${esc(t.title)}</b>, due at ${M.clock(t.time)}</p><button data-act="tick" data-id="${esc(t.id)}">Done</button><button data-act="snooze" data-id="${esc(t.id)}">In 15 min</button><button data-act="hush" data-k="${esc(t.id + t.due + t.time)}">Dismiss</button>`);
  const html = h.map(x => `<div class="note-bar"><div class="wrap">${x}</div></div>`).join(''); if (bars.last !== html) $('bars').innerHTML = bars.last = html;
}

/* ---------- capture ---------- */
const box = $('box'); let parsed = [], ring = false;
const REP = { daily: 'every day', weekdays: 'weekdays', weekly: 'every week', monthly: 'every month', yearly: 'every year' }, PRI = { 3: 'high priority', 2: 'important', 1: 'low priority' };
const facts = t => [t.due && M.nice(t.due), t.time && M.clock(t.time), t.repeat && REP[t.repeat], PRI[t.priority], t.minutes && t.minutes + ' min', P && t.remind && 'reminder ' + M.clock(t.remind), P && t.alert === 'alarm' && 'alarm', ...(t.tags || []).map(x => '#' + x)].filter(Boolean);
const TRY = ['Pay electricity bill tomorrow 6pm', 'Kal subah 9 baje doctor appointment', 'Study 2 hours every day #exam', 'Call Ravi friday and book train tickets urgent'];
function preview() {
  const v = box.value; ls.set('draft', v); box.style.height = 'auto'; box.style.height = Math.min(200, Math.max(54, box.scrollHeight)) + 'px';
  parsed = v.trim() ? M.parseMany(v) : []; if (ring) for (const t of parsed) if (t.time) t.alert = 'alarm'; $('add').textContent = parsed.length > 1 ? 'Add ' + parsed.length : 'Add';
  $('pv').innerHTML = parsed.length ? parsed.slice(0, 8).map(t => `<div class="slip"><b>${esc(t.title)}</b> ${facts(t).map(f => `<span>${esc(f)}</span>`).join('') || '<span>no date</span>'}</div>`).join('') + (parsed.length > 8 ? `<p>and ${parsed.length - 8} more</p>` : '') + '<div class="row"><button type="button" data-act="asnote">Save as a note instead</button>' + (P && parsed.some(t => t.time) && cfg.kind !== 'alarm' ? `<button type="button" data-act="ring" aria-pressed="${ring}">${ring ? 'Alarm is on' : 'Ring an alarm'}</button>` : '') + '</div>'
    : ready() && !S.tasks.size && !S.notes.size ? '<div class="row">' + TRY.map(x => `<button type="button" data-act="try">${esc(x)}</button>`).join('') + '</div>' : '';
  status();
}
box.oninput = preview;
box.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); $('cap').requestSubmit(); } };
const make = (t, extra) => put('tasks', { id: uid(), title: t.title, due: t.due || null, time: t.time || null, priority: t.priority || 0, tags: t.tags || [], repeat: t.repeat || null, minutes: t.minutes || null, alert: t.alert || null, remind: null, notes: '', done: false, created: Date.now(), ...(t.repeat && t.due && { dom: M.toDate(t.due).getDate() }), ...extra });
$('cap').onsubmit = e => {
  e.preventDefault(); if (!ready() || !box.value.trim()) return;
  preview(); if (!parsed.length) return;
  const made = parsed.map(t => make(t)); clearBox(); if (P && made.some(t => t.time) && P.notifyState() !== 'on') P.askNotify(); render(); bars();
  toast(made.length > 1 ? `${made.length} tasks added` : `Added${made[0].due ? ' for ' + M.nice(made[0].due) : ''}`, () => { made.forEach(t => drop('tasks', t.id)); render(); });
};
function clearBox() { if (micOn && into === 'box') mic.stop().catch(() => {}); sink = null; ring = false; box.value = ''; settled = ''; preview(); }

let mic = null, settled = '', micOn = false, sink = null, into = null;
const micLook = () => { for (const i of ['mic', 'mic2']) if ($(i)) { const me = micOn && (i === 'mic2') === (into === 'note'); $(i).setAttribute('aria-pressed', me); if (i === 'mic2') $(i).textContent = me ? 'Stop' : 'Speak'; } if (ear) $('hear').hidden = !micOn; };
let talk = () => toast('The microphone is not ready yet.');
function setupMic(d) {
  if (!d) return; mic = d; const b = $('mic'); b.hidden = false; if ($('mic2')) $('mic2').hidden = false;
  const show = x => sink?.((settled + (settled && !/\s$/.test(settled) ? ' ' : '') + x));
  talk = (to, base, fn, long) => { if (micOn) { const same = into === to; d.stop().catch(() => {}); if (same) return; } into = to; settled = base; sink = fn; (ear ? d.start(long) : d.start()).catch(e => { if (e?.code === 'not_granted') { b.hidden = true; toast('The microphone is off for this page. You can still type.'); } else if (e?.code !== 'dismissed') toast('Listening did not start. Try again, or use the mic on your keyboard.'); }); };
  d.onPartial(({ text }) => show(text)); d.onFinal(({ text }) => { settled = settled + (settled && !/\s$/.test(settled) ? ' ' : '') + text.trim(); sink?.(settled); });
  d.onState(({ state }) => { micOn = state === 'listening'; micLook(); });
  b.onclick = () => talk('box', box.value.trim(), x => { box.value = x.trimStart(); preview(); });
}

/* ---------- views ---------- */
const VIEWS = ['today', 'tasks', 'notes', 'ask'];
let cur = 'today', noteId = null, q = { tasks: '', notes: '', ask: '' }, tag = '', showDone = false, late = false;
const pl = { from: '09:00', to: '21:00', ...ls.get('plan', {}) }; let planTomorrow = new Date().getHours() >= 21;
const taskRow = (t, extra = '', brief) => {
  const over = !t.done && t.due && t.due < today(), f = facts(brief ? { ...t, due: null, time: null, priority: 0 } : t);
  const info = f.map((x, i) => i === 0 && over && !brief ? `<em>${esc(x)}</em>` : esc(x)).join(' · ');
  return `<li class="task p${+t.priority || 0}${t.done ? ' done' : ''}"><button class="tick" data-act="tick" data-id="${esc(t.id)}" aria-label="${t.done ? 'Reopen' : 'Finish'} ${esc(t.title)}"><i></i></button><button class="body" data-act="edit" data-id="${esc(t.id)}"><b>${esc(t.title)}</b>${info || extra ? `<small>${[info, extra].filter(Boolean).join(' · ')}</small>` : ''}</button></li>`;
};
const order = (a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.time || '99').localeCompare(b.time || '99') || (b.priority || 0) - (a.priority || 0) || a.created - b.created;
const all = k => [...S[k].values()];

const draw = {
  today() {
    const now = new Date(), day = planTomorrow ? M.iso(M.addDays(now, 1)) : today(), nm = now.getHours() * 60 + now.getMinutes();
    const from = planTomorrow ? M.mins(pl.from) : Math.max(M.mins(pl.from), nm), to = M.mins(pl.to), open = all('tasks').filter(t => !t.done && !(planTomorrow && t.due === today() && (t.time || t.repeat)));
    const { blocks, left } = M.planDay(open, { day, from, to });
    const d = M.toDate(day).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    const why = w => esc((planTomorrow ? w.replace('one day late', 'left from today') : w).replace('due that day', planTomorrow ? 'due tomorrow' : 'due today').replace('due the day after', planTomorrow ? 'due the next day' : 'due tomorrow'));
    return `<div class="head"><h2>${d}</h2><label class="fld">Free from<input class="hm" inputmode="numeric" maxlength="8" placeholder="HH:MM" autocomplete="off" id="p-from" value="${pl.from}"></label><label class="fld">Until<input class="hm" inputmode="numeric" maxlength="8" placeholder="HH:MM" autocomplete="off" id="p-to" value="${pl.to}"></label></div>
    <div class="chips"><button data-act="day" data-v="" aria-pressed="${!planTomorrow}">Today</button><button data-act="day" data-v="1" aria-pressed="${planTomorrow}">Tomorrow</button></div>` +
    (blocks.length ? `<div class="tl">${blocks.map(b => `<div class="${b.fixed ? 'fix' : ''}"><time>${M.clock(M.hhmm(b.start % 1440))}</time><ul class="cell" style="--h:${Math.min(150, 40 + b.m * .6)}px">${taskRow(b.t, `${b.t.minutes ? '' : 'about ' + b.m + ' min, '}${b.fixed ? 'fixed time' : why(b.why)}${b.clash ? ' · <em>overlaps the one before</em>' : ''}`, true)}</ul></div>`).join('')}</div>`
      : `<div class="empty"><h3>${!open.length ? 'Nothing to plan yet' : from >= to ? 'Your free time is over' : 'No task fits this day'}</h3><p>${!open.length ? 'Write a task at the top the way you would say it. KaaryaLekhaa reads the date and time, then lays out your day here, most important first.' : from >= to ? 'Set a later “Until” time, or plan tomorrow.' : 'Make the free time longer, or shorten a task by opening it.'}</p></div>`) +
    (left.length ? `<section class="grp"><h3>Did not fit <span>${left.length}</span></h3><ul>${left.sort((a, b) => b.n - a.n).map(o => taskRow(o.t, why(o.why), true)).join('')}</ul></section>` : '') +
    '';
  },
  tasks() {
    const now = new Date(), T = today(), t1 = M.iso(M.addDays(now, 1)), w = M.iso(M.addDays(now, 7)), qs = q.tasks.toLowerCase();
    const ts = all('tasks').filter(t => (!tag || t.tags?.includes(tag)) && (!qs || (t.title + ' ' + (t.notes || '') + ' #' + (t.tags || []).join(' #')).toLowerCase().includes(qs)));
    const o = ts.filter(t => !t.done).sort(order), done = ts.filter(t => t.done).sort((a, b) => b.doneAt - a.doneAt), tags = [...new Set(all('tasks').filter(t => !t.done).flatMap(t => t.tags || []))].sort();
    const G = [['Overdue', t => t.due && t.due < T], ['Today', t => t.due === T], ['Tomorrow', t => t.due === t1], ['Next 7 days', t => t.due > t1 && t.due <= w], ['Later', t => t.due > w], ['No date', t => !t.due]];
    return `<div class="head"><h2>Tasks</h2><input id="s-tasks" type="search" placeholder="Search tasks" aria-label="Search tasks" value="${esc(q.tasks)}" style="flex:1 1 220px"></div>` +
      (tags.length ? `<div class="chips"><button data-act="tag" data-v="" aria-pressed="${!tag}">All</button>${tags.map(x => `<button data-act="tag" data-v="${esc(x)}" aria-pressed="${tag === x}">#${esc(x)}</button>`).join('')}</div>` : '') +
      (o.length ? '' : `<div class="empty"><h3>${qs || tag ? 'No open task matches' : 'No open tasks'}</h3><p>${qs || tag ? 'Try another word or tag.' : 'Add one at the top of the page.'}</p></div>`) +
      G.map(([n, f]) => { const g = o.filter(f); return g.length ? `<section class="grp"><h3>${n} <span>${g.length}</span></h3><ul>${g.map(t => taskRow(t)).join('')}</ul></section>` : ''; }).join('') +
      (done.length ? `<section class="grp"><button class="plain" data-act="showdone" aria-expanded="${showDone}">${showDone ? 'Hide' : 'Show'} ${M.plural(done.length, 'finished task')}</button>${showDone ? `<ul>${done.slice(0, 200).map(t => taskRow(t)).join('')}</ul><button class="plain" data-act="cleardone">Delete all finished</button>` : ''}</section>` : '') +
      `<div class="row" style="margin-top:34px"><button data-act="backup">Download a backup</button><button data-act="restore">Restore a backup</button></div>`;
  },
  notes() {
    const qs = q.notes.toLowerCase(), ns = all('notes').filter(n => !qs || (n.title + ' ' + n.text + ' #' + (n.tags || []).join(' #')).toLowerCase().includes(qs)).sort((a, b) => !!b.pin - !!a.pin || b.updated - a.updated);
    return `<div class="head"><h2>Notes</h2><input id="s-notes" type="search" placeholder="Search notes" aria-label="Search notes" value="${esc(q.notes)}" style="flex:1 1 200px"><button class="go" data-act="newnote">New note</button>${mic ? '<button data-act="saynote">Speak a note</button>' : ''}</div>` +
      (ns.length ? `<div class="cards">${ns.map(n => `<button class="card" data-act="open" data-id="${esc(n.id)}"><h3>${esc(n.title || 'Untitled note')}</h3><p>${esc((n.text || '').slice(0, 260))}</p><small>${n.pin ? 'Pinned · ' : ''}${esc([M.nice(M.iso(new Date(n.updated))), ...(n.tags || []).map(x => '#' + x)].join(' · '))}</small></button>`).join('')}</div>`
        : `<div class="empty"><h3>${qs ? 'No note matches' : 'No notes yet'}</h3><p>${qs ? 'Try another word.' : 'Paste meeting notes or write freely. Then KaaryaLekhaa can summarise them, tidy them, and pull out the tasks.'}</p></div>`);
  },
  ask() {
    return `<h2>Ask your tasks and notes</h2><form id="af" class="row" style="margin-top:14px;flex-wrap:nowrap"><input id="s-ask" aria-label="Your question" placeholder="When is my dentist appointment?" value="${esc(q.ask)}"><button class="go">Ask</button></form>
    <div class="chips">${['What should I do first?', 'What is due this week?', 'What is overdue?', 'What did I finish this week?'].map(x => `<button data-act="askq">${x}</button>`).join('')}</div><div id="ans" aria-live="polite">${answer()}</div>`;
  }
};
function answer() {
  if (!q.ask.trim()) return '<p class="soft" style="font-size:17px;font-weight:400">It finds the matching lines you wrote and shows where they came from. It does not make up answers.</p>';
  const a = M.ask(q.ask, all('tasks'), all('notes'));
  return `<p>${esc(a.text)}</p>` + (a.tasks.length ? `<ul>${a.tasks.map(t => taskRow(t)).join('')}</ul>` : '') + a.passages.map(p => `<button class="quote" data-act="open" data-id="${esc(p.note.id)}">${esc(p.text)}<br><small class="soft">${esc(p.note.title || 'Untitled note')}</small></button>`).join('');
}
function render() {
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.body.classList.toggle('ed', !!(cur === 'notes' && noteId && ready()));
  if (!ready()) { view.innerHTML = `<p class="soft">${slow ? 'Still trying to reach your lists. Check your internet connection.' : 'Opening your lists…'}</p>`; return; }
  if (cur === 'notes' && noteId) return editor();
  const f = document.activeElement, id = view.contains(f) && f.id, pos = id && f.type !== 'time' && f.selectionStart;
  view.innerHTML = draw[cur](); if (id && $(id)) { $(id).focus(); try { if (pos != null) $(id).setSelectionRange(pos, pos); } catch {} }
  if (!box.value) preview();
}
// data changed underneath: never redraw a field someone is typing in
function refresh() {
  bars();
  if (cur === 'notes' && noteId && $('nx')) {
    const n = S.notes.get(noteId); if (!n) { noteId = null; toast('This note was deleted on another device.'); return render(); }
    if (!dirty && !pending.has('notes/' + noteId)) for (const [i, k] of [['nt', 'title'], ['nx', 'text']]) if ($(i) !== document.activeElement && $(i).value !== (n[k] || '')) $(i).value = n[k] || '';
    return;
  }
  if (view.contains(document.activeElement) && document.activeElement.matches('input')) { late = true; return; }
  render();
}
view.addEventListener('focusout', () => setTimeout(() => { if (late && !(view.contains(document.activeElement) && document.activeElement.matches('input'))) { late = false; if (!noteId) render(); } }, 250));

/* ---------- note editor ---------- */
let dirty = false, nt, found = [];
const tagsIn = s => [...new Set([...s.matchAll(/(?:^|\s)#([\p{L}\p{N}_-]*\p{L}[\p{L}\p{N}_-]*)/gu)].map(m => m[1].toLowerCase()))];
function editor() {
  const n = S.notes.get(noteId); if (!n) { noteId = null; return render(); }
  view.innerHTML = `<div class="edtop"><button data-act="back" aria-label="Back to all notes">Back</button><span style="flex:1"></span><button class="plain" data-act="pin">${n.pin ? 'Unpin' : 'Pin'}</button><button class="plain" data-act="delnote">Delete</button><button class="go" data-act="savenote">${n.title || n.text ? 'Update' : 'Save'}</button></div>
  <input id="nt" aria-label="Note title" placeholder="Title" maxlength="200">
  <div class="tools"><button id="mic2" data-act="say" aria-pressed="false" ${mic ? '' : 'hidden'}>Speak</button><button data-act="find">Find tasks</button><button data-act="sum">Summarise</button><button data-act="tidy">Tidy up</button></div><div id="out" hidden aria-live="polite"></div>
  <textarea id="nx" aria-label="Note" placeholder="Write or paste here. Add #tags anywhere."></textarea><p id="nst" role="status"></p>`;
  $('nt').value = n.title || ''; $('nx').value = n.text || ''; dirty = false;
  $('nt').oninput = $('nx').oninput = () => { dirty = true; $('nst').textContent = 'Not saved yet'; clearTimeout(nt); nt = setTimeout(saveNote, 1500); };
}
function saveNote() {
  clearTimeout(nt); if (!dirty || !noteId || !$('nx')) return; dirty = false; const n = S.notes.get(noteId); if (!n) return;
  const text = $('nx').value; if (new Blob([text]).size > 240000) { dirty = true; return toast('This note is too long to save. Split it into two notes.'); }
  put('notes', { ...n, title: $('nt').value.trim(), text, tags: tagsIn(text) }); $('nst').textContent = 'Saved'; return true;
}
function openNote(id) { if (noteId) leave(); noteId = id; if (cur !== 'notes') { cur = 'notes'; try { location.hash = 'notes'; } catch {} } render(); scrollTo(0, 0); }
function newNote(text = '') { const n = put('notes', { id: uid(), title: '', text, tags: tagsIn(text), pin: false, created: Date.now() }); return n; }
const out = h => { const o = $('out'); o.innerHTML = h + '<div class="row" style="margin-top:8px"><button data-act="closeout">Close</button></div>'; o.hidden = false; return o; };

/* ---------- actions ---------- */
let edId = null;
function tick(t) {
  const before = { ...t };
  if (t.done) put('tasks', { ...t, done: false, doneAt: null });
  else if (t.repeat) { const due = M.nextRepeat(t); put('tasks', { ...t, due, lastDone: Date.now() }); toast(`Done. Next one is ${M.nice(due)}`, () => { put('tasks', before); render(); }); }
  else { put('tasks', { ...t, done: true, doneAt: Date.now() }); toast('Done', () => { put('tasks', before); render(); }); }
  render(); bars();
}
const A = {
  retry() { if (W?.ok && mode === 'local' && !failed.size) return A.signin(); for (const k of [...failed]) { failed.delete(k); flush(k); } status(); },
  local: goLocal,
  lift() { const d = ls.get('local', {}); for (const k of ['tasks', 'notes']) for (const x of d[k] || []) if (!S[k].has(x.id)) put(k, x); ls.set('local', {}); bars(); render(); toast('Moved to your account'); },
  try(b) { box.value = b.textContent; preview(); box.focus(); },
  asnote() { if (!ready()) return; const n = newNote(box.value.trim()); clearBox(); openNote(n.id); },
  tick(b) { const t = S.tasks.get(b.dataset.id); if (t) tick(t); },
  hush(b) { quiet.add(b.dataset.k); ls.set('quiet', [...quiet].slice(-100)); bars(); },
  snooze(b) { const t = S.tasks.get(b.dataset.id); if (!t) return; const d = new Date(Date.now() + 9e5); put('tasks', { ...t, due: M.iso(d), time: M.hhmm(d.getHours() * 60 + d.getMinutes()) }); bars(); render(); },
  day(b) { planTomorrow = !!b.dataset.v; render(); },
  tag(b) { tag = b.dataset.v; render(); },
  showdone() { showDone = !showDone; render(); },
  cleardone() { const d = all('tasks').filter(t => t.done); d.forEach(t => drop('tasks', t.id)); render(); toast(`${M.plural(d.length, 'finished task')} deleted`, () => { d.forEach(t => put('tasks', t)); render(); }); },
  edit(b) {
    const t = S.tasks.get(b.dataset.id); if (!t) return; edId = t.id;
    for (const [i, v] of [['title', t.title], ['due', t.due], ['time', t.time], ['pri', t.priority || 0], ['rep', t.repeat], ['min', t.minutes], ['tags', (t.tags || []).join(', ')], ['notes', t.notes], ['alert', t.alert], ['remind', t.remind]]) $('e-' + i).value = v ?? '';
    hmLook($('e-time')); hmLook($('e-remind'));
    $('dlg').showModal();
  },
  close() { $('dlg').close(); },
  del() { const t = S.tasks.get(edId); $('dlg').close(); if (!t) return; drop('tasks', t.id); render(); bars(); toast('Task deleted', () => { put('tasks', t); render(); }); },
  newnote() { openNote(newNote().id); $('nt').focus(); },
  open(b) { openNote(b.dataset.id); },
  saynote() { openNote(newNote().id); A.say(); },
  say() { const id = noteId; talk('note', $('nx').value, x => { if (noteId !== id || !$('nx')) return; $('nx').value = x; dirty = true; clearTimeout(nt); nt = setTimeout(saveNote, 900); $('nx').scrollTop = 1e6; }, true); },
  lang() { cfg.lang = cfg.lang === 'hi-IN' ? 'en-IN' : 'hi-IN'; ls.set('cfg', cfg); langs(); if (micOn) speech.stop(); toast(cfg.lang === 'hi-IN' ? 'Speak in Hindi' : 'Speak in English or Hinglish'); },
  async signin() {
    if (!W.api) return toast('Sign-in could not load. Check your internet connection and reload the page.');
    try { saveNote(); await W.api.signIn(); location.reload(); } catch (e) { if (!/popup-closed|cancelled/.test(e?.code)) toast(W.why(e)); }
  },
  async signout() {
    saveNote(); if (pending.size) return toast('Some changes are still saving. Try again in a moment.');
    $('a-out').disabled = true; try { await W.api.signOut(); location.reload(); } catch (e) { $('a-out').disabled = false; toast(W.why(e)); }
  },
  gear() { if (P) perm(); $('set').showModal(); },
  setclose() { $('set').close(); },
  allow() { P.askNotify(); },
  test() { if (P.notifyState() !== 'on') return P.askNotify(); P.test(false); $('set').close(); toast('Lock your phone now. The test arrives in 10 seconds.'); },
  back() { leave(); render(); },
  pin(b) { saveNote(); const n = put('notes', { ...S.notes.get(noteId), pin: !S.notes.get(noteId).pin }); b.textContent = n.pin ? 'Unpin' : 'Pin'; },
  delnote() { saveNote(); const n = S.notes.get(noteId); noteId = null; drop('notes', n.id); render(); toast('Note deleted', () => { put('notes', n); render(); }); },
  closeout() { $('out').hidden = true; },
  savenote(b) {
    if (micOn && into === 'note') mic.stop().catch(() => {});
    if (!$('nt').value.trim() && !$('nx').value.trim()) { toast('Write something first'); return $('nx').focus(); }
    dirty = true; if (saveNote()) { toast(b.textContent === 'Update' ? 'Note updated' : 'Note saved'); b.textContent = 'Update'; }
  },
  theme(b) { look.theme = b.dataset.v; ls.set('look', look); paint(); },
  mode(b) { look.mode = b.dataset.v; ls.set('look', look); paint(); },
  ring() { ring = !ring; preview(); },
  full() { P.askFull(); },
  testalarm() { if (P.notifyState() !== 'on') return P.askNotify(); P.test(true); $('set').close(); toast('Lock your phone now. The alarm rings in 10 seconds.'); },
  rclose() { $('rs').close(); },
  rmerge() { restore(false); },
  rreplace() { restore(true); },
  sum() {
    const r = M.summarise($('nx').value);
    if (r.short) return out('<p>This note is already short. A summary needs at least four sentences or lines.</p>');
    out(`<h3>Main points</h3><ul>${r.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul><p class="soft"><small>Picked from your own sentences.</small></p><button data-act="sumtop">Add to top of note</button>`).dataset.sum = r.points.map(p => '- ' + p).join('\n');
  },
  sumtop() { edit($('out').dataset.sum + '\n\n' + $('nx').value, 'Summary added'); },
  tidy() { const v = $('nx').value, t = M.tidy(v); if (t === v) return toast('This note is already tidy'); edit(t, 'Tidied: spacing, bullets, capitals, repeated lines'); },
  find() {
    found = M.findTasks($('nx').value);
    if (!found.length) return out('<p>No tasks found. Lines work best when they start with an action, such as “Call the vendor”, or say “need to”.</p>');
    out(`<h3>${M.plural(found.length, 'task')} found</h3>${found.map((t, i) => `<label class="pick"><input type="checkbox" checked data-i="${i}"><span>${esc(t.title)}<br><small class="soft">${esc(facts(t).join(' · ') || 'no date')}</small></span></label>`).join('')}<button class="go" data-act="addfound">Add ticked tasks</button>`);
  },
  addfound() {
    const made = [...$('out').querySelectorAll('input:checked')].map(c => make(found[c.dataset.i], { noteId })); if (!made.length) return toast('Tick at least one task');
    $('out').hidden = true; bars(); toast(`${M.plural(made.length, 'task')} added`, () => made.forEach(t => drop('tasks', t.id)));
  },
  askq(b) { q.ask = b.textContent; render(); },
  async backup() {
    const data = JSON.stringify({ app: 'parchi', version: 1, saved: new Date().toISOString(), tasks: all('tasks'), notes: all('notes') }, null, 1);
    try { if (saves) return await saves.save({ filename: `kaaryalekhaa-backup-${today()}.json`, data }); await navigator.clipboard.writeText(data); toast('Downloads are not available here, so the backup was copied. Paste it into a file to keep it.'); }
    catch (e) { if (e?.code !== 'declined' && e?.code !== 'dismissed') toast('The backup was not saved.'); }
  },
  restore() { P ? P.openFile() : $('file').click(); }
};
/* ---------- restoring a backup ---------- */
let bk = null;
const cleanTask = x => ({ ...x, title: String(x.title || 'Untitled'), due: /^\d{4}-\d\d-\d\d$/.test(x.due) ? x.due : null, time: hm(String(x.time || '')) || null, remind: hm(String(x.remind || '')) || null, priority: +x.priority || 0, tags: Array.isArray(x.tags) ? x.tags.map(String) : [], minutes: +x.minutes || null, repeat: REP[x.repeat] ? x.repeat : null, notes: String(x.notes || ''), done: !!x.done });
const cleanNote = x => ({ ...x, title: String(x.title || ''), text: String(x.text || ''), tags: Array.isArray(x.tags) ? x.tags.map(String) : [], pin: !!x.pin, updated: +x.updated || Date.now() });
function readBackup(text) {
  try {
    const d = JSON.parse(text.replace(/^\uFEFF/, '')); if (d.app !== 'parchi') throw 0;
    const pick = (a, f) => (Array.isArray(a) ? a : []).filter(x => /^[\w-]{1,80}$/.test(x?.id)).map(f);
    bk = { tasks: pick(d.tasks, cleanTask), notes: pick(d.notes, cleanNote) };
  } catch { return toast('That file is not a KaaryaLekhaa backup.'); }
  $('r-what').textContent = `It has ${M.plural(bk.tasks.length, 'task')} and ${M.plural(bk.notes.length, 'note')}. This ${P ? 'phone' : 'list'} has ${M.plural(S.tasks.size, 'task')} and ${M.plural(S.notes.size, 'note')}.`;
  $('rs').showModal();
}
window.phoneFile = readBackup;
// make the lists equal to `want`, saving only what differs
function become(want) {
  for (const k of ['tasks', 'notes']) {
    const old = S[k]; S[k] = new Map(want[k]);
    if (P || mode === 'local') continue;
    for (const [id, v] of S[k]) if (old.get(id) !== v) store(k, id, v);
    for (const id of old.keys()) if (!S[k].has(id)) store(k, id, null);
  }
  if (P) savePhone(); else if (mode === 'local') store('tasks', '', null);
  bars(); render();
}
function restore(all) {
  $('rs').close(); if (!bk || !ready()) return; const was = { tasks: new Map(S.tasks), notes: new Map(S.notes) }, want = all ? { tasks: new Map(), notes: new Map() } : { tasks: new Map(S.tasks), notes: new Map(S.notes) }; let n = 0;
  for (const k of ['tasks', 'notes']) for (const x of bk[k]) { const o = want[k].get(x.id); if (!o || (x.updated || 0) > (o.updated || 0)) { want[k].set(x.id, x); n++; } }
  bk = null; if (!n && !all) return toast('Everything in that backup is already here');
  become(want); toast(all ? 'Backup restored' : `${M.plural(n, 'item')} restored`, () => become(was));
}
$('file').onchange = async e => { const f = e.target.files[0]; if (f) readBackup(await f.text()); e.target.value = ''; };
function edit(text, msg) { const old = $('nx').value, id = noteId; $('nx').value = text; dirty = true; saveNote(); $('out').hidden = true; toast(msg, () => { const n = S.notes.get(id); if (!n) return; put('notes', { ...n, text: old, tags: tagsIn(old) }); if (noteId === id && $('nx')) $('nx').value = old; }); }
function leave() { if (micOn && into === 'note') { mic.stop().catch(() => {}); } sink = into === 'note' ? null : sink; saveNote(); const n = S.notes.get(noteId); if (n && !n.title && !n.text.trim()) drop('notes', n.id); noteId = null; }

document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) A[b.dataset.act]?.(b); });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
$('ed').onsubmit = e => {
  e.preventDefault(); const t = S.tasks.get(edId), title = $('e-title').value.trim(); if (!title) return; $('dlg').close(); if (!t) return toast('That task was deleted on another device.');
  const rep = $('e-rep').value || null, time = hm($('e-time').value), rem = hm($('e-remind').value), due = $('e-due').value || (time || rem || rep ? today() : null), min = Math.round(+$('e-min').value);
  const n = { ...t, title, due, time, remind: rem, alert: $('e-alert').value || null, priority: +$('e-pri').value, repeat: rep, minutes: min > 0 ? Math.min(1440, min) : null, tags: [...new Set($('e-tags').value.toLowerCase().split(/[\s,#]+/).filter(Boolean))], notes: $('e-notes').value };
  if (rep && due && (due !== t.due || rep !== t.repeat)) n.dom = M.toDate(due).getDate(); put('tasks', n); render(); bars(); if (P && (time || rem) && n.alert !== 'off' && P.notifyState() !== 'on') P.askNotify();
};
view.addEventListener('input', e => { const i = e.target.id; if (i === 's-tasks' || i === 's-notes') { q[i.slice(2)] = e.target.value; render(); } });
view.addEventListener('change', async e => {
  const i = e.target.id;
  if ((i === 'p-from' || i === 'p-to') && hm(e.target.value)) { pl[i.slice(2)] = hm(e.target.value); ls.set('plan', pl); render(); }
});
view.addEventListener('submit', e => { if (e.target.id === 'af') { e.preventDefault(); q.ask = $('s-ask').value; $('ans').innerHTML = answer(); } });
function route() { const h = location.hash.slice(1), v = VIEWS.includes(h) ? h : 'today'; if (v === cur && noteId && v === 'notes') return; if (noteId && ready() && v !== 'notes') leave(); cur = v; $('toast').hidden = true; render(); }
document.querySelector('nav').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); if (noteId) leave(); cur = a.hash.slice(1); try { history.replaceState(null, '', a.hash); } catch {} render(); });
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (W && micOn) speech.stop(); saveNote(); } else { bars(); if (ready() && !noteId) refresh(); } });
addEventListener('pagehide', saveNote);
let lastDay = today(); setInterval(() => { if (!ready()) return; bars(); if (today() !== lastDay) { lastDay = today(); refresh(); if (box.value) preview(); } }, 20000);

if (!P) document.querySelectorAll('.ph').forEach(e => e.hidden = true);
box.value = ls.get('draft', ''); route(); preview(); connect();
}
