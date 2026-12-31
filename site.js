/* What the website adds to the app: Google sign-in and sync, speaking in the browser, and saving backup files.
   app.js uses it through the one object SITE. */
const SITE = {
  ok: typeof firebaseConfig !== 'undefined' && !!(firebaseConfig.apiKey && firebaseConfig.projectId),
  api: null, user: null, late: null,

  async start() {
    if (!this.ok) return null;
    this.api = (await import('./cloud-sdk.js')).connect(firebaseConfig);
    this.user = await this.api.user();
    return this.user;
  },
  why(e) {
    const c = String(e?.code || '');
    return { 'auth/unauthorized-domain': `Add ${location.hostname} to Authorized domains in Firebase.`, 'auth/operation-not-allowed': 'Turn on Google sign-in in Firebase.', 'auth/configuration-not-found': 'Turn on Google sign-in in Firebase.', 'auth/popup-blocked': 'Allow pop-ups for this site, then try again.', 'auth/network-request-failed': 'There is no internet connection.', unsaved: 'Some changes have not reached your account yet. Connect to the internet and try again.', 'resource-exhausted': 'Firebase’s free daily limit is used up. Try again tomorrow.', 'permission-denied': 'Firebase refused this. Check that firestore.rules is published.' }[c] || `Something went wrong (${c || 'unknown error'}).`;
  },
  // The same shape app.js expects of any store
  list(uid, kind) {
    const l = this.api.list(uid, kind);
    const save = (id, v) => {
      const p = l.put(id, v); let waited = false;
      p.catch(e => { if (waited) this.late?.(e); });
      // Offline, Firebase keeps the change and sends it later, so do not wait for an answer
      return Promise.race([p, new Promise(ok => setTimeout(() => { waited = true; ok(); }, navigator.onLine ? 4000 : 50))]);
    };
    return { doc: id => ({ set: v => save(id, v), delete: () => save(id, null) }), onSnapshot: (a, b) => l.watch(a, b) };
  },

  async save({ filename, data }) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
};

/* Speaking: Chrome, Edge and Safari have this built in; elsewhere the mic button stays hidden */
{
  const R = window.SpeechRecognition || window.webkitSpeechRecognition; let now = null;
  if (R) SITE.ear = {
    listen(lang, long) {
      now?.abort(); const r = now = new R(), tell = (k, t) => { if (now === r) window.phoneSpeech(k, t); }; let heard = '', bad = '';
      r.lang = lang; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
      r.onstart = () => tell('ready', '');
      // Some phones repeat earlier words in later results, so the last non-empty full text is the one to trust
      r.onresult = e => { heard = [...e.results].map(x => x[0].transcript.trim()).reduce((a, t) => t.toLowerCase().startsWith(a.toLowerCase()) ? t : a + ' ' + t, '').trim() || heard; tell('partial', heard); };
      r.onerror = e => { bad = e.error; };
      r.onend = () => { if (heard) tell('final', heard); else if (!bad || bad === 'no-speech' || bad === 'aborted') tell('none', ''); else tell('error', { 'not-allowed': 'denied', 'service-not-allowed': 'denied', network: 'network', 'language-not-supported': 'lang', 'audio-capture': 'denied' }[bad] || 'other'); if (now === r) now = null; };
      try { r.start(); } catch { tell('error', 'other'); }
    },
    stopListening() { now?.stop(); }
  };
}
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
