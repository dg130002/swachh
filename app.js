(function () {
  'use strict';

  /* ================= 1. MASTER TIMETABLE & CONSTANTS ================= */
  const STORAGE_KEY = 'physiotrack_attendance_v1';
  const DEFAULT_SEM_START = '2026-11-25';
  const DEFAULT_SEM_END = '2027-07-31';

  const SUBJECTS = [
    { id:'ortho', name:'Physiotherapy in Orthopaedics', short:'Orthopaedics', code:'Ortho', colorVar:'var(--sub-ortho)', bgVar:'var(--sub-ortho-bg)', textVar:'var(--sub-ortho-text)' },
    { id:'surgery', name:'Physiotherapy in Surgery including Gynecology and Obstetrics', short:'Surgery & OBG', code:'Surg', colorVar:'var(--sub-surg)', bgVar:'var(--sub-surg-bg)', textVar:'var(--sub-surg-text)' },
    { id:'dpr', name:'Disability Prevention and Rehabilitation', short:'DPR & Rehab', code:'DPR', colorVar:'var(--sub-dpr)', bgVar:'var(--sub-dpr-bg)', textVar:'var(--sub-dpr-text)' },
    { id:'neuro', name:'Physiotherapy in Neurology and Neurosurgery', short:'Neurology', code:'Neuro', colorVar:'var(--sub-neuro)', bgVar:'var(--sub-neuro-bg)', textVar:'var(--sub-neuro-text)' },
    { id:'genmed', name:'Physiotherapy in General Medicine including Paediatrics', short:'Gen Med & Paeds', code:'GenMed', colorVar:'var(--sub-med)', bgVar:'var(--sub-med-bg)', textVar:'var(--sub-med-text)' }
  ];
  const SUBJECT_MAP = Object.fromEntries(SUBJECTS.map(s => [s.id, s]));

  const DEFAULT_TEACHERS = [
    'Arka Mukherjee',
    'SK Taimul Ali',
    'Dr. Sayani Halder',
    'Ayan Samanta',
    'Dipayan Mallick'
  ];

  // 0 = Sunday, 1 = Monday ... 6 = Saturday
  const WEEKLY_ROUTINE = {
    0: [],
    1: [
      { time:'10:00 AM - 11:00 AM', subjectId:'ortho', teacher:'Arka Mukherjee' },
      { time:'11:00 AM - 12:00 PM', subjectId:'ortho', teacher:'Arka Mukherjee' },
      { time:'12:00 PM - 01:00 PM', subjectId:'surgery', teacher:'SK Taimul Ali' },
      { time:'01:30 PM - 02:30 PM', subjectId:'dpr', teacher:'Dr. Sayani Halder' },
      { time:'02:30 PM - 03:30 PM', subjectId:'neuro', teacher:'Ayan Samanta' },
      { time:'03:30 PM - 04:30 PM', subjectId:'neuro', teacher:'Ayan Samanta' }
    ],
    2: [
      { time:'10:00 AM - 11:00 AM', subjectId:'genmed', teacher:'SK Taimul Ali' },
      { time:'11:00 AM - 12:00 PM', subjectId:'genmed', teacher:'SK Taimul Ali' },
      { time:'12:00 PM - 01:00 PM', subjectId:'dpr', teacher:'Dr. Sayani Halder' },
      { time:'01:30 PM - 02:30 PM', subjectId:'neuro', teacher:'Ayan Samanta' },
      { time:'02:30 PM - 03:30 PM', subjectId:'surgery', teacher:'SK Taimul Ali' },
      { time:'03:30 PM - 04:30 PM', subjectId:'surgery', teacher:'SK Taimul Ali' }
    ],
    3: [
      { time:'10:00 AM - 11:00 AM', subjectId:'surgery', teacher:'SK Taimul Ali' },
      { time:'11:00 AM - 12:00 PM', subjectId:'surgery', teacher:'Arka Mukherjee' },
      { time:'12:00 PM - 01:00 PM', subjectId:'neuro', teacher:'Ayan Samanta' },
      { time:'01:30 PM - 02:30 PM', subjectId:'ortho', teacher:'Arka Mukherjee' },
      { time:'02:30 PM - 03:30 PM', subjectId:'ortho', teacher:'Arka Mukherjee' },
      { time:'03:30 PM - 04:30 PM', subjectId:'genmed', teacher:'SK Taimul Ali' }
    ],
    4: [
      { time:'10:00 AM - 11:00 AM', subjectId:'neuro', teacher:'Ayan Samanta' },
      { time:'11:00 AM - 12:00 PM', subjectId:'genmed', teacher:'SK Taimul Ali' },
      { time:'12:00 PM - 01:00 PM', subjectId:'surgery', teacher:'SK Taimul Ali' },
      { time:'01:30 PM - 02:30 PM', subjectId:'genmed', teacher:'SK Taimul Ali' },
      { time:'02:30 PM - 03:30 PM', subjectId:'neuro', teacher:'Ayan Samanta' },
      { time:'03:30 PM - 04:30 PM', subjectId:'surgery', teacher:'SK Taimul Ali' }
    ],
    5: [
      { time:'10:00 AM - 11:00 AM', subjectId:'ortho', teacher:'Arka Mukherjee' },
      { time:'11:00 AM - 12:00 PM', subjectId:'ortho', teacher:'Arka Mukherjee' },
      { time:'12:00 PM - 01:00 PM', subjectId:'genmed', teacher:'Ayan Samanta' },
      { time:'01:30 PM - 02:30 PM', subjectId:'neuro', teacher:'Ayan Samanta' },
      { time:'02:30 PM - 03:30 PM', subjectId:'genmed', teacher:'Dipayan Mallick' },
      { time:'03:30 PM - 04:30 PM', subjectId:'surgery', teacher:'SK Taimul Ali' }
    ],
    6: [
      { time:'10:00 AM - 11:00 AM', subjectId:'genmed', teacher:'Dipayan Mallick' },
      { time:'11:00 AM - 12:00 PM', subjectId:'genmed', teacher:'Ayan Samanta' },
      { time:'12:00 PM - 01:00 PM', subjectId:'dpr', teacher:'Dr. Sayani Halder' }
    ]
  };

  const WEEKDAYS_FULL = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const WEEKDAYS_SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const VALID_PREP = new Set(['pending','revising','ready']);
  const PREP_CYCLE = { pending:'revising', revising:'ready', ready:'pending' };
  const PREP_LABEL = { pending:'Pending', revising:'Revising', ready:'✓ Ready' };

  /* ================= 2. STRICT LOCAL DATE & TIME UTILITIES ================= */
  const isValidYMD = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

  function formatLocalYMD(y, mIdx, d) {
    const dt = new Date(y, mIdx, d);
    return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
  }
  function getLocalTodayStr() {
    const n = new Date();
    return formatLocalYMD(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function getLocalTimestampStr() {
    const n = new Date();
    const dPart = formatLocalYMD(n.getFullYear(), n.getMonth(), n.getDate());
    let h = n.getHours();
    const m = String(n.getMinutes()).padStart(2,'0');
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${dPart} ${String(h).padStart(2,'0')}:${m} ${ap}`;
  }
  function parseLocalYMD(s) {
    if (!isValidYMD(s)) { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function addDaysLocal(s, delta) {
    const d = parseLocalYMD(s);
    return formatLocalYMD(d.getFullYear(), d.getMonth(), d.getDate() + delta);
  }
  function daysBetweenLocal(a, b) {
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  }
  const getWeekdayIndex = (s) => parseLocalYMD(s).getDay();
  function getMondayOfWeek(s) {
    const d = parseLocalYMD(s);
    const dow = d.getDay();
    return formatLocalYMD(d.getFullYear(), d.getMonth(), d.getDate() + (dow === 0 ? -6 : 1 - dow));
  }
  function formatHumanDate(s) {
    const d = parseLocalYMD(s);
    return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  function formatShortMonthDay(s) {
    const d = parseLocalYMD(s);
    return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
  }
  function formatMonthKeyLabel(ym) {
    const [y, m] = ym.split('-').map(Number);
    return `${MONTHS_FULL[(m || 1) - 1]} ${y}`;
  }
  function formatWeekRangeMonSat(monStr) {
    const mon = parseLocalYMD(monStr);
    const sat = parseLocalYMD(addDaysLocal(monStr, 5));
    const m1 = MONTHS_SHORT[mon.getMonth()], m2 = MONTHS_SHORT[sat.getMonth()];
    if (mon.getFullYear() !== sat.getFullYear()) {
      return `${m1} ${mon.getDate()}, ${mon.getFullYear()} – ${m2} ${sat.getDate()}, ${sat.getFullYear()}`;
    }
    return `${m1} ${mon.getDate()} – ${m2} ${sat.getDate()}, ${sat.getFullYear()}`;
  }
  function formatTime24To12(hhmm) {
    if (!hhmm || !hhmm.includes(':')) return hhmm || '';
    const [hs, ms] = hhmm.split(':');
    let h = parseInt(hs, 10);
    const m = String(parseInt(ms, 10)).padStart(2, '0');
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${ap}`;
  }
  function isSlotLiveNow(timeRangeStr) {
    if (typeof timeRangeStr !== 'string' || !timeRangeStr.includes('-')) return false;
    const parts = timeRangeStr.split('-').map(p => p.trim());
    if (parts.length !== 2) return false;
    const toMins = (t) => {
      const m = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (!m) return null;
      let h = parseInt(m[1], 10) % 12;
      if (m[3].toUpperCase() === 'PM') h += 12;
      return h * 60 + parseInt(m[2], 10);
    };
    const s = toMins(parts[0]), e = toMins(parts[1]);
    if (s === null || e === null) return false;
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    return cur >= s && cur < e;
  }
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  /* ================= 3. NOTE NORMALIZATION, STATE & SMART MERGE ================= */
  function normalizeNoteObj(raw) {
    if (typeof raw === 'string') {
      return { topic:raw.slice(0, 500), summary:'', status:'pending', important:false };
    }
    if (raw && typeof raw === 'object') {
      return {
        topic: typeof raw.topic === 'string' ? raw.topic.slice(0, 500) : '',
        summary: typeof raw.summary === 'string' ? raw.summary.slice(0, 5000) : '',
        status: VALID_PREP.has(raw.status) ? raw.status : 'pending',
        important: !!raw.important
      };
    }
    return { topic:'', summary:'', status:'pending', important:false };
  }
  function hasStoredNote(n) {
    return !!(n && (n.topic.trim() || n.summary.trim() || n.important || n.status !== 'pending'));
  }
  function hasVisibleStudyContent(n) {
    return !!(n && (n.topic.trim() || n.summary.trim() || n.important));
  }
  function hasAnyClassNotes(cn) {
    return !!(cn && typeof cn === 'object' && Object.values(cn).some(v => hasStoredNote(normalizeNoteObj(v))));
  }

  function createDefaultState() {
    return {
      version: 2,
      settings: {
        targetPercent: 75,
        theme: 'light',
        semesterStart: DEFAULT_SEM_START,
        semesterEnd: DEFAULT_SEM_END,
        lastCrName: ''
      },
      days: {}
    };
  }

  function sanitizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;
    if (raw.settings && typeof raw.settings === 'object') {
      const t = parseInt(raw.settings.targetPercent, 10);
      if (!Number.isNaN(t) && t >= 1 && t <= 100) base.settings.targetPercent = t;
      if (raw.settings.theme === 'dark' || raw.settings.theme === 'light') base.settings.theme = raw.settings.theme;
      if (isValidYMD(raw.settings.semesterStart)) base.settings.semesterStart = raw.settings.semesterStart;
      if (isValidYMD(raw.settings.semesterEnd)) base.settings.semesterEnd = raw.settings.semesterEnd;
      if (base.settings.semesterEnd < base.settings.semesterStart) {
        base.settings.semesterStart = DEFAULT_SEM_START;
        base.settings.semesterEnd = DEFAULT_SEM_END;
      }
      if (typeof raw.settings.lastCrName === 'string') base.settings.lastCrName = raw.settings.lastCrName.slice(0, 80);
    }

    const validSt = new Set(['attended','absent','cancelled']);
    if (raw.days && typeof raw.days === 'object') {
      for (const [dateStr, dv] of Object.entries(raw.days)) {
        if (!isValidYMD(dateStr) || !dv || typeof dv !== 'object') continue;
        const clean = { records:{}, classNotes:{}, extras:[], generalNotes:[], note:'' };

        if (dv.records && typeof dv.records === 'object') {
          for (const [k, st] of Object.entries(dv.records)) {
            if (validSt.has(st) && /^\d+$/.test(k)) clean.records[k] = st;
          }
        }
        if (dv.classNotes && typeof dv.classNotes === 'object') {
          for (const [k, val] of Object.entries(dv.classNotes)) {
            if (!/^\d+$/.test(k)) continue;
            const n = normalizeNoteObj(val);
            if (hasStoredNote(n)) clean.classNotes[k] = n;
          }
        }
        if (Array.isArray(dv.extras)) {
          for (const ext of dv.extras) {
            if (!ext || typeof ext !== 'object') continue;
            clean.extras.push({
              id: typeof ext.id === 'string' && ext.id ? ext.id : ('ext_' + Date.now() + '_' + Math.random().toString(36).slice(2,6)),
              time: typeof ext.time === 'string' && ext.time.trim() ? ext.time.trim() : '04:30 PM - 05:30 PM',
              subjectId: SUBJECT_MAP[ext.subjectId] ? ext.subjectId : SUBJECTS[0].id,
              teacher: typeof ext.teacher === 'string' && ext.teacher.trim() ? ext.teacher.trim() : DEFAULT_TEACHERS[0],
              status: validSt.has(ext.status) ? ext.status : null,
              topicNote: typeof ext.topicNote === 'string' ? ext.topicNote.slice(0, 500) : '',
              topicSummary: typeof ext.topicSummary === 'string' ? ext.topicSummary.slice(0, 5000) : '',
              topicStatus: VALID_PREP.has(ext.topicStatus) ? ext.topicStatus : 'pending',
              topicImportant: !!ext.topicImportant
            });
          }
        }
        if (Array.isArray(dv.generalNotes)) {
          for (const gn of dv.generalNotes) {
            if (!gn || typeof gn !== 'object') continue;
            const n = normalizeNoteObj(gn);
            if (!hasVisibleStudyContent(n)) continue;
            clean.generalNotes.push({
              id: typeof gn.id === 'string' && gn.id ? gn.id : ('gn_' + Date.now() + '_' + Math.random().toString(36).slice(2,6)),
              subjectId: SUBJECT_MAP[gn.subjectId] ? gn.subjectId : 'general',
              ...n
            });
          }
        }
        if (typeof dv.note === 'string') clean.note = dv.note.slice(0, 2000);
        const lk = (dv.lock && typeof dv.lock === 'object') ? dv.lock : (dv.locked ? dv : null);
        if (lk && lk.locked === true) {
          clean.lock = {
            locked: true,
            crName: typeof lk.crName === 'string' && lk.crName.trim() ? lk.crName.trim().slice(0,80) : 'Class Representative',
            signatureDataUrl: typeof lk.signatureDataUrl === 'string' && lk.signatureDataUrl.startsWith('data:image/') ? lk.signatureDataUrl : '',
            signedAt: typeof lk.signedAt === 'string' ? lk.signedAt : ''
          };
        }
        if (Object.keys(clean.records).length || hasAnyClassNotes(clean.classNotes) || clean.extras.length || clean.generalNotes.length || clean.note.trim() || (clean.lock && clean.lock.locked)) {
          base.days[dateStr] = clean;
        }
      }
    }
    return base;
  }

  function mergeNotesIntoDay(targetDay, sourceDay) {
    if (!sourceDay) return;
    if (sourceDay.classNotes) {
      for (const [k, rawN] of Object.entries(sourceDay.classNotes)) {
        const curN = normalizeNoteObj(targetDay.classNotes[k]);
        const impN = normalizeNoteObj(rawN);
        if (!hasStoredNote(curN) && hasStoredNote(impN)) {
          targetDay.classNotes[k] = impN;
        } else if (hasStoredNote(impN)) {
          if (!curN.topic.trim() && impN.topic.trim()) curN.topic = impN.topic;
          if (!curN.summary.trim() && impN.summary.trim()) curN.summary = impN.summary;
          if (!curN.important && impN.important) curN.important = true;
          if (curN.status === 'pending' && impN.status !== 'pending') curN.status = impN.status;
          targetDay.classNotes[k] = curN;
        }
      }
    }
    const seenGn = new Set((targetDay.generalNotes || []).map(x => x.id));
    (sourceDay.generalNotes || []).forEach(gn => {
      if (!seenGn.has(gn.id)) {
        targetDay.generalNotes.push(JSON.parse(JSON.stringify(gn)));
        seenGn.add(gn.id);
      }
    });
    if (!targetDay.note.trim() && sourceDay.note.trim()) targetDay.note = sourceDay.note;
  }

  function mergeStates(current, imported) {
    const merged = sanitizeState(JSON.parse(JSON.stringify(current)));
    if (!merged.settings.lastCrName && imported.settings.lastCrName) {
      merged.settings.lastCrName = imported.settings.lastCrName;
    }
    for (const [dStr, impDay] of Object.entries(imported.days)) {
      const curDay = merged.days[dStr];
      if (curDay && curDay.lock && curDay.lock.locked) {
        mergeNotesIntoDay(curDay, impDay);
        continue;
      }
      if (impDay.lock && impDay.lock.locked) {
        const adopted = JSON.parse(JSON.stringify(impDay));
        if (curDay) mergeNotesIntoDay(adopted, curDay);
        merged.days[dStr] = adopted;
        continue;
      }
      if (!curDay) {
        merged.days[dStr] = JSON.parse(JSON.stringify(impDay));
      } else {
        curDay.records = { ...impDay.records, ...curDay.records };
        mergeNotesIntoDay(curDay, impDay);
        const seenIds = new Set((curDay.extras || []).map(x => x.id));
        (impDay.extras || []).forEach(ext => {
          if (!seenIds.has(ext.id)) { curDay.extras.push(JSON.parse(JSON.stringify(ext))); seenIds.add(ext.id); }
        });
      }
    }
    return sanitizeState(merged);
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? sanitizeState(JSON.parse(raw)) : createDefaultState();
    } catch (_) { return createDefaultState(); }
  }

  let state = loadState();
  let activeTab = 'today';
  let selectedDate = getLocalTodayStr();
  let selectedWeekMonday = getMondayOfWeek(selectedDate);
  let routineFilterDay = 'all';

  // Study Notes tab state
  let notesSearchQuery = '';
  let notesSubjectFilter = 'all';
  let notesStatusFilter = 'all';
  let notesMonthFilter = 'all';
  let notesViewMode = 'day';
  const openNoteDrawers = new Set();

  // Stats tab state
  let activeStatsSubTab = 'subjects';
  let statsFilterMode = 'semester';
  let statsCustomStart = state.settings.semesterStart;
  let statsCustomEnd = state.settings.semesterEnd;
  let selectedTrendWeekIndex = null;

  const initDt = parseLocalYMD(selectedDate);
  let calYear = initDt.getFullYear();
  let calMonth = initDt.getMonth();

  const simState = { scope:'overall', useOverride:false, baseAttended:0, baseConducted:0, attendNext:0, missNext:0 };
  let pendingImportData = null;
  let pendingLockPayload = null;
  let pendingEditNote = null;
  let modalPrepStatus = 'pending';

  function saveState() {
    for (const k of Object.keys(state.days)) {
      const d = state.days[k];
      if (!d || (!Object.keys(d.records||{}).length && !hasAnyClassNotes(d.classNotes) && !(d.extras&&d.extras.length) && !(d.generalNotes&&d.generalNotes.length) && !(d.note&&d.note.trim()) && !(d.lock&&d.lock.locked))) {
        delete state.days[k];
      }
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (_) { showToast('Warning: Could not save to browser storage.'); }
  }

  function ensureDayEntry(dStr) {
    if (!state.days[dStr]) state.days[dStr] = { records:{}, classNotes:{}, extras:[], generalNotes:[], note:'' };
    if (!state.days[dStr].records) state.days[dStr].records = {};
    if (!state.days[dStr].classNotes) state.days[dStr].classNotes = {};
    if (!Array.isArray(state.days[dStr].extras)) state.days[dStr].extras = [];
    if (!Array.isArray(state.days[dStr].generalNotes)) state.days[dStr].generalNotes = [];
    if (typeof state.days[dStr].note !== 'string') state.days[dStr].note = '';
    return state.days[dStr];
  }

  function getSlotNote(dStr, type, key) {
    const day = state.days[dStr];
    if (!day) return normalizeNoteObj(null);
    if (type === 'regular') return normalizeNoteObj(day.classNotes && day.classNotes[key]);
    if (type === 'extra') {
      const ex = (day.extras || []).find(x => x.id === key);
      if (!ex) return normalizeNoteObj(null);
      return normalizeNoteObj({ topic:ex.topicNote, summary:ex.topicSummary, status:ex.topicStatus, important:ex.topicImportant });
    }
    if (type === 'general') {
      const gn = (day.generalNotes || []).find(x => x.id === key);
      return normalizeNoteObj(gn);
    }
    return normalizeNoteObj(null);
  }

  function updateSlotNote(dStr, type, key, patch) {
    const day = ensureDayEntry(dStr);
    if (type === 'regular') {
      const cur = normalizeNoteObj(day.classNotes[key]);
      const next = normalizeNoteObj({ ...cur, ...patch });
      if (hasStoredNote(next)) day.classNotes[key] = next;
      else delete day.classNotes[key];
    } else if (type === 'extra') {
      const ex = day.extras.find(x => x.id === key);
      if (!ex) return;
      if (patch.topic !== undefined) ex.topicNote = String(patch.topic).slice(0, 500);
      if (patch.summary !== undefined) ex.topicSummary = String(patch.summary).slice(0, 5000);
      if (patch.status !== undefined && VALID_PREP.has(patch.status)) ex.topicStatus = patch.status;
      if (patch.important !== undefined) ex.topicImportant = !!patch.important;
    } else if (type === 'general') {
      const gn = day.generalNotes.find(x => x.id === key);
      if (!gn) return;
      if (patch.topic !== undefined) gn.topic = String(patch.topic).slice(0, 500);
      if (patch.summary !== undefined) gn.summary = String(patch.summary).slice(0, 5000);
      if (patch.status !== undefined && VALID_PREP.has(patch.status)) gn.status = patch.status;
      if (patch.important !== undefined) gn.important = !!patch.important;
      if (patch.subjectId !== undefined) gn.subjectId = SUBJECT_MAP[patch.subjectId] ? patch.subjectId : 'general';
    }
    saveState();
  }

  const isDayLocked = (dStr) => !!(state.days[dStr] && state.days[dStr].lock && state.days[dStr].lock.locked === true);
  const isWithinSemester = (dStr) => dStr >= state.settings.semesterStart && dStr <= state.settings.semesterEnd;

  function getSemesterWeekInfo(weekMonStr) {
    const semStartMon = getMondayOfWeek(state.settings.semesterStart);
    const semEndMon = getMondayOfWeek(state.settings.semesterEnd);
    const totalWeeks = Math.max(1, Math.floor(daysBetweenLocal(semStartMon, semEndMon) / 7) + 1);
    const weekNum = Math.floor(daysBetweenLocal(semStartMon, weekMonStr) / 7) + 1;
    return { weekNum, totalWeeks, semStartMon, semEndMon };
  }

  /* ================= 4. ANALYTICS & MATH ENGINE ================= */
  function formatPercent(att, cond) {
    if (cond <= 0) return '—';
    const r = Math.round((att / cond) * 1000) / 10;
    return Number.isInteger(r) ? `${r}%` : `${r.toFixed(1)}%`;
  }

  function getTargetAdvice(att, cond, target) {
    if (cond === 0) return { state:'neutral', badge:'No Classes Yet', message:'Mark classes as Attended or Absent to track progress.' };
    const lhs = att * 100, rhs = cond * target;
    if (lhs >= rhs) {
      const maxMiss = Math.floor((lhs - rhs) / target);
      if (maxMiss === 0) return { state:'safe', badge:`On Track (≥ ${target}%)`, message:`Safe (0 buffer): Attend your next class to stay ≥ ${target}%.` };
      return { state:'safe', badge:`Safe (≥ ${target}%)`, message:`Safe: You can miss ${maxMiss} more ${maxMiss===1?'class':'classes'} and stay ≥ ${target}%.` };
    }
    if (target >= 100) return { state:'warn', badge:`Below ${target}%`, message:'Warning: 100% cannot be reached after a missed class.' };
    const need = Math.ceil((rhs - lhs) / (100 - target));
    return { state:'warn', badge:`Below ${target}%`, message:`Warning: Attend next ${need} ${need===1?'class':'classes'} consecutively to reach ${target}%.` };
  }

  function getDayStats(dStr) {
    const regular = WEEKLY_ROUTINE[getWeekdayIndex(dStr)] || [];
    const day = state.days[dStr];
    const rec = (day && day.records) || {};
    const ext = (day && day.extras) || [];
    let attended=0, absent=0, cancelled=0, unmarked=0, topicCount=0;
    regular.forEach((_, i) => {
      const s = rec[String(i)];
      if (s==='attended') attended++; else if (s==='absent') absent++; else if (s==='cancelled') cancelled++; else unmarked++;
      if (day && day.classNotes && hasVisibleStudyContent(normalizeNoteObj(day.classNotes[String(i)]))) topicCount++;
    });
    ext.forEach(e => {
      if (e.status==='attended') attended++; else if (e.status==='absent') absent++; else if (e.status==='cancelled') cancelled++; else unmarked++;
      if (hasVisibleStudyContent(normalizeNoteObj({ topic:e.topicNote, summary:e.topicSummary, important:e.topicImportant }))) topicCount++;
    });
    const gnCount = (day && Array.isArray(day.generalNotes)) ? day.generalNotes.length : 0;
    topicCount += gnCount;
    const hasDailyNote = !!(day && day.note && day.note.trim());
    return {
      attended, absent, cancelled, unmarked, conducted:attended+absent,
      totalSlots:regular.length+ext.length, hasNote:hasDailyNote || topicCount > 0,
      topicCount, extraCount:ext.length, locked:isDayLocked(dStr)
    };
  }

  function getActiveStatsDateRange() {
    const today = getLocalTodayStr();
    if (statsFilterMode === 'semester') {
      return { start:state.settings.semesterStart, end:state.settings.semesterEnd, label:`${formatHumanDate(state.settings.semesterStart)} – ${formatHumanDate(state.settings.semesterEnd)}` };
    }
    if (statsFilterMode === 'month') {
      const d = parseLocalYMD(today);
      return { start:formatLocalYMD(d.getFullYear(), d.getMonth(), 1), end:formatLocalYMD(d.getFullYear(), d.getMonth()+1, 0), label:`${MONTHS_FULL[d.getMonth()]} ${d.getFullYear()}` };
    }
    if (statsFilterMode === 'last30') {
      const s = addDaysLocal(today, -29);
      return { start:s, end:today, label:`${formatShortMonthDay(s)} – ${formatShortMonthDay(today)}` };
    }
    let s = isValidYMD(statsCustomStart) ? statsCustomStart : state.settings.semesterStart;
    let e = isValidYMD(statsCustomEnd) ? statsCustomEnd : state.settings.semesterEnd;
    if (e < s) { const tmp = s; s = e; e = tmp; }
    return { start:s, end:e, label:`${formatHumanDate(s)} – ${formatHumanDate(e)}` };
  }

  function computeStatsForRange(startStr, endStr) {
    const overall = { attended:0, absent:0, cancelled:0, conducted:0 };
    const bySubject = {};
    SUBJECTS.forEach(s => { bySubject[s.id] = { subject:s, attended:0, absent:0, cancelled:0, conducted:0 }; });
    const byTeacher = {};
    DEFAULT_TEACHERS.forEach(t => { byTeacher[t] = { teacher:t, attended:0, absent:0, cancelled:0, conducted:0, subjectsSet:new Set() }; });
    Object.values(WEEKLY_ROUTINE).forEach(slots => slots.forEach(sl => {
      if (byTeacher[sl.teacher]) byTeacher[sl.teacher].subjectsSet.add(SUBJECT_MAP[sl.subjectId].short);
    }));

    const weekBuckets = {};
    const chronologicalConducted = [];
    let loggedDaysCount=0, lockedDaysCount=0, conductedDaysCount=0, lockedConductedDaysCount=0, totalMarkedCount=0, totalTopicsCount=0;

    function tally(dStr, subId, teacher, st) {
      if (!st) return;
      totalMarkedCount++;
      const wMon = getMondayOfWeek(dStr);
      if (!weekBuckets[wMon]) weekBuckets[wMon] = { weekMon:wMon, attended:0, absent:0, cancelled:0, conducted:0 };
      const addTo = (obj) => {
        if (st==='attended') { obj.attended++; obj.conducted++; }
        else if (st==='absent') { obj.absent++; obj.conducted++; }
        else if (st==='cancelled') { obj.cancelled++; }
      };
      addTo(overall);
      addTo(weekBuckets[wMon]);
      if (bySubject[subId]) addTo(bySubject[subId]);
      if (!byTeacher[teacher]) byTeacher[teacher] = { teacher, attended:0, absent:0, cancelled:0, conducted:0, subjectsSet:new Set() };
      if (SUBJECT_MAP[subId]) byTeacher[teacher].subjectsSet.add(SUBJECT_MAP[subId].short);
      addTo(byTeacher[teacher]);
      if (st === 'attended' || st === 'absent') chronologicalConducted.push(st);
    }

    const sortedDates = Object.keys(state.days).sort();
    for (const dStr of sortedDates) {
      const day = state.days[dStr];
      if (!day) continue;
      if (startStr && dStr < startStr) continue;
      if (endStr && dStr > endStr) continue;
      const regular = WEEKLY_ROUTINE[getWeekdayIndex(dStr)] || [];
      let hasMarked = false;
      let dayConducted = 0;

      regular.forEach((sl, idx) => {
        const st = day.records && day.records[String(idx)];
        if (st) {
          hasMarked = true;
          if (st === 'attended' || st === 'absent') dayConducted++;
          tally(dStr, sl.subjectId, sl.teacher, st);
        }
        if (day.classNotes && hasVisibleStudyContent(normalizeNoteObj(day.classNotes[String(idx)]))) totalTopicsCount++;
      });
      (day.extras || []).forEach(ext => {
        if (ext.status) {
          hasMarked = true;
          if (ext.status === 'attended' || ext.status === 'absent') dayConducted++;
          tally(dStr, ext.subjectId, ext.teacher, ext.status);
        }
        if (hasVisibleStudyContent(normalizeNoteObj({ topic:ext.topicNote, summary:ext.topicSummary, important:ext.topicImportant }))) totalTopicsCount++;
      });
      totalTopicsCount += (day.generalNotes || []).length;
      if (day.note && day.note.trim()) totalTopicsCount++;

      const locked = !!(day.lock && day.lock.locked);
      if (locked) lockedDaysCount++;
      if (dayConducted > 0) {
        conductedDaysCount++;
        if (locked) lockedConductedDaysCount++;
      }
      if (hasMarked || locked || (day.note && day.note.trim()) || hasAnyClassNotes(day.classNotes) || (day.generalNotes && day.generalNotes.length)) {
        loggedDaysCount++;
      }
    }

    let currentStreak = 0;
    for (let i = chronologicalConducted.length - 1; i >= 0; i--) {
      if (chronologicalConducted[i] === 'attended') currentStreak++;
      else break;
    }

    const weeklyTrend = Object.values(weekBuckets)
      .filter(b => b.conducted > 0)
      .sort((a, b) => a.weekMon.localeCompare(b.weekMon))
      .map(b => {
        const { weekNum, totalWeeks } = getSemesterWeekInfo(b.weekMon);
        return {
          ...b, pct:(b.attended/b.conducted)*100, weekNum, totalWeeks,
          shortLabel: (weekNum>=1 && weekNum<=totalWeeks) ? `W${weekNum}` : formatShortMonthDay(b.weekMon),
          rangeLabel: formatWeekRangeMonSat(b.weekMon)
        };
      });

    return {
      overall, bySubject, byTeacher, weeklyTrend,
      loggedDaysCount, lockedDaysCount, conductedDaysCount, lockedConductedDaysCount,
      totalMarkedCount, totalTopicsCount, currentStreak
    };
  }

  function estimateRemainingSemesterClasses(scope) {
    const today = getLocalTodayStr();
    const semStart = state.settings.semesterStart;
    const semEnd = state.settings.semesterEnd;
    if (today > semEnd) return 0;
    const startCursor = today < semStart ? semStart : today;
    const span = daysBetweenLocal(startCursor, semEnd);
    if (span < 0) return 0;
    let rem = 0;
    for (let i = 0; i <= span; i++) {
      const dStr = addDaysLocal(startCursor, i);
      if (isDayLocked(dStr)) continue;
      const slots = WEEKLY_ROUTINE[getWeekdayIndex(dStr)] || [];
      if (!slots.length) continue;
      const rec = (state.days[dStr] && state.days[dStr].records) || {};
      slots.forEach((sl, idx) => {
        if (scope !== 'overall' && sl.subjectId !== scope) return;
        if (!rec[String(idx)]) rem++;
      });
    }
    return rem;
  }

  /* ================= 5. DOM REFERENCES ================= */
  const $ = (id) => document.getElementById(id);
  const els = {
    metaThemeColor:$('metaThemeColor'), headerOverallPill:$('headerOverallPill'),
    quickThemeBtn:$('quickThemeBtn'), themeIconSun:$('themeIconSun'), themeIconMoon:$('themeIconMoon'),
    prevDayBtn:$('prevDayBtn'), nextDayBtn:$('nextDayBtn'), datePickerWrap:$('datePickerWrap'), dateInput:$('dateInput'),
    formattedDateLabel:$('formattedDateLabel'), weekdayLabel:$('weekdayLabel'), todayBadge:$('todayBadge'),
    dayHeaderLockBadge:$('dayHeaderLockBadge'), jumpTodayBtn:$('jumpTodayBtn'),
    outsideSemesterBanner:$('outsideSemesterBanner'), outsideSemesterText:$('outsideSemesterText'), jumpIntoSemesterBtn:$('jumpIntoSemesterBtn'),
    lockedDayBanner:$('lockedDayBanner'), lockedBannerCrName:$('lockedBannerCrName'),
    daySummaryBar:$('daySummaryBar'), quickActionsBar:$('quickActionsBar'),
    markAllAttendedBtn:$('markAllAttendedBtn'), markAllAbsentBtn:$('markAllAbsentBtn'),
    markAllCancelledBtn:$('markAllCancelledBtn'), clearDayBtn:$('clearDayBtn'),
    dayClassContainer:$('dayClassContainer'), openExtraModalBtn:$('openExtraModalBtn'),
    dayGeneralNotesWrap:$('dayGeneralNotesWrap'), openGeneralNoteBtn:$('openGeneralNoteBtn'), dayGeneralNotesList:$('dayGeneralNotesList'),
    dailyNoteInput:$('dailyNoteInput'), noteSavedInd:$('noteSavedInd'),
    crVerifyCard:$('crVerifyCard'), crCardStatusPill:$('crCardStatusPill'), crFutureState:$('crFutureState'),
    crUnlockedState:$('crUnlockedState'), crLockedState:$('crLockedState'), crNameInput:$('crNameInput'),
    sigPadContainer:$('sigPadContainer'), sigPadCanvas:$('sigPadCanvas'), sigPadHint:$('sigPadHint'),
    clearSignatureBtn:$('clearSignatureBtn'), crConfirmCheckbox:$('crConfirmCheckbox'), signAndLockBtn:$('signAndLockBtn'),
    crLockedSigImg:$('crLockedSigImg'), crLockedNameVal:$('crLockedNameVal'), crLockedTimeVal:$('crLockedTimeVal'),
    prevWeekBtn:$('prevWeekBtn'), currWeekBtn:$('currWeekBtn'), nextWeekBtn:$('nextWeekBtn'),
    weekCounterBadge:$('weekCounterBadge'), weekRangeLabel:$('weekRangeLabel'),
    routineToggleBtn:$('routineToggleBtn'), routineDropdownBody:$('routineDropdownBody'),
    routineDayChips:$('routineDayChips'), routineLoadBar:$('routineLoadBar'), fullRoutineContainer:$('fullRoutineContainer'),
    weekOutsideSemBanner:$('weekOutsideSemBanner'), weekOutsideSemText:$('weekOutsideSemText'),
    weekSummaryCard:$('weekSummaryCard'), weekDaysContainer:$('weekDaysContainer'),
    addNoteFromNotesBtn:$('addNoteFromNotesBtn'), printRevisionBtn:$('printRevisionBtn'), exportNotesTxtBtn:$('exportNotesTxtBtn'),
    notesReadinessBar:$('notesReadinessBar'), notesSearchInput:$('notesSearchInput'), clearNotesSearchBtn:$('clearNotesSearchBtn'),
    notesSubjectChips:$('notesSubjectChips'), notesStatusChips:$('notesStatusChips'),
    notesMonthFilter:$('notesMonthFilter'), notesViewToggle:$('notesViewToggle'),
    notesCountLabel:$('notesCountLabel'), notesFeedContainer:$('notesFeedContainer'),
    statsFilterSummaryLabel:$('statsFilterSummaryLabel'), copySummaryBtn:$('copySummaryBtn'),
    statsFilterChips:$('statsFilterChips'), customRangeInputs:$('customRangeInputs'),
    statsCustomStart:$('statsCustomStart'), statsCustomEnd:$('statsCustomEnd'),
    quickInsightsGrid:$('quickInsightsGrid'), overallStatsCard:$('overallStatsCard'),
    barChartTargetBadge:$('barChartTargetBadge'), subjectBarChartContainer:$('subjectBarChartContainer'),
    trendTooltipStrip:$('trendTooltipStrip'), weeklyTrendChartContainer:$('weeklyTrendChartContainer'),
    calPrevMonthBtn:$('calPrevMonthBtn'), calNextMonthBtn:$('calNextMonthBtn'), calTodayBtn:$('calTodayBtn'),
    calMonthTitle:$('calMonthTitle'), monthlyCalendarGrid:$('monthlyCalendarGrid'),
    simScopeSelect:$('simScopeSelect'), simOverrideToggle:$('simOverrideToggle'), simOverrideBox:$('simOverrideBox'),
    simBaseAttended:$('simBaseAttended'), simBaseConducted:$('simBaseConducted'),
    simAttendRange:$('simAttendRange'), simAttendNum:$('simAttendNum'),
    simMissRange:$('simMissRange'), simMissNum:$('simMissNum'), simResetBtn:$('simResetBtn'),
    simResultsContainer:$('simResultsContainer'),
    segSubjectsBtn:$('segSubjectsBtn'), segTeachersBtn:$('segTeachersBtn'), statsBreakdownContainer:$('statsBreakdownContainer'),
    semStartInput:$('semStartInput'), semEndInput:$('semEndInput'), resetSemesterDatesBtn:$('resetSemesterDatesBtn'),
    semesterSummaryBar:$('semesterSummaryBar'), targetDisplayBadge:$('targetDisplayBadge'),
    targetRangeInput:$('targetRangeInput'), targetNumberInput:$('targetNumberInput'), targetPresetChips:$('targetPresetChips'),
    darkModeToggle:$('darkModeToggle'), storageMetaBar:$('storageMetaBar'),
    exportJsonBtn:$('exportJsonBtn'), importJsonBtn:$('importJsonBtn'), importFileInput:$('importFileInput'),
    exportCsvBtn:$('exportCsvBtn'), openResetModalBtn:$('openResetModalBtn'),
    extraClassModal:$('extraClassModal'), extraModalDateSub:$('extraModalDateSub'),
    closeExtraModalBtn:$('closeExtraModalBtn'), cancelExtraModalBtn:$('cancelExtraModalBtn'),
    extraClassForm:$('extraClassForm'), extraSubjectSelect:$('extraSubjectSelect'),
    extraTeacherSelect:$('extraTeacherSelect'), extraCustomTeacherInput:$('extraCustomTeacherInput'),
    extraStartTime:$('extraStartTime'), extraEndTime:$('extraEndTime'), timeSlotPresets:$('timeSlotPresets'),
    extraStatusSelect:$('extraStatusSelect'), extraTopicNoteInput:$('extraTopicNoteInput'),
    editNoteModal:$('editNoteModal'), editNoteModalTitle:$('editNoteModalTitle'), editNoteModalSub:$('editNoteModalSub'),
    closeEditNoteModalBtn:$('closeEditNoteModalBtn'), editNoteForm:$('editNoteForm'),
    editNoteDateGroup:$('editNoteDateGroup'), editNoteDateInput:$('editNoteDateInput'), editNoteSubjectSelect:$('editNoteSubjectSelect'),
    editNoteTopicGroup:$('editNoteTopicGroup'), editNoteTopicInput:$('editNoteTopicInput'),
    editNoteSummaryLabel:$('editNoteSummaryLabel'), editNoteTextarea:$('editNoteTextarea'),
    editNoteMetaGroup:$('editNoteMetaGroup'), editNoteStatusGroup:$('editNoteStatusGroup'),
    editNoteImportantCheck:$('editNoteImportantCheck'), cancelEditNoteBtn:$('cancelEditNoteBtn'),
    saveEditNoteBtn:$('saveEditNoteBtn'), deleteGeneralNoteBtn:$('deleteGeneralNoteBtn'),
    crLockConfirmModal:$('crLockConfirmModal'), closeCrLockModalBtn:$('closeCrLockModalBtn'),
    crLockPreviewDetails:$('crLockPreviewDetails'), crLockModalSigPreview:$('crLockModalSigPreview'),
    cancelCrLockBtn:$('cancelCrLockBtn'), confirmCrLockBtn:$('confirmCrLockBtn'),
    resetConfirmModal:$('resetConfirmModal'), closeResetModalBtn:$('closeResetModalBtn'),
    resetStep1:$('resetStep1'), resetStep2:$('resetStep2'), resetSummaryNote:$('resetSummaryNote'),
    backupBeforeResetBtn:$('backupBeforeResetBtn'), cancelResetStep1Btn:$('cancelResetStep1Btn'),
    proceedResetStep2Btn:$('proceedResetStep2Btn'), cancelResetStep2Btn:$('cancelResetStep2Btn'),
    finalResetConfirmBtn:$('finalResetConfirmBtn'),
    importConfirmModal:$('importConfirmModal'), closeImportModalBtn:$('closeImportModalBtn'),
    importPreviewText:$('importPreviewText'), mergeImportBtn:$('mergeImportBtn'),
    cancelImportBtn:$('cancelImportBtn'), confirmImportBtn:$('confirmImportBtn'),
    toastContainer:$('toastContainer'), toastText:$('toastText')
  };

  /* ================= 6. SIGNATURE PAD CONTROLLER ================= */
  const sigPad = {
    ctx:null, drawing:false, hasInk:false, lx:0, ly:0, mx:0, my:0, bound:false,
    initCanvas() {
      const c = els.sigPadCanvas, box = els.sigPadContainer;
      if (!c || !box) return;
      const r = box.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, r.width, r.height);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      this.ctx = ctx;
      this.hasInk = false;
      els.sigPadHint.classList.remove('hidden');
      if (!this.bound) { this.bindEvents(); this.bound = true; }
    },
    clear() {
      const r = els.sigPadContainer.getBoundingClientRect();
      if (!this.ctx || !r.width) { this.initCanvas(); return; }
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(0, 0, r.width, r.height);
      this.hasInk = false;
      els.sigPadHint.classList.remove('hidden');
    },
    pt(e) {
      const r = els.sigPadCanvas.getBoundingClientRect();
      return { x:e.clientX - r.left, y:e.clientY - r.top };
    },
    bindEvents() {
      const c = els.sigPadCanvas;
      c.addEventListener('pointerdown', (e) => {
        if (isDayLocked(selectedDate)) return;
        e.preventDefault();
        if (!this.ctx || !c.width) this.initCanvas();
        if (!this.ctx) return;
        try { c.setPointerCapture(e.pointerId); } catch (_) {}
        const p = this.pt(e);
        this.drawing = true; this.lx = this.mx = p.x; this.ly = this.my = p.y;
        this.ctx.fillStyle = '#0f172a';
        this.ctx.beginPath(); this.ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2); this.ctx.fill();
        this.hasInk = true;
        els.sigPadHint.classList.add('hidden');
      });
      c.addEventListener('pointermove', (e) => {
        if (!this.drawing || !this.ctx) return;
        e.preventDefault();
        const p = this.pt(e);
        const nmx = (this.lx + p.x) / 2, nmy = (this.ly + p.y) / 2;
        this.ctx.beginPath();
        this.ctx.moveTo(this.mx, this.my);
        this.ctx.quadraticCurveTo(this.lx, this.ly, nmx, nmy);
        this.ctx.stroke();
        this.lx = p.x; this.ly = p.y; this.mx = nmx; this.my = nmy;
      });
      const stop = (e) => {
        if (!this.drawing) return;
        this.drawing = false;
        try { c.releasePointerCapture(e.pointerId); } catch (_) {}
      };
      c.addEventListener('pointerup', stop);
      c.addEventListener('pointercancel', stop);
    },
    exportPng() {
      const src = els.sigPadCanvas;
      const outW = Math.min(460, src.width || 460);
      const ratio = (src.width && src.height) ? (src.height / src.width) : 0.35;
      const outH = Math.max(100, Math.round(outW * ratio));
      const off = document.createElement('canvas');
      off.width = outW; off.height = outH;
      const octx = off.getContext('2d');
      octx.fillStyle = '#ffffff';
      octx.fillRect(0, 0, outW, outH);
      octx.drawImage(src, 0, 0, outW, outH);
      return off.toDataURL('image/png');
    }
  };

  /* ================= 7. TOAST, THEME & TABS ================= */
  let toastTimer = null;
  function showToast(msg) {
    els.toastText.textContent = msg;
    els.toastContainer.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toastContainer.classList.remove('show'), 2600);
  }
  function applyTheme(t) {
    const dark = t === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    els.metaThemeColor.setAttribute('content', dark ? '#0b1120' : '#f4f6f9');
    els.themeIconSun.style.display = dark ? 'block' : 'none';
    els.themeIconMoon.style.display = dark ? 'none' : 'block';
    els.darkModeToggle.checked = dark;
  }
  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
    document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
    if (tab === 'today') renderTodayTab(true);
    else if (tab === 'weekly') renderWeeklyTab();
    else if (tab === 'notes') renderNotesTab();
    else if (tab === 'stats') renderStatsTab();
    else if (tab === 'backup') renderBackupTab();
    window.scrollTo({ top:0, behavior:'instant' });
  }
  function renderHeaderMeta() {
    const { overall } = computeStatsForRange(state.settings.semesterStart, state.settings.semesterEnd);
    const pill = els.headerOverallPill;
    pill.classList.remove('safe','warn');
    if (overall.conducted === 0) { pill.textContent = '0% • Start'; }
    else {
      pill.classList.add(overall.attended * 100 >= overall.conducted * state.settings.targetPercent ? 'safe' : 'warn');
      pill.textContent = `${formatPercent(overall.attended, overall.conducted)} Overall`;
    }
  }

  /* ================= 8. RENDER: TODAY / DAY-WISE TAB ================= */
  function classCardHTML({ keyType, keyVal, time, subjectId, teacher, status, noteObj, isExtra, locked, isToday }) {
    const sub = SUBJECT_MAP[subjectId] || SUBJECTS[0];
    const dis = locked ? 'disabled' : '';
    const live = isToday && status !== 'cancelled' && isSlotLiveNow(time);
    const n = normalizeNoteObj(noteObj);
    const drawerId = `${selectedDate}|${keyType}|${keyVal}`;
    const isOpen = openNoteDrawers.has(drawerId);
    const hasDetails = !!(n.summary.trim() || n.status !== 'pending');

    return `
      <article class="class-card ${status ? 'status-'+status : ''} ${live?'is-live':''}" style="--sub-color:${sub.colorVar};--sub-bg:${sub.bgVar};--sub-text:${sub.textVar};">
        <div class="class-top-row">
          <div class="class-meta-left">
            <span class="time-badge tabular">${escapeHtml(time)}</span>
            <span class="subject-tag">${escapeHtml(sub.short)}</span>
            ${live ? '<span class="pill pill-live">● Live Now</span>' : ''}
            ${isExtra ? '<span class="extra-badge">Extra / Sub</span>' : ''}
          </div>
          ${isExtra && !locked ? `<button type="button" class="delete-extra-btn" data-delete-extra="${escapeHtml(keyVal)}" aria-label="Remove extra class">✕</button>` : ''}
        </div>
        <div class="class-subject">${escapeHtml(sub.name)}</div>
        <div class="class-teacher"><span>${escapeHtml(teacher)}</span></div>
        <div class="status-btn-group">
          <button type="button" ${dis} class="status-btn btn-attended ${status==='attended'?'selected':''}" aria-pressed="${status==='attended'}" data-mark-type="${keyType}" data-mark-key="${escapeHtml(keyVal)}" data-mark-status="attended">✓ Attended</button>
          <button type="button" ${dis} class="status-btn btn-absent ${status==='absent'?'selected':''}" aria-pressed="${status==='absent'}" data-mark-type="${keyType}" data-mark-key="${escapeHtml(keyVal)}" data-mark-status="absent">✕ Absent</button>
          <button type="button" ${dis} class="status-btn btn-cancelled ${status==='cancelled'?'selected':''}" aria-pressed="${status==='cancelled'}" data-mark-type="${keyType}" data-mark-key="${escapeHtml(keyVal)}" data-mark-status="cancelled">⊘ Cancelled</button>
        </div>
        <div class="topic-note-wrap ${n.topic.trim() ? 'has-note' : ''}">
          <input type="text" class="topic-note-input" maxlength="500"
            data-note-type="${keyType}" data-note-key="${escapeHtml(keyVal)}"
            value="${escapeHtml(n.topic)}"
            placeholder="Topic taught in class..." />
          <button type="button" class="topic-imp-btn ${n.important ? 'active' : ''}"
            data-toggle-imp-type="${keyType}" data-toggle-imp-key="${escapeHtml(keyVal)}"
            title="Toggle High-Yield / Exam Important" aria-pressed="${n.important}">🔥</button>
          <button type="button" class="topic-expand-btn ${hasDetails ? 'has-details' : ''} ${isOpen ? 'open' : ''}"
            data-toggle-drawer="${escapeHtml(drawerId)}"
            title="Summary & Preparation Status">${isOpen ? 'Hide' : (hasDetails ? 'Details •' : '+ Details')}</button>
        </div>
        <div class="topic-details-drawer ${isOpen ? 'open' : ''}" data-drawer-box="${escapeHtml(drawerId)}">
          <div class="topic-drawer-top">
            <div class="prep-mini-row">
              <button type="button" class="prep-mini-btn ${n.status==='pending'?'active':''}" data-prep-type="${keyType}" data-prep-key="${escapeHtml(keyVal)}" data-prep="pending">Pending</button>
              <button type="button" class="prep-mini-btn ${n.status==='revising'?'active':''}" data-prep-type="${keyType}" data-prep-key="${escapeHtml(keyVal)}" data-prep="revising">Revising</button>
              <button type="button" class="prep-mini-btn ${n.status==='ready'?'active':''}" data-prep-type="${keyType}" data-prep-key="${escapeHtml(keyVal)}" data-prep="ready">✓ Ready</button>
            </div>
            <span class="topic-saved-tag">Saved</span>
          </div>
          <textarea class="topic-summary-input" rows="3" maxlength="5000"
            data-summary-type="${keyType}" data-summary-key="${escapeHtml(keyVal)}"
            placeholder="Key points, definitions, special tests, management steps...">${escapeHtml(n.summary)}</textarea>
        </div>
      </article>
    `;
  }

  function renderDayGeneralNotes() {
    const day = state.days[selectedDate];
    const list = (day && Array.isArray(day.generalNotes)) ? day.generalNotes : [];
    if (!list.length) {
      els.dayGeneralNotesList.innerHTML = '<div class="day-general-empty">No extra study / clinical posting notes for this date.</div>';
      return;
    }
    els.dayGeneralNotesList.innerHTML = list.map(gn => {
      const sub = SUBJECT_MAP[gn.subjectId];
      const accent = sub ? sub.colorVar : 'var(--primary)';
      const badgeHtml = sub
        ? `<span class="subject-tag" style="background:${sub.bgVar};color:${sub.textVar};">${escapeHtml(sub.short)}</span>`
        : '<span class="pill pill-blue">General / Clinical</span>';
      return `
        <div class="day-general-item ${gn.important ? 'is-important' : ''}" style="--sub-color:${accent};">
          <div class="note-topic-meta">
            <div class="note-topic-tags">
              ${badgeHtml}
              ${gn.important ? '<span class="pill pill-amber">🔥 Exam</span>' : ''}
            </div>
            <div class="note-action-group">
              <button type="button" class="prep-badge-btn prep-${gn.status}"
                data-cycle-date="${selectedDate}" data-cycle-type="general" data-cycle-key="${escapeHtml(gn.id)}"
                title="Tap to cycle status">${PREP_LABEL[gn.status]}</button>
              <button type="button" class="note-edit-link"
                data-day-edit-gn="${escapeHtml(gn.id)}">Edit</button>
            </div>
          </div>
          <div class="note-topic-title">${escapeHtml(gn.topic || '(Untitled Note)')}</div>
          ${gn.summary.trim() ? `<div class="note-topic-summary">${escapeHtml(gn.summary)}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  function renderCrCard(resetPad) {
    const today = getLocalTodayStr();
    const day = state.days[selectedDate];
    const locked = isDayLocked(selectedDate);
    const isFuture = selectedDate > today;
    els.crVerifyCard.classList.toggle('locked', locked);
    els.crCardStatusPill.style.display = locked ? 'inline-flex' : 'none';

    if (locked) {
      const lk = day.lock;
      els.crFutureState.style.display = 'none';
      els.crUnlockedState.style.display = 'none';
      els.crLockedState.style.display = 'block';
      els.crLockedNameVal.textContent = lk.crName || 'Class Representative';
      els.crLockedTimeVal.textContent = lk.signedAt || 'Verified';
      els.crLockedSigImg.src = lk.signatureDataUrl || '';
      els.crLockedSigImg.style.display = lk.signatureDataUrl ? 'block' : 'none';
    } else if (isFuture) {
      els.crFutureState.style.display = 'block';
      els.crUnlockedState.style.display = 'none';
      els.crLockedState.style.display = 'none';
    } else {
      els.crFutureState.style.display = 'none';
      els.crUnlockedState.style.display = 'block';
      els.crLockedState.style.display = 'none';
      if (resetPad) {
        els.crNameInput.value = state.settings.lastCrName || '';
        els.crConfirmCheckbox.checked = false;
        requestAnimationFrame(() => sigPad.initCanvas());
      }
    }
  }

  function renderTodayTab(resetPad = false) {
    const today = getLocalTodayStr();
    const isToday = selectedDate === today;
    const dow = getWeekdayIndex(selectedDate);
    const regular = WEEKLY_ROUTINE[dow] || [];
    const day = state.days[selectedDate];
    const records = (day && day.records) || {};
    const classNotes = (day && day.classNotes) || {};
    const extras = (day && day.extras) || [];
    const locked = isDayLocked(selectedDate);
    const inSem = isWithinSemester(selectedDate);

    els.dateInput.value = selectedDate;
    els.formattedDateLabel.textContent = formatHumanDate(selectedDate);
    els.weekdayLabel.textContent = WEEKDAYS_FULL[dow];
    els.todayBadge.style.display = isToday ? 'inline-flex' : 'none';
    els.dayHeaderLockBadge.style.display = locked ? 'inline-flex' : 'none';
    els.jumpTodayBtn.style.display = isToday ? 'none' : 'inline-flex';

    if (!inSem) {
      els.outsideSemesterText.textContent = `Outside semester dates: ${formatHumanDate(state.settings.semesterStart)} – ${formatHumanDate(state.settings.semesterEnd)}`;
      els.outsideSemesterBanner.classList.add('show');
    } else {
      els.outsideSemesterBanner.classList.remove('show');
    }

    if (locked) {
      els.lockedBannerCrName.textContent = (day.lock && day.lock.crName) || 'CR';
      els.lockedDayBanner.classList.add('show');
    } else {
      els.lockedDayBanner.classList.remove('show');
    }

    const st = getDayStats(selectedDate);
    const pctStr = formatPercent(st.attended, st.conducted);
    const pctTone = st.conducted > 0 ? (st.attended * 100 >= st.conducted * state.settings.targetPercent ? 'safe' : 'warn') : 'neutral';
    els.daySummaryBar.innerHTML = `
      <div class="day-summary-counts tabular">
        <strong>${isToday ? 'Today:' : WEEKDAYS_SHORT[dow]+':'}</strong>
        <span class="count-chip green">${st.attended} Attended</span>
        <span class="count-chip red">${st.absent} Absent</span>
        <span class="count-chip gray">${st.cancelled} Cancelled</span>
      </div>
      <span class="pct-badge ${pctTone} tabular" style="min-width:48px;padding:3px 9px;font-size:12.5px;">${pctStr}</span>
    `;

    const hasClasses = regular.length > 0 || extras.length > 0;
    els.quickActionsBar.style.display = hasClasses ? 'grid' : 'none';
    [els.markAllAttendedBtn, els.markAllAbsentBtn, els.markAllCancelledBtn, els.clearDayBtn].forEach(b => b.disabled = locked);

    let html = '';
    if (dow === 0) {
      html += `<div class="holiday-card"><div class="holiday-icon">☀️</div><h3>Sunday Holiday</h3><p>No regular classes scheduled today.${locked ? ' Attendance is verified &amp; locked.' : ' Use the button below if an extra session took place.'}</p></div>`;
    } else {
      regular.forEach((slot, idx) => {
        if (dow >= 1 && dow <= 5 && idx === 3) {
          html += `<div class="recess-divider"><span class="recess-pill tabular">☕ Recess • 01:00 PM – 01:30 PM</span></div>`;
        }
        html += classCardHTML({
          keyType:'regular', keyVal:String(idx), time:slot.time, subjectId:slot.subjectId,
          teacher:slot.teacher, status:records[String(idx)]||null,
          noteObj:classNotes[String(idx)] || null, isExtra:false, locked, isToday
        });
      });
      if (dow === 6) html += `<div class="sat-note-strip">No scheduled classes after 1:00 PM on Saturday</div>`;
    }

    if (extras.length > 0) {
      html += `<div class="section-label" style="margin-top:8px;margin-bottom:2px;">Extra / Substitute Classes (${extras.length})</div>`;
      extras.forEach(e => {
        html += classCardHTML({
          keyType:'extra', keyVal:e.id, time:e.time, subjectId:e.subjectId,
          teacher:e.teacher, status:e.status||null,
          noteObj:{ topic:e.topicNote, summary:e.topicSummary, status:e.topicStatus, important:e.topicImportant },
          isExtra:true, locked, isToday
        });
      });
    }
    els.dayClassContainer.innerHTML = html;

    els.openExtraModalBtn.disabled = locked;
    els.openExtraModalBtn.style.display = locked ? 'none' : 'flex';

    renderDayGeneralNotes();

    els.dailyNoteInput.disabled = false;
    const noteVal = (day && day.note) || '';
    if (document.activeElement !== els.dailyNoteInput) els.dailyNoteInput.value = noteVal;
    els.noteSavedInd.classList.remove('show');

    renderCrCard(resetPad);
    renderHeaderMeta();
  }

  /* ================= 9. RENDER: FULL MON–SAT ROUTINE & WEEKLY TAB ================= */
  function renderFullRoutineViewer() {
    const todayDow = getWeekdayIndex(getLocalTodayStr());
    const daysToShow = routineFilterDay === 'all' ? [1,2,3,4,5,6] : [parseInt(routineFilterDay, 10)];

    els.routineDayChips.querySelectorAll('.filter-chip').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.rday === routineFilterDay);
    });

    const counts = Object.fromEntries(SUBJECTS.map(s => [s.id, 0]));
    daysToShow.forEach(d => (WEEKLY_ROUTINE[d] || []).forEach(sl => { if (counts[sl.subjectId] != null) counts[sl.subjectId]++; }));
    els.routineLoadBar.innerHTML = SUBJECTS.map(s =>
      `<span class="subject-tag" style="background:${s.bgVar};color:${s.textVar};">${escapeHtml(s.code)}: ${counts[s.id]}</span>`
    ).join('');

    els.fullRoutineContainer.innerHTML = daysToShow.map(dow => {
      const slots = WEEKLY_ROUTINE[dow] || [];
      const isTodayDay = dow === todayDow;
      let slotsHtml = '';
      slots.forEach((sl, idx) => {
        if (dow >= 1 && dow <= 5 && idx === 3) {
          slotsHtml += `<div class="routine-recess-mini tabular">☕ Recess • 01:00 PM – 01:30 PM</div>`;
        }
        const sub = SUBJECT_MAP[sl.subjectId] || SUBJECTS[0];
        slotsHtml += `
          <div class="routine-slot-row" style="--sub-color:${sub.colorVar};">
            <div class="routine-slot-time tabular">${escapeHtml(sl.time)}</div>
            <div class="routine-slot-info">
              <div class="routine-slot-sub">${escapeHtml(sub.name)}</div>
              <div class="routine-slot-teacher">${escapeHtml(sl.teacher)} • <span style="color:${sub.textVar};font-weight:700;">${escapeHtml(sub.short)}</span></div>
            </div>
          </div>
        `;
      });
      if (dow === 6) slotsHtml += `<div class="routine-recess-mini" style="background:var(--surface);border-color:var(--border-strong);color:var(--text-muted);">No classes after 01:00 PM on Saturday</div>`;
      return `
        <div class="routine-day-block ${isTodayDay ? 'is-today-day' : ''}">
          <div class="routine-day-head">
            <div class="routine-day-name">
              <span>${WEEKDAYS_FULL[dow]}</span>
              ${isTodayDay ? '<span class="pill pill-blue">Today</span>' : ''}
            </div>
            <span class="card-subtitle tabular">${slots.length} classes</span>
          </div>
          <div class="routine-slot-list">${slotsHtml}</div>
        </div>
      `;
    }).join('');
  }

  function renderWeeklyTab() {
    const today = getLocalTodayStr();
    const target = state.settings.targetPercent;
    const { weekNum, totalWeeks } = getSemesterWeekInfo(selectedWeekMonday);

    els.weekRangeLabel.textContent = formatWeekRangeMonSat(selectedWeekMonday);
    if (weekNum >= 1 && weekNum <= totalWeeks) {
      els.weekCounterBadge.className = 'pill pill-blue tabular';
      els.weekCounterBadge.textContent = `Week ${weekNum} of ${totalWeeks}`;
      els.weekOutsideSemBanner.classList.remove('show');
    } else {
      els.weekCounterBadge.className = 'pill pill-amber tabular';
      els.weekCounterBadge.textContent = weekNum < 1 ? `Pre-Semester (Before Week 1 of ${totalWeeks})` : `Post-Semester (After Week ${totalWeeks} of ${totalWeeks})`;
      els.weekOutsideSemText.textContent = `Outside semester dates: ${formatHumanDate(state.settings.semesterStart)} – ${formatHumanDate(state.settings.semesterEnd)}`;
      els.weekOutsideSemBanner.classList.add('show');
    }

    renderFullRoutineViewer();

    const dates = [];
    for (let i = 0; i < 6; i++) dates.push(addDaysLocal(selectedWeekMonday, i));
    const sunStr = addDaysLocal(selectedWeekMonday, 6);
    const sunSt = getDayStats(sunStr);
    if (sunSt.extraCount > 0 || sunSt.locked || sunSt.hasNote) dates.push(sunStr);

    let wA=0, wAb=0, wCa=0, wCo=0, wUn=0;
    const rows = dates.map(dStr => {
      const st = getDayStats(dStr);
      wA += st.attended; wAb += st.absent; wCa += st.cancelled; wCo += st.conducted; wUn += st.unmarked;
      const dow = getWeekdayIndex(dStr);
      const isToday = dStr === today;
      const inSem = isWithinSemester(dStr);
      const tone = st.conducted > 0 ? (st.attended * 100 >= st.conducted * target ? 'safe' : 'warn') : 'neutral';
      return `
        <button type="button" class="week-day-row ${isToday?'is-today':''} ${!inSem?'outside-sem':''}" data-jump-date="${dStr}">
          <div>
            <div class="week-day-title">
              <span>${WEEKDAYS_FULL[dow]}</span>
              <span style="font-weight:500;color:var(--text-muted);font-size:13px;">${formatShortMonthDay(dStr)}</span>
              ${isToday ? '<span class="pill pill-blue">Today</span>' : ''}
              ${st.locked ? '<span class="pill pill-locked">🔒 Locked</span>' : ''}
              ${!inSem ? '<span class="pill pill-amber">Outside Sem</span>' : ''}
              ${dow === 0 ? '<span class="extra-badge">Extra</span>' : ''}
            </div>
            <div class="week-day-meta tabular">
              <span style="color:var(--green-text);">Attended: ${st.attended}/${st.conducted}</span>
              <span>•</span>
              <span style="color:${st.absent>0?'var(--red-text)':'var(--text-muted)'};">Absent: ${st.absent}</span>
              <span>•</span>
              <span>Cancelled: ${st.cancelled}</span>
              ${st.hasNote ? `<span>• 📝 ${st.topicCount > 0 ? st.topicCount + ' Topic' + (st.topicCount>1?'s':'') : 'Note'}</span>` : ''}
            </div>
          </div>
          <div class="week-day-right">
            <span class="pct-badge ${tone} tabular">${formatPercent(st.attended, st.conducted)}</span>
            <span style="color:var(--text-muted);font-weight:700;">›</span>
          </div>
        </button>
      `;
    }).join('');

    const pctNum = wCo > 0 ? Math.min(100, (wA / wCo) * 100) : 0;
    const wTone = wCo > 0 ? (wA * 100 >= wCo * target ? 'safe' : 'warn') : 'neutral';
    const wPill = wCo > 0 ? (wTone==='safe' ? `On Track (≥ ${target}%)` : `Below ${target}%`) : 'No Classes Marked';

    els.weekSummaryCard.innerHTML = `
      <div class="week-summary-top">
        <div>
          <div class="card-subtitle" style="text-transform:uppercase;font-weight:700;margin-bottom:4px;">Weekly Attendance</div>
          <div class="big-pct ${wTone} tabular">${formatPercent(wA, wCo)}</div>
          <div class="tabular" style="font-size:13px;font-weight:600;color:var(--text-secondary);margin-top:4px;">
            <strong>${wA}</strong> Attended out of <strong>${wCo}</strong> Conducted
          </div>
        </div>
        <span class="pct-badge ${wTone}">${wPill}</span>
      </div>
      <div class="progress-track">
        <div class="target-marker" style="left:${target}%;"></div>
        <div class="progress-fill ${wTone}" style="width:${pctNum.toFixed(1)}%;"></div>
      </div>
      <div class="week-stat-grid tabular">
        <div class="mini-stat"><div class="mini-stat-val" style="color:var(--green-text);">${wA}</div><div class="mini-stat-lbl">Attended</div></div>
        <div class="mini-stat"><div class="mini-stat-val" style="color:var(--red-text);">${wAb}</div><div class="mini-stat-lbl">Absent</div></div>
        <div class="mini-stat"><div class="mini-stat-val" style="color:var(--text-secondary);">${wCa}</div><div class="mini-stat-lbl">Cancelled</div></div>
        <div class="mini-stat"><div class="mini-stat-val" style="color:var(--text-muted);">${wUn}</div><div class="mini-stat-lbl">Unmarked</div></div>
      </div>
    `;
    els.weekDaysContainer.innerHTML = rows;
    renderHeaderMeta();
  }

  /* ================= 10. RENDER: STUDY NOTES & SYLLABUS TAB ================= */
  function collectStudyNotes() {
    const q = notesSearchQuery.trim().toLowerCase();
    const monthsSet = new Set();
    const matchedItems = [];
    const matchedDaily = [];
    const counts = { total:0, ready:0, revising:0, pending:0, exam:0 };

    const dates = Object.keys(state.days).sort().reverse();
    for (const dStr of dates) {
      const day = state.days[dStr];
      if (!day) continue;
      const ym = dStr.slice(0, 7);
      const dow = getWeekdayIndex(dStr);
      const regular = WEEKLY_ROUTINE[dow] || [];
      const rec = day.records || {};
      const cNotes = day.classNotes || {};
      const locked = isDayLocked(dStr);
      const humanDateLower = `${WEEKDAYS_FULL[dow]} ${formatHumanDate(dStr)} ${dStr}`.toLowerCase();

      const dayItems = [];
      regular.forEach((sl, idx) => {
        const n = normalizeNoteObj(cNotes[String(idx)]);
        if (hasVisibleStudyContent(n)) {
          dayItems.push({
            dateStr:dStr, dow, locked, noteType:'regular', noteKey:String(idx),
            time:sl.time, subjectId:sl.subjectId, teacher:sl.teacher,
            attStatus:rec[String(idx)] || null, isExtra:false, ...n
          });
        }
      });
      (day.extras || []).forEach(ext => {
        const n = normalizeNoteObj({ topic:ext.topicNote, summary:ext.topicSummary, status:ext.topicStatus, important:ext.topicImportant });
        if (hasVisibleStudyContent(n)) {
          dayItems.push({
            dateStr:dStr, dow, locked, noteType:'extra', noteKey:ext.id,
            time:ext.time, subjectId:ext.subjectId, teacher:ext.teacher,
            attStatus:ext.status || null, isExtra:true, ...n
          });
        }
      });
      (day.generalNotes || []).forEach(gn => {
        const n = normalizeNoteObj(gn);
        if (hasVisibleStudyContent(n)) {
          dayItems.push({
            dateStr:dStr, dow, locked, noteType:'general', noteKey:gn.id,
            time:'General / Clinical', subjectId:SUBJECT_MAP[gn.subjectId] ? gn.subjectId : 'general',
            teacher:'', attStatus:null, isExtra:false, ...n
          });
        }
      });

      const dailyText = (day.note || '').trim();
      if (!dayItems.length && !dailyText) continue;

      monthsSet.add(ym);
      if (notesMonthFilter !== 'all' && ym !== notesMonthFilter) continue;

      dayItems.forEach(item => {
        if (notesSubjectFilter !== 'all' && item.subjectId !== notesSubjectFilter) return;
        if (q) {
          const sub = SUBJECT_MAP[item.subjectId];
          const subTxt = sub ? `${sub.name} ${sub.short} ${sub.code}` : 'general clinical';
          const hay = `${item.topic} ${item.summary} ${subTxt} ${item.teacher} ${item.time} ${humanDateLower}`.toLowerCase();
          if (!hay.includes(q)) return;
        }
        if (notesStatusFilter === 'important' && !item.important) return;
        if (notesStatusFilter === 'needs_rev' && item.status === 'ready') return;
        if (notesStatusFilter === 'ready' && item.status !== 'ready') return;

        matchedItems.push(item);
        counts.total++;
        if (item.status === 'ready') counts.ready++;
        else if (item.status === 'revising') counts.revising++;
        else counts.pending++;
        if (item.important) counts.exam++;
      });

      if (dailyText && (notesSubjectFilter === 'all' || notesSubjectFilter === 'general') && notesStatusFilter === 'all') {
        if (!q || `${dailyText} ${humanDateLower} daily remark note`.toLowerCase().includes(q)) {
          matchedDaily.push({ dateStr:dStr, dow, locked, text:dailyText });
        }
      }
    }

    return {
      items: matchedItems,
      dailyNotes: matchedDaily,
      counts,
      availableMonths: Array.from(monthsSet).sort().reverse()
    };
  }

  function statusMicroPillHTML(st) {
    if (st === 'attended') return '<span class="pill pill-locked">✓ Attended</span>';
    if (st === 'absent') return '<span class="pill pill-red">✕ Absent (Review!)</span>';
    if (st === 'cancelled') return '<span class="pill pill-gray">⊘ Cancelled</span>';
    return '';
  }

  function studyNoteItemHTML(item, showDateChip) {
    const sub = SUBJECT_MAP[item.subjectId];
    const accent = sub ? sub.colorVar : 'var(--primary)';
    const subTag = sub
      ? `<span class="subject-tag" style="background:${sub.bgVar};color:${sub.textVar};">${escapeHtml(sub.short)}</span>`
      : '<span class="pill pill-blue">General / Clinical</span>';
    const titleStr = item.topic.trim() || '(Untitled Topic)';
    const editLbl = sub ? `${sub.short} • ${item.time}` : 'General / Clinical Note';

    return `
      <div class="note-topic-item ${item.important ? 'is-important' : ''}" style="--sub-color:${accent};">
        <div class="note-topic-meta">
          <div class="note-topic-tags">
            ${showDateChip ? `<button type="button" class="note-date-chip tabular" data-open-note-date="${item.dateStr}">${formatShortMonthDay(item.dateStr)}</button>` : ''}
            ${!showDateChip ? subTag : ''}
            ${item.noteType !== 'general' ? `<span class="time-badge tabular">${escapeHtml(item.time)}</span>` : ''}
            ${item.isExtra ? '<span class="extra-badge">Extra</span>' : ''}
            ${statusMicroPillHTML(item.attStatus)}
          </div>
          <div class="note-action-group">
            <button type="button" class="note-imp-toggle ${item.important ? 'active' : ''}"
              data-note-imp-date="${item.dateStr}" data-note-imp-type="${item.noteType}" data-note-imp-key="${escapeHtml(item.noteKey)}"
              title="Toggle Exam Important">${item.important ? '🔥 Exam' : '🔥'}</button>
            <button type="button" class="prep-badge-btn prep-${item.status}"
              data-cycle-date="${item.dateStr}" data-cycle-type="${item.noteType}" data-cycle-key="${escapeHtml(item.noteKey)}"
              title="Tap to cycle Pending → Revising → Ready">${PREP_LABEL[item.status]}</button>
            <button type="button" class="note-edit-link"
              data-edit-date="${item.dateStr}" data-edit-type="${item.noteType}" data-edit-key="${escapeHtml(item.noteKey)}"
              data-edit-label="${escapeHtml(editLbl)}">Edit</button>
          </div>
        </div>
        <div class="note-topic-title">${escapeHtml(titleStr)}</div>
        ${item.summary.trim() ? `<div class="note-topic-summary">${escapeHtml(item.summary)}</div>` : ''}
        ${item.teacher ? `<div class="note-topic-teacher"><span>${escapeHtml(item.teacher)}</span></div>` : ''}
      </div>
    `;
  }

  function renderNotesTab() {
    els.clearNotesSearchBtn.style.display = notesSearchQuery ? 'flex' : 'none';
    els.notesSubjectChips.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.nsub === notesSubjectFilter));
    els.notesStatusChips.querySelectorAll('.filter-chip').forEach(b => b.classList.toggle('active', b.dataset.nstatus === notesStatusFilter));
    els.notesViewToggle.querySelectorAll('.mini-seg-btn').forEach(b => {
      const act = b.dataset.nview === notesViewMode;
      b.classList.toggle('active', act);
      b.setAttribute('aria-selected', String(act));
    });

    const { items, dailyNotes, counts, availableMonths } = collectStudyNotes();

    if (notesMonthFilter !== 'all' && !availableMonths.includes(notesMonthFilter)) {
      notesMonthFilter = 'all';
    }
    els.notesMonthFilter.innerHTML = '<option value="all">All Months</option>' +
      availableMonths.map(ym => `<option value="${ym}">${escapeHtml(formatMonthKeyLabel(ym))}</option>`).join('');
    els.notesMonthFilter.value = notesMonthFilter;

    els.notesReadinessBar.innerHTML = `
      <span class="readiness-pill r-total">${counts.total} Topics</span>
      <span class="readiness-pill r-ready">✓ ${counts.ready} Ready</span>
      <span class="readiness-pill r-revising">${counts.revising} Revising</span>
      <span class="readiness-pill r-pending">${counts.pending} Pending</span>
      <span class="readiness-pill r-exam">🔥 ${counts.exam} Exam</span>
    `;

    const totalVisible = items.length + dailyNotes.length;
    els.notesCountLabel.textContent = `${items.length} ${items.length===1?'topic':'topics'}${dailyNotes.length ? ` + ${dailyNotes.length} daily ${dailyNotes.length===1?'remark':'remarks'}` : ''}`;

    if (totalVisible === 0) {
      const isFiltered = notesSearchQuery.trim() || notesSubjectFilter !== 'all' || notesStatusFilter !== 'all' || notesMonthFilter !== 'all';
      els.notesFeedContainer.innerHTML = `
        <div class="notes-empty-card">
          <h3>${isFiltered ? 'No Matching Study Notes' : 'No Study Notes Yet'}</h3>
          <p>${isFiltered
            ? 'Try clearing your search keyword or switching your Subject, Status, or Month filter.'
            : 'Jot down topics inside any class on the Today tab, or tap "+ Add Note" above to create clinical & syllabus notes!'
          }</p>
          ${isFiltered
            ? '<button type="button" class="btn btn-primary" id="resetNotesFiltersBtn">Clear Filters</button>'
            : '<button type="button" class="btn btn-primary" id="jumpTodayFromNotesBtn">Go to Today Tab</button>'
          }
        </div>
      `;
      return;
    }

    if (notesViewMode === 'day') {
      const byDate = new Map();
      items.forEach(it => {
        if (!byDate.has(it.dateStr)) byDate.set(it.dateStr, { dateStr:it.dateStr, dow:it.dow, locked:it.locked, items:[], daily:'' });
        byDate.get(it.dateStr).items.push(it);
      });
      dailyNotes.forEach(dn => {
        if (!byDate.has(dn.dateStr)) byDate.set(dn.dateStr, { dateStr:dn.dateStr, dow:dn.dow, locked:dn.locked, items:[], daily:'' });
        byDate.get(dn.dateStr).daily = dn.text;
      });

      const sortedGroups = Array.from(byDate.values()).sort((a, b) => b.dateStr.localeCompare(a.dateStr));
      els.notesFeedContainer.innerHTML = sortedGroups.map(g => {
        const itemsHtml = g.items.map(it => studyNoteItemHTML(it, false)).join('');
        const dailyHtml = g.daily ? `
          <div class="note-daily-box">
            <div class="note-daily-head">
              <span>📌 Quick Daily Remark</span>
              <button type="button" class="note-edit-link"
                data-edit-date="${g.dateStr}" data-edit-type="daily" data-edit-key="daily"
                data-edit-label="Quick Daily Remark">Edit</button>
            </div>
            <div class="note-topic-text">${escapeHtml(g.daily)}</div>
          </div>
        ` : '';
        return `
          <article class="note-day-card">
            <div class="note-day-head">
              <div class="note-day-title">
                <span>${WEEKDAYS_FULL[g.dow]}, ${formatHumanDate(g.dateStr)}</span>
                ${g.locked ? '<span class="pill pill-locked">🔒 Locked</span>' : ''}
              </div>
              <button type="button" class="btn btn-sm" data-open-note-date="${g.dateStr}">Open Day ›</button>
            </div>
            <div class="note-day-body">${itemsHtml}${dailyHtml}</div>
          </article>
        `;
      }).join('');
    } else {
      // BY SUBJECT / SYLLABUS CHRONOLOGICAL VIEW (Oldest -> Newest)
      const buckets = SUBJECTS.map(s => ({ id:s.id, title:s.name, short:s.short, colorVar:s.colorVar, bgVar:s.bgVar, textVar:s.textVar, items:[] }));
      buckets.push({ id:'general', title:'General / Clinical Study Notes', short:'General', colorVar:'var(--primary)', bgVar:'var(--primary-soft)', textVar:'var(--primary)', items:[] });
      const bMap = Object.fromEntries(buckets.map(b => [b.id, b]));

      items.slice().sort((a, b) => a.dateStr.localeCompare(b.dateStr)).forEach(it => {
        const b = bMap[it.subjectId] || bMap.general;
        b.items.push(it);
      });

      let html = buckets.filter(b => b.items.length > 0).map(b => {
        let rdy=0, rev=0, pnd=0, exm=0;
        b.items.forEach(it => {
          if (it.status==='ready') rdy++; else if (it.status==='revising') rev++; else pnd++;
          if (it.important) exm++;
        });
        const readyPct = b.items.length ? Math.round((rdy / b.items.length) * 100) : 0;
        return `
          <article class="subject-syllabus-card" style="--sub-color:${b.colorVar};">
            <div class="subject-syllabus-head">
              <div>
                <div class="note-day-title">${escapeHtml(b.title)}</div>
                <div class="subject-syllabus-meta tabular">
                  <span class="readiness-pill r-total">${b.items.length} Taught</span>
                  <span class="readiness-pill r-ready">✓ ${rdy} Ready</span>
                  <span class="readiness-pill r-revising">${rev} Revising</span>
                  <span class="readiness-pill r-pending">${pnd} Pending</span>
                  ${exm ? `<span class="readiness-pill r-exam">🔥 ${exm}</span>` : ''}
                </div>
              </div>
              <span class="pct-badge ${readyPct>=75?'safe':readyPct>0?'neutral':'neutral'} tabular">${readyPct}% Ready</span>
            </div>
            <div class="syllabus-progress-wrap">
              <div class="progress-track"><div class="progress-fill safe" style="width:${readyPct}%;"></div></div>
            </div>
            <div class="note-day-body">
              ${b.items.map(it => studyNoteItemHTML(it, true)).join('')}
            </div>
          </article>
        `;
      }).join('');

      if (dailyNotes.length > 0) {
        html += `
          <article class="note-day-card">
            <div class="note-day-head">
              <div class="note-day-title"><span>📌 Quick Daily Remarks (${dailyNotes.length})</span></div>
            </div>
            <div class="note-day-body">
              ${dailyNotes.slice().sort((a,b) => a.dateStr.localeCompare(b.dateStr)).map(dn => `
                <div class="note-daily-box">
                  <div class="note-daily-head">
                    <span>${WEEKDAYS_SHORT[dn.dow]}, ${formatHumanDate(dn.dateStr)}</span>
                    <button type="button" class="note-edit-link"
                      data-edit-date="${dn.dateStr}" data-edit-type="daily" data-edit-key="daily"
                      data-edit-label="Quick Daily Remark">Edit</button>
                  </div>
                  <div class="note-topic-text">${escapeHtml(dn.text)}</div>
                </div>
              `).join('')}
            </div>
          </article>
        `;
      }
      els.notesFeedContainer.innerHTML = html;
    }
    renderHeaderMeta();
  }

  function exportFilteredNotesTxt() {
    const { items, dailyNotes, counts } = collectStudyNotes();
    if (!items.length && !dailyNotes.length) { showToast('No matching notes to export.'); return; }
    const subLabel = notesSubjectFilter === 'all' ? 'All Subjects' : notesSubjectFilter === 'general' ? 'General / Daily' : (SUBJECT_MAP[notesSubjectFilter]?.name || notesSubjectFilter);
    const lines = [
      'SWACHH — Study Notes & Exam Revision Sheet',
      `Exported: ${getLocalTimestampStr()}`,
      `Filter: ${subLabel} | Status: ${notesStatusFilter} | Month: ${notesMonthFilter === 'all' ? 'All Months' : formatMonthKeyLabel(notesMonthFilter)}${notesSearchQuery ? ' | Search: ' + notesSearchQuery : ''}`,
      `Summary: ${counts.total} Topics (${counts.ready} Ready, ${counts.revising} Revising, ${counts.pending} Pending, ${counts.exam} Exam Important)`,
      '============================================================',
      ''
    ];
    const groups = SUBJECTS.map(s => ({ id:s.id, title:s.name }));
    groups.push({ id:'general', title:'General / Clinical Study Notes' });
    const sorted = items.slice().sort((a, b) => a.dateStr.localeCompare(b.dateStr));

    groups.forEach(g => {
      const list = sorted.filter(it => it.subjectId === g.id);
      if (!list.length) return;
      lines.push(`### ${g.title} (${list.length} Topics)`);
      lines.push('------------------------------------------------------------');
      list.forEach((it, idx) => {
        const tag = `${it.important ? '[EXAM IMPORTANT] ' : ''}[${it.status.toUpperCase()}]`;
        lines.push(`${idx + 1}. ${it.topic.trim() || '(Untitled)'} ${tag}`);
        lines.push(`   Date: ${formatHumanDate(it.dateStr)} (${WEEKDAYS_SHORT[it.dow]})${it.teacher ? ' | ' + it.teacher : ''}`);
        if (it.summary.trim()) lines.push(`   Summary: ${it.summary.trim().replace(/\n/g, '\n            ')}`);
        lines.push('');
      });
    });

    if (dailyNotes.length) {
      lines.push('### Quick Daily Remarks');
      lines.push('------------------------------------------------------------');
      dailyNotes.slice().sort((a,b) => a.dateStr.localeCompare(b.dateStr)).forEach(dn => {
        lines.push(`• ${formatHumanDate(dn.dateStr)}: ${dn.text}`);
      });
    }
    downloadFile(lines.join('\r\n'), `swachh-revision-notes-${getLocalTodayStr()}.txt`, 'text/plain;charset=utf-8');
    showToast(`Exported ${items.length + dailyNotes.length} notes (.txt)`);
  }

  function printRevisionSheet() {
    const { items, dailyNotes, counts } = collectStudyNotes();
    if (!items.length && !dailyNotes.length) { showToast('No matching notes to print.'); return; }

    const groups = SUBJECTS.map(s => ({ id:s.id, title:s.name }));
    groups.push({ id:'general', title:'General / Clinical Study Notes' });
    const sorted = items.slice().sort((a, b) => a.dateStr.localeCompare(b.dateStr));

    const sectionsHtml = groups.map(g => {
      const list = sorted.filter(it => it.subjectId === g.id);
      if (!list.length) return '';
      const rdy = list.filter(x => x.status === 'ready').length;
      const rev = list.filter(x => x.status === 'revising').length;
      const pnd = list.length - rdy - rev;
      return `
        <section class="sec">
          <div class="sec-head">
            <h2>${escapeHtml(g.title)}</h2>
            <span class="sec-stat">${list.length} Topics • ${rdy} Ready • ${rev} Revising • ${pnd} Pending</span>
          </div>
          ${list.map((it, i) => `
            <div class="item ${it.important ? 'imp' : ''}">
              <div class="item-top">
                <span class="num">${i + 1}.</span>
                <strong class="title">${escapeHtml(it.topic.trim() || '(Untitled Topic)')}</strong>
                ${it.important ? '<span class="badge exam">🔥 Exam Important</span>' : ''}
                <span class="badge st-${it.status}">${escapeHtml(PREP_LABEL[it.status])}</span>
              </div>
              <div class="meta">${formatHumanDate(it.dateStr)} (${WEEKDAYS_SHORT[it.dow]})${it.noteType !== 'general' ? ' • ' + escapeHtml(it.time) : ''}${it.teacher ? ' • ' + escapeHtml(it.teacher) : ''}</div>
              ${it.summary.trim() ? `<div class="sum">${escapeHtml(it.summary.trim())}</div>` : ''}
            </div>
          `).join('')}
        </section>
      `;
    }).join('');

    const dailyHtml = dailyNotes.length ? `
      <section class="sec">
        <div class="sec-head"><h2>Quick Daily Remarks</h2><span class="sec-stat">${dailyNotes.length} entries</span></div>
        ${dailyNotes.slice().sort((a,b) => a.dateStr.localeCompare(b.dateStr)).map(dn => `
          <div class="item"><div class="meta">${formatHumanDate(dn.dateStr)} (${WEEKDAYS_SHORT[dn.dow]})</div><div class="sum">${escapeHtml(dn.text)}</div></div>
        `).join('')}
      </section>
    ` : '';

    const docHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>SWACHH Revision Sheet — ${getLocalTodayStr()}</title>
      <style>
        *{box-sizing:border-box;margin:0;padding:0;}
        body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#0f172a;background:#fff;padding:24px;max-width:820px;margin:0 auto;line-height:1.45;}
        .toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;margin-bottom:20px;}
        .print-btn{background:#2563eb;color:#fff;border:none;padding:9px 16px;border-radius:8px;font-weight:700;font-size:14px;cursor:pointer;}
        header{border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:18px;}
        h1{font-size:21px;margin-bottom:4px;}
        .sub{font-size:12.5px;color:#475569;}
        .sec{margin-bottom:20px;page-break-inside:auto;}
        .sec-head{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;background:#f1f5f9;padding:8px 12px;border-left:4px solid #2563eb;margin-bottom:10px;}
        .sec-head h2{font-size:15px;}
        .sec-stat{font-size:12px;font-weight:700;color:#475569;}
        .item{border:1px solid #e2e8f0;border-radius:8px;padding:9px 12px;margin-bottom:8px;page-break-inside:avoid;}
        .item.imp{border-color:#f59e0b;background:#fffbeb;}
        .item-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;}
        .num{font-weight:800;color:#64748b;font-size:13px;}
        .title{font-size:14px;}
        .meta{font-size:11.5px;color:#64748b;margin-bottom:4px;}
        .sum{font-size:13px;color:#1e293b;white-space:pre-wrap;margin-top:4px;padding-top:4px;border-top:1px dashed #cbd5e1;}
        .badge{font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;border:1px solid #cbd5e1;}
        .badge.exam{background:#fef3c7;border-color:#f59e0b;color:#b45309;}
        .badge.st-ready{background:#ecfdf5;border-color:#10b981;color:#047857;}
        .badge.st-revising{background:#fffbeb;border-color:#f59e0b;color:#b45309;}
        .badge.st-pending{background:#f1f5f9;border-color:#cbd5e1;color:#475569;}
        @media print{.toolbar{display:none;} body{padding:0;}}
      </style></head><body>
      <div class="toolbar">
        <span style="font-size:13px;font-weight:700;color:#1d4ed8;">Ready to Print or Save as PDF</span>
        <button class="print-btn" onclick="window.print()">🖨️ Print / Save PDF</button>
      </div>
      <header>
        <h1>SWACHH — Subject-Wise Exam Revision Sheet</h1>
        <div class="sub">Generated: ${escapeHtml(getLocalTimestampStr())} • ${counts.total} Topics (${counts.ready} Ready, ${counts.revising} Revising, ${counts.pending} Pending, ${counts.exam} Exam Important)</div>
      </header>
      ${sectionsHtml}${dailyHtml}
      <script>window.addEventListener('load',function(){setTimeout(function(){window.print();},250);});<\/script>
      </body></html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(docHtml);
      win.document.close();
    } else {
      downloadFile(docHtml, `swachh-revision-sheet-${getLocalTodayStr()}.html`, 'text/html;charset=utf-8');
      showToast('Pop-up blocked — downloaded printable HTML sheet instead!');
    }
  }

  /* ================= 11. RENDER: SVG CHARTS, CALENDAR & SIMULATOR ================= */
  function renderSubjectBarChart(bySubject, target) {
    els.barChartTargetBadge.textContent = `Target ${target}%`;
    const W=400, H=225, padL=36, padR=14, padT=24, padB=46, plotW=W-padL-padR, plotH=H-padT-padB;
    const yPct = (p) => padT + plotH * (1 - p / 100);
    const targetY = yPct(target);

    let svg = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Subject-wise attendance chart">`;
    [0, 25, 50, 75, 100].forEach(t => {
      const y = yPct(t);
      svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W-padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`;
      svg += `<text x="${padL-6}" y="${(y+3.5).toFixed(1)}" text-anchor="end" fill="var(--text-muted)" font-size="10" font-weight="600">${t}%</text>`;
    });

    const slotW = plotW / SUBJECTS.length, barW = Math.min(44, slotW * 0.58);
    SUBJECTS.forEach((sub, idx) => {
      const r = bySubject[sub.id];
      const pct = r.conducted > 0 ? (r.attended / r.conducted) * 100 : 0;
      const cx = padL + slotW * idx + slotW / 2, bx = cx - barW / 2;
      const bh = Math.max(r.conducted > 0 ? 3 : 0, (pct / 100) * plotH), by = padT + plotH - bh;
      const safe = r.conducted > 0 && (r.attended * 100 >= r.conducted * target);
      svg += `<rect x="${bx.toFixed(1)}" y="${padT}" width="${barW.toFixed(1)}" height="${plotH}" rx="7" fill="var(--surface-alt)"/>`;
      if (r.conducted > 0) {
        svg += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="7" fill="${sub.colorVar}" opacity="0.92"/>`;
        svg += `<text x="${cx.toFixed(1)}" y="${Math.max(13, by-6).toFixed(1)}" text-anchor="middle" fill="${safe?'var(--green-text)':'var(--red-text)'}" font-size="11" font-weight="800">${formatPercent(r.attended, r.conducted)}</text>`;
      } else {
        svg += `<text x="${cx.toFixed(1)}" y="${(padT+plotH-6).toFixed(1)}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="700">—</text>`;
      }
      svg += `<text x="${cx.toFixed(1)}" y="${H-24}" text-anchor="middle" fill="var(--text)" font-size="11" font-weight="700">${escapeHtml(sub.code)}</text>`;
      svg += `<text x="${cx.toFixed(1)}" y="${H-10}" text-anchor="middle" fill="var(--text-muted)" font-size="9.5" font-weight="600">${r.attended}/${r.conducted}</text>`;
    });

    svg += `<line x1="${padL}" y1="${targetY.toFixed(1)}" x2="${W-padR}" y2="${targetY.toFixed(1)}" stroke="var(--red)" stroke-width="1.8" stroke-dasharray="5,4"/>`;
    const lblY = target > 90 ? targetY + 13 : targetY - 5;
    svg += `<rect x="${W-padR-56}" y="${(lblY-10).toFixed(1)}" width="54" height="14" rx="4" fill="var(--red)"/>`;
    svg += `<text x="${W-padR-29}" y="${lblY.toFixed(1)}" text-anchor="middle" fill="#fff" font-size="9" font-weight="800">${target}% MIN</text></svg>`;
    els.subjectBarChartContainer.innerHTML = svg;
  }

  function renderWeeklyTrendChart(trend, target) {
    if (!trend || !trend.length) {
      els.trendTooltipStrip.innerHTML = '<span>Log attendance in at least one week to see your weekly % trend.</span>';
      els.weeklyTrendChartContainer.innerHTML = '<div class="chart-empty-state">No conducted classes in the selected date range yet.</div>';
      return;
    }
    if (selectedTrendWeekIndex === null || selectedTrendWeekIndex >= trend.length) {
      selectedTrendWeekIndex = trend.length - 1;
    }
    const cur = trend[selectedTrendWeekIndex];
    const curSafe = cur.attended * 100 >= cur.conducted * target;
    const wkLbl = (cur.weekNum >= 1 && cur.weekNum <= cur.totalWeeks) ? `Week ${cur.weekNum}` : 'Week';
    els.trendTooltipStrip.innerHTML = `
      <span>${wkLbl} (${escapeHtml(cur.rangeLabel)})</span>
      <span style="color:${curSafe?'var(--green-text)':'var(--red-text)'};">${formatPercent(cur.attended, cur.conducted)} • ${cur.attended}/${cur.conducted}</span>
    `;

    const W=400, H=200, padL=36, padR=16, padT=20, padB=34, plotW=W-padL-padR, plotH=H-padT-padB;
    const yPct = (p) => padT + plotH * (1 - p / 100);
    const targetY = yPct(target);
    const pts = trend.map((item, idx) => ({
      x: trend.length === 1 ? padL + plotW / 2 : padL + (plotW * idx) / (trend.length - 1),
      y: yPct(item.pct), item, idx
    }));

    let svg = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weekly attendance trend chart">
      <defs><linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--primary)" stop-opacity="0.26"/><stop offset="100%" stop-color="var(--primary)" stop-opacity="0.02"/></linearGradient></defs>`;
    [0, 25, 50, 75, 100].forEach(t => {
      const y = yPct(t);
      svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W-padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>`;
      svg += `<text x="${padL-6}" y="${(y+3.5).toFixed(1)}" text-anchor="end" fill="var(--text-muted)" font-size="10" font-weight="600">${t}%</text>`;
    });
    svg += `<line x1="${padL}" y1="${targetY.toFixed(1)}" x2="${W-padR}" y2="${targetY.toFixed(1)}" stroke="var(--amber)" stroke-width="1.6" stroke-dasharray="4,4"/>`;

    if (pts.length > 1) {
      const line = pts.map((p, i) => `${i===0?'M':'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const area = `${line} L ${pts[pts.length-1].x.toFixed(1)} ${(padT+plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT+plotH).toFixed(1)} Z`;
      svg += `<path d="${area}" fill="url(#trendGrad)"/><path d="${line}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    const step = Math.max(1, Math.ceil(pts.length / 7));
    pts.forEach((p, i) => {
      if (i % step === 0 || i === pts.length - 1) {
        svg += `<text x="${p.x.toFixed(1)}" y="${H-12}" text-anchor="middle" fill="var(--text-muted)" font-size="10" font-weight="700">${escapeHtml(p.item.shortLabel)}</text>`;
      }
    });
    pts.forEach(p => {
      const safe = p.item.attended * 100 >= p.item.conducted * target;
      const sel = p.idx === selectedTrendWeekIndex;
      const fill = safe ? 'var(--green)' : 'var(--red)';
      if (sel) svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="9" fill="${fill}" opacity="0.22"/>`;
      svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${sel?5.2:4.2}" fill="${fill}" stroke="var(--surface)" stroke-width="2"/>`;
      svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="16" fill="transparent" style="cursor:pointer;" data-trend-idx="${p.idx}"/>`;
    });
    svg += '</svg>';
    els.weeklyTrendChartContainer.innerHTML = svg;

    els.weeklyTrendChartContainer.querySelectorAll('[data-trend-idx]').forEach(el => {
      el.addEventListener('click', () => {
        selectedTrendWeekIndex = parseInt(el.getAttribute('data-trend-idx'), 10);
        renderWeeklyTrendChart(trend, target);
      });
    });
  }

  function renderMonthlyCalendar() {
    const today = getLocalTodayStr();
    const target = state.settings.targetPercent;
    els.calMonthTitle.textContent = `${MONTHS_FULL[calMonth]} ${calYear}`;

    const first = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const startCol = (first.getDay() + 6) % 7;

    let html = '';
    for (let i = 0; i < startCol; i++) html += '<div class="cal-cell empty"></div>';

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const dStr = formatLocalYMD(calYear, calMonth, dayNum);
      const dow = getWeekdayIndex(dStr);
      const st = getDayStats(dStr);
      const inSem = isWithinSemester(dStr);
      const classes = ['cal-cell'];
      if (!inSem) classes.push('outside-sem');
      if (dow === 0) classes.push('is-sunday');
      if (dStr === today) classes.push('is-today');

      let subText = '';
      if (st.conducted > 0) {
        classes.push(st.attended * 100 >= st.conducted * target ? 'cal-safe' : 'cal-warn');
        subText = `${st.attended}/${st.conducted}`;
      } else if (st.cancelled > 0) {
        classes.push('cal-cancelled');
        subText = 'Off';
      }

      html += `
        <button type="button" class="${classes.join(' ')}" data-cal-date="${dStr}" title="${formatHumanDate(dStr)}${st.locked?' (CR Locked)':''}">
          ${st.locked ? '<span class="cal-lock-badge" aria-label="Locked">🔒</span>' : ''}
          <span class="cal-day-num tabular">${dayNum}</span>
          ${subText ? `<span class="cal-day-sub tabular">${subText}</span>` : ''}
        </button>
      `;
    }
    els.monthlyCalendarGrid.innerHTML = html;
  }

  function renderWhatIfSimulator(statsData) {
    const target = state.settings.targetPercent;
    const scope = simState.scope;

    let realA = statsData.overall.attended;
    let realC = statsData.overall.conducted;
    if (scope !== 'overall' && statsData.bySubject[scope]) {
      realA = statsData.bySubject[scope].attended;
      realC = statsData.bySubject[scope].conducted;
    }

    if (!simState.useOverride) {
      simState.baseAttended = realA;
      simState.baseConducted = realC;
      els.simBaseAttended.value = realA;
      els.simBaseConducted.value = realC;
    } else if (simState.baseAttended > simState.baseConducted) {
      simState.baseConducted = simState.baseAttended;
      els.simBaseConducted.value = simState.baseConducted;
    }

    els.simOverrideBox.classList.toggle('show', simState.useOverride);
    const baseA = Math.max(0, simState.baseAttended);
    const baseC = Math.max(baseA, simState.baseConducted);
    const addAtt = Math.max(0, simState.attendNext);
    const addMiss = Math.max(0, simState.missNext);

    const afterA = baseA + addAtt;
    const afterC = baseC + addAtt + addMiss;
    const beforePct = baseC > 0 ? (baseA / baseC) * 100 : 0;
    const afterPct = afterC > 0 ? (afterA / afterC) * 100 : 0;
    const beforeTone = baseC > 0 ? (baseA * 100 >= baseC * target ? 'safe' : 'warn') : 'neutral';
    const afterTone = afterC > 0 ? (afterA * 100 >= afterC * target ? 'safe' : 'warn') : 'neutral';

    let deltaBadge = '<span class="delta-pill flat tabular">0.0%</span>';
    if (baseC > 0 && afterC > 0) {
      const diff = Math.round((afterPct - beforePct) * 10) / 10;
      if (diff > 0) deltaBadge = `<span class="delta-pill up tabular">+${diff.toFixed(1)}% ↑</span>`;
      else if (diff < 0) deltaBadge = `<span class="delta-pill down tabular">${diff.toFixed(1)}% ↓</span>`;
    } else if (baseC === 0 && afterC > 0) {
      deltaBadge = `<span class="delta-pill up tabular">New: ${formatPercent(afterA, afterC)}</span>`;
    }

    const afterAdvice = getTargetAdvice(afterA, afterC, target);
    const totalRemaining = estimateRemainingSemesterClasses(scope);
    const leftAfterSim = Math.max(0, totalRemaining - (addAtt + addMiss));
    const finalMaxC = afterC + leftAfterSim;
    const finalMaxA = afterA + leftAfterSim;
    const maxPossibleStr = formatPercent(finalMaxA, finalMaxC);

    let projLine = '';
    if (finalMaxC === 0) {
      projLine = `No scheduled classes remain through ${formatHumanDate(state.settings.semesterEnd)}.`;
    } else {
      const minFinalA = Math.ceil((target * finalMaxC) / 100);
      const needFromRest = Math.max(0, minFinalA - afterA);
      if (needFromRest > leftAfterSim) {
        projLine = `Even attending all ${leftAfterSim} remaining scheduled classes caps your semester at <strong>${maxPossibleStr}</strong> (below ${target}%).`;
      } else {
        const canSkipRest = leftAfterSim - needFromRest;
        projLine = `To finish ≥ <strong>${target}%</strong> by ${formatHumanDate(state.settings.semesterEnd)}, attend at least <strong>${needFromRest}</strong> of the remaining <strong>${leftAfterSim}</strong> classes (you can skip up to <strong>${canSkipRest}</strong> more).`;
      }
    }

    els.simResultsContainer.innerHTML = `
      <div class="sim-compare-box">
        <div class="sim-bar-row">
          <div class="sim-bar-head tabular">
            <span>Before (${simState.useOverride ? 'Custom Baseline' : 'Current Real Data'})</span>
            <span>${baseA}/${baseC} • <strong>${formatPercent(baseA, baseC)}</strong></span>
          </div>
          <div class="progress-track"><div class="target-marker" style="left:${target}%;"></div><div class="progress-fill ${beforeTone}" style="width:${beforePct.toFixed(1)}%;"></div></div>
        </div>
        <div class="sim-bar-row">
          <div class="sim-bar-head tabular">
            <span>After (+${addAtt} attend, +${addMiss} miss)</span>
            <span style="display:inline-flex;align-items:center;gap:6px;">
              <span>${afterA}/${afterC} • <strong>${formatPercent(afterA, afterC)}</strong></span>
              ${deltaBadge}
            </span>
          </div>
          <div class="progress-track"><div class="target-marker" style="left:${target}%;"></div><div class="progress-fill ${afterTone}" style="width:${afterPct.toFixed(1)}%;"></div></div>
        </div>
        <div class="helper-banner ${afterTone}" style="margin-top:10px;padding:8px 10px;font-size:12px;"><span>${escapeHtml(afterAdvice.message)}</span></div>
      </div>
      <div class="projection-box">
        <div class="projection-title">Semester-End Projection (through ${formatHumanDate(state.settings.semesterEnd)})</div>
        <div class="projection-grid tabular">
          <div class="proj-stat"><div class="proj-stat-lbl">Est. Remaining Classes</div><div class="proj-stat-val">${totalRemaining} <span style="font-size:11px;font-weight:600;color:var(--text-muted);">(${leftAfterSim} after sim)</span></div></div>
          <div class="proj-stat"><div class="proj-stat-lbl">Max Possible Final %</div><div class="proj-stat-val" style="color:${finalMaxA*100 >= finalMaxC*target ? 'var(--green-text)' : 'var(--red-text)'};">${maxPossibleStr}</div></div>
        </div>
        <p style="font-size:12.5px;color:var(--text-secondary);line-height:1.4;">${projLine}</p>
      </div>
    `;
  }

  /* ================= 12. RENDER: STATS TAB ================= */
  function renderStatsTab() {
    const range = getActiveStatsDateRange();
    els.statsFilterSummaryLabel.textContent = range.label;
    els.statsFilterChips.querySelectorAll('.filter-chip').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-filter') === statsFilterMode);
    });
    els.customRangeInputs.classList.toggle('show', statsFilterMode === 'custom');
    els.statsCustomStart.value = statsCustomStart;
    els.statsCustomEnd.value = statsCustomEnd;

    const statsData = computeStatsForRange(range.start, range.end);
    const { overall, bySubject, byTeacher, weeklyTrend, conductedDaysCount, lockedConductedDaysCount, currentStreak } = statsData;
    const target = state.settings.targetPercent;

    let lowestSub = null;
    SUBJECTS.forEach(s => {
      const rec = bySubject[s.id];
      if (rec.conducted > 0) {
        const p = rec.attended / rec.conducted;
        if (!lowestSub || p < lowestSub.pct) {
          lowestSub = { short:s.code, pct:p, text:formatPercent(rec.attended, rec.conducted), safe:(rec.attended*100 >= rec.conducted*target) };
        }
      }
    });

    const pendingLocks = Math.max(0, conductedDaysCount - lockedConductedDaysCount);
    const lockSubText = conductedDaysCount === 0
      ? 'No class days yet'
      : pendingLocks === 0
        ? 'All verified ✓'
        : `${pendingLocks} pending lock`;
    const lockSubCls = conductedDaysCount === 0 ? '' : pendingLocks === 0 ? 'sub-safe' : 'sub-warn';
    const lockValColor = conductedDaysCount === 0
      ? 'var(--text-muted)'
      : pendingLocks === 0
        ? 'var(--green-text)'
        : 'var(--amber-text)';

    els.quickInsightsGrid.innerHTML = `
      <div class="insight-tile">
        <div class="insight-lbl">Streak</div>
        <div class="insight-val tabular" style="color:${currentStreak>0?'var(--green-text)':'var(--text-muted)'};">🔥 ${currentStreak}</div>
        <div class="insight-sub">Consecutive classes</div>
      </div>
      <div class="insight-tile">
        <div class="insight-lbl">CR Verified</div>
        <div class="insight-val tabular" style="color:${lockValColor};">🔒 ${lockedConductedDaysCount}/${conductedDaysCount}</div>
        <div class="insight-sub ${lockSubCls} tabular">${lockSubText}</div>
      </div>
      <div class="insight-tile">
        <div class="insight-lbl">Focus Subject</div>
        <div class="insight-val tabular" style="color:${!lowestSub?'var(--text-muted)':lowestSub.safe?'var(--green-text)':'var(--red-text)'};">${lowestSub ? escapeHtml(lowestSub.short) : '—'}</div>
        <div class="insight-sub tabular">${lowestSub ? `${lowestSub.text} ${lowestSub.safe?'(Safe)':'(Needs focus)'}` : 'No data yet'}</div>
      </div>
    `;

    const advice = getTargetAdvice(overall.attended, overall.conducted, target);
    const pctVal = overall.conducted > 0 ? (overall.attended / overall.conducted) * 100 : 0;
    const pctStr = formatPercent(overall.attended, overall.conducted);
    const r = 38, circ = 2 * Math.PI * r, dashOff = circ * (1 - Math.min(100, pctVal) / 100);
    const stroke = advice.state==='safe' ? 'var(--green)' : advice.state==='warn' ? 'var(--red)' : 'var(--border-strong)';

    els.overallStatsCard.innerHTML = `
      <div class="overall-hero">
        <div class="overall-ring-wrap">
          <svg viewBox="0 0 92 92" aria-hidden="true">
            <circle cx="46" cy="46" r="${r}" fill="none" stroke="var(--surface-alt)" stroke-width="8"/>
            <circle cx="46" cy="46" r="${r}" fill="none" stroke="${stroke}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${dashOff.toFixed(2)}"/>
          </svg>
          <div class="overall-ring-text tabular">
            <span class="overall-ring-pct" style="color:${advice.state==='safe'?'var(--green-text)':advice.state==='warn'?'var(--red-text)':'var(--text-muted)'};">${pctStr}</span>
            <span class="overall-ring-sub">OVERALL</span>
          </div>
        </div>
        <div class="overall-info">
          <span class="pct-badge ${advice.state}" style="display:inline-block;margin-bottom:4px;">${advice.badge}</span>
          <div class="overall-fraction tabular">${overall.attended} / ${overall.conducted} <span>conducted</span></div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;" class="tabular">
            <span class="count-chip green">${overall.attended} Attended</span>
            <span class="count-chip red">${overall.absent} Missed</span>
            <span class="count-chip gray">${overall.cancelled} Cancelled</span>
          </div>
        </div>
      </div>
      <div class="progress-track"><div class="target-marker" style="left:${target}%;"></div><div class="progress-fill ${advice.state}" style="width:${pctVal.toFixed(1)}%;"></div></div>
      <div class="helper-banner ${advice.state}"><span>${escapeHtml(advice.message)}</span></div>
    `;

    renderSubjectBarChart(bySubject, target);
    renderWeeklyTrendChart(weeklyTrend, target);
    renderMonthlyCalendar();
    renderWhatIfSimulator(statsData);

    const teachers = Object.values(byTeacher);
    els.segSubjectsBtn.textContent = `Subject-Wise (${SUBJECTS.length})`;
    els.segTeachersBtn.textContent = `Teacher-Wise (${teachers.length})`;
    els.segSubjectsBtn.classList.toggle('active', activeStatsSubTab === 'subjects');
    els.segTeachersBtn.classList.toggle('active', activeStatsSubTab === 'teachers');
    els.segSubjectsBtn.setAttribute('aria-selected', String(activeStatsSubTab === 'subjects'));
    els.segTeachersBtn.setAttribute('aria-selected', String(activeStatsSubTab === 'teachers'));

    if (activeStatsSubTab === 'subjects') {
      els.statsBreakdownContainer.innerHTML = SUBJECTS.map(sub => {
        const rec = bySubject[sub.id];
        const adv = getTargetAdvice(rec.attended, rec.conducted, target);
        const p = rec.conducted > 0 ? (rec.attended / rec.conducted) * 100 : 0;
        return `
          <article class="stat-breakdown-card" style="--sub-color:${sub.colorVar};">
            <div class="stat-card-header">
              <div>
                <span class="subject-tag" style="background:${sub.bgVar};color:${sub.textVar};display:inline-block;margin-bottom:5px;">${escapeHtml(sub.short)}</span>
                <div class="stat-card-title">${escapeHtml(sub.name)}</div>
              </div>
              <span class="pct-badge ${adv.state} tabular">${formatPercent(rec.attended, rec.conducted)}</span>
            </div>
            <div class="progress-track"><div class="target-marker" style="left:${target}%;"></div><div class="progress-fill ${adv.state}" style="width:${p.toFixed(1)}%;"></div></div>
            <div class="stat-counts-row tabular">
              <div class="stat-mini-box"><div class="stat-mini-num" style="color:var(--green-text);">${rec.attended}</div><div class="stat-mini-lbl">Attended</div></div>
              <div class="stat-mini-box"><div class="stat-mini-num" style="color:var(--red-text);">${rec.absent}</div><div class="stat-mini-lbl">Missed</div></div>
              <div class="stat-mini-box"><div class="stat-mini-num" style="color:var(--text-secondary);">${rec.cancelled}</div><div class="stat-mini-lbl">Cancelled</div></div>
              <div class="stat-mini-box"><div class="stat-mini-num">${rec.conducted}</div><div class="stat-mini-lbl">Conducted</div></div>
            </div>
            <div class="helper-banner ${adv.state}" style="margin-top:8px;padding:8px 10px;font-size:12px;"><span>${escapeHtml(adv.message)}</span></div>
          </article>
        `;
      }).join('');
    } else {
      els.statsBreakdownContainer.innerHTML = teachers.map(rec => {
        const adv = getTargetAdvice(rec.attended, rec.conducted, target);
        const p = rec.conducted > 0 ? (rec.attended / rec.conducted) * 100 : 0;
        return `
          <article class="stat-breakdown-card" style="--sub-color:var(--primary);">
            <div class="stat-card-header">
              <div>
                <div class="stat-card-title">${escapeHtml(rec.teacher)}</div>
                <div class="stat-card-sub">${escapeHtml(Array.from(rec.subjectsSet).join(' • ') || 'Guest / Substitute')}</div>
              </div>
              <span class="pct-badge ${adv.state} tabular">${formatPercent(rec.attended, rec.conducted)}</span>
            </div>
            <div class="progress-track"><div class="target-marker" style="left:${target}%;"></div><div class="progress-fill ${adv.state}" style="width:${p.toFixed(1)}%;"></div></div>
            <div class="stat-counts-row tabular">
              <div class="stat-mini-box"><div class="stat-mini-num" style="color:var(--green-text);">${rec.attended}</div><div class="stat-mini-lbl">Attended</div></div>
              <div class="stat-mini-box"><div class="stat-mini-num" style="color:var(--red-text);">${rec.absent}</div><div class="stat-mini-lbl">Missed</div></div>
              <div class="stat-mini-box"><div class="stat-mini-num" style="color:var(--text-secondary);">${rec.cancelled}</div><div class="stat-mini-lbl">Cancelled</div></div>
              <div class="stat-mini-box"><div class="stat-mini-num">${rec.conducted}</div><div class="stat-mini-lbl">Conducted</div></div>
            </div>
          </article>
        `;
      }).join('');
    }
    renderHeaderMeta();
  }

  /* ================= 13. RENDER: SETTINGS & BACKUP TAB ================= */
  function renderBackupTab() {
    const target = state.settings.targetPercent;
    els.semStartInput.value = state.settings.semesterStart;
    els.semEndInput.value = state.settings.semesterEnd;
    const { totalWeeks } = getSemesterWeekInfo(state.settings.semesterStart);
    const totalDays = daysBetweenLocal(state.settings.semesterStart, state.settings.semesterEnd) + 1;
    els.semesterSummaryBar.innerHTML = `<span><strong>${totalWeeks}</strong> Weeks</span><span>•</span><span><strong>${totalDays}</strong> Calendar Days</span><span>•</span><span>${formatHumanDate(state.settings.semesterStart)} – ${formatHumanDate(state.settings.semesterEnd)}</span>`;

    els.targetDisplayBadge.textContent = `${target}%`;
    els.targetRangeInput.value = Math.max(50, Math.min(100, target));
    els.targetNumberInput.value = target;
    els.darkModeToggle.checked = state.settings.theme === 'dark';
    els.targetPresetChips.querySelectorAll('.preset-chip').forEach(b => b.classList.toggle('active', parseInt(b.dataset.target, 10) === target));

    const all = computeStatsForRange(null, null);
    els.storageMetaBar.innerHTML = `<span><strong>${all.loggedDaysCount}</strong> Days Logged</span><span>•</span><span><strong>${all.lockedConductedDaysCount}/${all.conductedDaysCount}</strong> CR Verified</span><span>•</span><span><strong>${all.totalMarkedCount}</strong> Classes</span><span>•</span><span><strong>${all.totalTopicsCount}</strong> Study Notes</span>`;
    renderHeaderMeta();
  }

  /* ================= 14. MUTATION ACTIONS ================= */
  function toggleClassStatus(type, key, newStatus) {
    if (isDayLocked(selectedDate)) { showToast('Attendance for this day is verified & permanently locked.'); return; }
    const day = ensureDayEntry(selectedDate);
    if (type === 'regular') {
      if (day.records[key] === newStatus) delete day.records[key];
      else day.records[key] = newStatus;
    } else if (type === 'extra') {
      const item = day.extras.find(e => e.id === key);
      if (item) item.status = item.status === newStatus ? null : newStatus;
    }
    saveState();
    renderTodayTab(false);
  }

  function applyBulkDayStatus(status) {
    if (isDayLocked(selectedDate)) { showToast('Attendance for this day is verified & permanently locked.'); return; }
    const regular = WEEKLY_ROUTINE[getWeekdayIndex(selectedDate)] || [];
    const day = ensureDayEntry(selectedDate);
    const total = regular.length + day.extras.length;
    if (!total) return;

    if (status === null) {
      day.records = {};
      day.extras.forEach(e => e.status = null);
      saveState(); renderTodayTab(false);
      showToast('Cleared all attendance marks for this day');
      return;
    }
    regular.forEach((_, i) => day.records[String(i)] = status);
    day.extras.forEach(e => e.status = status);
    saveState(); renderTodayTab(false);
    showToast(status==='attended' ? `Marked all ${total} classes Attended` : status==='absent' ? `Marked all ${total} classes Absent` : 'Marked day Holiday / Cancelled');
  }

  function deleteExtraClass(id) {
    if (isDayLocked(selectedDate)) { showToast('Extra classes cannot be removed on a CR-locked day.'); return; }
    const day = state.days[selectedDate];
    if (!day || !Array.isArray(day.extras)) return;
    day.extras = day.extras.filter(e => e.id !== id);
    saveState(); renderTodayTab(false);
    showToast('Removed extra class');
  }

  /* ================= 15. EXPORT / IMPORT (JSON, CSV, COPY SUMMARY) ================= */
  function downloadFile(content, name, mime) {
    const blob = new Blob([content], { type:mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportBackupJSON() {
    const today = getLocalTodayStr();
    const payload = { app:'SWACHH Attendance Log', version:2, exportedDateLocal:today, data:state };
    downloadFile(JSON.stringify(payload, null, 2), `swachh-attendance-backup-${today}.json`, 'application/json;charset=utf-8');
    showToast('JSON backup downloaded');
  }

  function csvEscape(val) {
    let s = String(val == null ? '' : val);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function exportAttendanceCSV() {
    const dates = Object.keys(state.days).sort();
    const rows = [['Date','Day','Time','Subject','Teacher','Class Type','Status','Topic Taught','Detailed Summary','Prep Status','Exam Important','Daily Remark','CR Lock Status','CR Name','Signed Timestamp']];
    const stLabels = { attended:'Attended', absent:'Absent', cancelled:'Cancelled' };

    dates.forEach(dStr => {
      const day = state.days[dStr];
      if (!day) return;
      const dow = getWeekdayIndex(dStr), dayName = WEEKDAYS_FULL[dow];
      const regular = WEEKLY_ROUTINE[dow] || [];
      const note = (day.note || '').trim();
      const cNotes = day.classNotes || {};
      const locked = !!(day.lock && day.lock.locked);
      const lkStatus = locked ? 'Locked' : 'Unlocked';
      const lkCr = locked ? (day.lock.crName || '') : '';
      const lkTime = locked ? (day.lock.signedAt || '') : '';
      let added = 0;

      regular.forEach((sl, idx) => {
        const st = day.records && day.records[String(idx)];
        const n = normalizeNoteObj(cNotes[String(idx)]);
        if (st || hasVisibleStudyContent(n)) {
          rows.push([
            dStr, dayName, sl.time, SUBJECT_MAP[sl.subjectId].name, sl.teacher, 'Regular',
            st ? (stLabels[st]||st) : 'Unmarked', n.topic.trim(), n.summary.trim(),
            hasVisibleStudyContent(n) ? n.status : '', n.important ? 'Yes' : '',
            note, lkStatus, lkCr, lkTime
          ]);
          added++;
        }
      });
      (day.extras || []).forEach(ext => {
        const n = normalizeNoteObj({ topic:ext.topicNote, summary:ext.topicSummary, status:ext.topicStatus, important:ext.topicImportant });
        rows.push([
          dStr, dayName, ext.time, (SUBJECT_MAP[ext.subjectId]||SUBJECTS[0]).name, ext.teacher, 'Extra / Substitute',
          ext.status ? (stLabels[ext.status]||ext.status) : 'Unmarked', n.topic.trim(), n.summary.trim(),
          hasVisibleStudyContent(n) ? n.status : '', n.important ? 'Yes' : '',
          note, lkStatus, lkCr, lkTime
        ]);
        added++;
      });
      (day.generalNotes || []).forEach(gn => {
        const sub = SUBJECT_MAP[gn.subjectId];
        rows.push([
          dStr, dayName, '-', sub ? sub.name : 'General / Clinical', '-', 'Study Note', '-',
          gn.topic.trim(), gn.summary.trim(), gn.status, gn.important ? 'Yes' : '',
          note, lkStatus, lkCr, lkTime
        ]);
        added++;
      });
      if (added === 0 && (note || locked)) {
        rows.push([dStr, dayName, '-', '-', '-', locked ? 'Locked Day (No Marked Classes)' : 'Daily Remark', '-', '', '', '', '', note, lkStatus, lkCr, lkTime]);
      }
    });

    if (rows.length === 1) { showToast('No attendance records yet to export.'); return; }
    const csv = '\uFEFF' + rows.map(r => r.map(csvEscape).join(',')).join('\r\n');
    downloadFile(csv, `swachh-attendance-sheet-${getLocalTodayStr()}.csv`, 'text/csv;charset=utf-8');
    showToast(`Exported ${rows.length - 1} rows to CSV`);
  }

  function copyAttendanceSummary() {
    const range = getActiveStatsDateRange();
    const stats = computeStatsForRange(range.start, range.end);
    const lines = [
      'SWACHH — Attendance Log',
      `Range: ${range.label}`,
      `Overall: ${formatPercent(stats.overall.attended, stats.overall.conducted)} (${stats.overall.attended}/${stats.overall.conducted} conducted, ${stats.overall.cancelled} cancelled)`,
      `CR Verified Days: ${stats.lockedConductedDaysCount}/${stats.conductedDaysCount} conducted days | Target: ${state.settings.targetPercent}%`,
      '',
      'Subject-Wise:'
    ];
    SUBJECTS.forEach(s => {
      const r = stats.bySubject[s.id];
      lines.push(`• ${s.short}: ${formatPercent(r.attended, r.conducted)} (${r.attended}/${r.conducted})`);
    });
    const text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Attendance summary copied!')).catch(() => fallbackCopy(text));
    } else { fallbackCopy(text); }
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); showToast('Attendance summary copied!'); }
    catch (_) { showToast('Could not copy summary.'); }
    document.body.removeChild(ta);
  }

  /* ================= 16. MODAL HELPERS & EVENT BINDING ================= */
  function setModalPrepUI(st) {
    modalPrepStatus = VALID_PREP.has(st) ? st : 'pending';
    els.editNoteStatusGroup.querySelectorAll('.prep-opt-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.prep === modalPrepStatus);
    });
  }

  function openAddGeneralNoteModal(defaultDateStr) {
    const dStr = isValidYMD(defaultDateStr) ? defaultDateStr : getLocalTodayStr();
    pendingEditNote = { mode:'new_general', dateStr:dStr, type:'general', key:null };
    els.editNoteModalTitle.textContent = 'Add General / Study Note';
    els.editNoteModalSub.textContent = 'Clinical postings, seminars, viva tips or extra topics';
    els.editNoteDateGroup.style.display = 'block';
    els.editNoteDateInput.value = dStr;
    els.editNoteSubjectSelect.value = (notesSubjectFilter !== 'all' && SUBJECT_MAP[notesSubjectFilter]) ? notesSubjectFilter : 'general';
    els.editNoteTopicGroup.style.display = 'block';
    els.editNoteTopicInput.value = '';
    els.editNoteSummaryLabel.textContent = 'Detailed Summary / Key Points (Optional)';
    els.editNoteTextarea.maxLength = 5000;
    els.editNoteTextarea.value = '';
    els.editNoteMetaGroup.style.display = 'block';
    setModalPrepUI('pending');
    els.editNoteImportantCheck.checked = false;
    els.deleteGeneralNoteBtn.style.display = 'none';
    els.saveEditNoteBtn.textContent = 'Add Study Note';
    els.editNoteModal.classList.add('open');
    setTimeout(() => els.editNoteTopicInput.focus(), 50);
  }

  function openEditNoteModal({ dateStr, type, key, label }) {
    pendingEditNote = { mode:'edit', dateStr, type, key };
    const day = state.days[dateStr];

    if (type === 'daily') {
      els.editNoteModalTitle.textContent = 'Edit Quick Daily Remark';
      els.editNoteModalSub.textContent = `${WEEKDAYS_FULL[getWeekdayIndex(dateStr)]}, ${formatHumanDate(dateStr)}`;
      els.editNoteDateGroup.style.display = 'none';
      els.editNoteTopicGroup.style.display = 'none';
      els.editNoteSummaryLabel.textContent = 'Daily Remark';
      els.editNoteTextarea.maxLength = 2000;
      els.editNoteTextarea.value = (day && day.note) || '';
      els.editNoteMetaGroup.style.display = 'none';
      els.deleteGeneralNoteBtn.style.display = 'none';
      els.saveEditNoteBtn.textContent = 'Save Remark';
      els.editNoteModal.classList.add('open');
      setTimeout(() => els.editNoteTextarea.focus(), 50);
      return;
    }

    const n = getSlotNote(dateStr, type, key);
    const isGn = type === 'general';
    const gnObj = isGn && day ? (day.generalNotes || []).find(x => x.id === key) : null;

    els.editNoteModalTitle.textContent = isGn ? 'Edit General / Study Note' : 'Edit Class Study Note';
    els.editNoteModalSub.textContent = `${WEEKDAYS_FULL[getWeekdayIndex(dateStr)]}, ${formatHumanDate(dateStr)}${label ? ' • ' + label : ''}`;
    els.editNoteDateGroup.style.display = isGn ? 'block' : 'none';
    if (isGn) {
      els.editNoteDateInput.value = dateStr;
      els.editNoteSubjectSelect.value = (gnObj && SUBJECT_MAP[gnObj.subjectId]) ? gnObj.subjectId : 'general';
    }
    els.editNoteTopicGroup.style.display = 'block';
    els.editNoteTopicInput.value = n.topic;
    els.editNoteSummaryLabel.textContent = 'Detailed Summary / Key Points (Optional)';
    els.editNoteTextarea.maxLength = 5000;
    els.editNoteTextarea.value = n.summary;
    els.editNoteMetaGroup.style.display = 'block';
    setModalPrepUI(n.status);
    els.editNoteImportantCheck.checked = n.important;
    els.deleteGeneralNoteBtn.style.display = isGn ? 'block' : 'none';
    els.saveEditNoteBtn.textContent = 'Save Note';
    els.editNoteModal.classList.add('open');
    setTimeout(() => els.editNoteTopicInput.focus(), 50);
  }

  function populateDropdowns() {
    els.extraSubjectSelect.innerHTML = SUBJECTS.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
    els.extraTeacherSelect.innerHTML = DEFAULT_TEACHERS.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('') + '<option value="__custom__">Other / Guest Faculty...</option>';
    els.simScopeSelect.innerHTML = '<option value="overall">Overall (All Subjects)</option>' + SUBJECTS.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
    els.editNoteSubjectSelect.innerHTML = '<option value="general">General / Clinical Posting</option>' + SUBJECTS.map(s => `<option value="${s.id}">${escapeHtml(s.short)}</option>`).join('');
  }

  function jumpToDateTab(dStr) {
    selectedDate = dStr;
    selectedWeekMonday = getMondayOfWeek(selectedDate);
    const dt = parseLocalYMD(selectedDate);
    calYear = dt.getFullYear();
    calMonth = dt.getMonth();
    switchTab('today');
  }

  function bindEvents() {
    // Navigation
    document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => switchTab(b.getAttribute('data-tab'))));
    els.headerOverallPill.addEventListener('click', () => switchTab('stats'));
    els.quickThemeBtn.addEventListener('click', () => {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme(state.settings.theme); saveState();
    });

    // Today Date Navigation
    function goToDate(dStr) {
      selectedDate = dStr;
      selectedWeekMonday = getMondayOfWeek(selectedDate);
      const dt = parseLocalYMD(selectedDate);
      calYear = dt.getFullYear(); calMonth = dt.getMonth();
      renderTodayTab(true);
    }
    els.prevDayBtn.addEventListener('click', () => goToDate(addDaysLocal(selectedDate, -1)));
    els.nextDayBtn.addEventListener('click', () => goToDate(addDaysLocal(selectedDate, 1)));
    els.jumpTodayBtn.addEventListener('click', () => goToDate(getLocalTodayStr()));
    els.jumpIntoSemesterBtn.addEventListener('click', () => {
      const today = getLocalTodayStr();
      if (isWithinSemester(today)) goToDate(today);
      else if (selectedDate < state.settings.semesterStart) goToDate(state.settings.semesterStart);
      else goToDate(state.settings.semesterEnd);
    });
    els.datePickerWrap.addEventListener('click', (e) => {
      if (e.target !== els.dateInput && typeof els.dateInput.showPicker === 'function') {
        try { els.dateInput.showPicker(); } catch (_) {}
      }
    });
    els.dateInput.addEventListener('change', () => { if (isValidYMD(els.dateInput.value)) goToDate(els.dateInput.value); });

    // Quick Day Actions & Class Card Clicks
    els.markAllAttendedBtn.addEventListener('click', () => applyBulkDayStatus('attended'));
    els.markAllAbsentBtn.addEventListener('click', () => applyBulkDayStatus('absent'));
    els.markAllCancelledBtn.addEventListener('click', () => applyBulkDayStatus('cancelled'));
    els.clearDayBtn.addEventListener('click', () => applyBulkDayStatus(null));

    const flashSavedTag = (card) => {
      const tag = card && card.querySelector('.topic-saved-tag');
      if (!tag) return;
      tag.classList.add('show');
      if (tag._t) clearTimeout(tag._t);
      tag._t = setTimeout(() => tag.classList.remove('show'), 1200);
    };

    els.dayClassContainer.addEventListener('click', (e) => {
      const mk = e.target.closest('[data-mark-status]');
      if (mk) { toggleClassStatus(mk.dataset.markType, mk.dataset.markKey, mk.dataset.markStatus); return; }
      const del = e.target.closest('[data-delete-extra]');
      if (del) { deleteExtraClass(del.dataset.deleteExtra); return; }

      const impBtn = e.target.closest('[data-toggle-imp-type]');
      if (impBtn) {
        const type = impBtn.dataset.toggleImpType, key = impBtn.dataset.toggleImpKey;
        const cur = getSlotNote(selectedDate, type, key);
        const nextImp = !cur.important;
        updateSlotNote(selectedDate, type, key, { important:nextImp });
        impBtn.classList.toggle('active', nextImp);
        impBtn.setAttribute('aria-pressed', String(nextImp));
        showToast(nextImp ? '🔥 Marked Exam Important' : 'Removed Exam Important tag');
        return;
      }

      const expBtn = e.target.closest('[data-toggle-drawer]');
      if (expBtn) {
        const did = expBtn.dataset.toggleDrawer;
        const card = expBtn.closest('.class-card');
        const box = card && card.querySelector('.topic-details-drawer');
        if (!box) return;
        const nowOpen = !openNoteDrawers.has(did);
        if (nowOpen) openNoteDrawers.add(did); else openNoteDrawers.delete(did);
        box.classList.toggle('open', nowOpen);
        expBtn.classList.toggle('open', nowOpen);
        const hasD = expBtn.classList.contains('has-details');
        expBtn.textContent = nowOpen ? 'Hide' : (hasD ? 'Details •' : '+ Details');
        return;
      }

      const prepBtn = e.target.closest('[data-prep-type]');
      if (prepBtn) {
        const type = prepBtn.dataset.prepType, key = prepBtn.dataset.prepKey, prep = prepBtn.dataset.prep;
        updateSlotNote(selectedDate, type, key, { status:prep });
        const card = prepBtn.closest('.class-card');
        if (card) {
          card.querySelectorAll('.prep-mini-btn').forEach(b => b.classList.toggle('active', b.dataset.prep === prep));
          const exp = card.querySelector('.topic-expand-btn');
          const n = getSlotNote(selectedDate, type, key);
          if (exp) exp.classList.toggle('has-details', !!(n.summary.trim() || n.status !== 'pending'));
          flashSavedTag(card);
        }
        return;
      }
    });

    // Live Auto-Save for Topic Title & Detailed Summary inside Today Class Cards
    els.dayClassContainer.addEventListener('input', (e) => {
      const inp = e.target.closest('.topic-note-input');
      if (inp) {
        const type = inp.dataset.noteType, key = inp.dataset.noteKey;
        updateSlotNote(selectedDate, type, key, { topic:inp.value });
        const wrap = inp.closest('.topic-note-wrap');
        if (wrap) wrap.classList.toggle('has-note', inp.value.trim().length > 0);
        return;
      }
      const sum = e.target.closest('.topic-summary-input');
      if (sum) {
        const type = sum.dataset.summaryType, key = sum.dataset.summaryKey;
        updateSlotNote(selectedDate, type, key, { summary:sum.value });
        const card = sum.closest('.class-card');
        if (card) {
          const exp = card.querySelector('.topic-expand-btn');
          const n = getSlotNote(selectedDate, type, key);
          if (exp) exp.classList.toggle('has-details', !!(n.summary.trim() || n.status !== 'pending'));
          flashSavedTag(card);
        }
      }
    });

    // Today Tab General / Clinical Notes Actions
    els.openGeneralNoteBtn.addEventListener('click', () => openAddGeneralNoteModal(selectedDate));
    els.dayGeneralNotesList.addEventListener('click', (e) => {
      const cyc = e.target.closest('[data-cycle-key]');
      if (cyc) {
        const cur = getSlotNote(cyc.dataset.cycleDate, cyc.dataset.cycleType, cyc.dataset.cycleKey);
        const nextSt = PREP_CYCLE[cur.status] || 'pending';
        updateSlotNote(cyc.dataset.cycleDate, cyc.dataset.cycleType, cyc.dataset.cycleKey, { status:nextSt });
        renderDayGeneralNotes();
        showToast(`Status: ${PREP_LABEL[nextSt]}`);
        return;
      }
      const ed = e.target.closest('[data-day-edit-gn]');
      if (ed) {
        openEditNoteModal({ dateStr:selectedDate, type:'general', key:ed.dataset.dayEditGn, label:'General / Clinical Note' });
      }
    });

    // Quick Daily Remark (Always editable even if CR locked)
    let noteTimer = null;
    els.dailyNoteInput.addEventListener('input', () => {
      ensureDayEntry(selectedDate).note = els.dailyNoteInput.value.slice(0, 2000);
      saveState();
      els.noteSavedInd.classList.add('show');
      if (noteTimer) clearTimeout(noteTimer);
      noteTimer = setTimeout(() => els.noteSavedInd.classList.remove('show'), 1400);
    });

    // CR Signature & Lock Flow
    els.clearSignatureBtn.addEventListener('click', () => sigPad.clear());
    els.signAndLockBtn.addEventListener('click', () => {
      if (isDayLocked(selectedDate)) return;
      const crName = els.crNameInput.value.trim();
      if (!crName) { showToast('Please enter the Class Representative (CR) name.'); els.crNameInput.focus(); return; }
      if (!sigPad.hasInk) { showToast('Please draw the CR signature on the pad first.'); return; }
      if (!els.crConfirmCheckbox.checked) { showToast('Please check the confirmation box first.'); return; }

      const st = getDayStats(selectedDate);
      const sigUrl = sigPad.exportPng();
      pendingLockPayload = { dateStr:selectedDate, crName, signatureDataUrl:sigUrl };
      els.crLockPreviewDetails.innerHTML = `<strong>Date:</strong> ${WEEKDAYS_FULL[getWeekdayIndex(selectedDate)]}, ${formatHumanDate(selectedDate)}<br/><strong>Summary:</strong> ${st.attended} Attended, ${st.absent} Absent, ${st.cancelled} Cancelled (${st.unmarked} Unmarked)<br/><strong>CR Name:</strong> ${escapeHtml(crName)}`;
      els.crLockModalSigPreview.src = sigUrl;
      els.crLockConfirmModal.classList.add('open');
    });

    const closeCrLockModal = () => { pendingLockPayload = null; els.crLockConfirmModal.classList.remove('open'); };
    els.closeCrLockModalBtn.addEventListener('click', closeCrLockModal);
    els.cancelCrLockBtn.addEventListener('click', closeCrLockModal);
    els.crLockConfirmModal.addEventListener('click', (e) => { if (e.target === els.crLockConfirmModal) closeCrLockModal(); });
    els.confirmCrLockBtn.addEventListener('click', () => {
      if (!pendingLockPayload) return;
      const { dateStr, crName, signatureDataUrl } = pendingLockPayload;
      const day = ensureDayEntry(dateStr);
      day.lock = { locked:true, crName, signatureDataUrl, signedAt:getLocalTimestampStr() };
      state.settings.lastCrName = crName;
      saveState(); closeCrLockModal(); renderTodayTab(true);
      showToast('🔒 Attendance verified & permanently locked!');
    });

    // Extra Class Modal
    const closeExtra = () => els.extraClassModal.classList.remove('open');
    els.openExtraModalBtn.addEventListener('click', () => {
      if (isDayLocked(selectedDate)) { showToast('This day is locked.'); return; }
      const dow = getWeekdayIndex(selectedDate);
      els.extraModalDateSub.textContent = `For ${WEEKDAYS_FULL[dow]}, ${formatHumanDate(selectedDate)}`;
      els.extraStartTime.value = dow===6 ? '13:30' : dow===0 ? '10:00' : '16:30';
      els.extraEndTime.value = dow===6 ? '14:30' : dow===0 ? '11:00' : '17:30';
      els.extraTeacherSelect.value = DEFAULT_TEACHERS[0];
      els.extraCustomTeacherInput.style.display = 'none';
      els.extraCustomTeacherInput.value = '';
      els.extraCustomTeacherInput.required = false;
      els.extraStatusSelect.value = 'attended';
      els.extraTopicNoteInput.value = '';
      els.extraClassModal.classList.add('open');
    });
    els.closeExtraModalBtn.addEventListener('click', closeExtra);
    els.cancelExtraModalBtn.addEventListener('click', closeExtra);
    els.extraClassModal.addEventListener('click', (e) => { if (e.target === els.extraClassModal) closeExtra(); });
    els.extraTeacherSelect.addEventListener('change', () => {
      const custom = els.extraTeacherSelect.value === '__custom__';
      els.extraCustomTeacherInput.style.display = custom ? 'block' : 'none';
      els.extraCustomTeacherInput.required = custom;
      if (custom) els.extraCustomTeacherInput.focus();
    });
    els.timeSlotPresets.addEventListener('click', (e) => {
      const c = e.target.closest('[data-start]');
      if (c) { els.extraStartTime.value = c.dataset.start; els.extraEndTime.value = c.dataset.end; }
    });
    els.extraClassForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (isDayLocked(selectedDate)) { closeExtra(); return; }
      let teacher = els.extraTeacherSelect.value;
      if (teacher === '__custom__') {
        teacher = els.extraCustomTeacherInput.value.trim();
        if (!teacher) { els.extraCustomTeacherInput.focus(); return; }
      }
      const day = ensureDayEntry(selectedDate);
      day.extras.push({
        id:'ext_' + Date.now() + '_' + Math.random().toString(36).slice(2,6),
        time:`${formatTime24To12(els.extraStartTime.value)} - ${formatTime24To12(els.extraEndTime.value)}`,
        subjectId:els.extraSubjectSelect.value,
        teacher,
        status:els.extraStatusSelect.value || null,
        topicNote:els.extraTopicNoteInput.value.trim().slice(0, 500),
        topicSummary:'', topicStatus:'pending', topicImportant:false
      });
      saveState(); closeExtra(); renderTodayTab(false);
      showToast('Extra class added');
    });

    // Weekly Tab Events
    els.prevWeekBtn.addEventListener('click', () => { selectedWeekMonday = addDaysLocal(selectedWeekMonday, -7); renderWeeklyTab(); });
    els.currWeekBtn.addEventListener('click', () => { selectedWeekMonday = getMondayOfWeek(getLocalTodayStr()); renderWeeklyTab(); });
    els.nextWeekBtn.addEventListener('click', () => { selectedWeekMonday = addDaysLocal(selectedWeekMonday, 7); renderWeeklyTab(); });

    els.routineToggleBtn.addEventListener('click', () => {
      const isOpen = els.routineDropdownBody.classList.toggle('open');
      els.routineToggleBtn.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) renderFullRoutineViewer();
    });
    els.routineDayChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rday]');
      if (!btn) return;
      routineFilterDay = btn.dataset.rday;
      renderFullRoutineViewer();
    });
    els.weekDaysContainer.addEventListener('click', (e) => {
      const row = e.target.closest('[data-jump-date]');
      if (row) jumpToDateTab(row.dataset.jumpDate);
    });

    // Study Notes Tab Events
    els.addNoteFromNotesBtn.addEventListener('click', () => openAddGeneralNoteModal(getLocalTodayStr()));
    els.printRevisionBtn.addEventListener('click', printRevisionSheet);
    els.exportNotesTxtBtn.addEventListener('click', exportFilteredNotesTxt);

    els.notesSearchInput.addEventListener('input', () => {
      notesSearchQuery = els.notesSearchInput.value;
      renderNotesTab();
    });
    els.clearNotesSearchBtn.addEventListener('click', () => {
      notesSearchQuery = '';
      els.notesSearchInput.value = '';
      renderNotesTab();
      els.notesSearchInput.focus();
    });
    els.notesSubjectChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nsub]');
      if (btn) { notesSubjectFilter = btn.dataset.nsub; renderNotesTab(); }
    });
    els.notesStatusChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nstatus]');
      if (btn) { notesStatusFilter = btn.dataset.nstatus; renderNotesTab(); }
    });
    els.notesMonthFilter.addEventListener('change', () => {
      notesMonthFilter = els.notesMonthFilter.value;
      renderNotesTab();
    });
    els.notesViewToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nview]');
      if (btn) { notesViewMode = btn.dataset.nview; renderNotesTab(); }
    });

    els.notesFeedContainer.addEventListener('click', (e) => {
      if (e.target.closest('#resetNotesFiltersBtn')) {
        notesSearchQuery = ''; notesSubjectFilter = 'all'; notesStatusFilter = 'all'; notesMonthFilter = 'all';
        els.notesSearchInput.value = '';
        renderNotesTab();
        return;
      }
      if (e.target.closest('#jumpTodayFromNotesBtn')) { switchTab('today'); return; }

      const openBtn = e.target.closest('[data-open-note-date]');
      if (openBtn) { jumpToDateTab(openBtn.dataset.openNoteDate); return; }

      const cycBtn = e.target.closest('[data-cycle-date]');
      if (cycBtn) {
        const dStr = cycBtn.dataset.cycleDate, type = cycBtn.dataset.cycleType, key = cycBtn.dataset.cycleKey;
        const cur = getSlotNote(dStr, type, key);
        const nextSt = PREP_CYCLE[cur.status] || 'pending';
        updateSlotNote(dStr, type, key, { status:nextSt });
        renderNotesTab();
        showToast(`Status: ${PREP_LABEL[nextSt]}`);
        return;
      }

      const impBtn = e.target.closest('[data-note-imp-date]');
      if (impBtn) {
        const dStr = impBtn.dataset.noteImpDate, type = impBtn.dataset.noteImpType, key = impBtn.dataset.noteImpKey;
        const cur = getSlotNote(dStr, type, key);
        const nextImp = !cur.important;
        updateSlotNote(dStr, type, key, { important:nextImp });
        renderNotesTab();
        showToast(nextImp ? '🔥 Marked Exam Important' : 'Removed Exam Important tag');
        return;
      }

      const editBtn = e.target.closest('[data-edit-date]');
      if (editBtn) {
        openEditNoteModal({
          dateStr: editBtn.dataset.editDate,
          type: editBtn.dataset.editType,
          key: editBtn.dataset.editKey,
          label: editBtn.dataset.editLabel || 'Study Note'
        });
      }
    });

    // Add / Edit Study Note Modal Events
    const closeEditNoteModal = () => { pendingEditNote = null; els.editNoteModal.classList.remove('open'); };
    els.closeEditNoteModalBtn.addEventListener('click', closeEditNoteModal);
    els.cancelEditNoteBtn.addEventListener('click', closeEditNoteModal);
    els.editNoteModal.addEventListener('click', (e) => { if (e.target === els.editNoteModal) closeEditNoteModal(); });
    els.editNoteStatusGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-prep]');
      if (btn) setModalPrepUI(btn.dataset.prep);
    });

    els.deleteGeneralNoteBtn.addEventListener('click', () => {
      if (!pendingEditNote || pendingEditNote.type !== 'general' || !pendingEditNote.key) return;
      const day = state.days[pendingEditNote.dateStr];
      if (day && Array.isArray(day.generalNotes)) {
        day.generalNotes = day.generalNotes.filter(x => x.id !== pendingEditNote.key);
        saveState();
      }
      closeEditNoteModal();
      if (activeTab === 'today') renderTodayTab(false); else if (activeTab === 'notes') renderNotesTab();
      showToast('Study note deleted');
    });

    els.editNoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!pendingEditNote) return;
      const { mode, dateStr, type, key } = pendingEditNote;

      if (type === 'daily') {
        const val = els.editNoteTextarea.value.trim().slice(0, 2000);
        ensureDayEntry(dateStr).note = val;
        saveState();
        closeEditNoteModal();
        if (activeTab === 'today') renderTodayTab(false); else if (activeTab === 'notes') renderNotesTab();
        showToast(val ? 'Daily remark updated' : 'Daily remark cleared');
        return;
      }

      const topic = els.editNoteTopicInput.value.trim().slice(0, 500);
      const summary = els.editNoteTextarea.value.trim().slice(0, 5000);
      const status = modalPrepStatus;
      const important = els.editNoteImportantCheck.checked;

      if (mode === 'new_general') {
        if (!topic && !summary) { showToast('Please enter a topic title or summary.'); els.editNoteTopicInput.focus(); return; }
        const targetDate = isValidYMD(els.editNoteDateInput.value) ? els.editNoteDateInput.value : dateStr;
        const subId = SUBJECT_MAP[els.editNoteSubjectSelect.value] ? els.editNoteSubjectSelect.value : 'general';
        const day = ensureDayEntry(targetDate);
        day.generalNotes.push({
          id: 'gn_' + Date.now() + '_' + Math.random().toString(36).slice(2,6),
          subjectId: subId,
          topic: topic || 'Study Note',
          summary, status, important
        });
        saveState();
        closeEditNoteModal();
        if (activeTab === 'today') renderTodayTab(false); else if (activeTab === 'notes') renderNotesTab();
        showToast('Study note added');
        return;
      }

      if (type === 'general') {
        if (!topic && !summary) { showToast('Please enter a topic title or summary, or tap Delete.'); return; }
        const targetDate = isValidYMD(els.editNoteDateInput.value) ? els.editNoteDateInput.value : dateStr;
        const subId = SUBJECT_MAP[els.editNoteSubjectSelect.value] ? els.editNoteSubjectSelect.value : 'general';
        if (targetDate !== dateStr) {
          const oldDay = state.days[dateStr];
          if (oldDay && Array.isArray(oldDay.generalNotes)) {
            oldDay.generalNotes = oldDay.generalNotes.filter(x => x.id !== key);
          }
          ensureDayEntry(targetDate).generalNotes.push({ id:key, subjectId:subId, topic, summary, status, important });
          saveState();
        } else {
          updateSlotNote(dateStr, 'general', key, { subjectId:subId, topic, summary, status, important });
        }
      } else {
        updateSlotNote(dateStr, type, key, { topic, summary, status, important });
      }

      closeEditNoteModal();
      if (activeTab === 'today') renderTodayTab(false); else if (activeTab === 'notes') renderNotesTab();
      showToast('Study note saved');
    });

    // Stats Tab Events
    els.copySummaryBtn.addEventListener('click', copyAttendanceSummary);
    els.statsFilterChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter]');
      if (!btn) return;
      statsFilterMode = btn.dataset.filter;
      selectedTrendWeekIndex = null;
      renderStatsTab();
    });
    const onCustomRangeChange = () => {
      if (isValidYMD(els.statsCustomStart.value)) statsCustomStart = els.statsCustomStart.value;
      if (isValidYMD(els.statsCustomEnd.value)) statsCustomEnd = els.statsCustomEnd.value;
      selectedTrendWeekIndex = null;
      renderStatsTab();
    };
    els.statsCustomStart.addEventListener('change', onCustomRangeChange);
    els.statsCustomEnd.addEventListener('change', onCustomRangeChange);

    els.calPrevMonthBtn.addEventListener('click', () => {
      calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; }
      renderMonthlyCalendar();
    });
    els.calNextMonthBtn.addEventListener('click', () => {
      calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
      renderMonthlyCalendar();
    });
    els.calTodayBtn.addEventListener('click', () => {
      const dt = parseLocalYMD(getLocalTodayStr());
      calYear = dt.getFullYear(); calMonth = dt.getMonth();
      renderMonthlyCalendar();
    });
    els.monthlyCalendarGrid.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-cal-date]');
      if (cell) jumpToDateTab(cell.dataset.calDate);
    });

    // Simulator Events
    function refreshSimOnly() {
      const range = getActiveStatsDateRange();
      renderWhatIfSimulator(computeStatsForRange(range.start, range.end));
    }
    els.simScopeSelect.addEventListener('change', () => { simState.scope = els.simScopeSelect.value; refreshSimOnly(); });
    els.simOverrideToggle.addEventListener('change', () => { simState.useOverride = els.simOverrideToggle.checked; refreshSimOnly(); });
    els.simBaseAttended.addEventListener('input', () => {
      simState.baseAttended = Math.max(0, parseInt(els.simBaseAttended.value, 10) || 0);
      if (simState.baseAttended > simState.baseConducted) {
        simState.baseConducted = simState.baseAttended;
        els.simBaseConducted.value = simState.baseConducted;
      }
      refreshSimOnly();
    });
    els.simBaseConducted.addEventListener('input', () => {
      simState.baseConducted = Math.max(0, parseInt(els.simBaseConducted.value, 10) || 0);
      if (simState.baseAttended > simState.baseConducted) {
        simState.baseAttended = simState.baseConducted;
        els.simBaseAttended.value = simState.baseAttended;
      }
      refreshSimOnly();
    });
    const setSimAttend = (v) => {
      const n = Math.max(0, Math.min(500, parseInt(v, 10) || 0));
      simState.attendNext = n; els.simAttendNum.value = n; els.simAttendRange.value = Math.min(60, n);
      refreshSimOnly();
    };
    const setSimMiss = (v) => {
      const n = Math.max(0, Math.min(500, parseInt(v, 10) || 0));
      simState.missNext = n; els.simMissNum.value = n; els.simMissRange.value = Math.min(60, n);
      refreshSimOnly();
    };
    els.simAttendRange.addEventListener('input', () => setSimAttend(els.simAttendRange.value));
    els.simAttendNum.addEventListener('input', () => setSimAttend(els.simAttendNum.value));
    els.simMissRange.addEventListener('input', () => setSimMiss(els.simMissRange.value));
    els.simMissNum.addEventListener('input', () => setSimMiss(els.simMissNum.value));
    els.simResetBtn.addEventListener('click', () => {
      simState.scope = 'overall'; simState.useOverride = false; simState.attendNext = 0; simState.missNext = 0;
      els.simScopeSelect.value = 'overall'; els.simOverrideToggle.checked = false;
      els.simAttendRange.value = 0; els.simAttendNum.value = 0; els.simMissRange.value = 0; els.simMissNum.value = 0;
      refreshSimOnly();
      showToast('Simulator reset');
    });

    els.segSubjectsBtn.addEventListener('click', () => { activeStatsSubTab = 'subjects'; renderStatsTab(); });
    els.segTeachersBtn.addEventListener('click', () => { activeStatsSubTab = 'teachers'; renderStatsTab(); });

    // Settings & Backup Tab Events
    const onSemesterChange = () => {
      const s = els.semStartInput.value, e = els.semEndInput.value;
      if (!isValidYMD(s) || !isValidYMD(e)) return;
      if (e < s) {
        showToast('Semester End Date cannot be earlier than Start Date.');
        els.semStartInput.value = state.settings.semesterStart;
        els.semEndInput.value = state.settings.semesterEnd;
        return;
      }
      state.settings.semesterStart = s; state.settings.semesterEnd = e;
      statsCustomStart = s; statsCustomEnd = e;
      saveState(); renderBackupTab();
      showToast('Semester date range updated');
    };
    els.semStartInput.addEventListener('change', onSemesterChange);
    els.semEndInput.addEventListener('change', onSemesterChange);
    els.resetSemesterDatesBtn.addEventListener('click', () => {
      state.settings.semesterStart = DEFAULT_SEM_START; state.settings.semesterEnd = DEFAULT_SEM_END;
      statsCustomStart = DEFAULT_SEM_START; statsCustomEnd = DEFAULT_SEM_END;
      saveState(); renderBackupTab();
      showToast('Semester dates reset to Nov 25, 2026 – Jul 31, 2027');
    });

    function updateTarget(val) {
      const n = Math.max(1, Math.min(100, parseInt(val, 10) || 75));
      state.settings.targetPercent = n;
      saveState(); renderBackupTab();
    }
    els.targetRangeInput.addEventListener('input', () => updateTarget(els.targetRangeInput.value));
    els.targetNumberInput.addEventListener('change', () => updateTarget(els.targetNumberInput.value));
    els.targetPresetChips.addEventListener('click', (e) => {
      const c = e.target.closest('[data-target]');
      if (c) updateTarget(c.dataset.target);
    });
    els.darkModeToggle.addEventListener('change', () => {
      state.settings.theme = els.darkModeToggle.checked ? 'dark' : 'light';
      applyTheme(state.settings.theme); saveState();
    });

    els.exportJsonBtn.addEventListener('click', exportBackupJSON);
    els.exportCsvBtn.addEventListener('click', exportAttendanceCSV);

    // JSON Import Flow
    const closeImport = () => { pendingImportData = null; els.importConfirmModal.classList.remove('open'); };
    els.importJsonBtn.addEventListener('click', () => { els.importFileInput.value = ''; els.importFileInput.click(); });
    els.importFileInput.addEventListener('change', () => {
      const file = els.importFileInput.files && els.importFileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          const candidate = (parsed && parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed;
          if (!candidate || typeof candidate !== 'object' || typeof candidate.days !== 'object') {
            showToast('Invalid backup file format.'); return;
          }
          const clean = sanitizeState(candidate);
          const dayCount = Object.keys(clean.days).length;
          let lockedCount = 0, noteCount = 0;
          Object.values(clean.days).forEach(d => {
            if (d.lock && d.lock.locked) lockedCount++;
            if (d.note && d.note.trim()) noteCount++;
            if (d.classNotes) noteCount += Object.keys(d.classNotes).length;
            if (Array.isArray(d.generalNotes)) noteCount += d.generalNotes.length;
            (d.extras || []).forEach(ex => { if (hasVisibleStudyContent(normalizeNoteObj({ topic:ex.topicNote, summary:ex.topicSummary, important:ex.topicImportant }))) noteCount++; });
          });
          pendingImportData = clean;
          els.importPreviewText.textContent = `Ready: ${dayCount} logged days • ${lockedCount} CR-locked days • ${noteCount} study notes • Target ${clean.settings.targetPercent}%`;
          els.importConfirmModal.classList.add('open');
        } catch (_) {
          showToast('Could not read JSON file.');
        }
      };
      reader.readAsText(file);
    });
    els.closeImportModalBtn.addEventListener('click', closeImport);
    els.cancelImportBtn.addEventListener('click', closeImport);
    els.importConfirmModal.addEventListener('click', (e) => { if (e.target === els.importConfirmModal) closeImport(); });
    els.mergeImportBtn.addEventListener('click', () => {
      if (!pendingImportData) return;
      state = mergeStates(state, pendingImportData);
      applyTheme(state.settings.theme);
      saveState(); closeImport(); renderBackupTab();
      showToast('Backup merged successfully!');
    });
    els.confirmImportBtn.addEventListener('click', () => {
      if (!pendingImportData) return;
      state = pendingImportData;
      statsCustomStart = state.settings.semesterStart;
      statsCustomEnd = state.settings.semesterEnd;
      applyTheme(state.settings.theme);
      saveState(); closeImport(); renderBackupTab();
      showToast('Backup restored successfully!');
    });

    // Double Confirmation Reset
    const closeReset = () => els.resetConfirmModal.classList.remove('open');
    els.openResetModalBtn.addEventListener('click', () => {
      const all = computeStatsForRange(null, null);
      els.resetSummaryNote.textContent = `Currently stored: ${all.loggedDaysCount} days, ${all.lockedConductedDaysCount}/${all.conductedDaysCount} CR-verified class days, ${all.totalMarkedCount} classes, and ${all.totalTopicsCount} study notes.`;
      els.resetStep1.style.display = 'block';
      els.resetStep2.style.display = 'none';
      els.resetConfirmModal.classList.add('open');
    });
    els.backupBeforeResetBtn.addEventListener('click', exportBackupJSON);
    els.proceedResetStep2Btn.addEventListener('click', () => {
      els.resetStep1.style.display = 'none';
      els.resetStep2.style.display = 'block';
    });
    els.closeResetModalBtn.addEventListener('click', closeReset);
    els.cancelResetStep1Btn.addEventListener('click', closeReset);
    els.cancelResetStep2Btn.addEventListener('click', closeReset);
    els.resetConfirmModal.addEventListener('click', (e) => { if (e.target === els.resetConfirmModal) closeReset(); });
    els.finalResetConfirmBtn.addEventListener('click', () => {
      const keepTheme = state.settings.theme;
      state = createDefaultState();
      state.settings.theme = keepTheme;
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      saveState();
      statsCustomStart = state.settings.semesterStart;
      statsCustomEnd = state.settings.semesterEnd;
      selectedDate = getLocalTodayStr();
      selectedWeekMonday = getMondayOfWeek(selectedDate);
      const dt = parseLocalYMD(selectedDate);
      calYear = dt.getFullYear(); calMonth = dt.getMonth();
      notesSearchQuery = ''; notesSubjectFilter = 'all'; notesStatusFilter = 'all'; notesMonthFilter = 'all'; notesViewMode = 'day';
      openNoteDrawers.clear();
      els.notesSearchInput.value = '';
      closeReset();
      switchTab('today');
      showToast('All data has been reset');
    });

    // Escape closes modals
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      closeExtra(); closeEditNoteModal(); closeCrLockModal(); closeReset(); closeImport();
    });

    // Resize signature pad cleanly on orientation change (only if blank)
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (activeTab === 'today' && !isDayLocked(selectedDate) && selectedDate <= getLocalTodayStr() && !sigPad.hasInk) {
          sigPad.initCanvas();
        }
      }, 200);
    });

    // Refresh "Live Now" indicator once per minute without interrupting typing
    setInterval(() => {
      const ae = document.activeElement;
      const typing = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA');
      if (activeTab === 'today' && selectedDate === getLocalTodayStr() && !typing && !sigPad.hasInk) {
        renderTodayTab(false);
      }
    }, 60000);
  }

  /* ================= 17. BOOTSTRAP ================= */
  populateDropdowns();
  applyTheme(state.settings.theme);
  bindEvents();
  renderTodayTab(true);

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();