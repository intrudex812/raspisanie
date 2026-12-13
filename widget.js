// KTMOPS Schedule Widget v2.0 (РУ-1 / ТЭ-1)
const SITE_URL = "https://intrudex812.github.io/raspisanie/app.html";
const PRIMARY_JSON_URL = "https://raw.githubusercontent.com/intrudex812/raspisanie/main/schedule.json";
const FALLBACK_JSON_URL = "https://intrudex812.github.io/raspisanie/schedule.json";
const ANALYTICS_URL = "https://script.google.com/macros/s/AKfycbwm-eU-27KnDUXs-tPeJoiqORdKDkoUKLnUy29-OBiEPxqXOfV8-VwjF2S-b2cKYVVbHg/exec";

const THEMES = {
  crimson:      { name: "Бордо",      bg1: "#19090D", bg2: "#2B0E16", card: "#FFFFFF", cardAlpha: 0.08, text: "#FFF3F5", sub: "#D4A3AE", muted: "#8F616C", accent: "#FF334B", ok: "#34D399", warn: "#FBBF24", light: false },
  obsidian:     { name: "Обсидиан",   bg1: "#0B0B0E", bg2: "#16161D", card: "#FFFFFF", cardAlpha: 0.07, text: "#F5F5F7", sub: "#A1A1AA", muted: "#6B6B76", accent: "#FF5A1F", ok: "#22C55E", warn: "#F59E0B", light: false },
  amoled:       { name: "AMOLED",     bg1: "#000000", bg2: "#050508", card: "#FFFFFF", cardAlpha: 0.07, text: "#FFFFFF", sub: "#A1A1B0", muted: "#5F5F6D", accent: "#38BDF8", ok: "#22C55E", warn: "#FBBF24", light: false },
  paper:        { name: "Светлая",    bg1: "#F4F2EC", bg2: "#E9E5DB", card: "#000000", cardAlpha: 0.05, text: "#141416", sub: "#575762", muted: "#8A8A95", accent: "#2563EB", ok: "#16A34A", warn: "#D97706", light: true  },
  winter_frost: { name: "Мороз",      bg1: "#E8F3FC", bg2: "#D4E8F9", card: "#000000", cardAlpha: 0.05, text: "#0F1E2E", sub: "#47627A", muted: "#7794AE", accent: "#0284C7", ok: "#0D9488", warn: "#D97706", light: true  },
  new_year:     { name: "Новый год",  bg1: "#07120E", bg2: "#0E241C", card: "#FFFFFF", cardAlpha: 0.08, text: "#F4FBF7", sub: "#9BC2B1", muted: "#638978", accent: "#F59E0B", ok: "#34D399", warn: "#FBBF24", light: false },
  cyberpunk:    { name: "Неон",       bg1: "#090616", bg2: "#160F33", card: "#FFFFFF", cardAlpha: 0.08, text: "#F4F2FF", sub: "#A59CD1", muted: "#6C6399", accent: "#22D3EE", ok: "#2DD4BF", warn: "#F472B6", light: false },
  sakura:       { name: "Сакура",     bg1: "#160D14", bg2: "#261623", card: "#FFFFFF", cardAlpha: 0.08, text: "#FFF0F7", sub: "#D6A7C2", muted: "#926881", accent: "#F472B6", ok: "#34D399", warn: "#FCD34D", light: false },
  ocean:        { name: "Океан",      bg1: "#06101B", bg2: "#0C2136", card: "#FFFFFF", cardAlpha: 0.08, text: "#ECF8FF", sub: "#8EB4D0", muted: "#577C99", accent: "#2DD4BF", ok: "#2DD4BF", warn: "#FBBF24", light: false },
  matcha:       { name: "Матча",      bg1: "#EDF3EA", bg2: "#DCE8D6", card: "#000000", cardAlpha: 0.05, text: "#182416", sub: "#4D6249", muted: "#7C9178", accent: "#15803D", ok: "#16A34A", warn: "#D97706", light: true  },
  matrix:       { name: "Терминал",   bg1: "#030A04", bg2: "#081A0B", card: "#22C55E", cardAlpha: 0.09, text: "#D9FFE0", sub: "#73BD83", muted: "#3E774B", accent: "#22C55E", ok: "#4ADE80", warn: "#FACC15", light: false },
  espresso:     { name: "Эспрессо",   bg1: "#130E0A", bg2: "#241A12", card: "#FFFFFF", cardAlpha: 0.08, text: "#FAF2E8", sub: "#BDA995", muted: "#7D6B5B", accent: "#D97706", ok: "#34D399", warn: "#FBBF24", light: false }
};

const BELL_SLOTS = [
  { pair: 1, half: 1, start: "09:00", end: "09:40" },
  { pair: 1, half: 2, start: "09:45", end: "10:25" },
  { pair: 2, half: 1, start: "10:35", end: "11:15" },
  { pair: 2, half: 2, start: "11:20", end: "12:00" },
  { pair: 3, half: 1, start: "12:30", end: "13:10" },
  { pair: 3, half: 2, start: "13:15", end: "13:55" },
  { pair: 4, half: 1, start: "14:05", end: "14:45" },
  { pair: 4, half: 2, start: "14:50", end: "15:30" },
  { pair: 5, half: 0, start: "15:40", end: "17:00" },
  { pair: 6, half: 0, start: "17:05", end: "18:25" },
  { pair: 7, half: 0, start: "18:30", end: "19:50" }
];

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAY_NAMES = {
  sun: "ВОСКРЕСЕНЬЕ", mon: "ПОНЕДЕЛЬНИК", tue: "ВТОРНИК",
  wed: "СРЕДА", thu: "ЧЕТВЕРГ", fri: "ПЯТНИЦА", sat: "СУББОТА"
};

const fm = FileManager.local();
const BASE_DIR = fm.joinPath(fm.documentsDirectory(), "ktmops_v2");
if (!fm.fileExists(BASE_DIR)) fm.createDirectory(BASE_DIR, true);
const CACHE_PATH = fm.joinPath(BASE_DIR, "schedule_cache.json");
const CFG_PATH = fm.joinPath(BASE_DIR, "config.json");

function loadCfg() {
  const def = { theme: "crimson", accent: "", nick: "", id: "", lastPing: 0 };
  try {
    if (fm.fileExists(CFG_PATH)) {
      Object.assign(def, JSON.parse(fm.readString(CFG_PATH)));
    }
  } catch (_) {}
  if (!def.id) {
    def.id = "ios_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    saveCfg(def);
  }
  return def;
}

function saveCfg(cfg) {
  try {
    fm.writeString(CFG_PATH, JSON.stringify(cfg));
  } catch (_) {}
}

function decodeBase64(str) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";
  let out = "", i = 0;
  str = str.replace(/[^A-Za-z0-9+/=]/g, "");
  while (i < str.length) {
    const e1 = chars.indexOf(str.charAt(i++));
    const e2 = chars.indexOf(str.charAt(i++));
    const e3 = chars.indexOf(str.charAt(i++));
    const e4 = chars.indexOf(str.charAt(i++));
    const c1 = (e1 << 2) | (e2 >> 4);
    const c2 = ((e2 & 15) << 4) | (e3 >> 2);
    const c3 = ((e3 & 3) << 6) | e4;
    out += String.fromCharCode(c1);
    if (e3 !== 64) out += String.fromCharCode(c2);
    if (e4 !== 64) out += String.fromCharCode(c3);
  }
  return decodeURIComponent(escape(out));
}

function toMin(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function hasSubject(it) {
  if (!it || !it.subject) return false;
  const s = String(it.subject).trim().toLowerCase();
  return s !== "" && s !== "—" && s !== "-" && s !== "нет" && s !== "отмена";
}

function shortSubject(subj) {
  if (!subj) return "—";
  const s = String(subj).trim();
  const rules = [
    [/Основы безопасности и защиты Родины/i, "ОБЗР"],
    [/Основы проектной деятельности/i, "Проект. деят."],
    [/Физическая культура/i, "Физ-ра"],
    [/Родная литература/i, "Родн. лит-ра"],
    [/Русский язык/i, "Рус. яз."],
    [/Литература/i, "Лит-ра"],
    [/Информатика/i, "Информ."],
    [/Математика/i, "Матем."],
    [/Краеведение/i, "Краевед."],
    [/Обществознание/i, "Обществ."],
    [/География/i, "Географ."],
    [/Иностранный язык|Английский язык/i, "Англ. яз."]
  ];
  for (const [rx, rep] of rules) {
    if (rx.test(s)) return rep;
  }
  return s.length > 16 ? s.slice(0, 15) + "…" : s;
}

function pairRange(pair) {
  const slots = BELL_SLOTS.filter(s => s.pair === pair);
  return slots.length ? `${slots[0].start}–${slots[slots.length - 1].end}` : "";
}

async function fetchSchedule() {
  let online = false;
  let data = null;

  for (const base of [PRIMARY_JSON_URL, FALLBACK_JSON_URL]) {
    try {
      const req = new Request(`${base}?t=${Date.now()}`);
      req.timeoutInterval = 6;
      const json = await req.loadJSON();
      if (json && json.days) {
        data = json;
        online = true;
        try { fm.writeString(CACHE_PATH, JSON.stringify(json)); } catch (_) {}
        break;
      }
    } catch (_) {}
  }

  if (!data && fm.fileExists(CACHE_PATH)) {
    try { data = JSON.parse(fm.readString(CACHE_PATH)); } catch (_) {}
  }
  return { data: data || { period: "", days: {} }, online };
}

function getDayItems(daysMap, dayKey) {
  const raw = (daysMap && daysMap[dayKey]) || [];
  const byNum = {};
  for (const it of raw) byNum[it.num] = it;
  const maxActive = raw.filter(hasSubject).reduce((m, it) => Math.max(m, it.num), 4);
  const maxP = Math.max(4, Math.min(7, maxActive));
  const list = [];
  for (let p = 1; p <= maxP; p++) {
    list.push(byNum[p] || { num: p, subject: "—", room: "", teacher: "", note: "" });
  }
  return list;
}

function computeState(data, online) {
  const now = new Date();
  const dow = now.getDay();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const daysMap = data.days || {};

  const slotsFor = (items) => {
    const active = new Set(items.filter(hasSubject).map(it => it.num));
    return BELL_SLOTS.filter(s => active.has(s.pair));
  };

  const todayItems = getDayItems(daysMap, DAY_KEYS[dow]);
  const todaySlots = slotsFor(todayItems);

  let mode = "done", curSlot = null, nextSlot = null, prevSlot = null;

  if (dow === 0 || todaySlots.length === 0) {
    mode = "weekend";
  } else {
    const firstStart = toMin(todaySlots[0].start);
    const lastEnd = toMin(todaySlots[todaySlots.length - 1].end);
    if (nowMin < firstStart) {
      mode = "before";
      nextSlot = todaySlots[0];
    } else if (nowMin >= lastEnd) {
      mode = "done";
    } else {
      for (let i = 0; i < todaySlots.length; i++) {
        const s = todaySlots[i];
        const st = toMin(s.start), en = toMin(s.end);
        if (nowMin >= st && nowMin < en) {
          mode = "lesson";
          curSlot = s;
          nextSlot = todaySlots[i + 1] || null;
          break;
        }
        const nxt = todaySlots[i + 1];
        if (nxt && nowMin >= en && nowMin < toMin(nxt.start)) {
          mode = "break";
          prevSlot = s;
          nextSlot = nxt;
          break;
        }
      }
    }
  }

  let dispDow = dow, dispItems = todayItems, offset = 0;
  if (mode === "done" || mode === "weekend") {
    for (let o = 1; o <= 7; o++) {
      const candDow = (dow + o) % 7;
      const candItems = getDayItems(daysMap, DAY_KEYS[candDow]);
      const candSlots = slotsFor(candItems);
      if (candSlots.length > 0) {
        mode = "nextday";
        dispDow = candDow;
        dispItems = candItems;
        offset = o;
        nextSlot = candSlots[0];
        break;
      }
    }
  }

  const dispKey = DAY_KEYS[dispDow];
  const dispName = DAY_NAMES[dispKey] || "";
  const byNum = Object.fromEntries(dispItems.map(it => [it.num, it]));
  const dayLabel = mode === "nextday" ? (offset === 1 ? `ЗАВТРА · ${dispName}` : dispName) : dispName;
  const highlightPair = mode === "lesson" ? curSlot.pair : (nextSlot ? nextSlot.pair : null);

  if (mode === "lesson") {
    const it = byNum[curSlot.pair];
    const rem = Math.max(0, toMin(curSlot.end) - nowMin);
    const halfStr = curSlot.half > 0 ? ` (${curSlot.half}/2)` : "";
    let nextStr = "Далее: Домой";
    if (nextSlot) {
      if (nextSlot.pair === curSlot.pair) nextStr = `5 мин → 2-я пол. (${nextSlot.start})`;
      else {
        const ni = byNum[nextSlot.pair];
        nextStr = `Далее: ${shortSubject(ni?.subject)}${ni?.room ? ` (${ni.room})` : ""}`;
      }
    }
    return {
      mode, online, dayLabel, items: dispItems, highlightPair,
      badge: `ПАРА ${curSlot.pair}${halfStr}`,
      sub: it.room ? `· каб. ${it.room} · до ${curSlot.end}` : `· до ${curSlot.end}`,
      title: shortSubject(it.subject),
      note: it.note || "",
      timerMain: `${rem} мин`,
      nextLine: nextStr
    };
  }

  if (mode === "break") {
    const ni = byNum[nextSlot.pair];
    const rem = Math.max(0, toMin(nextSlot.start) - nowMin);
    const tot = toMin(nextSlot.start) - toMin(prevSlot.end);
    const tag = tot <= 5 ? "5-МИНУТКА" : "ПЕРЕМЕНА";
    const nextStr = prevSlot.pair === nextSlot.pair
      ? `Продолжение: ${shortSubject(ni.subject)} (2/2)`
      : `Далее: ${shortSubject(ni.subject)}${ni.room ? ` (${ni.room})` : ""}`;
    return {
      mode, online, dayLabel, items: dispItems, highlightPair,
      badge: tag,
      sub: ni.room ? `· каб. ${ni.room} · в ${nextSlot.start}` : `· в ${nextSlot.start}`,
      title: "Перемена",
      note: ni.note ? `Далее: ${ni.note}` : "",
      timerMain: `${rem} мин`,
      nextLine: nextStr
    };
  }

  if (mode === "before" || mode === "nextday") {
    const it = byNum[nextSlot.pair];
    const diff = toMin(nextSlot.start) - nowMin;
    const pfx = nextSlot.pair === 2 ? "Ко 2-й паре" : `К ${nextSlot.pair}-й паре`;
    return {
      mode, online, dayLabel, items: dispItems, highlightPair,
      badge: `ПАРА ${nextSlot.pair} · ${pairRange(nextSlot.pair)}`,
      sub: it.room ? `· каб. ${it.room}` : "",
      title: shortSubject(it.subject),
      note: it.note || "",
      timerMain: (mode === "nextday" || diff > 99) ? `${nextSlot.start} старт` : `${diff} мин`,
      nextLine: mode === "before" ? `${pfx} через ${diff} мин` : `Старт в ${nextSlot.start} · ${pfx}`
    };
  }

  return {
    mode: "weekend", online, dayLabel, items: dispItems, highlightPair: null,
    badge: "ВЫХОДНОЙ", sub: "", title: "Пар нет", note: "",
    timerMain: "—", nextLine: "Свободный день"
  };
}

async function pingAnalytics(cfg, family) {
  const now = Date.now();
  if (now - (cfg.lastPing || 0) < 2 * 60 * 60 * 1000) return;
  cfg.lastPing = now;
  saveCfg(cfg);

  const th = THEMES[cfg.theme] || THEMES.crimson;
  const accent = cfg.accent || th.accent;
  const plat = config.runsInWidget ? `ios_widget_${family || "med"}` : "ios_scriptable";
  const qs = [
    `id=${encodeURIComponent(cfg.id)}`,
    `platform=${encodeURIComponent(plat)}`,
    `theme=${encodeURIComponent(cfg.theme)}`,
    `accent=${encodeURIComponent(accent)}`,
    `bgMode=gradient`,
    `particles=none`,
    `font=sans`,
    `version=2.0`
  ].join("&");

  try {
    const req = new Request(`${ANALYTICS_URL}?${qs}`);
    req.timeoutInterval = 5;
    await req.loadString();
  } catch (_) {}
}

function buildWidget(state, cfg, family) {
  const th = THEMES[cfg.theme] || THEMES.crimson;
  const accentHex = cfg.accent || th.accent;
  const activeHex = (state.mode === "break" || state.mode === "before") ? th.ok : accentHex;

  const cText = new Color(th.text);
  const cSub = new Color(th.sub);
  const cMuted = new Color(th.muted);
  const cAccent = new Color(activeHex);
  const cWarn = new Color(th.warn);

  const w = new ListWidget();
  w.url = SITE_URL;

  const grad = new LinearGradient();
  grad.colors = [new Color(th.bg1), new Color(th.bg2)];
  grad.locations = [0, 1];
  w.backgroundGradient = grad;

  // Экран блокировки или маленький виджет
  if (family === "accessoryRectangular" || family === "small") {
    w.setPadding(10, 12, 10, 12);
    const t1 = w.addText(`${state.dayLabel} · ${state.badge}`);
    t1.font = Font.boldSystemFont(9);
    t1.textColor = cAccent;
    t1.lineLimit = 1;

    w.addSpacer(2);
    const t2 = w.addText(state.title);
    t2.font = Font.boldSystemFont(16);
    t2.textColor = cText;
    t2.lineLimit = 1;

    w.addSpacer(2);
    const t3 = w.addText(`${state.timerMain} · ${state.nextLine}`);
    t3.font = Font.systemFont(10);
    t3.textColor = cSub;
    t3.lineLimit = 1;
    return w;
  }

  // Средний / большой виджет (2 колонки: левая — таймер, правая — пары 1..7)
  const isLarge = family === "large";
  w.setPadding(isLarge ? 14 : 11, 13, isLarge ? 14 : 11, 13);

  const root = w.addStack();
  root.layoutHorizontally();
  root.centerAlignContent();

  // Левая колонка
  const left = root.addStack();
  left.layoutVertically();

  const topRow = left.addStack();
  topRow.layoutHorizontally();
  topRow.centerAlignContent();
  const dot = topRow.addText("● ");
  dot.font = Font.systemFont(8);
  dot.textColor = new Color(state.online ? th.ok : th.warn);

  const dayTxt = topRow.addText(state.dayLabel);
  dayTxt.font = Font.boldSystemFont(9);
  dayTxt.textColor = cSub;
  dayTxt.lineLimit = 1;

  left.addSpacer(4);
  const metaTxt = left.addText(`${state.badge} ${state.sub}`.trim());
  metaTxt.font = Font.boldSystemFont(9.5);
  metaTxt.textColor = cAccent;
  metaTxt.lineLimit = 1;

  left.addSpacer(3);
  const titleTxt = left.addText(state.title);
  titleTxt.font = Font.boldSystemFont(isLarge ? 21 : 18);
  titleTxt.textColor = cText;
  titleTxt.lineLimit = 1;
  titleTxt.minimumScaleFactor = 0.72;

  if (state.note) {
    left.addSpacer(3);
    const noteTxt = left.addText(state.note.toUpperCase());
    noteTxt.font = Font.boldSystemFont(8.5);
    noteTxt.textColor = cWarn;
    noteTxt.lineLimit = 1;
  }

  left.addSpacer();
  const timerTxt = left.addText(state.timerMain);
  timerTxt.font = Font.boldSystemFont(15);
  timerTxt.textColor = cText;
  timerTxt.lineLimit = 1;

  const nextTxt = left.addText(state.nextLine);
  nextTxt.font = Font.systemFont(9.5);
  nextTxt.textColor = cSub;
  nextTxt.lineLimit = 1;

  root.addSpacer(10);

  // Правая колонка (адаптируется под 4, 5, 6 или 7 пар)
  const right = root.addStack();
  right.layoutVertically();

  const count = state.items.length;
  const rowFontSize = count >= 6 ? 9 : (count === 5 ? 9.8 : 10.5);
  const rowGap = count >= 6 ? 2 : (count === 5 ? 2.5 : 3.5);

  state.items.forEach((it, idx) => {
    const isHl = state.highlightPair === it.num;
    const isEmpty = !hasSubject(it);

    const row = right.addStack();
    row.layoutHorizontally();
    row.centerAlignContent();
    row.setPadding(count >= 6 ? 2 : 3, 6, count >= 6 ? 2 : 3, 6);
    row.cornerRadius = 6;
    row.backgroundColor = isHl
      ? new Color(activeHex, th.light ? 0.18 : 0.28)
      : new Color(th.card, isEmpty ? th.cardAlpha * 0.45 : th.cardAlpha);

    const numT = row.addText(`${it.num}`);
    numT.font = Font.boldSystemFont(rowFontSize - 0.5);
    numT.textColor = isHl ? cAccent : cMuted;

    row.addSpacer(5);
    const subjT = row.addText(isEmpty ? "—" : shortSubject(it.subject));
    subjT.font = isHl ? Font.boldSystemFont(rowFontSize) : Font.systemFont(rowFontSize);
    subjT.textColor = isEmpty ? cMuted : cText;
    subjT.lineLimit = 1;

    row.addSpacer();
    if (!isEmpty && it.room) {
      const roomT = row.addText(String(it.room));
      roomT.font = Font.boldSystemFont(rowFontSize - 1);
      roomT.textColor = isHl ? cText : cSub;
      roomT.lineLimit = 1;
    }

    if (idx < count - 1) right.addSpacer(rowGap);
  });

  return w;
}

// Интерактивное меню при открытии внутри приложения Scriptable
async function openInteractiveMenu(cfg) {
  const alert = new Alert();
  alert.title = "РУ-1 / ТЭ-1 · Настройки iOS";
  alert.message = `Текущая тема: ${(THEMES[cfg.theme] || THEMES.crimson).name}`;
  alert.addAction("Предпросмотр виджета");
  alert.addAction("Сменить тему");
  alert.addAction("Вставить код темы (KTMOPS:...)");
  alert.addAction("Общий чат группы");
  alert.addAction("Открыть веб-версию");
  alert.addCancelAction("Закрыть");

  const idx = await alert.presentSheet();
  if (idx === 0) {
    const { data, online } = await fetchSchedule();
    const w = buildWidget(computeState(data, online), cfg, "medium");
    await w.presentMedium();
  } else if (idx === 1) {
    const keys = Object.keys(THEMES);
    const tAlert = new Alert();
    tAlert.title = "Выбор темы";
    for (const k of keys) tAlert.addAction(THEMES[k].name);
    tAlert.addCancelAction("Отмена");
    const ti = await tAlert.presentSheet();
    if (ti >= 0) {
      cfg.theme = keys[ti];
      cfg.accent = "";
      saveCfg(cfg);
      const { data, online } = await fetchSchedule();
      await buildWidget(computeState(data, online), cfg, "medium").presentMedium();
    }
  } else if (idx === 2) {
    const pAlert = new Alert();
    pAlert.title = "Импорт пресета";
    pAlert.message = "Вставь код KTMOPS:... из веб-версии или Android";
    pAlert.addTextField("KTMOPS:...");
    pAlert.addAction("Применить");
    pAlert.addCancelAction("Отмена");
    if ((await pAlert.presentAlert()) === 0) {
      try {
        const raw = pAlert.textFieldValue(0).trim().replace(/^KTMOPS:/, "");
        const obj = JSON.parse(decodeBase64(raw));
        const tKey = (obj.th || obj.t || "").toLowerCase();
        if (THEMES[tKey]) cfg.theme = tKey;
        if (obj.ac || obj.a) cfg.accent = obj.ac || obj.a;
        saveCfg(cfg);
      } catch (_) {}
    }
  } else if (idx === 3) {
    if (!cfg.nick) {
      const nAlert = new Alert();
      nAlert.title = "Ник для общего чата";
      nAlert.addTextField("Имя или ник");
      nAlert.addAction("Сохранить");
      if ((await nAlert.presentAlert()) === 0) {
        cfg.nick = nAlert.textFieldValue(0).trim().slice(0, 24) || "iPhone";
        saveCfg(cfg);
      }
    }
    const req = new Request(`${ANALYTICS_URL}?action=chat&t=${Date.now()}`);
    const res = await req.loadJSON();
    const lines = (res.messages || []).slice(-12).map(m => `[${m.platform}] ${m.name}: ${m.text}`).join("\n") || "Сообщений пока нет";
    const cAlert = new Alert();
    cAlert.title = "Общий чат";
    cAlert.message = lines;
    cAlert.addTextField("Новое сообщение...");
    cAlert.addAction("Отправить");
    cAlert.addCancelAction("Закрыть");
    if ((await cAlert.presentAlert()) === 0) {
      const msg = cAlert.textFieldValue(0).trim();
      if (msg) {
        const u = `${ANALYTICS_URL}?action=chat_send&id=${encodeURIComponent(cfg.id)}&name=${encodeURIComponent(cfg.nick || "iPhone")}&platform=iOS&text=${encodeURIComponent(msg.slice(0, 400))}`;
        await new Request(u).loadString();
      }
    }
  } else if (idx === 4) {
    Safari.open(SITE_URL);
  }
}

// === ЗАПУСК ===
const cfg = loadCfg();
const family = config.widgetFamily || "medium";
await pingAnalytics(cfg, family);

if (config.runsInWidget) {
  const { data, online } = await fetchSchedule();
  const widget = buildWidget(computeState(data, online), cfg, family);
  Script.setWidget(widget);
} else {
  await openInteractiveMenu(cfg);
}
Script.complete();
