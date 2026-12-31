// Parchi's smart rules. No AI service: everything here is plain pattern matching.
// Dates are 'YYYY-MM-DD' and times 'HH:MM', both local.
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const addMonths = (d, n) => {
    const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
    return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
  };
  const dayDiff = (a, b) => Math.round((Date.UTC(...ymd(a)) - Date.UTC(...ymd(b))) / 864e5);
  const ymd = s => { const [y, m, d] = s.split('-').map(Number); return [y, m - 1, d]; };
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hhmm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const HINDI_DAYS = { somvar: 1, somwar: 1, mangalvar: 2, mangalwar: 2, budhvar: 3, budhwar: 3, guruvar: 4, guruwar: 4, shukravar: 5, shukrawar: 5, shanivar: 6, shaniwar: 6, ravivar: 0, raviwar: 0, itwar: 0 };
  const MON = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const DAYRE = '(sunday|monday|tuesday|wednesday|thursday|friday|saturday|mon|tues?|thurs?|thu|fri|' + Object.keys(HINDI_DAYS).join('|') + ')';
  const dayNo = w => { w = w.toLowerCase(); return w in HINDI_DAYS ? HINDI_DAYS[w] : DAYS.findIndex(d => d.startsWith(w.slice(0, 3))); };

  // Hindi script: date and time words are read as their Roman spellings, everything else is left alone
  const DEV = { 'कल': 'kal', 'आज': 'aaj', 'परसों': 'parso', 'परसो': 'parso', 'सुबह': 'subah', 'दोपहर': 'dopahar', 'शाम': 'shaam', 'रात': 'raat', 'बजे': 'baje', 'बजकर': 'baje', 'रोज़': 'roz', 'रोज': 'roz', 'रोजाना': 'rozana', 'जरूरी': 'zaroori', 'ज़रूरी': 'zaroori', 'जल्दी': 'jaldi', 'सोमवार': 'somvar', 'मंगलवार': 'mangalvar', 'बुधवार': 'budhvar', 'गुरुवार': 'guruvar', 'शुक्रवार': 'shukravar', 'शनिवार': 'shanivar', 'रविवार': 'ravivar', 'इतवार': 'itwar', 'तारीख': 'tarikh', 'घंटे': 'ghante', 'घंटा': 'ghanta', 'मिनट': 'minute', 'बाद': 'baad', 'दिन': 'din', 'हर': 'har' };
  const DEVNUM = { 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'छ': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12 };
  const DEVMON = { 'जनवरी': 'january', 'फरवरी': 'february', 'मार्च': 'march', 'अप्रैल': 'april', 'मई': 'may', 'जून': 'june', 'जुलाई': 'july', 'अगस्त': 'august', 'सितंबर': 'september', 'अक्टूबर': 'october', 'नवंबर': 'november', 'दिसंबर': 'december' };
  const nfc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.normalize('NFC'), v]));
  const D1 = nfc(DEV), DN = nfc(DEVNUM), DM = nfc(DEVMON);
  const isHindi = s => /[\u0900-\u097F]/.test(s);
  const DW = '(?<![\\p{L}\\p{M}])', DE = '(?![\\p{L}\\p{M}])';
  const alt = o => Object.keys(o).sort((a, b) => b.length - a.length).join('|');
  const R1 = new RegExp(DW + '(' + alt(DN) + ')(?= (?:बजे|बजकर|घंटे|घंटा|मिनट|दिन|तारीख))', 'gu'), R2 = new RegExp(DW + '(' + alt(D1) + ')' + DE, 'gu'), R3 = new RegExp('(\\d{1,2}) (' + alt(DM) + ')' + DE, 'gu');
  const BACK = {}; for (const [a, b] of Object.entries(D1)) BACK[b] ??= a;
  const roman = s => {
    if (isHindi(s)) s = s.normalize('NFC').replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(R1, m => DN[m]).replace(R3, (_, d, m) => d + ' ' + DM[m]).replace(R2, m => D1[m]);
    const half = (w, f) => { s = s.replace(new RegExp(DW + '(?:' + w.normalize('NFC') + ') (\\d{1,2})(?= baje)', 'giu'), (_, h) => f(+h)); };
    half('sa+dhe|साढ़े', h => h + ':30'); half('sava|सवा', h => h + ':15'); half('paune|पौने', h => (h - 1 || 12) + ':45');
    return s;
  };
  const hindi = t => isHindi(t) ? t.replace(/[a-z]+/g, w => BACK[w] || w) : t;
  const DEV_TASK = /(?:ना|नी|ने)\s+(?:है|हैं|होगा)(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])(?:कर|भर|ले|ला|दे|जा|भेज|खरीद|मिल|लिख|बना|पूछ|बता|देख)(?:ना|नी)\s*[।.]?$/u;
  const hindiEnd = s => /(?:\b(?:hai|he|hain)|है|हैं)\s*$/i.test(s) || DEV_TASK.test(s);

  const VERBS = new Set(('call phone ring text message msg whatsapp email mail reply send share post submit file upload download pay transfer deposit recharge renew cancel buy order get bring pick collect drop deliver return exchange book reserve schedule arrange plan prepare make create build write draft edit update review check verify confirm test fix repair install clean wash cook study read revise practise practice learn watch finish complete start begin meet visit attend go take give ask tell remind follow print scan sign apply register fill print research find search compare discuss talk organise organize pack move set change replace charge water feed invest sell withdraw join invite wish finalise finalize inspect calibrate measure record note').split(' '));
  const HINDI_TASK = /\b(karna|karni|karne|kar do|bharna|bharni|lena|leni|lana|laana|dena|deni|jana|jaana|bhejna|bhejni|kharidna|milna|padhna|likhna|banana|banani|poochna|batana|dekhna)\b(\s+(hai|h|hain|padega|he))?/i;
  const FILLER = /^(?:(?:please|pls|also|and|then|aur|ok(?:ay)?|hey|so)\b[\s,]*|(?:can you\s+)?remind me (?:to|about|that)\s+|remember to\s+|(?:do not|don'?t) forget to\s+|(?:i|we)(?:'ve| have)? (?:need|have|want|got) to\s+|(?:i|we) (?:must|should)\s+|(?:need|have) to\s+|mujhe\s+|मुझे\s+|याद (?:दिलाना|दिलाओ|रखना)\s+(?:(?:कि|की)\s+)?|yaad dila(?:na|o)\s+(?:ki\s+)?|(?:add )?(?:a )?(?:task|todo|to-do)\s*[:\-]?\s+(?:to\s+)?)/i;
  const stripBullet = s => s.replace(/^\s*(?:[-*•–]\s+)?(?:\[( |x|X)?\]\s*)?(?:\d+[.)]\s+)?/, '');
  const stripFiller = s => { let p; s = s.trim(); do { p = s; s = s.replace(FILLER, ''); } while (s !== p && s); return s || p; };
  const firstWord = s => (s.match(/^[a-z'-]+/i) || [''])[0].toLowerCase();
  const startsWithVerb = s => VERBS.has(firstWord(stripFiller(s)));

  function guessMinutes(title) {
    const t = title.toLowerCase();
    if (/\b(call|phone|text|message|msg|whatsapp|email|mail|reply|pay|recharge|book|confirm|ask|tell|remind|wish)\b/.test(t)) return 15;
    if (/\b(meeting|meet|study|revise|write|draft|prepare|build|research|exam|doctor|dentist|visit|project|report)\b/.test(t)) return 60;
    if (/\b(buy|shopping|clean|cook|collect|deliver|review|read)\b/.test(t)) return 45;
    return 30;
  }

  // One piece of text -> one task
  function parseTask(raw, now = new Date()) {
    let s = ' ' + stripFiller(roman(stripBullet(raw))).replace(/\s+/g, ' ') + ' ';
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const out = { title: '', due: null, time: null, priority: 0, tags: [], repeat: null, minutes: null, alert: null, guessed: false };
    const eat = (re, fn) => { const m = s.match(re); if (!m) return false; if (fn(m) === false) return false; s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); return true; };
    const setDue = d => { out.due = iso(d); };

    // tags
    s = s.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, (_, a, t) => { t = t.toLowerCase(); if (!out.tags.includes(t)) out.tags.push(t); return ' '; });

    eat(/\s(?:with (?:an? )?alarm|(?:set|put)(?: an?| the)? alarm(?: for| to| at)?|alarm (?:laga(?:na|o)?(?: do| hai)?)|अलार्म (?:लगाना|लगाओ|लगा दो)(?: है)?)(?=[\s,.!?])/i, () => { out.alert = 'alarm'; });

    // priority: 3 high, 2 medium, 1 low
    eat(/\s!!!?(?=\s)|\s(?:!high|p1|high priority|top priority|urgent(?:ly)?|asap|very important|zaroori|jaldi)(?=[\s,.!])[!,.]*/i, () => { out.priority = 3; })
      || eat(/\s!(?=\s)|\s(?:!medium|p2|medium priority|important)(?=[\s,.!])[!,.]*/i, () => { out.priority = 2; })
      || eat(/\s(?:!low|p3|low priority|whenever|no rush)(?=[\s,.!])[!,.]*/i, () => { out.priority = 1; });

    // repeats
    const nextDay = (n, strict) => { let k = (n - today.getDay() + 7) % 7; if (!k && strict) k = 7; return addDays(today, k); };
    eat(/\s(?:every ?day|daily|each day|roz(?:ana)?|har din)(?=[\s,.])/i, () => { out.repeat = 'daily'; })
      || eat(/\s(?:every weekday|on weekdays|weekdays)(?=[\s,.])/i, () => { out.repeat = 'weekdays'; })
      || eat(new RegExp('\\s(?:every|each|har) ' + DAYRE.replace('mon|', 'mon|wed|sat|sun|') + '(?=[\\s,.])', 'i'), m => { out.repeat = 'weekly'; setDue(nextDay(dayNo(m[1]))); })
      || eat(/\s(?:every week|weekly|har hafte)(?=[\s,.])/i, () => { out.repeat = 'weekly'; })
      || eat(/\s(?:every month|monthly|har mahine)(?: on)?(?: the)?(?: (\d{1,2})(?:st|nd|rd|th)?)?(?=[\s,.])/i, m => {
        out.repeat = 'monthly';
        if (m[1] && +m[1] >= 1 && +m[1] <= 31) setDue(nextDom(+m[1]));
      })
      || eat(/\s(?:every year|yearly|annually|har saal)(?=[\s,.])/i, () => { out.repeat = 'yearly'; });

    function nextDom(n) {
      for (let i = 0; i < 13; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() + i, n);
        if (d.getDate() === n && d >= today) return d;
      }
      return today;
    }

    // "in 30 minutes", "in 2 hours", "2 ghante baad"
    eat(/\s(?:in|after) (\d+|an?|half an) ?(minutes?|mins?|hours?|hrs?)(?=[\s,.])/i, soon) || eat(/\s(\d+|ek) ?(minutes?|mins?|ghante|ghanta) (?:baad|mein|me)(?=[\s,.])/i, soon);
    function soon(m) {
      const half = /^half/i.test(m[1]), n = half ? .5 : /^\d/.test(m[1]) ? +m[1] : 1;
      const d = new Date(now.getTime() + n * (/^(h|g)/i.test(m[2]) ? 60 : 1) * 6e4);
      setDue(d); out.time = pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    // how long it takes
    eat(/\s(?:for |takes? |~ ?)?(\d+(?:\.\d+)?) ?(hours?|hrs?|h|minutes?|mins?|min|ghante)(?: long)?(?=[\s,.])/i, m => {
      const v = Math.round(+m[1] * (/^(h|g)/i.test(m[2]) ? 60 : 1));
      if (v < 1 || v > 1440) return false; out.minutes = v;
    }) || eat(/\s(?:for )?half an hour(?=[\s,.])/i, () => { out.minutes = 30; }) || eat(/\sfor an hour(?=[\s,.])/i, () => { out.minutes = 60; });

    // dates
    const P = '\\s(?:(?:on|by|before|due|till|until|for|from)\\s+)*(?:the\\s+)?';
    const E = '(?:\\s(?:tak|ko|को|तक))?(?=[\\s,.!?])';
    const D = (re, fn) => !out.due && eat(new RegExp(P + re + E, 'i'), fn);
    const make = (y, mo, d) => { const x = new Date(y, mo, d); return x.getMonth() === mo && x.getDate() === d ? x : null; };
    const monthDay = (d, mo, y) => {
      let x = make(y || today.getFullYear(), mo, d); if (!x && !y) x = make(today.getFullYear() + 1, mo, d);
      if (!x) return false; if (!y && x < today) x = make(today.getFullYear() + 1, mo, d) || x; setDue(x);
    };
    const mIdx = w => MONTHS.indexOf(w.slice(0, 3).toLowerCase());
    D('(\\d{4})-(\\d{1,2})-(\\d{1,2})', m => { const x = make(+m[1], m[2] - 1, +m[3]); if (!x) return false; setDue(x); });
    D('(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4}|\\d{2})', m => { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3], x = make(y, m[2] - 1, +m[1]); if (!x) return false; setDue(x); });
    D('(\\d{1,2})/(\\d{1,2})', m => m[0].includes('24/7') || +m[2] < 1 || +m[2] > 12 ? false : monthDay(+m[1], m[2] - 1));
    D('(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ' + MON + '(?:,? (\\d{4}))?', m => monthDay(+m[1], mIdx(m[2]), +m[3]));
    D(MON + ' (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?', m => monthDay(+m[2], mIdx(m[1]), +m[3]));
    D('(?:day after tomorrow|parso|parson)', () => setDue(addDays(today, 2)));
    D('(?:tomorrow|tomorow|tommorow|tommorrow|tmrw|tmr|kal)', () => setDue(addDays(today, 1)));
    D('(?:tonight|aaj raat)', () => { setDue(today); if (!out.time) out.time = '20:00'; });
    D('(?:today|aaj)', () => setDue(today));
    D('in (\\d+|a|an) (day|week|month|year)s?', m => { const n = +m[1] || 1; setDue(/day/i.test(m[2]) ? addDays(today, n) : /week/i.test(m[2]) ? addDays(today, 7 * n) : addMonths(today, /year/i.test(m[2]) ? 12 * n : n)); });
    D('(\\d+) din (?:baad|mein|me)', m => setDue(addDays(today, +m[1])));
    D('(?:this )?weekend', () => setDue(nextDay(6)));
    D('(?:next week|agle hafte)', () => setDue(addDays(today, ((8 - today.getDay()) % 7) || 7)));
    D('(?:next month|agle mahine)', () => setDue(new Date(today.getFullYear(), today.getMonth() + 1, 1)));
    D('(?:month end|end of (?:the |this )?month)', () => setDue(new Date(today.getFullYear(), today.getMonth() + 1, 0)));
    D('next ' + DAYRE.replace('mon|', 'mon|wed|sat|sun|'), m => { const mon = addDays(today, ((8 - today.getDay()) % 7) || 7); setDue(addDays(mon, (dayNo(m[1]) + 6) % 7)); });
    D('(?:this |coming )?' + DAYRE, m => setDue(nextDay(dayNo(m[1]), !/this/i.test(m[0]))));
    if (!out.due) eat(/\s(?:on|by|this|before|coming) (wed|sat|sun)(?=[\s,.!?])/i, m => { setDue(nextDay(dayNo(m[1]), true)); });
    if (!out.due) eat(/\s(?:on|by|before) (?:the )?(\d{1,2})(?:st|nd|rd|th)(?=[\s,.!?])/i, m => { if (+m[1] < 1 || +m[1] > 31) return false; setDue(nextDom(+m[1])); });
    if (!out.due) eat(/\s(\d{1,2}) tarikh(?: ko| tak)?(?=[\s,.!?])/i, m => { if (+m[1] < 1 || +m[1] > 31) return false; setDue(nextDom(+m[1])); });

    // times
    const T = (re, fn) => (!out.time || out.time === '20:00') && eat(re, fn);
    const setT = (h, m) => { if (h > 23 || m > 59) return false; out.time = pad(h) + ':' + pad(m); };
    const PRE = '\\s(?:(?:at|by|before|around|from|till|until|@)\\s*)?';
    T(new RegExp(PRE + '(subah|dopahar|shaam|sham|raat)(?: ko| ke)? (\\d{1,2})(?:[:.](\\d{2}))?(?: baje)?(?:\\s(?:ko|tak|को|तक))?(?=[\\s,.!?])', 'i'), m => {
      let h = +m[2]; const p = m[1].toLowerCase(); if (h > 12) return false;
      if (p === 'subah') h = h % 12; else if (p === 'raat') h = h === 12 ? 0 : h < 5 ? h : h + 12; else h = h % 12 + 12; return setT(h, +(m[3] || 0));
    });
    T(new RegExp(PRE + '(\\d{1,2})(?:[:.](\\d{2}))? ?([ap])\\.?m\\b\\.?', 'i'), m => { let h = +m[1]; if (h < 1 || h > 12) return false; h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); return setT(h, +(m[2] || 0)); });
    T(new RegExp(PRE + '(\\d{1,2}):(\\d{2})(?=[\\s,.!?])', 'i'), m => setT(+m[1], +m[2]));
    const loose = m => { let h = +m[1]; if (h < 1 || h > 23) return false; if (h < 8) h += 12; out.guessed = true; return setT(h, +(m[2] || 0)); };
    T(/\s(\d{1,2})(?:[:.](\d{2}))? (?:baje|o'?clock)(?:\s(?:ko|tak|को|तक))?(?=[\s,.!?])/i, loose);
    T(/\s(?:at|@) ?(\d{1,2})(?:\.(\d{2}))?(?=[\s,.!?])(?! ?(?:%|rs|rupees|km|kg|percent))/i, loose);
    const word = { noon: '12:00', midday: '12:00', morning: '09:00', subah: '09:00', afternoon: '14:00', dopahar: '14:00', evening: '18:00', shaam: '18:00', sham: '18:00', night: '20:00', raat: '20:00' };
    T(/\s(?:at noon|noon|midday|(?:in the |this )?(?:morning|afternoon|evening)|at night|subah|dopahar|shaam|sham|raat)(?: ko| को)?(?=[\s,.!?])(?!\s(?:ka|ke|ki|का|के|की)\s)/i, m => { out.time = word[m[0].match(/noon$|midday|morning|afternoon|evening|night|subah|dopahar|shaam|sham|raat/i)[0].toLowerCase()] || '12:00'; if (/afternoon/i.test(m[0])) out.time = '14:00'; });

    if (out.time && !out.due) setDue(mins(out.time) > now.getHours() * 60 + now.getMinutes() ? today : addDays(today, 1));
    if (out.repeat && !out.due) {
      let d = today; if (out.repeat === 'weekdays') while (d.getDay() % 6 === 0) d = addDays(d, 1);
      setDue(d);
    }
    let t = s.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
    let p; do { p = t; t = t.replace(/^[\s,.:;–-]+|[\s,.:;।–-]+$/g, '').replace(/\s(?:on|at|by|for|due|and|the|before|from|till|until|aur|ko|और|को|तक)$/i, ''); } while (t !== p);
    t = hindi(stripFiller(t));
    if (!t && out.alert) t = 'Alarm';
    out.title = cap(t) || cap(stripFiller(stripBullet(raw)).trim());
    return out;
  }

  // A line or a spoken paragraph -> several tasks
  function parseMany(text, now = new Date()) {
    const pieces = [];
    for (const line of text.split(/\n|;/)) {
      const parts = line.split(/(,\s*(?:and\s+|then\s+|aur\s+)?|\.\s+|\s+(?:and then|then|and|aur|और|फिर|&)\s+)/i);
      let cur = parts[0], group = [];
      for (let i = 1; i < parts.length; i += 2) {
        if ((startsWithVerb(parts[i + 1]) || (hindiEnd(cur) && hindiEnd(parts[i + 1]))) && stripFiller(cur).trim().split(' ').length > 1) { group.push(cur); cur = parts[i + 1]; }
        else cur += parts[i] + parts[i + 1];
      }
      group.push(cur);
      group = group.filter(x => stripBullet(x).trim());
      if (group.length) pieces.push(group);
    }
    const out = [];
    for (const g of pieces) {
      const tasks = g.map(x => parseTask(x, now)).filter(t => t.title);
      // "Tomorrow call Mum and buy milk": a day said first covers the whole line
      if (g.length > 1 && tasks[0]?.due && /^\s*(today|tomorrow|tonight|kal|aaj|parso|कल|आज|परसों|day after|on |this |next |(mon|tues|wednes|thurs|fri|satur|sun)day)/i.test(stripFiller(g[0])))
        for (const t of tasks.slice(1)) if (!t.due) t.due = tasks[0].due;
      out.push(...tasks);
    }
    return out;
  }

  function nextRepeat(task, now = new Date()) {
    const today = iso(now); let d = toDate(task.due || today); const dom = task.dom || d.getDate();
    const step = () => {
      if (task.repeat === 'daily') d = addDays(d, 1);
      else if (task.repeat === 'weekdays') do d = addDays(d, 1); while (d.getDay() % 6 === 0);
      else if (task.repeat === 'weekly') d = addDays(d, 7);
      else { const b = addMonths(new Date(d.getFullYear(), d.getMonth(), 1), task.repeat === 'yearly' ? 12 : 1); d = new Date(b.getFullYear(), b.getMonth(), Math.min(dom, new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate())); }
    };
    do step(); while (iso(d) <= today);
    return iso(d);
  }

  // What matters most, with the reason in words
  function score(t, day, minutes) {
    let n = 0; const why = [];
    if (t.due) {
      const k = dayDiff(t.due, day);
      if (k < 0) { n += 50 + Math.min(-k, 10) * 2; why.push(k === -1 ? 'one day late' : -k + ' days late'); }
      else if (k === 0) { n += 40; why.push('due that day'); }
      else if (k === 1) { n += 20; why.push('due the day after'); }
      else if (k <= 7) { n += 10; why.push('due in ' + k + ' days'); }
    }
    if (t.priority === 3) { n += 30; why.push('high priority'); } else if (t.priority === 2) { n += 12; why.push('important'); } else if (t.priority === 1) n -= 8;
    if (minutes <= 15) { n += 4; why.push('quick'); }
    if (!why.length) why.push('no date set');
    return { n, why: why.slice(0, 2).join(', ') };
  }

  function planDay(tasks, { day, from, to }) {
    const open = tasks.filter(t => !t.done).map(t => { const m = t.minutes || guessMinutes(t.title); return { t, m, ...score(t, day, m) }; });
    const blocks = [], left = [], pool = [];
    for (const o of open) {
      if (o.t.due === day && o.t.time && mins(o.t.time) >= from) blocks.push({ ...o, start: mins(o.t.time), end: mins(o.t.time) + o.m, fixed: true });
      else if (o.t.due > day && (o.t.time || o.t.repeat)) continue; // an appointment stays on its own day
      else if (!o.t.due || dayDiff(o.t.due, day) <= 3 || o.t.priority === 3) pool.push(o);
    }
    blocks.sort((a, b) => a.start - b.start);
    let reach = -1; for (const b of blocks) { b.clash = b.start < reach; reach = Math.max(reach, b.end); }
    pool.sort((a, b) => b.n - a.n || a.m - b.m);
    for (const o of pool) {
      let at = Math.ceil(from / 5) * 5, ok = false;
      for (const b of [...blocks, { start: to + 5, end: to }]) {
        if (at + o.m + 5 <= b.start) { ok = true; break; }
        at = Math.max(at, Math.ceil((b.end + 5) / 5) * 5);
      }
      if (ok && at + o.m <= to) { blocks.push({ ...o, start: at, end: at + o.m }); blocks.sort((a, b) => a.start - b.start); } else left.push(o);
    }
    return { blocks, left };
  }

  // Words
  const STOP = new Set('a an the and or but if then so of to in on at by for from with about into over is are was were be been being am i me my mine we us our you your he she it its they them their this that these those as not no do does did done have has had will would can could should may might must what when where which who whom how why there here also just than too very any all some more most much many up out off only own same such note notes say said tell show find did wrote write hai ka ki ke ko se me mein ho tha thi aur ya bhi kya kab'.split(' '));
  const stem = w => w.length > 4 ? w.replace(/(ings?|edly|ed|ies|es|s|ly)$/, m => m === 'ies' ? 'y' : '') : w.replace(/s$/, x => w.length > 3 && !/ss$/.test(w) ? '' : x);
  const words = s => (s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []).filter(w => !STOP.has(w)).map(stem);
  const sentences = t => t.split(/\n+/).flatMap(l => l.replace(/([.!?।])\s+(?=[\p{Lu}\p{N}"'\p{Lo}])/gu, '$1\u0001').split('\u0001')).map(s => s.trim()).filter(s => /[\p{L}\p{N}]/u.test(s));

  function summarise(text) {
    const ss = sentences(text);
    if (ss.length < 4) return { short: true, points: ss.map(x => stripBullet(x)) };
    const f = {}; ss.forEach(s => new Set(words(s)).forEach(w => f[w] = (f[w] || 0) + 1));
    const sc = ss.map((s, i) => {
      const w = [...new Set(words(s))]; if (w.length < 2) return { s, i, n: 0 };
      let n = w.reduce((a, x) => a + (f[x] - 1), 0) / Math.sqrt(w.length) + Math.min(w.length, 12) * .06;
      if (i === 0) n += .5;
      if (/\d/.test(s)) n += .5;
      if (/\b(decided?|agreed|important|deadline|due|must|need to|final|result|total|because|conclusion|key|main|approved|zaroori)\b/i.test(s)) n += .9;
      return { s, i, n };
    });
    const k = Math.min(5, Math.max(2, Math.ceil(ss.length * .3)));
    return { short: false, points: sc.sort((a, b) => b.n - a.n).slice(0, k).sort((a, b) => a.i - b.i).map(x => cap(stripBullet(x.s))) };
  }

  function tidy(text) {
    const seen = new Set(), out = [];
    for (let l of text.replace(/\r/g, '').split('\n')) {
      const indent = (l.match(/^\s*/)[0].replace(/\t/g, '  ').length >= 2) ? '  ' : '';
      l = l.trim().replace(/[ \t]+/g, ' ');
      if (!l) { if (out.length && out[out.length - 1] !== '') out.push(''); continue; }
      l = l.replace(/^[*•·–—]\s*(?=\S)/, '- ').replace(/^-(?=[^\s-])/, '- ');
      if (!/https?:|www\.|@/.test(l)) {
        l = l.replace(/(^|\s)(?:um+|uh+|hmm+)[,.]?(?=\s|$)/gi, '$1').replace(/\s+([,.!?;:])(?=\s|$)/g, '$1').replace(/\s+,(?=\p{L})/gu, ',').replace(/([,;!?])(?=\p{L})/gu, '$1 ').replace(/\bi\b(?=\s|'|$)(?!\.)/g, 'I').replace(/\b(\p{L}{2,}) \1\b/giu, (m, w) => /^(that|had|bye|dheere|alag|jaldi|kabhi)$/i.test(w) ? m : w).replace(/([!?])\1+/g, '$1').replace(/ {2,}/g, ' ').trim();
        const head = l.match(/^(?:- )?(?:\[[ xX]?\] ?)?(?:\d+[.)] )?/)[0];
        l = head + cap(l.slice(head.length)).replace(/([.!?] )(\p{Ll})/gu, (m, a, b, i, str) => /\b(e\.g|i\.e|etc|vs|no|rs|dr|mr|mrs)$/i.test(str.slice(0, i)) ? m : a + b.toUpperCase());
      }
      const key = l.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
      if (key.length > 3 && seen.has(key)) continue;
      seen.add(key); out.push(indent + l);
    }
    while (out[out.length - 1] === '') out.pop();
    return out.join('\n');
  }

  function findTasks(text, now = new Date()) {
    const out = [], seen = new Set();
    for (const s of sentences(text)) {
      if (/^\s*(?:[-*•]\s+)?\[x\]/i.test(s)) continue;
      const box = /^\s*(?:[-*•]\s+)?\[ ?\]/.test(s), body = stripBullet(s).trim();
      if (/\?$/.test(body) && !box) continue;
      let src = null; const m = body.match(/\b(?:need to|needs to|have to|has to|must|should|remember to|don'?t forget to|todo:?|to-do:?|action:?)\s+(.+)/i);
      if (box || startsWithVerb(body)) src = body;
      else if (m) {
        const who = body.slice(0, m.index).trim().replace(/^(?:so|and|also|but|then)\s+/i, '');
        src = who && !/^(?:i|we|you|mujhe)$/i.test(who) && /^\p{Lu}[\p{L}]+$/u.test(who) ? who + ': ' + m[1] : /\b(not|never)$/i.test(who) || /^not\b/i.test(m[1]) ? null : m[1];
      }
      else if ((HINDI_TASK.test(body) || DEV_TASK.test(body)) && body.split(' ').length < 14) src = body;
      if (!src) continue;
      for (const t of parseMany(src, now)) { const k = t.title.toLowerCase(); if (t.title.length > 2 && !seen.has(k)) { seen.add(k); out.push(t); } }
    }
    return out;
  }

  const SYN = [['doctor', 'dentist', 'hospital', 'clinic', 'appointment'], ['money', 'pay', 'payment', 'cost', 'price', 'budget', 'amount', 'rupee', 'bill', 'fee'], ['buy', 'shop', 'shopping', 'purchase', 'grocery'], ['meeting', 'meet', 'call', 'discussion'], ['trip', 'travel', 'flight', 'train', 'ticket', 'hotel'], ['car', 'bike', 'vehicle', 'service'], ['exam', 'test', 'study', 'revision'], ['phone', 'mobile', 'number', 'contact']].map(g => g.map(stem));

  function search(q, tasks, notes) {
    const qw = [...new Set(words(q))]; if (!qw.length) return { tasks: [], passages: [] };
    const docs = [];
    for (const t of tasks) docs.push({ t, w: words([t.title, t.notes || '', ...(t.tags || [])].join(' ')) });
    for (const n of notes) { const tw = words((n.title || '') + ' ' + (n.tags || []).join(' ')); const ss = sentences(n.text || ''); (ss.length ? ss : [n.title || '']).forEach(s => docs.push({ n, s, w: words(s), tw })); }
    const df = w => docs.filter(d => d.w.some(x => same(x, w)) || d.tw?.some(x => same(x, w))).length;
    const same = (x, w) => x === w || (w.length > 3 && x.startsWith(w)) || (x.length > 3 && w.startsWith(x) && w.length - x.length < 3);
    const idf = qw.map(w => Math.log(1 + docs.length / (1 + df(w))) + .2);
    for (const d of docs) {
      d.n0 = 0; d.hit = 0;
      qw.forEach((w, i) => {
        if (d.w.some(x => same(x, w))) { d.n0 += idf[i]; d.hit++; }
        else if (d.tw?.some(x => same(x, w))) { d.n0 += idf[i] * .7; d.hit++; }
        else { const g = SYN.find(g => g.includes(w)); if (g && d.w.some(x => g.includes(x))) { d.n0 += idf[i] * .3; d.hit += .4; } }
      });
      d.sc = d.n0 * (d.hit / qw.length) / (1 + d.w.length * .01);
    }
    docs.sort((a, b) => b.sc - a.sc);
    const best = docs[0]?.sc || 0, good = docs.filter(d => d.sc > 0 && d.sc >= best * .45);
    return { best, tasks: good.filter(d => d.t).slice(0, 5).map(d => d.t), passages: good.filter(d => d.n).slice(0, 4).map(d => ({ note: d.n, text: d.s })), first: good[0] };
  }

  const nice = (d, now = new Date()) => {
    const k = dayDiff(d, iso(now)); if (k === 0) return 'today'; if (k === 1) return 'tomorrow'; if (k === -1) return 'yesterday';
    const x = toDate(d); return x.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', ...(Math.abs(k) > 180 && { year: 'numeric' }) });
  };
  const clock = t => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? ' am' : ' pm'); };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  function ask(q, tasks, notes, now = new Date()) {
    const s = q.toLowerCase().trim(), today = iso(now), open = tasks.filter(t => !t.done);
    const by = (a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.time || '99').localeCompare(b.time || '99') || b.priority - a.priority;
    const list = (ts, some, none) => ({ text: ts.length ? some : none, tasks: ts.sort(by), passages: [] });
    const tag = s.match(/#([\p{L}\p{N}_-]+)/u);
    if (tag) { const ts = open.filter(t => t.tags?.includes(tag[1])), ns = notes.filter(n => n.tags?.includes(tag[1])); return { text: `${plural(ts.length, 'open task')} and ${plural(ns.length, 'note')} tagged #${tag[1]}.`, tasks: ts.sort(by), passages: ns.map(n => ({ note: n, text: (n.text || '').slice(0, 140) })) }; }
    if (/\b(overdue|late|missed|pending from)\b/.test(s)) { const ts = open.filter(t => t.due && t.due < today); return list(ts, `${plural(ts.length, 'task')} overdue.`, 'Nothing is overdue.'); }
    if (/\b(finish|finished|complete|completed|did i (?:do|finish)|done)\b/.test(s) && /\b(what|how many|which|show|list|tasks?)\b/.test(s)) {
      const wk = /\bweek\b/.test(s), from = wk ? iso(addDays(now, -6)) : /\btoday\b/.test(s) ? today : null;
      const ts = tasks.filter(t => { const d = t.done ? t.doneAt : t.lastDone; return d && (!from || iso(new Date(d)) >= from); });
      const when = wk ? ' in the last 7 days' : from ? ' today' : '';
      return list(ts, `You finished ${plural(ts.length, 'task')}${when}.`, `No finished tasks${when}.`);
    }
    if (/\b(should i do|do (?:first|next)|start with|focus|most important|top task|kya karu)\b/.test(s)) {
      const ts = open.map(t => ({ t, x: score(t, today, t.minutes || guessMinutes(t.title)) })).sort((a, b) => b.x.n - a.x.n).slice(0, 3);
      return { text: ts.length ? `Start with “${ts[0].t.title}” (${ts[0].x.why.replace('due that day', 'due today').replace('due the day after', 'due tomorrow')}).` : 'You have no open tasks.', tasks: ts.map(x => x.t), passages: [] };
    }
    if (/\b(urgent|high priority|important tasks?)\b/.test(s)) { const ts = open.filter(t => t.priority === 3 || (/important/.test(s) && t.priority === 2)); return list(ts, `${plural(ts.length, 'open task')} marked ${/important/.test(s) ? 'high or important' : 'high priority'}.`, 'No open tasks are marked high priority.'); }
    // a day or a week, when the question is about nothing else
    const rest = words(s.replace(/\b(this|next|coming)?\s*(week|weekend|month)\b/g, ' ').replace(/\b(today|tomorrow|tonight|kal|aaj|parso|due|tasks?|todos?|plan(?:ned)?|schedule|list|on|have|open|pending|left|remaining|anything|day|after|(?:sun|mon|tues|wednes|thurs|fri|satur)day)\b/g, ' '));
    if (!rest.length || rest.every(w => /^\d+(st|nd|rd|th)?$|^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/.test(w))) {
      if (/\bthis week\b|\bweek\b/.test(s)) { const nx = /next week/.test(s), mon = addDays(now, -((now.getDay() + 6) % 7) + (nx ? 7 : 0)), a = nx ? iso(mon) : today, b = iso(addDays(mon, 6)); const ts = open.filter(t => t.due >= a && t.due <= b); return list(ts, `${plural(ts.length, 'task')} due ${nx ? 'next' : 'this'} week, up to ${nice(b, now)}.`, `Nothing is due ${nx ? 'next' : 'this'} week.`); }
      const d = parseTask('x ' + s.replace(/[?]/g, ''), now).due;
      if (d) { const ts = open.filter(t => t.due === d); return list(ts, `${plural(ts.length, 'task')} due ${nice(d, now)}.`, `Nothing is due ${nice(d, now)}.`); }
      if (/\b(tasks?|todos?|pending|left|remaining|open)\b/.test(s)) return list([...open], `You have ${plural(open.length, 'open task')}.`, 'You have no open tasks.');
    }
    const r = search(q.replace(/[?]/g, ''), tasks, notes);
    if (!r.first) return { text: 'I found nothing about that in your tasks or notes. Try a word you would have used when writing it.', tasks: [], passages: [] };
    const f = r.first; let text;
    if (/\b(when|kab|what time|date)\b/.test(s) && r.tasks[0]?.due) { const t = r.tasks[0]; text = `“${t.title}” is ${t.done ? 'done; it was ' : ''}due ${nice(t.due, now)}${t.time ? ' at ' + clock(t.time) : ''}.`; }
    else if (f.n) text = `The closest match is in “${f.n.title || 'Untitled note'}”.`;
    else text = `The closest match is ${f.t.done ? 'a finished' : 'an open'} task.`;
    return { text, tasks: r.tasks, passages: r.passages };
  }

  const api = { iso, toDate, addDays, dayDiff, mins, hhmm, parseTask, parseMany, nextRepeat, planDay, guessMinutes, summarise, tidy, findTasks, ask, search, nice, clock, plural };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Smart = api;
})(typeof window !== 'undefined' ? window : globalThis);
